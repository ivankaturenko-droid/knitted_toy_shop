import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CartSummary from './CartSummary.jsx';

function mountCartSummary(props = {}) {
  cy.mount(
    <MemoryRouter>
      <CartSummary itemCount={4} total={900} {...props} />
    </MemoryRouter>
  );
}

describe('CartSummary', () => {
  it('shows the supplied item count', () => {
    mountCartSummary({ itemCount: 6 });

    cy.contains('aside span', 'Товарів у кошику')
      .parent()
      .find('strong')
      .should('have.text', '6');
  });

  it('shows the supplied total in the goods cost row', () => {
    mountCartSummary({ total: 1250 });

    cy.contains('aside span', 'Вартість товарів')
      .parent()
      .find('strong')
      .should('have.text', '1250 грн');
  });

  it('shows the same total as the amount due', () => {
    mountCartSummary({ total: 1250 });

    cy.contains('aside span', 'До сплати')
      .parent()
      .find('strong')
      .should('have.text', '1250 грн');
  });

  it('shows zero values for an empty cart', () => {
    mountCartSummary({ itemCount: 0, total: 0 });

    cy.contains('aside span', 'Товарів у кошику')
      .parent()
      .find('strong')
      .should('have.text', '0');
    cy.contains('aside span', 'Вартість товарів')
      .parent()
      .find('strong')
      .should('have.text', '0 грн');
    cy.contains('aside span', 'До сплати')
      .parent()
      .find('strong')
      .should('have.text', '0 грн');
  });

  it('applies the supplied className to the summary', () => {
    mountCartSummary({ className: 'cart-summary-test' });

    cy.get('aside.cart-summary-test').should('exist');
  });

  it('navigates to the checkout route', () => {
    cy.mount(
      <MemoryRouter initialEntries={['/cart']}>
        <Routes>
          <Route
            element={<CartSummary itemCount={4} total={900} />}
            path="/cart"
          />
          <Route element={<h1>Checkout test page</h1>} path="/checkout" />
        </Routes>
      </MemoryRouter>
    );

    cy.get('a[href="/checkout"]').click();
    cy.contains('h1', 'Checkout test page').should('be.visible');
  });
});
