import { openDatabaseSync } from 'expo-sqlite';
import { Alert } from 'react-native';

// One row per reviewed photo, so a swipe writes one row however many came before it.
const db = openDatabaseSync('swipe-right.db');
db.execSync(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS decisions (id TEXT PRIMARY KEY NOT NULL, toDelete INTEGER NOT NULL);
`);

export const loadDecisions = () =>
  db.getAllSync<{ id: string; toDelete: number }>(
    'SELECT id, toDelete FROM decisions ORDER BY rowid',
  );

export const saveDecision = (id: string, toDelete: boolean) =>
  attempt(() =>
    db.runSync(
      'INSERT INTO decisions VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET toDelete = excluded.toDelete',
      id,
      toDelete ? 1 : 0,
    ),
  );

export const forgetDecisions = (ids: string[]) =>
  attempt(() =>
    db.withTransactionSync(() => {
      for (const id of ids) db.runSync('DELETE FROM decisions WHERE id = ?', id);
    }),
  );

// A full phone is likely here, and must not crash the app in the middle of a swipe.
function attempt(write: () => void) {
  try {
    write();
  } catch (error) {
    Alert.alert(
      'Could not save your progress',
      `Your iPhone may be out of storage. You can carry on, but this change may be forgotten when you close the app.\n\n${error}`,
    );
  }
}
