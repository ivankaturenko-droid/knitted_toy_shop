export function createOrdersController(ordersService) {
  return {
    async create(req, res, next) {
      try {
        const order = await ordersService.createOrder(
          req.authUser.id,
          req.body
        );
        return res.status(201).json(order);
      } catch (error) {
        if (error.status && error.status < 500) {
          return res
            .status(error.status)
            .json({ success: false, message: error.message });
        }
        const safeError = new Error('Не вдалося створити замовлення.');
        safeError.status = 500;
        return next(safeError);
      }
    },

    async list(req, res, next) {
      try {
        const orders = await ordersService.listOrders(req.authUser.id);
        return res.status(200).json(orders);
      } catch {
        const safeError = new Error('Не вдалося отримати історію замовлень.');
        safeError.status = 500;
        return next(safeError);
      }
    },
  };
}
