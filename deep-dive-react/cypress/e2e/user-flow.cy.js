describe('DEEP DIVE — Auth, Protected Route, Booking & Cart E2E Flow', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
  });

  it('redirects unauthenticated user from /cabinet to /login', () => {
    cy.visit('/cabinet');
    cy.url().should('include', '/login');
    cy.contains('h2', 'Welcome Diver').should('be.visible');
  });

  it('shows error message when login credentials are invalid (401)', () => {
    cy.intercept('POST', '**/api/auth/login', {
      statusCode: 401,
      body: { message: 'Invalid email or password. Try Sign up if you are new.' },
    }).as('failedLogin');

    cy.visit('/login');
    cy.get('input[type="email"]').type('wrong@deepdive.com');
    cy.get('input[type="password"]').type('wrongpass');
    cy.get('button[type="submit"]').click();

    cy.wait('@failedLogin');
    cy.contains('Invalid email or password').should('be.visible');
    cy.url().should('include', '/login');
  });

  it('switches between Sign Up / Login, logs user in, opens cabinet and logs out', () => {
    cy.intercept('POST', '**/api/auth/login', {
      statusCode: 200,
      body: {
        token: 'fake-jwt-token-123',
        email: 'diver@deepdive.com',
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

    cy.url().should('include', '/cabinet');
    cy.contains('diver@deepdive.com').should('be.visible');
    cy.window().its('localStorage.token').should('eq', 'fake-jwt-token-123');

    cy.contains('button', 'Log out').click();
    cy.url().should('include', '/login');
    cy.window().then((win) => {
      expect(win.localStorage.getItem('token')).to.be.null;
      expect(win.localStorage.getItem('userEmail')).to.be.null;
    });
  });

  it('books a tour as an authenticated user and manages items in Cart', () => {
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
      body: { id: 101, title: 'Solo', price: 240, userEmail: 'diver@deepdive.com' },
    }).as('createBooking');

    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem('token', 'fake-jwt-token-123');
        win.localStorage.setItem('userEmail', 'diver@deepdive.com');
      },
    });

    cy.wait('@getTickets');

    cy.get('#pricing').scrollIntoView();
    cy.contains('button', 'Details & Book').first().should('be.visible').click();
    cy.contains('button', 'Want to dive!').should('be.visible').click();

    cy.wait('@createBooking').then((interception) => {
      expect(interception.request.headers.authorization).to.eq('Bearer fake-jwt-token-123');
      expect(interception.request.body).to.deep.equal({ title: 'Solo', price: 240 });
    });

    cy.contains('button', 'Booked! ✓').should('be.visible');

    cy.visit('/cart');
    cy.contains('h3', 'Solo').should('be.visible');
    cy.contains('Total sum:').parent().should('contain', '$240');

    cy.contains('button', '+').click();
    cy.contains('Total sum:').parent().should('contain', '$480');

    cy.contains('button', 'Complete Purchase').click();
    cy.then(() => {
      expect(alertStub).to.be.calledWith('Thanks for purchasing');
    });
    cy.contains('Your cart is currently empty').should('be.visible');
  });
});
