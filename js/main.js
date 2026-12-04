/* =========================================================
   Dylan.Posing — redesign
   ========================================================= */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---------- Год ---------- */
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Шапка, прогресс, активный раздел ---------- */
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
        var ratio = max > 0 ? Math.min(1, y / max) : 0;
        progress.style.transform = 'scaleX(' + ratio + ')';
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

      ['top', 'portfolio', 'stages', 'textures', 'pricing', 'addons', 'process', 'policy', 'faq', 'order'].forEach(function (id) {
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
    var items = $$('.section-head, .portfolio-bar, .works, .stages, .texture, .pricing, .pay-note, .addons, .timeline, .policy, .faq, .order, .result');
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

  /* ---------- Портфолио ---------- */
  var PORTFOLIO_FOLDER = 'portfolio/';
  var PORTFOLIO_SMALL = PORTFOLIO_FOLDER + 'sm/';
  var PORTFOLIO_FALLBACK = [
    { file: '10.webp', tags: ['pair', 'metal'] },
    { file: '9.webp', tags: ['single', 'metal'] },
    { file: '8.webp', tags: ['single'] },
    { file: '7.webp', tags: ['single'] },
    { file: '6.webp', tags: ['pair'] },
    { file: '5.webp', tags: ['single'] },
    { file: '4.webp', tags: ['pair'] },
    { file: '3.webp', tags: ['single'] },
    { file: '2.webp', tags: ['single'] },
    { file: '1.webp', tags: ['single'] }
  ];

  var worksEl = $('#works');
  var countEl = $('#portfolio-count');
  var loadMoreEl = $('#portfolio-loadmore');
  var loadMoreBtn = $('#load-more-btn');
  var shownCountEl = $('#shown-count');
  var totalCountEl = $('#total-count');
  var toggleBtn = $('#portfolio-toggle');
  var allWorks = [];
  var visibleWorks = [];
  var displayedWorks = [];
  var activeFilter = 'all';
  var worksPerPage = 10;
  var isCollapsed = false;

  function imageUrl(file, full) {
    var useSmall = !full || (window.matchMedia('(max-width: 720px)').matches);
    return (useSmall ? PORTFOLIO_SMALL : PORTFOLIO_FOLDER) + file.replace(/\.jpe?g$/i, '.webp');
  }

  function imageSrcset(file) {
    var name = file.replace(/\.jpe?g$/i, '.webp');
    return PORTFOLIO_SMALL + name + ' 600w, ' + PORTFOLIO_FOLDER + name + ' 1200w';
  }

  function tagLabel(tag) {
    if (tag === 'pair') return 'Пара';
    if (tag === 'single') return 'Соло';
    if (tag === 'metal') return 'Металл';
    return 'Работа';
  }

  function tagClass(tag) {
    if (tag === 'pair') return 'work__tag--pair';
    if (tag === 'single') return 'work__tag--single';
    if (tag === 'metal') return 'work__tag--metal';
    return '';
  }

  function renderTags(tags) {
    return tags.map(function (tag) {
      return '<span class="work__tag ' + tagClass(tag) + '">' + tagLabel(tag) + '</span>';
    }).join('');
  }

  function createWorkCard(work, index) {
    var card = document.createElement('button');
    card.type = 'button';
    card.className = 'work';
    card.dataset.index = index;
    card.setAttribute('aria-label', 'Открыть работу ' + (index + 1) + ' крупнее');

    var img = document.createElement('img');
    var featured = index === 0 && window.matchMedia('(min-width: 481px)').matches;
    img.src = imageUrl(work.file, featured);
    img.srcset = imageSrcset(work.file);
    img.sizes = featured
      ? '(max-width: 720px) 100vw, 900px'
      : '(max-width: 720px) 50vw, 420px';
    img.alt = 'Работа Dylan.Posing — ' + work.tags.map(tagLabel).join(', ').toLowerCase();
    img.loading = index < 3 ? 'eager' : 'lazy';
    img.decoding = 'async';
    img.draggable = false;

    var tagsWrap = document.createElement('div');
    tagsWrap.className = 'work__tags';
    tagsWrap.innerHTML = renderTags(work.tags);

    var overlay = document.createElement('span');
    overlay.className = 'work__overlay';

    var meta = document.createElement('span');
    meta.className = 'work__meta';
    var action = document.createElement('span');
    action.textContent = 'Смотреть ↗';
    meta.appendChild(action);
    overlay.appendChild(meta);

    var num = document.createElement('span');
    num.className = 'work__num';
    num.textContent = (index + 1 < 10 ? '0' : '') + (index + 1);

    card.appendChild(img);
    card.appendChild(tagsWrap);
    card.appendChild(overlay);
    card.appendChild(num);

    card.addEventListener('click', function () { openLightbox(index); });

    return card;
  }

  function renderWorks(works, append) {
    if (!worksEl) return;
    if (!append) worksEl.innerHTML = '';
    displayedWorks = works.slice();

    works.forEach(function (work, i) {
      var card = createWorkCard(work, work.originalIndex);
      worksEl.appendChild(card);
    });

    updateCounters();
    updateLoadMoreVisibility();
  }

  function updateCounters() {
    if (countEl) {
      var total = visibleWorks.length;
      var shown = displayedWorks.length;
      countEl.textContent = total + ' ' + (total === 1 ? 'работа' : total < 5 ? 'работы' : 'работ');
    }
    if (shownCountEl) shownCountEl.textContent = displayedWorks.length;
    if (totalCountEl) totalCountEl.textContent = visibleWorks.length;
  }

  function updateLoadMoreVisibility() {
    if (!loadMoreEl || !loadMoreBtn) return;
    var hasMore = displayedWorks.length < visibleWorks.length;
    loadMoreEl.hidden = !hasMore;
    loadMoreBtn.disabled = !hasMore;
  }

  function applyFilter(filter) {
    activeFilter = filter || 'all';
    visibleWorks = allWorks.filter(function (work) {
      if (activeFilter === 'all') return true;
      return work.tags.includes(activeFilter);
    });
    displayedWorks = visibleWorks.slice(0, worksPerPage);
    renderWorks(displayedWorks, false);
    if (worksEl) {
      worksEl.classList.remove('is-filtering');
      void worksEl.offsetWidth;
      worksEl.classList.add('is-filtering');
    }
  }

  function loadMore() {
    var next = displayedWorks.length + worksPerPage;
    var moreWorks = visibleWorks.slice(displayedWorks.length, next);
    if (!moreWorks.length) return;
    displayedWorks = displayedWorks.concat(moreWorks);
    renderWorks(moreWorks, true);
  }

  function togglePortfolio() {
    isCollapsed = !isCollapsed;
    var worksSection = document.querySelector('#portfolio .works');
    var loadMoreSection = document.querySelector('#portfolio-loadmore');
    if (!worksSection) return;

    if (isCollapsed) {
      worksSection.style.display = 'none';
      if (loadMoreSection) loadMoreSection.style.display = 'none';
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.querySelector('.toggle-icon').textContent = '▶';
      toggleBtn.querySelector('.toggle-text').textContent = 'Показать портфолио';
    } else {
      worksSection.style.display = '';
      if (loadMoreSection) loadMoreSection.style.display = '';
      toggleBtn.setAttribute('aria-expanded', 'true');
      toggleBtn.querySelector('.toggle-icon').textContent = '▼';
      toggleBtn.querySelector('.toggle-text').textContent = 'Скрыть портфолио';
    }
  }

  (function initFilters() {
    var box = $('#portfolio-filter');
    if (!box) return;
    var buttons = $$('.filter', box);
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.classList.contains('is-active')) return;
        buttons.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        applyFilter(btn.getAttribute('data-filter'));
      });
    });
  })();

  if (toggleBtn) {
    toggleBtn.addEventListener('click', togglePortfolio);
  }

  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', function () {
      loadMoreBtn.classList.add('is-loading');
      loadMoreBtn.querySelector('.loadmore-text').textContent = 'Загрузка...';
      setTimeout(function () {
        loadMore();
        loadMoreBtn.classList.remove('is-loading');
        loadMoreBtn.querySelector('.loadmore-text').textContent = 'Загрузить ещё';
      }, 300);
    });
  }

  if (worksEl) {
    var gallery = Array.isArray(window.DYLAN_GALLERY) ? window.DYLAN_GALLERY : PORTFOLIO_FALLBACK;
    allWorks = gallery.map(function (item, i) {
      if (typeof item === 'string') {
        return { file: item.replace(/\.jpe?g$/i, '.webp'), tags: ['single'], originalIndex: i };
      }
      return { file: item.file, tags: item.tags || ['single'], originalIndex: i };
    });
    if (!allWorks.length) {
      allWorks = PORTFOLIO_FALLBACK.map(function (item, i) {
        return { file: item.file, tags: item.tags || ['single'], originalIndex: i };
      });
    }
    applyFilter('all');
  }

  /* ---------- Лайтбокс ---------- */
  var lightbox = $('#lightbox');
  var lightboxImg = $('#lightbox-img');
  var lightboxCounter = $('#lightbox-counter');
  var lightboxFiles = [];
  var lightboxIndex = 0;
  var lightboxMode = 'portfolio';
  var STAGE_SRC = ['stages/1.webp', 'stages/2.webp', 'stages/3.webp', 'stages/4.webp'];

  // Zoom/pan state
  var scale = 1;
  var translateX = 0;
  var translateY = 0;
  var isPanning = false;
  var panStartX = 0;
  var panStartY = 0;
  var lastTouchDist = 0;
  var lastTouchCenter = { x: 0, y: 0 };
  var lastTapTime = 0;

  // Preload cache
  var preloadCache = {};

  function openLightbox(index) {
    if (!lightbox || !lightboxImg) return;
    var work = displayedWorks[index];
    if (!work) return;
    lightboxFiles = displayedWorks.map(function (w) { return w.file; });
    lightboxMode = 'portfolio';
    lightboxIndex = displayedWorks.indexOf(work);
    resetZoom();
    showSlide();
    preloadAdjacent();
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('has-lightbox');
  }

  function openStageLightbox(index) {
    if (!lightbox || !lightboxImg) return;
    lightboxFiles = STAGE_SRC.slice();
    lightboxMode = 'stages';
    lightboxIndex = index;
    resetZoom();
    showSlide();
    preloadAdjacent();
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('has-lightbox');
  }

  function resetZoom() {
    scale = 1;
    translateX = 0;
    translateY = 0;
    applyTransform();
    lightbox.classList.remove('is-zoomed');
  }

  function applyTransform() {
    if (!lightboxImg) return;
    lightboxImg.style.transform = 'translate(' + translateX + 'px, ' + translateY + 'px) scale(' + scale + ')';
  }

  function clampPan() {
    if (!lightboxImg || scale <= 1) {
      translateX = 0;
      translateY = 0;
      return;
    }
    var frame = $('.lightbox__frame', lightbox);
    if (!frame) return;
    var frameRect = frame.getBoundingClientRect();
    var imgRect = lightboxImg.getBoundingClientRect();
    var maxX = (imgRect.width * scale - frameRect.width) / 2;
    var maxY = (imgRect.height * scale - frameRect.height) / 2;
    translateX = Math.max(-maxX, Math.min(maxX, translateX));
    translateY = Math.max(-maxY, Math.min(maxY, translateY));
  }

  function showSlide() {
    if (!lightboxImg || !lightboxFiles.length) return;
    resetZoom();
    var file = lightboxFiles[lightboxIndex];
    lightboxImg.src = lightboxMode === 'stages' ? file : imageUrl(file, true);
    lightboxImg.alt = lightboxMode === 'stages'
      ? 'Этап разработки ' + (lightboxIndex + 1)
      : 'Работа Dylan.Posing';
    if (lightboxCounter) {
      lightboxCounter.textContent = (lightboxIndex + 1) + ' / ' + lightboxFiles.length;
    }
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('has-lightbox');
    resetZoom();
  }

  function stepLightbox(dir) {
    if (!lightboxFiles.length) return;
    lightboxIndex = (lightboxIndex + dir + lightboxFiles.length) % lightboxFiles.length;
    showSlide();
    preloadAdjacent();
  }

  function preloadAdjacent() {
    if (!lightboxFiles.length) return;
    var prevIdx = (lightboxIndex - 1 + lightboxFiles.length) % lightboxFiles.length;
    var nextIdx = (lightboxIndex + 1) % lightboxFiles.length;
    [prevIdx, nextIdx].forEach(function (idx) {
      var file = lightboxFiles[idx];
      var url = lightboxMode === 'stages' ? file : imageUrl(file, true);
      if (!preloadCache[url]) {
        var img = new Image();
        img.src = url;
        preloadCache[url] = img;
      }
    });
  }

  // --- Wheel zoom ---
  function handleWheel(e) {
    if (!lightbox.classList.contains('is-open')) return;
    if (e.target.closest('.lightbox__nav') || e.target.closest('.lightbox__close')) return;

    e.preventDefault();
    var rect = lightboxImg.getBoundingClientRect();
    var mouseX = e.clientX - rect.left - rect.width / 2;
    var mouseY = e.clientY - rect.top - rect.height / 2;

    var zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
    var newScale = Math.max(1, Math.min(5, scale * zoomFactor));

    if (newScale !== scale) {
      var scaleRatio = newScale / scale;
      translateX = translateX * scaleRatio + mouseX * (1 - scaleRatio);
      translateY = translateY * scaleRatio + mouseY * (1 - scaleRatio);
      scale = newScale;
      clampPan();
      applyTransform();
      lightbox.classList.toggle('is-zoomed', scale > 1);
    }
  }

  // --- Pointer events for pan ---
  function onPointerDown(e) {
    if (!lightbox.classList.contains('is-open') || scale <= 1) return;
    if (e.target.closest('.lightbox__nav') || e.target.closest('.lightbox__close')) return;
    if (e.button !== 0 && e.pointerType !== 'touch') return;

    isPanning = true;
    panStartX = e.clientX - translateX;
    panStartY = e.clientY - translateY;
    lightboxImg.style.cursor = 'grabbing';
    lightboxImg.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e) {
    if (!isPanning) return;
    translateX = e.clientX - panStartX;
    translateY = e.clientY - panStartY;
    clampPan();
    applyTransform();
  }

  function onPointerUp(e) {
    if (!isPanning) return;
    isPanning = false;
    lightboxImg.style.cursor = scale > 1 ? 'grab' : 'default';
  }

  // --- Touch: pinch zoom + swipe ---
  function onTouchStart(e) {
    if (!lightbox.classList.contains('is-open')) return;
    if (e.target.closest('.lightbox__nav') || e.target.closest('.lightbox__close')) return;

    if (e.touches.length === 1) {
      // Single touch: could be pan or swipe
      panStartX = e.touches[0].clientX - translateX;
      panStartY = e.touches[0].clientY - translateY;
      if (scale > 1) {
        isPanning = true;
        lightboxImg.style.cursor = 'grabbing';
      }
      // Double-tap detection
      var now = Date.now();
      if (now - lastTapTime < 300) {
        e.preventDefault();
        toggleZoomAt(e.touches[0].clientX, e.touches[0].clientY);
      }
      lastTapTime = now;
    } else if (e.touches.length === 2) {
      // Pinch zoom
      isPanning = false;
      lastTouchDist = getTouchDistance(e.touches[0], e.touches[1]);
      lastTouchCenter = getTouchCenter(e.touches[0], e.touches[1]);
    }
  }

  function onTouchMove(e) {
    if (!lightbox.classList.contains('is-open')) return;

    if (e.touches.length === 1 && isPanning && scale > 1) {
      e.preventDefault();
      translateX = e.touches[0].clientX - panStartX;
      translateY = e.touches[0].clientY - panStartY;
      clampPan();
      applyTransform();
    } else if (e.touches.length === 2) {
      e.preventDefault();
      var dist = getTouchDistance(e.touches[0], e.touches[1]);
      var center = getTouchCenter(e.touches[0], e.touches[1]);

      if (lastTouchDist > 0) {
        var zoomFactor = dist / lastTouchDist;
        var newScale = Math.max(1, Math.min(5, scale * zoomFactor));

        if (newScale !== scale) {
          var scaleRatio = newScale / scale;
          var rect = lightboxImg.getBoundingClientRect();
          var centerX = center.x - rect.left - rect.width / 2;
          var centerY = center.y - rect.top - rect.height / 2;
          translateX = translateX * scaleRatio + centerX * (1 - scaleRatio);
          translateY = translateY * scaleRatio + centerY * (1 - scaleRatio);
          scale = newScale;
          clampPan();
          applyTransform();
          lightbox.classList.toggle('is-zoomed', scale > 1);
        }
      }
      lastTouchDist = dist;
      lastTouchCenter = center;
    }
  }

  function onTouchEnd(e) {
    if (!lightbox.classList.contains('is-open')) return;

    if (e.touches.length < 2) {
      lastTouchDist = 0;
    }
    if (!isPanning) return;
    isPanning = false;
    lightboxImg.style.cursor = scale > 1 ? 'grab' : 'default';

    // Swipe to navigate (only when not zoomed)
    if (scale <= 1 && !isPanning) {
      var dx = e.changedTouches[0].clientX - panStartX;
      var dy = e.changedTouches[0].clientY - panStartY;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 50) {
        stepLightbox(dx > 0 ? -1 : 1);
      }
    }
  }

  function getTouchDistance(t1, t2) {
    var dx = t2.clientX - t1.clientX;
    var dy = t2.clientY - t1.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function getTouchCenter(t1, t2) {
    return { x: (t1.clientX + t2.clientX) / 2, y: (t1.clientY + t2.clientY) / 2 };
  }

  function toggleZoomAt(clientX, clientY) {
    if (scale > 1) {
      resetZoom();
    } else {
      var rect = lightboxImg.getBoundingClientRect();
      var mouseX = clientX - rect.left - rect.width / 2;
      var mouseY = clientY - rect.top - rect.height / 2;
      scale = 2.5;
      translateX = -mouseX * (scale - 1);
      translateY = -mouseY * (scale - 1);
      clampPan();
      applyTransform();
      lightbox.classList.add('is-zoomed');
    }
  }

  // --- Keyboard navigation ---
  function onKeyDown(e) {
    if (!lightbox || !lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
    if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      scale = Math.min(5, scale * 1.2);
      clampPan();
      applyTransform();
      lightbox.classList.add('is-zoomed');
    }
    if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      scale = Math.max(1, scale / 1.2);
      clampPan();
      applyTransform();
      lightbox.classList.toggle('is-zoomed', scale > 1);
    }
    if (e.key === '0') {
      e.preventDefault();
      resetZoom();
    }
    // Pan with arrows when zoomed
    if (scale > 1) {
      var step = 30;
      if (e.key === 'ArrowUp') { e.preventDefault(); translateY += step; }
      if (e.key === 'ArrowDown') { e.preventDefault(); translateY -= step; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); translateX += step; }
      if (e.key === 'ArrowRight') { e.preventDefault(); translateX -= step; }
      clampPan();
      applyTransform();
    }
  }

  // --- Init ---
  if (lightbox) {
    $('.lightbox__close', lightbox).addEventListener('click', closeLightbox);
    $('.lightbox__nav--prev', lightbox).addEventListener('click', function () { stepLightbox(-1); });
    $('.lightbox__nav--next', lightbox).addEventListener('click', function () { stepLightbox(1); });

    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });

    // Wheel zoom
    lightbox.addEventListener('wheel', handleWheel, { passive: false });

    // Pointer events for pan
    lightboxImg.addEventListener('pointerdown', onPointerDown);
    lightboxImg.addEventListener('pointermove', onPointerMove);
    lightboxImg.addEventListener('pointerup', onPointerUp);
    lightboxImg.addEventListener('pointerleave', onPointerUp);
    lightboxImg.addEventListener('pointercancel', onPointerUp);

    // Touch events
    lightbox.addEventListener('touchstart', onTouchStart, { passive: false });
    lightbox.addEventListener('touchmove', onTouchMove, { passive: false });
    lightbox.addEventListener('touchend', onTouchEnd, { passive: true });

    // Keyboard
    document.addEventListener('keydown', onKeyDown, true);

    // Cursor style
    lightboxImg.style.cursor = 'zoom-in';
    lightboxImg.style.touchAction = 'none';
  }

  /* ---------- Этапы ---------- */
  (function initStages() {
    var image = $('#stage-image');
    var num = $('#stage-num');
    var caption = $('#stage-caption');
    var progress = $('#stage-progress');
    var items = $$('.stage-item');
    var frame = $('#stage-open');
    if (!image || !items.length) return;

    var stages = [
      { file: 'stages/1.webp', caption: 'Настройка персонажа' },
      { file: 'stages/2.webp', caption: 'Настройка позы' },
      { file: 'stages/3.webp', caption: 'Освещение и материал на теле' },
      { file: 'stages/4.webp', caption: 'Итог' }
    ];
    var current = 0;

    stages.forEach(function (stage) {
      var preload = new Image();
      preload.src = stage.file;
    });

    function setStage(index) {
      current = (index + stages.length) % stages.length;
      var stage = stages[current];

      items.forEach(function (item, i) {
        var active = i === current;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-current', active ? 'true' : 'false');
      });

      if (frame) frame.classList.add('is-changing');
      window.setTimeout(function () {
        image.src = stage.file;
        image.alt = 'Этап ' + (current + 1) + ': ' + stage.caption;
        if (num) num.textContent = '0' + (current + 1);
        if (caption) caption.textContent = stage.caption;
        if (progress) progress.style.width = ((current + 1) / stages.length * 100) + '%';
        if (frame) frame.classList.remove('is-changing');
      }, reduced ? 0 : 180);
    }

    items.forEach(function (item) {
      item.addEventListener('click', function () {
        setStage(parseInt(item.getAttribute('data-index'), 10) || 0);
      });
    });

    var prev = $('#stage-prev');
    var next = $('#stage-next');
    if (prev) prev.addEventListener('click', function () { setStage(current - 1); });
    if (next) next.addEventListener('click', function () { setStage(current + 1); });

    if (frame) {
      frame.addEventListener('click', function () { openStageLightbox(current); });
      frame.addEventListener('keydown', function (e) {
        if (lightbox && lightbox.classList.contains('is-open')) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); setStage(current - 1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); setStage(current + 1); }
      });
    }

    setStage(0);
  })();

  /* ---------- Текстуры ---------- */
  (function initTexture() {
    var stage = $('#texture-stage');
    var range = $('#texture-range');
    var caption = $('#texture-caption');
    if (!stage || !range) return;

    var captions = {
      metal: 'Блестящая поверхность, отражает свет и окружение.',
      matte: 'Матовое покрытие без бликов, как обычная кожа или ткань.'
    };
    var tagLeft = $('.texture__tag--left');
    var tagRight = $('.texture__tag--right');

    function update(value) {
      var pos = Math.max(0, Math.min(100, Number(value) || 0));
      stage.style.setProperty('--pos', pos + '%');
      if (caption) caption.textContent = pos >= 50 ? captions.metal : captions.matte;
      if (tagLeft) tagLeft.style.opacity = pos > 6 ? '1' : '0';
      if (tagRight) tagRight.style.opacity = pos < 94 ? '1' : '0';
    }

    range.addEventListener('input', function () { update(range.value); });
    update(range.value);

    $$('.texture-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        range.value = btn.getAttribute('data-pos');
        update(range.value);
      });
    });

    // --- Drag по всей площади стадии (stage + range) ---
    var isDragging = false;

    function startDrag(e, target) {
      if (e.button !== undefined && e.button !== 0) return;
      isDragging = true;
      target.classList.add('is-dragging');
      if (target.setPointerCapture) {
        try { target.setPointerCapture(e.pointerId); } catch (err) {}
      }
      var rect = stage.getBoundingClientRect();
      var pos = (e.clientX - rect.left) / rect.width * 100;
      range.value = String(Math.round(Math.max(0, Math.min(100, pos))));
      update(range.value);
      e.preventDefault();
    }

    function moveDrag(e) {
      if (!isDragging) return;
      var rect = stage.getBoundingClientRect();
      var pos = (e.clientX - rect.left) / rect.width * 100;
      range.value = String(Math.round(Math.max(0, Math.min(100, pos))));
      update(range.value);
    }

    function endDrag() {
      isDragging = false;
      stage.classList.remove('is-dragging');
      range.classList.remove('is-dragging');
    }

    stage.addEventListener('pointerdown', function (e) { startDrag(e, stage); });
    stage.addEventListener('pointermove', moveDrag);
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('lostpointercapture', endDrag);

  })();

  /* ---------- Заказ ---------- */
  var PROPS_PER_PERSON = 2;
  var PROPS_PRICE = 3;
  var SOLO_PRICE = 50;
  var PERSON_STEP = 10;
  var ROBUX_RATE = 1;
  var STORAGE_KEY = 'dylanOrderData_v2';
  var LAST_ORDER_KEY = 'dylanLastOrder_v1';

  var form = $('#order-form');
  var peopleInput = $('#people_count');
  var propsSelect = $('#props_count');
  var propsGroup = $('#props-group');
  var resultBox = $('#result-box');
  var resultText = $('#result-text');
  var formError = $('#form-error');

  function currency() {
    var el = form ? $('input[name="currency"]:checked', form) : null;
    return el ? el.value : 'rub';
  }

  function toCurrency(rub) {
    return currency() === 'robux' ? Math.round(rub * ROBUX_RATE) : Math.round(rub);
  }

  function currencyLabel() {
    return currency() === 'robux' ? 'R$' : '₽';
  }

  function peopleWord(n) {
    var last = n % 10;
    var lastTwo = n % 100;
    if (last === 1 && lastTwo !== 11) return 'человек';
    if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return 'человека';
    return 'человек';
  }

  function propWord(n) {
    var last = n % 10;
    var lastTwo = n % 100;
    if (last === 1 && lastTwo !== 11) return 'предмет';
    if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return 'предмета';
    return 'предметов';
  }

  function basePrice(people) {
    return SOLO_PRICE + (people - 1) * PERSON_STEP;
  }

  function currentPeople() {
    return peopleInput ? Math.max(1, Math.min(6, parseInt(peopleInput.value, 10) || 1)) : 1;
  }

  function currentProps() {
    return propsSelect ? parseInt(propsSelect.value, 10) || 0 : 0;
  }

  function totalRub() {
    return basePrice(currentPeople()) + currentProps() * PROPS_PRICE;
  }

  function renderPropsOptions(desired) {
    if (!propsSelect) return;
    var max = currentPeople() * PROPS_PER_PERSON;
    var keep = typeof desired === 'number' ? desired : currentProps();
    keep = Math.max(0, Math.min(max, keep));

    var html = '<option value="0">Нет (0 ' + currencyLabel() + ')</option>';
    for (var i = 1; i <= max; i++) {
      html += '<option value="' + i + '">' + i + ' ' + propWord(i) + ' (+' + toCurrency(i * PROPS_PRICE) + ' ' + currencyLabel() + ')</option>';
    }
    propsSelect.innerHTML = html;
    propsSelect.value = String(keep);

    var output = $('#props-output');
    if (output) output.textContent = String(keep);

    if (propsGroup) propsGroup.hidden = keep === 0;

    var hint = $('#props-hint');
    if (hint) {
      hint.textContent = 'Максимум 2 предмета на человека — всего до ' + max + ' ' +
        (max === 1 ? 'предмета' : 'предметов') + ' (+' + toCurrency(max * PROPS_PRICE) + ' ' + currencyLabel() + ').';
    }
  }

  function updateSummary() {
    var people = currentPeople();
    var props = currentProps();
    var base = basePrice(people);
    var total = base + props * PROPS_PRICE;
    var shown = toCurrency(total);
    var label = currencyLabel();

    var totalEl = $('#total_price');
    var labelEl = $('#currency_label');
    if (totalEl) totalEl.textContent = String(shown);
    if (labelEl) labelEl.textContent = label;

    var peopleOutput = $('#people-output');
    if (peopleOutput) peopleOutput.textContent = String(people);

    var formatEl = $('#summary-format');
    if (formatEl) {
      formatEl.textContent = people === 1 ? 'Соло' : people === 2 ? 'Пара' : 'Группа · ' + people;
    }

    var peopleEl = $('#summary-people');
    if (peopleEl) peopleEl.textContent = people + ' ' + peopleWord(people);

    var propsEl = $('#summary-props');
    if (propsEl) propsEl.textContent = props === 0 ? 'Нет' : props + ' ' + propWord(props);

    var prepay = Math.round(shown * 0.5);
    var prepayEl = $('#summary-prepay');
    var postpayEl = $('#summary-postpay');
    if (prepayEl) prepayEl.textContent = prepay + ' ' + label;
    if (postpayEl) postpayEl.textContent = (shown - prepay) + ' ' + label;

    var peopleHint = $('#people-hint');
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

  function collectForm() {
    return {
      nickname: $('#nickname') ? $('#nickname').value : '',
      people: currentPeople(),
      currency: currency(),
      body: ($('input[name="body_type"]:checked', form) || {}).value || 'nonmetal',
      bg: $('#bg_desc') ? $('#bg_desc').value : '',
      pose: $('#pose_desc') ? $('#pose_desc').value : '',
      props: currentProps(),
      propsText: $('#props') ? $('#props').value : '',
      wishes: $('#wishes') ? $('#wishes').value : ''
    };
  }

  function saveForm() {
    if (!form) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(collectForm()));
    } catch (e) {}
  }

  function applyFormData(data) {
    if (!form || !data) return;

    if ($('#nickname')) $('#nickname').value = data.nickname || '';
    if (peopleInput) peopleInput.value = String(Math.max(1, Math.min(6, parseInt(data.people, 10) || 1)));
    if ($('#bg_desc')) $('#bg_desc').value = data.bg || '';
    if ($('#pose_desc')) $('#pose_desc').value = data.pose || '';
    if ($('#props')) $('#props').value = data.propsText || '';
    if ($('#wishes')) $('#wishes').value = data.wishes || '';

    var cur = $('input[name="currency"][value="' + (data.currency || 'rub') + '"]', form);
    if (cur) cur.checked = true;

    var body = $('input[name="body_type"][value="' + (data.body || 'nonmetal') + '"]', form);
    if (body) body.checked = true;

    updateAll(parseInt(data.props, 10) || 0);
  }

  function readStored(key) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function syncRepeatButton() {
    var btn = $('#repeat-order');
    if (!btn) return;
    var last = readStored(LAST_ORDER_KEY);
    btn.hidden = !last;
    if (last && last.date) {
      var d = new Date(last.date);
      if (!isNaN(d.getTime())) {
        btn.textContent = 'Повторить заказ от ' +
          d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
      }
    }
  }

  function clearForm() {
    if (!form) return;
    $$('input[type="text"], textarea', form).forEach(function (field) { field.value = ''; });
    if (peopleInput) peopleInput.value = '1';
    if (peopleOutput) peopleOutput.textContent = '1';
    var rub = $('input[name="currency"][value="rub"]', form);
    if (rub) rub.checked = true;
    var nonmetal = $('input[name="body_type"][value="nonmetal"]', form);
    if (nonmetal) nonmetal.checked = true;
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    updateAll(0);
    hideError();
    if (resultBox) resultBox.hidden = true;
    if (resultText) resultText.textContent = '';
    $$('.is-valid, .is-invalid', form).forEach(function (el) { el.classList.remove('is-valid', 'is-invalid'); });
    $$('.field-hint', form).forEach(function (el) { el.remove(); });
  }

  /* ===== РЕАЛЬНОЕ ВРЕМЯ ВАЛИДАЦИЯ ===== */
  function validateAll() {
    if (validationTimer) clearTimeout(validationTimer);
    validationTimer = setTimeout(runValidation, 150);
  }

  function runValidation() {
    if (!form) return;

    var nickname = $('#nickname').value.trim();
    var bgDesc = $('#bg_desc').value.trim();
    var poseDesc = $('#pose_desc').value.trim();

    validateField('#nickname', function () {
      if (!nickname) return { valid: false, message: 'Укажите ник или ссылку на профиль Roblox' };
      if (nickname.length < 2) return { valid: false, message: 'Слишком короткий ник' };
      if (/roblox\.com\/users\/\d+/i.test(nickname) || /^https?:\/\//i.test(nickname)) {
        return { valid: true, message: 'Ссылка на профиль принята' };
      }
      if (!/^[a-z0-9_]{3,20}$/i.test(nickname)) {
        return { valid: false, message: 'Ник: 3-20 символов, только буквы, цифры, _' };
      }
      return { valid: true, message: 'Ник принят' };
    });

    validateField('#bg_desc', function () {
      if (!bgDesc) return { valid: false, message: 'Опишите идею фона или нажмите «На ваше усмотрение»' };
      if (bgDesc.length < 5) return { valid: false, message: 'Слишком коротко — добавьте деталей' };
      return { valid: true, message: 'Хорошо, ' + bgDesc.length + ' симв.' };
    });

    validateField('#pose_desc', function () {
      if (!poseDesc) return { valid: false, message: 'Опишите идею позы или нажмите «На ваше усмотрение»' };
      if (poseDesc.length < 5) return { valid: false, message: 'Слишком коротко — добавьте деталей' };
      return { valid: true, message: 'Хорошо, ' + poseDesc.length + ' симв.' };
    });

    validateField('#wishes', function () {
      var val = $('#wishes').value.trim();
      if (!val) return { valid: true, message: 'Необязательно', optional: true };
      return { valid: true, message: val.length + ' симв.' };
    });

    var propsCount = currentProps();
    if (propsCount > 0) {
      validateField('#props', function () {
        var val = $('#props').value.trim();
        if (!val) return { valid: false, message: 'Укажите, какие предметы в руках' };
        return { valid: true, message: 'Принято' };
      });
    } else {
      clearValidation('#props');
    }
  }

  function validateField(selector, validator) {
    var field = $(selector, form);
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
    if (!hint.id) hint.id = selector.slice(1) + '-hint';
    field.setAttribute('aria-describedby', hint.id);
  }

  function clearValidation(selector) {
    var field = $(selector, form);
    if (!field) return;
    field.classList.remove('is-valid', 'is-invalid');
    var hint = field.closest('.field')?.querySelector('.field-hint');
    if (hint) hint.remove();
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
  }

  function showError(message, field) {
    if (formError) {
      formError.textContent = message;
      formError.hidden = false;
    }
    if (field) {
      field.classList.add('is-invalid');
      field.focus({ preventScroll: false });
      setTimeout(function () { field.classList.remove('is-invalid'); }, 2200);
    }
  }

  function hideError() {
    if (formError) {
      formError.hidden = true;
      formError.textContent = '';
    }
  }

  /* ===== СЧЁТЧИКИ СИМВОЛОВ ===== */
  function addCharCounters() {
    $$('textarea[data-max]', form).forEach(function (ta) {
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

  function generateOrder() {
    if (!form) return;
    hideError();

    var nickname = $('#nickname').value.trim();
    var people = currentPeople();
    var bodyType = ($('input[name="body_type"]:checked', form) || {}).value || 'nonmetal';
    var bgDesc = $('#bg_desc').value.trim();
    var poseDesc = $('#pose_desc').value.trim();
    var propsCount = currentProps();
    var props = $('#props') ? $('#props').value.trim() : '';
    var wishes = $('#wishes') ? $('#wishes').value.trim() : '';

    if (!nickname) return showError('Укажите ник или ссылку на профиль Roblox.', $('#nickname'));
    if (!bgDesc) return showError('Опишите идею фона — или нажмите «На ваше усмотрение».', $('#bg_desc'));
    if (!poseDesc) return showError('Опишите идею позы — или нажмите «На ваше усмотрение».', $('#pose_desc'));
    if (propsCount > 0 && !props) return showError('Укажите, какие предметы в руках.', $('#props'));

    var isRobux = currency() === 'robux';
    var total = toCurrency(totalRub());
    var curLabel = isRobux ? 'R$ (Robux)' : '₽';

    var text = '';
    text += 'Привет! Хочу сделать заказ.\n\n';
    text += 'Ник: ' + nickname + '\n';
    text += 'Количество человек: ' + people + '\n';
    text += 'Тело: ' + (bodyType === 'metallic' ? 'Металлическое' : 'Неметаллическое') + '\n';
    text += 'Идея фона: ' + bgDesc + '\n';
    text += 'Идея позы: ' + poseDesc + '\n';
    text += 'Предметов в руках: ' + propsCount + '\n';
    if (propsCount > 0 && props) text += 'Какие предметы: ' + props + '\n';
    if (wishes) text += 'Дополнительно: ' + wishes + '\n';
    text += 'Срок выполнения: около недели\n';

    var prepay = Math.round(total * 0.5);
    var postpay = total - prepay;

    text += '\nПримерная стоимость: ' + total + ' ' + curLabel + '\n';
    if (isRobux) text += 'Способ оплаты: Robux — прямой перевод через Roblox Plus\n';
    text += '\nУсловия оплаты (50/50):\n';
    text += '1. Предоплата: ' + prepay + ' ' + curLabel + '\n';
    text += '2. Остаток: ' + postpay + ' ' + curLabel + ' — после показа скетча в низком качестве.';

    if (resultText) resultText.textContent = text;
    if (resultBox) {
      resultBox.hidden = false;
      resultBox.classList.add('is-visible');
      resultBox.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    }

    try {
      var snapshot = collectForm();
      snapshot.date = new Date().toISOString();
      localStorage.setItem(LAST_ORDER_KEY, JSON.stringify(snapshot));
    } catch (e) {}
    syncRepeatButton();
  }

  function copyText(text, button) {
    function done() {
      if (!button) return;
      var original = button.textContent;
      button.textContent = 'Скопировано ✓';
      window.setTimeout(function () { button.textContent = original; }, 2200);
    }

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallback(); });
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

  /* ===== INIT ===== */
  if (form && peopleInput) {
    loadForm();
    updateAll();
    syncRepeatButton();
    addCharCounters();

    var repeat = $('#repeat-order');
    if (repeat) {
      repeat.addEventListener('click', function () {
        var last = readStored(LAST_ORDER_KEY);
        if (!last) return;
        applyFormData(last);
        saveForm();
        syncRepeatButton();
        hideError();
        window.scrollTo({ top: $('#order').offsetTop - 80, behavior: reduced ? 'auto' : 'smooth' });
      });
    }

    peopleInput.addEventListener('input', function () {
      if (peopleOutput) peopleOutput.textContent = currentPeople();
      var max = currentPeople() * PROPS_PER_PERSON;
      updateAll(Math.min(currentProps(), max));
      saveFormDebounced();
      validateAll();
    });

    $$('input[name="currency"]', form).forEach(function (radio) {
      radio.addEventListener('change', function () {
        updateAll();
        saveFormDebounced();
      });
    });

    $$('input[name="body_type"]', form).forEach(function (radio) {
      radio.addEventListener('change', function () {
        saveFormDebounced();
      });
    });

    if (propsSelect) {
      propsSelect.addEventListener('change', function () {
        if (propsOutput) propsOutput.textContent = currentProps();
        updateAll();
        saveFormDebounced();
        validateAll();
      });
    }

    $$('input[type="text"], textarea', form).forEach(function (field) {
      field.addEventListener('input', function () {
        saveFormDebounced();
        validateAll();
      });
      field.addEventListener('blur', function () {
        validateAll();
      });
    });

    $$('.chip[data-fill]', form).forEach(function (chip) {
      chip.addEventListener('click', function () {
        var target = document.getElementById(chip.getAttribute('data-target'));
        var fill = chip.getAttribute('data-fill');
        if (target && fill) {
          target.value = fill;
          target.dispatchEvent(new Event('input', { bubbles: true }));
          target.focus();
        }
      });
    });

    var generate = $('#generate');
    if (generate) generate.addEventListener('click', generateOrder);

    var clear = $('#clear-form');
    if (clear) clear.addEventListener('click', clearForm);

    var copy = $('#copy-order');
    if (copy) {
      copy.addEventListener('click', function () {
        if (resultText) copyText(resultText.textContent, copy);
      });
    }

    form.addEventListener('submit', function (e) { e.preventDefault(); });
  }

  /* ---------- Быстрые кнопки и модалка референса ---------- */
  (function initRefs() {
    var modal = $('#refmodal');
    var input = $('#refmodal-input');
    var error = $('#refmodal-error');
    var targetId = null;

    function open(fieldId) {
      if (!modal || !input) return;
      targetId = fieldId;
      input.value = '';
      if (error) error.textContent = '';
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      window.setTimeout(function () { input.focus(); }, 60);
    }

    function close() {
      if (!modal) return;
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      targetId = null;
    }

    function normalize(raw) {
      var value = (raw || '').trim();
      if (!value) return null;
      if (/\s/.test(value)) return null;
      if (/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(value)) return value;
      if (/^www\.[^\s.]+\.[^\s]+$/i.test(value)) return 'https://' + value;
      if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s]*)?$/i.test(value)) return 'https://' + value;
      return null;
    }

    function apply() {
      if (!input) return;
      var raw = input.value.trim();
      if (!raw) {
        if (error) error.textContent = 'Вставьте ссылку — без ссылки добавлять нечего.';
        return;
      }
      var url = normalize(raw);
      if (!url) {
        if (error) error.textContent = 'Это текст, а не ссылка. Текст можно написать прямо в поле формы.';
        return;
      }
      var field = targetId ? document.getElementById(targetId) : null;
      if (field) {
        var line = 'Референс: ' + url;
        field.value = field.value.trim() ? field.value.trim() + '\n' + line : line;
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.focus();
        field.setSelectionRange(field.value.length, field.value.length);
      }
      close();
    }

    $$('.chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var fieldId = chip.getAttribute('data-target');
        if (chip.classList.contains('chip--ref')) {
          open(fieldId);
          return;
        }
        var field = document.getElementById(fieldId);
        if (!field) return;
        field.value = chip.getAttribute('data-fill') || '';
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.focus();
      });
    });

    if (modal) {
      var applyBtn = $('#refmodal-apply');
      var cancelBtn = $('#refmodal-cancel');
      if (applyBtn) applyBtn.addEventListener('click', apply);
      if (cancelBtn) cancelBtn.addEventListener('click', close);

      modal.addEventListener('click', function (e) {
        if (e.target === modal) close();
      });

      if (input) {
        input.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') { e.preventDefault(); apply(); }
        });
      }
    }
  })();

  /* ---------- Клавиатура ---------- */
  document.addEventListener('keydown', function (e) {
    var modal = $('#refmodal');
    if (modal && modal.classList.contains('is-open')) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
      }
      return;
    }

    if (!lightbox || !lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
  }, true);

  /* ---------- Наверх ---------- */
  var toTop = $('#to-top');
  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Защита изображений от скачивания ---------- */
  document.addEventListener('contextmenu', function (e) {
    if (e.target instanceof Element && e.target.closest('img')) e.preventDefault();
  });

  document.addEventListener('dragstart', function (e) {
    if (e.target instanceof Element && e.target.tagName === 'IMG') e.preventDefault();
  });
})();
