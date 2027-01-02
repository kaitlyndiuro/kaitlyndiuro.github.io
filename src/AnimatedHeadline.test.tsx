import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { act, render } from '@testing-library/react';
import {
  AnimatedHeadline,
  INITIAL_PHRASE_INTERVAL_MS,
  PLAYFUL_PHRASES,
  SUBSEQUENT_PHRASE_INTERVAL_MS,
} from './AnimatedHeadline';

/*
 * jsdom has no matchMedia, which reports the visitor's reduced motion setting. This
 * stand-in lets a test choose the setting and change it while the page is open.
 */
let changeReducedMotion: (reduced: boolean) => void;
function setUpReducedMotion(reduced: boolean) {
  const media = Object.assign(new EventTarget(), { matches: reduced });
  window.matchMedia = () => media as unknown as MediaQueryList;
  changeReducedMotion = (next) => {
    media.matches = next;
    act(() => {
      media.dispatchEvent(new Event('change'));
    });
  };
}

const visiblePhrase = () => document.querySelector('[data-active="true"]')?.textContent;
const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));

describe('AnimatedHeadline', () => {
  // A pretend clock, so the tests don't wait for the real pauses.
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  test('shows each phrase in turn and stops on the last one', () => {
    setUpReducedMotion(false);
    render(<AnimatedHeadline />);
    expect(visiblePhrase()).toBe('AI-powered innovator.');

    // The first phrase stays longer than the others.
    wait(INITIAL_PHRASE_INTERVAL_MS - 1);
    expect(visiblePhrase()).toBe('AI-powered innovator.');
    wait(1);
    expect(visiblePhrase()).toBe('excellence champion.');
    wait(SUBSEQUENT_PHRASE_INTERVAL_MS);
    expect(PLAYFUL_PHRASES).toContain(visiblePhrase());
    wait(SUBSEQUENT_PHRASE_INTERVAL_MS);
    expect(visiblePhrase()).toBe('status quo challenger.');
    wait(SUBSEQUENT_PHRASE_INTERVAL_MS);
    expect(visiblePhrase()).toBe('favorite hire.');

    wait(60_000);
    expect(visiblePhrase()).toBe('favorite hire.');
  });

  test('goes straight to the last phrase for visitors who prefer reduced motion', () => {
    setUpReducedMotion(true);
    render(<AnimatedHeadline />);
    expect(visiblePhrase()).toBe('favorite hire.');
  });

  test('follows the reduced motion setting if it changes while the page is open', () => {
    setUpReducedMotion(false);
    render(<AnimatedHeadline />);
    changeReducedMotion(true);
    expect(visiblePhrase()).toBe('favorite hire.');

    // Allowing motion again doesn't restart the animation.
    changeReducedMotion(false);
    wait(60_000);
    expect(visiblePhrase()).toBe('favorite hire.');
  });
});
