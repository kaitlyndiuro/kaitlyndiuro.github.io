/*
 * Checks when Microsoft Clarity may load and what happens when a visitor opts
 * out. Nothing real is contacted, because openSite() below makes a fake site.
 */

import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from '@jest/globals';

const SITE = 'https://kaitlyndiuro.github.io';
const WORKER = 'https://portfolio-analytics-geo.kaitlyndiuro.workers.dev';

// What the location check can answer.
const YES = { ok: true, json: async () => ({ analyticsAllowed: true }) };
const NO = { ok: true, json: async () => ({ analyticsAllowed: false }) };

// Run as the production build; see jest-transform.cjs.
beforeAll(() => {
  globalThis.__TEST_PROD__ = true;
});
afterAll(() => {
  delete globalThis.__TEST_PROD__;
});

/*
 * Makes a fake site for one test. Jest runs these tests in Node.js, which has no
 * web page, so this replaces the browser features analytics.ts uses with simple
 * stand-ins:
 * - localStorage, sessionStorage, navigator and location hold whatever the test
 *   asks for.
 * - document and window record the scripts and Clarity calls instead of running
 *   them.
 * - fetch returns a made-up answer instead of contacting the Worker.
 *
 * It then loads the real analytics.ts, which can't tell the difference. With no
 * options, the visitor passes every check.
 */
async function openSite({
  savedChoice = null,
  privacySignal = false,
  search = '',
  hash = '',
  checkLocation = async () => YES,
  storageFails = false,
} = {}) {
  const saved = new Map(savedChoice === null ? [] : [['analytics-preference', savedChoice]]);
  const scripts = [];
  const locationChecks = [];
  const callsBeforeLoading = [];
  let reloads = 0;

  globalThis.localStorage = {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => {
      if (storageFails) throw new Error('storage unavailable');
      saved.set(key, value);
    },
  };
  const savedForTab = new Map();
  globalThis.sessionStorage = {
    getItem: (key) => savedForTab.get(key) ?? null,
    setItem: (key, value) => savedForTab.set(key, value),
    removeItem: (key) => savedForTab.delete(key),
  };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { globalPrivacyControl: privacySignal },
  });
  globalThis.location = {
    origin: SITE,
    hostname: 'kaitlyndiuro.github.io',
    search,
    hash,
    reload: () => {
      reloads += 1;
    },
  };
  globalThis.document = {
    head: { appendChild: (script) => scripts.push(script) },
    createElement: () => ({}),
    cookie: '',
  };
  globalThis.window = {
    setTimeout,
    clearTimeout,
    clarity: (...args) => callsBeforeLoading.push(args),
  };
  globalThis.fetch = (url, options) => {
    locationChecks.push({ url, options });
    return checkLocation(options);
  };

  // The analytics code remembers things between calls, so load a fresh copy.
  jest.resetModules();
  const analytics = await import('./analytics');

  return {
    analytics,
    scripts,
    locationChecks,
    reloadCount: () => reloads,
    savedChoice: () => saved.get('analytics-preference'),
    clarityFinishesLoading: () => scripts[0].onload(),
    // Everything sent to Clarity with this name, such as 'event'.
    sentToClarity: (name) =>
      [...callsBeforeLoading, ...(globalThis.window.clarity.q ?? [])].filter(
        (call) => call[0] === name,
      ),
  };
}

// A visit where every check passed and Clarity is running.
async function openSiteWithClarity(options) {
  const site = await openSite(options);
  await site.analytics.initializeAnalytics();
  site.clarityFinishesLoading();
  return site;
}

const consentDenied = ['consentv2', { analytics_Storage: 'DENIED', ad_Storage: 'DENIED' }];
const clearedCookie = /_clsk=; Max-Age=0.*domain=kaitlyndiuro\.github\.io/;

