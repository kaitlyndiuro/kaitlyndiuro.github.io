import { beforeAll, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { act, fireEvent, screen, within } from '@testing-library/react';
import * as analytics from './analytics';
import { roles } from './resume';

// Watch these two functions without letting them do anything.
const trackEvent = jest.spyOn(analytics, 'trackAnalyticsEvent').mockImplementation(() => {});
const recheck = jest.spyOn(analytics, 'recheckAnalytics').mockImplementation(() => {});

// Loading main.tsx draws the whole page, so it's loaded once and shared by these tests.
beforeAll(async () => {
  // jsdom does not implement matchMedia, which the animated headline uses.
  window.matchMedia = () =>
    ({
      matches: true,
      addEventListener() {},
      removeEventListener() {},
    }) as unknown as MediaQueryList;
  // jsdom can't follow links, so stop it from trying.
  document.addEventListener('click', (event) => event.preventDefault());
  document.body.innerHTML = '<div id="root"></div>';
  await act(async () => {
    await import('./main');
  });
});

beforeEach(() => {
  trackEvent.mockClear();
  recheck.mockClear();
});

test('shows testimonials only under the roles that have them', () => {
  expect(roles.some((role) => role.testimonials)).toBe(true);
  for (const role of roles) {
    const article = screen.getByRole('heading', { name: role.title }).closest('article')!;
    const carousel = within(article).queryByRole('region', { name: /In their words/ });
    expect(carousel !== null).toBe(role.testimonials !== undefined);
  }
});

describe('link clicks', () => {
  test.each([
    [
      'header',
      'menu',
      () => within(screen.getByRole('banner')).getByRole('link', { name: /LinkedIn/ }),
    ],
    [
      'main section',
      'top_button',
      () => within(screen.getByRole('main')).getByRole('link', { name: 'LinkedIn' }),
    ],
    [
      'footer',
      'footer',
      () => within(screen.getByRole('contentinfo')).getByRole('link', { name: /LinkedIn/ }),
    ],
  ])('the LinkedIn link in the %s is counted as %s', (_place, detail, findLink) => {
    fireEvent.click(findLink());
    expect(trackEvent.mock.calls).toEqual([['linkedin_click', detail]]);
  });

  test('a menu link is counted with its section', () => {
    fireEvent.click(within(screen.getByRole('banner')).getByRole('link', { name: 'Skills' }));
    expect(trackEvent.mock.calls).toEqual([['menu_click', 'skills']]);
  });

  test.each([
    ['menu', 'menu', () => within(screen.getByRole('banner'))],
    ['main section', 'top_button', () => within(screen.getByRole('main'))],
  ])('the Playground link in the %s is counted as %s', (_place, detail, findArea) => {
    const link = findArea().getByRole('link', { name: /Playground/ });
    expect(link.getAttribute('href')).toBe('./playground/');
    fireEvent.click(link);
    expect(trackEvent.mock.calls).toEqual([['playground_click', detail]]);
  });

  test('the resume download is counted', () => {
    fireEvent.click(screen.getByRole('link', { name: /resume/i }));
    expect(trackEvent.mock.calls).toEqual([['resume_download']]);
  });
});

test('smooth scrolling starts when the page has loaded', () => {
  const page = document.documentElement;
  page.classList.remove('smooth-scrolling');
  window.dispatchEvent(new Event('load'));
  expect(page.classList.contains('smooth-scrolling')).toBe(true);
});

describe('switching tabs', () => {
  test.each([
    ['rechecks analytics when the visitor comes back', 'visible', 1],
    ['does nothing when the visitor leaves', 'hidden', 0],
  ])('%s', (_name, visibilityState, expectedChecks) => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: visibilityState,
    });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(recheck).toHaveBeenCalledTimes(expectedChecks);
  });
});

// Keep this last, because it loads main.tsx again on an empty page.
test('reports a clear error when the page has no #root element', async () => {
  document.body.innerHTML = '';
  jest.resetModules();
  await expect(import('./main')).rejects.toThrow('Missing #root element.');
});
