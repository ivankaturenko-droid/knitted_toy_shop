import mysql from 'mysql2/promise';
import { drizzle } from 'drizzle-orm/mysql2';
import * as schema from '../src/database/mysql-schema.js';
import { databaseConfig } from './env.js';

if (!databaseConfig.user || !databaseConfig.database) {
  throw new Error('DB_USER and DB_NAME must be set in server/.env.');
}

export const pool = mysql.createPool({
  ...databaseConfig,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
});

export const database = drizzle(pool, { schema, mode: 'default' });

export async function closeDatabase() {
  await pool.end();
}
