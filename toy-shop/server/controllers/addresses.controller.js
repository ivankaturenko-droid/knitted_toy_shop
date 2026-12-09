function handleError(error, res, next) {
  if ([400, 404].includes(error.status)) {
    return res
      .status(error.status)
      .json({ success: false, message: error.message });
  }
  return next(error);
}

export function createAddressesController(addressesService) {
  return {
    async list(req, res, next) {
      try {
        const addresses = await addressesService.list(req.authUser.id);
        return res.status(200).json({ success: true, data: addresses });
      } catch (error) {
        return handleError(error, res, next);
      }
    },

    async create(req, res, next) {
      try {
        const address = await addressesService.create(
          req.authUser.id,
          req.body
        );
        return res.status(201).json({ success: true, data: address });
      } catch (error) {
        return handleError(error, res, next);
      }
    },

    async update(req, res, next) {
      try {
        const address = await addressesService.update(
          req.authUser.id,
          req.params.id,
          req.body
        );
        return res.status(200).json({ success: true, data: address });
      } catch (error) {
        return handleError(error, res, next);
      }
    },

    async remove(req, res, next) {
      try {
        await addressesService.remove(req.authUser.id, req.params.id);
        return res.status(200).json({ success: true });
      } catch (error) {
        return handleError(error, res, next);
      }
    },
  };
}
