import { afterAll, beforeAll, describe, expect, jest, test } from '@jest/globals';

const ORIGIN = 'https://kaitlyndiuro.github.io';
const WORKER = 'https://portfolio-analytics-geo.kaitlyndiuro.workers.dev';

// Run as the production build; see jest-transform.cjs.
beforeAll(() => {
  globalThis.__TEST_PROD__ = true;
});
afterAll(() => {
  delete globalThis.__TEST_PROD__;
});

async function setup({
  preference = null,
  gpc = false,
  pathname = '/',
  search = '',
  hash = '',
  workerResponse,
  fetchError = false,
  storageFails = false,
} = {}) {
  const values = new Map(preference === null ? [] : [['analytics-preference', preference]]);
  const calls = [];
  const scripts = [];
  let reloads = 0;
  const location = {
    origin: ORIGIN,
    pathname,
    search,
    hash,
    hostname: 'kaitlyndiuro.github.io',
    reload: () => {
      reloads += 1;
    },
  };
  const listeners = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      if (storageFails) throw new Error('storage unavailable');
      values.set(key, value);
    },
  };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { globalPrivacyControl: gpc },
  });
  globalThis.location = location;
  globalThis.document = {
    head: {
      appendChild: (script) => {
        scripts.push(script);
      },
    },
    createElement: () => ({ async: false, src: '', onload: null, onerror: null }),
    cookie: '',
    addEventListener: (type, listener) => listeners.set(type, listener),
  };
  globalThis.window = {
    setTimeout,
    clearTimeout,
    addEventListener: (type, listener) => listeners.set(type, listener),
    location,
    clarity: (...args) => calls.push(args),
  };
  globalThis.fetch = async (url, options) => {
    calls.push(['fetch', url, options]);
    if (fetchError) throw new Error('network failure');
    return workerResponse ?? { ok: true, json: async () => ({ analyticsAllowed: true }) };
  };
  // The analytics module keeps page-level state, so each test loads a fresh copy.
  jest.resetModules();
  const module = await import('./analytics');
  return {
    module,
    calls,
    scripts,
    values,
    location,
    get reloads() {
      return reloads;
    },
    listeners,
  };
}

test('eligible default production visit loads the standard Clarity script after Worker approval', async () => {
  const ctx = await setup();
  await ctx.module.initializeAnalytics();
  expect(ctx.scripts.length).toBe(1);
  expect(ctx.scripts[0].src).toBe('https://www.clarity.ms/tag/znv5t31x2w');
  expect(ctx.scripts[0].async).toBe(true);
  const fetch = ctx.calls.find((call) => call[0] === 'fetch');
  expect(fetch[1]).toBe(WORKER);
  expect(fetch[2].credentials).toBe('omit');
  expect(fetch[2].method).toBe('GET');
  expect(
    ctx.calls.some(
      (call) => call[0] === 'consentv2' || (call[0] === 'consent' && call[1] === true),
    ),
  ).toBe(false);
  ctx.scripts[0].onload();
  ctx.module.trackAnalyticsEvent('linkedin_click');
  expect(globalThis.window.clarity.q.at(-1)).toEqual(['event', 'linkedin_click']);
});

describe('GPC, opt-out, unsafe URL, denial, malformed response, and Worker errors never load Clarity', () => {
  test.each([
    ['GPC', { gpc: true }],
    ['stored opt-out', { preference: 'disabled' }],
    ['query string', { search: '?token=private' }],
    ['fragment', { hash: '#private' }],
    [
      'geo denied',
      { workerResponse: { ok: true, json: async () => ({ analyticsAllowed: false }) } },
    ],
    [
      'invalid boolean',
      { workerResponse: { ok: true, json: async () => ({ analyticsAllowed: 'true' }) } },
    ],
    [
      'HTTP error',
      { workerResponse: { ok: false, json: async () => ({ analyticsAllowed: true }) } },
    ],
    ['network failure', { fetchError: true }],
  ])('%s', async (_name, options) => {
    const ctx = await setup(options);
    await ctx.module.initializeAnalytics();
    expect(ctx.scripts.length).toBe(0);
    ctx.module.trackAnalyticsEvent('linkedin_click');
    expect(ctx.calls.some((call) => call[0] === 'event')).toBe(false);
    if (options.gpc || options.preference || options.search || options.hash) {
      expect(ctx.calls.some((call) => call[0] === 'fetch')).toBe(false);
    }
  });
});

