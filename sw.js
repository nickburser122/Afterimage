const CACHE = 'afterimage-v5';
const ASSETS = [
  'index.html',
  'css/style.css',
  'css/bold.css',
  'css/calm.css',
  'js/main.js',
  'js/core.js',
  'js/device.js',
  'js/store.js',
  'js/noise.js',
  'js/registry.js',
  'js/schedule.js',
  'js/session.js',
  'js/theme.js',
  'js/views/home.js',
  'js/views/test.js',
  'js/views/format.js',
  'js/tests/shared.js',
  'js/tests/speed.js',
  'js/tests/frames.js',
  'js/tests/focus.js',
  'js/tests/numbers.js',
  'js/tests/memory.js',
  'js/tests/puzzle/ladder.js',
  'js/tests/puzzle/tiles.js',
  'js/tests/puzzle/overlay.js',
  'js/tests/puzzle/fold.js',
  'js/tests/puzzle/halves.js',
  'js/tests/long/review.js',
  'js/tests/long/words.js',
  'js/tests/long/recall.js',
  'js/tests/long/crest.js',
  'js/tests/long/places.js',
  'fonts/geist.woff2',
  'fonts/geist-mono.woff2',
  'fonts/unbounded.woff2'
];
const ROOT = new URL('./', location).href;
const INDEX = ROOT + 'index.html';
const SET = new Set(ASSETS.map(u => ROOT + u));

const plain = r => (r.redirected ? new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers }) : r);
const pull = (c, key, url) => fetch(url, { cache: 'no-cache' }).then(r => {
  if (!r.ok) throw new Error(String(r.status));
  const res = plain(r);
  return c.put(key, res.clone()).then(() => res);
});

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(ASSETS.map(u => pull(c, ROOT + u, ROOT + u))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => /^(reaction-time|afterimage)-/.test(k) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = e.request.url.split(/[?#]/)[0];
  const key = url === ROOT ? INDEX : url;
  if (!SET.has(key)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(key);
    const net = pull(c, key, url);
    if (!hit) return net;
    e.waitUntil(net.catch(() => {}));
    return hit;
  }));
});
