describe('DEEP DIVE — Auth, Protected Route & Cart E2E Flow', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
  });

  it('redirects unauthenticated user from /cabinet to /login', () => {
    cy.visit('/cabinet');
    cy.url().should('include', '/login');
    cy.contains('h2', 'Welcome Diver').should('be.visible');
  });

  it('switches between Login and Sign Up modes and logs user in', () => {
    cy.intercept('POST', '**/api/auth/login', {
      statusCode: 200,
      body: {
        token: 'fake-jwt-token-123',
        user: { email: 'diver@deepdive.com' },
      },
    }).as('loginUser');

    cy.visit('/login');


    cy.contains('button', 'Sign up').click();
    cy.contains('h2', 'Create Account').should('be.visible');
    cy.contains('button', 'Log in').click();
    cy.contains('h2', 'Welcome Diver').should('be.visible');


    cy.get('input[type="email"]').type('diver@deepdive.com');
    cy.get('input[type="password"]').type('Secret1234');
    cy.get('button[type="submit"]').click();

    cy.wait('@loginUser').its('request.body').should('deep.equal', {
      email: 'diver@deepdive.com',
      password: 'Secret1234',
    });
  });

  it('books a tour from Pricing modal and manages items in Cart', () => {
    const alertStub = cy.stub();
    cy.on('window:alert', alertStub);

    cy.intercept('GET', '**/api/tickets', {
      statusCode: 200,
      body: [
        {
          id: '1',
          title: 'Solo',
          price: 240,
          description1: 'One-on-one coaching.',
          description2: 'Duration: 2 hours',
          description3: 'Unique dive locations',
        },
      ],
    }).as('getTickets');

    cy.intercept('POST', '**/api/bookings', {
      statusCode: 201,
      body: { id: 1, title: 'Solo', price: 240 },
    }).as('createBooking');


    cy.visit('/');
    cy.wait('@getTickets');

    cy.contains('button', 'Details & Book').first().click({ force: true });
    cy.contains('button', 'Want to dive!').click({ force: true });
    cy.wait('@createBooking');
    cy.contains('button', 'Booked! ✓').should('be.visible');


    cy.window().then((win) => {
      win.localStorage.setItem(
        'userBookings',
        JSON.stringify([{ id: 1, title: 'Solo', price: 240 }])
      );
    });

    cy.visit('/cart');
    cy.contains('h3', 'Solo').should('be.visible');
    cy.contains('Total sum:').parent().should('contain', '$240');


    cy.contains('button', '+').click();
    cy.contains('Total sum:').parent().should('contain', '$480');


    cy.contains('button', 'Complete Purchase').click();
    cy.then(() => {
      expect(alertStub).to.be.calledWith('Thanks for purchasing');
    });


    cy.get('button[title="Remove"]').click();
    cy.contains('Your cart is currently empty').should('be.visible');
  });
});
