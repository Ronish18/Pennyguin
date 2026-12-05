import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import * as schema from './schema';

const sqlite = openDatabaseSync('pennyguin.db');

// SQLite turns foreign keys off for every new connection, and Drizzle runs
// migrations inside a transaction where this pragma is ignored, so it has to
// be set here before anything else touches the database.
sqlite.execSync('PRAGMA foreign_keys = ON');

export const db = drizzle(sqlite, { schema, logger: __DEV__ });
