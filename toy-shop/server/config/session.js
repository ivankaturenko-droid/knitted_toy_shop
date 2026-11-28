import session from 'express-session';
import mysqlSession from 'express-mysql-session';
import { pool } from './mysql.js';
import { isProduction, sessionCookieSameSite, sessionSecret } from './env.js';

const MySQLStore = mysqlSession(session);
const sessionLifetime = 8 * 60 * 60 * 1000;
export const sessionCookieName = 'knitted_toy_shop.sid';
export const sessionCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: sessionCookieSameSite,
};

export const sessionStore = new MySQLStore(
  {
    clearExpired: true,
    checkExpirationInterval: 15 * 60 * 1000,
    expiration: sessionLifetime,
    createDatabaseTable: false,
    endConnectionOnClose: false,
    charset: 'utf8mb4_bin',
    schema: {
      tableName: 'sessions',
      columnNames: {
        session_id: 'session_id',
        expires: 'expires',
        data: 'data',
      },
    },
  },
  pool
);

export const sessionMiddleware = session({
  name: sessionCookieName,
  secret: sessionSecret,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: { ...sessionCookieOptions, maxAge: sessionLifetime },
});

export async function closeSessionStore() {
  await sessionStore.close();
}
