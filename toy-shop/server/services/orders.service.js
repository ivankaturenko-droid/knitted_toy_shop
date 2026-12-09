import { randomUUID } from 'node:crypto';

const MAX_ITEMS = 100;
const MAX_MYSQL_UNSIGNED_INT = 4_294_967_295;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneCharactersPattern = /^\+?[\d()\s-]+$/;
const ukrainianPhonePattern = /^(?:0\d{9}|380\d{9})$/;

const deliveryMethods = {
  novaPoshtaBranch: 'Нова пошта — відділення',
  novaPoshtaLocker: 'Нова пошта — поштомат',
  ukrposhta: 'Укрпошта',
};

const ORDER_STATUSES = {
  NEW: 'Нове',
  CONFIRMED: 'Підтверджено',
  PROCESSING: 'Обробляється',
  CANCELLED: 'Скасовано',
};

const CANCELLABLE_ORDER_STATUSES = [
  ORDER_STATUSES.NEW,
  ORDER_STATUSES.CONFIRMED,
  ORDER_STATUSES.PROCESSING,
];

const paymentMethods = {
  cashOnDelivery: 'Оплата при отриманні',
  cardDemo: 'Оплата на банківську картку',
};

function requestError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function readText(value, field, { required = false, maxLength = 255 } = {}) {
  if (typeof value !== 'string') {
    if (!required && value == null) return '';
    throw requestError(400, `Поле «${field}» має бути текстом.`);
  }

  const normalized = value.trim();
  if (required && !normalized) {
    throw requestError(400, `Заповніть поле «${field}».`);
  }
  if (normalized.length > maxLength) {
    throw requestError(
      400,
      `Поле «${field}» не може бути довшим за ${maxLength} символів.`
    );
  }
  return normalized;
}

function normalizeCustomer(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw requestError(400, 'Надайте контактні дані замовника.');
  }

  const firstName = readText(input.firstName, 'ім’я', { required: true });
  const patronymic = readText(input.patronymic, 'по батькові');
  const lastName = readText(input.lastName, 'прізвище', { required: true });
  const name = [firstName, patronymic, lastName].filter(Boolean).join(' ');
  const email = readText(input.email, 'email', {
    required: true,
    maxLength: 320,
  }).toLowerCase();
  if (!emailPattern.test(email)) {
    throw requestError(400, 'Вкажіть коректну email-адресу.');
  }

  const phone = readText(input.phone, 'телефон', {
    required: true,
    maxLength: 40,
  });
  const digits = phone.replace(/\D/g, '');
  if (
    !phoneCharactersPattern.test(phone) ||
    !ukrainianPhonePattern.test(digits)
  ) {
    throw requestError(400, 'Вкажіть коректний український номер телефону.');
  }

  return { name, firstName, patronymic, lastName, email, phone };
}

function formatDeliveryAddress(method, input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw requestError(400, 'Надайте дані доставки.');
  }

  const details = input.details;
  if (!details || typeof details !== 'object' || Array.isArray(details)) {
    throw requestError(400, 'Надайте адресу доставки.');
  }
  const city = readText(details.city, 'місто', { required: true });

  if (method === 'novaPoshtaBranch') {
    const branch = readText(details.branch, 'відділення', { required: true });
    return `${city}, Нова пошта — відділення ${branch}`;
  }
  if (method === 'novaPoshtaLocker') {
    const lockerNumber = readText(details.lockerNumber, 'номер поштомата', {
      required: true,
    });
    return `${city}, Нова пошта — поштомат №${lockerNumber}`;
  }
  if (method === 'ukrposhta') {
    const street = readText(details.street, 'вулиця', { required: true });
    const building = readText(details.building, 'номер будинку', {
      required: true,
    });
    const apartment = readText(details.apartment, 'квартира');
    const postalCode = readText(details.postalCode, 'поштовий індекс', {
      required: true,
      maxLength: 5,
    });
    if (!/^\d{5}$/.test(postalCode)) {
      throw requestError(400, 'Поштовий індекс має містити 5 цифр.');
    }

    return [
      city,
      street,
      `буд. ${building}`,
      apartment && `кв. ${apartment}`,
      postalCode,
    ]
      .filter(Boolean)
      .join(', ');
  }

  throw requestError(400, 'Оберіть доступний спосіб доставки.');
}

function normalizeOrder(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw requestError(400, 'Надайте дані для оформлення замовлення.');
  }

  const customer = normalizeCustomer(input.customer);
  const delivery = input.delivery;
  if (!delivery || typeof delivery !== 'object' || Array.isArray(delivery)) {
    throw requestError(400, 'Оберіть спосіб доставки.');
  }
  const deliveryMethod = readText(delivery.method, 'спосіб доставки', {
    required: true,
    maxLength: 80,
  });
  if (!Object.hasOwn(deliveryMethods, deliveryMethod)) {
    throw requestError(400, 'Оберіть доступний спосіб доставки.');
  }
  const addressId =
    delivery.addressId == null
      ? null
      : readText(delivery.addressId, 'збережена адреса', {
          required: true,
          maxLength: 64,
        });
  if (addressId && deliveryMethod !== 'ukrposhta') {
    throw requestError(
      400,
      'Збережені адреси доступні лише для доставки Укрпоштою.'
    );
  }
  const deliveryAddress = addressId
    ? null
    : formatDeliveryAddress(deliveryMethod, delivery);

  const paymentMethodInput = readText(input.paymentMethod, 'спосіб оплати', {
    required: true,
    maxLength: 80,
  });
  const paymentMethod = Object.hasOwn(paymentMethods, paymentMethodInput)
    ? paymentMethods[paymentMethodInput]
    : Object.values(paymentMethods).find(
        (label) => label === paymentMethodInput
      );
  if (!paymentMethod) {
    throw requestError(400, 'Оберіть доступний спосіб оплати.');
  }

  const comment = readText(input.comment, 'коментар', { maxLength: 500 });
  return {
    customer,
    deliveryMethod,
    addressId,
    deliveryAddress,
    paymentMethod,
    comment,
  };
}

