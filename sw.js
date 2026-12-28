/* ==========================================================================
   sw.js — 离线缓存
   策略：
     · 导航请求：网络优先，断网回退到缓存的应用外壳
     · 同源静态资源：缓存优先 + 后台更新（stale-while-revalidate）
   改动静态文件后，把 VERSION 加一位即可让所有客户端换新缓存。
   ========================================================================== */
const VERSION = 'llw-v1.2.2';

const PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './assets/css/fonts.css',
  './assets/css/base.css',
  './assets/js/data.js',
  './assets/js/art.js',
  './assets/js/store.js',
  './assets/js/audio.js',
  './assets/js/fx.js',
  './assets/js/engines.js',
  './assets/js/game.js',
  './assets/js/app.js',
  './assets/fonts/Baloo2-600.woff2',
  './assets/fonts/Baloo2-700.woff2',
  './assets/fonts/Baloo2-800.woff2',
  './assets/fonts/Nunito-700.woff2',
  './assets/fonts/Nunito-800.woff2',
  './assets/fonts/Nunito-900.woff2',
  './assets/icons/icon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/img/apple.webp',
  './assets/img/banana.webp',
  './assets/img/orange.webp',
  './assets/img/strawberry.webp',
  './assets/img/grape.webp',
  './assets/img/watermelon.webp',
  './assets/img/pineapple.webp',
  './assets/img/pear.webp',
  './assets/img/lemon.webp',
  './assets/img/cherry.webp',
  './assets/img/car.webp',
  './assets/img/bus.webp',
  './assets/img/truck.webp',
  './assets/img/train.webp',
  './assets/img/airplane.webp',
  './assets/img/boat.webp',
  './assets/img/bicycle.webp',
  './assets/img/helicopter.webp',
  './assets/img/firetruck.webp',
  './assets/img/ambulance.webp',
  './assets/img/cat.webp',
  './assets/img/cow.webp',
  './assets/img/dog.webp',
  './assets/img/duck.webp',
  './assets/img/elephant.webp',
  './assets/img/giraffe.webp',
  './assets/img/lion.webp',
  './assets/img/monkey.webp',
  './assets/img/pig.webp',
  './assets/img/rabbit.webp',
  './assets/img/tiger.webp',
  './assets/img/zebra.webp',
  './assets/img/flower.webp',
  './assets/img/tree.webp',
  './assets/img/leaf.webp',
  './assets/img/seed.webp',
  './assets/img/grass.webp',
  './assets/img/sunflower.webp',
  './assets/img/rose.webp',
  './assets/img/tulip.webp',
  './assets/img/cactus.webp',
  './assets/img/sun.webp'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSION)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  // 页面导航：先联网，失败用缓存
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  // 静态资源：缓存优先，后台更新
  e.respondWith(
    caches.match(req).then((hit) => {
      const fetching = fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => hit);
      return hit || fetching;
    })
  );
});
