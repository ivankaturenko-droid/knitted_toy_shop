import { Router } from 'express';

export function createUsersRouter(usersController, requireAuth) {
  const router = Router();

  router.get('/me', requireAuth, usersController.getMe);
  router.patch('/me/password', requireAuth, usersController.patchPassword);
  router.patch('/me', requireAuth, usersController.patchMe);

  return router;
}
