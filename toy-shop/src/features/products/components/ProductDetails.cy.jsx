import yarnBall from '../../../assets/images/yarn-ball.svg';
import ProductDetails from './ProductDetails.jsx';

function mountProductDetails(product, onAddToCart = cy.stub()) {
  cy.mount(<ProductDetails onAddToCart={onAddToCart} product={product} />);
  return onAddToCart;
}

describe('ProductDetails', () => {
  it('shows the product name, description, and price', () => {
    mountProductDetails({
      name: 'Ведмедик',
      description: 'М’яка в’язана іграшка ручної роботи.',
      price: 850,
    });

    cy.get('h1').should('have.text', 'Ведмедик');
    cy.contains('p', 'М’яка в’язана іграшка ручної роботи.').should(
      'be.visible'
    );
    cy.contains('p', '850 грн').should('be.visible');
  });

  it('shows the provided product image', () => {
    mountProductDetails({
      name: 'Зайчик',
      description: 'Опис товару',
      price: 650,
      image: '/images/bunny.jpg',
    });

    cy.get('img')
      .should('have.attr', 'src', '/images/bunny.jpg')
      .and('have.attr', 'alt', '');
  });

  it('uses the yarn-ball image when the product image is missing or empty', () => {
    cy.mount(
      <>
        <ProductDetails
          onAddToCart={cy.stub()}
          product={{
            name: 'Без зображення',
            description: 'Опис товару',
            price: 500,
          }}
        />
        <ProductDetails
          onAddToCart={cy.stub()}
          product={{
            name: 'Порожнє зображення',
            description: 'Опис товару',
            price: 500,
            image: '',
          }}
        />
      </>
    );

    cy.get('img').should('have.length', 2);
    cy.get('img').each(($image) => {
      cy.wrap($image).should('have.attr', 'src', yarnBall);
    });
  });

  it('calls onAddToCart with the exact product after clicking the button', () => {
    const product = {
      id: 'bear',
      name: 'Ведмедик',
      description: 'М’яка в’язана іграшка ручної роботи.',
      price: 850,
      image: '/images/bear.jpg',
    };
    const onAddToCart = cy.stub().as('onAddToCart');

    mountProductDetails(product, onAddToCart);
    cy.contains('button', 'Додати до кошика').click();

    cy.get('@onAddToCart')
      .should('have.been.calledOnce')
      .and('have.been.calledWithExactly', product);
  });

  it('renders the add-to-cart action as a button, not a link', () => {
    mountProductDetails({
      name: 'Ведмедик',
      description: 'Опис товару',
      price: 850,
    });

    cy.contains('button', 'Додати до кошика')
      .should('have.attr', 'type', 'button')
      .and('be.visible');
    cy.contains('a', 'Додати до кошика').should('not.exist');
  });
});
