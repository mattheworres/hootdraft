import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test } from '../helpers/test';

// These tests check bin/check-e2e-fresh, which decides the hand-off runs. They are not inventory rows.

const CHECK = join(__dirname, '..', '..', 'bin', 'check-e2e-fresh');

const BUILD = '`npm run build` in client/';
const NEW_CLIENT = '`E2E_CLIENT=angular npx playwright test --project=chromium` in e2e/';
const FULL_SUITE = '`npx playwright test --project=chromium --project=helpers` in e2e/';
const specRun = (...files: string[]) => `\`npx playwright test ${files.join(' ')} --project=chromium\` in e2e/`;

const FULL_ARGS = ['--project=chromium', '--project=helpers'];

type ResultsFile = { folder: string; args: string[] };

const FULL_RUN: ResultsFile = { folder: 'test-results', args: FULL_ARGS };
const NEW_CLIENT_RUN: ResultsFile = { folder: 'test-results-angular', args: ['--project=chromium'] };
const filteredResults = (args: string[]): ResultsFile => ({ folder: 'test-results-filtered', args });

const COMMITTED = 'committed';

const HOUR = 3_600_000;
const start = Date.now() - HOUR;
/** A time, in minutes after the last commit. */
const minute = (minutes: number) => new Date(start + minutes * 60_000);

/** A repository of its own, so that the Git settings and hooks of this machine don't apply. */
class Repository {
  readonly root = mkdtempSync(join(tmpdir(), 'hand-off-'));
  private readonly env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

  constructor(...committed: string[]) {
    repositories.push(this);
    this.git('init', '-q');
    this.git('config', 'user.name', 'Test');
    this.git('config', 'user.email', 'test@example.com');
    committed.forEach((file) => this.write(file, COMMITTED, minute(0)));
    this.git('add', '-A');
    this.git('commit', '-q', '--allow-empty', '-m', 'start');
  }

  /** A repository with `file` committed and then deleted. */
  static withDeleted(file: string): Repository {
    return new Repository(file).remove(file);
  }

  private git(...args: string[]): void {
    const result = spawnSync('git', args, { cwd: this.root, env: this.env, encoding: 'utf8' });
    expect(result.status, result.stderr).toBe(0);
  }

