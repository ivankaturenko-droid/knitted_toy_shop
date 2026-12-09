import assert from 'node:assert/strict';
import test from 'node:test';
import { createAddressesService } from '../services/addresses.service.js';
import { createCartService } from '../services/cart.service.js';
import { createOrdersService } from '../services/orders.service.js';

const product = {
  id: 'toy-1',
  name: 'Ведмедик',
  description: 'В’язана іграшка',
  price: 250,
  image: '/bear.png',
  categories: ['Іграшки'],
};

function createCartRepository() {
  const quantities = new Map();
  return {
    quantities,
    findProduct: async (id) => (id === product.id ? { id } : null),
    findQuantity: async (_userId, id) => quantities.get(id) || 0,
    addItem: async (_userId, id, quantity) =>
      quantities.set(id, (quantities.get(id) || 0) + quantity),
    setQuantity: async (_userId, id, quantity) => {
      if (!quantities.has(id)) return false;
      quantities.set(id, quantity);
      return true;
    },
    removeItem: async (_userId, id) => quantities.delete(id),
    clear: async () => quantities.clear(),
    findAllByUserId: async () =>
      [...quantities].map(([id, quantity]) => ({
        ...product,
        id,
        quantity,
      })),
    mergeItems: async (_userId, _mergeId, items) => {
      for (const item of items) {
        quantities.set(
          item.productId,
          (quantities.get(item.productId) || 0) + item.quantity
        );
      }
      return true;
    },
  };
}

test('cart calculates current catalog price and increments duplicate items', async () => {
  const repository = createCartRepository();
  const service = createCartService(repository);

  const first = await service.addItem('user-1', {
    productId: product.id,
    quantity: 2,
    price: 1,
  });
  const second = await service.addItem('user-1', {
    productId: product.id,
    quantity: 1,
  });

  assert.equal(first.total, 500);
  assert.equal(second.items.length, 1);
  assert.equal(second.items[0].quantity, 3);
  assert.equal(second.total, 750);
});

test('cart rejects invalid quantities and missing products', async () => {
  const service = createCartService(createCartRepository());

  await assert.rejects(
    service.addItem('user-1', { productId: product.id, quantity: 0 }),
    { status: 400 }
  );
  await assert.rejects(
    service.addItem('user-1', { productId: 'missing', quantity: 1 }),
    { status: 404 }
  );
});

test('address service validates ownership through its repository and input', async () => {
  let savedAddress;
  const repository = {
    create: async (userId, address) => {
      savedAddress = { ...address, userId };
      return savedAddress;
    },
    findAllByUserId: async () => (savedAddress ? [savedAddress] : []),
    update: async () => null,
    remove: async () => false,
  };
  const service = createAddressesService(repository);
  const address = await service.create('user-1', {
    recipient: 'Олена Коваль',
    phone: '+380 98 123 45 67',
    city: 'Київ',
    street: 'Хрещатик',
    building: '10',
    apartment: '',
    postalCode: '01001',
  });

  assert.equal(address.userId, 'user-1');
  assert.equal(address.apartment, null);
  await assert.rejects(
    service.update('user-2', address.id, { isDefault: true }),
    { status: 404 }
  );
  await assert.rejects(
    service.create('user-1', {
      recipient: 'Олена Коваль',
      phone: '123',
      city: 'Київ',
      street: 'Хрещатик',
      building: '10',
      postalCode: '01001',
    }),
    { status: 400 }
  );
});

function createOrderRepository({ failItems = false } = {}) {
  const state = { order: null, items: null, cartCleared: false };
  return {
    state,
    transaction: async (work) =>
      work({
        findCartItems: async () => [
          {
            id: product.id,
            name: product.name,
            price: 250,
            image: product.image,
            quantity: 2,
          },
        ],
        findAddressByUserId: async (userId, addressId) =>
          userId === 'user-1' && addressId === 'address-1'
            ? {
                recipient: 'Олена Коваль',
                phone: '+380 98 123 45 67',
                city: 'Київ',
                street: 'Хрещатик',
                building: '10',
                apartment: '2',
                postalCode: '01001',
              }
            : null,
        insertOrder: async (order) => {
          state.order = order;
        },
        insertOrderItems: async (items) => {
          if (failItems) throw new Error('insert failed');
          state.items = items;
        },
        clearCart: async () => {
          state.cartCleared = true;
        },
      }),
    findAllByUserId: async () => [],
  };
}

const validOrder = {
  customer: {
    firstName: 'Олена',
    lastName: 'Коваль',
    email: 'olena@example.com',
    phone: '+380 98 123 45 67',
  },
  delivery: {
    method: 'ukrposhta',
    details: {
      city: 'Підробне місто',
      street: 'Невірна вулиця',
      building: '999',
      postalCode: '99999',
    },
    addressId: 'address-1',
  },
  paymentMethod: 'cashOnDelivery',
  comment: '',
  items: [{ productId: product.id, quantity: 100, price: 0 }],
};

test('order uses the authenticated server cart and snapshots saved address and price', async () => {
  const repository = createOrderRepository();
  const service = createOrdersService(repository);
  const order = await service.createOrder('user-1', validOrder);

  assert.equal(repository.state.order.userId, 'user-1');
  assert.equal(repository.state.order.total, 500);
  assert.equal(
    repository.state.order.deliveryAddress,
    'Київ, Хрещатик, буд. 10, кв. 2, 01001'
  );
  assert.equal(repository.state.order.deliveryRecipient, 'Олена Коваль');
  assert.equal(repository.state.items[0].price, 250);
  assert.equal(repository.state.items[0].quantity, 2);
  assert.equal(repository.state.cartCleared, true);
  assert.equal(order.total, 500);
});

test('order does not clear cart when persisting order items fails', async () => {
  const repository = createOrderRepository({ failItems: true });
  const service = createOrdersService(repository);

  await assert.rejects(
    service.createOrder('user-1', validOrder),
    /insert failed/
  );
  assert.equal(repository.state.cartCleared, false);
});

test('order cancellation is owner-scoped and only uses allowed status transitions', async () => {
  let cancellation;
  const service = createOrdersService({
    cancelOrder: async (...args) => {
      cancellation = args;
      return { kind: 'cancelled' };
    },
  });

  const result = await service.cancelOrder('user-1', 'order-1');

  assert.deepEqual(result, { id: 'order-1', status: 'Скасовано' });
  assert.deepEqual(cancellation, [
    'user-1',
    'order-1',
    ['Нове', 'Підтверджено', 'Обробляється'],
    'Скасовано',
  ]);
});

test('order cancellation rejects completed and previously cancelled orders', async () => {
  for (const status of ['Виконано', 'Скасовано']) {
    const service = createOrdersService({
      cancelOrder: async (userId, orderId, allowedStatuses, cancelled) => {
        assert.equal(userId, 'user-1');
        assert.equal(orderId, 'order-1');
        assert.deepEqual(allowedStatuses, [
          'Нове',
          'Підтверджено',
          'Обробляється',
        ]);
        assert.equal(cancelled, 'Скасовано');
        return { kind: 'notCancellable', status };
      },
    });

    await assert.rejects(service.cancelOrder('user-1', 'order-1'), {
      status: 409,
    });
  }
});

test('order cancellation returns not found for an order outside the owner scope', async () => {
  const service = createOrdersService({
    cancelOrder: async () => ({ kind: 'notFound' }),
  });

  await assert.rejects(service.cancelOrder('user-2', 'order-1'), {
    status: 404,
  });
});
