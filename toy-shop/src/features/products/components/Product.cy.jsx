import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect } from 'chai';
import { AuthProvider } from '../../auth/hooks/useAuth.js';
import { CartProvider } from '../../cart/hooks/useCart.js';
import Product from '../../../pages/Product/Product.jsx';

function mountProduct(product) {
  cy.intercept('GET', `**/api/products/${product.id}`, { body: product });
  cy.mount(
    <MemoryRouter initialEntries={[`/product/${product.id}`]}>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route path="/product/:id" element={<Product />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Product page', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.intercept('GET', '**/api/auth/me', {
      statusCode: 401,
      body: { message: 'Неавторизовано' },
    });
  });

  it('shows product details and adds the selected quantity to the guest cart', () => {
    const product = {
      id: 'bear',
      name: 'Ведмедик',
      description: 'М’яка в’язана іграшка ручної роботи.',
      price: 850,
      image: '/homepage/images/bear.jpg',
    };

    mountProduct(product);

    cy.get('h1').should('have.text', product.name);
    cy.contains('p', product.description).should('be.visible');
    cy.contains('p', '850 грн').should('be.visible');
    cy.get('img')
      .should('have.attr', 'src', product.image)
      .and('have.attr', 'alt', product.name);

    cy.get(
      `[aria-label="Збільшити кількість товару «${product.name}»"]`
    ).click();
    cy.get('[aria-live="polite"]').should('have.text', '2');
    cy.contains('button', 'Додати в кошик').click();
    cy.contains('button', 'Додано в кошик').should('be.visible');

    cy.window().should((window) => {
      const carts = JSON.parse(
        window.localStorage.getItem('knitted-toy-carts-by-user')
      );
      expect(
        carts.guest.some(
          (item) => item.id === product.id && item.quantity === 2
        )
      ).to.equal(true);
    });
  });

  it('shows a placeholder when the product has no image', () => {
    mountProduct({
      id: 'no-image',
      name: 'Іграшка без фото',
      description: 'Опис товару',
      price: 500,
    });

    cy.contains('Місце для фото товару').should('be.visible');
    cy.get('img').should('not.exist');
  });
});
