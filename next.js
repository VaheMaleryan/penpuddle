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
    const out = $('.typed', el), all = out.textContent; out.innerHTML = '<span class="now"></span><i></i><span class="rest"></span>'; const now = $('.now', out), rest = $('.rest', out); out.setAttribute('aria-label', all); out.setAttribute('role', 'img');
    return { size() { const m = $('.made', el); el.style.minHeight = ''; m.style.transition = 'none'; m.style.gridTemplateRows = '1fr'; el.style.minHeight = el.offsetHeight + 'px'; m.style.gridTemplateRows = ''; void m.offsetHeight; m.style.transition = ''; }, time: 1700, wait: 250, draw(p) { const n = Math.round(p * all.length); now.textContent = all.slice(0, n); rest.textContent = all.slice(n); if (p >= 1) setTimeout(() => el.classList.add('ready'), calm() ? 0 : 450); } };
  },
  /* The visitor writes. Nothing is sent or kept. */
  try(el) {
    const pad = $('.pad', el), canvas = $('canvas', el), c = canvas.getContext('2d'), wipe = $('.wipe', el), pens = $$('[aria-pressed]', el), kinds = [['#17344f', 1], ['#1257d6', 1], ['rgb(255 214 64)', 6]], lines = []; let pen = 0, line = null, w = 0, h = 0, dpr = 1;
    const ghost = $('.hero .ink svg').cloneNode(true); ghost.removeAttribute('style'); ghost.setAttribute('class', 'trace'); pad.prepend(ghost);
    const bit = (l, i) => { const q = l.q, a = q[i - 1], b = q[i], z = q[i - 2] || a; c.globalCompositeOperation = l.pen === 2 ? 'multiply' : 'source-over'; c.strokeStyle = kinds[l.pen][0]; c.lineCap = c.lineJoin = 'round'; c.lineWidth = b[2]; c.beginPath(); c.moveTo((z[0] + a[0]) / 2, (z[1] + a[1]) / 2); c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); c.stroke(); };
    const whole = l => { const q = l.q; if (l.pen === 2) { c.globalCompositeOperation = 'multiply'; c.strokeStyle = kinds[2][0]; c.lineCap = c.lineJoin = 'round'; c.lineWidth = l.base; c.beginPath(); c.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) c.quadraticCurveTo(q[i - 1][0], q[i - 1][1], (q[i - 1][0] + q[i][0]) / 2, (q[i - 1][1] + q[i][1]) / 2); c.lineTo(q.at(-1)[0] + .01, q.at(-1)[1]); c.stroke(); return; } if (q.length < 3) { c.globalCompositeOperation = 'source-over'; c.fillStyle = kinds[l.pen][0]; c.beginPath(); c.arc(q[0][0], q[0][1], l.base * .6, 0, 7); c.fill(); } for (let i = 1; i < q.length; i++) bit(l, i); };
    const all = () => { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); lines.forEach(whole); };
    const add = e => { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, a = line.q.at(-1), far = a ? Math.hypot(x - a[0], y - a[1]) : 0; if (a && far < 1.2) return; const fast = far / Math.max(1, e.timeStamp - line.t), want = line.base * (e.pointerType === 'pen' && e.pressure ? .55 + e.pressure * .9 : clamp(1.22 - fast * .22, .62, 1.22)); line.t = e.timeStamp; line.q.push([x, y, a ? mix(a[2], want, .3) : line.base]); if (line.pen !== 2 && line.q.length > 1) bit(line, line.q.length - 1); };
    canvas.addEventListener('pointerdown', e => { if (line || e.button) return; canvas.setPointerCapture(e.pointerId); line = {id: e.pointerId, pen, base: (standing.matches ? 4.6 : clamp(W / 190, 5, 9)) * kinds[pen][1], q: [], t: e.timeStamp}; lines.push(line); add(e); wipe.disabled = false; e.preventDefault(); });
    canvas.addEventListener('pointermove', e => { if (line?.id !== e.pointerId) return; const more = e.getCoalescedEvents?.() || []; (more.length ? more : [e]).forEach(add); if (line.pen === 2) all(); });
    for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, e => { if (line?.id !== e.pointerId) return; if (line.q.length < 3) whole(line); line = null; });
    pens.forEach((b, i) => b.addEventListener('click', () => { pen = i; pens.forEach((o, k) => o.setAttribute('aria-pressed', k === i)); }));
    wipe.addEventListener('click', () => { lines.length = 0; all(); wipe.disabled = true; });
    return { size() { const r = canvas.clientWidth, t = canvas.clientHeight; dpr = Math.min(3, devicePixelRatio || 1); if (r === w && t === h && canvas.width === Math.round(r * dpr)) return; w = r; h = t; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); all(); } };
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
  /* The app's own way to draw a surface, at the full sharpness of the screen. */
  graph(el) {
    const area = $('.turn', el), canvas = $('canvas', el), c = canvas.getContext('2d', {alpha: false}), n = 44, buttons = $$('.shapes button', el);
    const kinds = [{f: (x, y) => x * x - y * y, r: 5, z: 25}, {f: (x, y) => Math.sin(x) * Math.cos(y), r: 5, z: 1}, {f: (x, y) => Math.cos(Math.hypot(x, y)), r: 7, z: 1}].map(k => ({...k, net: Float64Array.from({length: (n + 1) ** 2}, (_, i) => k.f(k.r * (2 * Math.floor(i / (n + 1)) / n - 1), k.r * (2 * (i % (n + 1)) / n - 1)) / k.z / 2)}));
    let turn = 215, tilt = 28, now = 0, from = kinds[0].net, net = from, part1 = 1, w = 0, h = 0, dpr = 1, x = null, y0 = 0, speed = 0, sight = false, rest = 0, last = 0, on = false;
    const deep = [13, 51, 107], light = [140, 209, 242];
    const paint = () => {
      const a = turn * Math.PI / 180, t = tilt * Math.PI / 180, unit = Math.min(w / (standing.matches ? 1.72 : 1.62), h / 1.52), sa = Math.sin(a), ca = Math.cos(a), st = Math.sin(t), ct = Math.cos(t), mx = w / 2, my = h * .485;
      const X = (u, v) => mx + (v * ca - u * sa) * unit, Y = (u, v, z) => my + ((u * ca + v * sa) * st - z * .8 * ct) * unit;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.lineJoin = 'round';
      const seg = (u, v, z, p, q, r) => { c.moveTo(X(u, v), Y(u, v, z)); c.lineTo(X(p, q), Y(p, q, r)); }, bx = ca > 0 ? -.5 : .5, by = sa > 0 ? -.5 : .5;
      c.strokeStyle = '#d3dae1'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i <= 6; i++) { const s = i / 6 - .5; seg(s, -.5, -.5, s, .5, -.5); seg(-.5, s, -.5, .5, s, -.5); } for (const [u, v] of [[bx, -.5], [bx, .5], [-bx, by]]) seg(u, v, -.5, u, v, .5); seg(bx, -.5, .5, bx, .5, .5); seg(-.5, by, .5, .5, by, .5); c.stroke();
      // Far pieces first. On a square net this is the order of the rows, so nothing has to be sorted.
      const N = n + 1, U = i => ca > 0 ? i : n - 1 - i, V = j => sa > 0 ? j : n - 1 - j, wide = Math.abs(ca) > Math.abs(sa); c.lineWidth = Math.max(.6, unit / 900);
      for (let o = 0; o < n; o++) for (let q = 0; q < n; q++) {
        const i = U(wide ? o : q), j = V(wide ? q : o), k = i * N + j, z = [net[k], net[k + N], net[k + N + 1], net[k + 1]], u = i / n - .5, v = j / n - .5, d = 1 / n, l = clamp((z[0] + z[1] + z[2] + z[3]) / 4 + .5);
        const rgb = m => deep.map((e, i) => Math.round(mix(mix(e, light[i], l), 255, m))).join(' ');
        c.beginPath(); c.moveTo(X(u, v), Y(u, v, z[0])); c.lineTo(X(u + d, v), Y(u + d, v, z[1])); c.lineTo(X(u + d, v + d), Y(u + d, v + d, z[2])); c.lineTo(X(u, v + d), Y(u, v + d, z[3])); c.closePath(); c.fillStyle = `rgb(${rgb(0)})`; c.fill(); c.strokeStyle = `rgb(${rgb(.36)})`; c.stroke();
      }
      const k = kinds[now], big = Math.max(15, unit / 30), word = (s, px, py, strong, align = 'center') => { c.font = `${strong ? 700 : 500} ${strong ? big * 1.2 : big}px "Atkinson Next",Arial,sans-serif`; c.fillStyle = strong ? '#14202b' : '#51606d'; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, clamp(px, 16, w - 16), py); }, m = v => String(v).replace('-', '−'), at = (s, u, v, strong) => word(s, X(u, v), Y(u, v, -.5) + big * .5, strong), nx = -bx, ny = -by;
      at('x', 0, ny * 1.16, 1); at(m(-k.r), -.46, ny * 1.14); at(m(k.r), .46, ny * 1.14); at('y', nx * 1.16, 0, 1); at(m(-k.r), nx * 1.14, -.46); at(m(k.r), nx * 1.14, .46);
      const edge = [[-.5, -.5], [-.5, .5], [.5, -.5], [.5, .5]].reduce((a, b) => X(...b) < X(...a) ? b : a), ex = X(...edge), top = Y(...edge, .5), low = Y(...edge, -.5); c.strokeStyle = '#8a96a1'; c.beginPath(); c.moveTo(ex, top); c.lineTo(ex, low); c.stroke(); word(m(k.z), ex - 8, top, 0, 'right'); word(m(-k.z), ex - 8, low - big * .6, 0, 'right'); word('z', ex - big, (top + low) / 2, 1);
      area.setAttribute('aria-valuenow', ((Math.round(turn) % 360) + 360) % 360);
    };
    const run = t => { const d = Math.min(50, t - last || 16); last = t; if (part1 < 1) { part1 = clamp(part1 + d / 750); const e = ease(part1), b = kinds[now].net; net = b.map((z, i) => mix(from[i], z, e)); } if (x == null) { turn += speed * d / 16; if (rest > 0 && !calm()) { rest -= d; speed = mix(speed, .16 * clamp(rest / 1500), .04); } else speed *= .95 ** (d / 16); if (Math.abs(speed) < .004) speed = 0; } paint(); if (sight && (part1 < 1 || speed || rest > 0 && !calm() || x != null)) requestAnimationFrame(run); else on = false; }, go = () => { if (!on) { on = true; last = 0; requestAnimationFrame(run); } };
    area.addEventListener('pointerdown', e => { x = e.clientX; y0 = e.clientY; speed = rest = 0; area.setPointerCapture(e.pointerId); go(); });
    area.addEventListener('pointermove', e => { if (x == null) return; const d = -(e.clientX - x) * 200 / Math.min(w, 1100); speed = mix(speed, d, .5); turn += d; if (e.pointerType !== 'touch') tilt = clamp(tilt + (e.clientY - y0) * .15, 8, 80); x = e.clientX; y0 = e.clientY; });
    for (const t of ['pointerup', 'pointercancel']) area.addEventListener(t, () => { x = null; if (calm()) speed = 0; });
    area.addEventListener('keydown', e => { const d = {ArrowLeft: 6, ArrowRight: -6}[e.key]; if (d) { e.preventDefault(); rest = 0; turn += d; go(); } });
    buttons.forEach((b, i) => b.addEventListener('click', () => { if (i === now) return; from = net; now = i; part1 = calm() ? .999 : 0; buttons.forEach((o, k) => o.setAttribute('aria-pressed', k === i)); go(); }));
    new IntersectionObserver(l => { sight = l.at(-1).isIntersecting; if (sight) go(); }).observe(area);
    return { size() { w = area.clientWidth; h = area.clientHeight; dpr = Math.min(3, devicePixelRatio || 1, 3600 / w); canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); paint(); }, seen() { rest = 12000; go(); } };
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