describe('loading Clarity', () => {
  test('loads and records events when every check passes', async () => {
    const site = await openSiteWithClarity();

    expect(site.scripts).toHaveLength(1);
    expect(site.scripts[0].src).toBe('https://www.clarity.ms/tag/znv5t31x2w');
    expect(site.scripts[0].async).toBe(true);
    expect(site.sentToClarity('consent')).toEqual([]);
    expect(site.sentToClarity('consentv2')).toEqual([]);

    site.analytics.trackAnalyticsEvent('linkedin_click');
    expect(site.sentToClarity('event')).toEqual([['event', 'linkedin_click']]);
  });

  test('saves the detail as a tag, so visits can be filtered by it', async () => {
    const site = await openSiteWithClarity();

    site.analytics.trackAnalyticsEvent('linkedin_click', 'footer');
    expect(site.sentToClarity('event')).toEqual([['event', 'linkedin_click']]);
    expect(site.sentToClarity('set')).toEqual([['set', 'linkedin_click', 'footer']]);
  });

  test('asks the Worker for the location without sending cookies', async () => {
    const site = await openSite();
    await site.analytics.initializeAnalytics();

    expect(site.locationChecks[0].url).toBe(WORKER);
    expect(site.locationChecks[0].options).toMatchObject({ method: 'GET', credentials: 'omit' });
  });

  test('checks the location only once if started twice', async () => {
    const site = await openSite();
    await Promise.all([site.analytics.initializeAnalytics(), site.analytics.initializeAnalytics()]);

    expect(site.locationChecks).toHaveLength(1);
    expect(site.scripts).toHaveLength(1);
  });

  test.each([
    ['the browser sends a privacy signal', { privacySignal: true }],
    ['the visitor opted out before', { savedChoice: 'disabled' }],
    ['the saved choice is not one the site uses', { savedChoice: 'maybe' }],
    ['the URL has a query string', { search: '?token=private' }],
    ['the URL has an unknown fragment', { hash: '#private' }],
  ])('stays off without checking the location when %s', async (_reason, options) => {
    const site = await openSite(options);
    await site.analytics.initializeAnalytics();
    site.analytics.trackAnalyticsEvent('linkedin_click');

    expect(site.locationChecks).toEqual([]);
    expect(site.scripts).toEqual([]);
    expect(site.sentToClarity('event')).toEqual([]);
  });

  test.each([
    ['says no', async () => NO],
    [
      'gives an unexpected answer',
      async () => ({ ok: true, json: async () => ({ analyticsAllowed: 'true' }) }),
    ],
    ['returns an error', async () => ({ ...YES, ok: false })],
    ["can't be reached", () => Promise.reject(new Error('network failure'))],
  ])('stays off when the location check %s', async (_reason, checkLocation) => {
    const site = await openSite({ checkLocation });
    await site.analytics.initializeAnalytics();
    site.analytics.trackAnalyticsEvent('linkedin_click');

    expect(site.scripts).toEqual([]);
    expect(site.sentToClarity('event')).toEqual([]);
  });
});

test('stays off when the browser blocks reading the saved choice', async () => {
  const site = await openSite();
  globalThis.localStorage.getItem = () => {
    throw new Error('storage unavailable');
  };
  await site.analytics.initializeAnalytics();

  expect(site.analytics.getAnalyticsStatus()).toBe('unavailable');
  expect(site.locationChecks).toEqual([]);
});

test('gives up if the location check takes more than three seconds', async () => {
  // A pretend clock, so the test doesn't really wait.
  jest.useFakeTimers();
  try {
    const site = await openSite({
      // Never answers, and fails only when analytics.ts cancels it.
      checkLocation: ({ signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(new Error('cancelled')));
        }),
    });
    const starting = site.analytics.initializeAnalytics();
    jest.advanceTimersByTime(2999);
    expect(site.locationChecks[0].options.signal.aborted).toBe(false);
    jest.advanceTimersByTime(1);
    await starting;

    expect(site.analytics.getAnalyticsStatus()).toBe('error');
    expect(site.scripts).toEqual([]);
  } finally {
    jest.useRealTimers();
  }
});

test("reports an error when Clarity's script can't load", async () => {
  const site = await openSite();
  await site.analytics.initializeAnalytics();
  site.scripts[0].onerror();

  expect(site.analytics.getAnalyticsStatus()).toBe('error');
});

test("adds Clarity's script only once, even if analytics are turned on again", async () => {
  const site = await openSiteWithClarity();
  site.analytics.enablePreferenceFromDialog();
  await site.analytics.initializeAnalytics();

  expect(site.locationChecks).toHaveLength(2);
  expect(site.scripts).toHaveLength(1);
});

test('recording an event does nothing if Clarity has gone missing', async () => {
  const site = await openSiteWithClarity();
  delete globalThis.window.clarity;

  expect(() => site.analytics.trackAnalyticsEvent('linkedin_click')).not.toThrow();
});