  private write(file: string, content: string, at: Date): void {
    const path = join(this.root, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
    utimesSync(path, at, at);
    utimesSync(dirname(path), at, at);
  }

  change(file: string, at = minute(10)): this {
    this.write(file, 'changed', at);

    return this;
  }

  remove(file: string, at = minute(10)): this {
    rmSync(join(this.root, file));
    utimesSync(join(this.root, dirname(file)), at, at);

    return this;
  }

  revert(file: string, at: Date): this {
    this.write(file, COMMITTED, at);

    return this;
  }

  rename(from: string, to: string): this {
    this.git('mv', from, to);

    return this;
  }

  build(at = minute(20)): this {
    this.write('client/dist/browser/index.html', 'built', at);

    return this;
  }

  results(
    { folder, args }: ResultsFile,
    { at = minute(30), unexpected = 0, flaky = 0, skipped = 0, errors = [] as object[], cutOff = false } = {},
  ) {
    const report = {
      config: { argv: ['node', 'playwright', 'test', ...args] },
      errors,
      stats: { startTime: at.toISOString(), unexpected, flaky, skipped },
    };
    const json = JSON.stringify(report);
    // A run that was stopped while it wrote the file leaves only its start
    this.write(`e2e/${folder}/results.json`, cutOff ? json.slice(0, 10) : json, at);

    return this;
  }

  fullRun(options = {}): this {
    return this.results(FULL_RUN, options);
  }

  newClientRun(options = {}): this {
    return this.results(NEW_CLIENT_RUN, options);
  }

  check() {
    return spawnSync(process.execPath, [CHECK], { cwd: this.root, env: this.env, encoding: 'utf8' });
  }

  /** The commands that the check asks for. None means that it passes. */
  asks(): string[] {
    const { status, stderr } = this.check();
    const commands = [...stderr.matchAll(/`[^`]+` in \w+\//g)].map(([command]) => command);
    expect(status, stderr).toBe(commands.length === 0 ? 0 : 2);

    return commands;
  }
}

let repositories: Repository[] = [];

test.afterEach(() => {
  repositories.forEach(({ root }) => rmSync(root, { recursive: true, force: true }));
  repositories = [];
});

test.describe('changes that need no run', () => {
  test('no change needs no run', () => {
    expect(new Repository('src/Draft.php').asks()).toEqual([]);
  });

  test('notes, documents, PHPUnit tests, and agent and CI settings need no run', () => {
    const repo = new Repository()
      .change('CLAUDE.md')
      .change('client/README.md')
      .change('docs/adr/notes.txt')
      .change('.scratch/feature/issues/01.md')
      .change('tests/Functional/DraftTest.php')
      .change('.claude/settings.json')
      .change('.kiro/steering/KIRO.md')
      .change('.github/workflows/ci.yml');

    expect(repo.asks()).toEqual([]);
  });
});

test.describe('a change of one kind of file', () => {
  test('a change in client/ needs a build and the new client only', () => {
    const repo = new Repository().change('client/src/app.ts');

    expect(repo.asks()).toEqual([BUILD, NEW_CLIENT]);
    expect(repo.build().newClientRun().asks()).toEqual([]);
  });

  for (const file of ['e2e/screenshots/screens.ts', 'docs/flow-inventory.md']) {
    test(`a change of ${file} needs the new client only`, () => {
      const repo = new Repository().change(file);

      expect(repo.asks()).toEqual([NEW_CLIENT]);
      expect(repo.newClientRun().asks()).toEqual([]);
    });
  }

  test('a changed spec file needs the new client and that spec file', () => {
    const repo = new Repository().change('e2e/tests/5a-login.spec.ts');

    expect(repo.asks()).toEqual([NEW_CLIENT, specRun('5a-login.spec.ts')]);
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
      const repo = new Repository().change(file);

      expect(repo.asks()).toEqual([NEW_CLIENT, FULL_SUITE]);
      expect(repo.newClientRun().fullRun().asks()).toEqual([]);
    });
  }

  test('a file in the root that the check does not know needs the full suite', () => {
    expect(new Repository().change('something-new.toml').asks()).toEqual([NEW_CLIENT, FULL_SUITE]);
  });
});

test.describe('a mix of changes', () => {
  test('a mix of changes asks for every run that applies, and the full suite covers a spec file', () => {
    const repo = new Repository()
      .change('client/src/app.ts')
      .change('e2e/tests/5a-login.spec.ts')
      .change('src/Draft.php');

    expect(repo.asks()).toEqual([BUILD, NEW_CLIENT, FULL_SUITE]);
    expect(repo.build().newClientRun().fullRun().asks()).toEqual([]);
  });

  test('a spec file that changed after the full suite needs only its own run', () => {
    const repo = new Repository()
      .change('src/Draft.php')
      .fullRun()
      .change('e2e/tests/5a-login.spec.ts', minute(40))
      .newClientRun({ at: minute(50) });

    expect(repo.asks()).toEqual([specRun('5a-login.spec.ts')]);
  });
});

test.describe('the message', () => {
  test('the message names each run, its command, and the newest file that needs it', () => {
    const repo = new Repository().change('src/Draft.php').change('client/src/app.ts', minute(12));

    expect(repo.check().stderr).toBe(
      'E2E suite not verified:\n' +
        `- Build of the new client, for client/src/app.ts: ${BUILD}\n` +
        `- New client, for client/src/app.ts: ${NEW_CLIENT}\n` +
        `- AngularJS, full suite, for src/Draft.php: ${FULL_SUITE}\n`,
    );
  });
});

test.describe('deleted and renamed files', () => {
  test('a deleted file needs the runs of a changed one', () => {
    expect(Repository.withDeleted('src/Draft.php').asks()).toEqual([NEW_CLIENT, FULL_SUITE]);
    expect(Repository.withDeleted('e2e/tests/helpers.spec.ts').asks()).toEqual([NEW_CLIENT, FULL_SUITE]);
  });

  test('a run older than a deletion does not count', () => {
    const repo = new Repository('src/Draft.php').newClientRun().fullRun().remove('src/Draft.php', minute(40));

    expect(repo.asks()).toEqual([NEW_CLIENT, FULL_SUITE]);
  });

  // Each run replaces folders in e2e/, so the time of e2e/ and of the root can't date a deletion
  for (const file of ['e2e/global-setup.ts', 'phinx.php']) {
    test(`the deletion of ${file} needs its runs, and any passing run counts`, () => {
      const repo = Repository.withDeleted(file);

      expect(repo.asks()).toEqual([NEW_CLIENT, FULL_SUITE]);
      expect(
        repo
          .newClientRun({ at: minute(5) })
          .fullRun({ at: minute(5) })
          .asks(),
      ).toEqual([]);
    });
  }

  test('a deleted spec file leaves nothing to run on AngularJS', () => {
    expect(Repository.withDeleted('e2e/tests/5a-login.spec.ts').asks()).toEqual([NEW_CLIENT]);
  });

  test('a renamed spec file needs the run of its new name, though it keeps the time of the old one', () => {
    const repo = new Repository('e2e/tests/old.spec.ts')
      .newClientRun()
      .fullRun()
      .rename('e2e/tests/old.spec.ts', 'e2e/tests/new.spec.ts');

    expect(repo.asks()).toEqual([NEW_CLIENT, specRun('new.spec.ts')]);
  });
});

test.describe('the build of the new client', () => {
  test('a build older than the last change in client/ is not enough', () => {
    const repo = new Repository().change('client/src/app.ts', minute(25)).build(minute(20)).newClientRun();

    expect(repo.asks()).toEqual([BUILD, NEW_CLIENT]);
  });

  test('a build of a change that was reverted is not enough', () => {
    const repo = new Repository('client/src/app.ts').build().change('docs/flow-inventory.md').newClientRun();
    repo.revert('client/src/app.ts', minute(25));

    expect(repo.asks()).toEqual([BUILD, NEW_CLIENT]);
  });

  test('a run that started before the build does not count, because it tested the older build', () => {
    const repo = new Repository()
      .change('client/src/app.ts')
      .newClientRun({ at: minute(15) })
      .build(minute(20));

    expect(repo.asks()).toEqual([NEW_CLIENT]);
  });
});

test.describe('a run that does not count', () => {
  for (const [why, options] of [
    ['older than the change', { at: minute(5) }],
    ['with an unexpected test', { unexpected: 1 }],
    ['with a flaky test', { flaky: 1 }],
    ['that was stopped, so some tests did not run', { skipped: 1 }],
    ['with an error outside the tests', { errors: [{ message: 'a spec file does not load' }] }],
  ] as const) {
    test(`a run ${why}`, () => {
      const repo = new Repository().change('src/Draft.php').newClientRun(options).fullRun(options);

      expect(repo.asks()).toEqual([NEW_CLIENT, FULL_SUITE]);
    });
  }

  for (const args of [
    ['--project=chromium', '--grep=LOGIN-02'],
    ['5a-login', '--project=chromium'],
    ['--project=firefox'],
  ]) {
    test(`a run on the new client with ${args.join(' ')}`, () => {
      const repo = new Repository().change('docs/flow-inventory.md').results({ ...NEW_CLIENT_RUN, args });

      expect(repo.asks()).toEqual([NEW_CLIENT]);
    });
  }

  for (const args of [['--project=chromium'], [...FULL_ARGS, '-g', 'LOGIN-02'], [...FULL_ARGS, '5a-login']]) {
    test(`a full suite run with ${args.join(' ')}`, () => {
      const repo = new Repository()
        .change('src/Draft.php')
        .newClientRun()
        .results({ ...FULL_RUN, args });

      expect(repo.asks()).toEqual([FULL_SUITE]);
    });
  }
});

test('a results file that is cut off counts as no run', () => {
  const repo = new Repository().change('src/Draft.php').newClientRun();
  repo.fullRun({ cutOff: true });

  expect(repo.asks()).toEqual([FULL_SUITE]);
});

test.describe('the run of the changed spec files', () => {
  const changedSpecs = () =>
    new Repository().change('e2e/tests/5a-login.spec.ts').change('e2e/tests/5b-register.spec.ts').newClientRun();
  const bothSpecs = specRun('5a-login.spec.ts', '5b-register.spec.ts');

  for (const args of [
    ['5a-login', '5b-register', '--project=chromium'],
    ['tests/5a-login.spec.ts', 'e2e/tests/5b-register.spec.ts', '--project=chromium', '--project=firefox'],
  ]) {
    test(`counts with ${args.join(' ')}`, () => {
      expect(changedSpecs().results(filteredResults(args)).asks()).toEqual([]);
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
      expect(changedSpecs().results(filteredResults(args)).asks()).toEqual([bothSpecs]);
    });
  }

  test('a run that was stopped does not count', () => {
    const repo = changedSpecs().results(filteredResults(['5a-login', '5b-register', '--project=chromium']), {
      skipped: 1,
    });

    expect(repo.asks()).toEqual([bothSpecs]);
  });

  test('a full suite run counts for the changed spec files', () => {
    expect(changedSpecs().fullRun().asks()).toEqual([]);
  });
});
