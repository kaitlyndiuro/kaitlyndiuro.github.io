import { describe, expect, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react';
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

  test('a vertical scroll does not change the testimonial', () => {
    renderCarousel();
    swipe({ x: 200, y: 300 }, { x: 130, y: 100 });
    expect(activeSlide().textContent).toContain('First quote');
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
