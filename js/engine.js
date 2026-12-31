// Boya motoru: katmanlar, sprey uçları, kuruma/akma, geri alma, görünüm ve kalem/parmak girişi.
const CAPS = {
  tebesir:  { ad: 'Tebeşir', uz: 'Taslak için tozlu ince çizgi', r: [3, 22], d: 7, f: .55, sp: .3, ext: 1.15, k: 'grain' },
  skinny:   { ad: 'Skinny', uz: 'İnce uç: kontur ve ayrıntı', r: [4, 40], d: 12, f: .5, sp: .14, ext: 1.5, k: 'spray', a: 1.18, b: .55, g: .25, sk: .16 },
  standart: { ad: 'Standart', uz: 'Her işe yarayan uç', r: [12, 95], d: 36, f: .3, sp: .13, ext: 1.6, k: 'spray', a: 1.35, b: .3, g: .5, sk: .5 },
  fat:      { ad: 'Fat cap', uz: 'Kalın uç: dolgu ve hızlı hat', r: [36, 210], d: 90, f: .28, sp: .12, ext: 1.5, k: 'spray', a: 1.3, b: .45, g: .5, sk: .9 },
  soft:     { ad: 'Soft', uz: 'Uzaktan toz: geçiş ve ışıma', r: [50, 360], d: 150, f: .075, sp: .12, ext: 1.7, k: 'spray', a: 1.6, b: -.2, g: .9, sk: .8 },
  kesik:    { ad: 'Kesik uç', uz: 'Yöne göre kalınlaşan imza ucu', r: [6, 95], d: 26, k: 'nib' },
  marker:   { ad: 'Marker', uz: 'Dolu, net ve akan kalem', r: [3, 60], d: 14, k: 'pen' },
  rulo:     { ad: 'Rulo', uz: 'Zemin için geniş şerit', r: [30, 180], d: 90, f: .95, sp: .09, ext: 1.02, k: 'roll' },
  sicrat:   { ad: 'Sıçratma', uz: 'Damla ve leke saçar', r: [30, 260], d: 110, k: 'splat', sp: .5 },
  silgi:    { ad: 'Silgi', uz: 'Seçili katmandan siler', r: [5, 220], d: 40, f: .6, sp: .14, ext: 1.3, k: 'spray', a: 1.15, b: .6, g: .1, sk: 0, erase: 1 },
};

