import mysql from 'mysql2/promise';
import { DATABASE } from './stack';

/**
 * Server time for tests. The Playwright clock moves client timers only, so a test that needs the server to see a
 * different time moves a stored timestamp into the past. This file is the only code that writes test state to the E2E database:
 * everything else goes through the API. Add a function here before you write a timestamp from anywhere else.
 */

// stack/e2e.env sets CACHE_SECONDS=1: the API can answer from a cached Draft row for this long after the write
const DRAFT_CACHE_MS = 2_000;

/** How long before now, for example `{ minutes: 11 }`. */
export interface Age {
  seconds?: number;
  minutes?: number;
  hours?: number;
}

/** A timestamp column and the column that finds its row. */
interface TimestampColumn {
  table: string;
  column: string;
  keyColumn: string;
}

const DRAFT_START: TimestampColumn = { table: 'draft', column: 'draft_start_time', keyColumn: 'draft_id' };
const DRAFT_END: TimestampColumn = { table: 'draft', column: 'draft_end_time', keyColumn: 'draft_id' };
const DRAFT_CREATE: TimestampColumn = { table: 'draft', column: 'draft_create_time', keyColumn: 'draft_id' };
const DRAFT_STATS_GENERATED: TimestampColumn = {
  table: 'draft',
  column: 'draft_stats_generated',
  keyColumn: 'draft_id',
};
const PICK_TIME: TimestampColumn = { table: 'players', column: 'pick_time', keyColumn: 'player_id' };
const EMAIL_VERIFICATION_KEY_CREATED: TimestampColumn = {
  table: 'users',
  column: 'emailVerificationKeyCreated',
  keyColumn: 'email',
};
const RESET_KEY_CREATED: TimestampColumn = { table: 'users', column: 'resetKeyCreated', keyColumn: 'email' };

/** Sets when the Draft went In Progress. The Pick Timer of the first Pick counts from here. */
export async function setDraftStartTime(draftId: number, ago: Age): Promise<void> {
  await writeTimestamp(DRAFT_START, draftId, ago);
  await waitForDraftCacheToExpire();
}

/** Sets when the Draft was created. The Draft list shows the newest Draft first. */
export async function setDraftCreateTime(draftId: number, ago: Age): Promise<void> {
  await writeTimestamp(DRAFT_CREATE, draftId, ago);
}

/** Sets when the Draft became Complete. The API permits Depth Chart changes for ten minutes after this. */
export async function setDraftEndTime(draftId: number, ago: Age): Promise<void> {
  await writeTimestamp(DRAFT_END, draftId, ago);
  await waitForDraftCacheToExpire();
}

/** Sets when the Draft Stats were generated. The Admin Draft Stats screen shows the date. */
export async function setDraftStatsGeneratedTime(draftId: number, ago: Age): Promise<void> {
  // No cache wait: the Admin Drafts list reads the draft table, not the cached row
  await writeTimestamp(DRAFT_STATS_GENERATED, draftId, ago);
}

/**
 * Sets how long the Pick took. The API measures it against the wall clock when the Pick is entered, and the Draft Stats
 * are made from it.
 */
export async function setPickDuration(pickId: number, seconds: number): Promise<void> {
  await withConnection(async (connection) => {
    const [result] = await connection.execute<mysql.ResultSetHeader>(
      'UPDATE `players` SET `pick_duration` = ? WHERE `player_id` = ?',
      [seconds, pickId],
    );

    if (result.affectedRows !== 1) {
      throw new Error(`No row in players has player_id = ${pickId}, so its duration was not set`);
    }
  });
}

/** Sets when the Pick was selected. The Pick Timer of the next Pick counts from here. */
export async function setPickTime(pickId: number, ago: Age): Promise<void> {
  await writeTimestamp(PICK_TIME, pickId, ago);
}

/** Sets when the API issued the Email Verification Key of the user. The key expires 48 hours later. */
export async function setEmailVerificationKeyTime(email: string, ago: Age): Promise<void> {
  await writeTimestamp(EMAIL_VERIFICATION_KEY_CREATED, email.toLowerCase(), ago);
}

/** Sets when the API issued the Reset Key of the user. The key expires one hour later. */
export async function setResetKeyTime(email: string, ago: Age): Promise<void> {
  await writeTimestamp(RESET_KEY_CREATED, email.toLowerCase(), ago);
}

/**
 * Puts a Complete Draft back to "Never generated": no Draft Stats row and no stats timestamp. The API makes the Draft
 * Stats with the last Pick, so no setup call leaves a Complete Draft without them.
 */
export async function forgetDraftStats(draftId: number): Promise<void> {
  await withConnection(async (connection) => {
    await connection.execute('DELETE FROM `draft_stats` WHERE `draft_id` = ?', [draftId]);
    const [result] = await connection.execute<mysql.ResultSetHeader>(
      'UPDATE `draft` SET `draft_stats_generated` = NULL WHERE `draft_id` = ?',
      [draftId],
    );

    if (result.affectedRows !== 1) {
      throw new Error(`No row in draft has draft_id = ${draftId}, so its stats were not forgotten`);
    }
  });
  await waitForDraftCacheToExpire();
}

async function withConnection<T>(work: (connection: mysql.Connection) => Promise<T>): Promise<T> {
  const connection = await mysql.createConnection({
    host: DATABASE.host,
    port: DATABASE.port,
    database: DATABASE.database,
    user: DATABASE.user,
    password: DATABASE.password,
  });

  try {
    return await work(connection);
  } finally {
    await connection.end();
  }
}

// Table and column names come from the constants above only, never from a test
async function writeTimestamp(
  { table, column, keyColumn }: TimestampColumn,
  key: number | string,
  ago: Age,
): Promise<void> {
  await withConnection(async (connection) => {
    const seconds = (ago.seconds ?? 0) + (ago.minutes ?? 0) * 60 + (ago.hours ?? 0) * 3600;
    // The database clock sets the time, as it does for the API. The clock of the machine that runs the tests
    // can differ from it: the Docker VM clock falls behind when a laptop sleeps.
    const [result] = await connection.execute<mysql.ResultSetHeader>(
      `UPDATE \`${table}\` SET \`${column}\` = UTC_TIMESTAMP() - INTERVAL ? SECOND WHERE \`${keyColumn}\` = ?`,
      [seconds, key],
    );

    if (result.affectedRows !== 1) {
      throw new Error(`No row in ${table} has ${keyColumn} = ${key}, so ${column} was not set`);
    }
  });
}

function waitForDraftCacheToExpire(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, DRAFT_CACHE_MS));
}
