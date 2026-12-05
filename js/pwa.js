/* =========================================================
   Dylan.Posing — PWA client: push, background sync, install prompt
   ========================================================= */
(function () {
  'use strict';

  var isPushSupported = 'PushManager' in window;
  var isSyncSupported = 'serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype;
  var swRegistration = null;
  var pushSubscription = null;
  var vapidPublicKey = 'YOUR_VAPID_PUBLIC_KEY_HERE'; // Замените на реальный ключ

  // VAPID key will be set via meta tag or config
  function getVapidKey() {
    var meta = document.querySelector('meta[name="vapid-public-key"]');
    return meta ? meta.content : vapidPublicKey;
  }

  async function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    try {
      swRegistration = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      console.log('[PWA] SW registered:', swRegistration.scope);

      // Listen for SW messages
      navigator.serviceWorker.addEventListener('message', handleSWMessage);

      // Check for existing push subscription
      pushSubscription = await swRegistration.pushManager.getSubscription();
      if (pushSubscription) {
        console.log('[PWA] Existing push subscription found');
        updatePushButtonState(true);
      }

      // Periodic cache cleanup
      setInterval(function () {
        if (swRegistration && swRegistration.active) {
          swRegistration.active.postMessage('cleanup-caches');
        }
      }, 1000 * 60 * 60); // Every hour

    } catch (e) {
      console.error('[PWA] SW registration failed:', e);
    }
  }

  function handleSWMessage(event) {
    var data = event.data;
    if (!data || !data.type) return;

    switch (data.type) {
      case 'animation-updated':
        // Could trigger re-render of specific sticker
        console.log('[PWA] Animation updated:', data.url);
        break;
      case 'order-synced':
        if (window.showToast) {
          window.showToast('📤 Заказ синхронизирован с сервером', 'success');
        }
        break;
    }
  }

  // ============ PUSH NOTIFICATIONS ============
  async function subscribePush() {
    if (!isPushSupported || !swRegistration) return;

    try {
      var key = getVapidKey();
      if (!key || key === 'YOUR_VAPID_PUBLIC_KEY_HERE') {
        if (window.showToast) window.showToast('⚠ Push не настроен: нет VAPID ключа', 'warning');
        return;
      }

      var applicationServerKey = urlBase64ToUint8Array(key);
      pushSubscription = await swRegistration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey
      });

      // Send subscription to server
      await fetch('./api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pushSubscription.toJSON())
      }).catch(function () { /* Server may not exist yet */ });

      updatePushButtonState(true);
      if (window.showToast) window.showToast('🔔 Уведомления включены', 'success');

      // Track analytics
      if (window.ym) ym(114217298, 'reachGoal', 'push_subscribed');

    } catch (e) {
      console.error('[PWA] Push subscribe failed:', e);
      if (window.showToast) window.showToast('⚠ Не удалось включить уведомления: ' + e.message, 'error');
    }
  }

  async function unsubscribePush() {
    if (!pushSubscription) return;
    try {
      await pushSubscription.unsubscribe();
      pushSubscription = null;

      // Notify server
      await fetch('./api/push/unsubscribe', { method: 'POST' }).catch(function () {});

      updatePushButtonState(false);
      if (window.showToast) window.showToast('🔕 Уведомления отключены', 'info');
    } catch (e) {
      console.error('[PWA] Push unsubscribe failed:', e);
    }
  }

  function updatePushButtonState(subscribed) {
    var btn = document.getElementById('push-toggle');
    if (!btn) return;
    btn.setAttribute('aria-pressed', subscribed);
    btn.innerHTML = subscribed
      ? '<svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-2 1H8v-1c0-2.48 1.51-4.5 3.5-4.5s3.5 2.02 3.5 4.5v1z"/></svg> Уведомления: ВКЛ'
      : '<svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M12 2c1.1 0 2 .9 2 2v10c0 1.1-.9 2-2 2s-2-.9-2-2V4c0-1.1.9-2 2-2zm0 2c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1s1-.45 1-1V4c0-.55-.45-1-1-1zm6 12v-2c0-1.11-.9-2-2-2s-2 .9-2 2v2H6v-2c0-2.48 1.51-4.5 3.5-4.5s3.5 2.02 3.5 4.5v2h2z"/></svg> Уведомления: ВЫКЛ';
  }

  function urlBase64ToUint8Array(base64String) {
    var padding = '='.repeat((4 - base64String.length % 4) % 4);
    var base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    var rawData = window.atob(base64);
    var outputArray = new Uint8Array(rawData.length);
    for (var i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  // ============ BACKGROUND SYNC ============
  function scheduleOrderSync(orderData) {
    if (!isSyncSupported || !swRegistration) {
      // Fallback: store in localStorage, retry on next visit
      var queue = JSON.parse(localStorage.getItem('dylanSyncQueue') || '[]');
      queue.push({ data: orderData, ts: Date.now() });
      localStorage.setItem('dylanSyncQueue', JSON.stringify(queue));
      return;
    }

    // Store order data for sync
    var queue = JSON.parse(localStorage.getItem('dylanSyncQueue') || '[]');
    queue.push({ data: orderData, ts: Date.now() });
    localStorage.setItem('dylanSyncQueue', JSON.stringify(queue));

    // Register sync
    swRegistration.sync.register('sync-orders').catch(function (e) {
      console.log('[PWA] Sync registration failed:', e);
    });
  }

  // Process queue on online
  window.addEventListener('online', function () {
    if (swRegistration && isSyncSupported) {
      swRegistration.sync.register('sync-orders').catch(function () {});
    }
  });

  // ============ INSTALL PROMPT ============
  var deferredPrompt = null;
  var installBtn = null;

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    showInstallButton();
  });

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    hideInstallButton();
    if (window.showToast) window.showToast('✅ Приложение установлено!', 'success');
    if (window.ym) ym(114217298, 'reachGoal', 'pwa_installed');
  });

  function showInstallButton() {
    if (installBtn) return;
    installBtn = document.createElement('button');
    installBtn.id = 'pwa-install-btn';
    installBtn.className = 'btn btn--sm btn--primary pwa-install-btn';
    installBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M19 1H5c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V3c0-1.1-.9-2-2-2zm-1 19H6V4h12v16zm-4-7h-3v3h-2v-3H9V9h3V6h2v3h3v2z"/></svg> Установить приложение';
    installBtn.addEventListener('click', installPWA);
    document.body.appendChild(installBtn);

    // Position fixed bottom-left
    var style = document.createElement('style');
    style.textContent = '.pwa-install-btn{position:fixed;bottom:90px;left:24px;z-index:1000;box-shadow:var(--shadow);border-radius:999px;padding:10px 16px;font-size:.8rem}@media(max-width:480px){.pwa-install-btn{left:16px;right:16px;bottom:80px;justify-content:center}}';
    document.head.appendChild(style);
  }

  function hideInstallButton() {
    if (installBtn) {
      installBtn.remove();
      installBtn = null;
    }
  }

  async function installPWA() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    var choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      console.log('[PWA] Install accepted');
    }
    deferredPrompt = null;
    hideInstallButton();
  }

  // ============ OFFLINE QUEUE PROCESSING ============
  function processOfflineQueue() {
    var queue = JSON.parse(localStorage.getItem('dylanSyncQueue') || '[]');
    if (!queue.length) return;

    var remaining = [];
    queue.forEach(function (item) {
      // Try to send via fetch
      fetch('./api/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item.data)
      }).then(function (r) {
        if (!r.ok) remaining.push(item);
      }).catch(function () {
        remaining.push(item);
      });
    });

    localStorage.setItem('dylanSyncQueue', JSON.stringify(remaining));
  }

  // ============ INIT ============
  function init() {
    registerSW();

    // Push toggle button (if exists in DOM)
    var pushBtn = document.getElementById('push-toggle');
    if (pushBtn) {
      pushBtn.addEventListener('click', function () {
        if (pushSubscription) unsubscribePush();
        else subscribePush();
      });
    }

    // Process queue on load
    if (navigator.onLine) processOfflineQueue();

    // Track sticker views for offline page
    trackStickerViews();
  }

  function trackStickerViews() {
    // Intercept sticker preview loads
    document.addEventListener('click', function (e) {
      var pick = e.target.closest('.pick');
      if (pick && pick.dataset.key) {
        var key = pick.dataset.key;
        var name = pick.dataset.name;
        var img = pick.querySelector('img');
        var preview = img ? img.src : null;
        if (preview) {
          localStorage.setItem('dylanStickerViewed_' + key, JSON.stringify({
            name: name,
            preview: preview,
            ts: Date.now()
          }));
        }
      }
    }, true);
  }

  // Export API
  window.DylanPWA = {
    subscribePush: subscribePush,
    unsubscribePush: unsubscribePush,
    scheduleOrderSync: scheduleOrderSync,
    isPushSupported: isPushSupported,
    isSyncSupported: isSyncSupported,
    getSubscription: function () { return pushSubscription; }
  };

  // Auto-init
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();