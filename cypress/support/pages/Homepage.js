export class Homepage {
  constructor() {
    this.elements = {};
    this.elements.image = '.image img';
    this.elements.jokes = '#joke';
    this.elements.refreshButton = '#joke';
    this.elements.cartoon = '.cartoon-open';
    this.elements.reader = 'dialog.reader';
    this.elements.readerClose = '.reader-close';
  }

  visit() {
    cy.intercept('/data/homepage.json').as('data');
    cy.intercept('*/jokes').as('jokes');
    cy.intercept('*/visit').as('visit');
    cy.visit('/');
    cy.wait(['@data', '@jokes', '@visit']);
  }

  getImage() {
    return cy.get(this.elements.image);
  }

  getJokes() {
    return cy.get(this.elements.jokes);
  }

  getRefreshButton() {
    return cy.get(this.elements.refreshButton);
  }

  getCartoons() {
    return cy.get(this.elements.cartoon);
  }

  getReader() {
    return cy.get(this.elements.reader);
  }

  getReaderClose() {
    return cy.get(this.elements.readerClose);
  }
}

export const homepage = new Homepage();