describe('opting out', () => {
  test('saves the choice, clears cookies and reloads when Clarity is running', async () => {
    const site = await openSiteWithClarity();
    site.analytics.disablePreferenceFromDialog();

    expect(site.savedChoice()).toBe('disabled');
    expect(site.sentToClarity('consentv2')).toEqual([consentDenied]);
    expect(globalThis.document.cookie).toMatch(clearedCookie);
    expect(site.reloadCount()).toBe(1);

    site.analytics.trackAnalyticsEvent('linkedin_click');
    expect(site.sentToClarity('event')).toEqual([]);
  });

  test('asks the reloaded page to reopen the dialog once', async () => {
    const site = await openSiteWithClarity();
    site.analytics.disablePreferenceFromDialog();

    expect(site.analytics.takeDialogReopenRequest()).toBe(true);
    expect(site.analytics.takeDialogReopenRequest()).toBe(false);
  });

  test('in another tab reloads this one without opening the dialog', async () => {
    const site = await openSiteWithClarity();
    globalThis.localStorage.setItem('analytics-preference', 'disabled');
    site.analytics.handleAnalyticsStorage({ key: 'analytics-preference', newValue: 'disabled' });

    expect(site.reloadCount()).toBe(1);
    expect(site.analytics.takeDialogReopenRequest()).toBe(false);
  });

  test('during the location check clears cookies and ignores a late yes', async () => {
    let answer;
    const site = await openSite({
      checkLocation: () => new Promise((resolve) => (answer = resolve)),
    });
    const starting = site.analytics.initializeAnalytics();
    site.analytics.disablePreferenceFromDialog();
    answer(YES);
    await starting;

    expect(site.savedChoice()).toBe('disabled');
    expect(globalThis.document.cookie).toMatch(clearedCookie);
    expect(site.scripts).toEqual([]);
  });

  test('while the answer is being read ignores a yes', async () => {
    let finishReading;
    let startedReading;
    const reading = new Promise((resolve) => (startedReading = resolve));
    const site = await openSite({
      checkLocation: async () => ({
        ok: true,
        json: () => {
          startedReading();
          return new Promise((resolve) => (finishReading = resolve));
        },
      }),
    });
    const starting = site.analytics.initializeAnalytics();
    await reading;
    site.analytics.disablePreferenceFromDialog();
    finishReading({ analyticsAllowed: true });
    await starting;

    expect(site.analytics.getAnalyticsStatus()).toBe('disabled');
    expect(site.scripts).toEqual([]);
  });

  test('cancels the location check without showing an error', async () => {
    const site = await openSite({
      checkLocation: ({ signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(new Error('cancelled')));
        }),
    });
    const starting = site.analytics.initializeAnalytics();
    site.analytics.disablePreferenceFromDialog();
    await starting;

    expect(site.analytics.getAnalyticsStatus()).toBe('disabled');
  });

  test('ignores changes to other saved values in another tab', async () => {
    const site = await openSiteWithClarity();
    site.analytics.handleAnalyticsStorage({ key: 'something-else', newValue: 'disabled' });

    expect(site.analytics.getAnalyticsStatus()).toBe('enabled');
    expect(site.reloadCount()).toBe(0);
  });

  test('keeps the dialog closed if the browser blocks the reopen note', async () => {
    const site = await openSite();
    globalThis.sessionStorage.getItem = () => {
      throw new Error('storage unavailable');
    };

    expect(site.analytics.takeDialogReopenRequest()).toBe(false);
  });

  test('and back in during the location check ignores the first answer', async () => {
    const answers = [];
    const site = await openSite({
      checkLocation: () => new Promise((resolve) => answers.push(resolve)),
    });
    const firstCheck = site.analytics.initializeAnalytics();
    site.analytics.disablePreferenceFromDialog();
    site.analytics.enablePreferenceFromDialog();
    const secondCheck = site.analytics.initializeAnalytics();

    answers[0](YES);
    await firstCheck;
    expect(site.scripts).toEqual([]);

    answers[1](YES);
    await secondCheck;
    expect(site.scripts).toHaveLength(1);
  });

  // Reloading would forget a choice that couldn't be saved.
  test.each([
    ['while Clarity is running', ['clarityFinishesLoading', 'optOut']],
    ['while Clarity is still loading', ['optOut', 'clarityFinishesLoading']],
  ])("stays off without reloading if the choice can't be saved %s", async (_when, steps) => {
    const site = await openSite({ storageFails: true });
    await site.analytics.initializeAnalytics();
    const actions = {
      clarityFinishesLoading: site.clarityFinishesLoading,
      optOut: site.analytics.disablePreferenceFromDialog,
    };
    steps.forEach((step) => actions[step]());

    expect(site.reloadCount()).toBe(0);
    expect(site.analytics.getAnalyticsStatus()).toBe('unavailable');
    expect(site.sentToClarity('consentv2')).toEqual([consentDenied]);

    site.analytics.trackAnalyticsEvent('linkedin_click');
    expect(site.sentToClarity('event')).toEqual([]);
  });
});

