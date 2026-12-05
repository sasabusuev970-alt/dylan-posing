/* Dylan.Posing — service worker (2026 violet gothic version) */
var VERSION = 'dylan-violet-v3';
var SHELL = [
  './',
  './index.html',
  './posing.html',
  './stickers/',
  './stickers/index.html',
  './css/site.css',
  './css/style.css',
  './css/theme.css',
  './stickers/css/stickers.css',
  './js/site.js',
  './js/ticker.js',
  './stickers/js/stickers.js',
  './stickers/picker-data.js',
  './stickers/picker-tags.js',
  './manifest.webmanifest',
  './favicon.ico',
  './favicon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './og-cover.jpg'
];

// Offline page content
var OFFLINE_HTML = `
<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Офлайн — Dylan.Posing</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'Manrope',system-ui,sans-serif;background:#08040f;color:#f0e9fb;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center}
    .container{max-width:400px}
    h1{font-family:'Cormorant Garamond',serif;font-size:clamp(2rem,8vw,3.5rem);margin-bottom:16px;background:linear-gradient(135deg,#b79cff,#d7c7ff);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
    p{color:#a99cc0;line-height:1.7;margin-bottom:24px;font-size:1.1rem}
    .btn{display:inline-flex;align-items:center;gap:8px;padding:14px 28px;border:1px solid rgba(183,156,255,.4);border-radius:999px;background:rgba(183,156,255,.1);color:#b79cff;font-weight:600;cursor:pointer;transition:all .25s}
    .btn:hover{border-color:#b79cff;background:rgba(183,156,255,.2);transform:translateY(-2px)}
    .recent{max-width:320px;margin-top:32px;text-align:left}
    .recent h3{font-size:.8rem;text-transform:uppercase;letter-spacing:.1em;color:#7d7194;margin-bottom:12px}
    .recent-item{display:flex;align-items:center;gap:12px;padding:10px;border-radius:10px;background:rgba(21,11,36,.6);border:1px solid rgba(224,214,255,.08);margin-bottom:8px}
    .recent-item img{width:48px;height:48px;border-radius:8px;object-fit:cover}
    .recent-info{flex:1}
    .recent-name{font-size:.85rem;font-weight:600;color:#f0e9fb}
    .recent-meta{font-size:.7rem;color:#7d7194}
  </style>
</head>
<body>
  <div class="container">
    <h1>Вы офлайн</h1>
    <p>Соединения нет, но вы можете посмотреть недавние стикеры или попробовать снова.</p>
    <button class="btn" onclick="window.location.reload()">🔄 Проверить соединение</button>
    <div class="recent" id="recent-stickers"><h3>Недавние стикеры</h3></div>
  </div>
  <script>
    (function(){
      try{
        var keys = Object.keys(localStorage).filter(function(k){ return k.startsWith('dylanStickerViewed_'); });
        keys.sort(function(a,b){ return (JSON.parse(localStorage.getItem(b)||'{}').ts||0) - (JSON.parse(localStorage.getItem(a)||'{}').ts||0); });
        var container = document.getElementById('recent-stickers');
        keys.slice(0,6).forEach(function(k){
          var data = JSON.parse(localStorage.getItem(k)||'{}');
          if(data.preview){
            var el = document.createElement('div');
            el.className = 'recent-item';
            el.innerHTML = '<img src="'+data.preview+'" alt="'+(data.name||'Стикер')+'"><div class="recent-info"><div class="recent-name">'+(data.name||'Стикер')+'</div><div class="recent-meta">Просмотрен: '+new Date(data.ts).toLocaleTimeString('ru-RU')+'</div></div>';
            container.appendChild(el);
          }
        });
        if(!keys.length){ container.innerHTML = '<h3>Недавние стикеры</h3><p style="color:#7d7194;font-size:.9rem">Пока ничего не просматривали</p>'; }
      }catch(e){}
    })();
  <\/script>
</body>
</html>
`;

// Cache names
var CACHE_SHELL = VERSION + '-shell';
var CACHE_IMAGES = VERSION + '-images';
var CACHE_ANIMATIONS = VERSION + '-animations';
var CACHE_OFFLINE = VERSION + '-offline';

