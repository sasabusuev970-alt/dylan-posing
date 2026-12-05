/* =========================================================
   Dylan.Posing — страница стикеров
   ========================================================= */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var STICKER_PRICE = 5; // ₽ за стикер; 1 ₽ = 1 R$

  /* ---------- Год ---------- */
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Шапка и прогресс ---------- */
  (function initChrome() {
    var topbar = $('#topbar');
    var progress = $('#scroll-progress');
    var navLinks = $$('.topbar__nav a');
    var ticking = false;

    function onScroll() {
      var y = window.scrollY || window.pageYOffset;
      if (topbar) topbar.classList.toggle('is-scrolled', y > 30);
      if (progress) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
      }
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(onScroll);
    }, { passive: true });

    onScroll();

    if ('IntersectionObserver' in window && navLinks.length) {
      var byId = {};
      navLinks.forEach(function (link) {
        var id = (link.getAttribute('href') || '').replace('#', '');
        if (id) byId[id] = link;
      });

      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          navLinks.forEach(function (l) { l.classList.remove('is-active'); });
          if (entry.target.id === 'top') return;
          if (byId[entry.target.id]) byId[entry.target.id].classList.add('is-active');
        });
      }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });

      ['top', 'library', 'pricing', 'faq'].forEach(function (id) {
        var section = document.getElementById(id);
        if (section) observer.observe(section);
      });
    }
  })();

  /* ---------- Мобильное меню ---------- */
  (function initMenu() {
    var burger = $('#burger');
    var menu = $('#mobile-menu');
    if (!burger || !menu) return;

    function setOpen(open) {
      menu.classList.toggle('is-open', open);
      document.body.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      menu.setAttribute('aria-hidden', open ? 'false' : 'true');
      document.body.style.overflow = open ? 'hidden' : '';
    }

    burger.addEventListener('click', function () {
      setOpen(!menu.classList.contains('is-open'));
    });

    $$('a', menu).forEach(function (link) {
      link.addEventListener('click', function () { setOpen(false); });
    });

    var mq = window.matchMedia('(min-width: 941px)');
    var onChange = function (e) { if (e.matches) setOpen(false); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  })();

  /* ---------- Появление при скролле ---------- */
  (function initReveal() {
    var items = $$('.section-head, .pricing, .pay-note, .faq, .order, .result');
    if (!items.length) return;
    items.forEach(function (el) { el.classList.add('reveal'); });
    if (reduced || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    items.forEach(function (el) { observer.observe(el); });
  })();

  /* ---------- Наверх ---------- */
  (function initToTop() {
    var btn = $('#to-top');
    if (btn) btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  })();

  /* =========================================================
     Выбор стикеров
     ========================================================= */

  var pickState = { selected: [], category: 'emo', query: '', onlyPicked: false, rendered: false };

  function items() {
    return Array.isArray(window.STICKER_PICKER) ? window.STICKER_PICKER : [];
  }

  function tagOf(item) {
    var tags = window.STICKER_TAGS || {};
    return tags[item.f] || 'other';
  }

  function categories() {
    return Array.isArray(window.STICKER_CATEGORIES) && window.STICKER_CATEGORIES.length
      ? window.STICKER_CATEGORIES
      : [{ id: 'all', label: 'Все' }];
  }

  function grid() { return $('#picker-grid'); }

  var PREVIEW_PREFIX = 'media/picker/preview/';
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var lastPlayer = null;

  function previewUrl(file) {
    return PREVIEW_PREFIX + file.split('/').pop();
  }

  function bindPreview(img, file) {
    var animated = false;
    var preloaded = false;
    var preloadLink = null;

    function preloadAnimation() {
      if (preloaded) return;
      preloaded = true;
      preloadLink = document.createElement('link');
      preloadLink.rel = 'preload';
      preloadLink.as = 'image';
      preloadLink.type = 'image/webp';
      preloadLink.href = file;
      document.head.appendChild(preloadLink);
    }

    function play() {
      if (lastPlayer && lastPlayer !== stop) lastPlayer();
      lastPlayer = stop;
      if (animated) return;
      animated = true;
      img.src = file;
      img.onerror = function () {
        if (window.showToast) window.showToast('⚠ Не удалось загрузить анимацию', 'warning');
        animated = false;
        img.src = previewUrl(file);
      };
    }

    function stop() {
      if (!animated) return;
      animated = false;
      img.src = previewUrl(file);
      img.onerror = function () {
        if (window.showToast) window.showToast('⚠ Не удалось загрузить превью', 'warning');
        img.alt = 'Ошибка загрузки';
        img.style.filter = 'grayscale(1) opacity(0.5)';
      };
    }

    // Всегда добавляем кнопку воспроизведения
    var badge = document.createElement('span');
    badge.className = 'pick__play';
    badge.setAttribute('role', 'button');
    badge.setAttribute('tabindex', '0');
    badge.setAttribute('aria-label', 'Показать анимацию');
    badge.textContent = '▶';

    function toggle(e) {
      e.preventDefault();
      e.stopPropagation();
      if (animated) stop();
      else play();
    }

    badge.addEventListener('click', toggle);
    badge.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') toggle(e);
    });

    // На десктопе также включаем анимацию при наведении
    if (canHover) {
      img.addEventListener('mouseenter', play);
      img.addEventListener('mouseleave', stop);
    }

    // Предзагрузка анимации когда стикер в viewport
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          preloadAnimation();
          observer.unobserve(img);
        }
      });
    }, { rootMargin: '100px' });
    observer.observe(img);

    return badge;
  }

  function renderGrid() {
    var box = grid();
    if (!box || pickState.rendered) return;
    var frag = document.createDocumentFragment();

    items().forEach(function (item) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pick';
      btn.setAttribute('aria-pressed', 'false');
      btn.dataset.name = item.n;
      btn.dataset.key = item.f;
      btn.dataset.tag = tagOf(item);
      btn.title = item.n;

      var frame = document.createElement('span');
      frame.className = 'pick__frame';
      var img = document.createElement('img');
      img.src = previewUrl(item.f);
      img.alt = '';
      img.width = 192;
      img.height = 192;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.onerror = function () {
        if (window.showToast) window.showToast('⚠ Не удалось загрузить превью: ' + item.n, 'warning');
        img.alt = 'Ошибка загрузки';
        img.style.filter = 'grayscale(1) opacity(0.5)';
      };
      var badge = bindPreview(img, item.f);
      frame.appendChild(img);

      var name = document.createElement('span');
      name.className = 'pick__name';
      name.textContent = item.n;

      var check = document.createElement('span');
      check.className = 'pick__check';
      check.setAttribute('aria-hidden', 'true');
      check.textContent = '✓';

      btn.appendChild(frame);
      btn.appendChild(name);
      btn.appendChild(check);
      if (badge) btn.appendChild(badge);
      btn.addEventListener('click', function () { togglePick(item.f, btn); });
      frag.appendChild(btn);
    });

    box.appendChild(frag);
    pickState.rendered = true;
    buildChips();
    buildPresets();
    applyFilter();
  }

  function buildChips() {
    var box = $('#picker-chips');
    if (!box || box.dataset.ready) return;

    var counts = {};
    items().forEach(function (item) {
      var tag = tagOf(item);
      counts[tag] = (counts[tag] || 0) + 1;
    });

    var picked = document.createElement('button');
    picked.type = 'button';
    picked.className = 'chip chip--picked';
    picked.id = 'picker-chip-picked';
    picked.textContent = 'Выбранные (0)';
    picked.addEventListener('click', function () { setOnlyPicked(!pickState.onlyPicked); });
    box.appendChild(picked);

    categories().forEach(function (cat) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.dataset.cat = cat.id;
      btn.textContent = cat.id === 'all'
        ? 'Все (' + items().length + ')'
        : cat.label + ' (' + (counts[cat.id] || 0) + ')';
      btn.addEventListener('click', function () { setCategory(cat.id); });
      box.appendChild(btn);
    });

    box.dataset.ready = '1';
    syncChips();
  }

  function syncChips() {
    var box = $('#picker-chips');
    if (!box) return;
    $$('.chip[data-cat]', box).forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.cat === pickState.category && !pickState.onlyPicked);
    });
    var picked = $('#picker-chip-picked');
    if (picked) {
      picked.classList.toggle('is-active', pickState.onlyPicked);
      picked.textContent = 'Выбранные (' + pickState.selected.length + ')';
    }
  }

  function setCategory(id) {
    pickState.category = id;
    pickState.onlyPicked = false;
    syncChips();
    applyFilter();
  }

  function setOnlyPicked(on) {
    pickState.onlyPicked = !!on;
    if (on) pickState.category = 'all';
    syncChips();
    applyFilter();
  }

  function buildPresets() {
    var box = $('#picker-presets');
    if (!box || box.dataset.ready) return;
    var presets = Array.isArray(window.STICKER_PRESETS) ? window.STICKER_PRESETS : [];
    presets.forEach(function (preset) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-btn';
      btn.textContent = preset.label;
      btn.addEventListener('click', function () { addPreset(preset); });
      box.appendChild(btn);
    });
    box.dataset.ready = '1';
  }

  function addPreset(preset) {
    var box = grid();
    var keys = preset.f || [];
    var added = 0;

    keys.forEach(function (key) {
      if (pickState.selected.indexOf(key) === -1) {
        pickState.selected.push(key);
        added++;
      }
      var el = box ? box.querySelector('.pick[data-key="' + key + '"]') : null;
      if (el) {
        el.classList.add('is-selected');
        el.setAttribute('aria-pressed', 'true');
      }
    });

    updateCount();
    var note = $('#picker-preset-note');
    if (note) {
      note.textContent = added
        ? 'Добавлено: ' + added + ' — лишние можно снять'
        : 'Эти стикеры уже выбраны';
      clearTimeout(addPreset.timer);
      addPreset.timer = setTimeout(function () { note.textContent = ''; }, 3000);
    }
  }

  function togglePick(key, btn) {
    var i = pickState.selected.indexOf(key);
    if (i === -1) pickState.selected.push(key);
    else pickState.selected.splice(i, 1);

    if (btn) {
      var on = pickState.selected.indexOf(key) !== -1;
      btn.classList.toggle('is-selected', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    updateCount();
  }

  function updateCount() {
    var label = $('#picker-count');
    if (label) label.innerHTML = 'Выбрано: <strong>' + pickState.selected.length + '</strong>';

    var sum = $('#picker-summary');
    if (sum) {
      sum.textContent = pickState.selected.length
        ? 'выбрано ' + pickState.selected.length
        : items().length + ' примеров';
    }

    if (pickState.selected.length > 0) setCount(pickState.selected.length);

    syncChips();
    if (pickState.onlyPicked) applyFilter();
    updateSummary();
  }

  function clearPicks() {
    pickState.selected = [];
    var box = grid();
    if (box) {
      $$('.pick.is-selected', box).forEach(function (el) {
        el.classList.remove('is-selected');
        el.setAttribute('aria-pressed', 'false');
      });
    }
    setCount(10);
    updateCount();
  }

  function selectAllVisible() {
    var box = grid();
    if (!box) return;
    $$('.pick', box).forEach(function (el) {
      if (el.hidden) return;
      var key = el.dataset.key;
      if (pickState.selected.indexOf(key) === -1) pickState.selected.push(key);
      el.classList.add('is-selected');
      el.setAttribute('aria-pressed', 'true');
    });
    updateCount();
  }

  function highlightName(name, query) {
    if (!query) return name;
    var q = query.trim().toLowerCase();
    if (!q) return name;
    var re = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
    return name.replace(re, '<mark>$1</mark>');
  }

  function applyFilter() {
    var box = grid();
    if (!box || !pickState.rendered) return;

    var q = (pickState.query || '').trim().toLowerCase();
    var cat = q ? 'all' : pickState.category;
    var only = pickState.onlyPicked;
    var picked = {};
    pickState.selected.forEach(function (key) { picked[key] = true; });

    var visible = 0;
    $$('.pick', box).forEach(function (el) {
      var name = (el.dataset.name || '').toLowerCase();
      var tag = el.dataset.tag || 'other';
      var ok = (!q || name.indexOf(q) !== -1) &&
               (cat === 'all' || tag === cat) &&
               (!only || picked[el.dataset.key]);
      el.hidden = !ok;
      if (ok) visible++;

      // Update highlighted name
      var nameEl = el.querySelector('.pick__name');
      if (nameEl) {
        nameEl.innerHTML = highlightName(el.dataset.name || '', pickState.query || '');
      }
    });

    var empty = $('#picker-empty');
    if (empty) {
      empty.hidden = visible !== 0;
      empty.textContent = only && !pickState.selected.length
        ? 'Пока ничего не выбрано — нажмите на стикеры, которые нравятся.'
        : 'Ничего не нашлось — попробуйте другое слово или другую категорию.';
    }

    var allBtn = $('#picker-select-all');
    if (allBtn) {
      allBtn.textContent = q
        ? 'Выбрать найденные'
        : (cat !== 'all' || only ? 'Выбрать в фильтре' : 'Выбрать всё');
    }
  }

  (function initPickerControls() {
    var toggle = $('#picker-toggle');
    var body = $('#lib-body');
    if (toggle && body) {
      toggle.addEventListener('click', function () {
        var open = body.hidden;
        body.hidden = !open;
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        var lib = $('#library');
        if (lib) lib.classList.toggle('is-open', open);
      });
    }

    var search = $('#picker-search');
    if (search) {
      // Sync search with URL for sharing
      var urlSearch = new URLSearchParams(window.location.search).get('search');
      if (urlSearch) {
        search.value = urlSearch;
        pickState.query = urlSearch;
      }
      search.addEventListener('input', function () {
        pickState.query = search.value;
        applyFilter();
        // Update URL without reload
        var url = new URL(window.location.href);
        if (search.value.trim()) {
          url.searchParams.set('search', search.value.trim());
        } else {
          url.searchParams.delete('search');
        }
        window.history.replaceState({}, '', url);
      });
    }
    var all = $('#picker-select-all');
    if (all) all.addEventListener('click', selectAllVisible);
    var clear = $('#picker-clear');
    if (clear) clear.addEventListener('click', clearPicks);

    renderGrid();
    updateCount();
  })();

  /* =========================================================
     Форма заказа
     ========================================================= */

  function currency() {
    var el = $('input[name="s_currency"]:checked');
    return el && el.value === 'robux' ? 'robux' : 'rub';
  }

  function money(rub) {
    return Math.round(rub) + (currency() === 'robux' ? ' R$' : ' ₽');
  }

  function countEl() { return $('#s_count'); }

  function count() {
    var el = countEl();
    var n = parseInt(el ? el.value : '', 10);
    if (!n || n < 1) n = 1;
    if (n > 235) n = 235;
    return n;
  }

  function setCount(n) {
    var el = countEl();
    if (!el) return;
    var value = Math.max(1, Math.min(235, Math.round(Number(n) || 1)));
    el.value = String(value);
    var out = $('#s_count-output');
    if (out) out.textContent = String(value);
    updateSummary();
  }

  function heroLabel() {
    var el = $('input[name="s_hero"]:checked');
    if (!el) return 'Аватар';
    if (el.value === 'OC') return 'OC';
    if (el.value === 'персонаж из фандома') return 'Фандом';
    return 'Аватар';
  }

  function places() {
    return $$('input[name="s_place"]:checked').map(function (i) { return i.value; });
  }

  function updateSummary() {
    var total = $('#sticker-total');
    var cur = $('#sticker-currency');
    var unit = $('#summary-unit');
    var c = count();

    if (total) total.textContent = String(c * STICKER_PRICE);
    if (cur) cur.textContent = currency() === 'robux' ? 'R$' : '₽';
    if (unit) unit.textContent = STICKER_PRICE + (currency() === 'robux' ? ' R$' : ' ₽');

    var countOut = $('#summary-count');
    if (countOut) countOut.textContent = String(c);

    var picked = $('#summary-picked');
    if (picked) picked.textContent = String(pickState.selected.length);

    var hero = $('#summary-hero');
    if (hero) hero.textContent = heroLabel();

    var place = $('#summary-places');
    if (place) place.textContent = places().length ? places().join(', ') : 'не указано';
  }

  (function initFormBindings() {
    $$('input[name="s_currency"]').forEach(function (r) {
      r.addEventListener('change', updateSummary);
    });
    $$('input[name="s_place"]').forEach(function (c) {
      c.addEventListener('change', updateSummary);
    });
    $$('input[name="s_hero"]').forEach(function (r) {
      r.addEventListener('change', function () {
        syncHero();
        updateSummary();
      });
    });

    var range = countEl();
    if (range) {
      range.addEventListener('input', function () {
        var out = $('#s_count-output');
        if (out) out.textContent = range.value;
        updateSummary();
      });
    }

    $$('.chip[data-count]').forEach(function (chip) {
      chip.addEventListener('click', function () { setCount(chip.dataset.count); });
    });

    // Quick fill chips for textareas (data-fill)
    $$('.chip[data-fill]', $('#sticker-form')).forEach(function (chip) {
      chip.addEventListener('click', function () {
        var targetId = chip.getAttribute('data-target') || chip.getAttribute('data-fill');
        var target = document.getElementById(targetId);
        if (!target) return;
        var value = chip.getAttribute('data-fill') || '';
        target.value = value;
        target.classList.remove('is-invalid');
        // Если выбрано "На ваше усмотрение" — скрываем только textarea, оставляем label и все чипы
        if (value === 'На ваше усмотрение') {
          target.setAttribute('readonly', 'readonly');
          target.dataset.autoFilled = 'true';
          target.style.display = 'none';
        } else {
          target.removeAttribute('readonly');
          target.dataset.autoFilled = 'false';
          target.style.display = '';
        }
        saveFormDebounced();
        target.focus();
      });
    });

    var out = $('#s_count-output');
    if (out) out.textContent = String(count());

    updateSummary();
  })();

  function syncHero() {
    var isAvatar = heroLabel() === 'Аватар';
    var nickWrap = $('#s_roblox_wrap');
    var hint = $('#s_screenshot_hint');
    if (nickWrap) nickWrap.hidden = !isAvatar;
    if (hint) hint.hidden = isAvatar;
  }

  syncHero();

  /* ---------- Ошибка формы ---------- */
  var SAVE_DEBOUNCE_MS = 400;
  var STORAGE_KEY = 'dylanStickerForm_v1';
  var saveTimer = null;
  var validationTimer = null;

  function showError(message, field) {
    var box = $('#sticker-error');
    if (box) {
      box.textContent = message;
      box.hidden = !message;
    }
    if (message) {
      var result = $('#sticker-result');
      if (result) result.hidden = true;
    }
    if (field) {
      field.classList.toggle('is-invalid', !!message);
      if (message) field.focus();
    }
    if (message && window.showToast) window.showToast(message, 'error');
  }

  var stickerDraftToastTimer = 0;
  var stickerDraftSavedAt = 0;
  function saveFormDebounced() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(saveForm, SAVE_DEBOUNCE_MS);
  }

  function saveForm() {
    var form = $('#sticker-form');
    if (!form) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(collectForm()));
      stickerDraftSavedAt = Date.now();
      clearTimeout(stickerDraftToastTimer);
      stickerDraftToastTimer = setTimeout(function () {
        if (window.showToast && Date.now() - stickerDraftSavedAt < 1000) {
          window.showToast('💾 Черновик сохранён', 'success', 2000);
        }
      }, 500);
    } catch (e) {
      if (window.showToast) window.showToast('⚠ Не удалось сохранить черновик', 'error');
    }
  }

  function collectForm() {
    var form = $('#sticker-form');
    if (!form) return {};
    var heroValue = ($('input[name="s_hero"]:checked', form) || {}).value || 'аватар Roblox';
    return {
      hero: heroValue,
      nick: ($('#s_roblox_nick', form) || {}).value || '',
      count: count(),
      places: places(),
      currency: currency(),
      wishes: ($('#s_wishes', form) || {}).value || '',
      savedAt: new Date().toISOString()
    };
  }

  function applyFormData(data) {
    var form = $('#sticker-form');
    if (!form || !data) return;

    var hero = $('input[name="s_hero"][value="' + (data.hero || 'аватар Roblox') + '"]', form);
    if (hero) hero.checked = true;

    var nick = $('#s_roblox_nick', form);
    if (nick && data.nick) nick.value = data.nick;

    if (typeof data.count === 'number') setCount(data.count);

    $$('input[name="s_place"]', form).forEach(function (el) {
      el.checked = (data.places || []).indexOf(el.value) !== -1;
    });

    var cur = $('input[name="s_currency"][value="' + (data.currency || 'rub') + '"]', form);
    if (cur) cur.checked = true;

    var wishes = $('#s_wishes', form);
    if (wishes && data.wishes) wishes.value = data.wishes;

    syncHero();
    updateSummary();
  }

  function loadForm() {
    try {
      var data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (data) applyFormData(data);
    } catch (e) {}
  }

  function validateAll() {
    if (validationTimer) clearTimeout(validationTimer);
    validationTimer = setTimeout(runValidation, 150);
  }

  function runValidation() {
    var form = $('#sticker-form');
    if (!form) return;

    var heroValue = ($('input[name="s_hero"]:checked', form) || {}).value || 'аватар Roblox';
    var isAvatar = heroValue === 'аватар Roblox';
    var nickEl = $('#s_roblox_nick', form);
    var nick = nickEl ? nickEl.value.trim() : '';
    var wishesEl = $('#s_wishes', form);
    var wishes = wishesEl ? wishesEl.value.trim() : '';

    if (isAvatar) {
      validateField(nickEl, function () {
        if (!nick) return { valid: false, message: 'Напишите ник в Roblox — по нему я найду ваш аватар' };
        if (nick.length < 2) return { valid: false, message: 'Слишком короткий ник' };
        return { valid: true, message: 'Ник принят' };
      });
    } else {
      clearValidation(nickEl);
    }

    validateField(wishesEl, function () {
      if (!wishes) return { valid: true, message: 'Необязательно', optional: true };
      return { valid: true, message: wishes.length + ' симв.' };
    });
  }

  function validateField(field, validator) {
    if (!field) return;
    var wrapper = field.closest('.field');
    var hint = wrapper ? wrapper.querySelector('.field-hint') : null;

    var result = validator();
    var isValid = result.valid;

    field.classList.toggle('is-valid', isValid && field.value.trim());
    field.classList.toggle('is-invalid', !isValid && field.value.trim());

    if (!hint) {
      hint = document.createElement('p');
      hint.className = 'field-hint';
      wrapper.appendChild(hint);
    }
    hint.textContent = result.message;
    hint.style.color = isValid ? 'var(--ok)' : 'var(--err)';
    if (result.optional) hint.style.color = 'var(--muted)';

    field.setAttribute('aria-invalid', isValid ? 'false' : 'true');
    if (!hint.id) hint.id = field.id + '-hint';
    field.setAttribute('aria-describedby', hint.id);
  }

  function clearValidation(field) {
    if (!field) return;
    field.classList.remove('is-valid', 'is-invalid');
    var hint = field.closest('.field')?.querySelector('.field-hint');
    if (hint) hint.remove();
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
  }

  function addCharCounters() {
    $$('textarea[data-max]', $('#sticker-form')).forEach(function (ta) {
      var max = parseInt(ta.getAttribute('data-max') || '500', 10);
      var counter = document.createElement('div');
      counter.className = 'char-counter';
      counter.setAttribute('aria-live', 'polite');
      ta.parentNode.appendChild(counter);

      function update() {
        var len = ta.value.length;
        counter.textContent = len + ' / ' + max;
        counter.style.color = len > max * 0.9 ? 'var(--warn)' : len > max ? 'var(--err)' : 'var(--muted)';
        ta.classList.toggle('is-over', len > max);
      }
      ta.addEventListener('input', update);
      update();
    });
  }

  /* ---------- Последний заказ ---------- */
  var LAST_ORDER_KEY = 'dylanStickerOrder_v1';

  function collectOrder() {
    return {
      hero: ($('input[name="s_hero"]:checked') || {}).value || 'аватар Roblox',
      nick: ($('#s_roblox_nick') || {}).value || '',
      count: count(),
      places: places(),
      currency: currency(),
      wishes: ($('#s_wishes') || {}).value || '',
      selected: pickState.selected.slice(),
      date: new Date().toISOString()
    };
  }

  function saveLastOrder() {
    try { localStorage.setItem(LAST_ORDER_KEY, JSON.stringify(collectOrder())); } catch (e) {}
    syncRepeat();
  }

  function readLastOrder() {
    try {
      var raw = localStorage.getItem(LAST_ORDER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function syncRepeat() {
    var btn = $('#sticker-repeat');
    if (!btn) return;
    var last = readLastOrder();
    btn.hidden = !last;
    if (last && last.date) {
      var d = new Date(last.date);
      if (!isNaN(d.getTime())) {
        btn.textContent = 'Повторить заказ от ' +
          d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
      }
    }
  }

  function applyOrder(data) {
    if (!data) return;
    var hero = $('input[name="s_hero"][value="' + data.hero + '"]');
    if (hero) hero.checked = true;
    var nick = $('#s_roblox_nick');
    if (nick) nick.value = data.nick || '';
    setCount(data.count || 10);
    $$('input[name="s_place"]').forEach(function (el) {
      el.checked = (data.places || []).indexOf(el.value) !== -1;
    });
    var cur = $('input[name="s_currency"][value="' + (data.currency || 'rub') + '"]');
    if (cur) cur.checked = true;
    var wishes = $('#s_wishes');
    if (wishes) wishes.value = data.wishes || '';

    pickState.selected = (data.selected || []).slice();
    var box = grid();
    if (box) {
      $$('.pick', box).forEach(function (el) {
        var on = pickState.selected.indexOf(el.dataset.key) !== -1;
        el.classList.toggle('is-selected', on);
        el.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    updateCount();
    syncHero();
    updateSummary();
  }

  /* ---------- Текст выбранных стикеров ---------- */
  function selectionText() {
    var all = items();
    if (!pickState.selected.length || !all.length) return '';

    var picked = {};
    pickState.selected.forEach(function (key) { picked[key] = true; });

    var chosen = [];
    var excluded = [];
    all.forEach(function (item) {
      if (picked[item.f]) chosen.push(item.n);
      else excluded.push(item.n);
    });

    if (!excluded.length) return 'Стикеры: все виды';
    if (chosen.length > excluded.length) {
      return 'Стикеры: все виды, кроме:\n' + excluded.map(function (n) { return ' ' + n; }).join('\n');
    }
    return 'Стикеры:\n' + chosen.map(function (n) { return ' ' + n; }).join('\n');
  }

  /* ---------- Сборка заказа ---------- */
  function generateOrder() {
    var heroValue = ($('input[name="s_hero"]:checked') || {}).value || 'аватар Roblox';
    var isAvatar = heroValue === 'аватар Roblox';
    var nickEl = $('#s_roblox_nick');
    var nick = nickEl ? nickEl.value.trim() : '';

    if (isAvatar && !nick) {
      showError('Напишите, пожалуйста, ник в Roblox — по нему я найду ваш аватар.', nickEl);
      return;
    }
    showError('', nickEl);

    var c = count();
    var placeList = places();

    var text = 'Привет! Хочу заказать стикеры.\n\n';
    if (isAvatar) {
      text += 'Персонаж: аватар Roblox — ' + nick + '\n';
    } else {
      text += 'Персонаж: ' + heroValue + '\n';
      text += 'Референс: скрин персонажа скину отдельным сообщением\n';
    }

    text += 'Количество стикеров: ' + c + '\n';
    text += 'Куда: ' + (placeList.length ? placeList.join(', ') : 'не указано') + '\n';

    var pickText = selectionText();
    text += (pickText || 'Эмоции: на ваше усмотрение') + '\n';

    var wishesEl = $('#s_wishes');
    var wishes = wishesEl ? wishesEl.value.trim() : '';
    if (wishes) text += 'Пожелания: ' + wishes + '\n';

    text += '\nОплата: ' + (currency() === 'robux'
      ? 'Robux (R$), перевод через Roblox Plus'
      : 'рубли (₽)') + '\n';
    text += 'Цена: ' + money(c * STICKER_PRICE) + ' (' + STICKER_PRICE +
      (currency() === 'robux' ? ' R$' : ' ₽') + ' × ' + c + ')';

    var resultText = $('#sticker-result-text');
    var resultBox = $('#sticker-result');
    if (resultText) resultText.textContent = text;
    if (resultBox) {
      resultBox.hidden = false;
      resultBox.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    }
    saveLastOrder();
    if (window.showToast) window.showToast('✓ Заявка на стикеры готова — скопируйте текст', 'success');
  }

  (function initOrderButtons() {
    var form = $('#sticker-form');
    if (!form) return;

    loadForm();
    addCharCounters();
    syncRepeat();

    var gen = $('#sticker-generate');
    if (gen) gen.addEventListener('click', generateOrder);

    var repeat = $('#sticker-repeat');
    if (repeat) {
      repeat.addEventListener('click', function () {
        applyOrder(readLastOrder());
        var result = $('#sticker-result');
        if (result) result.hidden = true;
        showError('');
        form.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      });
    }

    var copy = $('#sticker-copy');
    if (copy) {
      copy.addEventListener('click', function () {
        var text = ($('#sticker-result-text') || {}).textContent || '';
        function done() {
          copy.textContent = 'Скопировано';
          setTimeout(function () { copy.textContent = 'Скопировать текст'; }, 1800);
          if (window.showToast) window.showToast('✓ Текст скопирован в буфер обмена', 'success');
        }
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
        } else {
          fallbackCopy(text, done);
        }
      });
    }

    var reset = $('#sticker-reset');
    if (reset) reset.addEventListener('click', function () {
      $$('input[type="text"], textarea', form).forEach(function (el) { el.value = ''; });
      $$('input[type="checkbox"]', form).forEach(function (el) { el.checked = el.value === 'Telegram'; });
      var rub = $('input[name="s_currency"][value="rub"]', form);
      if (rub) rub.checked = true;
      var avatar = $('input[name="s_hero"][value="аватар Roblox"]', form);
      if (avatar) avatar.checked = true;

      setCount(10);
      var out = $('#s_count-output');
      if (out) out.value = '10';

      var search = $('#picker-search');
      if (search) search.value = '';
      pickState.query = '';
      pickState.category = 'emo';
      pickState.onlyPicked = false;

      clearPicks();
      syncChips();
      applyFilter();
      syncHero();
      showError('', $('#s_roblox_nick'));

      var resultBox = $('#sticker-result');
      if (resultBox) resultBox.hidden = true;

      updateSummary();
      window.scrollTo({ top: $('#order').offsetTop - 80, behavior: reduced ? 'auto' : 'smooth' });

      // Сброс валидации
      $$('.is-valid, .is-invalid', form).forEach(function (el) { el.classList.remove('is-valid', 'is-invalid'); });
      $$('.field-hint', form).forEach(function (el) { el.remove(); });
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    });

    // Автосохранение при изменениях
    $$('input[type="text"], textarea', form).forEach(function (field) {
      field.addEventListener('input', function () {
        saveFormDebounced();
        validateAll();
      });
      field.addEventListener('blur', validateAll);
    });

    $$('input[type="radio"], input[type="checkbox"]', form).forEach(function (field) {
      field.addEventListener('change', saveFormDebounced);
    });

    // Число стикеров
    var countEl = $('#s_count');
    if (countEl) {
      countEl.addEventListener('input', function () {
        saveFormDebounced();
      });
    }

    // Выбор эмоций
    var gridEl = grid();
    if (gridEl) {
      gridEl.addEventListener('click', function (e) {
        if (e.target.classList.contains('pick')) {
          saveFormDebounced();
        }
      });
    }
  })();

  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
      done();
    } catch (e) {
      var btn = $('#sticker-copy');
      if (btn) btn.textContent = 'Не удалось скопировать';
      if (window.showToast) window.showToast('⚠ Не удалось скопировать — попробуйте вручную', 'error');
    }
    document.body.removeChild(ta);
  }
})();
