Cypress.Commands.add('visitApp', (path = '/') =>
  cy.visit(path, {
    onBeforeLoad(window) {
      window.sessionStorage.setItem('auth-prompt-dismissed', 'true');
      window.localStorage.removeItem('knitted-toy-carts-by-user');
      window.localStorage.removeItem('knitted-toy-cart');
      window.localStorage.removeItem('knitted-toy-account-data');
    },
  })
);