function Engine(main, over, o) {
  const W = Piece.W, H = Piece.H, TILE = 400, TX = W / TILE, TY = H / TILE, N = 5, ST = 160;
  const cx = main.getContext('2d', { alpha: false }), ox = over.getContext('2d');
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const E = {
    W, H, view: { x: 0, y: 0, s: 1, a: 0 }, cw: 0, ch: 0, dpr: 1, layer: 4, layers: [], wall: null, mask: null, maskPath: null, maskOut: false,
    tool: { cap: 'skinny', size: 12, flow: 1, color: '#111111', fin: 'normal' },
    opt: { smooth: .45, drip: 1, tilt: 1, sym: 0, line: 0, sound: 1, pen: 'auto' }, penSeen: false, pressureReal: false, bg: '#cfcfcb',
    mode: 'paint', stencil: null, on: o || {},
  };
  const emit = (k, ...a) => E.on[k] && E.on[k](...a);
  for (let i = 0; i < N; i++) E.layers.push({ cv: null, ctx: null, vis: true, op: 1, dirty: false });
  const L = i => { const l = E.layers[i]; if (!l.cv) { l.cv = mk(W, H); l.ctx = l.cv.getContext('2d'); } return l; };

  // ---- görünüm
  const toWall = (x, y) => { const v = E.view, c = Math.cos(-v.a), s = Math.sin(-v.a), u = x - v.x, w = y - v.y; return [(u * c - w * s) / v.s, (u * s + w * c) / v.s]; };
  const toScr = (x, y) => { const v = E.view, c = Math.cos(v.a) * v.s, s = Math.sin(v.a) * v.s; return [x * c - y * s + v.x, x * s + y * c + v.y]; };
  const setV = c => { const v = E.view, k = v.s * E.dpr, a = Math.cos(v.a) * k, b = Math.sin(v.a) * k; c.setTransform(a, b, -b, a, v.x * E.dpr, v.y * E.dpr); };
  E.toWall = toWall; E.toScr = toScr; E.setV = setV;
  let full = true, dr = null, raf = 0;
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const all = () => { full = true; kick(); emit('view'); };
  const touch = (x0, y0, x1, y1) => { dr = dr ? [Math.min(dr[0], x0), Math.min(dr[1], y0), Math.max(dr[2], x1), Math.max(dr[3], y1)] : [x0, y0, x1, y1]; };
  E.redraw = all;

  E.resize = () => {
    const r = main.parentElement.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    if (!r.width || (r.width === E.cw && r.height === E.ch && d === E.dpr)) return;
    const c = E.cw ? toWall(E.cw / 2, E.ch / 2) : null;
    E.cw = r.width; E.ch = r.height; E.dpr = d;
    for (const k of [main, over]) { k.width = Math.round(r.width * d); k.height = Math.round(r.height * d); }
    if (c) { const p = toScr(...c); E.view.x += E.cw / 2 - p[0]; E.view.y += E.ch / 2 - p[1]; }
    all();
  };
  let anim = 0;
  E.fit = (b, ins = { l: 0, t: 0, r: 0, b: 0 }, smooth) => {
    b = b || { x: 0, y: 0, w: W, h: H };
    const aw = E.cw - ins.l - ins.r, ah = E.ch - ins.t - ins.b, s = G.clamp(Math.min(aw / b.w, ah / b.h), .08, 5), t = { s, a: 0, x: ins.l + aw / 2 - (b.x + b.w / 2) * s, y: ins.t + ah / 2 - (b.y + b.h / 2) * s };
    cancelAnimationFrame(anim);
    if (!smooth || matchMedia('(prefers-reduced-motion: reduce)').matches) { E.view = t; return all(); }
    const f = { ...E.view }, t0 = performance.now();
    f.a = Math.atan2(Math.sin(f.a), Math.cos(f.a));
    const go = n => { const k = Math.min(1, (n - t0) / 320), e = 1 - (1 - k) ** 3; for (const q of ['x', 'y', 's', 'a']) E.view[q] = G.lerp(f[q], t[q], e); all(); if (k < 1) anim = requestAnimationFrame(go); };
    anim = requestAnimationFrame(go);
  };
  E.zoom = (k, x = E.cw / 2, y = E.ch / 2) => { const p = toWall(x, y); E.view.s = G.clamp(E.view.s * k, .08, 9); const q = toScr(...p); E.view.x += x - q[0]; E.view.y += y - q[1]; all(); };

  function draw() {
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.save();
    if (!full && dr) {
      const ps = [[dr[0], dr[1]], [dr[2], dr[1]], [dr[2], dr[3]], [dr[0], dr[3]]].map(p => toScr(...p)), xs = ps.map(p => p[0] * E.dpr), ys = ps.map(p => p[1] * E.dpr);
      const x0 = Math.floor(Math.min(...xs)) - 2, y0 = Math.floor(Math.min(...ys)) - 2; cx.beginPath(); cx.rect(x0, y0, Math.ceil(Math.max(...xs)) + 2 - x0, Math.ceil(Math.max(...ys)) + 2 - y0); cx.clip();
    } else { cx.fillStyle = E.bg; cx.fillRect(0, 0, main.width, main.height); }
    setV(cx); cx.imageSmoothingEnabled = E.view.s * E.dpr < 4;
    if (E.wall) cx.drawImage(E.wall.base, 0, 0, W, H);
    for (const l of E.layers) if (l.cv && l.vis) { cx.globalAlpha = l.op; cx.drawImage(l.cv, 0, 0); }
    cx.globalAlpha = 1;
    if (E.wall) { cx.globalCompositeOperation = 'multiply'; cx.drawImage(E.wall.rel, 0, 0, W, H); cx.globalCompositeOperation = 'source-over'; }
    cx.restore(); full = false; dr = null;
  }

  // ---- uç damgaları
  const masks = {}, tints = new Map();
  function stampMask(cap) {
    if (masks[cap]) return masks[cap];
    const c = CAPS[cap], out = [], R = G.rng(cap.length * 97 + 3), sm = (a, b, x) => { const t = G.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    for (let v = 0; v < 4; v++) {
      const k = mk(ST, ST), x = k.getContext('2d'), im = x.createImageData(ST, ST);
      const streak = Array.from({ length: ST }, () => .7 + .3 * R.f());
      for (let j = 0; j < ST; j++) for (let i = 0; i < ST; i++) {
        const u = (i + .5 - ST / 2) / (ST / 2) * c.ext, w = (j + .5 - ST / 2) / (ST / 2) * c.ext, d = Math.hypot(u, w), n = R.f(); let a = 0;
        if (c.k === 'grain') a = d < 1 ? (n > .42 ? n : 0) * sm(1.05, .5, d) : 0;
        else if (c.k === 'roll') a = Math.abs(u) < .22 && Math.abs(w) < 1 ? streak[j] * (n > .1 ? 1 : .2) * sm(.22, .1, Math.abs(u)) : 0;
        else { const p = sm(c.a, c.b, d); a = p * (1 - c.g + c.g * 2 * n * (n < p + .25 ? 1 : 0)); }
        const q = (j * ST + i) * 4; im.data[q] = im.data[q + 1] = im.data[q + 2] = 255; im.data[q + 3] = Math.min(255, a * 255);
      }
      x.putImageData(im, 0, 0); out.push(k);
    }
    return masks[cap] = out;
  }
  function stamp(cap, col, fin) {
    const key = cap + col + fin; let t = tints.get(key);
    if (t) { tints.delete(key); tints.set(key, t); return t; }
    t = stampMask(cap).map((m, i) => {
      const k = mk(ST, ST), x = k.getContext('2d'); x.drawImage(m, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, ST, ST);
      if (fin === 'krom' || fin === 'altin') { x.globalCompositeOperation = 'source-atop'; const R = G.rng(i + 5); for (let q = 0; q < 1500; q++) { x.fillStyle = R.chance(.5) ? 'rgba(255,255,255,.85)' : 'rgba(20,16,10,.4)'; x.fillRect(R.r(0, ST), R.r(0, ST), 1.6, 1.6); } }
      return k;
    });
    tints.set(key, t); if (tints.size > 40) tints.delete(tints.keys().next().value);
    return t;
  }

  // ---- geri alma (karo tabanlı)
  const undo = [], redo = []; let rec = null; const LIM = 260;
  const pool = []; const freeT = r => { for (const t of r.tiles.values()) if (pool.length < 40) pool.push(t); };
  const count = a => a.reduce((s, r) => s + r.tiles.size, 0);
  function begin(layer) { rec = { layer, tiles: new Map() }; }
  function guard(l, x0, y0, x1, y1) {
    if (!rec) return;
    const a = Math.max(0, Math.floor(x0 / TILE)), b = Math.min(TX - 1, Math.floor(x1 / TILE)), c = Math.max(0, Math.floor(y0 / TILE)), d = Math.min(TY - 1, Math.floor(y1 / TILE));
    for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const k = j * TX + i; if (rec.tiles.has(k)) continue; const t = pool.pop() || mk(TILE, TILE), x = t.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(l.cv, i * TILE, j * TILE, TILE, TILE, 0, 0, TILE, TILE); rec.tiles.set(k, t); }
  }
  function commit() {
    if (rec && rec.tiles.size) { undo.push(rec); redo.splice(0).forEach(freeT); while (count(undo) > LIM && undo.length > 1) freeT(undo.shift()); E.layers[rec.layer].dirty = true; emit('change'); }
    rec = null; emit('hist', undo.length, redo.length);
  }
  function swap(r) {
    const l = L(r.layer); const tmp = mk(TILE, TILE), t2 = tmp.getContext('2d');
    for (const [k, t] of r.tiles) {
      const x = (k % TX) * TILE, y = Math.floor(k / TX) * TILE, c = t.getContext('2d');
      t2.globalCompositeOperation = 'copy'; t2.drawImage(l.cv, x, y, TILE, TILE, 0, 0, TILE, TILE);
      l.ctx.save(); l.ctx.setTransform(1, 0, 0, 1, 0, 0); l.ctx.clearRect(x, y, TILE, TILE); l.ctx.drawImage(t, x, y); l.ctx.restore();
      c.globalCompositeOperation = 'copy'; c.drawImage(tmp, 0, 0); touch(x, y, x + TILE, y + TILE);
    }
    l.dirty = true; kick(); emit('change');
  }
  E.undo = () => { drips.length = 0; if (st) cancelStroke(); if (rec) commit(); const r = undo.pop(); if (r) { swap(r); redo.push(r); } emit('hist', undo.length, redo.length); return !!r; };
  E.redo = () => { const r = redo.pop(); if (r) { swap(r); undo.push(r); } emit('hist', undo.length, redo.length); return !!r; };
  E.reset = () => { drips.length = 0; st = null; rec = null; undo.splice(0).forEach(freeT); redo.splice(0).forEach(freeT); for (const l of E.layers) { if (l.cv) { l.ctx.setTransform(1, 0, 0, 1, 0, 0); l.ctx.clearRect(0, 0, W, H); } l.vis = true; l.op = 1; l.dirty = false; } wet.fill(0); emit('hist', 0, 0); all(); };
  E.free = () => { E.reset(); for (const l of E.layers) if (l.cv) { l.cv.width = l.cv.height = 0; l.cv = l.ctx = null; } pool.splice(0).forEach(c => { c.width = c.height = 0; }); };

  // ---- maske
  E.setMask = ps => {
    if (!ps || !ps.length) { E.mask = E.maskPath = null; return; }
    E.mask = ps; E.maskPath = G.path(ps); const q = new Path2D(); q.rect(0, 0, W, H); q.addPath(G.path(ps)); E.maskInv = q;
  };
  const clipOn = c => { if (E.maskPath) E.maskOut ? c.clip(E.maskInv, 'evenodd') : c.clip(E.maskPath); };

  // ---- damga atma, ıslaklık, akma
  const CELL = 24, CW = Math.ceil(W / CELL), wet = new Float32Array(CW * Math.ceil(H / CELL)); const drips = []; let wetT = 0;
  const RND = G.rng((Date.now() ^ 0x5bd1) >>> 0);
  let hue = 0;
  const FIN = { krom: '#c4ccd6', altin: '#d9a520' };
  function color() { const t = E.tool; if (t.fin === 'gokkusagi') return `hsl(${Math.floor(hue / 8) * 8},95%,56%)`; return FIN[t.fin] || t.color; }
  function addWet(x, y, v, r, col) {
    if (!E.opt.drip || x < 0 || y < 0 || x >= W || y >= H) return;
    const k = Math.floor(y / CELL) * CW + Math.floor(x / CELL); wet[k] += v;
    if (wet[k] > 11.5 / E.opt.drip) { wet[k] = 3; if (drips.length < 60) drips.push({ x: x + RND.r(-.45, .45) * r, y: y + r * RND.r(.1, .55), w: G.clamp(r * RND.r(.09, .17), 2.6, 11), left: RND.r(90, 420) * E.opt.drip, v: RND.r(1.6, 4), col, layer: E.layer }); }
  }
  function dab(c, x, y, p, tl) {
    const t = E.tool, cap = CAPS[t.cap], col = color(), r = t.size * (cap.k === 'grain' ? .7 + .5 * p : .78 + .34 * p), ex = r * cap.ext * (tl ? tl.k : 1) + 6;
    guard(L(E.layer), x - ex * 1.9, y - ex * 1.9, x + ex * 1.9, y + ex * 1.9);
    const im = stamp(t.cap, cap.erase ? '#000000' : col, t.fin), s = im[Math.floor(RND.f() * im.length)], sz = r * cap.ext;
    const v = st ? G.clamp(1.18 - st.speed * .16, .62, 1.12) : 1;
    c.globalAlpha = G.clamp(cap.f * t.flow * (.35 + .85 * p) * v, .004, 1);
    if (tl || cap.k === 'roll') {
      c.save(); c.translate(x, y); if (tl) { c.rotate(tl.a); c.translate(sz * (tl.k - 1) * .6, 0); c.scale(tl.k, 1); } else c.rotate(st ? st.dir : 0);
      c.drawImage(s, -sz, -sz, sz * 2, sz * 2); c.restore();
    } else c.drawImage(s, x - sz, y - sz, sz * 2, sz * 2);
    if (t.fin === 'neon' && !cap.erase) { const g = stamp('soft', col, 'normal')[0], q = r * 4; guard(L(E.layer), x - q, y - q, x + q, y + q); c.globalAlpha = .012 * t.flow; c.drawImage(g, x - q, y - q, q * 2, q * 2); touch(x - q, y - q, x + q, y + q); }
    if (cap.sk && RND.f() < cap.sk * (.5 + p)) { // çevreye kaçan toz
      c.globalAlpha = .62 * t.flow; c.fillStyle = col; c.beginPath(); const n = 1 + Math.floor(RND.f() * 3);
      for (let i = 0; i < n; i++) { const a = RND.f() * G.TAU, d = r * (.95 + Math.abs(RND.f() + RND.f() + RND.f() - 1.5) * .72), q = .7 + RND.f() ** 4 * Math.min(5, r * .07), u = x + Math.cos(a) * d, w = y + Math.sin(a) * d; c.moveTo(u + q, w); c.arc(u, w, q, 0, 7); }
      c.fill();
    }
    c.globalAlpha = 1; touch(x - ex * 1.9, y - ex * 1.9, x + ex * 1.9, y + ex * 1.9);
    if (cap.k === 'spray' && !cap.erase && t.cap !== 'soft') addWet(x, y, cap.f * t.flow * (.3 + p) * (E.dwell ? 1 : Math.min(1, t.size * cap.sp / 9)), r, col);
    if (!cap.erase) emit('dab', x, y, r);
  }
  function splat(c, x, y, p) {
    const r = E.tool.size, col = color(); guard(L(E.layer), x - r * 2.2, y - r * 2.2, x + r * 2.2, y + r * 2.2); c.fillStyle = col; c.globalAlpha = Math.min(1, .5 + E.tool.flow * .5); c.beginPath();
    for (let i = 0; i < 7 + p * 10; i++) { const a = RND.f() * G.TAU, d = r * RND.f() ** .6 * 1.9, q = 1 + RND.f() ** 5 * r * .3, u = x + Math.cos(a) * d, w = y + Math.sin(a) * d; c.moveTo(u + q, w); c.ellipse(u, w, q, q * RND.r(.7, 1), a, 0, 7); }
    c.fill(); c.globalAlpha = 1; touch(x - r * 2.2, y - r * 2.2, x + r * 2.2, y + r * 2.2); emit('dab', x, y, r);
  }
  function solid(c, x0, y0, x1, y1, p) { // marker ve kesik uç: net kenar
    const t = E.tool, cap = CAPS[t.cap], r = t.size * (cap.k === 'pen' ? .55 + .6 * p : 1), m = r + 8; guard(L(E.layer), Math.min(x0, x1) - m, Math.min(y0, y1) - m, Math.max(x0, x1) + m, Math.max(y0, y1) + m);
    c.fillStyle = c.strokeStyle = color(); c.lineCap = c.lineJoin = 'round';
    if (cap.k === 'pen') { c.lineWidth = r * 2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 + .01, y1); c.stroke(); addWet(x1, y1, .5 * p, r * 1.6, color()); }
    else { const a = -.72, hx = Math.cos(a) * r, hy = Math.sin(a) * r; c.lineWidth = Math.max(2, r * .34); c.beginPath(); c.moveTo(x0 - hx, y0 - hy); c.lineTo(x0 + hx, y0 + hy); c.lineTo(x1 + hx, y1 + hy); c.lineTo(x1 - hx, y1 - hy); c.closePath(); c.fill(); c.stroke(); }
    touch(Math.min(x0, x1) - m, Math.min(y0, y1) - m, Math.max(x0, x1) + m, Math.max(y0, y1) + m); emit('dab', x1, y1, r);
  }

  // ---- vuruş
  let st = null;
  function put(c, x, y, p) { // simetri açıkken aynı damga duvarın karşı yarısına da iner
    const f = CAPS[E.tool.cap].k === 'splat' ? splat : dab, t = st && st.tilt; f(c, x, y, p, t);
    if (E.opt.sym) f(c, W - x, y, p, t && { a: Math.PI - t.a, k: t.k });
  }
  function walk(c, x, y, p) {
    const s = st, cap = CAPS[E.tool.cap]; let d = Math.hypot(x - s.lx, y - s.ly); if (d < .01) return;
    s.dir = Math.atan2(y - s.ly, x - s.lx);
    if (cap.k === 'pen' || cap.k === 'nib') { solid(c, s.lx, s.ly, x, y, p); if (E.opt.sym) solid(c, W - s.lx, s.ly, W - x, y, p); s.lx = x; s.ly = y; s.lp = p; hue = (hue + d * .12) % 360; return; }
    const step = Math.max(1.1, E.tool.size * cap.sp); let need = step - s.acc;
    while (d >= need) { const k = need / d; s.lx += (x - s.lx) * k; s.ly += (y - s.ly) * k; s.lp += (p - s.lp) * k; hue = (hue + need * .12) % 360; put(c, s.lx, s.ly, s.lp); d -= need; need = step; s.acc = 0; }
    s.acc += d; s.lx = x; s.ly = y; s.lp = p;
  }
  function curve(c, a, b, d) { // a→d, denetim b (ikinci derece)
    const n = G.clamp(Math.ceil((Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(d.x - b.x, d.y - b.y)) / 7), 1, 60);
    for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; walk(c, u * u * a.x + 2 * u * t * b.x + t * t * d.x, u * u * a.y + 2 * u * t * b.y + t * t * d.y, G.lerp(a.p, d.p, t)); }
  }
  // USB-C Pencil basınç göndermez: değer sabitse hızdan basınç üret
  function press(e, s) {
    if (e.pointerType === 'pen' && e.pressure > 0) { if (s.pp !== undefined && Math.abs(e.pressure - s.pp) > .004 && ++s.pc > 4 && !E.pressureReal) { E.pressureReal = true; emit('pressure'); } s.pp = e.pressure; }
    if (E.pressureReal && e.pointerType === 'pen') return G.clamp(e.pressure ** .72 * 1.15, .05, 1);
    return G.clamp(.86 - s.speed * .13, .3, .8);
  }
  function tiltOf(e) {
    if (!E.opt.tilt || e.pointerType !== 'pen') return null; let alt = e.altitudeAngle, az = e.azimuthAngle;
    if (alt === undefined) { const tx = (e.tiltX || 0) * Math.PI / 180, ty = (e.tiltY || 0) * Math.PI / 180; if (!tx && !ty) return null; az = Math.atan2(Math.tan(ty), Math.tan(tx)); alt = Math.atan(1 / Math.hypot(Math.tan(tx), Math.tan(ty))); }
    const k = G.clamp((.72 - alt) / .5, 0, 1); return k > .04 ? { a: az + Math.PI - E.view.a, k: 1 + k * .8 } : null;
  }
  function startStroke(e, x, y) {
    const [wx, wy] = toWall(x, y); if (rec) commit(); begin(E.layer); L(E.layer);
    st = { id: e.pointerId, lx: wx, ly: wy, lp: .6, acc: 0, speed: 0, pc: 0, sx: wx, sy: wy, mid: null, q: null, t: e.timeStamp, rx: wx, ry: wy, dir: 0, last: performance.now(), moved: 0, tilt: tiltOf(e), t0: performance.now() };
    st.lp = press(e, st);
    const p = { x: wx, y: wy, p: st.lp }; st.mid = st.q = p;
    if (!E.opt.line) brushEach(c => { const k = CAPS[E.tool.cap].k; if (k === 'pen' || k === 'nib') { solid(c, wx, wy, wx, wy, st.lp); if (E.opt.sym) solid(c, W - wx, wy, W - wx, wy, st.lp); } else if (k !== 'roll') put(c, wx, wy, st.lp); });
    Sound.start(E.opt.sound && CAPS[E.tool.cap].k, E.tool.cap); emit('start'); kick();
  }
  function moveStroke(evs) {
    const s = st; if (!s) return;
    const add = c => { for (const e of evs) {
      const [x, y] = toWall(e._x, e._y), dt = Math.max(1, e.timeStamp - s.t), d = Math.hypot(x - s.rx, y - s.ry) * E.view.s; s.speed += (d / dt - s.speed) * .25; s.t = e.timeStamp; s.rx = x; s.ry = y; s.moved += d;
      const k = 1 - E.opt.smooth * .86, n = { x: s.q.x + (x - s.q.x) * k, y: s.q.y + (y - s.q.y) * k, p: s.q.p + (press(e, s) - s.q.p) * .4 }; s.tilt = tiltOf(e);
      if (E.opt.line) { s.end = [x, y]; s.q.p = n.p; continue; }
      if (Math.hypot(n.x - s.q.x, n.y - s.q.y) < .4) continue;
      const m = { x: (s.q.x + n.x) / 2, y: (s.q.y + n.y) / 2, p: (s.q.p + n.p) / 2 }; curve(c, s.mid, s.q, m); s.mid = m; s.q = n;
    } };
    E.opt.line ? add(null) : brushEach(add);
    s.last = performance.now(); Sound.level(G.clamp(.35 + s.q.p * .6, 0, 1), s.speed); kick();
  }
  function brushEach(f) {
    const c = L(E.layer).ctx; c.save(); clipOn(c); if (CAPS[E.tool.cap].erase) c.globalCompositeOperation = 'destination-out'; f(c); c.restore();
  }

  function endStroke(e) {
    const s = st; if (!s) return;
    const fin = c => {
      if (E.opt.line && s.end) { const [ex, ey] = snap(s); s.lx = s.sx; s.ly = s.sy; s.acc = 0; const n = Math.ceil(G.dist([s.sx, s.sy], [ex, ey]) / 10) || 1; for (let i = 1; i <= n; i++) walk(c, G.lerp(s.sx, ex, i / n), G.lerp(s.sy, ey, i / n), .72); }
      else if (s.moved > 2) { curve(c, s.mid, s.q, { x: (s.q.x + s.rx) / 2, y: (s.q.y + s.ry) / 2, p: s.q.p * .9 }); walk(c, s.rx, s.ry, s.q.p * .7); }
    };
    brushEach(fin); st = null; Sound.stop(); if (!drips.length) commit(); emit('end'); kick();
  }
  function snap(s) { let [x, y] = s.end; const d = G.dist([s.sx, s.sy], [x, y]); let a = Math.atan2(y - s.sy, x - s.sx); const q = Math.round(a / (Math.PI / 12)) * Math.PI / 12; if (Math.abs(a - q) < .045) a = q; return [s.sx + Math.cos(a) * d, s.sy + Math.sin(a) * d]; }
  E.lineGhost = () => st && E.opt.line && st.end ? [[st.sx, st.sy], snap(st)] : null;
  function cancelStroke() { if (!st) return; st = null; Sound.stop(); if (rec && rec.tiles.size) swap(rec); rec = null; emit('end', true); }

  // ---- kare döngüsü
  function tick(now) {
    raf = 0; let more = false;
    const k = Math.exp(-(now - wetT) / 1900); wetT = now; if (st || drips.length) for (let i = 0; i < wet.length; i++) if (wet[i]) wet[i] = wet[i] < .02 ? 0 : wet[i] * k;
    if (st) {
      const cap = CAPS[E.tool.cap]; more = true;
      if (!E.opt.line && now - st.last > 30) { st.speed *= .7; if (cap.k === 'spray' && !cap.erase) { E.dwell = true; brushEach(c => put(c, st.lx, st.ly, st.q.p)); E.dwell = false; } else if (cap.k === 'pen') addWet(st.lx, st.ly, .22, E.tool.size * 1.6, color()); Sound.level(.4, 0); }
    }
    if (drips.length) {
      const l = L(drips[0].layer), c = l.ctx; if (!rec) begin(drips[0].layer); c.save(); clipOn(c);
      for (let i = drips.length - 1; i >= 0; i--) {
        const d = drips[i], s = d.v * (.5 + Math.min(1, d.left / 120)); guard(l, d.x - 14, d.y - 4, d.x + 14, d.y + s + 16);
        c.strokeStyle = c.fillStyle = d.col; c.lineCap = 'round'; c.lineWidth = d.w * 2; c.beginPath(); c.moveTo(d.x, d.y); d.y += s; d.x += RND.r(-.16, .16); c.lineTo(d.x, d.y); c.stroke(); d.left -= s; d.w *= .9988;
        touch(d.x - 16, d.y - s - 14, d.x + 16, d.y + 18);
        if (d.left <= 0 || d.y > H) { c.beginPath(); c.arc(d.x, d.y, d.w * 1.32, 0, 7); c.fill(); drips.splice(i, 1); }
      }
      c.restore(); more = true; if (!drips.length && !st) commit();
    }
    if (full || dr) draw();
    emit('frame', now);
    if (more) kick();
  }

  // ---- toplu işlemler
  E.apply = (i, f) => { if (st) endStroke(); drips.length = 0; if (rec) commit(); const l = L(i); begin(i); guard(l, 0, 0, W - 1, H - 1); l.ctx.save(); f(l.ctx); l.ctx.restore(); touch(0, 0, W, H); commit(); kick(); };
  E.clearLayer = i => E.apply(i, c => c.clearRect(0, 0, W, H));
  E.flat = (k, wall = true, w = W * k, h = H * k) => { const c = mk(Math.round(w), Math.round(h)), x = c.getContext('2d'), f = q => { for (const l of E.layers) if (l.cv && l.vis) { q.globalAlpha = l.op; q.drawImage(l.cv, 0, 0, c.width, c.height); } q.globalAlpha = 1; }; wall && E.wall ? Walls.compose(x, E.wall, c.width, c.height, f) : f(x); return c; };
  E.pick = (x, y) => { const [u, v] = toScr(x, y), t = mk(1, 1), q = t.getContext('2d', { willReadFrequently: true }); q.drawImage(main, Math.round(u * E.dpr), Math.round(v * E.dpr), 1, 1, 0, 0, 1, 1); const d = q.getImageData(0, 0, 1, 1).data; return '#' + [d[0], d[1], d[2]].map(n => n.toString(16).padStart(2, '0')).join(''); };
  E.bucket = (x, y) => {
    const w = W / 2, h = H / 2, src = E.flat(.5, false).getContext('2d').getImageData(0, 0, w, h).data, m = new Uint8Array(w * h), sx = Math.floor(x / 2), sy = Math.floor(y / 2); if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;
    const px = new Uint32Array(src.buffer), q0 = (sy * w + sx) * 4, a0 = src[q0 + 3], r0 = src[q0] * a0, g0 = src[q0 + 1] * a0, b0 = src[q0 + 2] * a0, c0 = px[sy * w + sx], T = 76;
    const ok = i => { if (m[i]) return false; if (px[i] === c0) return true; const q = i * 4, a = src[q + 3]; return Math.abs(a - a0) < T && Math.abs(src[q] * a - r0) < T * 255 && Math.abs(src[q + 1] * a - g0) < T * 255 && Math.abs(src[q + 2] * a - b0) < T * 255; };
    const stack = [sy * w + sx];
    while (stack.length) { let i = stack.pop(); if (!ok(i)) continue; const row = Math.floor(i / w) * w; while (i > row && ok(i - 1)) i--; let up = false, dn = false; for (; i < row + w && ok(i); i++) { m[i] = 1; if (i >= w) { const k = ok(i - w); if (k && !up) stack.push(i - w); up = k; } if (i < w * (h - 1)) { const k = ok(i + w); if (k && !dn) stack.push(i + w); dn = k; } } }
    const out = mk(w, h), oc = out.getContext('2d'), im = oc.createImageData(w, h), d32 = new Uint32Array(im.data.buffer); for (let i = 0; i < m.length; i++) if (m[i]) d32[i] = 0xffffffff;
    oc.putImageData(im, 0, 0); const big = mk(w, h), bc = big.getContext('2d'); for (const [a, b] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1], [1, -1], [-1, 1]]) bc.drawImage(out, a, b); bc.globalCompositeOperation = 'source-in'; bc.fillStyle = color(); bc.fillRect(0, 0, w, h);
    E.apply(E.layer, c => { clipOn(c); c.drawImage(big, 0, 0, W, H); });
  };
  E.stampShape = ps => E.apply(E.layer, c => { clipOn(c); const col = color(); Piece.D.clip(c, ps, () => { const b = G.bounds(ps), s = stamp('fat', col, E.tool.fin), r = Math.max(30, Math.min(b.w, b.h) * .28); c.globalAlpha = .8; for (let y = b.y; y <= b.y1 + r * .4; y += r * .42) for (let x = b.x; x <= b.x1 + r * .4; x += r * .42) c.drawImage(s[Math.floor(RND.f() * 4)], x - r * 1.5, y - r * 1.5, r * 3, r * 3); }); c.globalAlpha = 1; Piece.D.dots(c, { x: G.bounds(ps).x - 20, y: G.bounds(ps).y - 20, x1: G.bounds(ps).x1 + 20, y1: G.bounds(ps).y1 + 20 }, 40, col, .8, 3.4, RND); });

  // ---- giriş: kalem çizer, parmak gezdirir
  const tp = new Map(); let ges = null, tap = null, space = false, pan = null;
  const loc = e => { const r = over.getBoundingClientRect(); e._x = e.clientX - r.left; e._y = e.clientY - r.top; return e; };
  const penOnly = () => E.opt.pen === 'pen' || (E.opt.pen === 'auto' && E.penSeen);
  const act = (e) => { // boya dışındaki araçlar
    const [x, y] = toWall(e._x, e._y);
    if (E.mode === 'pick') { emit('picked', E.pick(x, y)); return true; }
    if (E.mode === 'bucket') { E.bucket(x, y); emit('acted'); return true; }
    if (E.mode === 'stencil') { E.sten = { id: e.pointerId, x, y, r: 60, a: 0 }; emit('frame'); return true; }
    return false;
  };
  function gesture() {
    const [a, b] = [...tp.values()]; if (!b) return null; const v = E.view; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, an: Math.atan2(b.y - a.y, b.x - a.x), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, v: { ...v }, w: toWall((a.x + b.x) / 2, (a.y + b.y) / 2) };
  }
  over.addEventListener('pointerdown', e => {
    e.preventDefault(); loc(e); emit('down', e); cancelAnimationFrame(anim); try { over.setPointerCapture(e.pointerId); } catch { /* bırakılmış işaretçi */ }
    if (e.pointerType === 'pen') { if (!E.penSeen) { E.penSeen = true; emit('pen'); } tp.clear(); ges = pan = tap = null; if (st) endStroke(); if (!act(e)) startStroke(e, e._x, e._y); return; }
    if (e.pointerType === 'mouse') { if (e.button === 1 || e.button === 2 || space) { pan = { id: e.pointerId, x: e._x, y: e._y }; return; } if (e.button === 0 && !act(e)) startStroke(e, e._x, e._y); return; }
    if (st && penOnly()) return; // kalem inikken avuç içi yok sayılır
    tp.set(e.pointerId, { x: e._x, y: e._y });
    if (tp.size === 1) { tap = { t: performance.now(), n: 1, mv: 0 }; if (penOnly()) pan = { id: e.pointerId, x: e._x, y: e._y }; else if (!act(e)) startStroke(e, e._x, e._y); }
    else { if (tap) tap.n = Math.max(tap.n, tp.size); if (st) cancelStroke(); E.sten = null; pan = null; ges = gesture(); }
  });
  over.addEventListener('pointermove', e => {
    loc(e); emit('hover', e);
    if (E.sten && E.sten.id === e.pointerId) { const [x, y] = toWall(e._x, e._y), s = E.sten; s.r = Math.max(30, Math.hypot(x - s.x, y - s.y)); s.a = s.r > 40 ? Math.atan2(y - s.y, x - s.x) + Math.PI / 2 : 0; emit('frame'); return; }
    if (st && st.id === e.pointerId) { let ev = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (!ev.length) ev = [e]; ev.forEach(loc); moveStroke(ev); return; }
    if (pan && pan.id === e.pointerId) { const d = Math.hypot(e._x - pan.x, e._y - pan.y); if (tap) tap.mv += d; E.view.x += e._x - pan.x; E.view.y += e._y - pan.y; pan.x = e._x; pan.y = e._y; all(); const q = tp.get(e.pointerId); if (q) { q.x = e._x; q.y = e._y; } return; }
    const q = tp.get(e.pointerId); if (!q) return; if (tap) tap.mv += Math.hypot(e._x - q.x, e._y - q.y); q.x = e._x; q.y = e._y;
    if (ges && tp.size >= 2) {
      if (tap && tap.mv < 14) return; const [a, b] = [...tp.values()], d = Math.hypot(a.x - b.x, a.y - b.y), an = Math.atan2(b.y - a.y, b.x - a.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      let ra = ges.v.a + an - ges.an; ra = Math.atan2(Math.sin(ra), Math.cos(ra)); if (Math.abs(ra) < .13) ra = 0;
      E.view.s = G.clamp(ges.v.s * d / ges.d, .08, 9); E.view.a = ra; E.view.x = E.view.y = 0; const p = toScr(...ges.w); E.view.x = mx - p[0]; E.view.y = my - p[1]; all();
    }
  });
  const up = e => {
    if (E.sten && E.sten.id === e.pointerId) { const s = E.sten; E.sten = null; if (e.type !== 'pointercancel') { emit('stencil', s); } emit('frame'); }
    if (st && st.id === e.pointerId) e.type === 'pointercancel' && e.pointerType === 'touch' ? cancelStroke() : endStroke(e);
    if (pan && pan.id === e.pointerId) pan = null;
    if (tp.delete(e.pointerId)) { if (tp.size >= 2) ges = gesture(); else ges = null; if (!tp.size && tap) { if (performance.now() - tap.t < 280 && tap.mv < 14) { if (tap.n === 2) { E.undo(); emit('tap', 2); } if (tap.n === 3) { E.redo(); emit('tap', 3); } } tap = null; } else if (tp.size === 1 && penOnly()) { const [id, q] = [...tp][0]; pan = { id, x: q.x, y: q.y }; } }
  };
  over.addEventListener('pointerup', up); over.addEventListener('pointercancel', up);
  over.addEventListener('contextmenu', e => e.preventDefault());
  // Safari: Scribble ve sayfa kaydırması kalemi bölmesin
  for (const k of ['touchstart', 'touchmove', 'touchend']) over.addEventListener(k, e => e.preventDefault(), { passive: false });
  for (const k of ['gesturestart', 'gesturechange']) over.addEventListener(k, e => e.preventDefault());
  over.addEventListener('wheel', e => { e.preventDefault(); loc(e); if (e.ctrlKey || !e.shiftKey && Math.abs(e.deltaY) > 40 && !e.deltaX) E.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0014)), e._x, e._y); else { E.view.x -= e.deltaX; E.view.y -= e.deltaY; all(); } }, { passive: false });
  E.space = v => { space = v; };
  E.busy = () => !!st || drips.length > 0;
  E.ox = ox; E.ctxLayer = i => L(i); E.color = color; E.kick = kick;
  return E;
}

