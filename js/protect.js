/* protect.js — защита материалов от копирования и скриншотов */
(function () {
  'use strict';

  var SHIELD_ID = 'shot-shield';
  var TOAST_ID = 'shot-toast';
  var toastTimer = null;
  var shieldTimer = null;

  function showShield() {
    var el = document.getElementById(SHIELD_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = SHIELD_ID;
      el.setAttribute('role', 'alertdialog');
      el.setAttribute('aria-label', 'Скриншоты запрещены');
      el.innerHTML =
        '<div class="shot-shield__box">' +
          '<span class="shot-shield__logo">Dylan<span>.</span>Posing</span>' +
          '<span class="shot-shield__text">Скриншоты запрещены</span>' +
          '<span class="shot-shield__hint">Материалы защищены авторским правом</span>' +
        '</div>';
      document.body.appendChild(el);
    }
    document.documentElement.classList.add('is-shot-shielded');
    if (shieldTimer) clearTimeout(shieldTimer);
    shieldTimer = setTimeout(hideShield, 1400);
  }

  function hideShield() {
    document.documentElement.classList.remove('is-shot-shielded');
    var el = document.getElementById(SHIELD_ID);
    if (el && el.parentNode) el.parentNode.removeChild(el);
    shieldTimer = null;
  }

  function showToast(text) {
    var el = document.getElementById(TOAST_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = TOAST_ID;
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.style.opacity = '1';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.style.opacity = '0';
    }, 2000);
  }

  function isProtectedTarget(target) {
    if (!target || target.nodeType !== 1) return false;
    if (target.tagName === 'IMG') return true;
    return !!target.closest('.work, .pick, .lib__grid, .lib__grid *, .gallery-track, .gallery-track *, .lightbox, .lightbox *');
  }

  window.addEventListener('keydown', function (event) {
    if (event.key === 'PrintScreen' || event.code === 'PrintScreen') {
      showShield();
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText('© Dylan.Posing — dylan-posing.online. Скриншоты запрещены.').catch(function () {});
        }
      } catch (e) {}
    }
  }, true);

  window.addEventListener('keyup', function (event) {
    if (event.key === 'PrintScreen' || event.code === 'PrintScreen') {
      setTimeout(hideShield, 500);
    }
  }, true);

  document.addEventListener('contextmenu', function (event) {
    if (isProtectedTarget(event.target)) {
      event.preventDefault();
      showToast('Скриншоты и сохранение запрещены');
    }
  });

  document.addEventListener('dragstart', function (event) {
    if (event.target && event.target.tagName === 'IMG') {
      event.preventDefault();
    }
  });

  document.addEventListener('copy', function (event) {
    if (isProtectedTarget(event.target)) {
      event.preventDefault();
      showToast('Копирование изображений запрещено');
    }
  });
})();
