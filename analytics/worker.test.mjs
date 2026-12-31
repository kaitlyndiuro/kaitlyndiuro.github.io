import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';

const origin = 'https://kaitlyndiuro.github.io';

async function check(
  cf,
  { method = 'GET', site = origin, gpc, status = 200, allowed = false } = {},
) {
  const headers = {};
  if (site !== null) headers.Origin = site;
  if (gpc) headers['Sec-GPC'] = gpc;
  const request = new Request('https://example.workers.dev', { method, headers });
  if (cf !== undefined) Object.defineProperty(request, 'cf', { value: cf });

  const response = await worker.fetch(request);
  assert.equal(response.status, status);
  assert.deepEqual(await response.json(), { analyticsAllowed: allowed });
  assert.match(response.headers.get('Cache-Control'), /no-store/);
  assert.equal(
    response.headers.get('Access-Control-Allow-Origin'),
    site === origin ? origin : null,
  );
}

for (const regionCode of ['AL', 'NY', 'DC', 'PR', 'GU', 'VI', 'AS', 'MP', 'XX', undefined]) {
  test(`US region ${regionCode}`, () => check({ country: 'US', regionCode }, { allowed: true }));
}
for (const country of ['GB', 'DE', 'CA', 'XX', undefined]) {
  test(`country ${country}`, () => check({ country, regionCode: 'NY' }));
}
test('missing geo', () => check(undefined));
test('GPC', () => check({ country: 'US', regionCode: 'NY' }, { gpc: '1' }));
test('wrong origin', () =>
  check({ country: 'US', regionCode: 'NY' }, { site: 'https://wrong.example', status: 403 }));
test('no origin', () => check({ country: 'US', regionCode: 'NY' }, { site: null, status: 403 }));
test('non-GET', () => check({ country: 'US', regionCode: 'NY' }, { method: 'POST', status: 405 }));
