import { expect, test } from '@playwright/test';

// Checks every link once, at one width.
test('every link on the page works', async ({ page, request }, testInfo) => {
  test.skip(testInfo.project.name !== 'w1280', 'runs once');
  await page.goto('/');
  const hrefs = await page
    .locator('a[href]')
    .evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
  const unique = [...new Set(hrefs)];
  const siteOrigin = new URL(page.url()).origin;
  const broken: string[] = [];

  for (const href of unique) {
    const url = new URL(href);
    if (url.origin === siteOrigin) {
      if (url.hash && url.pathname === '/' && !url.hash.startsWith('#!')) {
        // In-page anchor: the target must exist.
        if ((await page.locator(`[id="${decodeURIComponent(url.hash.slice(1))}"]`).count()) === 0)
          broken.push(`${href} (no such section)`);
      } else if (!(await request.get(href)).ok()) {
        broken.push(`${href} (not found)`);
      }
    } else if (url.protocol === 'https:') {
      /*
       * External sites (LinkedIn especially) often refuse automated requests, so only
       * flag clear "gone" answers, and treat everything else as a warning.
       */
      try {
        const res = await request.get(href, { timeout: 15_000, maxRedirects: 5 });
        if (res.status() === 404 || res.status() === 410) broken.push(`${href} (${res.status()})`);
        else if (!res.ok())
          console.warn(`::warning::${href} answered ${res.status()} (not treated as a failure)`);
      } catch (error) {
        console.warn(`::warning::${href} could not be reached: ${(error as Error).message}`);
      }
    }
  }
  expect(broken).toEqual([]);
});
