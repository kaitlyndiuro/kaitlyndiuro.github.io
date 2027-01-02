import { subscribeAnalyticsStatus, trackAnalyticsEvent } from './analytics';

/*
 * How long scrolling must pause before sections count as reached, in milliseconds.
 *
 * Clicking a menu link scrolls smoothly down the page, past the sections in between.
 * Counting a section as soon as it appeared would count those too, even though the
 * visitor never stopped to look at them. Timing how long each section stays on screen
 * doesn't work either: on a long page, a menu jump can keep one on screen for almost
 * a second. A menu jump never pauses on the way, though, so waiting for scrolling to
 * stop is what tells passing by apart from reading.
 */
const scrollPause = 200;

/*
 * A section counts when it's near the middle of the screen, so one that's only peeking
 * in at the top or bottom doesn't count.
 */
function isOnScreen(section: Element) {
  const { top, bottom } = section.getBoundingClientRect();
  return top < window.innerHeight * 0.75 && bottom > window.innerHeight * 0.35;
}

/*
 * Records which sections each visitor reaches, to show how far down the page people get.
 * Each section counts once per page load. It waits until Clarity is ready, or sections
 * reached before then would be missed.
 */
export function trackSections() {
  subscribeAnalyticsStatus((status) => {
    if (status !== 'enabled') return;
    const notReached = new Set(document.querySelectorAll('.section'));
    const recordReached = () => {
      for (const section of notReached) {
        if (!isOnScreen(section)) continue;
        trackAnalyticsEvent('section_reached', section.id);
        notReached.delete(section);
      }
    };

    let timer = window.setTimeout(recordReached, scrollPause);
    window.addEventListener('scroll', () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(recordReached, scrollPause);
    });
  });
}
