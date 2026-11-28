import { asc, desc, eq, inArray } from 'drizzle-orm';
import { orderItems, orders, products } from '../src/database/mysql-schema.js';

export function createOrdersRepository(database) {
  return {
    transaction(work) {
      return database.transaction(async (transaction) =>
        work({
          async findProductsByIds(ids) {
            return transaction
              .select({
                id: products.id,
                name: products.name,
                price: products.price,
                image: products.image,
                stock: products.stock,
              })
              .from(products)
              .where(inArray(products.id, ids))
              .orderBy(asc(products.id))
              .for('update');
          },
          insertOrder(order) {
            return transaction.insert(orders).values(order);
          },
          insertOrderItems(items) {
            return transaction.insert(orderItems).values(items);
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
  };
}