test('opting out after script insertion revokes, clears cookies, persists disabled, and reloads', async () => {
  const ctx = await setup();
  await ctx.module.initializeAnalytics();
  ctx.scripts[0].onload();
  ctx.module.disablePreferenceFromDialog();
  expect(ctx.values.get('analytics-preference')).toBe('disabled');
  expect(ctx.reloads).toBe(1);
  expect(
    globalThis.window.clarity.q.some(
      (call) =>
        call[0] === 'consentv2' &&
        call[1].analytics_Storage === 'DENIED' &&
        call[1].ad_Storage === 'DENIED',
    ),
  ).toBe(true);
  expect(globalThis.window.clarity.q.some((call) => call[0] === 'consent')).toBe(false);
  expect(globalThis.document.cookie).toMatch(/_clsk=.*domain=kaitlyndiuro\.github\.io/);
  ctx.module.trackAnalyticsEvent('linkedin_click');
  expect(ctx.calls.some((call) => call[0] === 'event')).toBe(false);
});

test('opting out before Clarity loads still clears its cookies', async () => {
  const ctx = await setup();
  const initialization = ctx.module.initializeAnalytics();
  ctx.module.disablePreferenceFromDialog();
  await initialization;
  expect(ctx.scripts.length).toBe(0);
  expect(globalThis.document.cookie).toMatch(/_clsk=.*domain=kaitlyndiuro\.github\.io/);
});

test('an opt-out that cannot be saved while Clarity loads stays off without a reload', async () => {
  const ctx = await setup({ storageFails: true });
  await ctx.module.initializeAnalytics();
  ctx.module.disablePreferenceFromDialog();
  ctx.scripts[0].onload();
  expect(ctx.reloads).toBe(0);
  expect(ctx.module.getAnalyticsStatus()).toBe('unavailable');
  expect(globalThis.window.clarity.q.some((call) => call[0] === 'consentv2')).toBe(true);
});

test('duplicate initialization is single-flight and an opt-out cancels a late Worker approval', async () => {
  const ctx = await setup();
  let resolveWorker;
  globalThis.fetch = async (...args) => {
    ctx.calls.push(['fetch', ...args]);
    return new Promise((resolve) => {
      resolveWorker = resolve;
    });
  };
  const first = ctx.module.initializeAnalytics();
  const second = ctx.module.initializeAnalytics();
  expect(first).toBe(second);
  expect(ctx.calls.filter((call) => call[0] === 'fetch').length).toBe(1);
  ctx.module.disablePreferenceFromDialog();
  resolveWorker({ ok: true, json: async () => ({ analyticsAllowed: true }) });
  await first;
  expect(ctx.scripts.length).toBe(0);
  expect(ctx.values.get('analytics-preference')).toBe('disabled');
});

test('storage failure keeps analytics blocked in this page without a reload loop', async () => {
  const ctx = await setup({ storageFails: true });
  await ctx.module.initializeAnalytics();
  ctx.scripts[0].onload();
  ctx.module.disablePreferenceFromDialog();
  expect(ctx.reloads).toBe(0);
  expect(ctx.module.getAnalyticsStatus()).toBe('unavailable');
  expect(
    globalThis.window.clarity.q.some(
      (call) =>
        call[0] === 'consentv2' &&
        call[1].analytics_Storage === 'DENIED' &&
        call[1].ad_Storage === 'DENIED',
    ),
  ).toBe(true);
  ctx.module.trackAnalyticsEvent('linkedin_click');
  expect(globalThis.window.clarity.q.some((call) => call[0] === 'event')).toBe(false);
});

test('opting back in reruns geographic eligibility after a stored opt-out', async () => {
  const ctx = await setup({ preference: 'disabled' });
  await ctx.module.initializeAnalytics();
  expect(ctx.scripts.length).toBe(0);
  ctx.module.enablePreferenceFromDialog();
  await new Promise((resolve) => setImmediate(resolve));
  expect(ctx.values.get('analytics-preference')).toBe('enabled');
  expect(ctx.calls.filter((call) => call[0] === 'fetch').length).toBe(1);
  expect(ctx.scripts.length).toBe(1);
});

test('in-page section navigation keeps analytics active without a reload', async () => {
  for (const hash of ['#top', '#main', '#experience', '#skills', '#education']) {
    const ctx = await setup();
    await ctx.module.initializeAnalytics();
    ctx.scripts[0].onload();
    ctx.location.hash = hash;
    ctx.module.recheckAnalytics();
    expect(ctx.reloads).toBe(0);
    expect(ctx.module.getAnalyticsStatus()).toBe('enabled');
    ctx.module.trackAnalyticsEvent('resume_download');
    expect(globalThis.window.clarity.q.at(-1)).toEqual(['event', 'resume_download']);
  }
});

test('an unrecognized fragment stops analytics on recheck', async () => {
  const ctx = await setup();
  await ctx.module.initializeAnalytics();
  ctx.scripts[0].onload();
  ctx.location.hash = '#private';
  ctx.module.recheckAnalytics();
  expect(ctx.module.getAnalyticsStatus()).toBe('disabled');
  expect(ctx.reloads).toBe(1);
});
