import { randomUUID } from 'node:crypto';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { toPublicUser } from '../utils/public-user.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const minimumPasswordLength = 8;
const maximumPasswordLength = 128;
const invalidCredentialsMessage = 'Неправильна електронна адреса або пароль.';

function validationError(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function normalizeRegistration(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw validationError('Надайте дані для реєстрації.');
  }

  const { name, lastName, patronymic, email, phone, password } = input;
  if (typeof name !== 'string' || !name.trim()) {
    throw validationError('Ім’я є обов’язковим.');
  }
  if (name.trim().length > 255) {
    throw validationError('Ім’я не може бути довшим за 255 символів.');
  }
  if (lastName != null && typeof lastName !== 'string') {
    throw validationError('Прізвище має бути текстом.');
  }
  if (typeof email !== 'string' || !email.trim()) {
    throw validationError('Email є обов’язковим.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail.length > 320 || !emailPattern.test(normalizedEmail)) {
    throw validationError('Вкажіть коректну email-адресу.');
  }
  if (typeof password !== 'string') {
    throw validationError('Пароль є обов’язковим.');
  }

  const passwordLength = Array.from(password).length;
  if (
    passwordLength < minimumPasswordLength ||
    passwordLength > maximumPasswordLength
  ) {
    throw validationError(
      `Пароль має містити від ${minimumPasswordLength} до ${maximumPasswordLength} символів.`
    );
  }

  const normalizedLastName = lastName?.trim() || null;
  if (normalizedLastName?.length > 255) {
    throw validationError('Прізвище не може бути довшим за 255 символів.');
  }
  if (patronymic != null && typeof patronymic !== 'string') {
    throw validationError('По батькові має бути текстом.');
  }
  const normalizedPatronymic = patronymic?.trim() || null;
  if (normalizedPatronymic?.length > 255) {
    throw validationError('По батькові не може бути довшим за 255 символів.');
  }
  if (phone != null && typeof phone !== 'string') {
    throw validationError('Номер телефону має бути текстом.');
  }

  const normalizedPhone = phone?.trim() || null;
  if (normalizedPhone?.length > 40) {
    throw validationError('Номер телефону не може бути довшим за 40 символів.');
  }

  return {
    name: name.trim(),
    lastName: normalizedLastName,
    patronymic: normalizedPatronymic,
    email: normalizedEmail,
    phone: normalizedPhone,
    password,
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

export function createAuthService(usersRepository) {
  return {
    async register(input) {
      const registration = normalizeRegistration(input);
      const existingUser = await usersRepository.findByEmail(
        registration.email
      );
      if (existingUser) {
        const error = new Error('Користувач із таким email вже існує.');
        error.status = 409;
        throw error;
      }

      const passwordHash = await hashPassword(registration.password);

      let user;
      try {
        user = await usersRepository.create({
          id: randomUUID(),
          name: registration.name,
          lastName: registration.lastName,
          patronymic: registration.patronymic,
          email: registration.email,
          phone: registration.phone,
          passwordHash,
        });
      } catch (error) {
        if (isDuplicateEmailError(error)) {
          const conflict = new Error('Користувач із таким email вже існує.');
          conflict.status = 409;
          throw conflict;
        }
        throw error;
      }

      return toPublicUser(user);
    },

    async authenticate(input) {
      if (
        !input ||
        typeof input !== 'object' ||
        Array.isArray(input) ||
        typeof input.email !== 'string' ||
        typeof input.password !== 'string'
      ) {
        const error = new Error(invalidCredentialsMessage);
        error.status = 401;
        throw error;
      }

      const email = input.email.trim().toLowerCase();
      if (email.length > 320 || !emailPattern.test(email)) {
        const error = new Error(invalidCredentialsMessage);
        error.status = 401;
        throw error;
      }

      const user = await usersRepository.findByEmail(email);
      const passwordMatches = user?.passwordHash
        ? await verifyPassword(user.passwordHash, input.password)
        : false;

      if (!user || !passwordMatches) {
        const error = new Error(invalidCredentialsMessage);
        error.status = 401;
        throw error;
      }

      return toPublicUser(user);
    },

    async getCurrentUser(id) {
      const user = await usersRepository.findById(id);
      return user ? toPublicUser(user) : null;
    },
  };
}
