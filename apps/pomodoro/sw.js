// 포모도로 타이머 서비스 워커. 범위는 apps/pomodoro/ 안쪽뿐이다.
// 이름이 pomodoro- 로 시작하는 캐시만 만들고 지운다.

const APP_CACHE = 'pomodoro-app-v2';
const FONT_CACHE = 'pomodoro-font-v1';
const FONT_PREFIX = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/';

const APP_FILES = [
  './',
  'index.html',
  'style.css',
  'manifest.json',
  'preview.svg',
  'apple-touch-icon.png',
  'js/main.js',
  'js/timer.js',
  'js/pip.js',
  'js/sound.js',
  'js/notify.js',
  'js/install.js',
  'js/storage.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP_CACHE)
      .then((cache) => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k.startsWith('pomodoro-') && k !== APP_CACHE && k !== FONT_CACHE)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

async function appResponse(request) {
  const cache = await caches.open(APP_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  try {
    return await fetch(request);
  } catch (err) {
    if (request.mode === 'navigate') {
      const fallback = await cache.match('index.html');
      if (fallback) return fallback;
    }
    throw err;
  }
}

async function fontResponse(request) {
  const cache = await caches.open(FONT_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) {
    cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (!request.url.startsWith(self.registration.scope)) return;
    event.respondWith(appResponse(request));
    return;
  }
  if (request.url.startsWith(FONT_PREFIX)) {
    event.respondWith(fontResponse(request));
  }
  // 그 밖의 요청은 가로채지 않는다
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if (client.url.startsWith(self.registration.scope) && 'focus' in client) {
          return client.focus();
        }
      }
      return self.clients.openWindow('./');
    })
  );
});
