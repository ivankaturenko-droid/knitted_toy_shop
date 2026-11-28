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
npm run test:component
npm run test:e2e
```

Наявний `test:e2e` і `db.json` поки обслуговують старий Cypress E2E-стенд на JSON Server. Ці тести ще не адаптовані до серверної авторизації та MySQL, тому не є перевіркою актуального backend.
