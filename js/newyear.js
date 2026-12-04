/* =========================================================
   Dylan.Posing — новогодний слой
   Гирлянда и мягкий снег. Работает по file://, без сервера.
   ========================================================= */
(function () {
  'use strict';

  var reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---------- Гирлянда ---------- */
  var lights = document.createElement('div');
  lights.className = 'ny-lights';
  lights.setAttribute('aria-hidden', 'true');

  var count = 14;
  for (var i = 0; i < count; i++) {
    var bulb = document.createElement('span');
    bulb.style.left = (4 + i * (92 / (count - 1))) + '%';
    bulb.style.animationDelay = (-i * 0.37).toFixed(2) + 's';
    bulb.style.animationDuration = (3.2 + (i % 5) * 0.45).toFixed(2) + 's';
    lights.appendChild(bulb);
  }
  document.body.appendChild(lights);

  /* ---------- Снег ---------- */
  if (reduced) return;

  var canvas = document.createElement('canvas');
  canvas.className = 'ny-snow';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var flakes = [];
  var w = 0;
  var h = 0;
  var dpr = 1;
  var last = 0;
  var raf = 0;
  var resizeTimer = 0;

  function makeFlake(initial) {
    var r = 0.6 + Math.random() * 2.1;
    return {
      x: Math.random() * w,
      y: initial ? Math.random() * h : -10,
      r: r,
      vy: 0.18 + r * 0.16,
      vx: (Math.random() - 0.5) * 0.18,
      a: 0.16 + Math.random() * 0.4,
      ph: Math.random() * Math.PI * 2,
      sp: 0.4 + Math.random() * 0.8,
      tinted: Math.random() < 0.3
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth || document.documentElement.clientWidth || 0;
    h = window.innerHeight || document.documentElement.clientHeight || 0;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var total = Math.max(24, Math.min(120, Math.round((w * h) / 13000)));
    flakes = [];
    for (var i = 0; i < total; i++) flakes.push(makeFlake(true));
  }

  function frame(t) {
    if (!last) last = t;
    var dt = Math.min(48, t - last);
    last = t;

    ctx.clearRect(0, 0, w, h);

    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * dt / 16;
      f.x += (f.vx + Math.sin(f.ph + t * 0.0006 * f.sp) * 0.22) * dt / 16;

      if (f.y > h + 8) { flakes[i] = makeFlake(false); continue; }
      if (f.x < -12) f.x = w + 12;
      else if (f.x > w + 12) f.x = -12;

      var alpha = f.a * (0.75 + 0.25 * Math.sin(f.ph + t * 0.0012));
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = f.tinted
        ? 'rgba(127, 227, 255, ' + alpha + ')'
        : 'rgba(235, 245, 250, ' + alpha + ')';
      ctx.fill();
    }

    raf = window.requestAnimationFrame(frame);
  }

  resize();
  raf = window.requestAnimationFrame(frame);

  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 200);
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      window.cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    } else if (!raf) {
      last = 0;
      raf = window.requestAnimationFrame(frame);
    }
  });
})();
