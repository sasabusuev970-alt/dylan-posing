/* Бегущая строка: добавляет копии, чтобы лента всегда перекрывала экран.
   В разметке лежат две копии подряд; -50% сдвига совпадает с их границей,
   поэтому шва не видно. Число копий всегда чётное. */
(function () {
  'use strict';

  var track = document.querySelector('.ticker__track');
  if (!track) return;

  var nodes = Array.prototype.slice.call(track.children);
  if (nodes.length < 2) return;

  var unit = nodes.slice(0, Math.floor(nodes.length / 2));
  if (!unit.length) return;

  function copyFragment(count) {
    var frag = document.createDocumentFragment();
    for (var i = 0; i < count; i++) {
      unit.forEach(function (node) {
        frag.appendChild(node.cloneNode(true));
      });
    }
    return frag;
  }

  function build() {
    // одна копия — чтобы измерить её ширину
    track.innerHTML = '';
    track.appendChild(copyFragment(1));
    var copyWidth = track.scrollWidth;
    if (!copyWidth) return;

    var viewport = window.innerWidth || document.documentElement.clientWidth || 0;
    // запас 10%, чтобы шрифты/масштаб не оставили пустоту справа
    var copies = Math.max(2, Math.ceil((viewport * 1.1) / copyWidth) * 2);

    track.innerHTML = '';
    track.appendChild(copyFragment(copies));

    // одна и та же скорость (~40 px/с) при любом числе копий
    var half = track.scrollWidth / 2;
    track.style.animationDuration = Math.max(24, half / 40) + 's';
  }

  build();

  var timer = 0;
  window.addEventListener('resize', function () {
    clearTimeout(timer);
    timer = setTimeout(build, 200);
  });
})();