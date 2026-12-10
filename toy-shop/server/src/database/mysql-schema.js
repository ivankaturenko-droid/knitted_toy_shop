import {
  boolean,
  int,
  index,
  json,
  mediumtext,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
  check,
} from 'drizzle-orm/mysql-core';
import { sql } from 'drizzle-orm';

export const users = mysqlTable(
  'users',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    lastName: varchar('last_name', { length: 255 }),
    patronymic: varchar('patronymic', { length: 255 }),
    email: varchar('email', { length: 320 }).notNull(),
    phone: varchar('phone', { length: 40 }),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [uniqueIndex('users_email_uq').on(table.email)]
);

export const products = mysqlTable(
  'products',
  {
    id: varchar('id', { length: 128 }).primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description').notNull(),
    price: int('price', { unsigned: true }).notNull(),
    image: varchar('image', { length: 2048 }),
    category: json('category').$type().notNull(),
    stock: int('stock', { unsigned: true }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('products_name_idx').on(table.name),
    index('products_price_idx').on(table.price),
  ]
);

export const cartItems = mysqlTable(
  'cart_items',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    userId: varchar('user_id', { length: 64 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    productId: varchar('product_id', { length: 128 })
      .notNull()
      .references(() => products.id, {
        onDelete: 'cascade',
        onUpdate: 'cascade',
      }),
    quantity: int('quantity', { unsigned: true }).notNull(),
  },
  (table) => [
    uniqueIndex('cart_items_user_product_uq').on(table.userId, table.productId),
    check('cart_items_quantity_positive', sql`${table.quantity} > 0`),
  ]
);

export const cartMergeReceipts = mysqlTable(
  'cart_merge_receipts',
  {
    mergeId: varchar('merge_id', { length: 64 }).primaryKey(),
    userId: varchar('user_id', { length: 64 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [index('cart_merge_receipts_user_id_idx').on(table.userId)]
);

export const addresses = mysqlTable(
  'addresses',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    userId: varchar('user_id', { length: 64 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    recipient: varchar('recipient', { length: 255 }).notNull(),
    phone: varchar('phone', { length: 40 }).notNull(),
    city: varchar('city', { length: 255 }).notNull(),
    street: varchar('street', { length: 255 }).notNull(),
    building: varchar('building', { length: 100 }).notNull(),
    apartment: varchar('apartment', { length: 100 }),
    postalCode: varchar('postal_code', { length: 5 }).notNull(),
    isDefault: boolean('is_default').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [index('addresses_user_id_idx').on(table.userId)]
);

export const orders = mysqlTable(
  'orders',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    userId: varchar('user_id', { length: 64 }).references(() => users.id, {
      onDelete: 'set null',
      onUpdate: 'cascade',
    }),
    customerName: varchar('customer_name', { length: 255 }).notNull(),
    phone: varchar('phone', { length: 40 }),
    email: varchar('email', { length: 320 }).notNull(),
    deliveryMethod: varchar('delivery_method', { length: 80 }),
    deliveryAddress: text('delivery_address'),
    deliveryRecipient: varchar('delivery_recipient', { length: 255 }),
    deliveryPhone: varchar('delivery_phone', { length: 40 }),
    paymentMethod: varchar('payment_method', { length: 80 }),
    comment: text('comment'),
    total: int('total', { unsigned: true }).notNull(),
    status: varchar('status', { length: 80 }).notNull().default('Нове'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('orders_user_id_idx').on(table.userId),
    index('orders_created_at_idx').on(table.createdAt),
  ]
);

export const orderItems = mysqlTable(
  'order_items',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    orderId: varchar('order_id', { length: 64 })
      .notNull()
      .references(() => orders.id, {
        onDelete: 'cascade',
        onUpdate: 'cascade',
      }),
    productId: varchar('product_id', { length: 128 })
      .notNull()
      .references(() => products.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    quantity: int('quantity', { unsigned: true }).notNull(),
    price: int('price', { unsigned: true }).notNull(),
  },
  (table) => [
    check('order_items_quantity_positive', sql`${table.quantity} > 0`),
    index('order_items_order_id_idx').on(table.orderId),
    index('order_items_product_id_idx').on(table.productId),
  ]
);

// express-mysql-session requires utf8mb4_bin on session_id and data;
// that per-column collation is retained in its generated SQL migration.
export const sessions = mysqlTable('sessions', {
  sessionId: varchar('session_id', { length: 128 }).primaryKey(),
  expires: int('expires', { unsigned: true }).notNull(),
  data: mediumtext('data'),
});
