export function createProductsService(productsRepository) {
  return {
    listProducts(filters) {
      return productsRepository.findAll(filters);
    },
    getProduct(id) {
      return productsRepository.findById(id);
    },
  };
}
