import { and, asc, desc, eq, like, or, sql } from 'drizzle-orm';
import { products } from '../src/database/mysql-schema.js';

const sortColumns = {
  name: products.name,
  price: products.price,
};

const productSelection = {
  id: products.id,
  name: products.name,
  description: products.description,
  price: products.price,
  image: products.image,
  category: products.category,
  stock: products.stock,
  createdAt: products.createdAt,
};

function toApiProduct(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: row.price,
    image: row.image,
    categories: Array.isArray(row.category) ? row.category : [],
    stock: row.stock,
    createdAt: row.createdAt,
  };
}

export function createProductsRepository(database) {
  return {
    async findAll({
      search = null,
      category = null,
      sort = null,
      order = 'asc',
    } = {}) {
      const conditions = [];

      if (search) {
        const searchPattern = `%${search}%`;
        conditions.push(
          or(
            like(products.name, searchPattern),
            like(products.description, searchPattern)
          )
        );
      }

      const sortColumn = sort ? sortColumns[sort] : null;
      const sortDirection = order === 'desc' ? desc : asc;
      const query = database.selectDistinct(productSelection).from(products);
      if (category) {
        query.innerJoin(
          sql`JSON_TABLE(
            ${products.category},
            '$[*]' COLUMNS (category_value VARCHAR(255) CHARACTER SET utf8mb4 PATH '$')
          ) AS product_categories`,
          sql`product_categories.category_value COLLATE utf8mb4_0900_ai_ci =
            ${category} COLLATE utf8mb4_0900_ai_ci`
        );
      }
      if (conditions.length) query.where(and(...conditions));
      if (sortColumn)
        query.orderBy(sortDirection(sortColumn), asc(products.id));

      const rows = await query;
      return rows.map(toApiProduct);
    },

    async findById(id) {
      const [row] = await database
        .select()
        .from(products)
        .where(eq(products.id, id))
        .limit(1);
      return row ? toApiProduct(row) : null;
    },
  };
}
