# Express backend

The API uses Node.js, Express, MySQL, `mysql2`, Drizzle ORM, Express Session, and Argon2. Local configuration belongs in `server/.env`; never commit that file.

## Setup

1. Copy `.env.example` to `.env` and configure `PORT`, `FRONTEND_ORIGIN`, `SESSION_SECRET`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`.
2. Create the MySQL database with MySQL Workbench or run `npm run db:create` using a MySQL account with database creation permission.
3. From this directory run `npm install` and `npm run db:init`. This applies the committed Drizzle migrations; it does not seed or import data.

## Commands

- `npm run db:create` creates the configured MySQL database if needed.
- `npm run db:generate` generates a migration after changing `src/database/mysql-schema.js`.
- `npm run db:migrate` applies migrations.
- `npm run db:init` checks/applies migrations before server startup.
- `npm run dev` starts the API in watch mode; `npm start` starts it normally.

The health endpoint is `http://localhost:3000/api/health`.
