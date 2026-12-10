import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import {
  cartItems,
  cartMergeReceipts,
  products,
} from '../src/database/mysql-schema.js';

function isDuplicateEntry(error) {
  return error?.code === 'ER_DUP_ENTRY' || error?.errno === 1062;
}

function selectCartItems(database, userId) {
  return database
    .select({
      id: products.id,
      name: products.name,
      description: products.description,
      price: products.price,
      image: products.image,
      categories: products.category,
      quantity: cartItems.quantity,
    })
    .from(cartItems)
    .innerJoin(products, eq(products.id, cartItems.productId))
    .where(eq(cartItems.userId, userId))
    .orderBy(asc(products.name), asc(products.id));
}

export function createCartRepository(database) {
  return {
    async findProduct(productId) {
      const [product] = await database
        .select({ id: products.id })
        .from(products)
        .where(eq(products.id, productId))
        .limit(1);
      return product ?? null;
    },

    findAllByUserId(userId) {
      return selectCartItems(database, userId);
    },

    async findQuantity(userId, productId) {
      const [item] = await database
        .select({ quantity: cartItems.quantity })
        .from(cartItems)
        .where(
          and(eq(cartItems.userId, userId), eq(cartItems.productId, productId))
        )
        .limit(1);
      return item?.quantity || 0;
    },

    async addItem(userId, productId, quantity) {
      await database
        .insert(cartItems)
        .values({ userId, productId, quantity })
        .onDuplicateKeyUpdate({
          set: { quantity: sql`${cartItems.quantity} + ${quantity}` },
        });
    },

    async setQuantity(userId, productId, quantity) {
      const [existingItem] = await database
        .select({ id: cartItems.id })
        .from(cartItems)
        .where(
          and(eq(cartItems.userId, userId), eq(cartItems.productId, productId))
        )
        .limit(1);
      if (!existingItem) return false;

      await database
        .update(cartItems)
        .set({ quantity })
        .where(eq(cartItems.id, existingItem.id));
      return true;
    },

    async removeItem(userId, productId) {
      await database
        .delete(cartItems)
        .where(
          and(eq(cartItems.userId, userId), eq(cartItems.productId, productId))
        );
    },

    async clear(userId) {
      await database.delete(cartItems).where(eq(cartItems.userId, userId));
    },

    async mergeItems(userId, mergeId, items) {
      return database.transaction(async (transaction) => {
        const [existingReceipt] = await transaction
          .select({ userId: cartMergeReceipts.userId })
          .from(cartMergeReceipts)
          .where(eq(cartMergeReceipts.mergeId, mergeId))
          .limit(1);
        if (existingReceipt) {
          if (existingReceipt.userId !== userId) {
            const error = new Error(
              'Ідентифікатор перенесення вже використано.'
            );
            error.status = 409;
            throw error;
          }
          return false;
        }

        try {
          await transaction
            .insert(cartMergeReceipts)
            .values({ mergeId, userId });
        } catch (error) {
          if (!isDuplicateEntry(error)) throw error;
          const [receipt] = await transaction
            .select({ userId: cartMergeReceipts.userId })
            .from(cartMergeReceipts)
            .where(eq(cartMergeReceipts.mergeId, mergeId))
            .limit(1);
          if (receipt?.userId === userId) return false;
          const conflict = new Error(
            'Ідентифікатор перенесення вже використано.'
          );
          conflict.status = 409;
          throw conflict;
        }

        const productIds = items.map((item) => item.productId);
        const foundProducts = await transaction
          .select({ id: products.id })
          .from(products)
          .where(inArray(products.id, productIds));
        const availableIds = new Set(
          foundProducts.map((product) => product.id)
        );
        if (productIds.some((id) => !availableIds.has(id))) {
          const error = new Error(
            'Один або кілька товарів більше не доступні.'
          );
          error.status = 404;
          throw error;
        }

        for (const item of items) {
          await transaction
            .insert(cartItems)
            .values({ userId, ...item })
            .onDuplicateKeyUpdate({
              set: {
                quantity: sql`${cartItems.quantity} + ${item.quantity}`,
              },
            });
        }
        return true;
      });
    },
  };
}
