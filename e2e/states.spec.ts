/*
 * Screenshots of parts of the page that the full-page screenshots never show: the open
 * privacy dialog, the open phone menu and the carousel after it has moved on. Like the full-page test, they
 * run with reduced motion and no outside requests.
 */
import { expect, test } from '@playwright/test';
import { blockExternal, CHECKED_PROJECTS, openMenuOnPhones } from './helpers';

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(
    !CHECKED_PROJECTS.includes(testInfo.project.name),
    'runs at phone and desktop widths only',
  );
  await blockExternal(page);
  await page.goto('/');
  await page.addStyleTag({
    content:
      '*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }',
  });
  await page.evaluate(() => document.fonts.ready);
});

/*
 * With outside requests blocked, analytics can't load, so the dialog shows its "not
 * available" state and the switch is disabled. Turning analytics off is covered by the
 * Jest tests.
 */
test('privacy dialog, open', async ({ page }) => {
  await page
    .getByRole('button', { name: /privacy/i })
    .first()
    .click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(page).toHaveScreenshot('privacy-dialog.png');
});

test('phone menu, open', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.endsWith('w402'), 'larger screens show the links in a row');
  await openMenuOnPhones(page);
  await expect(page.getByRole('link', { name: 'Playground', exact: true })).toBeVisible();
  await expect(page).toHaveScreenshot('phone-menu.png');
});

// The first slide is already in the full-page screenshots, so these show the next two.
for (const position of [2, 3]) {
  test(`carousel, slide ${position}`, async ({ page }) => {
    const carousel = page.locator('.testimonial-carousel').first();
    const next = carousel
      .getByRole('button', { name: /^Next testimonial/ })
      .locator('visible=true')
      .first();
    await carousel.scrollIntoViewIfNeeded();
    for (let i = 1; i < position; i++) await next.click();
    await expect(carousel.locator('.testimonial-slide.is-active')).toHaveAttribute(
      'aria-label',
      new RegExp(`^${position} of`),
    );
    await expect(carousel).toHaveScreenshot(`carousel-slide-${position}.png`);
  });
}
