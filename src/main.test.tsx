import { expect, test } from '@jest/globals';
import { act, screen, within } from '@testing-library/react';
import { roles } from './resume';

test('shows testimonials only under the roles that have them', async () => {
  // jsdom does not implement matchMedia, which the animated headline uses.
  window.matchMedia = () =>
    ({
      matches: true,
      addEventListener() {},
      removeEventListener() {},
    }) as unknown as MediaQueryList;
  document.body.innerHTML = '<div id="root"></div>';
  await act(async () => {
    await import('./main');
  });

  expect(roles.some((role) => role.testimonials)).toBe(true);
  for (const role of roles) {
    const article = screen.getByRole('heading', { name: role.title }).closest('article')!;
    const carousel = within(article).queryByRole('region', { name: /In their words/ });
    expect(carousel !== null).toBe(role.testimonials !== undefined);
  }
});
