import { and, asc, desc, eq } from 'drizzle-orm';
import {
  addresses,
  cartItems,
  orderItems,
  orders,
  products,
} from '../src/database/mysql-schema.js';

export function createOrdersRepository(database) {
  return {
    transaction(work) {
      return database.transaction(async (transaction) =>
        work({
          async findCartItems(userId) {
            return transaction
              .select({
                id: products.id,
                name: products.name,
                price: products.price,
                image: products.image,
                quantity: cartItems.quantity,
              })
              .from(cartItems)
              .innerJoin(products, eq(products.id, cartItems.productId))
              .where(eq(cartItems.userId, userId))
              .orderBy(asc(cartItems.id))
              .for('update');
          },
          async findAddressByUserId(userId, addressId) {
            const [address] = await transaction
              .select()
              .from(addresses)
              .where(
                and(eq(addresses.userId, userId), eq(addresses.id, addressId))
              )
              .limit(1)
              .for('update');
            return address ?? null;
          },
          insertOrder(order) {
            return transaction.insert(orders).values(order);
          },
          insertOrderItems(items) {
            return transaction.insert(orderItems).values(items);
          },
          clearCart(userId) {
            return transaction
              .delete(cartItems)
              .where(eq(cartItems.userId, userId));
          },
        })
      );
    },

    async findAllByUserId(userId) {
      const rows = await database
        .select({
          order: {
            id: orders.id,
            userId: orders.userId,
            customerName: orders.customerName,
            phone: orders.phone,
            email: orders.email,
            deliveryMethod: orders.deliveryMethod,
            deliveryAddress: orders.deliveryAddress,
            deliveryRecipient: orders.deliveryRecipient,
            deliveryPhone: orders.deliveryPhone,
            paymentMethod: orders.paymentMethod,
            comment: orders.comment,
            total: orders.total,
            status: orders.status,
            createdAt: orders.createdAt,
          },
          item: {
            id: orderItems.id,
            productId: orderItems.productId,
            name: products.name,
            image: products.image,
            quantity: orderItems.quantity,
            price: orderItems.price,
          },
        })
        .from(orders)
        .leftJoin(orderItems, eq(orderItems.orderId, orders.id))
        .leftJoin(products, eq(products.id, orderItems.productId))
        .where(eq(orders.userId, userId))
        .orderBy(desc(orders.createdAt), asc(orderItems.id));

      const orderById = new Map();
      for (const row of rows) {
        let order = orderById.get(row.order.id);
        if (!order) {
          order = { ...row.order, items: [] };
          orderById.set(order.id, order);
        }
        if (row.item?.id != null) {
          order.items.push({
            productId: row.item.productId,
            name: row.item.name || row.item.productId,
            image: row.item.image,
            quantity: row.item.quantity,
            price: row.item.price,
          });
        }
      }
      return [...orderById.values()];
    },

    cancelOrder(userId, orderId, cancellableStatuses, cancelledStatus) {
      return database.transaction(async (transaction) => {
        const [order] = await transaction
          .select({ id: orders.id, status: orders.status })
          .from(orders)
          .where(and(eq(orders.id, orderId), eq(orders.userId, userId)))
          .limit(1)
          .for('update');

        if (!order) return { kind: 'notFound' };
        if (!cancellableStatuses.includes(order.status)) {
          return { kind: 'notCancellable', status: order.status };
        }

        await transaction
          .update(orders)
          .set({ status: cancelledStatus })
          .where(
            and(
              eq(orders.id, orderId),
              eq(orders.userId, userId),
              eq(orders.status, order.status)
            )
          );
        return { kind: 'cancelled' };
      });
    },
  };
}
