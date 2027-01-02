/*
 * Scans the page with axe, a tool that finds common accessibility problems such as
 * low contrast, missing labels and incorrect ARIA. It can't judge everything, such as
 * whether a label makes sense, so it doesn't replace trying the site with a keyboard
 * and a screen reader.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { blockExternal, CHECKED_PROJECTS, openMenuOnPhones } from './helpers';

for (const [name, path] of [
  ['home page', '/'],
  ['Playground page', '/playground/'],
]) {
  test(`no serious or critical accessibility problems on the ${name}`, async ({
    page,
  }, testInfo) => {
    // One phone and one desktop width are enough to cover both layouts.
    test.skip(
      !CHECKED_PROJECTS.includes(testInfo.project.name),
      'runs at phone and desktop widths only',
    );
    await blockExternal(page);
    await page.goto(path);
    // Wait until the page is drawn, and on the home page for the headline to settle.
    await page.locator('h1').waitFor();
    if (path === '/')
      await expect(page.locator('.animated-headline-phrase[data-active="true"]')).toHaveText(
        'favorite hire.',
      );

    // On phones, check the page with its menu open, so the links are checked too.
    await openMenuOnPhones(page);

    // The A and AA levels of WCAG 2.0 and 2.1, the accessibility standard most sites aim for.
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    // Smaller problems don't fail the check, so it only stops a merge for something important.
    const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    // Compare a readable list, so a failure names each problem and where it is.
    expect(
      blocking.map(
        (v) =>
          `${v.id} (${v.impact}): ${v.help} — ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
      ),
    ).toEqual([]);
  });
}
