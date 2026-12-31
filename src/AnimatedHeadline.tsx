import { useEffect, useState } from 'react';

export const INITIAL_PHRASE_INTERVAL_MS = 2000;
export const SUBSEQUENT_PHRASE_INTERVAL_MS = 1000;
export const TRANSITION_DURATION_MS = 250;

export const PLAYFUL_PHRASES = [
  'prompt whisperer.',
  'agent wrangler.',
  'game changer.',
  'workflow wizard.',
  'edge case detective.',
  'front-end superstar.',
  'secret weapon.',
] as const;

const OPENING_PHRASES = ['AI-powered innovator.', 'excellence champion.'] as const;
const CLOSING_PHRASES = ['status quo challenger.', 'favorite hire.'] as const;

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/*
 * Finishes the sentence "Your next..." with a series of phrases, then stops on
 * "favorite hire." One phrase in the middle is picked at random on each visit.
 */
export function AnimatedHeadline() {
  const [playfulPhrase] = useState(
    () => PLAYFUL_PHRASES[Math.floor(Math.random() * PLAYFUL_PHRASES.length)],
  );
  const sequence = [...OPENING_PHRASES, playfulPhrase, ...CLOSING_PHRASES];
  // Visitors who prefer reduced motion go straight to the last phrase.
  const [phraseIndex, setPhraseIndex] = useState(() =>
    prefersReducedMotion() ? sequence.length - 1 : 0,
  );
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion);

  // Follow the reduced motion setting if it changes while the page is open.
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => {
      setReducedMotion(media.matches);
      if (media.matches) setPhraseIndex(sequence.length - 1);
    };
    media.addEventListener('change', updatePreference);
    return () => media.removeEventListener('change', updatePreference);
  }, [sequence.length]);

  // Show the next phrase after a pause, until the last one. The first stays longest.
  useEffect(() => {
    if (reducedMotion || phraseIndex >= sequence.length - 1) return;
    const delay = phraseIndex === 0 ? INITIAL_PHRASE_INTERVAL_MS : SUBSEQUENT_PHRASE_INTERVAL_MS;
    const timer = window.setTimeout(() => setPhraseIndex((current) => current + 1), delay);
    return () => window.clearTimeout(timer);
  }, [phraseIndex, reducedMotion, sequence.length]);

  return (
    <>
      {/*
       * Hidden from screen readers, which get the full sentence below instead of
       * phrases that keep changing.
       */}
      <p className="animated-headline" aria-hidden="true">
        <span className="animated-headline-prefix">Your next</span>{' '}
        <span
          className="animated-headline-window"
          style={
            { '--headline-transition-ms': `${TRANSITION_DURATION_MS}ms` } as React.CSSProperties
          }
        >
          <span
            className="animated-headline-track"
            /*
             * The phrases are stacked in a column, and only one shows at a time. Each is
             * 1.35em tall, so moving the column up by that much reveals the next one.
             */
            style={{ transform: `translateY(-${phraseIndex * 1.35}em)` }}
          >
            {sequence.map((phrase, index) => (
              <span
                className="animated-headline-phrase"
                key={`${index}-${phrase}`}
                data-active={index === phraseIndex}
              >
                {phrase}
              </span>
            ))}
          </span>
        </span>
      </p>
      <span className="testimonial-sr-only">
        Your next AI-powered innovator, excellence champion, status quo challenger, and favorite
        hire.
      </span>
    </>
  );
}
