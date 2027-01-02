'use strict';

// Multiple GitHub Pages sites can share an origin. Own only this scope's files.
const scope = self.registration.scope;
const prefix = `mahjong-pinoy:${scope}:`;
const cacheName = `${prefix}v4`;
const files = [
  './index.html',
  './manifest.webmanifest',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './tile.png',
  './high-alai.mp3'
].map(file => new URL(file, scope).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(files.map(url => new Request(url, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

// Revalidate on each open, even if only index.html changed. Never replace a
// working offline copy with a failed request or a hosting error page.
async function loadFile(url) {
  let response;
  try {
    response = await fetch(url, {cache: 'no-cache'});
  } catch {
    // Fall through to the last successful response.
  }
  if (response?.ok && !response.redirected) {
    try {
      const cache = await caches.open(cacheName);
      await cache.put(url, response.clone());
    } catch {
      // Lack of storage should not prevent online use.
    }
    return response;
  }
  return await caches.match(url, {cacheName}) || response || Response.error();
}

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  const file = url.href === scope ? files[0] : url.href;
  if (files.includes(file)) event.respondWith(loadFile(file));
});
