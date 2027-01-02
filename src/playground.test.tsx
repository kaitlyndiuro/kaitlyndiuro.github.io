import { beforeAll, beforeEach, expect, jest, test } from '@jest/globals';
import { act, fireEvent, screen, within } from '@testing-library/react';
import * as analytics from './analytics';
import { projects } from './projects';

// Watch clicks without sending anything.
const trackEvent = jest.spyOn(analytics, 'trackAnalyticsEvent').mockImplementation(() => {});

// Loading playground.tsx draws the whole page, so it's loaded once and shared by these tests.
beforeAll(async () => {
  // jsdom can't follow links, so stop it from trying.
  document.addEventListener('click', (event) => event.preventDefault());
  document.body.innerHTML = '<div id="root"></div>';
  await act(async () => {
    await import('./playground');
  });
});

beforeEach(() => {
  trackEvent.mockClear();
});

test('shows every project with its details and screenshots', () => {
  for (const project of projects) {
    const card = screen.getByRole('article', { name: project.name });
    expect(within(card).getByText(project.summary)).toBeTruthy();
    expect(within(card).getByText(project.stillFiguringOut)).toBeTruthy();
    expect(within(card).getAllByRole('img')).toHaveLength(project.screenshots.length);
  }
});

test('"Try it live" and "GitHub" open safely in a new tab and are counted', () => {
  const [project] = projects;
  for (const [name, url, detail] of [
    [/Try it live/, project.liveUrl, `${project.id}_live`],
    [/GitHub/, project.githubUrl, `${project.id}_github`],
  ] as const) {
    trackEvent.mockClear();
    const link = screen.getByRole('link', { name });
    expect(link.getAttribute('href')).toBe(url);
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noreferrer');

    fireEvent.click(link);
    expect(trackEvent.mock.calls).toEqual([['project_link_click', detail]]);
  }
});

test('the header links back to the home page', () => {
  const header = within(screen.getByRole('banner'));
  expect(header.getByRole('link', { name: 'Home' }).getAttribute('href')).toBe('../');
  expect(header.getByRole('link', { name: /Kaitlyn Diuro home/ }).getAttribute('href')).toBe('../');
});

test('the menu links to the sections of the home page and counts clicks', () => {
  const link = within(screen.getByRole('banner')).getByRole('link', { name: 'Skills' });
  expect(link.getAttribute('href')).toBe('../#skills');
  fireEvent.click(link);
  expect(trackEvent.mock.calls).toEqual([['menu_click', 'skills']]);
});

test('the footer keeps the privacy settings', () => {
  const footer = within(screen.getByRole('contentinfo'));
  expect(footer.getByRole('button', { name: 'Privacy & Analytics' })).toBeTruthy();
});
