import { migrate } from 'drizzle-orm/mysql2/migrator';
import { closeDatabase, database } from '../../config/mysql.js';

try {
  await migrate(database, { migrationsFolder: './drizzle' });
  console.log('MySQL migrations are up to date.');
} finally {
  await closeDatabase();
}
