function handleError(error, res, next) {
  if ([400, 404, 409].includes(error.status)) {
    return res
      .status(error.status)
      .json({ success: false, message: error.message });
  }
  return next(error);
}

export function createCartController(cartService) {
  return {
    async get(req, res, next) {
      try {
        const cart = await cartService.getCart(req.authUser.id);
        return res.status(200).json({ success: true, data: cart });
      } catch (error) {
        return handleError(error, res, next);
      }
    },

    async addItem(req, res, next) {
      try {
        const cart = await cartService.addItem(req.authUser.id, req.body);
        return res.status(200).json({ success: true, data: cart });
      } catch (error) {
        return handleError(error, res, next);
      }
    },

    async setQuantity(req, res, next) {
      try {
        const cart = await cartService.setQuantity(
          req.authUser.id,
          req.params.productId,
          req.body?.quantity
        );
        return res.status(200).json({ success: true, data: cart });
      } catch (error) {
        return handleError(error, res, next);
      }
    },

    async removeItem(req, res, next) {
      try {
        const cart = await cartService.removeItem(
          req.authUser.id,
          req.params.productId
        );
        return res.status(200).json({ success: true, data: cart });
      } catch (error) {
        return handleError(error, res, next);
      }
    },

    async clear(req, res, next) {
      try {
        const cart = await cartService.clear(req.authUser.id);
        return res.status(200).json({ success: true, data: cart });
      } catch (error) {
        return handleError(error, res, next);
      }
    },

    async merge(req, res, next) {
      try {
        const cart = await cartService.merge(req.authUser.id, req.body);
        return res.status(200).json({ success: true, data: cart });
      } catch (error) {
        return handleError(error, res, next);
      }
    },
  };
}
