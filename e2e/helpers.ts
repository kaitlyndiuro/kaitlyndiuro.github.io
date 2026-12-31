import type { Page } from '@playwright/test';

// Keep tests offline except for the local site and the Google Fonts it uses.
export async function blockExternal(page: Page) {
  await page.route('**/*', (route) => {
    const { hostname } = new URL(route.request().url());
    const allowed = ['localhost', 'fonts.googleapis.com', 'fonts.gstatic.com'];
    return allowed.includes(hostname) ? route.continue() : route.abort();
  });
}
