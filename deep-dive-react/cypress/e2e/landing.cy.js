describe('DEEP DIVE — Landing Page & Navigation E2E', () => {
  beforeEach(() => {
    cy.clearLocalStorage();

    cy.intercept('GET', '**/api/tickets', {
      statusCode: 200,
      body: [
        {
          id: '1',
          title: 'Solo',
          price: 240,
          description1: 'One-on-one coaching with a pro trainer.',
          description2: 'Duration: 2 hours',
          description3: 'Access to unique dive locations',
        },
        {
          id: '2',
          title: 'Group',
          price: 399,
          description1: 'Small group dives (8-10 people).',
          description2: 'Duration: 4 hours',
          description3: 'Access to unique dive locations',
        },
      ],
    }).as('getTickets');

    cy.visit('/');
  });

  it('loads landing page, fetches tickets from API and displays main sections', () => {
    cy.wait('@getTickets');

    cy.contains('h1', 'DEEP DIVE').should('be.visible');
    cy.get('#about').should('exist');
    cy.get('#offer').should('exist');
    cy.get('#pricing').should('be.visible');
    cy.get('#faq').should('exist');

    cy.contains('h3', 'Solo').should('be.visible');
    cy.contains('h3', 'Group').should('be.visible');
  });

  it('expands and collapses FAQ accordion items on user click', () => {
    cy.get('#faq').scrollIntoView();
    cy.get('#faq details').first().should('not.have.attr', 'open');

    cy.get('#faq details summary').first().should('be.visible').click();
    cy.get('#faq details').first().should('have.attr', 'open');

    cy.get('#faq details summary').first().click();
    cy.get('#faq details').first().should('not.have.attr', 'open');
  });

  it('navigates to pricing section via visible navbar anchor link', () => {
    cy.get('a[href="/#pricing"]:visible').first().click();
    cy.url().should('include', '#pricing');
    cy.get('#pricing').should('be.visible');
  });

  it('navigates between Login, Cart and 404 NotFound pages', () => {
    cy.get('a[href="/login"]:visible').first().click();
    cy.url().should('include', '/login');
    cy.contains('h2', 'Welcome Diver').should('be.visible');

    cy.get('a[href="/cart"]:visible').first().click();
    cy.url().should('include', '/cart');
    cy.contains('h2', 'You cart').should('be.visible');

    cy.visit('/non-existent-page');
    cy.contains(/404|not found/i).should('be.visible');
  });
});
