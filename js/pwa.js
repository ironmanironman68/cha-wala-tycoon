/* চা-ওয়ালা টাইকুন — PWA: service worker, install prompt, offline indicator */
(function () {
  'use strict';
  var DISMISS_KEY = 'cha-wala-install-dismissed';
  var deferredPrompt = null;

  /* ---------- offline / online indicator ---------- */
  var pill = document.getElementById('offlinePill');
  function syncOnline() {
    if (!pill) return;
    if (navigator.onLine) {
      if (!pill.hidden) {
        pill.textContent = '✅ আবার অনলাইন!';
        setTimeout(function () { pill.hidden = true; }, 2200);
      }
    } else {
      pill.textContent = '📴 অফলাইন — গেম চলবে!';
      pill.hidden = false;
    }
  }
  window.addEventListener('online', syncOnline);
  window.addEventListener('offline', syncOnline);
  if (!navigator.onLine) syncOnline();

  /* ---------- install banner ---------- */
  var banner = document.getElementById('installBanner');
  var installBtn = document.getElementById('installBtn');
  var installClose = document.getElementById('installClose');
  var installText = document.getElementById('installText');
  var standalone = window.matchMedia('(display-mode: standalone)').matches ||
                   window.navigator.standalone === true;

  function dismissedRecently() {
    try {
      var t = +localStorage.getItem(DISMISS_KEY) || 0;
      return Date.now() - t < 7 * 24 * 3600 * 1000;
    } catch (e) { return false; }
  }
  function showBanner() {
    if (!banner || standalone || dismissedRecently()) return;
    banner.hidden = false;
  }
  function hideBanner(remember) {
    if (banner) banner.hidden = true;
    if (remember) {
      try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) {}
    }
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    showBanner();
  });

  if (installBtn) installBtn.addEventListener('click', function () {
    if (!deferredPrompt) { hideBanner(true); return; }
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function (choice) {
      if (choice && choice.outcome === 'accepted') hideBanner(false);
      else hideBanner(true);
      deferredPrompt = null;
    });
  });
  if (installClose) installClose.addEventListener('click', function () { hideBanner(true); });
  window.addEventListener('appinstalled', function () { hideBanner(false); standalone = true; });

  /* iOS Safari has no beforeinstallprompt — show the manual hint instead. */
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (isIOS && !standalone && !dismissedRecently()) {
    setTimeout(function () {
      if (installText) installText.textContent = '📲 অফলাইনে খেলতে: Share → “Add to Home Screen”';
      if (installBtn) installBtn.hidden = true;
      showBanner();
    }, 4000);
  }

  /* ---------- service worker + update flow ---------- */
  if ('serviceWorker' in navigator) {
    var refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        reg.addEventListener('updatefound', function () {
          var worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', function () {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              /* New version ready — activate it; controllerchange reloads. */
              worker.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      }).catch(function () { /* offline play simply unavailable; game still runs */ });
    });
  }
})();
