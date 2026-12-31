/*
 * Uses the site the way a visitor would, by clicking and pressing keys in a real
 * browser. The Jest tests check components on their own in a simulated page, which
 * has no layout or scrolling. These check that the finished site works as a whole.
 */
import { expect, test } from '@playwright/test';
import { blockExternal } from './helpers';

// One phone and one desktop width are enough to cover both layouts.
test.beforeEach(async ({ page }, testInfo) => {
  test.skip(
    !['w402', 'w1280'].includes(testInfo.project.name),
    'runs at phone and desktop widths only',
  );
  await blockExternal(page);
  await page.goto('/');
});

// The address alone isn't enough, because it changes even if the section is missing.
test('navigation links jump to their sections', async ({ page }) => {
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  for (const id of ['experience', 'skills', 'education']) {
    await nav.locator(`a[href="#${id}"]`).click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    await expect(page.locator(`#${id}`)).toBeInViewport();
  }
});

/*
 * "noreferrer" or "noopener" stops the page that opens from controlling the tab the
 * visitor came from. This checks the link itself and never contacts LinkedIn.
 */
test('LinkedIn links open safely in a new tab', async ({ page }) => {
  const links = page.locator('a[href="https://www.linkedin.com/in/kaitlyndiuro"]');
  expect(await links.count()).toBeGreaterThan(0);
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noreferrer|noopener/);
  }
});

test('the resume button points at a downloadable PDF that exists', async ({ page, request }) => {
  const link = page.locator('a[download]');
  await expect(link).toHaveAttribute('download', 'Kaitlyn_Diuro_Resume_Website.pdf');
  /*
   * If the file were missing, the test server would send the home page instead and still
   * report success, so check that the response is really a PDF.
   */
  const response = await request.get(
    new URL('Kaitlyn_Diuro_Resume_Website.pdf', page.url()).toString(),
  );
  expect(response.ok()).toBe(true);
  expect(response.headers()['content-type']).toContain('pdf');
});

/*
 * The skip link lets people who use a keyboard go straight to the content instead of
 * tabbing through the menu first.
 */
test('the skip link is the first tab stop and moves focus to the main content', async ({
  page,
}) => {
  // Until React has drawn the page, there's nothing for Tab to land on.
  await page.locator('.animated-headline-phrase[data-active="true"]').waitFor();
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
  // The next Tab goes to the first link in the main content, not back to the menu.
  await page.keyboard.press('Tab');
  await expect(page.locator('main a').first()).toBeFocused();
});

test('carousel buttons change the testimonial and wrap around', async ({ page }) => {
  const carousel = page.locator('.testimonial-carousel').first();
  const slides = carousel.locator('.testimonial-slide');
  const count = await slides.count();
  test.skip(count < 2, 'needs at least two testimonials');
  // Each button is on the page twice, for phones and wider screens. Use the visible one.
  const next = carousel
    .getByRole('button', { name: /^Next testimonial/ })
    .locator('visible=true')
    .first();
  const previous = carousel
    .getByRole('button', { name: /^Previous testimonial/ })
    .locator('visible=true')
    .first();
  await carousel.scrollIntoViewIfNeeded();

  const active = carousel.locator('.testimonial-slide.is-active');
  await expect(active).toHaveAttribute('aria-label', `1 of ${count}`);
  await next.click();
  await expect(active).toHaveAttribute('aria-label', `2 of ${count}`);
  // From the second slide, going back twice passes the first and wraps to the last.
  await previous.click();
  await previous.click();
  await expect(active).toHaveAttribute('aria-label', `${count} of ${count}`);
});
