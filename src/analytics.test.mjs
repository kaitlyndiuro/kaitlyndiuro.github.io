import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const ORIGIN = 'https://kaitlyndiuro.github.io';
const WORKER = 'https://portfolio-analytics-geo.kaitlyndiuro.workers.dev';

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
  const source = await readFile(new URL('./analytics.ts', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  });
  const code = outputText.replace('import.meta.env?.PROD', 'true');
  const module = await import(
    `data:text/javascript;base64,${Buffer.from(code).toString('base64')}#${Math.random()}`
  );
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
  assert.equal(ctx.scripts.length, 1);
  assert.equal(ctx.scripts[0].src, 'https://www.clarity.ms/tag/znv5t31x2w');
  assert.equal(ctx.scripts[0].async, true);
  const fetch = ctx.calls.find((call) => call[0] === 'fetch');
  assert.equal(fetch[1], WORKER);
  assert.equal(fetch[2].credentials, 'omit');
  assert.equal(fetch[2].method, 'GET');
  assert.equal(
    ctx.calls.some(
      (call) => call[0] === 'consentv2' || (call[0] === 'consent' && call[1] === true),
    ),
    false,
  );
  ctx.scripts[0].onload();
  ctx.module.trackAnalyticsEvent('linkedin_click');
  assert.deepEqual(globalThis.window.clarity.q.at(-1), ['event', 'linkedin_click']);
});

test('GPC, opt-out, unsafe URL, denial, malformed response, and Worker errors never load Clarity', async (t) => {
  for (const [name, options] of [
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
  ]) {
    await t.test(name, async () => {
      const ctx = await setup(options);
      await ctx.module.initializeAnalytics();
      assert.equal(ctx.scripts.length, 0);
      ctx.module.trackAnalyticsEvent('linkedin_click');
      assert.equal(
        ctx.calls.some((call) => call[0] === 'event'),
        false,
      );
      if (options.gpc || options.preference || options.search || options.hash) {
        assert.equal(
          ctx.calls.some((call) => call[0] === 'fetch'),
          false,
        );
      }
    });
  }
});

test('opting out after script insertion revokes, clears cookies, persists disabled, and reloads', async () => {
  const ctx = await setup();
  await ctx.module.initializeAnalytics();
  ctx.scripts[0].onload();
  ctx.module.updateAnalyticsPreference(false);
  assert.equal(ctx.values.get('analytics-preference'), 'disabled');
  assert.equal(ctx.reloads, 1);
  assert.ok(
    globalThis.window.clarity.q.some(
      (call) =>
        call[0] === 'consentv2' &&
        call[1].analytics_Storage === 'DENIED' &&
        call[1].ad_Storage === 'DENIED',
    ),
  );
  assert.equal(
    globalThis.window.clarity.q.some((call) => call[0] === 'consent'),
    false,
  );
  assert.match(globalThis.document.cookie, /_clsk=.*domain=kaitlyndiuro\.github\.io/);
  ctx.module.trackAnalyticsEvent('linkedin_click');
  assert.equal(
    ctx.calls.some((call) => call[0] === 'event'),
    false,
  );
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
  assert.equal(first, second);
  assert.equal(ctx.calls.filter((call) => call[0] === 'fetch').length, 1);
  ctx.module.updateAnalyticsPreference(false);
  resolveWorker({ ok: true, json: async () => ({ analyticsAllowed: true }) });
  await first;
  assert.equal(ctx.scripts.length, 0);
  assert.equal(ctx.values.get('analytics-preference'), 'disabled');
});

test('storage failure keeps analytics blocked in this page without a reload loop', async () => {
  const ctx = await setup({ storageFails: true });
  await ctx.module.initializeAnalytics();
  ctx.scripts[0].onload();
  ctx.module.updateAnalyticsPreference(false);
  assert.equal(ctx.reloads, 0);
  assert.equal(ctx.module.getAnalyticsStatus(), 'unavailable');
  assert.ok(
    globalThis.window.clarity.q.some(
      (call) =>
        call[0] === 'consentv2' &&
        call[1].analytics_Storage === 'DENIED' &&
        call[1].ad_Storage === 'DENIED',
    ),
  );
  ctx.module.trackAnalyticsEvent('linkedin_click');
  assert.equal(
    globalThis.window.clarity.q.some((call) => call[0] === 'event'),
    false,
  );
});

test('opting back in reruns geographic eligibility after a stored opt-out', async () => {
  const ctx = await setup({ preference: 'disabled' });
  await ctx.module.initializeAnalytics();
  assert.equal(ctx.scripts.length, 0);
  ctx.module.enablePreferenceFromDialog();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(ctx.values.get('analytics-preference'), 'enabled');
  assert.equal(ctx.calls.filter((call) => call[0] === 'fetch').length, 1);
  assert.equal(ctx.scripts.length, 1);
});

test('in-page section navigation keeps analytics active without a reload', async () => {
  for (const hash of ['#top', '#main', '#experience', '#skills', '#education']) {
    const ctx = await setup();
    await ctx.module.initializeAnalytics();
    ctx.scripts[0].onload();
    ctx.location.hash = hash;
    ctx.module.recheckAnalytics();
    assert.equal(ctx.reloads, 0);
    assert.equal(ctx.module.getAnalyticsStatus(), 'enabled');
    ctx.module.trackAnalyticsEvent('resume_download');
    assert.deepEqual(globalThis.window.clarity.q.at(-1), ['event', 'resume_download']);
  }
});

test('an unrecognized fragment stops analytics on recheck', async () => {
  const ctx = await setup();
  await ctx.module.initializeAnalytics();
  ctx.scripts[0].onload();
  ctx.location.hash = '#private';
  ctx.module.recheckAnalytics();
  assert.equal(ctx.module.getAnalyticsStatus(), 'disabled');
  assert.equal(ctx.reloads, 1);
});
