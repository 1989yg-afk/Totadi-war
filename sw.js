/* 토타디 대전쟁 — 오프라인 캐시 Service Worker
   전략: 네트워크 우선(network-first) → 실패 시 캐시 반환.
   성공한 응답은 매번 캐시에 덮어써서 온라인일 때는 항상 최신 버전이 반영된다. */
const CACHE_VERSION = 'totadi-war-v1';

const PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './sprites/alliance_cam.png',
  './sprites/alliance_laser_cam.png',
  './sprites/alliance_spk.png',
  './sprites/alliance_titan_spk.png',
  './sprites/alliance_tv.png',
  './sprites/alliance_upg_titan_cam.png',
  './sprites/titan_core.png',
  './sprites/toilet_basic.png',
  './sprites/toilet_bucket.png',
  './sprites/toilet_fast.png',
  './sprites/toilet_glasses.png',
  './sprites/toilet_gman.png',
  './sprites/toilet_gman3.png',
  './sprites/toilet_gman4.png',
  './sprites/toilet_mutant.png'
];

const INDEX_URL = new URL('./index.html', self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(
        PRECACHE.map((u) => new Request(new URL(u, self.registration.scope).href, { cache: 'reload' }))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => {
        return caches.match(req, { ignoreSearch: true }).then((hit) => {
          if (hit) return hit;
          if (req.mode === 'navigate') {
            return caches.match(INDEX_URL).then((fallback) => fallback || Response.error());
          }
          return Response.error();
        });
      })
  );
});
