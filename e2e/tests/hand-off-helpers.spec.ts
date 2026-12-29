import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test } from '../helpers/test';

// These tests check bin/check-e2e-fresh, which decides the hand-off runs. They are not inventory rows.

const CHECK = join(__dirname, '..', '..', 'bin', 'check-e2e-fresh');

const BUILD = '`npm run build` in client/';
const NEW_CLIENT = '`E2E_CLIENT=angular npx playwright test --project=chromium` in e2e/';
const FULL_SUITE = '`npx playwright test --project=chromium --project=helpers` in e2e/';
const LOGIN_SPEC = '`npx playwright test 5a-login.spec.ts --project=chromium` in e2e/';
const BOTH_SPECS = '`npx playwright test 5a-login.spec.ts 5b-register.spec.ts --project=chromium` in e2e/';
const RENAMED_SPEC = '`npx playwright test new.spec.ts --project=chromium` in e2e/';

const FULL_ARGS = ['--project=chromium', '--project=helpers'];
const NEW_CLIENT_ARGS = ['--project=chromium'];

const MINUTE = 60_000;
const start = Date.now() - 60 * MINUTE;

/** Each file, with its time in minutes after the last commit. */
type Times = Record<string, number>;

/** A run that passed at minute 30, if nothing else is said. */
type Run = {
  args?: string[];
  at?: number;
  unexpected?: number;
  flaky?: number;
  skipped?: number;
  errors?: readonly object[];
  cutOff?: boolean;
};

/**
 * The repository that the check looks at. Its parts apply in this order: committed, changed, reverted, deleted, built,
 * runs, renamed. A file that is reverted, deleted or renamed is committed first.
 */
type State = {
  committed?: string[];
  changed?: Times;
  reverted?: Times;
  deleted?: Times;
  /** Each old name, with its new name. */
  renamed?: Record<string, string>;
  built?: number;
  fullRun?: Run;
  newClientRun?: Run;
  filteredRun?: Run;
};

/** What happens to one file after the commit. A step without content and report deletes the file. */
type Step = { path: string; at: number; content?: string; report?: Run };

type GitOptions = { cwd: string; env: NodeJS.ProcessEnv; encoding: 'utf8' };

function committedSteps({ committed = [], reverted = {}, deleted = {}, renamed = {} }: State): Step[] {
  const steps: Step[] = [];

  const paths = [...committed, ...Object.keys(reverted), ...Object.keys(deleted), ...Object.keys(renamed)];

  for (const path of paths) steps.push({ path, at: 0, content: 'committed' });

  return steps;
}

function fileSteps({ changed = {}, reverted = {}, deleted = {}, built }: State): Step[] {
  const steps: Step[] = [];

  for (const [path, at] of Object.entries(changed)) steps.push({ path, at, content: 'changed' });
  for (const [path, at] of Object.entries(reverted)) steps.push({ path, at, content: 'committed' });
  for (const [path, at] of Object.entries(deleted)) steps.push({ path, at });

  if (built !== undefined) steps.push({ path: 'client/dist/browser/index.html', at: built, content: 'built' });

  return steps;
}

function runSteps({ fullRun, newClientRun, filteredRun }: State): Step[] {
  const steps: Step[] = [];
  const runs = [
    { folder: 'test-results', args: FULL_ARGS, run: fullRun },
    { folder: 'test-results-angular', args: NEW_CLIENT_ARGS, run: newClientRun },
    { folder: 'test-results-filtered', args: [], run: filteredRun },
  ];

  for (const { folder, args, run } of runs) {
    if (run) steps.push({ path: `e2e/${folder}/results.json`, at: run.at ?? 30, report: { args, ...run } });
  }

  return steps;
}

function apply(repository: GitOptions, steps: Step[]): void {
  for (const { path, at, content, report } of steps) {
    const file = join(repository.cwd, path);
    const time = new Date(start + at * MINUTE);

    if (content === undefined && report === undefined) {
      rmSync(file);
    } else {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, content ?? resultsJson({ ...report, at }));
      utimesSync(file, time, time);
    }

    utimesSync(dirname(file), time, time);
  }
}

