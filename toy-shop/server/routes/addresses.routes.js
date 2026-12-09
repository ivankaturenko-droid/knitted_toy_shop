import { Router } from 'express';

export function createAddressesRouter(addressesController, requireAuth) {
  const router = Router();

  router.get('/', requireAuth, addressesController.list);
  router.post('/', requireAuth, addressesController.create);
  router.patch('/:id', requireAuth, addressesController.update);
  router.delete('/:id', requireAuth, addressesController.remove);

  return router;
}
