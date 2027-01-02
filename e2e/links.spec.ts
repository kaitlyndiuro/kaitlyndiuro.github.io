/*
 * Finds every link on the page and checks that it goes somewhere:
 * - Links to a section need that section to be on the page.
 * - Links to the site's own files, such as the resume, need the file to exist.
 * - Links to other websites fail only if that site says the page is gone.
 *
 * Unlike the other tests, this one contacts real websites.
 */
import { expect, test } from '@playwright/test';

// The links are the same at every width, so one is enough.
for (const path of ['/', '/playground/']) {
  test(`every link on ${path} works`, async ({ page, request }, testInfo) => {
    test.skip(testInfo.project.name !== 'w1280', 'runs once');
    await page.goto(path);
    const hrefs = await page
      .locator('a[href]')
      .evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
    // The same address can appear more than once, such as LinkedIn. Check each one once.
    const unique = [...new Set(hrefs)];
    const siteOrigin = new URL(page.url()).origin;
    // Collect every broken link, so one run reports them all instead of stopping at the first.
    const broken: string[] = [];

    for (const href of unique) {
      const url = new URL(href);
      if (url.origin === siteOrigin) {
        if (url.hash && url.pathname === '/' && !url.hash.startsWith('#!')) {
          // A section link points to the element with the same id. The sections are on the
          // home page, so open it first if the link came from another page.
          if (new URL(page.url()).pathname !== '/') await page.goto('/');
          await page.locator('h1').waitFor();
          if ((await page.locator(`[id="${decodeURIComponent(url.hash.slice(1))}"]`).count()) === 0)
            broken.push(`${href} (no such section)`);
        } else {
          /*
           * For a missing file, the test server sends the home page and reports success,
           * so a file that comes back as a web page counts as missing. Links to the site's
           * pages end in a slash, and those should come back as a web page.
           */
          const res = await request.get(href);
          const isPage = res.headers()['content-type']?.includes('text/html');
          const isPageLink = url.pathname.endsWith('/');
          if (!res.ok() || isPage !== isPageLink) broken.push(`${href} (not found)`);
        }
      } else if (url.protocol === 'https:') {
        /*
         * Some sites, LinkedIn especially, turn away automated visits even when the link
         * works. Only 404 (not found) and 410 (gone) count as broken. Anything else is a
         * warning, so another site's outage can't block a merge.
         */
        try {
          const res = await request.get(href, { timeout: 15_000, maxRedirects: 5 });
          if (res.status() === 404 || res.status() === 410)
            broken.push(`${href} (${res.status()})`);
          else if (!res.ok())
            console.warn(`::warning::${href} answered ${res.status()} (not treated as a failure)`);
        } catch (error) {
          console.warn(`::warning::${href} could not be reached: ${(error as Error).message}`);
        }
      }
    }
    expect(broken).toEqual([]);
  });
}
