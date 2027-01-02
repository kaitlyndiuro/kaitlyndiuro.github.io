import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { TouchEvent } from 'react';
import type { Testimonial } from './testimonials';
import { trackAnalyticsEvent } from './analytics';

type Props = { roleLabel: string; testimonials: Testimonial[] };

function Arrow({ direction }: { direction: 'left' | 'right' | 'external' }) {
  const path =
    direction === 'left'
      ? 'M19 12H5m7-7-7 7 7 7'
      : direction === 'right'
        ? 'M5 12h14m-7-7 7 7-7 7'
        : 'M7 17 17 7M7 7h10v10';
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}

/*
 * Shows one testimonial at a time, with arrow buttons and swiping to move between
 * them. All the slides stay on the page, stacked on top of each other, and only the
 * active one is visible.
 */
export function TestimonialCarousel({ roleLabel, testimonials }: Props) {
  const [index, setIndex] = useState(0);
  const headingId = useId();
  const slidesRef = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const count = testimonials.length;
  // Stays valid even if the list of testimonials gets shorter.
  const active = count ? index % count : 0;
  /*
   * Hidden slides don't affect the container's height, so measure every slide and pass
   * the heights to styles.css. Phones use the active slide's height, so there's no empty
   * space. Wider screens use the tallest one, so the arrows stay in the same place.
   *
   * ResizeObserver runs whenever a slide changes size, such as when the window is
   * resized or the fonts finish loading. useLayoutEffect sets this up before the page
   * is drawn, so the height doesn't visibly jump.
   */
  useLayoutEffect(() => {
    const slides = slidesRef.current;
    if (!slides) return;
    const updateHeight = () => {
      const heights = Array.from(slides.children, (child) => (child as HTMLElement).offsetHeight);
      slides.style.setProperty('--active-slide-height', `${heights[active]}px`);
      slides.style.setProperty('--largest-slide-height', `${Math.max(...heights)}px`);
    };
    const observer = new ResizeObserver(updateHeight);
    Array.from(slides.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [active, count, testimonials]);

  if (!count) return null;

  /*
   * Adding count before taking the remainder lets "previous" on the first
   * testimonial wrap around to the last one.
   */
  const move = (delta: number) => {
    setIndex((current) => (current + delta + count) % count);
    trackAnalyticsEvent('testimonial_browse', roleLabel);
  };
  const onTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (!touch.current) return;
    const dx = event.changedTouches[0].clientX - touch.current.x;
    const dy = event.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    /*
     * Counts as a swipe only if the finger moved more than 55px and mostly sideways.
     * Otherwise the visitor is probably scrolling the page.
     */
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
  };

  /*
   * The controls appear twice because they sit beside the heading on phones and below
   * the quote on wider screens. styles.css shows one set at a time.
   */
  return (
    <section
      className="testimonial-carousel"
      aria-labelledby={headingId}
      aria-roledescription="carousel"
    >
      <div className="testimonial-heading-row">
        <h4 id={headingId} className="testimonial-heading">
          In their words<span className="testimonial-sr-only"> — {roleLabel}</span>
        </h4>
        {count > 1 && (
          <div className="testimonial-heading-controls">
            <span className="testimonial-count mobile-testimonial-count" aria-hidden="true">
              {String(active + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
            </span>
            <div className="testimonial-arrows mobile-testimonial-arrows">
              <button
                type="button"
                aria-label={`Previous testimonial for ${roleLabel}`}
                onClick={() => move(-1)}
              >
                <Arrow direction="left" />
              </button>
              <button
                type="button"
                aria-label={`Next testimonial for ${roleLabel}`}
                onClick={() => move(1)}
              >
                <Arrow direction="right" />
              </button>
            </div>
          </div>
        )}
      </div>
      <div
        ref={slidesRef}
        className="testimonial-slides"
        aria-live="polite"
        aria-atomic="true"
        onTouchStart={(event) => {
          touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
        }}
        onTouchCancel={() => {
          touch.current = null;
        }}
        onTouchEnd={onTouchEnd}
      >
        {testimonials.map((item, itemIndex) => (
          <div
            key={item.id}
            className={`testimonial-slide${itemIndex === active ? ' is-active' : ''}`}
            aria-hidden={itemIndex !== active}
            role="group"
            aria-roledescription="slide"
            aria-label={`${itemIndex + 1} of ${count}`}
          >
            <figure className="testimonial-figure">
              <blockquote>
                <p>“{item.quote}”</p>
              </blockquote>
              <figcaption>
                {item.sourceUrl ? (
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    // Keyboard users should skip links on hidden slides.
                    tabIndex={itemIndex === active ? undefined : -1}
                    onClick={() => trackAnalyticsEvent('testimonial_link_click')}
                  >
                    {item.attribution}
                    <Arrow direction="external" />
                    <span className="testimonial-sr-only">
                      {' '}
                      (view LinkedIn recommendations, opens in a new tab)
                    </span>
                  </a>
                ) : (
                  item.attribution
                )}
              </figcaption>
            </figure>
          </div>
        ))}
      </div>
      {count > 1 && (
        <div className="testimonial-desktop-controls">
          <span className="testimonial-count" aria-hidden="true">
            {String(active + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
          <div className="testimonial-arrows">
            <button
              type="button"
              aria-label={`Previous testimonial for ${roleLabel}`}
              onClick={() => move(-1)}
            >
              <Arrow direction="left" />
            </button>
            <button
              type="button"
              aria-label={`Next testimonial for ${roleLabel}`}
              onClick={() => move(1)}
            >
              <Arrow direction="right" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
