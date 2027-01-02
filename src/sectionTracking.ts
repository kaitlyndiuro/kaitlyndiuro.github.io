import { subscribeAnalyticsStatus, trackAnalyticsEvent } from './analytics';

/*
 * A section counts once its top edge has moved into the upper three quarters of the
 * screen, so one that's only peeking in at the bottom doesn't count.
 */
const options = { rootMargin: '0px 0px -25% 0px' };

// Counts each section the first time it's reached.
function recordReachedSections(
  entries: IntersectionObserverEntry[],
  observer: IntersectionObserver,
) {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    trackAnalyticsEvent('section_reached', entry.target.id);
    observer.unobserve(entry.target);
  }
}

/*
 * Records which sections each visitor reaches, to show how far down the page people get.
 *
 * It waits until Clarity is ready, or sections seen before then would be missed. The
 * observer reports the sections already on screen as soon as it starts.
 */
export function trackSections() {
  subscribeAnalyticsStatus((status) => {
    if (status !== 'enabled') return;
    const observer = new IntersectionObserver(recordReachedSections, options);
    document.querySelectorAll('.section').forEach((section) => observer.observe(section));
  });
}
