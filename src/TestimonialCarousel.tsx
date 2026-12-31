import { useEffect, useId, useRef, useState } from 'react';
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

export function TestimonialCarousel({ roleLabel, testimonials }: Props) {
  const [index, setIndex] = useState(0);
  const headingId = useId();
  const slidesRef = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const count = testimonials.length;
  const active = count ? index % count : 0;
  useEffect(() => {
    const slides = slidesRef.current;
    if (!slides) return;
    const updateHeight = () => {
      const activeSlide = slides.children[active] as HTMLElement | undefined;
      if (activeSlide)
        slides.style.setProperty('--active-slide-height', `${activeSlide.offsetHeight}px`);
      const maxHeight = Math.max(
        ...Array.from(slides.children, (child) => (child as HTMLElement).offsetHeight),
      );
      slides.style.setProperty('--largest-slide-height', `${maxHeight}px`);
    };
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    Array.from(slides.children).forEach((child) => observer.observe(child));
    window.addEventListener('resize', updateHeight);
    document.fonts?.ready.then(updateHeight);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateHeight);
    };
  }, [active, count, testimonials]);

  if (!count) return null;

  const move = (delta: number) => setIndex((current) => (current + delta + count) % count);
  const onTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (!touch.current) return;
    const dx = event.changedTouches[0].clientX - touch.current.x;
    const dy = event.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
  };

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
            ref={
              itemIndex === active
                ? (element) => {
                    if (element && slidesRef.current)
                      slidesRef.current.style.setProperty(
                        '--active-slide-height',
                        `${element.offsetHeight}px`,
                      );
                  }
                : undefined
            }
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
