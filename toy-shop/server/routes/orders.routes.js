import { Router } from 'express';

export function createOrdersRouter(ordersController, requireAuth) {
  const router = Router();

  router.post('/', requireAuth, ordersController.create);
  router.get('/', requireAuth, ordersController.list);
  router.patch('/:id/cancel', requireAuth, ordersController.cancel);

  return router;
}
