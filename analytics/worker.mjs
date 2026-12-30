const ORIGIN = 'https://kaitlyndiuro.github.io';

function respond(analyticsAllowed, status, headers) {
  return new Response(JSON.stringify({ analyticsAllowed }), { status, headers });
}

export default {
  async fetch(request) {
    const headers = {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store, private',
      Vary: 'Origin',
    };

    if (request.headers.get('Origin') !== ORIGIN) return respond(false, 403, headers);
    headers['Access-Control-Allow-Origin'] = ORIGIN;
    if (request.method !== 'GET') return respond(false, 405, headers);

    const optedOut = request.headers.get('Sec-GPC') === '1';
    const analyticsAllowed = !optedOut && request.cf?.country === 'US';
    return respond(analyticsAllowed, 200, headers);
  },
};
