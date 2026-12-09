import { BrowserRouter } from 'react-router-dom';
import { expect } from 'chai';
import {
  OrdersSection,
} from './AccountSections.jsx';

function mountOrders(order, refetch = cy.stub().resolves()) {
  cy.mount(
    <BrowserRouter>
      <OrdersSection
        addToCart={cy.stub().resolves(true)}
        error={null}
        loading={false}
        orders={[order]}
        products={[]}
        productsError={null}
        refetch={refetch}
        refetchProducts={cy.stub().resolves()}
      />
    </BrowserRouter>
  );
  return refetch;
}

describe('OrdersSection cancellation', () => {
  const order = {
    id: 'order-1',
    createdAt: '2026-12-03T08:00:00.000Z',
    status: 'Нове',
    items: [{ productId: 'toy-1', name: 'Ведмедик', quantity: 1, price: 250 }],
    total: 250,
    customer: { name: 'Олена Коваль', phone: '+380 98 123 45 67' },
    delivery: {
      label: 'Укрпошта',
      address: 'Київ, Хрещатик, буд. 10, 01001',
    },
  };

  it('cancels a cancellable order through the authenticated API and refreshes the list', () => {
    const fetch = cy.stub(window, 'fetch').resolves({
      ok: true,
      status: 200,
      json: () =>
        Promise.resolve({
          success: true,
          data: { id: order.id, status: 'Скасовано' },
        }),
    });
    const refetch = cy.stub().resolves();
    mountOrders(order, refetch);

    cy.contains('button', 'Скасувати замовлення').click();
    cy.contains('button', 'Підтвердити скасування').click();

    cy.wrap(fetch)
      .should('have.been.calledOnce')
      .then((request) => {
        expect(request.firstCall.args[0]).to.contain(
          `/orders/${order.id}/cancel`
        );
        expect(request.firstCall.args[1]).to.include({
          method: 'PATCH',
          credentials: 'include',
        });
      });

    cy.wrap(refetch).should('have.been.calledOnce');
  });

  it('does not offer cancellation for completed orders', () => {
    mountOrders({ ...order, status: 'Виконано' });

    cy.contains('button', 'Скасувати замовлення').should('not.exist');
    cy.contains('Виконано').should('be.visible');
  });

  it('shows a server rejection without hiding the order', () => {
    cy.stub(window, 'fetch').resolves({
      ok: false,
      status: 409,
      json: () =>
        Promise.resolve({
          success: false,
          message: 'Замовлення вже не можна скасувати.',
        }),
    });
    mountOrders(order);

    cy.contains('button', 'Скасувати замовлення').click();
    cy.contains('button', 'Підтвердити скасування').click();

    cy.contains('Замовлення вже не можна скасувати.').should('be.visible');
    cy.contains('Замовлення №order-1').should('be.visible');
  });
});

