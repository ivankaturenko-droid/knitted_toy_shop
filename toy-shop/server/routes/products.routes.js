import { Router } from 'express';

export function createProductsRouter(productsController) {
  const router = Router();

  router.get('/', productsController.list);
  router.get('/:id', productsController.getById);

  return router;
}
