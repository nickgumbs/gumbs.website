// @ts-check
import { test, expect } from '../support/pageObjects/PageFixtures';
import data from '../../public/data/homepage.json';

test.beforeEach(async ({ homePage }) => {
  await homePage.goto();
});

test.describe('Homepage', () => {
  test('should display all images', async ({ homePage }) => {
    const images = await homePage.image.getImage();
    for (const [index, module] of data.content.cartoons.modules.entries()) {
      const image = images.locator(`nth=${index}`);
      await Promise.all([
        expect(image).toHaveAttribute('src', module.src),
        expect(image).toHaveAttribute('alt', module.alt)
      ]);
    }
  });

  test('should log a site visit on load', async ({ homePage, page }) => {
    // The redesign records visits via /visit but renders no visible counter,
    // so assert the request fires on load rather than a DOM count.
    const visitReq = page.waitForRequest('**/visit');
    await homePage.goto();
    expect((await visitReq).url()).toMatch(/\/visit$/);
  });

  test('should render all video embeds', async ({ page }) => {
    const frames = page.locator('.video-wrapper iframe');
    await expect(frames).toHaveCount(data.content.animation.modules.length);
    const count = await frames.count();
    for (let i = 0; i < count; i++) {
      const frame = frames.nth(i);
      await expect(frame).toHaveAttribute('src', /youtube\.com\/embed\//);
      await frame.scrollIntoViewIfNeeded();
      // The player must have real layout size AND an uncollapsed content box.
      // A stray class="video" on the iframe applies the aspect-ratio padding
      // meant for the container, squashing the player to ~1px (blank embed).
      const box = await frame.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return {
          w: r.width,
          h: r.height,
          contentH:
            el.clientHeight -
            parseFloat(s.paddingTop) -
            parseFloat(s.paddingBottom)
        };
      });
      expect(box.w, `video ${i} width`).toBeGreaterThan(100);
      expect(box.h, `video ${i} height`).toBeGreaterThan(100);
      expect(box.contentH, `video ${i} content height`).toBeGreaterThan(100);
    }
  });

  test('should open a comic in the reader popup, larger than inline', async ({
    page
  }) => {
    // Tall viewport so the (square) popup isn't bounded by viewport height.
    await page.setViewportSize({ width: 1200, height: 1000 });
    const inline = page.locator('.cartoon-open img').first();
    await inline.scrollIntoViewIfNeeded();
    const inlineW = (await inline.boundingBox()).width;
    await page.locator('.cartoon-open').first().click();
    const dlg = page.locator('dialog.reader');
    await expect(dlg).toBeVisible();
    const popImg = dlg.locator('.reader-image img');
    await expect(popImg).toBeVisible();
    const popW = (await popImg.boundingBox()).width;
    // A lightbox must not render the image smaller than it is inline.
    expect(popW, 'popup image width vs inline').toBeGreaterThanOrEqual(inlineW);
    await page.locator('.reader-close').click();
    await expect(dlg).toBeHidden();
  });

  test('should open a writing piece in the reader popup', async ({ page }) => {
    await page.locator('.writing-open').first().click();
    const dlg = page.locator('dialog.reader');
    await expect(dlg).toBeVisible();
    await expect(dlg.locator('.reader-doc .reader-title')).toBeVisible();
    await page.locator('.reader-close').click();
    await expect(dlg).toBeHidden();
  });

  test('should verify joke module', async ({ homePage, page }) => {
    const jokeElement = await homePage.joke.getJokes();
    const refreshButton = await homePage.joke.getRefreshButton();

    await expect(jokeElement).toBeVisible();
    await expect(jokeElement).not.toHaveText('');

    // A working random endpoint yields more than one distinct joke across
    // refreshes. Asserting that *every* refresh changes the text is flaky — the
    // same joke can repeat ~1/38 of the time — so refresh until we've seen two
    // distinct jokes (astronomically reliable with 38 jokes).
    const seen = new Set([(await jokeElement.textContent())?.trim()]);
    await expect
      .poll(
        async () => {
          const resp = page.waitForResponse('**/jokes').catch(() => null);
          await refreshButton.click();
          await resp;
          await expect(jokeElement).not.toHaveText('');
          seen.add((await jokeElement.textContent())?.trim());
          return seen.size;
        },
        {
          timeout: 15000,
          message: 'expected >1 distinct joke across refreshes'
        }
      )
      .toBeGreaterThan(1);
  });
});
