import BasePage from '../BasePage.js';
import Image from '../components/Image.js';
import Joke from '../components/Joke.js';

/**
 * @extends {BasePage}
 */
export default class HomePage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.image = new Image(page);
    this.joke = new Joke(page);
  }

  async goto() {
    const dataReq = this.page.waitForRequest('/data/homepage.json');
    const jokes = this.page.waitForRequest('**/jokes');
    const visit = this.page.waitForRequest('**/visit');

    await super.goto('/');
    // Wait for the data + API calls to fire (confirms the app booted and
    // logged a visit). Deliberately NOT waitForLoadState('networkidle') —
    // a CDN keep-alive keeps the connection non-idle, so it never settles;
    // per-test web assertions auto-wait for rendered content instead.
    await Promise.all([dataReq, jokes, visit]);
  }
}
