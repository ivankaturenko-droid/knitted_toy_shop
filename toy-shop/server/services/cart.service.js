const MAX_ITEMS = 100;
const MAX_QUANTITY = 4_294_967_295;
const productIdPattern = /^[\w-]{1,128}$/;
const mergeIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function requestError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function readProductId(value) {
  if (typeof value !== 'string' || !productIdPattern.test(value)) {
    throw requestError(400, 'Некоректний ідентифікатор товару.');
  }
  return value;
}

function readQuantity(value) {
  if (!Number.isSafeInteger(value) || value < 1 || value > MAX_QUANTITY) {
    throw requestError(400, 'Кількість має бути додатним цілим числом.');
  }
  return value;
}

function normalizeMergeItems(input) {
  if (!Array.isArray(input) || input.length === 0 || input.length > MAX_ITEMS) {
    throw requestError(400, 'Надайте від 1 до 100 позицій для перенесення.');
  }

  const quantities = new Map();
  for (const item of input) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw requestError(400, 'Некоректна позиція кошика.');
    }
    const productId = readProductId(item.productId);
    const quantity = readQuantity(item.quantity);
    const combinedQuantity = (quantities.get(productId) || 0) + quantity;
    if (combinedQuantity > MAX_QUANTITY) {
      throw requestError(400, 'Загальна кількість товару завелика.');
    }
    quantities.set(productId, combinedQuantity);
  }

  return [...quantities].map(([productId, quantity]) => ({
    productId,
    quantity,
  }));
}

function toCart(items) {
  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  if (!Number.isSafeInteger(total)) {
    throw requestError(400, 'Загальна сума кошика завелика.');
  }
  return {
    items: items.map((item) => ({
      ...item,
      categories: Array.isArray(item.categories) ? item.categories : [],
    })),
    total,
    itemCount: items.reduce((count, item) => count + item.quantity, 0),
  };
}

export function createCartService(cartRepository) {
  async function getCart(userId) {
    return toCart(await cartRepository.findAllByUserId(userId));
  }

  return {
    getCart,

    async addItem(userId, input) {
      if (!input || typeof input !== 'object' || Array.isArray(input)) {
        throw requestError(400, 'Надайте дані товару.');
      }
      const productId = readProductId(input.productId);
      const quantity = readQuantity(input.quantity);
      if (!(await cartRepository.findProduct(productId))) {
        throw requestError(404, 'Товар не знайдено.');
      }
      const currentQuantity = await cartRepository.findQuantity(
        userId,
        productId
      );
      if (currentQuantity + quantity > MAX_QUANTITY) {
        throw requestError(400, 'Загальна кількість товару завелика.');
      }

      await cartRepository.addItem(userId, productId, quantity);
      return getCart(userId);
    },

    async setQuantity(userId, productIdInput, quantityInput) {
      const productId = readProductId(productIdInput);
      const quantity = readQuantity(quantityInput);
      const updated = await cartRepository.setQuantity(
        userId,
        productId,
        quantity
      );
      if (!updated) throw requestError(404, 'Товару немає у кошику.');
      return getCart(userId);
    },

    async removeItem(userId, productIdInput) {
      const productId = readProductId(productIdInput);
      await cartRepository.removeItem(userId, productId);
      return getCart(userId);
    },

    async clear(userId) {
      await cartRepository.clear(userId);
      return getCart(userId);
    },

    async merge(userId, input) {
      if (!input || typeof input !== 'object' || Array.isArray(input)) {
        throw requestError(400, 'Надайте дані для перенесення кошика.');
      }
      if (
        typeof input.mergeId !== 'string' ||
        !mergeIdPattern.test(input.mergeId)
      ) {
        throw requestError(400, 'Некоректний ідентифікатор перенесення.');
      }
      const items = normalizeMergeItems(input.items);
      const merged = await cartRepository.mergeItems(
        userId,
        input.mergeId,
        items
      );
      return {
        ...toCart(await cartRepository.findAllByUserId(userId)),
        merged,
      };
    },
  };
}