self.addEventListener('install', function (event) {
  event.waitUntil(
    Promise.all([
      caches.open(CACHE_SHELL).then(function (cache) {
        return cache.addAll(SHELL.map(function (url) {
          return new Request(url, { cache: 'reload' });
        })).catch(function () {});
      }),
      caches.open(CACHE_OFFLINE).then(function (cache) {
        return cache.put('./offline.html', new Response(OFFLINE_HTML, {
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        }));
      })
    ]).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key.indexOf(VERSION) !== 0;
      }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

// Background sync for offline orders
self.addEventListener('sync', function (event) {
  if (event.tag === 'sync-orders') {
    event.waitUntil(syncOrders());
  }
});

async function syncOrders() {
  try {
    var cache = await caches.open(CACHE_SHELL);
    var requests = await cache.keys();
    var orderRequests = requests.filter(function (req) {
      return req.url.indexOf('/api/order') !== -1 || req.url.indexOf('order=1') !== -1;
    });
    
    for (var req of orderRequests) {
      try {
        var response = await fetch(req);
        if (response.ok) {
          await cache.delete(req);
          // Notify client
          var clients = await self.clients.matchAll();
          clients.forEach(function (client) {
            client.postMessage({ type: 'order-synced', url: req.url });
          });
        }
      } catch (e) {
        // Will retry on next sync
      }
    }
  } catch (e) {
    console.log('Sync failed:', e);
  }
}

// Push notifications
self.addEventListener('push', function (event) {
  if (!event.data) return;
  
  var data = {};
  try { data = event.data.json(); } catch (e) { data = { title: 'Dylan.Posing', body: event.data.text() }; }
  
  var title = data.title || 'Dylan.Posing';
  var options = {
    body: data.body || 'Ваш заказ готов!',
    icon: './icon-192.png',
    badge: './icon-72.png',
    image: data.image,
    vibrate: [100, 50, 100],
    data: data.data || {},
    actions: [
      { action: 'open', title: 'Открыть' },
      { action: 'dismiss', title: 'Закрыть' }
    ],
    tag: data.tag || 'order-ready',
    renotify: true,
    requireInteraction: true
  };
  
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  
  if (event.action === 'dismiss') return;
  
  var url = event.notification.data?.url || './';
  
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clients) {
      for (var i = 0; i < clients.length; i++) {
        var client = clients[i];
        if (client.url === url && 'focus' in client) {
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;
  
  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  
  // Navigation requests - serve offline page if failed
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(function (response) {
        var copy = response.clone();
        caches.open(CACHE_SHELL).then(function (cache) { cache.put(request, copy); });
        return response;
      }).catch(function () {
        return caches.match(request).then(function (hit) {
          return hit || caches.match('./offline.html');
        });
      })
    );
    return;
  }
  
  // Sticker animations - cache first, then network
  var isAnimation = url.pathname.indexOf('/media/picker/') !== -1 && 
                    url.pathname.indexOf('/preview/') === -1;
  var isPreview = url.pathname.indexOf('/media/picker/preview/') !== -1;
  
  if (isAnimation) {
    event.respondWith(handleAnimationRequest(request));
    return;
  }
  
  if (isPreview) {
    event.respondWith(handlePreviewRequest(request));
    return;
  }
  
  // Default: stale-while-revalidate
  event.respondWith(
    caches.match(request).then(function (hit) {
      if (hit) {
        // Update in background
        fetch(request).then(function (response) {
          if (response && response.ok) {
            var cacheName = isAnimation ? CACHE_ANIMATIONS : CACHE_IMAGES;
            caches.open(cacheName).then(function (cache) { cache.put(request, response); });
          }
        }).catch(function () {});
        return hit;
      }
      return fetch(request).then(function (response) {
        if (response && response.ok) {
          var cacheName = isAnimation ? CACHE_ANIMATIONS : CACHE_IMAGES;
          var copy = response.clone();
          caches.open(cacheName).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      });
    })
  );
});

async function handleAnimationRequest(request) {
  var cache = await caches.open(CACHE_ANIMATIONS);
  var cached = await cache.match(request);
  
  if (cached) {
    // Serve cached, update in background
    fetch(request).then(function (response) {
      if (response && response.ok) {
        cache.put(request, response);
        // Notify clients about update
        var clients = await self.clients.matchAll();
        clients.forEach(function (client) {
          client.postMessage({ type: 'animation-updated', url: request.url });
        });
      }
    }).catch(function () {});
    return cached;
  }
  
  // Not cached - fetch and cache
  try {
    var response = await fetch(request);
    if (response && response.ok) {
      var copy = response.clone();
      await cache.put(request, copy);
    }
    return response;
  } catch (e) {
    return new Response('', { status: 503, statusText: 'Offline' });
  }
}

async function handlePreviewRequest(request) {
  var cache = await caches.open(CACHE_IMAGES);
  var cached = await cache.match(request);
  
  if (cached) return cached;
  
  try {
    var response = await fetch(request);
    if (response && response.ok) {
      var copy = response.clone();
      await cache.put(request, copy);
    }
    return response;
  } catch (e) {
    // Return placeholder SVG
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192"><rect fill="#150b24" width="192" height="192"/><text x="96" y="96" text-anchor="middle" dominant-baseline="middle" fill="#7d7194" font-family="system-ui" font-size="14">Офлайн</text></svg>';
    return new Response(svg, {
      headers: { 'Content-Type': 'image/svg+xml' }
    });
  }
}

// Periodic cache cleanup (keep last 200 animations)
self.addEventListener('message', function (event) {
  if (event.data === 'cleanup-caches') {
    event.waitUntil(cleanupCaches());
  }
});

async function cleanupCaches() {
  var animCache = await caches.open(CACHE_ANIMATIONS);
  var keys = await animCache.keys();
  if (keys.length > 200) {
    var toDelete = keys.slice(0, keys.length - 200);
    await Promise.all(toDelete.map(function (req) { return animCache.delete(req); }));
  }
}