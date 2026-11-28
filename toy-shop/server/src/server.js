import { closeDatabase, database, pool } from '../config/mysql.js';
import { port } from '../config/env.js';
import { closeSessionStore, sessionStore } from '../config/session.js';
import { createApp } from './app.js';

await sessionStore.onReady();
console.log('MySQL session store connected.');

const app = createApp(database, pool);
const server = app.listen(port, () => {
  console.log(`API listening at http://localhost:${port}`);
});

let shuttingDown = false;

function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received; closing HTTP server and MySQL pool.`);

  server.close(async (error) => {
    try {
      await closeSessionStore();
      await closeDatabase();
    } catch (closeError) {
      console.error('Failed to close MySQL pool:', closeError);
      process.exitCode = 1;
    }

    if (error) {
      console.error('Failed to close HTTP server:', error);
      process.exitCode = 1;
    }
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
server.on('error', async (error) => {
  console.error('HTTP server failed:', error);
  await closeDatabase();
  process.exitCode = 1;
});
