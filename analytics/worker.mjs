const ORIGIN = 'https://kaitlyndiuro.github.io';
export default {
  async fetch(request) {
    const origin = request.headers.get('Origin');
    const headers = {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store, private',
      Vary: 'Origin',
    };
    if (origin !== ORIGIN)
      return new Response(JSON.stringify({ analyticsAllowed: false }), { status: 403, headers });
    headers['Access-Control-Allow-Origin'] = ORIGIN;
    if (request.method !== 'GET')
      return new Response(JSON.stringify({ analyticsAllowed: false }), { status: 405, headers });
    const cf = request.cf;
    const analyticsAllowed = request.headers.get('Sec-GPC') !== '1' && cf?.country === 'US';
    return new Response(JSON.stringify({ analyticsAllowed }), { headers });
  },
};
