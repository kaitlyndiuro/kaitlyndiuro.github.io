/*
 * Sends the Worker pretend requests and checks its answer. Only visitors in the
 * United States without a privacy signal should be allowed analytics.
 */

import { describe, expect, test } from '@jest/globals';
import worker from './worker.mjs';

const SITE = 'https://kaitlyndiuro.github.io';

/*
 * Sends one request. With no options, it's a US visitor on the resume site.
 * Cloudflare adds the visitor's location to each request as "cf".
 */
async function askWorker({
  cf = { country: 'US' },
  method = 'GET',
  site = SITE,
  privacySignal,
} = {}) {
  const headers = {};
  if (site) headers.Origin = site;
  if (privacySignal) headers['Sec-GPC'] = '1';
  const request = new Request('https://example.workers.dev', { method, headers });
  Object.defineProperty(request, 'cf', { value: cf });

  const response = await worker.fetch(request);
  // The answer depends on the visitor, so no response may ever be cached.
  expect(response.headers.get('Cache-Control')).toMatch(/no-store/);
  return {
    status: response.status,
    answer: await response.json(),
    allowedSite: response.headers.get('Access-Control-Allow-Origin'),
  };
}

const ALLOWED = { analyticsAllowed: true };
const BLOCKED = { analyticsAllowed: false };

describe('the Worker allows analytics', () => {
  test.each(['AL', 'NY', 'DC', 'PR', 'GU', 'VI', 'AS', 'MP', 'XX', undefined])(
    'for a US visitor in region %s',
    async (regionCode) => {
      const { status, answer } = await askWorker({ cf: { country: 'US', regionCode } });
      expect(status).toBe(200);
      expect(answer).toEqual(ALLOWED);
    },
  );
});

describe('the Worker blocks analytics', () => {
  test.each(['GB', 'DE', 'CA', 'XX', undefined])('for a visitor in country %s', async (country) => {
    const { status, answer } = await askWorker({ cf: { country, regionCode: 'NY' } });
    expect(status).toBe(200);
    expect(answer).toEqual(BLOCKED);
  });

  test('when the location is missing', async () => {
    const { status, answer } = await askWorker({ cf: null });
    expect(status).toBe(200);
    expect(answer).toEqual(BLOCKED);
  });

  test('when the browser sends a privacy signal', async () => {
    const { status, answer } = await askWorker({ privacySignal: true });
    expect(status).toBe(200);
    expect(answer).toEqual(BLOCKED);
  });

  test.each([
    ['another site', 'https://wrong.example'],
    ['an unknown site', null],
  ])('for a request from %s', async (_name, site) => {
    const { status, answer, allowedSite } = await askWorker({ site });
    expect(status).toBe(403);
    expect(answer).toEqual(BLOCKED);
    expect(allowedSite).toBeNull();
  });

  test('for anything other than a GET request', async () => {
    const { status, answer } = await askWorker({ method: 'POST' });
    expect(status).toBe(405);
    expect(answer).toEqual(BLOCKED);
  });
});

test.each(['US', 'GB'])('lets the resume site read the answer for %s', async (country) => {
  const { allowedSite } = await askWorker({ cf: { country } });
  expect(allowedSite).toBe(SITE);
});
