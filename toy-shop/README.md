# Інтернет-магазин в’язаних іграшок

Навчальний магазин: React, Vite та React Router на frontend; Express, MySQL і Drizzle ORM на backend. Авторизація використовує серверні сесії у MySQL.

## Встановлення та запуск

У корені проєкту:

```sh
npm install
npm run dev
```

У другому терміналі:

```sh
npm --prefix server install
npm run server:dev
```

Перед запуском backend налаштуйте `server/.env` за зразком `server/.env.example` і переконайтеся, що MySQL запущений та база даних створена. Команди створення бази й застосування міграцій описані у [server/README.md](server/README.md).

Vite проксує API-запити до Express на порту `3000`. Перевірка стану: `http://localhost:3000/api/health`.

## Основні API-маршрути

- Товари: `GET /api/products`, `GET /api/products/:id`.
- Авторизація: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`.
- Профіль: `GET /api/users/me`, `PATCH /api/users/me`, `PATCH /api/users/me/password`.
- Замовлення: `POST /api/orders`, `GET /api/orders`.

## Перевірки

```sh
npm run lint
npm run format
npm run build
npm test
npm run test:component
```

`npm test` запускає компонентні тести Cypress.

### E2E-тести Cypress

```sh
npm run test:e2e
npm run test:e2e:open
```

Обидві команди запускають Vite dev server на `127.0.0.1:5174`; headless-команда
завершує сервер після прогону. E2E-сценарії перехоплюють API-запити й
використовують лише синтетичні тестові дані, тому для них не потрібні backend,
MySQL чи реальні облікові записи.
