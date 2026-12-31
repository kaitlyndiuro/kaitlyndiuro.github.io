/*
 * A small Cloudflare Worker that answers one question for the resume site:
 * may analytics load for this visitor? The answer is yes only for visitors in
 * the United States whose browsers haven't sent a privacy opt-out signal.
 *
 * It runs separately from the site because GitHub Pages only serves static
 * files and can't see where a request comes from. The visitor's location is
 * never returned or stored by this code. The page receives only true or false.
 */

// The only site this Worker answers yes to.
const ORIGIN = 'https://kaitlyndiuro.github.io';

// Every response has the same shape: { "analyticsAllowed": true or false }.
function respond(analyticsAllowed, status, headers) {
  return new Response(JSON.stringify({ analyticsAllowed }), { status, headers });
}

export default {
  // Cloudflare calls fetch() once for each incoming request.
  async fetch(request) {
    const headers = {
      'Content-Type': 'application/json',
      // The answer depends on the visitor, so it must never be cached or reused.
      'Cache-Control': 'no-store, private',
      // Tells caches that the response differs depending on the calling site.
      Vary: 'Origin',
    };

    // Turn away requests that don't come from the resume site.
    if (request.headers.get('Origin') !== ORIGIN) return respond(false, 403, headers);

    /*
     * Browsers block a page from reading another domain's response unless that
     * domain allows it. This header gives the resume site permission.
     */
    headers['Access-Control-Allow-Origin'] = ORIGIN;

    // The site only ever reads from this Worker, so only GET is accepted.
    if (request.method !== 'GET') return respond(false, 405, headers);

    // Browsers with Global Privacy Control turned on send "Sec-GPC: 1".
    const optedOut = request.headers.get('Sec-GPC') === '1';

    /*
     * Cloudflare works out the country from the visitor's IP address and adds it
     * as request.cf. If the country is missing, the answer is no.
     */
    const analyticsAllowed = !optedOut && request.cf?.country === 'US';
    return respond(analyticsAllowed, 200, headers);
  },
};
