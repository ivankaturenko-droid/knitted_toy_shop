import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const serverDirectory = path.resolve(currentDirectory, '..');

dotenv.config({ path: path.join(serverDirectory, '.env') });

const configuredPort = Number(process.env.PORT || 3000);
if (
  !Number.isInteger(configuredPort) ||
  configuredPort < 1 ||
  configuredPort > 65535
) {
  throw new TypeError('PORT must be an integer between 1 and 65535.');
}

export const port = configuredPort;
export const frontendOrigin =
  process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
export const isProduction = process.env.NODE_ENV === 'production';

export const sessionSecret = process.env.SESSION_SECRET || '';
if (sessionSecret.length < 32) {
  throw new Error('SESSION_SECRET must contain at least 32 characters.');
}

export const sessionCookieSameSite = (
  process.env.SESSION_COOKIE_SAME_SITE || 'lax'
).toLowerCase();
if (!['lax', 'strict', 'none'].includes(sessionCookieSameSite)) {
  throw new TypeError('SESSION_COOKIE_SAME_SITE must be lax, strict, or none.');
}
if (sessionCookieSameSite === 'none' && !isProduction) {
  throw new Error(
    'SESSION_COOKIE_SAME_SITE=none requires NODE_ENV=production and HTTPS.'
  );
}

const configuredDatabasePort = Number(process.env.DB_PORT || 3306);
if (
  !Number.isInteger(configuredDatabasePort) ||
  configuredDatabasePort < 1 ||
  configuredDatabasePort > 65535
) {
  throw new TypeError('DB_PORT must be an integer between 1 and 65535.');
}

export const databaseConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: configuredDatabasePort,
  user: process.env.DB_USER || '',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || '',
};
