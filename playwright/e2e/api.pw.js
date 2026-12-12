// @ts-check
// Guards the cost-hardening + the joke-refresh fix on the DEPLOYED API:
// /jokes and /visit must never be cached (jokes are random per call; visits
// mutate a counter). Caching /jokes is exactly what broke the refresh button.
// Skips against the dev server, which has no /api origin.
import { test, expect } from '../support/pageObjects/PageFixtures';

test.describe('API caching', () => {
  for (const path of ['/api/jokes', '/api/visit']) {
    test(`${path} responds 200 and is not cached`, async ({
      request,
      baseURL
    }) => {
      test.skip(
        !baseURL || /localhost|127\.0\.0\.1/.test(baseURL),
        'no /api origin on the dev server'
      );
      const res = await request.get(`${baseURL}${path}`);
      expect(res.status(), `${path} status`).toBe(200);
      expect(
        res.headers()['cache-control'] || '',
        `${path} Cache-Control`
      ).toContain('no-store');
    });
  }
});
