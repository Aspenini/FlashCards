/// <reference lib="webworker" />
import { build, files, prerendered, version } from '$service-worker';

const worker = self as unknown as ServiceWorkerGlobalScope;
const cacheName = 'flashcards-' + version;
const assets = new Set([...build, ...files.filter((path) => path !== '/CNAME' && !path.startsWith('/.')), ...prerendered, '/']);

worker.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...assets].map((path) => new Request(path, { cache: 'reload' })));
    await worker.skipWaiting();
  })());
});

worker.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('flashcards-') && k !== cacheName)
      .map((k) => caches.delete(k)));
    await worker.clients.claim();
  })());
});

worker.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== worker.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) return response;
      } catch { /* Serve the app shell for deep links and offline visits. */ }
      const cache = await caches.open(cacheName);
      return await cache.match(url.pathname) ?? await cache.match('/') ??
        new Response('FlashCards is offline. Reconnect and reload.', { status: 503 });
    })());
  } else if (assets.has(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return await cache.match(url.pathname) ?? fetch(request);
    })());
  }
});
