import Button from './Button.jsx';

describe('Button', () => {
  it('uses the default class and button type and forwards click events', () => {
    const onClick = cy.stub().as('onClick');

    cy.mount(
      <Button aria-label="Зберегти профіль" onClick={onClick}>
        Зберегти
      </Button>
    );

    cy.get('button')
      .should('have.attr', 'type', 'button')
      .and('have.attr', 'aria-label', 'Зберегти профіль')
      .click();
    cy.get('@onClick').should('have.been.calledOnce');
  });
});
