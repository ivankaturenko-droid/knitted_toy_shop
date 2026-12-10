import { hashPassword, verifyPassword } from '../utils/password.js';
import { toPublicUser } from '../utils/public-user.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const profileFields = new Set([
  'name',
  'lastName',
  'patronymic',
  'email',
  'phone',
]);
const passwordFields = new Set(['currentPassword', 'newPassword']);
const ukrainianPhoneCharacters = /^\+?[\d()\s-]+$/;
const ukrainianPhoneDigits = /^(?:0\d{9}|380\d{9})$/;

function requestError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function requireRecord(input, allowedFields, label) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw requestError(400, `Надайте коректні дані ${label}.`);
  }

  const keys = Object.keys(input);
  if (keys.length === 0 || keys.some((key) => !allowedFields.has(key))) {
    throw requestError(400, `Надайте лише дозволені поля ${label}.`);
  }
}

function normalizeProfile(input) {
  requireRecord(input, profileFields, 'профілю');
  const profile = {};

  if (Object.hasOwn(input, 'name')) {
    if (typeof input.name !== 'string' || !input.name.trim()) {
      throw requestError(400, 'Ім’я є обов’язковим текстовим полем.');
    }
    profile.name = input.name.trim();
    if (profile.name.length > 255) {
      throw requestError(400, 'Ім’я не може бути довшим за 255 символів.');
    }
  }

  if (Object.hasOwn(input, 'lastName')) {
    if (input.lastName !== null && typeof input.lastName !== 'string') {
      throw requestError(400, 'Прізвище має бути текстом або null.');
    }
    profile.lastName = input.lastName?.trim() || null;
    if (profile.lastName?.length > 255) {
      throw requestError(400, 'Прізвище не може бути довшим за 255 символів.');
    }
  }

  if (Object.hasOwn(input, 'patronymic')) {
    if (input.patronymic !== null && typeof input.patronymic !== 'string') {
      throw requestError(400, 'По батькові має бути текстом або null.');
    }
    profile.patronymic = input.patronymic?.trim() || null;
    if (profile.patronymic?.length > 255) {
      throw requestError(
        400,
        'По батькові не може бути довшим за 255 символів.'
      );
    }
  }

  if (Object.hasOwn(input, 'email')) {
    if (typeof input.email !== 'string' || !input.email.trim()) {
      throw requestError(400, 'Email є обов’язковим текстовим полем.');
    }
    profile.email = input.email.trim().toLowerCase();
    if (profile.email.length > 320 || !emailPattern.test(profile.email)) {
      throw requestError(400, 'Вкажіть коректну email-адресу.');
    }
  }

  if (Object.hasOwn(input, 'phone')) {
    if (input.phone !== null && typeof input.phone !== 'string') {
      throw requestError(400, 'Номер телефону має бути текстом або null.');
    }
    profile.phone = input.phone?.trim() || null;
    if (profile.phone) {
      const digits = profile.phone.replace(/\D/g, '');
      if (
        profile.phone.length > 40 ||
        !ukrainianPhoneCharacters.test(profile.phone) ||
        !ukrainianPhoneDigits.test(digits)
      ) {
        throw requestError(
          400,
          'Вкажіть коректний український номер телефону.'
        );
      }
    }
  }

  return profile;
}

function normalizePasswordChange(input) {
  requireRecord(input, passwordFields, 'зміни пароля');
  if (
    typeof input.currentPassword !== 'string' ||
    !input.currentPassword ||
    typeof input.newPassword !== 'string'
  ) {
    throw requestError(400, 'Потрібно вказати поточний і новий пароль.');
  }

  const newPasswordLength = Array.from(input.newPassword).length;
  if (newPasswordLength < 8 || newPasswordLength > 128) {
    throw requestError(400, 'Новий пароль має містити від 8 до 128 символів.');
  }

  return {
    currentPassword: input.currentPassword,
    newPassword: input.newPassword,
  };
}

function isDuplicateEmailError(error) {
  return (
    error?.code === 'ER_DUP_ENTRY' ||
    error?.errno === 1062 ||
    error?.cause?.code === 'ER_DUP_ENTRY' ||
    error?.cause?.errno === 1062
  );
}

export function createUsersService(usersRepository) {
  return {
    async getProfile(id) {
      const user = await usersRepository.findById(id);
      return user ? toPublicUser(user) : null;
    },

    async updateProfile(id, input) {
      const profile = normalizeProfile(input);
      if (profile.email) {
        const existingUser = await usersRepository.findByEmail(profile.email);
        if (existingUser && existingUser.id !== id) {
          throw requestError(409, 'Користувач із таким email вже існує.');
        }
      }

      let user;
      try {
        user = await usersRepository.updateProfile(id, profile);
      } catch (error) {
        if (isDuplicateEmailError(error)) {
          throw requestError(409, 'Користувач із таким email вже існує.');
        }
        throw error;
      }

      return user ? toPublicUser(user) : null;
    },

    async changePassword(id, input, currentSessionId) {
      const { currentPassword, newPassword } = normalizePasswordChange(input);
      const user = await usersRepository.findById(id);
      if (!user) throw requestError(404, 'Користувача не знайдено.');

      if (!(await verifyPassword(user.passwordHash, currentPassword))) {
        throw requestError(400, 'Поточний пароль неправильний.');
      }

      const passwordHash = await hashPassword(newPassword);
      await usersRepository.updatePasswordAndRevokeOtherSessions(
        id,
        passwordHash,
        currentSessionId
      );
    },
  };
}
