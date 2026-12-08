/* Live wallpaper: glowing orbs, drifting particles, mouse parallax. Decorative only. */
(function () {
  'use strict';
  function init() {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const box = document.createElement('div');
    box.className = 'wallpaper'; box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<i></i><i></i><i></i><canvas></canvas>';
    document.body.prepend(box);
    const c = box.querySelector('canvas'), g = c.getContext('2d');
    let w, h, dots, px = 0, py = 0, tx = 0, ty = 0, last = 0;
    function size() {
      w = c.width = window.innerWidth; h = c.height = window.innerHeight;
      dots = Array.from({ length: w < 760 ? 22 : 55 }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.6 + 0.5, s: Math.random() * 0.25 + 0.08 }));
      draw();
    }
    function draw() {
      g.clearRect(0, 0, w, h);
      g.fillStyle = 'rgba(190,210,255,.45)';
      dots.forEach((d) => { g.beginPath(); g.arc(d.x + px * d.r * 8, d.y + py * d.r * 8, d.r, 0, 7); g.fill(); });
    }
    function tick(t) {
      requestAnimationFrame(tick);
      if (t - last < 33) return; /* about 30 frames a second to spare the GPU */
      last = t;
      px += (tx - px) * 0.05; py += (ty - py) * 0.05;
      dots.forEach((d) => { d.y -= d.s; if (d.y < -5) d.y = h + 5; });
      box.style.setProperty('--px', (px * 30).toFixed(1) + 'px');
      box.style.setProperty('--py', (py * 30).toFixed(1) + 'px');
      draw();
    }
    window.addEventListener('resize', size);
    size();
    if (reduced) return;
    if (fine) window.addEventListener('pointermove', (e) => { tx = e.clientX / w - 0.5; ty = e.clientY / h - 0.5; }, { passive: true });
    requestAnimationFrame(tick);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
