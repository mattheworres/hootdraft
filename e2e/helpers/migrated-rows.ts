import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const INVENTORY = join(__dirname, '..', '..', 'docs', 'flow-inventory.md');

/**
 * The IDs of the inventory rows that a pull request of Phases 5 to 8 moved to the new client: the rows with a
 * value in the "Migrated" column. An empty cell or "No" is not migrated.
 */
export function migratedRowIds(inventory: string): string[] {
  const ids: string[] = [];
  let migratedColumn = -1;

  for (const line of inventory.split('\n')) {
    const cells = line.split('|').map((cell) => cell.trim());

    if (cells[1] === 'ID') {
      migratedColumn = cells.indexOf('Migrated');
    } else if (isMigratedRow(cells, migratedColumn)) {
      ids.push(cells[1]);
    }
  }

  return ids;
}

function isMigratedRow(cells: string[], migratedColumn: number): boolean {
  const migrated = cells[migratedColumn] ?? '';

  return migratedColumn > 0 && /^[A-Z]+-\d+$/.test(cells[1]) && migrated !== '' && migrated.toLowerCase() !== 'no';
}

/** Matches the titles of the tests of the migrated rows. With no migrated row, it matches no test. */
export function migratedRowsGrep(inventory = readFileSync(INVENTORY, 'utf8')): RegExp {
  const ids = migratedRowIds(inventory);

  return ids.length === 0 ? /$^/ : new RegExp(`\\b(?:${ids.join('|')}) `);
}
