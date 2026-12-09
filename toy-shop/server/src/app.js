import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { frontendOrigin } from '../config/env.js';
import { sessionMiddleware } from '../config/session.js';
import { createAuthController } from '../controllers/auth.controller.js';
import { createProductsController } from '../controllers/products.controller.js';
import { createOrdersController } from '../controllers/orders.controller.js';
import { createUsersController } from '../controllers/users.controller.js';
import { createCartController } from '../controllers/cart.controller.js';
import { createAddressesController } from '../controllers/addresses.controller.js';
import { createRequireAuth } from '../middleware/require-auth.js';
import { createUsersRepository } from '../repositories/users.repository.js';
import { createCartRepository } from '../repositories/cart.repository.js';
import { createAddressesRepository } from '../repositories/addresses.repository.js';
import { createAuthRouter } from '../routes/auth.routes.js';
import { createProductsRouter } from '../routes/products.routes.js';
import { createOrdersRouter } from '../routes/orders.routes.js';
import { createUsersRouter } from '../routes/users.routes.js';
import { createCartRouter } from '../routes/cart.routes.js';
import { createAddressesRouter } from '../routes/addresses.routes.js';
import { createAuthService } from '../services/auth.service.js';
import { createProductsService } from '../services/products.service.js';
import { createOrdersService } from '../services/orders.service.js';
import { createUsersService } from '../services/users.service.js';
import { createCartService } from '../services/cart.service.js';
import { createAddressesService } from '../services/addresses.service.js';
import { createProductsRepository } from '../repositories/products.repository.js';
import { createOrdersRepository } from '../repositories/orders.repository.js';

export function createApp(database, pool) {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: frontendOrigin, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(sessionMiddleware);

  const usersRepository = createUsersRepository(database);
  const authService = createAuthService(usersRepository);
  const authController = createAuthController(authService);
  const requireAuth = createRequireAuth(authService);
  app.use('/api/auth', createAuthRouter(authController, requireAuth));

  const usersService = createUsersService(usersRepository);
  const usersController = createUsersController(usersService);
  app.use('/api/users', createUsersRouter(usersController, requireAuth));

  const cartRepository = createCartRepository(database);
  const cartService = createCartService(cartRepository);
  const cartController = createCartController(cartService);
  const cartRouter = createCartRouter(cartController, requireAuth);
  app.use('/api/cart', cartRouter);
  app.use('/cart', cartRouter);

  const addressesRepository = createAddressesRepository(database);
  const addressesService = createAddressesService(addressesRepository);
  const addressesController = createAddressesController(addressesService);
  const addressesRouter = createAddressesRouter(
    addressesController,
    requireAuth
  );
  app.use('/api/addresses', addressesRouter);
  app.use('/addresses', addressesRouter);

  const ordersRepository = createOrdersRepository(database);
  const ordersService = createOrdersService(ordersRepository);
  const ordersController = createOrdersController(ordersService);
  const ordersRouter = createOrdersRouter(ordersController, requireAuth);
  app.use('/api/orders', ordersRouter);
  // Vite's current proxy strips `/api` from order requests.
  app.use('/orders', ordersRouter);

  const productsRepository = createProductsRepository(database);
  const productsService = createProductsService(productsRepository);
  const productsController = createProductsController(productsService);

  const productsRouter = createProductsRouter(productsController);
  app.use('/api/products', productsRouter);
  // Vite's existing development proxy removes `/api` before forwarding.
  app.use('/products', productsRouter);

  app.get('/api/health', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.status(200).json({
        status: 'ok',
        message: 'API працює.',
        database: 'connected',
      });
    } catch {
      res.status(503).json({
        status: 'error',
        message: 'API недоступне: немає з’єднання з базою даних.',
        database: 'disconnected',
      });
    }
  });

  app.use((_req, res) => {
    res.status(404).json({
      status: 'error',
      message: 'Маршрут не знайдено.',
    });
  });

  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    const status = Number.isInteger(error.status) ? error.status : 500;
    const message =
      error.type === 'entity.parse.failed'
        ? 'Тіло запиту містить некоректний JSON.'
        : status < 500
          ? error.message
          : 'Внутрішня помилка сервера.';

    if (status >= 500) console.error(error);
    res.status(status).json({ status: 'error', message });
  });

  return app;
}
