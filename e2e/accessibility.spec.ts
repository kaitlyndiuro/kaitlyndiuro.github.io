import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { blockExternal } from './helpers';

test('no serious or critical accessibility problems', async ({ page }, testInfo) => {
  test.skip(
    !['w402', 'w1280'].includes(testInfo.project.name),
    'runs at phone and desktop widths only',
  );
  await blockExternal(page);
  await page.goto('/');
  await expect(page.locator('.animated-headline-phrase[data-active="true"]')).toHaveText(
    'favorite hire.',
  );

  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(
    blocking.map(
      (v) =>
        `${v.id} (${v.impact}): ${v.help} — ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
    ),
  ).toEqual([]);
});
