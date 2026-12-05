/* =========================================================
   Dylan.Posing — 2026 site logic
   Hub + posing page: chrome, gallery, lightbox, stages,
   texture compare, order calculator, drafts, modal.
   ========================================================= */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---------- Toast notifications ---------- */
  (function initToast() {
    var container = document.createElement('div');
    container.className = 'toast-container';
    container.id = 'toast-container';
    document.body.appendChild(container);

    window.showToast = function (message, type, timeout) {
      type = type || 'info'; // 'success' | 'warning' | 'error' | 'info'
      timeout = timeout || (type === 'error' ? 5000 : 3000);

      var toast = document.createElement('div');
      toast.className = 'toast toast--' + type;
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');

      var icons = {
        success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>',
        warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
        error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>',
        info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>'
      };

      toast.innerHTML =
        '<span class="toast__icon" aria-hidden="true">' + icons[type] + '</span>' +
        '<span class="toast__text">' + message + '</span>' +
        '<button type="button" class="toast__close" aria-label="Закрыть"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>';

      var closeBtn = toast.querySelector('.toast__close');
      closeBtn.addEventListener('click', function () { hide(toast); });

      container.appendChild(toast);
      // Force reflow for animation
      toast.offsetHeight;

      var timer = window.setTimeout(function () { hide(toast); }, timeout);

      function hide(el) {
        window.clearTimeout(timer);
        el.classList.add('toast--hide');
        el.addEventListener('animationend', function () { el.remove(); }, { once: true });
      }
    };
  })();

  /* ---------- Year ---------- */
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Header, progress, active section ---------- */
  (function initChrome() {
    var header = $('#header');
    var progress = $('#scroll-progress');
    var ticking = false;

    function onScroll() {
      var y = window.scrollY || window.pageYOffset;
      if (header) header.classList.toggle('is-scrolled', y > 24);
      if (progress) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        var ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
        progress.style.width = (ratio * 100) + '%';
      }
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(onScroll);
    }, { passive: true });
    onScroll();

    var navLinks = $$('.nav a[href^="#"]');
    if ('IntersectionObserver' in window && navLinks.length) {
      var byId = {};
      navLinks.forEach(function (link) {
        var id = (link.getAttribute('href') || '').slice(1);
        if (id) byId[id] = link;
      });
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          navLinks.forEach(function (l) { l.classList.remove('is-active'); });
          if (byId[entry.target.id]) byId[entry.target.id].classList.add('is-active');
        });
      }, { rootMargin: '-38% 0px -54% 0px', threshold: 0 });
      Object.keys(byId).forEach(function (id) {
        var section = document.getElementById(id);
        if (section) observer.observe(section);
      });
    }
  })();

  /* ---------- Mobile menu ---------- */
  (function initMenu() {
    var burger = $('#burger');
    var menu = $('#mobile-menu');
    if (!burger || !menu) return;

    function setOpen(open) {
      menu.classList.toggle('is-open', open);
      burger.classList.toggle('is-open', open);
      document.body.classList.toggle('no-scroll', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    }

    burger.addEventListener('click', function () {
      setOpen(!menu.classList.contains('is-open'));
    });
    $$('a', menu).forEach(function (link) {
      link.addEventListener('click', function () { setOpen(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) setOpen(false);
    });
    var mq = window.matchMedia('(min-width: 981px)');
    var onChange = function (e) { if (e.matches) setOpen(false); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  })();

  /* ---------- Reveal on scroll ---------- */
  (function initReveal() {
    var items = $$('.reveal');
    if (!items.length) return;
    if (reduced || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('in-view'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    items.forEach(function (el) { observer.observe(el); });
  })();

  /* ---------- Back to top ---------- */
  (function initTop() {
    var btn = $('#to-top');
    if (!btn) return;
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  })();

  /* ---------- Lightbox ---------- */
  var lightbox = (function initLightbox() {
    var box = $('#lightbox');
    if (!box) return null;

    var img = $('#lightbox-img');
    var caption = $('#lightbox-caption');
    var counter = $('#lightbox-counter');
    var closeBtn = $('.lightbox__close', box);
    var prevBtn = $('.lightbox__nav--prev', box);
    var nextBtn = $('.lightbox__nav--next', box);
    var items = [];
    var index = 0;
    var lastFocus = null;

    function render() {
      var item = items[index];
      if (!item) return;
      img.classList.remove('is-zoomed');
      img.src = item.src;
      img.alt = item.title || 'Работа Dylan.Posing';
      if (caption) caption.textContent = item.title || '';
      if (counter) counter.textContent = (index + 1) + ' / ' + items.length;
      var single = items.length < 2;
      if (prevBtn) prevBtn.hidden = single;
      if (nextBtn) nextBtn.hidden = single;
    }

    var lbFocusable = null;
    var lbFirstFocusable = null;
    var lbLastFocusable = null;

    function updateLbFocusable() {
      lbFocusable = box.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      lbFirstFocusable = lbFocusable[0];
      lbLastFocusable = lbFocusable[lbFocusable.length - 1];
    }

    function open(list, start) {
      if (!list.length) return;
      items = list;
      index = Math.max(0, Math.min(list.length - 1, start || 0));
      lastFocus = document.activeElement;
      render();
      box.classList.add('is-open');
      box.setAttribute('aria-hidden', 'false');
      document.body.classList.add('no-scroll');
      updateLbFocusable();
      window.setTimeout(function () { if (closeBtn) closeBtn.focus(); }, 60);
    }

    function close() {
      box.classList.remove('is-open');
      box.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('no-scroll');
      img.classList.remove('is-zoomed');
      lbFocusable = null;
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    function step(dir) {
      if (items.length < 2) return;
      index = (index + dir + items.length) % items.length;
      render();
    }

    if (closeBtn) closeBtn.addEventListener('click', close);
    if (prevBtn) prevBtn.addEventListener('click', function (e) { e.stopPropagation(); step(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function (e) { e.stopPropagation(); step(1); });
    box.addEventListener('click', function (e) {
      if (e.target === box) close();
    });
    img.addEventListener('click', function () { img.classList.toggle('is-zoomed'); });
    document.addEventListener('keydown', function (e) {
      if (!box.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'Tab') {
        if (!lbFocusable) return;
        if (e.shiftKey) {
          if (document.activeElement === lbFirstFocusable) {
            e.preventDefault();
            lbLastFocusable.focus();
          }
        } else {
          if (document.activeElement === lbLastFocusable) {
            e.preventDefault();
            lbFirstFocusable.focus();
          }
        }
      }
    });

    var touchX = null;
    box.addEventListener('touchstart', function (e) {
      touchX = e.changedTouches[0].clientX;
    }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 55) step(dx > 0 ? -1 : 1);
    }, { passive: true });

    return { open: open, close: close, isOpen: function () { return box.classList.contains('is-open'); } };
  })();

  /* ---------- Featured / portfolio gallery ---------- */
  (function initGallery() {
    var grid = $('#works') || $('.featured-grid');
    if (!grid) return;

    function visibleCards() {
      return $$('.work-card[data-full]', grid).filter(function (card) {
        return !card.classList.contains('is-hidden');
      });
    }

    function listFrom(cards) {
      return cards.map(function (card) {
        return {
          src: card.getAttribute('data-full'),
          title: card.getAttribute('data-title') || ''
        };
      });
    }

    grid.addEventListener('click', function (e) {
      var card = e.target.closest('.work-card[data-full]');
      if (!card || card.classList.contains('is-hidden')) return;
      var cards = visibleCards();
      var list = listFrom(cards);
      var start = cards.indexOf(card);
      if (lightbox) lightbox.open(list, start);
    });

    /* Filters (posing page) */
    var filterBar = $('#portfolio-filter');
    var countEl = $('#portfolio-count');
    if (!filterBar) return;

    function plural(n) {
      if (n % 10 === 1 && n % 100 !== 11) return 'работа';
      if ([2, 3, 4].indexOf(n % 10) !== -1 && [12, 13, 14].indexOf(n % 100) === -1) return 'работы';
      return 'работ';
    }

    function applyFilter(filter) {
      var cards = $$('.work-card', grid);
      var shown = 0;
      cards.forEach(function (card) {
        var tags = (card.getAttribute('data-tags') || '').split(/\s+/);
        var match = filter === 'all' || tags.indexOf(filter) !== -1;
        card.classList.toggle('is-hidden', !match);
        if (match) shown += 1;
      });
      if (countEl) countEl.textContent = shown + ' ' + plural(shown);
    }

    filterBar.addEventListener('click', function (e) {
      var btn = e.target.closest('.filter');
      if (!btn) return;
      $$('.filter', filterBar).forEach(function (b) {
        var active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      applyFilter(btn.getAttribute('data-filter') || 'all');
    });

    applyFilter('all');
  })();

  /* ---------- Stages player ---------- */
  (function initStages() {
    var root = $('#stages-player');
    if (!root) return;

    var frame = $('#stage-open');
    var image = $('#stage-image');
    var numEl = $('#stage-num');
    var caption = $('#stage-caption');
    var progress = $('#stage-progress');
    var prev = $('#stage-prev');
    var next = $('#stage-next');
    var dotsWrap = $('#stage-dots');
    var items = $$('.stage-item', root);
    if (!items.length || !image) return;

    var stages = items.map(function (item, i) {
      return {
        src: 'stages/' + (i + 1) + '.webp',
        title: (item.querySelector('strong') || {}).textContent || ('Этап ' + (i + 1)),
        desc: (item.querySelector('small') || {}).textContent || '',
        num: String(i + 1).padStart(2, '0')
      };
    });

    var current = 0;
    var timer = 0;
    var elapsed = 0;
    var DURATION = 7000;
    var autoplay = !reduced;
    var paused = false;

    var dots = [];
    if (dotsWrap) {
      stages.forEach(function (_, i) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'stage-dot';
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
        dot.setAttribute('aria-label', 'Этап ' + (i + 1));
        dot.addEventListener('click', function () { show(i, true); });
        dotsWrap.appendChild(dot);
        dots.push(dot);
      });
    }

    function show(i, user) {
      current = (i + stages.length) % stages.length;
      var stage = stages[current];
      frame.classList.add('is-changing');
      window.setTimeout(function () {
        image.src = stage.src;
        image.alt = 'Этап ' + (current + 1) + ': ' + stage.title;
        frame.classList.remove('is-changing');
      }, reduced ? 0 : 160);
      if (numEl) numEl.textContent = stage.num;
      if (frame) frame.setAttribute('aria-label', 'Этап ' + stage.num + ' — открыть крупнее');
      if (caption) caption.textContent = stage.title;
      items.forEach(function (item, n) { item.classList.toggle('is-active', n === current); });
      dots.forEach(function (dot, n) {
        dot.classList.toggle('is-active', n === current);
        dot.setAttribute('aria-selected', n === current ? 'true' : 'false');
      });
      if (progress) progress.style.width = '0%';
      elapsed = 0;
      if (user) restart();
    }

    function tick(ts) {
      if (!autoplay || paused) return;
      if (!last) last = ts;
      elapsed += ts - last;
      last = ts;
      if (progress) progress.style.width = Math.min(100, (elapsed / DURATION) * 100) + '%';
      if (elapsed >= DURATION) {
        elapsed = 0;
        show(current + 1, false);
      }
      timer = window.requestAnimationFrame(tick);
    }
    var last = 0;

    function restart() {
      window.cancelAnimationFrame(timer);
      elapsed = 0;
      last = 0;
      if (progress) progress.style.width = '0%';
      if (autoplay) timer = window.requestAnimationFrame(tick);
    }

    function pause() { paused = true; window.cancelAnimationFrame(timer); }
    function resume() { if (paused) { paused = false; last = 0; restart(); } }

    items.forEach(function (item, i) {
      item.addEventListener('click', function () { show(i, true); });
    });
    if (prev) prev.addEventListener('click', function () { show(current - 1, true); });
    if (next) next.addEventListener('click', function () { show(current + 1, true); });

    if (frame) {
      frame.addEventListener('click', function () {
        if (!lightbox) return;
        lightbox.open(stages.map(function (s) {
          return { src: s.src, title: s.title };
        }), current);
      });
    }

    root.addEventListener('mouseenter', pause);
    root.addEventListener('mouseleave', resume);
    root.addEventListener('focusin', pause);
    root.addEventListener('focusout', function (e) {
      if (!root.contains(e.relatedTarget)) resume();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) pause(); else resume();
    });

    show(0, false);
    restart();
  })();

  /* ---------- Texture compare ---------- */
  (function initTexture() {
    var stage = $('#texture-stage');
    var range = $('#texture-range');
    var drag = $('#texture-drag');
    var caption = $('#texture-caption');
    var buttons = $$('.texture__buttons .chip');
    if (!stage || !range) return;

    var captions = {
      metal: 'Блестящая поверхность отражает свет и окружение — образ выглядит контрастнее.',
      nonmetal: 'Матовое тело выглядит мягче и ближе к обычной коже или ткани. Металл даёт блики и глубину.'
    };

    function apply(value, fromButton) {
      var v = Math.max(0, Math.min(100, parseInt(value, 10) || 0));
      stage.style.setProperty('--pos', v + '%');
      if (fromButton) range.value = String(v);
      if (caption) caption.textContent = v >= 50 ? captions.metal : captions.nonmetal;
      buttons.forEach(function (btn) {
        var pos = parseInt(btn.getAttribute('data-pos'), 10);
        btn.classList.toggle('is-active', fromButton ? pos === v : (v >= 50 ? pos === 100 : pos === 0));
      });
      // Update ARIA for accessibility
      if (drag) {
        drag.setAttribute('aria-valuenow', String(v));
      }
    }

    range.addEventListener('input', function () { apply(range.value, false); });
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        apply(btn.getAttribute('data-pos'), true);
      });
    });

    // Full-area drag on overlay
    if (drag) {
      var dragging = false;
      var dragMethod = 'drag'; // 'drag' | 'keys' | 'click'
      function clientX(e) { return e.touches ? e.touches[0].clientX : e.clientX; }
      function start(e) {
        dragging = true;
        dragMethod = 'drag';
        drag.classList.add('is-dragging');
        drag.setPointerCapture ? drag.setPointerCapture(e.pointerId) : null;
        document.body.style.userSelect = 'none';
        // Analytics
        if (window.ym) ym(114217298, 'reachGoal', 'texture_slider_drag_start');
      }
      function move(e) {
        if (!dragging) return;
        var rect = stage.getBoundingClientRect();
        var x = clientX(e) - rect.left;
        var v = Math.max(0, Math.min(100, Math.round((x / rect.width) * 100)));
        apply(v, false);
      }
      function end() {
        dragging = false;
        drag.classList.remove('is-dragging');
        document.body.style.userSelect = '';
        if (window.ym) ym(114217298, 'reachGoal', 'texture_slider_used', { method: dragMethod, value: range.value });
      }
      drag.addEventListener('pointerdown', start);
      drag.addEventListener('pointermove', move);
      drag.addEventListener('pointerup', end);
      drag.addEventListener('pointerleave', end);
      drag.addEventListener('pointercancel', end);
      // Keyboard support
      drag.addEventListener('keydown', function (e) {
        var step = e.shiftKey ? 10 : 1;
        var v = parseInt(range.value, 10);
        if (e.key === 'ArrowLeft') { dragMethod = 'keys'; apply(v - step, false); }
        else if (e.key === 'ArrowRight') { dragMethod = 'keys'; apply(v + step, false); }
        else return;
        e.preventDefault();
      });
      // Click on track (range input) - also track
      range.addEventListener('input', function () {
        if (!dragging) {
          dragMethod = 'click';
          if (window.ym) ym(114217298, 'reachGoal', 'texture_slider_used', { method: dragMethod, value: range.value });
        }
      });
    }

    apply(range.value, false);
  })();

  /* ---------- FAQ: one open at a time ---------- */
  (function initFaq() {
    var faq = $('.faq');
    if (!faq) return;
    var details = $$('details', faq);
    details.forEach(function (item) {
      item.addEventListener('toggle', function () {
        if (!item.open) return;
        details.forEach(function (other) {
          if (other !== item) other.open = false;
        });
      });
    });
  })();

  /* =========================================================
     ORDER CALCULATOR
     ========================================================= */
  (function initOrder() {
    var form = $('#order-form');
    if (!form) return;

    var PERSON_STEP = 10;
    var SOLO_PRICE = 100;
    var PROPS_PRICE = 5;
    var PROPS_PER_PERSON = 2;
    var ROBUX_RATE = 1;
    var DRAFT_KEY = 'dylan-order-draft-v2';
    var LAST_KEY = 'dylan-order-last-v2';

    var peopleInput = $('#people_count');
    var peopleOutput = $('#people-output');
    var peopleHint = $('#people-hint');
    var propsSelect = $('#props_count');
    var propsOutput = $('#props-output');
    var propsHint = $('#props-hint');
    var propsGroup = $('#props-group');
    var propsField = $('#props');
    var resultBox = $('#result-box');
    var resultText = $('#result-text');
    var errorEl = $('#form-error');
    var copyBtn = $('#copy-order');
    var repeatBtn = $('#repeat-order');
    var nickname = $('#nickname');
    var bgDesc = $('#bg_desc');
    var poseDesc = $('#pose_desc');
    var wishes = $('#wishes');

    function currency() {
      var checked = $('input[name="currency"]:checked', form);
      return checked ? checked.value : 'rub';
    }
    function toCurrency(rub) {
      return currency() === 'robux' ? Math.round(rub * ROBUX_RATE) : Math.round(rub);
    }
    function currencyLabel() { return currency() === 'robux' ? 'R$' : '₽'; }
    function currentPeople() {
      return peopleInput ? Math.max(1, Math.min(6, parseInt(peopleInput.value, 10) || 1)) : 1;
    }
    function currentProps() {
      return propsSelect ? Math.max(0, parseInt(propsSelect.value, 10) || 0) : 0;
    }
    function basePrice(people) { return SOLO_PRICE + (people - 1) * PERSON_STEP; }
    function totalRub() { return basePrice(currentPeople()) + currentProps() * PROPS_PRICE; }

    function peopleWord(n) {
      if (n % 10 === 1 && n % 100 !== 11) return 'человек';
      return 'человек';
    }
    function propWord(n) {
      if (n % 10 === 1 && n % 100 !== 11) return 'предмет';
      if ([2, 3, 4].indexOf(n % 10) !== -1 && [12, 13, 14].indexOf(n % 100) === -1) return 'предмета';
      return 'предметов';
    }

    function renderPropsOptions(desired) {
      if (!propsSelect) return;
      var max = currentPeople() * PROPS_PER_PERSON;
      var keep = typeof desired === 'number' ? Math.min(desired, max) : Math.min(currentProps(), max);
      var label = currencyLabel();
      var html = '<option value="0">Нет (0 ' + label + ')</option>';
      for (var i = 1; i <= max; i++) {
        html += '<option value="' + i + '">' + i + ' ' + propWord(i) +
          ' (+' + toCurrency(i * PROPS_PRICE) + ' ' + label + ')</option>';
      }
      propsSelect.innerHTML = html;
      propsSelect.value = String(keep);
      if (propsOutput) propsOutput.textContent = String(keep);
      if (propsGroup) propsGroup.hidden = keep === 0;
      if (propsHint) {
        propsHint.textContent = 'Максимум ' + max + ' ' + propWord(max) +
          ' — по одному в каждую руку (+' + toCurrency(PROPS_PRICE) + ' ' + label + ' за предмет).';
      }
    }

    function updateSummary() {
      var people = currentPeople();
      var props = currentProps();
      var total = toCurrency(totalRub());
      var label = currencyLabel();
      var totalEl = $('#total_price');
      var labelEl = $('#currency_label');
      if (totalEl) totalEl.textContent = String(total);
      if (labelEl) labelEl.textContent = label;
      if (peopleOutput) peopleOutput.textContent = String(people);
      var formatEl = $('#summary-format');
      if (formatEl) formatEl.textContent = people === 1 ? 'Соло' : people === 2 ? 'Пара' : 'Группа · ' + people;
      var peopleEl = $('#summary-people');
      if (peopleEl) peopleEl.textContent = people + ' ' + peopleWord(people);
      var propsEl = $('#summary-props');
      if (propsEl) propsEl.textContent = props === 0 ? 'Нет' : props + ' ' + propWord(props);
      var prepay = Math.round(total * 0.5);
      if ($('#summary-prepay')) $('#summary-prepay').textContent = prepay + ' ' + label;
      if ($('#summary-postpay')) $('#summary-postpay').textContent = (total - prepay) + ' ' + label;
      if (peopleHint) {
        peopleHint.textContent = 'Соло — ' + toCurrency(SOLO_PRICE) + ' ' + label +
          ' · Пара — ' + toCurrency(SOLO_PRICE + PERSON_STEP) + ' ' + label +
          ' · далее +' + toCurrency(PERSON_STEP) + ' ' + label + ' за человека.';
      }
    }

    function updateAll(desiredProps) {
      renderPropsOptions(desiredProps);
      updateSummary();
    }

    /* Draft autosave */
    var saveTimer = 0;
    function collect() {
      return {
        nickname: nickname ? nickname.value : '',
        currency: currency(),
        body_type: (($('input[name="body_type"]:checked', form) || {}).value) || 'nonmetal',
        people: currentPeople(),
        props: currentProps(),
        propsText: propsField ? propsField.value : '',
        bg: bgDesc ? bgDesc.value : '',
        pose: poseDesc ? poseDesc.value : '',
        wishes: wishes ? wishes.value : ''
      };
    }
    var draftToastTimer = 0;
    var draftSavedAt = 0;
    function saveDraft() {
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(function () {
        try {
          localStorage.setItem(DRAFT_KEY, JSON.stringify(collect()));
          draftSavedAt = Date.now();
          // Show "saved" toast (debounced - only if 2s since last toast)
          window.clearTimeout(draftToastTimer);
          draftToastTimer = window.setTimeout(function () {
            if (window.showToast && Date.now() - draftSavedAt < 1000) {
              window.showToast('💾 Черновик сохранён', 'success', 2000);
            }
          }, 500);
        } catch (e) {
          if (window.showToast) window.showToast('⚠ Не удалось сохранить черновик', 'error');
        }
      }, 320);
    }
    function restoreDraft() {
      var data;
      try { data = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch (e) { data = null; }
      if (!data) return;
      if (nickname && data.nickname) nickname.value = data.nickname;
      if (bgDesc && data.bg) bgDesc.value = data.bg;
      if (poseDesc && data.pose) poseDesc.value = data.pose;
      if (wishes && data.wishes) wishes.value = data.wishes;
      if (propsField && data.propsText) propsField.value = data.propsText;
      if (data.currency) {
        var radio = $('input[name="currency"][value="' + data.currency + '"]', form);
        if (radio) radio.checked = true;
      }
      if (data.body_type) {
        var body = $('input[name="body_type"][value="' + data.body_type + '"]', form);
        if (body) body.checked = true;
      }
      if (peopleInput) peopleInput.value = String(Math.max(1, Math.min(6, parseInt(data.people, 10) || 1)));
      updateAll(parseInt(data.props, 10) || 0);
      updateCounters();
    }
    function syncRepeat() {
      if (!repeatBtn) return;
      var has = false;
      try { has = !!localStorage.getItem(LAST_KEY); } catch (e) {}
      repeatBtn.hidden = !has;
    }

    /* Validation */
    function showError(message, field) {
      if (errorEl) {
        errorEl.hidden = false;
        errorEl.textContent = message;
      }
      if (field) {
        field.classList.add('is-invalid');
        field.focus({ preventScroll: false });
      }
      var first = field || errorEl;
      if (first && first.scrollIntoView) {
        first.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      }
      if (window.showToast) window.showToast(message, 'error');
    }
    function hideError() {
      if (errorEl) { errorEl.hidden = true; errorEl.textContent = ''; }
      $$('.is-invalid', form).forEach(function (el) { el.classList.remove('is-invalid'); });
    }
    form.addEventListener('input', function (e) {
      if (e.target.classList) e.target.classList.remove('is-invalid');
      saveDraft();
    });
    form.addEventListener('change', saveDraft);

    /* Character counters */
    function updateCounters() {
      $$('.char-count').forEach(function (counter) {
        var target = document.getElementById(counter.getAttribute('data-for'));
        if (!target) return;
        var max = parseInt(target.getAttribute('maxlength'), 10) || 300;
        counter.textContent = (target.value || '').length + ' / ' + max;
        counter.classList.toggle('is-over', (target.value || '').length >= max);
      });
    }
    $$('textarea[maxlength], input[maxlength]').forEach(function (input) {
      input.addEventListener('input', updateCounters);
    });

    /* Chips */
    $$('.chip[data-fill]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var target = document.getElementById(chip.getAttribute('data-fill'));
        if (!target) return;
        var value = chip.getAttribute('data-value') || '';
        target.value = value;
        target.classList.remove('is-invalid');
        // Если выбрано "На ваше усмотрение" — скрываем только textarea/input и кнопку референса
        var wrapper = target.closest('.field');
        var chipsWrap = wrapper ? wrapper.querySelector('.chips') : null;
        var refChip = chipsWrap ? chipsWrap.querySelector('.chip[data-ref]') : null;
        if (value === 'На ваше усмотрение') {
          target.setAttribute('readonly', 'readonly');
          target.dataset.autoFilled = 'true';
          target.style.display = 'none';
          if (refChip) refChip.style.display = 'none';
        } else {
          target.removeAttribute('readonly');
          target.dataset.autoFilled = 'false';
          target.style.display = '';
          if (refChip) refChip.style.display = '';
        }
        updateCounters();
        saveDraft();
        target.focus();
      });
    });

    /* Reference modal */
    var refModal = $('#refmodal');
    var refInput = $('#refmodal-input');
    var refError = $('#refmodal-error');
    var refTarget = null;
    var refLastFocus = null;

    function openRef(targetId) {
      if (!refModal) return;
      refTarget = document.getElementById(targetId);
      refLastFocus = document.activeElement;
      if (refInput) refInput.value = '';
      if (refError) refError.textContent = '';
      refModal.classList.add('is-open');
      refModal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('no-scroll');
      // Focus trap: store focusable elements
      refFocusable = refModal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      window.setTimeout(function () { if (refInput) refInput.focus(); }, 80);
    }
    function closeRef() {
      if (!refModal) return;
      refModal.classList.remove('is-open');
      refModal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('no-scroll');
      refFocusable = null;
      if (refLastFocus && refLastFocus.focus) refLastFocus.focus();
    }

    // Focus trap for ref modal
    var refFocusable = null;
    var refFirstFocusable = null;
    var refLastFocusable = null;
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || !refModal || !refModal.classList.contains('is-open')) return;
      if (!refFocusable) return;
      refFirstFocusable = refFocusable[0];
      refLastFocusable = refFocusable[refFocusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === refFirstFocusable) {
          e.preventDefault();
          refLastFocusable.focus();
        }
      } else {
        if (document.activeElement === refLastFocusable) {
          e.preventDefault();
          refFirstFocusable.focus();
        }
      }
    });
    function addRef() {
      if (!refInput || !refTarget) return;
      var value = refInput.value.trim();
      if (!value) {
        if (refError) refError.textContent = 'Вставьте ссылку.';
        return;
      }
      if (/\s/.test(value) || value.indexOf('.') === -1) {
        if (refError) refError.textContent = 'Это не похоже на ссылку. Вставьте адрес вида https://...';
        return;
      }
      if (value.indexOf('://') === -1) value = 'https://' + value;
      var current = refTarget.value.trim();
      refTarget.value = current ? current + '\n' + value : value;
      refTarget.classList.remove('is-invalid');
      updateCounters();
      saveDraft();
      closeRef();
      toast('Ссылка добавлена');
    }

    $$('.chip[data-ref]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        openRef(chip.getAttribute('data-ref'));
      });
    });
    if (refModal) {
      refModal.addEventListener('click', function (e) {
        if (e.target === refModal) closeRef();
      });
      var applyBtn = $('#refmodal-apply');
      var cancelBtn = $('#refmodal-cancel');
      if (applyBtn) applyBtn.addEventListener('click', addRef);
      if (cancelBtn) cancelBtn.addEventListener('click', closeRef);
      if (refInput) {
        refInput.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') { e.preventDefault(); addRef(); }
        });
      }
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && refModal.classList.contains('is-open')) closeRef();
      });
    }

    /* Generate order */
    function generate() {
      hideError();
      var nick = nickname ? nickname.value.trim() : '';
      var people = currentPeople();
      var body = (($('input[name="body_type"]:checked', form) || {}).value) || 'nonmetal';
      var bg = bgDesc ? bgDesc.value.trim() : '';
      var pose = poseDesc ? poseDesc.value.trim() : '';
      var propsCount = currentProps();
      var props = propsField ? propsField.value.trim() : '';
      var extra = wishes ? wishes.value.trim() : '';

      if (!nick) return showError('Укажите ник или ссылку на профиль Roblox.', nickname);
      // Поля с "На ваше усмотрение" считаются заполненными
      var bgAuto = bgDesc && bgDesc.dataset.autoFilled === 'true';
      var poseAuto = poseDesc && poseDesc.dataset.autoFilled === 'true';
      var propsAuto = propsField && propsField.dataset.autoFilled === 'true';
      if (!bg && !bgAuto) return showError('Опишите идею фона — или нажмите «На ваше усмотрение».', bgDesc);
      if (!pose && !poseAuto) return showError('Опишите идею позы — или нажмите «На ваше усмотрение».', poseDesc);
      if (propsCount > 0 && !props && !propsAuto) return showError('Укажите, какие предметы в руках.', propsField);

      var isRobux = currency() === 'robux';
      var total = toCurrency(totalRub());
      var label = isRobux ? 'R$ (Robux)' : '₽';

      var text = '';
      text += 'Привет! Хочу сделать заказ.\n\n';
      text += 'Ник: ' + nick + '\n';
      text += 'Количество человек: ' + people + '\n';
      text += 'Тело: ' + (body === 'metallic' ? 'Металлическое' : 'Неметаллическое') + '\n';
      text += 'Идея фона: ' + bg + '\n';
      text += 'Идея позы: ' + pose + '\n';
      text += 'Предметов в руках: ' + propsCount + '\n';
      if (propsCount > 0 && props) text += 'Какие предметы: ' + props + '\n';
      if (extra) text += 'Дополнительно: ' + extra + '\n';
      text += 'Срок выполнения: около недели\n';

      var prepay = Math.round(total * 0.5);
      var postpay = total - prepay;
      text += '\nПримерная стоимость: ' + total + ' ' + label + '\n';
      if (isRobux) text += 'Способ оплаты: Robux — прямой перевод через Roblox Plus\n';
      text += '\nУсловия оплаты (50/50):\n';
      text += '1. Предоплата: ' + prepay + ' ' + label + '\n';
      text += '2. Остаток: ' + postpay + ' ' + label + ' — после показа черновика в низком качестве.';

      if (resultText) resultText.textContent = text;
      if (resultBox) {
        resultBox.hidden = false;
        resultBox.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      }
      try {
        var snapshot = collect();
        snapshot.date = new Date().toISOString();
        localStorage.setItem(LAST_KEY, JSON.stringify(snapshot));
        localStorage.removeItem(DRAFT_KEY);
      } catch (e) {}
      if (repeatBtn) repeatBtn.hidden = true;
      if (window.showToast) window.showToast('✓ Заявка готова — скопируйте текст', 'success');
    }

    function copy(text, button) {
      function done() {
        if (button) {
          var original = button.textContent;
          button.textContent = 'Скопировано ✓';
          window.setTimeout(function () { button.textContent = original; }, 2200);
        }
        if (window.showToast) window.showToast('✓ Текст скопирован в буфер обмена', 'success');
        // Offer to open TikTok
        if (window.showToast && navigator.share) {
          // Web Share API available - could add share action
        }
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done).catch(fallback);
      } else {
        fallback();
      }
      function fallback() {
        var area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.focus();
        area.select();
        try { document.execCommand('copy'); done(); } catch (e) {}
        document.body.removeChild(area);
      }
    }

    /* Buttons */
    if (peopleInput) {
      peopleInput.addEventListener('input', function () {
        updateAll(Math.min(currentProps(), currentPeople() * PROPS_PER_PERSON));
        saveDraft();
      });
    }
    $$('input[name="currency"]', form).forEach(function (radio) {
      radio.addEventListener('change', function () {
        updateAll(currentProps());
        saveDraft();
      });
    });
    if (propsSelect) {
      propsSelect.addEventListener('change', function () {
        if (propsOutput) propsOutput.textContent = String(currentProps());
        if (propsGroup) propsGroup.hidden = currentProps() === 0;
        updateSummary();
        saveDraft();
      });
    }

    var generateBtn = $('#generate');
    if (generateBtn) generateBtn.addEventListener('click', generate);

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        if (resultText && resultText.textContent) copy(resultText.textContent, copyBtn);
      });
    }

    if (repeatBtn) {
      repeatBtn.addEventListener('click', function () {
        var data;
        try { data = JSON.parse(localStorage.getItem(LAST_KEY) || 'null'); } catch (e) { data = null; }
        if (!data) return;
        try { localStorage.setItem(DRAFT_KEY, JSON.stringify(data)); } catch (e) {}
        restoreDraft();
        toast('Последний заказ восстановлен');
      });
    }

    var clearBtn = $('#clear-form');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        form.reset();
        if (propsField) propsField.value = '';
        try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
        if (resultBox) resultBox.hidden = true;
        if (errorEl) errorEl.hidden = true;
        updateAll(0);
        updateCounters();
        toast('Форма очищена');
      });
    }

    form.addEventListener('submit', function (e) { e.preventDefault(); });

    /* Mobile order bar */
    (function initMobileBar() {
      var bar = $('#mobile-order');
      var orderSection = $('#order');
      if (!bar) return;
      var orderVisible = false;
      if ('IntersectionObserver' in window && orderSection) {
        var io = new IntersectionObserver(function (entries) {
          orderVisible = entries[0].isIntersecting;
          if (orderVisible) bar.classList.remove('is-visible');
        }, { threshold: 0.12 });
        io.observe(orderSection);
      }
      var ticking = false;
      window.addEventListener('scroll', function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(function () {
          var show = (window.scrollY || 0) > 620 && !orderVisible;
          bar.classList.toggle('is-visible', show);
          ticking = false;
        });
      }, { passive: true });
    })();

    /* Init */
    restoreDraft();
    updateAll();
    updateCounters();
    syncRepeat();
  })();
})();
