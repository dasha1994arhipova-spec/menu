'use strict';

// Увеличивайте версию при каждой публикации с изменёнными файлами приложения.
const VERSION = 'v1';
const scope = new URL(self.registration.scope);
const cachePrefix = 'menu-na-nedelyu:' + scope.href + ':';
const cacheName = cachePrefix + VERSION;
const startPage = new URL('./index.html', scope);

const appFiles = [
  './index.html',
  './styles.css',
  './app.js',
  './catalog-core.js',
  './catalog-world.js',
  './catalog-planning.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

const appURLs = new Map(appFiles.map(path => {
  const url = new URL(path, scope);
  return [url.pathname, url.href];
}));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    // Не активируем сборку, если хотя бы один обязательный файл не загрузился.
    await cache.addAll([...appURLs.values()].map(url => new Request(url, { cache: 'reload' })));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const oldVersions = keys.filter(key => key.startsWith(cachePrefix) && key !== cacheName);
    await Promise.all(oldVersions.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== scope.origin) return;

  const isStart = url.pathname === scope.pathname || url.pathname === startPage.pathname;
  const cachedURL = event.request.mode === 'navigate' && isStart
    ? startPage.href
    : appURLs.get(url.pathname);
  if (!cachedURL) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(cachedURL)) ?? fetch(event.request);
  })());
});