/** Runs the check in a repository of its own, so that the Git settings and hooks of this machine don't apply. */
function check(state: State) {
  const repository: GitOptions = {
    cwd: mkdtempSync(join(tmpdir(), 'hand-off-')),
    env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' },
    encoding: 'utf8',
  };

  try {
    apply(repository, committedSteps(state));
    const commit = [
      ['init', '-q'],
      ['config', 'user.name', 'Test'],
      ['config', 'user.email', 'test@example.com'],
      ['add', '-A'],
      ['commit', '-q', '--allow-empty', '-m', 'start'],
    ];

    for (const args of commit) execFileSync('git', args, repository);

    apply(repository, [...fileSteps(state), ...runSteps(state)]);

    for (const [from, to] of Object.entries(state.renamed ?? {})) execFileSync('git', ['mv', from, to], repository);

    return spawnSync(process.execPath, [CHECK], repository);
  } finally {
    rmSync(repository.cwd, { recursive: true, force: true });
  }
}

function resultsJson(run: Run & { at: number }) {
  const { args = [], at, unexpected = 0, flaky = 0, skipped = 0, errors = [], cutOff } = run;
  const json = JSON.stringify({
    config: { argv: ['node', 'playwright', 'test', ...args] },
    errors,
    stats: { startTime: new Date(start + at * MINUTE).toISOString(), unexpected, flaky, skipped },
  });

  // A run that was stopped while it wrote the file leaves only its start
  return cutOff ? json.slice(0, 10) : json;
}

