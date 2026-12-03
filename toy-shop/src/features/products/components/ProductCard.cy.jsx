import { BrowserRouter } from 'react-router-dom';
import { expect } from 'chai';
import ProductCard from './ProductCard.jsx';

function mountProductCard(product, onAddToCart) {
  cy.mount(
    <BrowserRouter>
      <ProductCard onAddToCart={onAddToCart} product={product} />
    </BrowserRouter>
  );
}

describe('ProductCard', () => {
  it('показує товар, відкриває деталі та додає його до кошика', () => {
    const addToCart = cy.stub().as('addToCart');
    cy.mount(
      <BrowserRouter>
        <ProductCard
          onAddToCart={addToCart}
          product={{
            id: 'spider',
            name: 'Павук Спідер',
            price: 250,
            description: 'М’який в’язаний павучок ручної роботи.',
            image: '',
          }}
        />
      </BrowserRouter>
    );

    cy.contains('h2', 'Павук Спідер').should('be.visible');
    cy.contains('250 грн').should('be.visible');
    cy.contains('М’який в’язаний павучок ручної роботи.').should('be.visible');
    cy.contains('a', 'Детальніше').should(
      'have.attr',
      'href',
      '/product/spider'
    );
    cy.contains('button', 'Додати в кошик').click();
    cy.contains('button', 'Додано в кошик').should('be.visible');
    cy.get('@addToCart').should('have.been.calledOnce');
  });

  it('shows fallback content and catalog links when optional product data is missing', () => {
    mountProductCard({
      name: 'Іграшка без заповнених полів',
      price: 'Ціну уточнюйте',
      description: '',
      image: '',
    });

    cy.contains('h2', 'Іграшка без заповнених полів').should('be.visible');
    cy.contains(
      'В’язана іграшка ручної роботи — затишний друг для щоденних пригод.'
    ).should('be.visible');
    cy.contains('Ціна: Ціну уточнюйте').should('be.visible');
    cy.contains('Фото товару скоро з’явиться').should('be.visible');
    cy.get(
      'a[aria-label="Детальніше про товар «Іграшка без заповнених полів»"]'
    ).should('have.attr', 'href', '/catalog');
    cy.contains('a', 'Переглянути в каталозі').should(
      'have.attr',
      'href',
      '/catalog'
    );
  });

  it('encodes relative image paths and updates the image ratio after load', () => {
    mountProductCard({
      id: 'relative-image',
      name: 'Іграшка з відносним шляхом фото',
      price: 300,
      description: 'Опис товару',
      image: 'relative toy.jpg',
    });

    cy.get('img')
      .should('have.attr', 'src', '/homepage/images/relative%20toy.jpg')
      .and('have.attr', 'alt', 'Іграшка з відносним шляхом фото')
      .then(($image) => {
        Object.defineProperty($image[0], 'naturalWidth', {
          configurable: true,
          value: 600,
        });
        Object.defineProperty($image[0], 'naturalHeight', {
          configurable: true,
          value: 400,
        });
        cy.wrap($image).trigger('load');
      });

    cy.get(
      'a[aria-label="Детальніше про товар «Іграшка з відносним шляхом фото»"]'
    ).should(($link) => {
      expect($link[0].style.aspectRatio).to.equal('600 / 400');
    });
  });

  it('keeps an absolute image path and uses the provided image alt text', () => {
    mountProductCard({
      id: 'absolute-image',
      name: 'Іграшка з власним alt',
      alt: 'В’язана іграшка на світлому тлі',
      price: 350,
      description: 'Опис товару',
      image: '/homepage/images/crochet.jpg',
    });

    cy.get('img')
      .should('have.attr', 'src', '/homepage/images/crochet.jpg')
      .and('have.attr', 'alt', 'В’язана іграшка на світлому тлі');
  });

  it('resets the add-to-cart confirmation after its timer expires', () => {
    const addToCart = cy.stub().as('addToCart');
    cy.clock(new Date(1000));
    mountProductCard(
      {
        id: 'timed-product',
        name: 'Тестова іграшка',
        price: 250,
        description: 'Опис товару',
        image: '',
      },
      addToCart
    );

    cy.contains('button', 'Додати в кошик').click();
    cy.contains('button', 'Додано в кошик').should('be.visible');
    cy.get('@addToCart').should('have.been.calledOnce');

    cy.tick(1600);
    cy.contains('button', 'Додати в кошик').should('be.visible');
  });
});
