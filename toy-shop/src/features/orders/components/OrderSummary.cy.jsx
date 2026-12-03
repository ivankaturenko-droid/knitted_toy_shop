import { expect } from 'chai';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import OrderSummary from './OrderSummary.jsx';

function mountOrderSummary(props = {}) {
  cy.mount(
    <MemoryRouter>
      <OrderSummary items={[]} goodsTotal={0} {...props} />
    </MemoryRouter>
  );
}

function shouldHaveNormalizedText(element, expected) {
  element.should(($element) => {
    expect($element.text().replace(/\s+/g, ' ').trim()).to.equal(expected);
  });
}

describe('OrderSummary', () => {
  it('shows products, row prices, totals, and delivery information', () => {
    mountOrderSummary({
      items: [
        {
          productId: 'bear',
          name: 'Ведмедик',
          price: 850,
          quantity: 2,
          available: true,
        },
        {
          productId: 'bunny',
          name: 'Зайчик',
          price: 1250,
          quantity: 1,
          available: true,
        },
      ],
      goodsTotal: 2950,
    });

    cy.contains('li', 'Ведмедик').within(() => {
      cy.get('span > strong').should('have.text', 'Ведмедик');
      shouldHaveNormalizedText(
        cy.get('span > small'),
        '850 грн за одиницю × 2'
      );
      shouldHaveNormalizedText(cy.root().children('strong'), '1 700 грн');
    });

    cy.contains('li', 'Зайчик').within(() => {
      cy.get('span > strong').should('have.text', 'Зайчик');
      shouldHaveNormalizedText(
        cy.get('span > small'),
        '1 250 грн за одиницю × 1'
      );
      shouldHaveNormalizedText(cy.root().children('strong'), '1 250 грн');
    });

    shouldHaveNormalizedText(
      cy.contains('dt', 'Товари').next('dd'),
      '2 950 грн'
    );
    cy.contains('dt', 'Доставка')
      .next('dd')
      .should('have.text', 'За тарифами служби');
    shouldHaveNormalizedText(
      cy.contains('dt', 'Разом без доставки').next('dd'),
      '2 950 грн'
    );
    cy.contains(
      'p',
      'Вартість доставки оплачується окремо за тарифом обраної служби.'
    ).should('be.visible');
  });

  it('formats large prices using the Ukrainian locale', () => {
    mountOrderSummary({ goodsTotal: 1234567 });

    shouldHaveNormalizedText(
      cy.contains('dt', 'Товари').next('dd'),
      '1 234 567 грн'
    );
    shouldHaveNormalizedText(
      cy.contains('dt', 'Разом без доставки').next('dd'),
      '1 234 567 грн'
    );
  });

  it('shows absolute and encoded relative image paths and the missing-image fallback', () => {
    mountOrderSummary({
      items: [
        {
          productId: 'absolute-image',
          name: 'Абсолютне зображення',
          image: '/assets/toy.png',
          price: 100,
          quantity: 1,
          available: true,
        },
        {
          productId: 'relative-image',
          name: 'Відносне зображення',
          image: 'toy bear #1.jpg',
          price: 100,
          quantity: 1,
          available: true,
        },
        {
          productId: 'missing-image',
          name: 'Без зображення',
          image: '',
          price: 100,
          quantity: 1,
          available: true,
        },
      ],
    });

    cy.contains('li', 'Абсолютне зображення')
      .find('img')
      .should('have.attr', 'src', '/assets/toy.png')
      .and('have.attr', 'alt', 'Абсолютне зображення');
    cy.contains('li', 'Відносне зображення')
      .find('img')
      .should('have.attr', 'src', '/homepage/images/toy%20bear%20%231.jpg')
      .and('have.attr', 'alt', 'Відносне зображення');
    cy.contains('li', 'Без зображення')
      .find('span[aria-hidden="true"]')
      .should('have.text', '🧶');
  });

  it('shows unavailable products without a unit price and with a dash total', () => {
    mountOrderSummary({
      items: [
        {
          productId: 'unavailable',
          name: 'Недоступна іграшка',
          price: 700,
          quantity: 2,
          available: false,
        },
      ],
    });

    cy.contains('li', 'Недоступна іграшка').within(() => {
      cy.get('span > strong').should('have.text', 'Недоступна іграшка');
      cy.get('span > small')
        .should('have.text', 'Товар недоступний')
        .and('not.contain.text', '700 грн');
      cy.root().children('strong').should('have.text', '—');
    });
  });

  it('shows a dash total for available products with invalid quantities', () => {
    mountOrderSummary({
      items: [
        {
          productId: 'zero-quantity',
          name: 'Нульова кількість',
          price: 500,
          quantity: 0,
          available: true,
        },
        {
          productId: 'fractional-quantity',
          name: 'Дробова кількість',
          price: 300,
          quantity: 1.5,
          available: true,
        },
      ],
    });

    const zeroQuantity = cy.contains('li', 'Нульова кількість');
    zeroQuantity.should('contain.text', '500 грн за одиницю × 0');
    zeroQuantity.find('strong').last().should('have.text', '—');

    const fractionalQuantity = cy.contains('li', 'Дробова кількість');
    fractionalQuantity.should('contain.text', '300 грн за одиницю × 1.5');
    fractionalQuantity.find('strong').last().should('have.text', '—');
  });

  it('renders an empty list without an empty-cart message and keeps the totals', () => {
    mountOrderSummary({ goodsTotal: 0 });

    cy.get('ul').should('exist').and('be.empty');
    cy.get('section[aria-labelledby="checkout-summary-title"] > p').should(
      'have.length',
      1
    );
    cy.contains('dt', 'Товари').next('dd').should('have.text', '0 грн');
    cy.contains('dt', 'Разом без доставки')
      .next('dd')
      .should('have.text', '0 грн');
  });

  it('shows a dash for both totals when the goods total is unknown', () => {
    mountOrderSummary({ goodsTotal: null });

    cy.contains('dt', 'Товари').next('dd').should('have.text', '—');
    cy.contains('dt', 'Разом без доставки').next('dd').should('have.text', '—');
  });

  it('shows the loading status, hides products, and keeps the totals', () => {
    mountOrderSummary({
      items: [
        {
          productId: 'loading-product',
          name: 'Товар під час завантаження',
          price: 400,
          quantity: 1,
          available: true,
        },
      ],
      goodsTotal: 400,
      productsLoading: true,
    });

    cy.get('[role="status"]')
      .should('be.visible')
      .and('have.text', 'Завантаження актуальних товарів…');
    cy.get('ul').should('not.exist');
    cy.contains('dt', 'Товари').next('dd').should('have.text', '400 грн');
  });

  it('shows the product error, retries, and handles simultaneous loading and error', () => {
    const onRetry = cy.stub();
    mountOrderSummary({
      items: [
        {
          productId: 'error-product',
          name: 'Товар із помилкою',
          price: 400,
          quantity: 1,
          available: true,
        },
      ],
      productsLoading: true,
      productsError: new Error('Помилка завантаження'),
      onRetry,
    });

    cy.get('[role="status"]')
      .should('be.visible')
      .and('have.text', 'Завантаження актуальних товарів…');
    cy.get('[role="alert"]')
      .should('be.visible')
      .and('contain.text', 'Не вдалося завантажити актуальні дані товарів.');
    cy.get('ul').should('not.exist');
    cy.contains('button', 'Спробувати ще раз').click();
    cy.wrap(onRetry).should('have.been.calledOnce');
  });

  it('shows an item error and navigates to the cart route', () => {
    cy.mount(
      <MemoryRouter initialEntries={['/checkout']}>
        <Routes>
          <Route
            element={
              <OrderSummary
                goodsTotal={0}
                itemError="Перевірте товари у кошику."
                items={[]}
              />
            }
            path="/checkout"
          />
          <Route element={<h1>Тестова сторінка кошика</h1>} path="/cart" />
        </Routes>
      </MemoryRouter>
    );

    cy.get('[role="alert"]')
      .should('be.visible')
      .and('contain.text', 'Перевірте товари у кошику.');
    cy.contains('a', 'Переглянути кошик')
      .should('have.attr', 'href', '/cart')
      .click();
    cy.contains('h1', 'Тестова сторінка кошика').should('be.visible');
  });
});
