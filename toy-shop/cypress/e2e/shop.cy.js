import { expect } from 'chai';

const products = [
  {
    id: 'spider',
    name: 'Павук Спідер',
    price: 250,
    description: 'М’яка в’язана іграшка ручної роботи.',
    image: '/homepage/images/blueberry.jpg',
    categories: ['Іграшки'],
  },
  {
    id: 'bear',
    name: 'Ведмедик',
    price: 420,
    description: 'Затишний в’язаний ведмедик.',
    image: '/homepage/images/Rectangle 10.jpg',
    categories: ['Іграшки'],
  },
];

const testUser = {
  id: 'cypress-e2e-user',
  firstName: 'Тест',
  lastName: 'Покупець',
  email: 'e2e@example.test',
  phone: '0501234567',
};

describe('Інтернет-магазин — E2E', () => {
  beforeEach(() => {
    cy.intercept('GET', '/api/auth/me', {
      statusCode: 200,
      body: { data: { user: testUser } },
    });
    cy.intercept('GET', '/api/products', { body: products });
    cy.intercept('GET', '/api/cart', {
      body: {
        success: true,
        data: { items: [], total: 0, itemCount: 0 },
      },
    }).as('getCart');
    cy.intercept('POST', '/api/cart/items', (request) => {
      const product = products.find(
        (item) => item.id === request.body.productId
      );
      if (!product) {
        request.reply({
          statusCode: 404,
          body: { success: false, message: 'Товар не знайдено.' },
        });
        return;
      }

      const quantity = request.body.quantity;
      request.reply({
        body: {
          success: true,
          data: {
            items: [{ ...product, quantity }],
            total: product.price * quantity,
            itemCount: quantity,
          },
        },
      });
    });
    cy.intercept('GET', '/api/addresses', {
      body: { success: true, data: [] },
    });
  });

  it('відкриває головну сторінку', () => {
    cy.visitApp('/');

    cy.location('pathname').should('eq', '/');
    cy.get('h1').should('contain.text', "В'язанка");
    cy.contains('h2', 'Популярні товари').should('be.visible');
  });

  it('показує товари в каталозі', () => {
    cy.visitApp('/catalog');

    cy.location('pathname').should('eq', '/catalog');
    cy.get('h1').should('have.text', 'Каталог');
    cy.contains('h2', 'Павук Спідер').should('be.visible');
    cy.contains('h2', 'Ведмедик').should('be.visible');
    cy.contains('Ціна: 250 грн').should('be.visible');
  });

  it('відкриває детальну інформацію товару з каталогу', () => {
    cy.intercept('GET', '/api/products/spider', { body: products[0] });
    cy.visitApp('/catalog');

    cy.get('a[aria-label="Детальніше про товар «Павук Спідер»"]').click();

    cy.location('pathname').should('eq', '/product/spider');
    cy.get('[role="dialog"]').should('be.visible');
    cy.get('[role="dialog"] h1').should('have.text', 'Павук Спідер');
    cy.contains('М’яка в’язана іграшка ручної роботи.').should('be.visible');
  });

  it('додає товар до кошика й показує правильний вміст та суму', () => {
    cy.visitApp('/catalog');
    cy.wait('@getCart');

    cy.contains('article', 'Павук Спідер')
      .contains('button', 'Додати в кошик')
      .click();
    cy.contains('button', 'Додано в кошик').should('be.visible');
    cy.get('a[aria-label="Кошик, товарів: 1"]').click();

    cy.location('pathname').should('eq', '/cart');
    cy.get('h1').should('have.text', 'Мій кошик');
    cy.contains('h2', 'Павук Спідер').should('be.visible');
    cy.contains('250 грн за одиницю').should('be.visible');
    cy.contains('До сплати').parent().should('contain.text', '250 грн');
    cy.get('a[aria-label="Кошик, товарів: 1"]').should('be.visible');
  });

  it('оформлює замовлення в ізольованій тестовій сесії', () => {
    cy.intercept('POST', '/api/orders', {
      statusCode: 201,
      body: {
        id: 'E2E-ORDER-1',
        total: 250,
        items: [
          {
            productId: 'spider',
            name: 'Павук Спідер',
            price: 250,
            quantity: 1,
          },
        ],
      },
    }).as('createOrder');
    cy.visitApp('/catalog');
    cy.wait('@getCart');

    cy.contains('article', 'Павук Спідер')
      .contains('button', 'Додати в кошик')
      .click();
    cy.contains('button', 'Додано в кошик').should('be.visible');
    cy.get('a[aria-label="Кошик, товарів: 1"]').click();
    cy.contains('a', 'Оформити замовлення').click();

    cy.location('pathname').should('eq', '/checkout');
    cy.get('h1').should('have.text', 'Оформлення замовлення');
    cy.get('#city').type('Тестове місто');
    cy.get('#branch').type('1');
    cy.get('#email').clear().type(testUser.email);
    cy.get('#phone').clear().type(testUser.phone);
    cy.contains('button', 'Підтвердити замовлення').click();

    cy.wait('@createOrder').then(({ request }) => {
      expect(request.body.customer).to.include({
        email: testUser.email,
        phone: testUser.phone,
      });
      expect(request.body.delivery.method).to.equal('novaPoshtaBranch');
      expect(request.body.delivery.details).to.deep.equal({
        city: 'Тестове місто',
        branch: '1',
      });
      expect(request.body.paymentMethod).to.equal('Оплата при отриманні');
    });
    cy.location('pathname').should('eq', '/checkout');
    cy.contains('Ваше замовлення успішно створено.').should('be.visible');
    cy.contains('E2E-ORDER-1').should('be.visible');
    cy.get('a[aria-label="Кошик, товарів: 0"]').should('be.visible');
  });
});
