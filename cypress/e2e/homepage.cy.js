import { homepage } from '../support/pages/Homepage';
import data from '../../public/data/homepage.json';

describe('Homepage', () => {
  it('should display all images', () => {
    homepage.visit('/');
    for (const [index, module] of data.content.cartoons.modules.entries()) {
      homepage
        .getImage()
        .eq(index)
        .should('have.attr', 'src', module.src)
        .should('have.attr', 'alt', module.alt);
    }
  });

  it('should log a site visit', () => {
    // The redesign records visits server-side via /visit but renders no
    // visible counter, so assert the request fires rather than a DOM count.
    cy.intercept('*/visit').as('visit');
    cy.visit('/');
    cy.wait('@visit').its('request.url').should('match', /\/visit$/);
  });

  it('should open a comic in the reader popup', () => {
    homepage.visit();
    homepage.getCartoons().first().click();
    homepage.getReader().should('be.visible');
    homepage.getReader().find('.reader-body img').should('be.visible');
    homepage.getReaderClose().click();
    homepage.getReader().should('not.be.visible');
  });

  it('should open a writing piece in the reader popup', () => {
    homepage.visit();
    cy.get('.writing-open').first().click();
    cy.get('dialog.reader').should('be.visible');
    cy.get('dialog.reader .reader-doc .reader-title')
      .should('be.visible')
      .invoke('text')
      .should('have.length.greaterThan', 0);
    cy.get('.reader-close').click();
    cy.get('dialog.reader').should('not.be.visible');
  });

  it('should toggle and persist the light/dark theme', () => {
    homepage.visit();
    cy.get('html')
      .invoke('attr', 'data-theme')
      .then((before) => {
        const expected = before === 'dark' ? 'light' : 'dark';
        cy.get('.theme-toggle').filter(':visible').first().click();
        cy.get('html').should('have.attr', 'data-theme', expected);
        cy.window()
          .its('localStorage')
          .invoke('getItem', 'theme')
          .should('equal', expected);
        // Persists across reload (the inline head script re-applies it).
        cy.reload();
        cy.get('html').should('have.attr', 'data-theme', expected);
      });
  });

  it('should call /api and never fetch a runtime config.json', () => {
    cy.intercept('**/conf/config.json').as('cfg');
    cy.intercept('*/jokes').as('jokes');
    cy.intercept('*/visit').as('visit');
    cy.visit('/');
    cy.wait('@jokes').its('request.url').should('include', '/api/');
    cy.wait('@visit').its('request.url').should('include', '/api/');
    cy.get('@cfg.all').should('have.length', 0);
  });

  it('should verify joke module', () => {
    homepage.visit('/');
    homepage
      .getJokes()
      .as('joke')
      .invoke('text')
      .then((firstJoke) => {
        cy.get('@joke').click();
        cy.get('@joke')
          .invoke('text')
          .should('not.equal', firstJoke)
          .then((secondJoke) => {
            homepage.getRefreshButton().click();
            cy.get('@joke').invoke('text').should('not.equal', secondJoke);
          });
      });
  });
});
