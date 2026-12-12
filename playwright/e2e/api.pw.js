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

// CORS is locked to the site's own origin: other websites can't call the API
// from their visitors' browsers. (Non-browser clients like curl still get 200 —
// that's inherent to a public browser API; cost is bounded by the throttle.)
test.describe('CORS lockdown', () => {
  test('echoes the site origin and refuses foreign origins', async ({
    request,
    baseURL
  }) => {
    test.skip(
      !baseURL || /localhost|127\.0\.0\.1/.test(baseURL),
      'no /api origin on the dev server'
    );
    const own = new URL(baseURL).origin;
    const api = `${baseURL}/api/jokes`;

    const okRes = await request.get(api, { headers: { Origin: own } });
    expect(
      okRes.headers()['access-control-allow-origin'],
      'own origin echoed'
    ).toBe(own);

    const foreign = 'https://evil.example';
    const badRes = await request.get(api, { headers: { Origin: foreign } });
    const acao = badRes.headers()['access-control-allow-origin'];
    expect(acao, 'foreign origin not echoed').not.toBe(foreign);
    expect(acao, 'wildcard not used').not.toBe('*');
  });
});
