(() => {
  const W = 4800, H = 6400, B = 170;
  const FIELD = { x: B, y: 1410, w: W - 2 * B, h: H - B - 1410 };
  const TITLE = { top: 345, bottom: 1345 }; // the letters sit clear of the dateline and the first row
  const INNER = { x: 640, y: 2150, w: 3520, h: 3220 };
  const HERO = { x: 1180, y: 2890, w: 2440, h: 1760 };
  
  const $ = id => document.getElementById(id);
  const stage = $('stage'), cover = $('cover'), hint = $('hint');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const items = window.HEADLINES;

  // Same "random" layout on every visit.
  let seed = 2026;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  /* ---------- Layout: rings of clippings around the centre ---------- */

  // The four rectangles left when `hole` is cut out of `r`, pinwheel style.
  const around = (r, hole) => {
    const r2 = r.x + r.w, b2 = r.y + r.h, hr = hole.x + hole.w, hb = hole.y + hole.h;
    return [
      { x: r.x, y: r.y, w: hr - r.x, h: hole.y - r.y },
      { x: hr, y: r.y, w: r2 - hr, h: hb - r.y },
      { x: hole.x, y: hb, w: r2 - hole.x, h: b2 - hb },
      { x: r.x, y: hole.y, w: hole.x - r.x, h: b2 - hole.y },
    ];
  };

  // Squarified treemap: fills `r` with one near-square box per weight.
  const treemap = (r, weights) => {
    const total = weights.reduce((a, b) => a + b, 0), scale = r.w * r.h / total;
    const areas = weights.map(w => w * scale), boxes = [];
    let { x, y, w, h } = r, i = 0;
    while (i < areas.length) {
      const side = Math.min(w, h);
      const worst = n => {
        const row = areas.slice(i, i + n), sum = row.reduce((a, b) => a + b, 0), t = sum / side;
        return Math.max(...row.map(a => Math.max(t * t / a, a / (t * t))));
      };
      let n = 1;
      while (i + n < areas.length && worst(n + 1) <= worst(n)) n++;
      const row = areas.slice(i, i + n), t = row.reduce((a, b) => a + b, 0) / side;
      let p = 0;
      for (const a of row) {
        const len = a / t;
        boxes.push(w >= h ? { x, y: y + p, w: t, h: len } : { x: x + p, y, w: len, h: t });
        p += len;
      }
      if (w >= h) { x += t; w -= t; } else { y += t; h -= t; }
      i += n;
    }
    return boxes;
  };

  // Longer headlines ask for a little more paper.
  const weigh = it => (0.75 + (it.title.length + it.note.length) / 330) * (0.85 + rnd() * 0.3);

  const ring = (rects, list) => {
    const sizes = rects.map(r => r.w * r.h), sum = sizes.reduce((a, b) => a + b, 0);
    const counts = sizes.map(s => Math.max(1, Math.round(list.length * s / sum)));
    counts[0] += list.length - counts.reduce((a, b) => a + b, 0);
    let at = 0;
    rects.forEach((r, i) => {
      const part = list.slice(at, at += counts[i]);
      treemap(r, part.map(weigh)).forEach((box, j) => { part[j].box = box; });
    });
  };

  // Spread the outer ring so that stories from one source or month don't sit together.
  const shuffle = list => {
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  };

  const tier = n => items.filter(it => it.tier === n);
  const centre = tier(0);
  centre.forEach((it, i) => {
    const first = centre.length > 1 ? 0.57 : 1;
    const h = i ? HERO.h * (1 - first) / (centre.length - 1) : HERO.h * first;
    it.box = { x: HERO.x, w: HERO.w, y: i ? HERO.y + HERO.h * first + h * (i - 1) : HERO.y, h };
  });
  ring(around(INNER, HERO), tier(1));
  ring(around(FIELD, INNER), shuffle(tier(2)));

  /* ---------- Build the clippings ---------- */

  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const day = iso => { const [y, m, d] = iso.split('-').map(Number); return `${months[m - 1]} ${d}, ${y}`; };
  const el = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };

  const curly = s => s.replace(/(^|[\s(\[–—])'/g, '$1‘').replace(/'/g, '’').replace(/(^|[\s(\[])"/g, '$1“').replace(/"/g, '”').replace(/ - /g, ' – ');

  let lastFace = 0;
  for (const it of items) {
    const { box } = it, gap = 7, c = document.createElement('article');
    let face = it.tier === 0 ? (it === centre[0] ? 0 : 1) : Math.floor(rnd() * 5);
    if (it.tier && face === lastFace) face = (face + 1) % 5;
    lastFace = face;
    c.className = `clip f${face}${it.tier ? '' : ' centre'}`;
    const small = Math.min(box.w, box.h), n = () => (rnd() * Math.min(15, small * .035)).toFixed(1);
    c.style.cssText = `left:${box.x + gap}px;top:${box.y + gap}px;width:${box.w - 2 * gap}px;height:${box.h - 2 * gap}px;` +
      `--pad:${Math.round(Math.max(20, small * .075))}px;--paper:${(.2 + rnd() * .24).toFixed(2)};` +
      `--cut:polygon(${n()}px ${n()}px,calc(100% - ${n()}px) ${n()}px,calc(100% - ${n()}px) calc(100% - ${n()}px),${n()}px calc(100% - ${n()}px))`;
    const a = el('a', curly(`${it.source}, ${day(it.date)}`));
    a.href = it.url; a.target = '_blank'; a.rel = 'noopener';
    a.setAttribute('aria-label', `Read “${it.title}” at ${it.source}`);
    c.append(el('h2', curly(it.title)), el('p', curly(it.note)), a);
    $('clips').append(c);
    it.el = c; c.item = it;
  }

  // Largest type that fits each clipping.
  const fit = () => {
    for (const { el: c } of items) {
      let lo = 20, hi = 420;
      while (hi - lo > 1) {
        const f = (lo + hi) / 2;
        c.style.setProperty('--f', f + 'px');
        if (c.scrollHeight <= c.clientHeight && c.scrollWidth <= c.clientWidth) lo = f; else hi = f;
      }
      c.style.setProperty('--f', lo * .97 + 'px');
    }
    const h1 = document.querySelector('h1'), pen = document.createElement('canvas').getContext('2d');
    pen.font = getComputedStyle(h1).font;
    const ink = pen.measureText(h1.textContent), up = ink.actualBoundingBoxAscent, down = ink.actualBoundingBoxDescent;
    const k = Math.min((TITLE.bottom - TITLE.top) / (up + down), (W - 2 * B - 300) / h1.offsetWidth);
    // With line-height 1, the baseline sits half the leftover space below the font's ascent.
    const line = 1600, base = (line - ink.fontBoundingBoxAscent - ink.fontBoundingBoxDescent) / 2 + ink.fontBoundingBoxAscent;
    h1.style.transform = `scale(${k}) translateX(-50%)`;
    h1.style.top = TITLE.bottom - B - (base + down) * k + 'px';
  };

  /* ---------- Zoom and pan ---------- */

  const view = { x: 0, y: 0, k: 1 };
  let home = 1, focused = null, flight = 0;
  const narrow = () => innerWidth <= 1000;
  const bars = () => narrow() ? { t: 46, b: 70 } : { t: 18, b: 18 };
  const maxK = () => Math.max(2.6, home * 10);

  const clamp = v => {
    v.k = Math.min(maxK(), Math.max(home, v.k));
    const m = bars(), w = W * v.k, h = H * v.k, usable = innerHeight - m.t - m.b;
    const slackX = Math.min(innerWidth * .3, (v.k / home - 1) * 200), slackY = Math.min(innerHeight * .3, (v.k / home - 1) * 200);
    v.x = w <= innerWidth ? (innerWidth - w) / 2 : Math.min(slackX, Math.max(innerWidth - w - slackX, v.x));
    v.y = h <= usable + 1 ? m.t + (usable - h) / 2 : Math.min(m.t + slackY, Math.max(innerHeight - m.b - h - slackY, v.y));
    return v;
  };
  const draw = () => {
    cover.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.k})`;
    $('out').disabled = $('whole').disabled = view.k <= home * 1.001;
    $('in').disabled = view.k >= maxK() * .999;
  };
  let opening = 0;
  const land = () => { cancelAnimationFrame(flight); clearTimeout(opening); flight = 0; };
  const set = v => { land(); Object.assign(view, clamp(v)); draw(); };

  // Glide so the point under the middle of the screen moves evenly while the scale changes.
  const fly = (target, ms = 750) => {
    land();
    const to = clamp({ ...target }), from = { ...view };
    if (calm.matches) return set(to);
    const start = performance.now(), cx = innerWidth / 2, cy = innerHeight / 2;
    const mid = v => ({ x: (cx - v.x) / v.k, y: (cy - v.y) / v.k });
    const a = mid(from), b = mid(to), ratio = to.k / from.k;
    const step = now => {
      const t = Math.min(1, (now - start) / ms), e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      const k = from.k * ratio ** e, p = Math.abs(ratio - 1) < .01 ? e : (1 - ratio ** -e) / (1 - 1 / ratio);
      view.k = k; view.x = cx - (a.x + (b.x - a.x) * p) * k; view.y = cy - (a.y + (b.y - a.y) * p) * k;
      if (t < 1) flight = requestAnimationFrame(step); else { Object.assign(view, to); flight = 0; }
      draw();
    };
    flight = requestAnimationFrame(step);
  };

  const zoomAt = (px, py, f) => {
    const k = Math.min(maxK(), Math.max(home, view.k * f)), r = k / view.k;
    return { k, x: px - (px - view.x) * r, y: py - (py - view.y) * r };
  };
  const wholeView = () => ({ k: home, x: 0, y: 0 });
  const viewOf = box => {
    const m = bars(), k = Math.min(innerWidth * (narrow() ? .94 : .72) / box.w, (innerHeight - m.t - m.b) * .86 / box.h, maxK());
    return { k, x: innerWidth / 2 - (box.x + box.w / 2) * k, y: m.t + (innerHeight - m.t - m.b) / 2 - (box.y + box.h / 2) * k };
  };
  const seen = () => hint.classList.add('gone');
  const focus = it => { focused?.el.classList.remove('open'); focused = it; it?.el.classList.add('open'); };
  const open = it => { focus(it); seen(); fly(viewOf(it.box)); };
  const leave = () => { focus(null); seen(); };

  const resize = () => {
    const m = bars(), atHome = view.k <= home * 1.001;
    home = Math.min((innerWidth - (narrow() ? 16 : 36)) / W, (innerHeight - m.t - m.b) / H);
    set(focused ? viewOf(focused.box) : atHome ? wholeView() : { ...view });
  };
  addEventListener('resize', resize);

  stage.addEventListener('wheel', e => {
    e.preventDefault(); leave();
    const px = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
    set(zoomAt(e.clientX, e.clientY, Math.exp(-Math.max(-120, Math.min(120, px)) * (e.ctrlKey ? .012 : .0028))));
  }, { passive: false });

  const fingers = new Map();
  let moved = 0;
  const spread = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
  stage.addEventListener('pointerdown', e => {
    if (e.button) return;
    if (!fingers.size) moved = 0;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    land();
  });
  addEventListener('pointermove', e => {
    const p = fingers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    moved += Math.abs(dx) + Math.abs(dy);
    if (fingers.size === 2) {
      const a = spread(); p.x = e.clientX; p.y = e.clientY; const b = spread();
      const z = zoomAt(a.x, a.y, b.d / a.d);
      moved = 99; leave(); set({ k: z.k, x: z.x + b.x - a.x, y: z.y + b.y - a.y });
    } else if (fingers.size === 1 && moved > 6) {
      stage.classList.add('dragging');
      p.x = e.clientX; p.y = e.clientY;
      leave(); set({ k: view.k, x: view.x + dx, y: view.y + dy });
    }
  });
  const lift = e => { fingers.delete(e.pointerId); if (!fingers.size) stage.classList.remove('dragging'); };
  addEventListener('pointerup', lift);
  addEventListener('pointercancel', lift);
  stage.addEventListener('dragstart', e => e.preventDefault());

  // First click brings a clipping close. Its link opens once it is big enough to read.
  stage.addEventListener('click', e => {
    if (e.detail === 0) return; // Enter on a focused link
    const link = e.target.closest('a'), c = e.target.closest('.clip');
    if (moved > 6) return e.preventDefault();
    if (link && parseFloat(getComputedStyle(link).fontSize) * view.k >= 11) return;
    e.preventDefault();
    if (c && c.item !== focused) open(c.item);
    else if (!c || focused) { leave(); fly(wholeView()); }
  });

  // Tabbing from link to link travels across the cover.
  stage.addEventListener('focusin', e => { const c = e.target.closest('.clip'); if (c && e.target.matches(':focus-visible')) open(c.item); });
  stage.addEventListener('scroll', () => { stage.scrollTop = stage.scrollLeft = 0; });

  const centreZoom = f => { leave(); fly(zoomAt(innerWidth / 2, innerHeight / 2, f), 350); };
  $('in').onclick = () => centreZoom(1.8);
  $('out').onclick = () => centreZoom(1 / 1.8);
  $('whole').onclick = () => { leave(); fly(wholeView()); };
  let deck = [];
  $('random').onclick = () => {
    if (!deck.length) deck = [...items].sort(() => Math.random() - .5);
    let it = deck.pop(); if (it === focused && deck.length) it = deck.pop();
    open(it);
  };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const pan = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (pan) { e.preventDefault(); leave(); fly({ k: view.k, x: view.x + pan[0] * innerWidth * .35, y: view.y + pan[1] * innerHeight * .35 }, 250); }
    else if (e.key === '+' || e.key === '=') centreZoom(1.8);
    else if (e.key === '-') centreZoom(1 / 1.8);
    else if (e.key === 'Escape' || e.key === '0') { leave(); fly(wholeView()); }
  });

  const faces = ['400 40px Gloock', '400 40px "League Gothic"', '500 40px "Libre Franklin"', '800 40px "Libre Franklin"', '400 40px Newsreader', '600 40px Newsreader', '600 40px "Zilla Slab"'];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  Promise.race([Promise.all(faces.map(f => document.fonts.load(f))), wait(3000)]).catch(() => {}).then(() => {
    fit(); resize();
    // Open close on the centre, then pull back to show what the picture is made of.
    if (!calm.matches && !document.hidden) { set(viewOf(centre[0].box)); opening = setTimeout(() => fly(wholeView(), 1900), 900); }
    cover.classList.add('ready');
    document.fonts.addEventListener('loadingdone', fit); // a slow connection can deliver fonts late
  });
})();
