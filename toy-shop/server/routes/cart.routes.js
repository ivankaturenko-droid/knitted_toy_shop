import { Router } from 'express';

export function createCartRouter(cartController, requireAuth) {
  const router = Router();

  router.get('/', requireAuth, cartController.get);
  router.post('/items', requireAuth, cartController.addItem);
  router.post('/merge', requireAuth, cartController.merge);
  router.patch('/items/:productId', requireAuth, cartController.setQuantity);
  router.delete('/items/:productId', requireAuth, cartController.removeItem);
  router.delete('/', requireAuth, cartController.clear);

  return router;
}