/** The commands that the check asks for. None means that it passes. */
function asks(state: State): string[] {
  const { status, stderr } = check(state);
  const commands: string[] = stderr.match(/`[^`]+` in \w+\//g) ?? [];
  expect(status, stderr).toBe(commands.length === 0 ? 0 : 2);

  return commands;
}

test.describe('changes that need no run', () => {
  test('no change needs no run', () => {
    expect(asks({ committed: ['src/Draft.php'] })).toEqual([]);
  });

  test('notes, documents, PHPUnit tests, and agent and CI settings need no run', () => {
    const changed = {
      'CLAUDE.md': 10,
      'client/README.md': 10,
      'docs/adr/notes.txt': 10,
      '.scratch/feature/issues/01.md': 10,
      'tests/Functional/DraftTest.php': 10,
      '.claude/settings.json': 10,
      '.kiro/steering/KIRO.md': 10,
      '.github/workflows/ci.yml': 10,
    };

    expect(asks({ changed })).toEqual([]);
  });
});

test.describe('a change of one kind of file', () => {
  test('a change in client/ needs a build and the new client only', () => {
    const changed = { 'client/src/app.ts': 10 };

    expect(asks({ changed })).toEqual([BUILD, NEW_CLIENT]);
    expect(asks({ changed, built: 20, newClientRun: {} })).toEqual([]);
  });

  for (const file of ['e2e/screenshots/screens.ts', 'docs/flow-inventory.md']) {
    test(`a change of ${file} needs the new client only`, () => {
      const changed = { [file]: 10 };

      expect(asks({ changed })).toEqual([NEW_CLIENT]);
      expect(asks({ changed, newClientRun: {} })).toEqual([]);
    });
  }

  test('a changed spec file needs the new client and that spec file', () => {
    expect(asks({ changed: { 'e2e/tests/5a-login.spec.ts': 10 } })).toEqual([NEW_CLIENT, LOGIN_SPEC]);
  });
});

test.describe('a change of shared code', () => {
  for (const file of [
    'e2e/helpers/api.ts',
    'e2e/tests/helpers.spec.ts',
    'e2e/tests/screenshot-report-helpers.spec.ts',
    'e2e/playwright.config.ts',
    'app/index.js',
    'src/Draft.php',
    'config/routes.yaml',
    'db/migrations/1_new.php',
    'resources/players.csv',
    'docker/nginx/client.conf',
    'composer.json',
    'composer.lock',
    'bin/check-terms',
  ]) {
    test(`a change of ${file} needs the new client and the full suite`, () => {
      const changed = { [file]: 10 };

      expect(asks({ changed })).toEqual([NEW_CLIENT, FULL_SUITE]);
      expect(asks({ changed, newClientRun: {}, fullRun: {} })).toEqual([]);
    });
  }

  test('a file in the root that the check does not know needs the full suite', () => {
    expect(asks({ changed: { 'something-new.toml': 10 } })).toEqual([NEW_CLIENT, FULL_SUITE]);
  });
});

test.describe('a mix of changes', () => {
  test('a mix of changes asks for every run that applies, and the full suite covers a spec file', () => {
    const changed = { 'client/src/app.ts': 10, 'e2e/tests/5a-login.spec.ts': 10, 'src/Draft.php': 10 };

    expect(asks({ changed })).toEqual([BUILD, NEW_CLIENT, FULL_SUITE]);
    expect(asks({ changed, built: 20, newClientRun: {}, fullRun: {} })).toEqual([]);
  });

  test('a spec file that changed after the full suite needs only its own run', () => {
    const state = {
      changed: { 'src/Draft.php': 10, 'e2e/tests/5a-login.spec.ts': 40 },
      fullRun: {},
      newClientRun: { at: 50 },
    };

    expect(asks(state)).toEqual([LOGIN_SPEC]);
  });
});

test.describe('the message', () => {
  test('the message names each run, its command, and the newest file that needs it', () => {
    const changed = { 'src/Draft.php': 10, 'client/src/app.ts': 12 };

    expect(check({ changed }).stderr).toBe(
      'E2E suite not verified:\n' +
        `- Build of the new client, for client/src/app.ts: ${BUILD}\n` +
        `- New client, for client/src/app.ts: ${NEW_CLIENT}\n` +
        `- AngularJS, full suite, for src/Draft.php: ${FULL_SUITE}\n`,
    );
  });
});

test.describe('deleted and renamed files', () => {
  test('a deleted file needs the runs of a changed one', () => {
    for (const file of ['src/Draft.php', 'e2e/tests/helpers.spec.ts']) {
      expect(asks({ deleted: { [file]: 10 } })).toEqual([NEW_CLIENT, FULL_SUITE]);
    }
  });

  test('a run older than a deletion does not count', () => {
    const state = { deleted: { 'src/Draft.php': 40 }, newClientRun: {}, fullRun: {} };

    expect(asks(state)).toEqual([NEW_CLIENT, FULL_SUITE]);
  });

  // Each run replaces folders in e2e/, so the time of e2e/ and of the root can't date a deletion
  for (const file of ['e2e/global-setup.ts', 'phinx.php']) {
    test(`the deletion of ${file} needs its runs, and any passing run counts`, () => {
      const state = { deleted: { [file]: 10 } };

      expect(asks(state)).toEqual([NEW_CLIENT, FULL_SUITE]);
      expect(asks({ ...state, newClientRun: { at: 5 }, fullRun: { at: 5 } })).toEqual([]);
    });
  }

  test('a deleted spec file leaves nothing to run on AngularJS', () => {
    const file = 'e2e/tests/5a-login.spec.ts';

    expect(asks({ deleted: { [file]: 10 } })).toEqual([NEW_CLIENT]);
  });

  test('a renamed spec file needs the run of its new name, though it keeps the time of the old one', () => {
    const state = {
      renamed: { 'e2e/tests/old.spec.ts': 'e2e/tests/new.spec.ts' },
      newClientRun: {},
      fullRun: {},
    };

    expect(asks(state)).toEqual([NEW_CLIENT, RENAMED_SPEC]);
  });
});

test.describe('the build of the new client', () => {
  test('a build older than the last change in client/ is not enough', () => {
    const state = { changed: { 'client/src/app.ts': 25 }, built: 20, newClientRun: {} };

    expect(asks(state)).toEqual([BUILD, NEW_CLIENT]);
  });

  test('a build of a change that was reverted is not enough', () => {
    const state = {
      built: 20,
      changed: { 'docs/flow-inventory.md': 10 },
      newClientRun: {},
      reverted: { 'client/src/app.ts': 25 },
    };

    expect(asks(state)).toEqual([BUILD, NEW_CLIENT]);
  });

  test('a run that started before the build does not count, because it tested the older build', () => {
    const state = { changed: { 'client/src/app.ts': 10 }, newClientRun: { at: 15 }, built: 20 };

    expect(asks(state)).toEqual([NEW_CLIENT]);
  });
});

test.describe('a run that does not count', () => {
  for (const [why, run] of [
    ['older than the change', { at: 5 }],
    ['with an unexpected test', { unexpected: 1 }],
    ['with a flaky test', { flaky: 1 }],
    ['that was stopped, so some tests did not run', { skipped: 1 }],
    ['with an error outside the tests', { errors: [{ message: 'a spec file does not load' }] }],
  ] as const) {
    test(`a run ${why}`, () => {
      const state = { changed: { 'src/Draft.php': 10 }, newClientRun: run, fullRun: run };

      expect(asks(state)).toEqual([NEW_CLIENT, FULL_SUITE]);
    });
  }

  for (const args of [
    ['--project=chromium', '--grep=LOGIN-02'],
    ['5a-login', '--project=chromium'],
    ['--project=firefox'],
  ]) {
    test(`a run on the new client with ${args.join(' ')}`, () => {
      const state = { changed: { 'docs/flow-inventory.md': 10 }, newClientRun: { args } };

      expect(asks(state)).toEqual([NEW_CLIENT]);
    });
  }

  for (const args of [['--project=chromium'], [...FULL_ARGS, '-g', 'LOGIN-02'], [...FULL_ARGS, '5a-login']]) {
    test(`a full suite run with ${args.join(' ')}`, () => {
      const state = { changed: { 'src/Draft.php': 10 }, newClientRun: {}, fullRun: { args } };

      expect(asks(state)).toEqual([FULL_SUITE]);
    });
  }
});

test('a results file that is cut off counts as no run', () => {
  const state = { changed: { 'src/Draft.php': 10 }, newClientRun: {}, fullRun: { cutOff: true } };

  expect(asks(state)).toEqual([FULL_SUITE]);
});

test.describe('the run of the changed spec files', () => {
  const changedSpecs = {
    changed: { 'e2e/tests/5a-login.spec.ts': 10, 'e2e/tests/5b-register.spec.ts': 10 },
    newClientRun: {},
  };

  for (const args of [
    ['5a-login', '5b-register', '--project=chromium'],
    ['tests/5a-login.spec.ts', 'e2e/tests/5b-register.spec.ts', '--project=chromium', '--project=firefox'],
  ]) {
    test(`counts with ${args.join(' ')}`, () => {
      expect(asks({ ...changedSpecs, filteredRun: { args } })).toEqual([]);
    });
  }

  for (const args of [
    ['5a-login', '--project=chromium'],
    ['5a-login', '5b-register', '--project=firefox'],
    ['5a-login', '5b-register', '--project=chromium', '--grep=LOGIN-02'],
    ['5a-login', '5b-register', '--project=chromium', '-g', 'LOGIN-02'],
    ['5a-login.spec.ts:12', '5b-register', '--project=chromium'],
  ]) {
    test(`does not count with ${args.join(' ')}`, () => {
      expect(asks({ ...changedSpecs, filteredRun: { args } })).toEqual([BOTH_SPECS]);
    });
  }

  test('a run that was stopped does not count', () => {
    const filteredRun = { args: ['5a-login', '5b-register', '--project=chromium'], skipped: 1 };

    expect(asks({ ...changedSpecs, filteredRun })).toEqual([BOTH_SPECS]);
  });

  test('a full suite run counts for the changed spec files', () => {
    expect(asks({ ...changedSpecs, fullRun: {} })).toEqual([]);
  });
});
