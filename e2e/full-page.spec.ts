import { expect, test } from '@playwright/test';
import { blockExternal } from './helpers';

test('home page, full length', async ({ page }) => {
  // Keep the test offline except for the local site and the Google Fonts it uses.
  await page.route('**/*', (route) => {
    const { hostname } = new URL(route.request().url());
    const allowed = ['localhost', 'fonts.googleapis.com', 'fonts.gstatic.com'];
    return allowed.includes(hostname) ? route.continue() : route.abort();
  });

  await page.goto('/');
  // Reduced motion makes the headline settle on its final phrase.
  await expect(page.locator('.animated-headline-phrase[data-active="true"]')).toHaveText(
    'favorite hire.',
  );
  await page.addStyleTag({
    content:
      '*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }',
  });

  // Scroll to the bottom so every image and lazy section is loaded.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    window.scrollTo(0, 0);
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState('networkidle');

  await expect(page).toHaveScreenshot('full-page.png', { fullPage: true });
});

test('Playground page, full length', async ({ page }) => {
  await blockExternal(page);
  await page.goto('/playground/');
  await page.addStyleTag({
    content:
      '*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }',
  });
  // The screenshots load lazily, so scroll down until every one has loaded.
  for (const image of await page.locator('img').all()) {
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveJSProperty('complete', true);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState('networkidle');

  await expect(page).toHaveScreenshot('playground.png', { fullPage: true });
});
