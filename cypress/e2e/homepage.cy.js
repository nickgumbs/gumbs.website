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