function toApiOrder(order, items) {
  const [firstName = '', ...lastNameParts] = order.customerName.split(' ');
  return {
    id: order.id,
    userId: order.userId,
    customer: {
      firstName,
      lastName: lastNameParts.join(' '),
      name: order.customerName,
      email: order.email,
      phone: order.phone,
      address: order.deliveryAddress,
    },
    delivery: {
      method: order.deliveryMethod,
      label: deliveryMethods[order.deliveryMethod] || order.deliveryMethod,
      address: order.deliveryAddress,
      recipient: order.deliveryRecipient,
      phone: order.deliveryPhone,
    },
    paymentMethod: order.paymentMethod,
    comment: order.comment,
    total: order.total,
    status: order.status,
    createdAt: order.createdAt,
    items,
  };
}

export function createOrdersService(ordersRepository) {
  return {
    async createOrder(userId, input) {
      const orderInput = normalizeOrder(input);
      return ordersRepository.transaction(async (repository) => {
        const cartItems = await repository.findCartItems(userId);
        if (cartItems.length === 0) {
          throw requestError(400, 'Додайте до замовлення хоча б один товар.');
        }
        if (cartItems.length > MAX_ITEMS) {
          throw requestError(
            400,
            `Замовлення може містити до ${MAX_ITEMS} позицій.`
          );
        }

        let deliveryAddress = orderInput.deliveryAddress;
        let deliveryRecipient = orderInput.customer.name;
        let deliveryPhone = orderInput.customer.phone;
        if (orderInput.addressId) {
          const savedAddress = await repository.findAddressByUserId(
            userId,
            orderInput.addressId
          );
          if (!savedAddress) {
            throw requestError(404, 'Збережену адресу не знайдено.');
          }
          deliveryAddress = formatDeliveryAddress('ukrposhta', {
            details: savedAddress,
          });
          deliveryRecipient = savedAddress.recipient;
          deliveryPhone = savedAddress.phone;
        }

        // Current catalog entries all have stock = NULL, and the shop has no
        // stock reservation/decrement behavior. NULL therefore remains
        // untracked inventory; this flow checks that product records exist.
        const items = cartItems.map((item) => {
          return {
            productId: item.id,
            name: item.name,
            image: item.image,
            quantity: item.quantity,
            price: item.price,
          };
        });
        const total = items.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0
        );
        if (!Number.isSafeInteger(total) || total > MAX_MYSQL_UNSIGNED_INT) {
          throw requestError(400, 'Загальна сума замовлення завелика.');
        }

        const now = new Date();
        const order = {
          id: randomUUID(),
          userId,
          customerName: orderInput.customer.name,
          phone: orderInput.customer.phone,
          email: orderInput.customer.email,
          deliveryMethod: orderInput.deliveryMethod,
          deliveryAddress,
          deliveryRecipient,
          deliveryPhone,
          paymentMethod: orderInput.paymentMethod,
          comment: orderInput.comment || null,
          total,
          status: ORDER_STATUSES.NEW,
          createdAt: now,
        };
        await repository.insertOrder(order);
        await repository.insertOrderItems(
          items.map((item) => ({
            orderId: order.id,
            productId: item.productId,
            quantity: item.quantity,
            price: item.price,
          }))
        );
        await repository.clearCart(userId);

        return toApiOrder(order, items);
      });
    },

    async listOrders(userId) {
      const orders = await ordersRepository.findAllByUserId(userId);
      return orders.map((order) =>
        toApiOrder(
          order,
          order.items.map((item) => ({
            productId: item.productId,
            name: item.name,
            image: item.image,
            quantity: item.quantity,
            price: item.price,
          }))
        )
      );
    },

    async cancelOrder(userId, orderIdInput) {
      const orderId = readText(orderIdInput, 'номер замовлення', {
        required: true,
        maxLength: 64,
      });
      const result = await ordersRepository.cancelOrder(
        userId,
        orderId,
        CANCELLABLE_ORDER_STATUSES,
        ORDER_STATUSES.CANCELLED
      );
      if (result.kind === 'notFound') {
        throw requestError(404, 'Замовлення не знайдено.');
      }
      if (result.kind === 'notCancellable') {
        throw requestError(
          409,
          `Замовлення зі статусом «${result.status}» не можна скасувати.`
        );
      }
      return { id: orderId, status: ORDER_STATUSES.CANCELLED };
    },
  };
}
