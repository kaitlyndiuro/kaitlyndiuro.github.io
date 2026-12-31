import type { Page } from '@playwright/test';

/*
 * Blocks every request except to the local site and the Google Fonts it uses, so a
 * test can't fail because another website is slow or down.
 */
export async function blockExternal(page: Page) {
  await page.route('**/*', (route) => {
    const { hostname } = new URL(route.request().url());
    const allowed = ['localhost', 'fonts.googleapis.com', 'fonts.gstatic.com'];
    return allowed.includes(hostname) ? route.continue() : route.abort();
  });
}
