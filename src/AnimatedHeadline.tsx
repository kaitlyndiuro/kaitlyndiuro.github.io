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

export function AnimatedHeadline() {
  const [playfulPhrase] = useState(
    () => PLAYFUL_PHRASES[Math.floor(Math.random() * PLAYFUL_PHRASES.length)],
  );
  const sequence = [...OPENING_PHRASES, playfulPhrase, ...CLOSING_PHRASES];
  const [phraseIndex, setPhraseIndex] = useState(() =>
    prefersReducedMotion() ? sequence.length - 1 : 0,
  );
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => {
      setReducedMotion(media.matches);
      if (media.matches) setPhraseIndex(sequence.length - 1);
    };
    media.addEventListener('change', updatePreference);
    return () => media.removeEventListener('change', updatePreference);
  }, [sequence.length]);

  useEffect(() => {
    if (reducedMotion || phraseIndex >= sequence.length - 1) return;
    const delay = phraseIndex === 0 ? INITIAL_PHRASE_INTERVAL_MS : SUBSEQUENT_PHRASE_INTERVAL_MS;
    const timer = window.setTimeout(() => setPhraseIndex((current) => current + 1), delay);
    return () => window.clearTimeout(timer);
  }, [phraseIndex, reducedMotion, sequence.length]);

  return (
    <>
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
