// // @ts-check
import { test, expect } from '../support/pageObjects/PageFixtures';
import AxeBuilder from '@axe-core/playwright';

test.describe('Accessibility Scans', () => {
  test.describe.configure({ retries: 0 });

  test('HomePage a11y', async ({ homePage }) => {
    await homePage.goto();
    // Exclude the video embeds: Playwright lets axe descend into the
    // cross-origin YouTube iframes and audit YouTube's own markup, which we
    // can't fix. We only audit our own page.
    const accessibilityScanResults = await new AxeBuilder({
      page: homePage.page
    })
      .exclude('iframe')
      .analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });
});
