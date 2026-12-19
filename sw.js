/* Eight cubes without a connection, and always whole. This browser keeps one version of the page at a
   time: every file of the table, each checked against its digest before the version is used, so that
   nobody gets half of an old version and half of a new one. If a file is late or wrong, the version
   in use stays, and the new one is asked for again later. A new version replaces the old one by
   itself (install.js says when the page shows it).
   Other sites share this address (github.io): only this folder is answered for, and only the
   copies named eight-cubes- are ever deleted. */

/* Written when the page is published; empty in the source, and then nothing is kept. */
const VERSION = '609aec689c90', FILES = {
  'app.css': '24c838a1b5374383',
  'app.js': '7c3a4392c692b8ff',
  'boot.js': 'ecc464fa9c1fed3d',
  'build.js': 'e8701ea593bb11ae',
  'census.js': '74479d9d9139fe66',
  'corners.js': '9bb43c57b33af0d3',
  'count.js': '92b8a5302ecaf875',
  'cubes.js': '10a9046cbf81653b',
  'die.js': 'fd3565055314a2ae',
  'edges.js': 'e30d428362f6a7af',
  'favicon.svg': '97593aa61c757681',
  'graph.js': '5958bdddab437f36',
  'graphview.js': '2d37bb30f5959072',
  'icons/apple-touch-icon.png': 'fde9c23e98bcce33',
  'icons/icon-192.png': '39aa565e25ec58e5',
  'icons/icon-512.png': 'cff7f31da6cce6b0',
  'icons/icon-maskable-512.png': 'a74a724fa3223562',
  'index.html': 'e1aa7a7d0fbfe909',
  'install.js': 'c9229cad660cb742',
  'manifest.json': '02a31df76423d879',
  'strings.js': '65665a25da654f92',
  'tableau.js': '638fb4bf563fe9b5',
  'thirty.js': '880b570cb23b869f',
};

const PREFIX = 'eight-cubes-', CACHE = PREFIX + VERSION;
const ROOT = new URL('./', self.location).pathname;
/* The page is asked for and kept under the address people open, not as index.html: Safari can reopen
   that address from its own cache for ten minutes, which would still hold the version before. */
const at = name => ROOT + (name === 'index.html' ? '' : name);

const digest = async body => [...new Uint8Array(await crypto.subtle.digest('SHA-256', body))]
  .slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');

async function keepWhole() {
  const cache = await caches.open(CACHE);
  try {
    await Promise.all(Object.entries(FILES).map(async ([name, wanted]) => {
      const res = await fetch(new Request(at(name), { cache: 'reload' }));
      if (!res.ok || await digest(await res.clone().arrayBuffer()) !== wanted) throw new Error(name);
      await cache.put(at(name), res);
    }));
  } catch (e) {
    await caches.delete(CACHE);
    throw e;
  }
}

self.addEventListener('install', ev => ev.waitUntil((VERSION ? keepWhole() : Promise.resolve()).then(() => self.skipWaiting())));

self.addEventListener('activate', ev => ev.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', ev => {
  const url = new URL(ev.request.url);
  if (ev.request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(ROOT)) return;
  const name = url.pathname.slice(ROOT.length) || 'index.html';
  if (!Object.hasOwn(FILES, name)) return;
  ev.respondWith(caches.open(CACHE).then(c => c.match(at(name))).then(r => r || fetch(ev.request)));
});
