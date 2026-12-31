/* Pen Puddle. Every picture and film is the real app. The page scrolls like any page: nothing is held and nothing follows the scroll.
   Each part plays once by the clock when it comes into sight; `p` goes from 0 to 1 in `time` milliseconds. */
(() => {
'use strict'; document.documentElement.classList.add('js');
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const less = matchMedia('(prefers-reduced-motion:reduce)'), standing = matchMedia('(max-aspect-ratio:1/1)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), part = (p, a, b) => clamp((p - a) / (b - a)), ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
let W = 0, H = 0; const calm = () => less.matches;
const move = (el, x, y, more = '') => { el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)${more}`; };

/* Handwriting: every stroke in its order, as long as a hand needs for it. */
const write = (el, wait = 0) => { const ink = $('.ink', el); if (!ink || calm()) return; let at = wait; for (const p of $$('path', ink)) { const long = p.getTotalLength() / (p.ownerSVGElement.viewBox.baseVal.width || 1), time = 70 + long * 900; p.style.strokeDasharray = '1 2'; p.animate([{strokeDashoffset: 1.02, opacity: 0}, {strokeDashoffset: 1, opacity: 1, offset: .01}, {strokeDashoffset: 0, opacity: 1}], {duration: time, delay: at, easing: 'ease-in-out', fill: 'both'}); at += time + 45; } ink.classList.add('written'); };

const plans = {
  wall(el) {
    for (const line of $$('.line', el)) { const twin = line.firstElementChild.cloneNode(true); twin.setAttribute('aria-hidden', 'true'); $$('img', twin).forEach(i => i.alt = ''); line.append(twin); }
    const b = $('.play', el); let stopped = false, inSight = false; const go = () => { el.classList.toggle('run', inSight && !stopped); b.setAttribute('aria-pressed', String(stopped)); b.setAttribute('aria-label', stopped ? 'Move the pages' : 'Stop the pages'); };
    b.addEventListener('click', () => { stopped = !stopped; go(); }); new IntersectionObserver(l => { inSight = l.at(-1).isIntersecting; go(); }).observe(el);
    return { size() { b.hidden = calm(); } };
  },
  /* The iPad stands up once. */
  hero(el) { const pad = $('.ipad', el); return { time: 1500, wait: 350, draw(p) { const t = 1 - (1 - p) ** 3; pad.style.transform = p < 1 ? `rotateX(${(24 * (1 - t)).toFixed(2)}deg) scale(${mix(.94, 1, t).toFixed(4)})` : 'none'; } }; },
  ask(el) {
    const out = $('.typed', el), all = out.textContent; out.innerHTML = '<span class="now"></span><i></i><span class="rest"></span>'; const now = $('.now', out), rest = $('.rest', out); out.parentElement.setAttribute('aria-label', all); out.parentElement.setAttribute('role', 'img');
    return { time: 2300, wait: 250, draw(p) { const n = Math.round(p * all.length); now.textContent = all.slice(0, n); rest.textContent = all.slice(n); } };
  },
  lessons(el) { const list = $$('.list picture', el); return { watch: $('.list', el), time: 3400, wait: 500, draw(p) { const n = Math.min(7, Math.floor(p * 8)); list.forEach((l, i) => l.classList.toggle('on', i === n)); } }; },
  /* Ticks, then the camera goes to the mistake and to the note. Places in points of the page, 760 wide. */
  check(el) {
    const cam = $('.camera', el), view = $('.view', el), paper = $('.paper', el), marks = $$('.mark', el), tall = 760 * 1445 / 1820, k = () => paper.offsetWidth / 760;
    const boxes = [[290, 196, 52, 44], [422, 260, 52, 44], [258, 324, 52, 44], [140, 384, 88, 62], [408, 376, 322, 100]], times = [[.02, .08], [.12, .18], [.22, .28], [.5, .6], [.84, .97]];
    return {
      watch: view, time: 6800, wait: 300,
      draw(p) {
        marks.forEach((m, i) => { const [x, y, w, h] = boxes[i], t = part(p, ...times[i]); m.style.clipPath = `inset(${y / tall * 100}% ${100 - (x + w * t) / 7.6}% ${100 - (y + h) / tall * 100}% ${x / 7.6}%)`; });
        const u0 = k(), near = W / (standing.matches ? 330 : 425) / u0, both = W / 690 / u0, a = ease(part(p, .32, .47)), b = ease(part(p, .66, .81)), s = mix(near, both, b), u = k();
        const room = view.offsetHeight, top = s => { const see = room / (u0 * s), mid = 416 - see / 2; if (mid < 150) return mid; const line = [160, 248, 312].reduce((a, b) => Math.abs(b - mid) < Math.abs(a - mid) ? b : a); return line + see > 505 ? line : mid; };
        const tx = W / 2 - mix(standing.matches ? 184 : 250, 405, b) * u * s, ty = -mix(top(near), top(both), b) * u * s;
        cam.style.transform = `translate3d(${(Math.min(0, tx) * a).toFixed(2)}px,${(ty * a).toFixed(2)}px,0) scale(${mix(1, s, a).toFixed(4)})`;
      }
    };
  },
  /* The ink is uncovered along the real pen paths. No pen is drawn. */
  file(el) {
    const pad = $('.ipad', el), done = $('.done', el), img = $('.done img', el), canvas = $('canvas', el), c = canvas.getContext('2d'); let ink, sheet, key = '', now = 0, at = 0;
    const read = () => fetch('ink/file.json').then(r => r.json()).then(j => { ink = {}; for (const way of ['wide', 'tall']) { const f = j[way], bottom = (1 - f[1]) / (f[2] / 760 * (way === 'wide' ? 4 / 3 : 3 / 4)); let total = 0; ink[way] = {f, all: j.ink[1].filter(s => s[2] / 5 < bottom).map(s => { const q = [[s[1] / 5, s[2] / 5]], d = [0]; for (let i = 3; i < s.length; i += 2) { const l = q.at(-1), x = l[0] + s[i] / 5, y = l[1] + s[i + 1] / 5; d.push(d.at(-1) + Math.hypot(x - l[0], y - l[1])); q.push([x, y]); } const start = total + 6; total = start + Math.max(7, d.at(-1)); return {w: s[0] + (s[0] > 12 ? 1 : 2.4), q, d, start, end: total}; })}; ink[way].total = total; } });
    const make = () => { const r = $('.screen', el), dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(r.clientWidth * dpr), h = Math.round(r.clientHeight * dpr), k = `${img.currentSrc}${w}`; if (!img.naturalWidth || !w || k === key) return; key = k; canvas.width = w; canvas.height = h; now = at = 0; sheet = null; createImageBitmap(img, {resizeWidth: w, resizeHeight: h, resizeQuality: 'high'}).then(b => { if (key === k) { sheet = c.createPattern(b, 'no-repeat'); dirty(); } }); };
    return {
      load() { read().then(dirty); img.loading = 'eager'; img.decode().then(make, () => {}); },
      time: 6000, wait: 300, size() { make(); },
      draw(p) {
        const t = p; done.classList.toggle('on', t >= 1); if (!ink || !sheet) return; const way = standing.matches ? 'tall' : 'wide', {f, all, total} = ink[way], want = t * total;
        if (want < now) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); now = at = 0; } if (t >= 1 || want === now) return;
        const k = f[2] * canvas.width / 760; c.setTransform(k, 0, 0, k, f[0] * canvas.width, f[1] * canvas.height); sheet.setTransform(new DOMMatrix([1 / k, 0, 0, 1 / k, -f[0] * canvas.width / k, -f[1] * canvas.height / k])); c.strokeStyle = sheet; c.lineCap = c.lineJoin = 'round';
        for (; at < all.length; at++) { const s = all[at]; if (want < s.start) break; const len = s.d.at(-1), a = Math.max(0, part(now, s.start, s.end) * len - 3), b = part(want, s.start, s.end) * len; c.lineWidth = s.w; c.beginPath(); let on = false, last = s.q[0]; for (let i = 0; i < s.q.length; i++) { const d = s.d[i]; if (d > b) { const t = (b - s.d[i - 1]) / (d - s.d[i - 1] || 1), x = mix(last[0], s.q[i][0], t), y = mix(last[1], s.q[i][1], t); if (!on) c.moveTo(...last); c.lineTo(x, y); break; } if (d >= a || s.d[i + 1] > a) { on ? c.lineTo(...s.q[i]) : c.moveTo(...s.q[i]); on = true; } last = s.q[i]; } if (s.q.length < 3) c.lineTo(last[0] + .1, last[1]); c.stroke(); if (want < s.end) break; }
        now = want;
      }
    };
  },
  neat(el) {
    const split = $('.split', el), range = $('input', el); let used = false; const set = v => { split.style.setProperty('--at', v / 100 * split.clientWidth + 'px'); };
    range.addEventListener('input', () => { used = true; set(range.value); });
    // It moves once across by itself, so that people see what it does.
    return { size() { set(range.value); }, seen() { if (calm() || used) return; const start = performance.now(), go = n => { if (used) return; const t = clamp((n - start) / 2200), v = mix(66, 33, ease(t)); range.value = v; set(v); if (t < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); } };
  },
  /* Four clear steps: the page comes to the middle; its background goes; the heart rises; the page leaves and the heart grows. */
  heart(el) {
    const sheet = $('.sheet', el), clear = $('.s1', el), empty = $('.s2', el), edge = $('.edge', el), [shade, heart] = $$('.cut', el), h2 = $('h2', el); let a, b;
    return {
      watch: $('.mid', el), time: 5800, wait: 0,
      size() { const u = sheet.offsetWidth / 1520, top = h2.offsetTop + h2.offsetHeight + H * .03, room = H - top - H * .04, h = Math.min(room, W * .86 / 636 * 929.7), w = h * 636 / 929.7; heart.style.width = shade.style.width = w + 'px'; a = [sheet.offsetLeft + 442.3 * u, sheet.offsetTop + 137 * u, 636 * u / w]; b = [(W - w) / 2, top + (room - h) / 2]; },
      draw(p) {
        const come = ease(part(p, 0, .13)), go = part(p, .22, .44), rise = ease(part(p, .54, .67)), away = ease(part(p, .72, .93)), x = mix(22.5, 77.5, ease(go));
        clear.style.clipPath = `inset(0 ${go <= 0 ? 100 : go >= 1 ? 0 : 100 - x}% 0 0)`; edge.style.opacity = go > 0 && go < 1 ? 1 : 0; edge.style.left = x + '%'; empty.style.opacity = p > .5 ? 1 : 0;
        move(sheet, 0, (1 - come) * H * .16 + away * H * 1.1, ` rotate(${(away * 5).toFixed(2)}deg)`);
        const s = mix(a[2] * (1 + .07 * rise), 1, away), lift = a[2] * .035 * rise * (1 - away), w = heart.offsetWidth, h = heart.offsetHeight, hx = mix(a[0], b[0], away) - w * lift, hy = mix(a[1], b[1], away) - h * lift * 1.6;
        heart.style.opacity = p > .49 ? 1 : 0; move(heart, hx, hy, ` scale(${s.toFixed(4)})`); shade.style.opacity = (.42 * rise * (1 - away)).toFixed(3); move(shade, hx + w * .03 * rise, hy + h * .05 * rise, ` scale(${s.toFixed(4)})`);
      }
    };
  },
  graph(el) {
    const area = $('.turn', el), canvas = $('canvas', el), c = canvas.getContext('2d'), n = 60, frames = []; let angle = 0, shown = -1, x = null, speed = 0;
    const paint = () => { let i = ((Math.round(angle) % n) + n) % n; if (!frames[i]?.ready) { for (let k = 1; k < 5; k++) { const j = (i - i % 4 + k * 0) % n; if (frames[j]?.ready) { i = j; break; } } } if (i === shown || !frames[i]?.ready) return; shown = i; c.drawImage(frames[i], 0, 0, canvas.width, canvas.height); area.setAttribute('aria-valuenow', (((Math.round(angle) * 6) % 360) + 360) % 360); };
    const glide = () => { if (x != null || Math.abs(speed) < .02) return; angle += speed; speed *= .94; paint(); requestAnimationFrame(glide); };
    area.addEventListener('pointerdown', e => { x = e.clientX; speed = 0; area.setPointerCapture(e.pointerId); }); area.addEventListener('pointermove', e => { if (x == null) return; speed = (e.clientX - x) / W * 40; angle += speed; x = e.clientX; paint(); }); for (const t of ['pointerup', 'pointercancel']) area.addEventListener(t, () => { x = null; if (!calm()) glide(); });
    area.addEventListener('keydown', e => { const d = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (d) { e.preventDefault(); angle += d; paint(); } });
    return { load() { [...Array(n).keys()].sort((a, b) => (a % 4 ? 1 : 0) - (b % 4 ? 1 : 0)).forEach(i => { const m = frames[i] = new Image(); m.src = `turn/w${String(i).padStart(2, '0')}.webp`; m.decode().then(() => { m.ready = true; paint(); }, () => {}); }); }, seen() { if (!calm()) { speed = 1.1; glide(); } } };
  },
  cover(el) {
    const tall = 760 * 1527 / 1820, boxes = [[452, 162, 160, 60], [142, 256, 124, 62], [468, 288, 124, 62], [126, 380, 144, 54], [488, 400, 192, 54]], under = $$('.under', el), taps = $$('.tap', el);
    const set = (i, on) => { const [x, y, w, h] = boxes[i], a = y / tall * 100, b = 100 - (y + h) / tall * 100, l = x / 7.6, r = 100 - (x + w) / 7.6; under[i].style.clipPath = `inset(${a}% ${r}% ${on ? b : 100 - a}% ${l}%)`; taps[i].setAttribute('aria-pressed', on); };
    boxes.forEach(([x, y, w, h], i) => { Object.assign(taps[i].style, {left: x / 7.6 + '%', top: y / tall * 100 + '%', width: w / 7.6 + '%', height: h / tall * 100 + '%'}); set(i, false); taps[i].addEventListener('click', () => set(i, taps[i].getAttribute('aria-pressed') !== 'true')); });
    return { seen() { if (!calm()) setTimeout(() => set(1, true), 900); } };
  }
};

/* Subjects: the names change both screens at once. */
const pictures = (id, el, kind) => { const p = el.querySelector('picture.' + kind), next = p.cloneNode(true); for (const s of next.querySelectorAll('source')) s.srcset = s.srcset.replace(/(planT?|workT?)-[a-z]+/g, `$1-${id}`); const i = next.querySelector('img'); i.src = i.getAttribute('src').replace(/-[a-z]+\.webp/, `-${id}.webp`); i.loading = 'eager'; i.alt = `A page in Pen Puddle: ${names[id]}.`; return {p, next, i}; };
const names = {}; let chosen = 'health', asked = 0;
const middle = (id, behavior) => { const row = $('.fields'), b = $(`[data-field=${id}]`, row); row.scrollTo({left: b.offsetLeft - row.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: calm() ? 'auto' : behavior}); };
function choose(id) {
  if (id === chosen) return; const hero = $('.hero'), mine = ++asked; chosen = id; $$('[data-field]').forEach(b => b.setAttribute('aria-pressed', b.dataset.field === id)); middle(id, 'smooth');
  const now = pictures(id, hero, 'work'); now.next.style.visibility = 'hidden'; now.next.classList.remove('fresh'); $('.hero .screen').append(now.next);
  now.i.decode().catch(() => {}).then(() => { if (mine !== asked) { now.next.remove(); return; } $$('.hero .work').forEach(p => { if (p !== now.next) setTimeout(() => p.remove(), 650); }); now.next.style.visibility = ''; now.next.classList.add('fresh'); });
}

const parts = $$('[data-part]').map(el => { const plan = plans[el.dataset.part]?.(el) || {}; return {el, plan, p: 0, start: 0, dirty: false}; });
let running = false; const wake = () => { if (!running) { running = true; requestAnimationFrame(frame); } }, dirty = () => { parts.forEach(s => s.dirty = true); wake(); };
function frame(t) {
  let busy = false;
  for (const s of parts) { if (!s.plan.draw) continue; if (s.start && s.p < 1) { s.p = calm() ? 1 : clamp((t - s.start - (s.plan.wait || 0)) / s.plan.time); s.dirty = true; busy = busy || s.p < 1; } if (s.dirty) { s.dirty = false; s.plan.draw(s.p); } }
  if (busy) requestAnimationFrame(frame); else running = false;
}
function measure() { document.documentElement.classList.toggle('calm', calm()); W = document.documentElement.clientWidth; H = $('.heart').offsetHeight; for (const s of parts) { if (calm()) s.p = 1; s.plan.size?.(); } middle(chosen, 'auto'); dirty(); }

$$('[data-field]').forEach(b => { names[b.dataset.field] = b.textContent; b.addEventListener('click', () => { mineNow = true; choose(b.dataset.field); }); }); let mineNow = false; for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { mineNow = true; }, {once: true});
// The names take turns once around, until someone taps or scrolls.
{ const all = Object.keys(names), from = all.indexOf(chosen), ids = [...all.slice(from), ...all.slice(0, from)]; let i = 0; const go = setInterval(() => { if (mineNow || calm() || scrollY > innerHeight * .3 || ++i > ids.length) return clearInterval(go); if (!document.hidden) choose(ids[i % ids.length]); }, 2800); }

measure(); let w0 = innerWidth, h0 = innerHeight;
addEventListener('resize', () => { if (innerWidth === w0 && Math.abs(innerHeight - h0) < 130 && standing.matches) return; w0 = innerWidth; h0 = innerHeight; measure(); }); less.addEventListener('change', measure); document.fonts?.ready.then(measure); addEventListener('load', measure); 
write($('.hero'), 500); { const e = new IntersectionObserver(l => { if (l.at(-1).isIntersecting) { e.disconnect(); write($('.end'), 200); } }, {threshold: .35}); e.observe($('.end')); }
const far = new IntersectionObserver(l => l.forEach(e => { if (!e.isIntersecting) return; const s = parts.find(s => s.el === e.target); far.unobserve(e.target); $$('img', s.el).forEach(i => { i.loading = 'eager'; if (s.plan.draw) i.decode?.().catch(() => {}); }); s.plan.load?.(); }), {rootMargin: '120% 0px'});
const seen = new IntersectionObserver(l => l.forEach(e => { if (!e.isIntersecting) return; seen.unobserve(e.target); const s = parts.find(s => (s.plan.watch || s.el) === e.target); s.el.classList.add('seen'); s.plan.seen?.(); if (s.plan.draw) { s.start = performance.now(); wake(); } }), {rootMargin: '0px 0px -45% 0px'});
parts.forEach(s => { far.observe(s.el); seen.observe(s.plan.watch || s.el); });

/* The button comes back when someone scrolls up, so that it never lies on a headline while they look. */
const later = $('.later'), hero = $('.hero'), end = $('.end'); let past = false, over = false, up = false, y0 = scrollY; const show = () => later.classList.toggle('on', past && !over && up);
new IntersectionObserver(l => { past = !l.at(-1).isIntersecting; show(); }).observe(hero); new IntersectionObserver(l => { over = l.at(-1).isIntersecting; show(); }).observe(end);
addEventListener('scroll', () => { const d = scrollY - y0; if (Math.abs(d) < 12) return; y0 = scrollY; if (up !== d < 0) { up = d < 0; show(); } }, {passive: true});

/* Films play while they are in sight. */
$$('video[data-film]').forEach(v => {
  const b = $('.play', v.parentElement); let stopped = calm(), inSight = false;
  const go = () => { b.setAttribute('aria-pressed', String(stopped)); b.setAttribute('aria-label', stopped ? 'Play the film' : 'Pause the film'); if (inSight && !stopped) { if (!v.dataset.on) { v.dataset.on = 1; $$('source', v).forEach(s => s.src = s.dataset.src); v.load(); } v.play().catch(() => {}); } else v.pause(); };
  b.hidden = false; b.addEventListener('click', () => { stopped = !stopped; inSight = true; go(); }); less.addEventListener('change', () => { stopped = calm(); go(); });
  new IntersectionObserver(l => { const now = l.at(-1).intersectionRatio >= .4; if (now && !inSight && !v.loop) v.currentTime = 0; inSight = now; go(); }, {threshold: [0, .4]}).observe(v);
});

/* Apple's button. It appears when the address is there. */
const store = $('meta[name=app-store-address]')?.content;
if (store && /^https:\/\/apps\.apple\.com\//.test(store)) { const a = document.createElement('a'), i = new Image(); a.href = store; i.src = 'app-store-badge.svg'; i.alt = 'Download on the App Store'; i.height = 60; a.append(i); $('.soon').replaceChildren(a); $('.act').remove(); $('.soon').classList.add('store'); $$('.go.small').forEach(g => { g.href = store; g.textContent = 'Get the app'; }); }
})();
