import { Router } from 'express';

export function createAuthRouter(authController, requireAuth) {
  const router = Router();

  router.post('/register', authController.register);
  router.post('/login', authController.login);
  router.get('/me', requireAuth, authController.currentUser);
  router.post('/logout', authController.logout);

  return router;
}
