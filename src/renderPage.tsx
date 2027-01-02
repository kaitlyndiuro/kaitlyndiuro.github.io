import { StrictMode } from 'react';
import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { handleAnalyticsStorage, initializeAnalytics, recheckAnalytics } from './analytics';
import './styles.css';

// Draws a page of the site and starts analytics, which every page shares.
export function renderPage(page: ReactNode) {
  const rootElement = document.getElementById('root');
  if (!rootElement) throw new Error('Missing #root element.');

  /*
   * React normally draws the page a moment later. Drawing it right away means the
   * sections exist when the browser looks for the one in the address, such as #skills.
   * Otherwise a link to a section from another page would open at the top.
   */
  flushSync(() => createRoot(rootElement).render(<StrictMode>{page}</StrictMode>));

  /*
   * Scroll smoothly only once the page has loaded. Arriving at a section should be
   * instant, and a slow scroll would miss it if the text changes height on the way,
   * which happens when its fonts arrive.
   */
  window.addEventListener('load', () => document.documentElement.classList.add('smooth-scrolling'));

  void initializeAnalytics();

  /*
   * The visitor's choice can change after the page loads, so check again when:
   * - another tab changes the saved choice (storage)
   * - the page is shown again, such as with the back button (pageshow)
   * - the visitor switches back to this tab (visibilitychange)
   */
  window.addEventListener('storage', handleAnalyticsStorage);
  window.addEventListener('pageshow', recheckAnalytics);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') recheckAnalytics();
  });
}
