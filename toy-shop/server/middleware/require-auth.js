function unauthorized(res) {
  return res
    .status(401)
    .json({ success: false, message: 'Потрібно увійти до облікового запису.' });
}

function destroySession(request) {
  return new Promise((resolve) => {
    if (!request.session) return resolve();
    request.session.destroy(() => resolve());
  });
}

export function createRequireAuth(authService) {
  return async function requireAuth(req, res, next) {
    const userId = req.session?.userId;
    if (typeof userId !== 'string' || !userId) return unauthorized(res);

    try {
      const user = await authService.getCurrentUser(userId);
      if (!user) {
        await destroySession(req);
        return unauthorized(res);
      }

      req.authUser = user;
      return next();
    } catch {
      const safeError = new Error('Не вдалося перевірити сесію.');
      safeError.status = 500;
      return next(safeError);
    }
  };
}