// Kutu sesi: süzülmüş gürültü; ses dosyası yok
const Sound = (() => {
  let ac, g, f, on = false;
  function init() { ac = new (window.AudioContext || window.webkitAudioContext)(); const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); s.buffer = b; s.loop = true; f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = .5; g = ac.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(ac.destination); s.start(); }
  const safe = h => (...a) => { try { h(...a); } catch { /* ses yoksa sessiz çalış */ } };
  return {
    start: safe((k, cap) => { on = !!k; if (!on) return; if (!ac) init(); if (ac.state === 'suspended') ac.resume(); const soft = k === 'spray' || k === 'splat'; f.frequency.setTargetAtTime(soft ? { fat: 3400, soft: 2600, standart: 4600 }[cap] || 6200 : 1300, ac.currentTime, .01); g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(soft ? .05 : .008, ac.currentTime, .012); on = soft ? 1 : .16; }),
    level: safe(v => { if (on && ac) g.gain.setTargetAtTime(v * .075 * on, ac.currentTime, .03); }),
    stop: safe(() => { if (ac) g.gain.setTargetAtTime(0, ac.currentTime, .03); on = false; }),
    shake: safe(() => { if (!ac) return; for (let i = 0; i < 3; i++) { const o = ac.createOscillator(), h = ac.createGain(), t = ac.currentTime + i * .075; o.type = 'triangle'; o.frequency.value = 1500 + Math.random() * 900; h.gain.setValueAtTime(.05, t); h.gain.exponentialRampToValueAtTime(.0005, t + .05); o.connect(h).connect(ac.destination); o.start(t); o.stop(t + .06); } }),
  };
})();
