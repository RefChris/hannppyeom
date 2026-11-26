import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const source = readFileSync(new URL('../dist/sw.js', import.meta.url), 'utf8');
async function scenario({ network = true, cache = true, cacheThrows = false, path = '/', mode = 'navigate' } = {}) {
  let handler, response, intercepted = false;
  const offline = new Response('installed chapter');
  const caches = { open: async () => { if (cacheThrows) throw Error('cache unavailable'); return { match: async () => cache ? offline.clone() : undefined }; }, match: async () => undefined };
  const self = { location: { origin: 'https://example.test' }, addEventListener: (name, listener) => { if (name === 'fetch') handler = listener; } };
  const fetch = async () => { if (!network) throw Error('offline'); return new Response('network chapter'); };
  vm.runInNewContext(source, { self, caches, fetch, URL, Response, AbortController, setTimeout, clearTimeout });
  handler({ request: { url: 'https://example.test' + path, method: 'GET', mode }, respondWith: value => { intercepted = true; response = value; } });
  return { intercepted, response: intercepted ? await response : undefined };
}
assert.equal(await (await scenario({ cacheThrows: true })).response.text(), 'network chapter');
assert.equal(await (await scenario({ network: false })).response.text(), 'installed chapter');
assert.equal((await scenario({ network: false, cacheThrows: true })).response.status, 503);
assert.equal((await scenario({ path: '/.env' })).intercepted, false);
assert.equal((await scenario({ path: '/robots.txt', mode: 'same-origin' })).intercepted, false);
const asset = /"(\/assets\/[^" ]+\.js)"/.exec(source)[1];
assert.equal(await (await scenario({ path: asset, mode: 'same-origin', cacheThrows: true })).response.text(), 'network chapter');
console.log('Passed 6 Service Worker recovery checks.');
