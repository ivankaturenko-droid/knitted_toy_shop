function readOptionalString(query, name, maxLength = 120) {
  const value = query[name];
  if (value === undefined) return { value: null };
  if (typeof value !== 'string') {
    return { error: `Параметр ${name} має бути одним текстовим значенням.` };
  }

  const normalized = value.trim();
  if (normalized.length > maxLength) {
    return {
      error: `Параметр ${name} не може бути довшим за ${maxLength} символів.`,
    };
  }

  return { value: normalized || null };
}

function parseFilters(query) {
  const search = readOptionalString(query, 'search', 200);
  if (search.error) return { error: search.error };

  const category = readOptionalString(query, 'category');
  if (category.error) return { error: category.error };

  const sort = readOptionalString(query, 'sort', 20);
  if (sort.error) return { error: sort.error };
  if (sort.value && !['name', 'price'].includes(sort.value)) {
    return { error: 'Параметр sort може мати значення name або price.' };
  }

  const order = readOptionalString(query, 'order', 4);
  if (order.error) return { error: order.error };
  const direction = (order.value || 'asc').toLowerCase();
  if (!['asc', 'desc'].includes(direction)) {
    return { error: 'Параметр order може мати значення asc або desc.' };
  }

  return {
    filters: {
      search: search.value,
      category: category.value,
      sort: sort.value,
      order: direction,
    },
  };
}

export function createProductsController(productsService) {
  return {
    async list(req, res, next) {
      const parsed = parseFilters(req.query);
      if (parsed.error) {
        return res.status(400).json({ success: false, message: parsed.error });
      }

      try {
        return res.json(await productsService.listProducts(parsed.filters));
      } catch (error) {
        return next(error);
      }
    },
    async getById(req, res, next) {
      try {
        const product = await productsService.getProduct(req.params.id);
        if (!product) {
          return res
            .status(404)
            .json({ success: false, message: 'Товар не знайдено.' });
        }
        return res.json(product);
      } catch (error) {
        return next(error);
      }
    },
  };
}
