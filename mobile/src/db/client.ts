import { drizzle } from 'drizzle-orm/expo-sqlite';
import type { Logger } from 'drizzle-orm/logger';
import { openDatabaseSync } from 'expo-sqlite';

import * as schema from './schema';

const sqlite = openDatabaseSync('pennyguin.db');

// SQLite turns foreign keys off for every new connection, and Drizzle runs
// migrations inside a transaction where this pragma is ignored, so it has to
// be set here before anything else touches the database.
sqlite.execSync('PRAGMA foreign_keys = ON');

// Prints the SQL Drizzle generates, with password hashes hidden.
const sqlLogger: Logger = {
  logQuery(query, params) {
    const shown = query.includes('password_hash') ? params.map(() => '?') : params;
    console.log(`Query: ${query} -- params: ${JSON.stringify(shown)}`);
  },
};

export const db = drizzle(sqlite, { schema, logger: __DEV__ ? sqlLogger : false });
