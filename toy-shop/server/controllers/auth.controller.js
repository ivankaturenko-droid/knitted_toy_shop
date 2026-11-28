import { sessionCookieName, sessionCookieOptions } from '../config/session.js';
import { renewAuthenticatedSession } from '../utils/session.js';

export function createAuthController(authService) {
  return {
    async register(req, res, next) {
      try {
        const user = await authService.register(req.body);
        await renewAuthenticatedSession(req, user.id);

        return res.status(201).json({ success: true, data: { user } });
      } catch (error) {
        if (error.status === 400 || error.status === 409) {
          return res
            .status(error.status)
            .json({ success: false, message: error.message });
        }

        const safeError = new Error('Не вдалося завершити реєстрацію.');
        safeError.status = 500;
        return next(safeError);
      }
    },

    async login(req, res, next) {
      try {
        const user = await authService.authenticate(req.body);
        await renewAuthenticatedSession(req, user.id);

        return res.status(200).json({ success: true, data: { user } });
      } catch (error) {
        if (error.status === 401) {
          return res.status(401).json({
            success: false,
            message: 'Неправильна електронна адреса або пароль.',
          });
        }

        const safeError = new Error('Не вдалося виконати вхід.');
        safeError.status = 500;
        return next(safeError);
      }
    },

    currentUser(req, res) {
      return res.status(200).json({
        success: true,
        data: { user: req.authUser },
      });
    },

    async logout(req, res, next) {
      try {
        await new Promise((resolve, reject) => {
          req.session.destroy((error) => {
            if (error) reject(error);
            else resolve();
          });
        });

        res.clearCookie(sessionCookieName, {
          path: '/',
          ...sessionCookieOptions,
        });
        return res.status(200).json({
          success: true,
          message: 'Вихід виконано.',
        });
      } catch {
        const safeError = new Error('Не вдалося завершити сесію.');
        safeError.status = 500;
        return next(safeError);
      }
    },
  };
}
