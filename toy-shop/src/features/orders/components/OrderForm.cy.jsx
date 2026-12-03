import OrderForm from './OrderForm.jsx';

function mountOrderForm(props = {}) {
  const onSubmit = props.onSubmit || cy.stub();

  cy.mount(<OrderForm {...props} onSubmit={onSubmit} />);
  return onSubmit;
}

function fillContactFields(overrides = {}) {
  const values = {
    firstName: 'Олена',
    patronymic: 'Іванівна',
    lastName: 'Коваль',
    phone: '+380 50 123 45 67',
    email: 'olena@example.com',
    ...overrides,
  };

  Object.entries(values).forEach(([field, value]) => {
    cy.get(`#${field}`).clear().type(value);
  });
}

describe('OrderForm', () => {
  it('shows initial fields, values, and available delivery and payment methods', () => {
    mountOrderForm({
      initialValues: {
        firstName: 'Олена',
        patronymic: 'Іванівна',
        lastName: 'Коваль',
        phone: '+380 50 123 45 67',
        email: 'olena@example.com',
        city: 'Львів',
      },
    });

    cy.get('#firstName').should('have.value', 'Олена');
    cy.get('#patronymic').should('have.value', 'Іванівна');
    cy.get('#lastName').should('have.value', 'Коваль');
    cy.get('#phone').should('have.value', '+380 50 123 45 67');
    cy.get('#email').should('have.value', 'olena@example.com');
    cy.get('#city').should('have.value', 'Львів');
    cy.get('#branch').should('exist');
    cy.contains('label', 'Нова пошта — відділення').should('be.visible');
    cy.contains('label', 'Нова пошта — поштомат').should('be.visible');
    cy.contains('label', 'Укрпошта').should('be.visible');
    cy.contains('label', 'Оплата при отриманні').should('be.visible');
    cy.contains('label', 'Оплата на банківську картку').should('be.visible');
    cy.get('input[name="deliveryMethod"][value="novaPoshtaBranch"]').should(
      'be.checked'
    );
    cy.get('input[name="paymentMethod"][value="cashOnDelivery"]').should(
      'be.checked'
    );
  });

  it('submits normalized customer and Nova Poshta branch details', () => {
    const onSubmit = mountOrderForm();

    fillContactFields({
      firstName: '  Олена  ',
      patronymic: '  Іванівна  ',
      lastName: '  Коваль  ',
      phone: '  +380 50 123 45 67  ',
      email: '  olena@example.com  ',
    });
    cy.get('#city').type('  Львів  ');
    cy.get('#branch').type('  12  ');
    cy.get('textarea').type('  Передзвонити  ');
    cy.get('button[type="submit"]').click();

    cy.wrap(onSubmit)
      .should('have.been.calledOnce')
      .and('have.been.calledWithExactly', {
        customer: {
          firstName: 'Олена',
          patronymic: 'Іванівна',
          lastName: 'Коваль',
          name: 'Олена Іванівна Коваль',
          email: 'olena@example.com',
          phone: '+380 50 123 45 67',
          address: 'Львів, Нова пошта — відділення 12',
        },
        delivery: {
          method: 'novaPoshtaBranch',
          label: 'Нова пошта — відділення',
          address: 'Львів, Нова пошта — відділення 12',
          details: { city: 'Львів', branch: '12' },
        },
        paymentMethod: 'Оплата при отриманні',
        comment: 'Передзвонити',
      });
  });

  it('shows required-field errors and does not submit an empty form', () => {
    const onSubmit = mountOrderForm();

    cy.get('button[type="submit"]').click();

    [
      'Вкажіть ім’я.',
      'Вкажіть прізвище.',
      'Вкажіть електронну пошту.',
      'Вкажіть номер телефону.',
      'Вкажіть місто.',
      'Вкажіть номер або назву відділення.',
    ].forEach((message) => {
      cy.contains('[role="alert"]', message).should('be.visible');
    });
    cy.wrap(onSubmit).should('not.have.been.called');
  });

  it('shows validation errors for an invalid phone and email', () => {
    const onSubmit = mountOrderForm();

    fillContactFields({ phone: '12345', email: 'invalid-email' });
    cy.get('#city').type('Львів');
    cy.get('#branch').type('12');
    cy.get('button[type="submit"]').click();

    cy.contains(
      '[role="alert"]',
      'Введіть український номер у форматі 0981234567 або +380981234567.'
    ).should('be.visible');
    cy.contains('[role="alert"]', 'Введіть коректну електронну адресу.').should(
      'be.visible'
    );
    cy.wrap(onSubmit).should('not.have.been.called');
  });

  it('requires a locker number when Nova Poshta locker delivery is selected', () => {
    const onSubmit = mountOrderForm();

    fillContactFields();
    cy.get('#city').type('Львів');
    cy.get('input[name="deliveryMethod"][value="novaPoshtaLocker"]').check();

    cy.get('#lockerNumber').should('exist');
    cy.get('#branch').should('not.exist');
    cy.get('button[type="submit"]').click();

    cy.contains('[role="alert"]', 'Вкажіть номер поштомата.').should(
      'be.visible'
    );
    cy.wrap(onSubmit).should('not.have.been.called');
  });

  it('shows Ukrposhta address fields and required-field errors', () => {
    const onSubmit = mountOrderForm();

    cy.get('input[name="deliveryMethod"][value="ukrposhta"]').check();
    cy.get('#city').should('be.visible');
    cy.get('#street').should('be.visible');
    cy.get('#building').should('be.visible');
    cy.get('#postalCode').should('be.visible');
    cy.get('#branch').should('not.exist');
    cy.get('button[type="submit"]').click();

    [
      'Вкажіть місто.',
      'Вкажіть вулицю.',
      'Вкажіть номер будинку.',
      'Вкажіть поштовий індекс.',
    ].forEach((message) => {
      cy.contains('[role="alert"]', message).should('be.visible');
    });
    cy.wrap(onSubmit).should('not.have.been.called');
  });

  it('rejects invalid Ukrposhta postal codes and accepts a five-digit code', () => {
    const onSubmit = mountOrderForm();

    fillContactFields();
    cy.get('input[name="deliveryMethod"][value="ukrposhta"]').check();
    cy.get('#city').type('Львів');
    cy.get('#street').type('Шевченка');
    cy.get('#building').type('10');

    cy.get('#postalCode').type('1234');
    cy.get('button[type="submit"]').click();
    cy.contains('[role="alert"]', 'Індекс має містити 5 цифр.').should(
      'be.visible'
    );

    cy.get('#postalCode').clear().type('12abc');
    cy.get('button[type="submit"]').click();
    cy.contains('[role="alert"]', 'Індекс має містити 5 цифр.').should(
      'be.visible'
    );
    cy.wrap(onSubmit).should('not.have.been.called');

    cy.get('#postalCode').clear().type('12345');
    cy.get('button[type="submit"]').click();
    cy.wrap(onSubmit).should('have.been.calledOnce');
    cy.contains('[role="alert"]', 'Індекс має містити 5 цифр.').should(
      'not.exist'
    );
  });

  it('clears a field validation error after the field is corrected', () => {
    mountOrderForm();

    cy.get('button[type="submit"]').click();
    cy.contains('[role="alert"]', 'Вкажіть ім’я.').should('be.visible');

    cy.get('#firstName').type('Олена');
    cy.contains('[role="alert"]', 'Вкажіть ім’я.').should('not.exist');
  });

  it('shows a rejected submission error and restores the submit button', () => {
    const onSubmit = cy.stub();
    onSubmit.rejects(new Error('Не вдалося оформити замовлення.'));
    mountOrderForm({ onSubmit });

    fillContactFields();
    cy.get('#city').type('Львів');
    cy.get('#branch').type('12');
    cy.get('button[type="submit"]').click();

    cy.wrap(onSubmit).should('have.been.calledOnce');
    cy.contains('[role="alert"]', 'Не вдалося оформити замовлення.').should(
      'be.visible'
    );
    cy.get('button[type="submit"]')
      .should('be.enabled')
      .and('have.text', 'Підтвердити замовлення');
  });
});
