/* Visual effects only. No API calls or booking logic here. */
(function () {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = window.matchMedia('(hover: hover) and (pointer: fine)');
  const behavior = () => (reduced.matches ? 'auto' : 'smooth');
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  function init() {
    const header = document.querySelector('.site-header');
    const nav = header.querySelector('.nav');
    const brand = nav.querySelector('.brand');
    const sub = nav.querySelector('.has-sub');
    const subBtn = sub.querySelector('.sub-toggle');
    const links = $$('.nav-menu>li>a:not(.btn)');
    const bookBtn = nav.querySelector('.nav-menu a.btn');
    const items = [subBtn, ...links, bookBtn];

    /* ----- One active navigation item at a time ----- */
    let locked = false, unlock = 0;
    function setActive(el) {
      items.forEach((i) => {
        i.classList.toggle('is-active', i === el);
        if (i === el) i.setAttribute('aria-current', 'true'); else i.removeAttribute('aria-current');
      });
    }
    /* Keep the clicked item lit until its smooth scroll has finished */
    function choose(el) {
      locked = true; setActive(el);
      clearTimeout(unlock); unlock = setTimeout(() => { locked = false; }, 200);
    }
    items.forEach((i) => i.addEventListener('click', () => choose(i)));
    brand.addEventListener('click', () => choose(links[0]));
    $$('main [data-book]').forEach((b) => b.addEventListener('click', () => choose(bookBtn)));

    /* ----- Services drop-down ----- */
    let hoverOpened = false, timer = 0;
    function openSub(on) {
      clearTimeout(timer);
      sub.classList.toggle('open', on);
      subBtn.setAttribute('aria-expanded', String(on));
      if (!on) hoverOpened = false;
    }
    sub.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (!sub.classList.contains('open')) hoverOpened = true;
      openSub(true);
    });
    sub.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') timer = setTimeout(() => openSub(false), 180); });
    subBtn.addEventListener('click', () => {
      const close = sub.classList.contains('open') && !hoverOpened;
      hoverOpened = false;
      openSub(!close);
    });
    sub.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      openSub(true);
      const a = Array.from(sub.querySelectorAll('.sub-menu a'));
      const i = a.indexOf(document.activeElement), step = e.key === 'ArrowDown' ? 1 : -1;
      const next = a[i < 0 ? (step > 0 ? 0 : a.length - 1) : (i + step + a.length) % a.length];
      requestAnimationFrame(() => next.focus());
    });
    sub.addEventListener('focusout', (e) => { if (e.relatedTarget && !sub.contains(e.relatedTarget)) openSub(false); });
    document.addEventListener('click', (e) => { if (!sub.contains(e.target)) openSub(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && sub.classList.contains('open')) { openSub(false); subBtn.focus(); }
    });
    sub.querySelectorAll('.sub-menu a').forEach((a) => a.addEventListener('click', () => { choose(a.hasAttribute('data-book') ? bookBtn : subBtn); openSub(false); }));

    /* ----- Smooth scrolling with sticky-nav offset ----- */
    $$('.site-header a[href^="#"]:not([data-book]), .hero a[href^="#"]:not([data-book])').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const tab = a.dataset.openTab;
        if (tab) document.getElementById('tab-' + tab).click();
        const hash = a.getAttribute('href');
        if (hash === '#top') window.scrollTo({ top: 0, behavior: behavior() });
        else document.querySelector(tab ? '#dashboard' : hash).scrollIntoView({ behavior: behavior() });
        history.replaceState(null, '', hash);
      });
    });

    /* ----- Back to top ----- */
    const top = document.createElement('button');
    top.type = 'button'; top.className = 'to-top'; top.textContent = '↑';
    top.setAttribute('aria-label', 'Back to top');
    top.addEventListener('click', () => { window.scrollTo({ top: 0, behavior: behavior() }); });
    document.body.appendChild(top);

    /* ----- Scroll state: shrink nav, current section, button ----- */
    const sections = $$('main>section[id]');
    let ticking = false;
    function onScroll() {
      ticking = false;
      const y = window.scrollY;
      /* two thresholds stop flicker when the header changes height */
      if (y > 60) header.classList.add('is-small'); else if (y < 20) header.classList.remove('is-small');
      top.classList.toggle('show', y > 400);
      document.documentElement.style.scrollPaddingTop = '72px';
      if (locked) { clearTimeout(unlock); unlock = setTimeout(() => { locked = false; }, 200); return; }
      let current = null;
      sections.forEach((s) => { if (s.getBoundingClientRect().top <= window.innerHeight * 0.35) current = s; });
      const id = current ? current.id : 'top';
      setActive(items.find((a) => a.getAttribute('href') === '#' + id) || null);
      /* gentle parallax on the hero text */
      const hero = document.querySelector('.hero-content');
      if (!reduced.matches && y < window.innerHeight) hero.style.translate = '0 ' + (y * 0.15).toFixed(1) + 'px';
    }
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();

    /* ----- Loading spinner while a booking is being sent ----- */
    const send = document.getElementById('submit-btn');
    new MutationObserver(() => send.classList.toggle('is-loading', send.textContent.startsWith('Sending')))
      .observe(send, { childList: true });

    /* ----- Scroll reveals ----- */
    if (!reduced.matches && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.filter((e) => e.isIntersecting).forEach((e, i) => {
          e.target.style.setProperty('--delay', Math.min(i * 90, 450) + 'ms');
          e.target.classList.add('rv-in');
          io.unobserve(e.target);
        });
      }, { rootMargin: '0px 0px -40px 0px' });
      $$('main .section h2, #about p, .dash, .card, .table-wrap, #booking-form, .summary, address').forEach((el) => {
        el.classList.add('rv');
        el.addEventListener('animationend', (e) => { if (e.target === el) el.classList.remove('rv', 'rv-in'); });
        io.observe(el);
      });
    }

    if (!mouse.matches) return; /* everything below needs a mouse */

    /* ----- Spotlight ----- */
    $$('.hero, #dashboard, #prices, #why').forEach((area) => {
      const spot = document.createElement('div');
      spot.className = 'spot'; spot.setAttribute('aria-hidden', 'true');
      area.classList.add('has-spot');
      area.insertBefore(spot, area.querySelector('.container'));
      let x = 0, y = 0, wait = false;
      area.addEventListener('pointermove', (e) => {
        if (reduced.matches || e.pointerType !== 'mouse') return;
        const r = area.getBoundingClientRect(); x = e.clientX - r.left; y = e.clientY - r.top;
        if (!wait) { wait = true; requestAnimationFrame(() => { wait = false; spot.style.transform = 'translate(' + x + 'px,' + y + 'px)'; }); }
      });
    });
    if (reduced.matches) $$('.spot').forEach((s) => s.remove());

    /* ----- Tilt cards ----- */
    $$('.card, .table-wrap').forEach((card) => {
      let frame = 0;
      card.addEventListener('pointermove', (e) => {
        if (reduced.matches || e.pointerType !== 'mouse') return;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const r = card.getBoundingClientRect();
          const px = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1);
          const py = Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1);
          /* wide cards tilt less so they stay readable */
          const max = r.width > 600 ? 4 : 10;
          card.style.setProperty('--rx', (0.5 - py) * 2 * max + 'deg');
          card.style.setProperty('--ry', (px - 0.5) * 2 * max + 'deg');
          card.style.setProperty('--mx', px * 100 + '%');
          card.style.setProperty('--my', py * 100 + '%');
          card.classList.add('is-tilting');
        });
      });
      card.addEventListener('pointerleave', () => { cancelAnimationFrame(frame); card.classList.remove('is-tilting'); });
    });

    /* ----- Magnetic buttons and custom cursor ----- */
    const dot = document.createElement('div'), ring = document.createElement('div');
    dot.className = 'cur-dot'; ring.className = 'cur-ring';
    document.body.append(dot, ring);
    const magnets = $$('.btn-primary').map((el) => ({ el, x: 0, y: 0, vx: 0, vy: 0 }));
    let mx = -999, my = -999, rx = -999, ry = -999, running = false;

    function loop() {
      let moving = false;
      const ease = reduced.matches ? 1 : 0.2;
      rx += (mx - rx) * ease; ry += (my - ry) * ease;
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
      ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px)';
      if (Math.abs(mx - rx) + Math.abs(my - ry) > 0.3) moving = true;
      if (!reduced.matches) magnets.forEach((m) => {
        const r = m.el.getBoundingClientRect();
        let tx = 0, ty = 0;
        if (r.width && !m.el.disabled) {
          const left = r.left - m.x, topY = r.top - m.y; /* resting position */
          const gap = Math.hypot(Math.max(left - mx, 0, mx - left - r.width), Math.max(topY - my, 0, my - topY - r.height));
          if (gap < 80) {
            const pull = 0.3 * (1 - gap / 80);
            tx = Math.max(-12, Math.min(12, (mx - left - r.width / 2) * pull));
            ty = Math.max(-10, Math.min(10, (my - topY - r.height / 2) * pull));
          }
        }
        m.vx = (m.vx + (tx - m.x) * 0.15) * 0.75; m.vy = (m.vy + (ty - m.y) * 0.15) * 0.75;
        m.x += m.vx; m.y += m.vy;
        if (Math.abs(m.vx) + Math.abs(m.vy) + Math.abs(tx - m.x) + Math.abs(ty - m.y) > 0.1) moving = true;
        m.el.style.translate = m.x.toFixed(2) + 'px ' + m.y.toFixed(2) + 'px';
      });
      running = moving;
      if (moving) requestAnimationFrame(loop);
    }
    const start = () => { if (!running) { running = true; requestAnimationFrame(loop); } };

    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') { document.documentElement.classList.remove('has-cursor'); return; }
      mx = e.clientX; my = e.clientY;
      if (rx === -999) { rx = mx; ry = my; }
      document.documentElement.classList.add('has-cursor');
      ring.classList.toggle('grow', !!e.target.closest('a, button'));
      start();
    });
    document.documentElement.addEventListener('mouseleave', () => {
      document.documentElement.classList.remove('has-cursor');
      mx = my = -999; start();
    });
    window.addEventListener('scroll', start, { passive: true });
  }
  document.addEventListener('DOMContentLoaded', init);
})();