test('opting back in checks the location again before loading Clarity', async () => {
  const site = await openSite({ savedChoice: 'disabled' });
  await site.analytics.initializeAnalytics();
  expect(site.scripts).toEqual([]);

  site.analytics.enablePreferenceFromDialog();
  expect(site.savedChoice()).toBe('enabled');
  expect(site.locationChecks).toHaveLength(1);

  // Returns the check that's already running, so the test can wait for it.
  await site.analytics.initializeAnalytics();
  expect(site.scripts).toHaveLength(1);
});

test("opting back in stays off if the choice can't be saved", async () => {
  const site = await openSite({ savedChoice: 'disabled', storageFails: true });
  await site.analytics.initializeAnalytics();
  site.analytics.enablePreferenceFromDialog();

  expect(site.analytics.getAnalyticsStatus()).toBe('unavailable');
  expect(site.analytics.hasPreferencePersistenceFailed()).toBe(true);
  expect(site.locationChecks).toEqual([]);
});

describe('coming back to the page', () => {
  test.each(['#top', '#main', '#experience', '#skills', '#education'])(
    'keeps analytics on when the URL ends in %s',
    async (hash) => {
      const site = await openSiteWithClarity();
      globalThis.location.hash = hash;
      site.analytics.recheckAnalytics();

      expect(site.reloadCount()).toBe(0);
      expect(site.analytics.getAnalyticsStatus()).toBe('enabled');
      site.analytics.trackAnalyticsEvent('resume_download');
      expect(site.sentToClarity('event')).toEqual([['event', 'resume_download']]);
    },
  );

  test('turns analytics off when the browser now sends a privacy signal', async () => {
    const site = await openSiteWithClarity();
    globalThis.navigator.globalPrivacyControl = true;
    site.analytics.recheckAnalytics();

    expect(site.analytics.getAnalyticsStatus()).toBe('gpc');
    expect(site.reloadCount()).toBe(1);
  });

  test('turns analytics off when the visitor opted out elsewhere', async () => {
    const site = await openSiteWithClarity();
    globalThis.localStorage.setItem('analytics-preference', 'disabled');
    site.analytics.recheckAnalytics();

    expect(site.analytics.getAnalyticsStatus()).toBe('disabled');
    expect(site.reloadCount()).toBe(1);
  });

  test('turns analytics off when the URL has an unknown fragment', async () => {
    const site = await openSiteWithClarity();
    globalThis.location.hash = '#private';
    site.analytics.recheckAnalytics();

    expect(site.analytics.getAnalyticsStatus()).toBe('disabled');
    expect(site.reloadCount()).toBe(1);
  });
});

describe('recording the sections a visitor reaches', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  /*
   * Adds two sections, each as tall as the screen, to the fake site. scrollTo() moves
   * to a distance from the top, and pause() waits long enough for a section to count.
   */
  async function openSiteWithSections(options) {
    const site = await openSite(options);
    const screenHeight = 800;
    let scrolled = 0;
    let onScroll;
    const section = (id, position) => ({
      id,
      getBoundingClientRect: () => ({
        top: position - scrolled,
        bottom: position - scrolled + screenHeight,
      }),
    });
    globalThis.window.innerHeight = screenHeight;
    globalThis.window.addEventListener = (name, listener) => {
      onScroll = listener;
    };
    globalThis.document.querySelectorAll = () => [
      section('experience', 1000),
      section('skills', 1800),
    ];

    const { trackSections } = await import('./sectionTracking');
    trackSections();
    await site.analytics.initializeAnalytics();
    return {
      ...site,
      scrollTo: (distance) => {
        scrolled = distance;
        onScroll();
      },
      pause: () => jest.advanceTimersByTime(200),
      isWatching: () => onScroll !== undefined,
      reached: () => site.sentToClarity('set').map(([, , section]) => section),
    };
  }

  test('records each section once, when scrolling pauses there', async () => {
    const site = await openSiteWithSections();
    site.clarityFinishesLoading();
    site.pause();
    expect(site.reached()).toEqual([]);

    site.scrollTo(1000);
    site.pause();
    site.scrollTo(1010);
    site.pause();
    expect(site.reached()).toEqual(['experience']);
  });

  test('skips sections that a menu link scrolls past', async () => {
    const site = await openSiteWithSections();
    site.clarityFinishesLoading();

    site.scrollTo(1000);
    jest.advanceTimersByTime(100);
    site.scrollTo(1800);
    site.pause();
    expect(site.reached()).toEqual(['skills']);
  });

  test('watches nothing while analytics are off', async () => {
    const site = await openSiteWithSections({ savedChoice: 'disabled' });
    expect(site.isWatching()).toBe(false);
  });
});
