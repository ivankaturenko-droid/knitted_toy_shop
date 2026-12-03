import CartItem from './CartItem.jsx';

function mountCartItem(item) {
  const onQuantityChange = cy.stub().as('onQuantityChange');
  const onRemove = cy.stub().as('onRemove');

  cy.mount(
    <ul>
      <CartItem
        item={item}
        onQuantityChange={onQuantityChange}
        onRemove={onRemove}
      />
    </ul>
  );
}

describe('CartItem', () => {
  const item = {
    id: 'spider',
    name: 'Spider toy',
    price: 250,
    quantity: 3,
    image: '/images/spider.jpg',
  };

  it('shows the product name, unit price, line total, and quantity', () => {
    mountCartItem(item);

    cy.get('h2').should('have.text', 'Spider toy');
    cy.get('li p').should('contain.text', '250');
    cy.get('li strong').should('contain.text', '750');
    cy.get('[aria-live="polite"]').should('have.text', '3');
  });

  it('calls onQuantityChange with the product ID and increased quantity', () => {
    mountCartItem(item);

    cy.get('li button').eq(1).click();

    cy.get('@onQuantityChange')
      .should('have.been.calledOnce')
      .and('have.been.calledWithExactly', 'spider', 4);
  });

  it('calls onQuantityChange with the product ID and decreased quantity', () => {
    mountCartItem(item);

    cy.get('li button').first().click();

    cy.get('@onQuantityChange')
      .should('have.been.calledOnce')
      .and('have.been.calledWithExactly', 'spider', 2);
  });

  it('calls onRemove with the product ID', () => {
    mountCartItem(item);

    cy.get('li > button').click();

    cy.get('@onRemove')
      .should('have.been.calledOnce')
      .and('have.been.calledWithExactly', 'spider');
  });

  it('shows an absolute image path unchanged', () => {
    mountCartItem(item);

    cy.get('li > img')
      .should('have.attr', 'src', '/images/spider.jpg')
      .and('have.attr', 'alt', 'Spider toy');
  });

  it('encodes a relative image path under the homepage images directory', () => {
    mountCartItem({ ...item, image: 'spider toy.jpg' });

    cy.get('li > img')
      .should('have.attr', 'src', '/homepage/images/spider%20toy.jpg')
      .and('have.attr', 'alt', 'Spider toy');
  });

  it('uses the saved demo image when the spider item has no image', () => {
    mountCartItem({ ...item, image: '' });

    cy.get('li > img')
      .should('have.attr', 'src', '/homepage/images/Rectangle%2010.jpg')
      .and('have.attr', 'alt', 'Spider toy');
  });

  it('shows the placeholder when no item or saved image is available', () => {
    mountCartItem({ ...item, id: 'unknown-toy', image: null });

    cy.get('li > img').should('not.exist');
    cy.get('li img[alt=""]').should(
      'have.attr',
      'src',
      '/homepage/images/yarn%201.svg'
    );
  });
});
