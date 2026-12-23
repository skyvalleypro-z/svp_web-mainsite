(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const all = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // The year stays current without a server
  all('[data-year]').forEach(e => { e.textContent = new Date().getFullYear(); });

  // Header and mobile menu
  const top = $('.top'), burger = $('.burger');
  const setMenu = open => {
    top.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  burger.addEventListener('click', () => setMenu(!top.classList.contains('open')));
  all('.menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && top.classList.contains('open')) { setMenu(false); burger.focus(); }
  });
  document.addEventListener('click', e => { if (!top.contains(e.target)) setMenu(false); });

  const steps = $('.steps'), up = $('.up');
  up.addEventListener('click', () => scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }));
  const onScroll = () => {
    top.classList.toggle('stuck', scrollY > 160);
    up.classList.toggle('on', scrollY > 700);
    if (steps) {
      const r = steps.getBoundingClientRect();
      steps.style.setProperty('--p', Math.min(1, Math.max(0, (innerHeight * .85 - r.top) / (innerHeight * .55))));
    }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Reveal on scroll
  const seen = new IntersectionObserver(list => list.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { threshold: .12 });
  all('.rv').forEach(e => seen.observe(e));

  // Project dialog: writes the message, the visitor sends it from their own email
  const ask = $('#ask'), form = $('form', ask), note = $('.note', ask);
  const mail = 'support@skyvalleypro.com';
  all('[data-start]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    setMenu(false);
    note.textContent = '';
    const pick = $(`input[value="${a.dataset.start}"]`, form);
    if (pick) pick.checked = true;
    ask.showModal();
  }));
  $('.close', ask).addEventListener('click', () => ask.close());
  ask.addEventListener('click', e => { if (e.target === ask) ask.close(); });
  const copy = async text => {
    try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
  };
  form.addEventListener('submit', e => e.preventDefault());
  all('.send button', form).forEach(b => b.addEventListener('click', async () => {
    if (!form.reportValidity()) return;
    const d = new FormData(form), need = d.get('need') || 'New project';
    const subject = `${need}: ${d.get('company') || d.get('name')}`;
    const body = `Hello Sky Valley,\n\n${d.get('about')}\n\nNeed: ${need}\nName: ${d.get('name')}${d.get('company') ? `\nCompany: ${d.get('company')}` : ''}`;
    const s = encodeURIComponent(subject), t = encodeURIComponent(body);
    const way = b.value;
    if (way === 'copy') {
      note.textContent = await copy(`To: ${mail}\nSubject: ${subject}\n\n${body}`) ? 'Copied. Paste it into any email and send it to us.' : `Copying is blocked here. Please write to ${mail}.`;
    } else if (way === 'app') {
      location.href = `mailto:${mail}?subject=${s}&body=${t}`;
      note.textContent = 'If your email app did not open, use Gmail or Copy message.';
    } else {
      open(`https://mail.google.com/mail/?view=cm&fs=1&to=${mail}&su=${s}&body=${t}`, '_blank', 'noopener');
      note.textContent = 'Your message is ready in the new tab. Press send there.';
    }
  }));
  all('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const t = $('b', b);
    t.textContent = await copy(b.dataset.copy) ? 'Copied' : 'Select and copy';
    setTimeout(() => { t.textContent = 'Copy'; }, 2200);
  }));

  // Water rises a little while scrolling
  const ridges = all('.ridge');
  if (ridges.length && !calm) {
    const lift = () => ridges.forEach(r => {
      const q = r.getBoundingClientRect();
      if (q.top > innerHeight || q.bottom < 0) return;
      const p = 1 - Math.min(1, Math.max(0, (innerHeight - q.top) / (innerHeight * .9)));
      all('svg', r).forEach(l => { l.style.translate = `0 ${p * l.dataset.d}px`; });
    });
    addEventListener('scroll', lift, { passive: true });
    lift();
  }

  if (mouse && !calm) {
    // Water drop that trails the mouse and stretches with speed
    const drop = $('.drop');
    drop.classList.add('on');
    // Chromium can bend the page behind the drop like a lens
    if (navigator.userAgentData && navigator.userAgentData.brands.some(b => b.brand === 'Chromium')) {
      const n = 74, map = document.createElement('canvas'), g = map.getContext('2d');
      map.width = map.height = n;
      const img = g.createImageData(n, n);
      for (let i = 0; i < n * n; i++) {
        const x = (i % n + .5) / n * 2 - 1, y = (Math.floor(i / n) + .5) / n * 2 - 1;
        const k = Math.min(1, Math.hypot(x, y)) ** 3;
        img.data.set([128 - x * k * 120, 128 - y * k * 120, 128, 255], i * 4);
      }
      g.putImageData(img, 0, 0);
      document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="lens" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB" primitiveUnits="objectBoundingBox"><feImage href="${map.toDataURL()}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale=".55" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);
      drop.style.backdropFilter = 'url(#lens) brightness(1.05) saturate(1.3)';
    }
    let mx = 0, my = 0, dx = 0, dy = 0, moving = false;
    const follow = () => {
      const vx = (mx - dx) * .16, vy = (my - dy) * .16;
      dx += vx; dy += vy;
      const v = Math.min(.32, Math.hypot(vx, vy) / 70);
      drop.style.transform = `translate(${dx}px,${dy}px) rotate(${Math.atan2(vy, vx)}rad) scale(${1 + v},${1 - v * .6})`;
      moving = Math.hypot(mx - dx, my - dy) > .2;
      if (moving) requestAnimationFrame(follow);
    };
    addEventListener('pointermove', e => {
      mx = e.clientX; my = e.clientY;
      if (!drop.classList.contains('seen')) { dx = mx; dy = my; drop.classList.add('seen'); }
      drop.classList.toggle('over', !!e.target.closest('a,button'));
      if (!moving) { moving = true; requestAnimationFrame(follow); }
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => drop.classList.remove('seen'));

    // Hero layers follow the pointer a little
    const hero = $('.hero');
    if (hero) hero.addEventListener('pointermove', e => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      all('.px').forEach(p => { p.style.translate = `${x * p.dataset.k}px ${y * p.dataset.k}px`; });
    });

    // 3D tilt
    all('.card, .view').forEach(box => {
      const obj = $('.obj', box) || box, max = box.classList.contains('view') ? 22 : 9;
      box.addEventListener('pointermove', e => {
        const r = box.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        obj.style.setProperty('--ry', `${(x - .5) * max}deg`);
        obj.style.setProperty('--rx', `${(.5 - y) * max}deg`);
        obj.style.setProperty('--mx', `${x * 100}%`);
        obj.style.setProperty('--my', `${y * 100}%`);
      });
      box.addEventListener('pointerleave', () => {
        obj.style.setProperty('--ry', '0deg');
        obj.style.setProperty('--rx', '0deg');
      });
    });
  }

  // 3D valley behind the products
  const cv = $('#valley');
  if (!cv) return;
  const c = cv.getContext('2d');
  let W, H, px = 0, tx = 0, run = false, last = 0;
  const cols = innerWidth < 700 ? 34 : 64, rows = 40;
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * d; cv.height = H * d;
    c.setTransform(d, 0, 0, d, 0, 0);
  };
  const height = (x, z) => {
    const side = Math.min(1, Math.abs(x) / 16);
    return side * side * 7.5 * (.55 + .45 * Math.sin(x * .55 + Math.sin(z * .3) * 1.4) * Math.cos(z * .42))
      + Math.sin(x * .5 + z * .5) * .35;
  };
  const draw = t => {
    c.clearRect(0, 0, W, H);
    const move = t * .0011, step = move % 1, base = move - step;
    const hz = Math.min(H * .2, 420), f = Math.max(W, 700) * .62;
    px += (tx - px) * .05;
    for (let j = rows; j > 0; j--) {
      const z = j - step;
      if (z < .6) continue;
      const fade = Math.min(1, (rows - z) / 14) * Math.min(1, z / 3);
      c.strokeStyle = `rgba(150,205,255,${(.42 * fade).toFixed(3)})`;
      c.lineWidth = Math.min(1.6, 5 / z + .5);
      c.beginPath();
      for (let i = 0; i <= cols; i++) {
        const x = (i / cols - .5) * 64;
        const sx = W / 2 + (x + px * 3) * f / (z + 5);
        const sy = hz + (4.6 - height(x, base + j)) * f / (z + 5);
        i ? c.lineTo(sx, sy) : c.moveTo(sx, sy);
      }
      c.stroke();
    }
  };
  const loop = t => {
    if (!run) return;
    if (t - last > 30) { draw(t); last = t; }
    requestAnimationFrame(loop);
  };
  size(); draw(4000);
  addEventListener('resize', () => { size(); draw(last || 4000); });
  if (calm) return;
  addEventListener('pointermove', e => { tx = .5 - e.clientX / innerWidth; }, { passive: true });
  new IntersectionObserver(([e]) => {
    const was = run;
    run = e.isIntersecting;
    if (run && !was) requestAnimationFrame(loop);
  }).observe(cv);
})();
