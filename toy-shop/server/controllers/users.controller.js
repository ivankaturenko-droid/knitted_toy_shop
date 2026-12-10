import { renewAuthenticatedSession } from '../utils/session.js';

function handleExpectedError(error, res, next) {
  if ([400, 404, 409].includes(error.status)) {
    return res
      .status(error.status)
      .json({ success: false, message: error.message });
  }

  const safeError = new Error('Не вдалося обробити профіль користувача.');
  safeError.status = 500;
  return next(safeError);
}

export function createUsersController(usersService) {
  return {
    async getMe(req, res, next) {
      try {
        const user = await usersService.getProfile(req.authUser.id);
        if (!user) {
          return res
            .status(404)
            .json({ success: false, message: 'Користувача не знайдено.' });
        }
        return res.status(200).json({ success: true, data: { user } });
      } catch (error) {
        return handleExpectedError(error, res, next);
      }
    },

    async patchMe(req, res, next) {
      try {
        const user = await usersService.updateProfile(
          req.authUser.id,
          req.body
        );
        if (!user) {
          return res
            .status(404)
            .json({ success: false, message: 'Користувача не знайдено.' });
        }
        return res.status(200).json({ success: true, data: { user } });
      } catch (error) {
        return handleExpectedError(error, res, next);
      }
    },

    async patchPassword(req, res, next) {
      try {
        await usersService.changePassword(
          req.authUser.id,
          req.body,
          req.sessionID
        );
        await renewAuthenticatedSession(req, req.authUser.id);
        return res
          .status(200)
          .json({ success: true, message: 'Пароль успішно змінено.' });
      } catch (error) {
        return handleExpectedError(error, res, next);
      }
    },
  };
}
