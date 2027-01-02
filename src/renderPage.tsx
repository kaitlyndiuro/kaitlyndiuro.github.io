import { StrictMode } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { handleAnalyticsStorage, initializeAnalytics, recheckAnalytics } from './analytics';
import './styles.css';

// Draws a page of the site and starts analytics, which every page shares.
export function renderPage(page: ReactNode) {
  const rootElement = document.getElementById('root');
  if (!rootElement) throw new Error('Missing #root element.');

  createRoot(rootElement).render(<StrictMode>{page}</StrictMode>);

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
