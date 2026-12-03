import QuantityControl from './QuantityControl.jsx';

function mountQuantityControl(props = {}) {
  const onChange = props.onChange || cy.stub().as('onChange');

  cy.mount(<QuantityControl value={3} onChange={onChange} {...props} />);
}

describe('QuantityControl', () => {
  it('shows the default label', () => {
    mountQuantityControl();

    cy.contains('span', 'Кількість').should('be.visible');
  });

  it('shows the current value and two buttons', () => {
    mountQuantityControl({ value: 4 });

    cy.get('[aria-live="polite"]').should('have.text', '4');
    cy.get('button').should('have.length', 2);
  });

  it('sets accessible button names and button types', () => {
    mountQuantityControl();

    cy.get('button[aria-label="Зменшити кількість"]')
      .should('have.attr', 'type', 'button')
      .and('be.enabled');
    cy.get('button[aria-label="Збільшити кількість"]')
      .should('have.attr', 'type', 'button')
      .and('be.enabled');
  });

  it('adds the supplied className to the control wrapper', () => {
    mountQuantityControl({ className: 'quantity-control-test' });

    cy.get('.quantity-control-test').should('exist');
  });

  it('marks the current value as a polite live region', () => {
    mountQuantityControl();

    cy.get('[aria-live="polite"]').should('have.text', '3');
  });

  it('disables the decrease button when value equals min', () => {
    mountQuantityControl({ value: 2, min: 2 });

    cy.get('button[aria-label="Зменшити кількість"]').should('be.disabled');
  });

  it('disables the decrease button when value is below min', () => {
    mountQuantityControl({ value: 1, min: 2 });

    cy.get('button[aria-label="Зменшити кількість"]').should('be.disabled');
  });

  it('enables the decrease button when value is above min', () => {
    mountQuantityControl({ value: 3, min: 2 });

    cy.get('button[aria-label="Зменшити кількість"]').should('be.enabled');
  });

  it('calls onChange with value minus one when decreasing', () => {
    const onChange = cy.stub().as('onChange');
    mountQuantityControl({ value: 3, onChange });

    cy.get('button[aria-label="Зменшити кількість"]').click();

    cy.get('@onChange').should('have.been.calledOnceWith', 2);
  });

  it('calls onChange with value plus one when increasing', () => {
    const onChange = cy.stub().as('onChange');
    mountQuantityControl({ value: 3, onChange });

    cy.get('button[aria-label="Збільшити кількість"]').click();

    cy.get('@onChange').should('have.been.calledOnceWith', 4);
  });

  it('uses custom labels and a non-default minimum', () => {
    mountQuantityControl({
      value: 5,
      min: 4,
      label: 'Кількість іграшок',
      decreaseLabel: 'Зменшити число іграшок',
      increaseLabel: 'Збільшити число іграшок',
    });

    cy.contains('span', 'Кількість іграшок').should('be.visible');
    cy.get('button[aria-label="Зменшити число іграшок"]').should('be.enabled');
    cy.get('button[aria-label="Збільшити число іграшок"]').should('be.enabled');
  });

  it('keeps the displayed value controlled by its value prop', () => {
    const onChange = cy.stub().as('onChange');
    mountQuantityControl({ value: 3, onChange });

    cy.get('button[aria-label="Збільшити кількість"]').click();

    cy.get('@onChange').should('have.been.calledOnceWith', 4);
    cy.get('[aria-live="polite"]').should('have.text', '3');
  });
});
