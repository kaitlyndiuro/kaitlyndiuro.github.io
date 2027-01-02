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

// One phone and one desktop width are enough to cover both layouts, in each browser.
export const CHECKED_PROJECTS = ['w402', 'w1280', 'webkit-w402', 'webkit-w1280'];

// On phones the menu links are hidden until the menu button is pressed.
export async function openMenuOnPhones(page: Page) {
  const button = page.getByRole('button', { name: 'Menu', exact: true });
  if (await button.isVisible()) await button.click();
}
