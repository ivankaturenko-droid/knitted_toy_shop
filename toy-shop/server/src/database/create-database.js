import mysql from 'mysql2/promise';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { databaseConfig } from '../../config/env.js';

export async function createDatabase() {
  if (!/^[A-Za-z0-9_]+$/.test(databaseConfig.database)) {
    throw new TypeError(
      'DB_NAME may contain only letters, numbers, and underscores.'
    );
  }

  const connection = await mysql.createConnection({
    host: databaseConfig.host,
    port: databaseConfig.port,
    user: databaseConfig.user,
    password: databaseConfig.password,
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${databaseConfig.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`
    );
    console.log(`MySQL database is ready: ${databaseConfig.database}`);
  } finally {
    await connection.end();
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  await createDatabase();
}
