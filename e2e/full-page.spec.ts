import { test, expect } from '@playwright/test';

test('full page visual regression', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await expect(page.getByText('favorite hire.').first()).toBeVisible();
  await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}' });
  await page.evaluate(() => document.fonts.ready);
  // Scroll through the whole page so lazy or scroll-triggered content renders.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 100));
    }
    window.scrollTo(0, 0);
  });
  await expect(page).toHaveScreenshot('full-page.png', { fullPage: true });
});
