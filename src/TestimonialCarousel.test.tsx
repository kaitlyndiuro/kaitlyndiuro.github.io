import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react';
import * as analytics from './analytics';
import { TestimonialCarousel } from './TestimonialCarousel';
import type { Testimonial } from './testimonials';

const testimonials: Testimonial[] = [
  { id: 'a', quote: 'First quote', attribution: 'Ada', sourceUrl: 'https://example.com/ada' },
  { id: 'b', quote: 'Second quote', attribution: 'Grace' },
  { id: 'c', quote: 'Third quote', attribution: 'Katherine' },
];

function renderCarousel(items = testimonials) {
  return render(<TestimonialCarousel roleLabel="Consumer Banking" testimonials={items} />);
}

// Inactive slides are aria-hidden, so a role query only finds the visible one.
const activeSlide = () => screen.getByRole('group');
const next = () =>
  fireEvent.click(
    screen.getAllByRole('button', { name: 'Next testimonial for Consumer Banking' })[0],
  );
const previous = () =>
  fireEvent.click(
    screen.getAllByRole('button', { name: 'Previous testimonial for Consumer Banking' })[0],
  );

function swipe(from: { x: number; y: number }, to: { x: number; y: number }) {
  const quote = screen.getByText(/First quote/);
  fireEvent.touchStart(quote, { touches: [{ clientX: from.x, clientY: from.y }] });
  fireEvent.touchEnd(quote, { changedTouches: [{ clientX: to.x, clientY: to.y }] });
}

describe('TestimonialCarousel', () => {
  test('exposes only the first testimonial initially', () => {
    renderCarousel();
    expect(activeSlide().getAttribute('aria-label')).toBe('1 of 3');
    expect(activeSlide().textContent).toContain('First quote');
  });

  test('moves forward and back, wrapping at both ends', () => {
    renderCarousel();
    next();
    expect(activeSlide().textContent).toContain('Second quote');
    previous();
    previous();
    expect(activeSlide().textContent).toContain('Third quote');
    next();
    expect(activeSlide().textContent).toContain('First quote');
  });

  test('a horizontal swipe changes the testimonial', () => {
    renderCarousel();
    swipe({ x: 200, y: 100 }, { x: 100, y: 110 });
    expect(activeSlide().textContent).toContain('Second quote');
  });

  test('a swipe to the right goes back', () => {
    renderCarousel();
    swipe({ x: 100, y: 100 }, { x: 200, y: 110 });
    expect(activeSlide().textContent).toContain('Third quote');
  });

  test('a swipe the browser cancels does not change the testimonial', () => {
    renderCarousel();
    const quote = screen.getByText(/First quote/);
    fireEvent.touchStart(quote, { touches: [{ clientX: 200, clientY: 100 }] });
    fireEvent.touchCancel(quote);
    fireEvent.touchEnd(quote, { changedTouches: [{ clientX: 100, clientY: 100 }] });
    expect(activeSlide().textContent).toContain('First quote');
  });

  test('a vertical scroll does not change the testimonial', () => {
    renderCarousel();
    swipe({ x: 200, y: 300 }, { x: 130, y: 100 });
    expect(activeSlide().textContent).toContain('First quote');
  });

  // The page has two sets of arrows, and next() and previous() above use the first.
  test('the second set of arrows works too', () => {
    renderCarousel();
    fireEvent.click(screen.getAllByRole('button', { name: /^Next/ })[1]);
    expect(activeSlide().textContent).toContain('Second quote');
    fireEvent.click(screen.getAllByRole('button', { name: /^Previous/ })[1]);
    expect(activeSlide().textContent).toContain('First quote');
  });

  test('a click on a testimonial link is counted', () => {
    const trackEvent = jest.spyOn(analytics, 'trackAnalyticsEvent').mockImplementation(() => {});
    try {
      renderCarousel();
      fireEvent.click(screen.getByRole('link', { name: /Ada/ }));
      expect(trackEvent.mock.calls).toEqual([['testimonial_link_click']]);
    } finally {
      trackEvent.mockRestore();
    }
  });

  test('passes the active and tallest slide heights to the styles', () => {
    /*
     * jsdom has no layout, so this stand-in remembers the function the carousel wants
     * called when a slide changes size. The test sets the sizes and calls it.
     */
    const OriginalResizeObserver = globalThis.ResizeObserver;
    let slidesChangedSize = () => {};
    globalThis.ResizeObserver = class extends OriginalResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        super(callback);
        slidesChangedSize = () => callback([], this);
      }
    };
    try {
      const { container } = renderCarousel();
      const slides = container.querySelector<HTMLElement>('.testimonial-slides')!;
      [100, 300, 200].forEach((height, index) =>
        Object.defineProperty(slides.children[index], 'offsetHeight', { value: height }),
      );
      slidesChangedSize();
      expect(slides.style.getPropertyValue('--active-slide-height')).toBe('100px');
      expect(slides.style.getPropertyValue('--largest-slide-height')).toBe('300px');
    } finally {
      globalThis.ResizeObserver = OriginalResizeObserver;
    }
  });

  test('takes links on hidden slides out of the tab order', () => {
    renderCarousel();
    const link = screen.getByRole('link', { name: /Ada/ });
    expect(link.hasAttribute('tabindex')).toBe(false);
    next();
    expect(link.getAttribute('tabindex')).toBe('-1');
  });

  test('omits the controls for a single testimonial', () => {
    renderCarousel(testimonials.slice(0, 1));
    expect(activeSlide().textContent).toContain('First quote');
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  test('renders nothing when empty, and recovers when testimonials arrive', () => {
    const { container, rerender } = renderCarousel([]);
    expect(container.childElementCount).toBe(0);
    rerender(<TestimonialCarousel roleLabel="Consumer Banking" testimonials={testimonials} />);
    expect(activeSlide().textContent).toContain('First quote');
  });
});
