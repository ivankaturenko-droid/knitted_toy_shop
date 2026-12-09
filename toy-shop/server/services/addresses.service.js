import { randomUUID } from 'node:crypto';

const addressFields = new Set([
  'recipient',
  'phone',
  'city',
  'street',
  'building',
  'apartment',
  'postalCode',
  'isDefault',
]);
const phoneCharactersPattern = /^\+?[\d()\s-]+$/;
const ukrainianPhonePattern = /^(?:0\d{9}|380\d{9})$/;

function requestError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function normalizeText(
  input,
  field,
  { required = false, maxLength = 255 } = {}
) {
  if (typeof input !== 'string') {
    if (!required && input == null) return null;
    throw requestError(400, `Поле «${field}» має бути текстом.`);
  }
  const value = input.trim();
  if (required && !value) {
    throw requestError(400, `Заповніть поле «${field}».`);
  }
  if (value.length > maxLength) {
    throw requestError(
      400,
      `Поле «${field}» не може бути довшим за ${maxLength} символів.`
    );
  }
  return value || null;
}

function normalizeAddress(input, { partial = false } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw requestError(400, 'Надайте коректні дані адреси.');
  }
  const keys = Object.keys(input);
  if (
    keys.length === 0 ||
    keys.some((key) => !addressFields.has(key)) ||
    (!partial &&
      ['recipient', 'phone', 'city', 'street', 'building', 'postalCode'].some(
        (key) => !Object.hasOwn(input, key)
      ))
  ) {
    throw requestError(400, 'Надайте лише дозволені поля адреси.');
  }

  const address = {};
  const stringFields = {
    recipient: ['отримувач', true, 255],
    phone: ['телефон', true, 40],
    city: ['місто', true, 255],
    street: ['вулиця', true, 255],
    building: ['номер будинку', true, 100],
    apartment: ['квартира', false, 100],
    postalCode: ['поштовий індекс', true, 5],
  };
  for (const [field, [label, required, maxLength]] of Object.entries(
    stringFields
  )) {
    if (partial && !Object.hasOwn(input, field)) continue;
    address[field] = normalizeText(input[field], label, {
      required,
      maxLength,
    });
  }

  if (Object.hasOwn(address, 'phone')) {
    const digits = address.phone.replace(/\D/g, '');
    if (
      !phoneCharactersPattern.test(address.phone) ||
      !ukrainianPhonePattern.test(digits)
    ) {
      throw requestError(400, 'Вкажіть коректний український номер телефону.');
    }
  }
  if (
    Object.hasOwn(address, 'postalCode') &&
    !/^\d{5}$/.test(address.postalCode)
  ) {
    throw requestError(400, 'Поштовий індекс має містити 5 цифр.');
  }
  if (Object.hasOwn(input, 'isDefault')) {
    if (typeof input.isDefault !== 'boolean') {
      throw requestError(400, 'Поле основної адреси має бути логічним.');
    }
    address.isDefault = input.isDefault;
  }

  return address;
}

function validateAddressId(addressId) {
  if (typeof addressId !== 'string' || !addressId || addressId.length > 64) {
    throw requestError(400, 'Некоректний ідентифікатор адреси.');
  }
  return addressId;
}

export function createAddressesService(addressesRepository) {
  return {
    list(userId) {
      return addressesRepository.findAllByUserId(userId);
    },

    async create(userId, input) {
      const address = normalizeAddress(input);
      const created = await addressesRepository.create(userId, {
        ...address,
        id: randomUUID(),
      });
      if (!created) throw requestError(404, 'Користувача не знайдено.');
      return created;
    },

    async update(userId, addressIdInput, input) {
      const addressId = validateAddressId(addressIdInput);
      const changes = normalizeAddress(input, { partial: true });
      const updated = await addressesRepository.update(
        userId,
        addressId,
        changes
      );
      if (!updated) throw requestError(404, 'Адресу не знайдено.');
      return updated;
    },

    async remove(userId, addressIdInput) {
      const addressId = validateAddressId(addressIdInput);
      const removed = await addressesRepository.remove(userId, addressId);
      if (!removed) throw requestError(404, 'Адресу не знайдено.');
    },
  };
}
