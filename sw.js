/**
 * 身体轻语 - Service Worker
 * 提供离线支持和资源缓存
 */

const CACHE_NAME = 'bodywhisper-v3';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/main.css',
  './js/app.js',
  './assets/icons/icon-192.svg'
];

// 安装事件 - 缓存静态资源
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('缓存静态资源');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => self.skipWaiting())
  );
});

// 激活事件 - 清理旧缓存
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        return Promise.all(
          cacheNames
            .filter(name => name.startsWith('bodywhisper-') && name !== CACHE_NAME)
            .map(name => caches.delete(name))
        );
      })
      .then(() => self.clients.claim())
  );
});

// 请求拦截 - 缓存优先策略
self.addEventListener('fetch', (event) => {
  // Keep media range requests and the standalone player out of the home page cache.
  if (event.request.method !== 'GET' || event.request.headers.has('range')) return;
  if (event.request.url.startsWith(new URL('unwind/', self.registration.scope).href)) return;
  if (event.request.url.startsWith(self.location.origin)) {
    event.respondWith(
      caches.match(event.request)
        .then(cached => {
          // 静态资源优先使用缓存
          if (cached) {
            return cached;
          }

          // 动态资源从网络获取
          return fetch(event.request)
            .then(response => {
              // 成功响应则缓存
              if (response.status === 200) {
                const responseClone = response.clone();
                caches.open(CACHE_NAME)
                  .then(cache => cache.put(event.request, responseClone));
              }
              return response;
            })
            .catch(() => {
              // 网络失败，返回首页（离线回退）
              if (event.request.mode === 'navigate') {
                return caches.match('./index.html');
              }
              return new Response('离线状态', { status: 503 });
            });
        })
    );
  }
});