// Parça üretici: kelime / karakter → geometri + ders adımları + hazır çizim.
// Duvar koordinatı 3200x2000. Aynı spec (seed dahil) her zaman aynı parçayı verir.
const Piece = (() => {
  const W = 3200, H = 2000, LIGHT = ['beyaz', 'beton', 'kepenk', 'tren', 'defter'];
  const PAL = [
    { ad: 'Şeker', fill: ['#ffe14d', '#ff8a1f', '#f0245e'], pat: '#fff6c2', d3: ['#3b1d8f', '#1e0b52'], bg: ['#29c5d9', '#9cf0ee'], out: '#120a24', field: '#ffffff' },
    { ad: 'Buz', fill: ['#f2fbff', '#8fdcff', '#2a8df0'], pat: '#ffffff', d3: ['#1c3fb0', '#0c1f63'], bg: ['#ff5b3a', '#ffb199'], out: '#0a1030', field: '#ffe600' },
    { ad: 'Karpuz', fill: ['#ff6f91', '#f5254f', '#b80d3c'], pat: '#ffd1dc', d3: ['#0f8a4b', '#06502c'], bg: ['#c9f24b', '#eeffb0'], out: '#13060b', field: '#ffffff' },
    { ad: 'Krom', fill: ['#f7f8fa', '#c3cad3', '#8d97a5'], pat: '#ffffff', d3: ['#e0162b', '#7d0815'], bg: ['#ffd400', '#fff08a'], out: '#0b0b0d', field: '#1f8bff' },
    { ad: 'Lime', fill: ['#e8ff5a', '#8fe321', '#1f9e3d'], pat: '#fbffd6', d3: ['#7a1fd1', '#3d0a73'], bg: ['#ff7ac8', '#ffd0ec'], out: '#0d0718', field: '#ffffff' },
    { ad: 'Lav', fill: ['#ffd83d', '#ff6a00', '#d3121b'], pat: '#ffef9e', d3: ['#3d4149', '#17191e'], bg: ['#0fa3b8', '#7fe3ea'], out: '#0c0a0a', field: '#ffffff' },
    { ad: 'Balon', fill: ['#ffc2e2', '#ff6fb7', '#c936a6'], pat: '#ffffff', d3: ['#1c49d1', '#0b2170'], bg: ['#ffe45c', '#fff6bd'], out: '#1a0822', field: '#8ff5ff' },
    { ad: 'Deniz', fill: ['#b8fff0', '#22cfc0', '#0a7fa6'], pat: '#eafffb', d3: ['#f26419', '#8f2c05'], bg: ['#22315f', '#5570c4'], out: '#04131c', field: '#ffd166' },
    { ad: 'Eflatun', fill: ['#efd6ff', '#a86bff', '#5a22d6'], pat: '#ffffff', d3: ['#f7b500', '#a35f00'], bg: ['#17c27b', '#a8f5cf'], out: '#0e0524', field: '#ffffff' },
    { ad: 'Kiremit', fill: ['#ffe9c9', '#ff9d5c', '#c8401f'], pat: '#fff8ec', d3: ['#0c6b78', '#053640'], bg: ['#f7f2e8', '#ffffff'], out: '#170b06', field: '#38e0f0' },
    { ad: 'Kraliyet', fill: ['#7fb2ff', '#2f62f0', '#1b2fa3'], pat: '#d8e7ff', d3: ['#ff3d6e', '#8f0e33'], bg: ['#ffd400', '#fff3a3'], out: '#070a22', field: '#ffffff' },
    { ad: 'Nane', fill: ['#ffffff', '#b5ffd9', '#3fdc97'], pat: '#ffffff', d3: ['#ff5a36', '#94230a'], bg: ['#2b2f77', '#7d85e8'], out: '#08120e', field: '#ff9ad5' },
  ];
  const STYLE = {
    tag:   { ad: 'Tag', uz: 'El yazısı imza', lv: 1 },
    throw: { ad: 'Throw-up', uz: 'Şişkin, hızlı harf', lv: 2 },
    sokak: { ad: 'Sokak', uz: 'Boynuzlu, kilitli kütle', lv: 3 },
    semi:  { ad: 'Semi-wild', uz: 'Boynuz artı ok', lv: 4 },
    wild:  { ad: 'Wildstyle', uz: 'İç içe, oklu, vahşi', lv: 5 },
  };
  const LV = ['', 'Başlangıç', 'Kolay', 'Orta', 'Zor', 'Usta'];

  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

  // ---------- kelime geometrisi ----------
  const ENV = {
    duz: { t: u => 0, b: u => 0 },
    kemer: { t: u => -.2 * Math.sin(u * Math.PI), b: u => -.06 * Math.sin(u * Math.PI) },
    sisik: { t: u => -.13 * Math.sin(u * Math.PI), b: u => .13 * Math.sin(u * Math.PI) },
    bel: { t: u => -.13 * (1 - Math.sin(u * Math.PI)), b: u => .13 * (1 - Math.sin(u * Math.PI)) },
    yokus: { t: u => .16 - .34 * u, b: u => .1 - .2 * u },
    dalga: { t: u => .1 * Math.sin(u * 6.28), b: u => .1 * Math.sin(u * 6.28 + .5) },
    yelpaze: { t: u => -.22 * u, b: u => .1 * u },
  };
  const ENVS = { tag: ['yokus', 'duz', 'dalga'], throw: ['duz', 'kemer', 'sisik', 'yokus'], sokak: ['duz', 'bel', 'yelpaze', 'sisik', 'yokus'], semi: ['sisik', 'yokus', 'dalga', 'yelpaze', 'bel'], wild: ['yokus', 'sisik', 'dalga', 'kemer'] };

  function wordGeom(word, style, R, fr) {
    const st = Letters.STYLES[style], HH = Letters.H, n = word.length, raw = [];
    [...word].forEach((ch, i) => raw.push((style === 'tag' ? Letters : Street).build(ch, style, R, { first: i === 0, last: i === n - 1 })));
    let prev = null;
    const rows = 26, y0 = -150, rh = 1300 / rows, prof = ps => {
      const lo = Array(rows).fill(1e9), hi = Array(rows).fill(-1e9);
      for (const p of ps) for (const q of G.subdivide(p, 30, true)) { const r = G.clamp(Math.floor((q[1] - y0) / rh), 0, rows - 1); lo[r] = Math.min(lo[r], q[0]); hi[r] = Math.max(hi[r], q[0]); }
      return { lo, hi };
    };
    raw.forEach((L, i) => {
      const a = R.r(-st.rot, st.rot) * (n > 1 ? 1 : .4), dy = st.bounce * HH * (i % 2 ? 1 : -1) * R.r(.2, 1), big = (n > 2 && (i === 0 || i === n - 1) && style !== 'tag') ? 1.08 : style === 'tag' && i === 0 ? 1.28 : 1;
      const cx = L.w / 2, c = Math.cos(a) * big, s = Math.sin(a) * big, wide = style === 'throw' ? .07 : style === 'tag' ? R.r(-.04, .1) : 0, sl = style === 'tag' ? .2 : style === 'throw' ? .04 : .09;
      const loc = (x, y) => { x -= cx; y -= 500; x *= 1 + wide * (y / 500); x -= y * sl; return [x * c - y * s, x * s + y * c + 500 + dy]; };
      let ps = G.map(L.polys, loc), pr = prof(ps), dx = 0;
      if (prev) {
        dx = -1e9; let av = 0, m = 0;
        for (let r = 0; r < rows; r++) for (let k = -1; k <= 1; k++) { const q = r + k; if (q < 0 || q >= rows || prev.hi[r] < -1e8 || pr.lo[q] > 1e8) continue; const v = prev.hi[r] - pr.lo[q]; dx = Math.max(dx, v); if (!k) { av += v; m++; } }
        if (m) dx = style === 'tag' ? dx : G.lerp(av / m, dx, style === 'throw' ? .72 : .5); dx += st.gap * HH;
        const b = G.bounds(ps); dx = Math.max(dx, prev.b.x + prev.b.w * .42 - b.x, prev.b.x1 - b.w * .5 - b.x);
      }
      const f = (x, y) => { const p = loc(x, y); return [p[0] + dx, p[1]]; };
      L.polys = G.map(L.polys.map(p => G.subdivide(p, 26, true)), f); L.bars = L.bars.map(b => G.map(b.map(p => G.subdivide(p, 26, true)), f));
      L.skel = L.skel.map(s => ({ pts: s.pts.map(p => f(...p)), closed: s.closed }));
      const pp = prof(L.polys); prev = { hi: pp.hi.map((v, r) => Math.max(v, prev ? prev.hi[r] - 0 : -1e9)), b: G.bounds(L.polys) };
    });
    const b0 = G.bounds(raw.flatMap(l => l.polys)), env = ENV[R.pick(ENVS[style])], k = n < 3 ? .4 : 1;
    const warp = (x, y) => { const u = (x - b0.x) / b0.w, v = G.clamp(y / HH, -.4, 1.4); return [x, y + HH * k * G.lerp(env.t(u), env.b(u), v)]; };
    const all = f => raw.forEach(L => { L.polys = G.map(L.polys, f); L.bars = L.bars.map(b => G.map(b, f)); L.skel = L.skel.map(s => ({ pts: s.pts.map(p => f(...p)), closed: s.closed })); });
    all(warp);
    const b = G.bounds(raw.flatMap(l => l.bars[0].length && style !== 'tag' ? l.bars[0] : l.polys)), s = Math.min(fr.w / b.w, fr.h / b.h), sx = Math.min(fr.w / b.w, s * 1.18), sy = Math.min(fr.h / b.h, s * 1.5);
    all((x, y) => [fr.x + fr.w / 2 + (x - b.cx) * sx, fr.y + fr.h / 2 + (y - b.cy) * sy]);
    // oklar gövdenin dışına taşabilir ama duvardan taşmaz
    const z = G.bounds(raw.flatMap(l => l.polys)), zx0 = fr.x - 190, zy0 = fr.y - 230, zw = fr.w + 380, zh = fr.h + 460, k2 = Math.min(1, zw / z.w, zh / z.h);
    const nx = G.clamp(z.cx, zx0 + z.w * k2 / 2, zx0 + zw - z.w * k2 / 2), ny = G.clamp(z.cy, zy0 + z.h * k2 / 2, zy0 + zh - z.h * k2 / 2);
    all((x, y) => [nx + (x - z.cx) * k2, ny + (y - z.cy) * k2]);
    const T = st.T * HH * (sx + sy) / 2 * k2;
    return { letters: raw, T, env };
  }

  // ---------- ortak yardımcılar ----------
  // arkadan öne şekiller: görünür bölge ve görünür kontur
  function layerShapes(shapes) {
    let front = [];
    for (let i = shapes.length - 1; i >= 0; i--) {
      const s = shapes[i];
      const t = G.tester(front);
      if (s.line) { s.conts = G.runs(G.even(s.l, 9), false, (x, y) => !t(x, y)); s.vis = []; continue; }
      s.vis = front.length ? G.diff(s.polys, front) : s.polys;
      s.conts = s.polys.flatMap(p => G.runs(G.even(p, 9, true), true, (x, y) => !t(x, y))).filter(r => r.closed || G.length(r.pts) > 24);
      front = G.union(front, s.polys);
    }
    return front;
  }

  function extrude(U, ext) {
    const quads = [], faces = [];
    for (const p0 of U) {
      const p = G.simplify(p0, 2.2), n = p.length;
      for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], a2 = ext(a), b2 = ext(b), q = [a, b, b2, a2];
        if (Math.abs(G.area(q)) > 1) quads.push(G.orient(q));
        const l = G.dist(a, b) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], me = ext(m), dx = me[0] - m[0], dy = me[1] - m[1];
        if (nx * dx + ny * dy > 0) faces.push({ q, s: Math.abs(ny), k: m[0] * dx + m[1] * dy });
      }
    }
    faces.sort((a, b) => a.k - b.k);
    return { E: G.union(U, G.map(U, (x, y) => ext([x, y])), quads), faces };
  }

  function corners(U, ext) {
    const t = G.tester(U), out = [];
    for (const p0 of U) {
      const p = G.even(G.simplify(p0, 2), 14, true), n = p.length; if (n < 12) continue;
      const ang = p.map((q, i) => { const a = p[(i - 2 + n) % n], b = p[(i + 2) % n], v = [q[0] - a[0], q[1] - a[1]], w = [b[0] - q[0], b[1] - q[1]]; return Math.abs(Math.atan2(v[0] * w[1] - v[1] * w[0], v[0] * w[0] + v[1] * w[1])); });
      for (let i = 0; i < n; i++) {
        if (ang[i] < .62 || ang[(i - 1 + n) % n] > ang[i] || ang[(i + 1) % n] >= ang[i]) continue;
        const a = p[i], e = ext(a), l = G.dist(a, e), pt = k => G.mixP(a, e, k), s = 7 / l;
        if (t(...pt(s)) || t(...pt(s * 2.2))) continue;
        let k = s; while (k < 1 && !t(...pt(k))) k += .04;
        out.push({ pts: G.subdivide([a, pt(Math.min(1, k))], 12), closed: false });
      }
    }
    return out;
  }

  // ışık: sol üstten gelen parlama çizgileri
  function shine(vis, T, R, amt = .75) {
    const inn = G.offset(vis, -(T * .13 + 9)), out = [], stars = [];
    for (const p of inn) {
      if (G.area(p) < T * T * .15) continue;
      const q = G.even(p, 9, true), n = q.length, lit = i => { const a = q[(i - 2 + n) % n], b = q[(i + 2) % n], l = G.dist(a, b) || 1; return ((b[1] - a[1]) * -.62 + (b[0] - a[0]) * .78) / l > .5; };
      for (const r of G.runs(q, true, (x, y, i) => lit(i))) {
        const L = G.length(r.pts); if (L < T * .45 || !R.chance(amt)) continue;
        const m = r.pts.length, a = Math.floor(m * R.r(.08, .2)), b = Math.floor(m * R.r(.58, .76)), g = Math.min(m - 1, b + Math.ceil(T * .16 / 9));
        out.push({ pts: r.pts.slice(a, Math.max(a + 2, b)), closed: false });
        if (g < m - 2) out.push({ pts: r.pts.slice(g, g + 2), closed: false });
        if (R.chance(.22)) stars.push(r.pts[a]);
      }
    }
    return { out, stars };
  }
  const star4 = (x, y, r) => { const p = []; for (let i = 0; i < 8; i++) { const a = i / 8 * G.TAU - Math.PI / 2, k = i % 2 ? r * .16 : r * (i % 4 ? .72 : 1); p.push([x + Math.cos(a) * k, y + Math.sin(a) * k]); } return p; };
  const star5 = (x, y, r, a0 = -Math.PI / 2) => Array.from({ length: 10 }, (_, i) => { const a = a0 + i / 10 * G.TAU, k = i % 2 ? r * .46 : r; return [x + Math.cos(a) * k, y + Math.sin(a) * k]; });

  function backdrop(E, kind, R) {
    const b = G.bounds(E), clampB = ps => G.inter(ps, [[[40, 40], [W - 40, 40], [W - 40, H - 40], [40, H - 40]]]);
    if (kind === 'bulut') {
      const base = G.offset(E, 46), pts = base.filter(p => G.area(p) > 0).flatMap(p => G.even(p, R.r(150, 200), true)), c = [];
      for (const p of pts) c.push(G.ellipse(p[0] + R.r(-14, 14), p[1] + R.r(-14, 14), R.r(62, 128), undefined, 0, 36));
      return clampB(G.union(base, c));
    }
    if (kind === 'kirik') {
      const base = G.offset(E, 40), pts = base.filter(p => G.area(p) > 0).flatMap(p => G.even(p, 270, true)), c = [];
      for (const p of pts) { const a = Math.atan2(p[1] - b.cy, (p[0] - b.cx) * .6) + R.r(-.3, .3), l = R.r(130, 300), w = R.r(120, 190); c.push(G.orient([[p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l], [p[0] - Math.sin(a) * w, p[1] + Math.cos(a) * w], [p[0] + Math.sin(a) * w, p[1] - Math.cos(a) * w]])); }
      return clampB(G.union(base, c));
    }
    if (kind === 'rulo') { // rulo ile atılmış şerit zemin
      const rows = 5, x0 = b.x - 90, x1 = b.x1 + 90, y0 = b.y + b.h * .06, h = b.h * .88 / rows, c = [];
      for (let i = 0; i < rows; i++) c.push(G.orient([[x0 + R.r(-70, 40), y0 + i * h - 8], [x1 + R.r(-40, 70), y0 + i * h - 8 + R.r(-12, 12)], [x1 + R.r(-40, 70), y0 + (i + 1) * h + 8], [x0 + R.r(-70, 40), y0 + (i + 1) * h + 8 + R.r(-12, 12)]]));
      return clampB(G.union(c));
    }
    // sıçrama
    const c = [G.catmull(Array.from({ length: 22 }, (_, i) => { const a = i / 22 * G.TAU, k = (i % 2 ? 1.12 : .86) + R.r(-.06, .1); return [b.cx + Math.cos(a) * b.w * .56 * k, b.cy + Math.sin(a) * b.h * .62 * k]; }), true, 8)];
    for (let i = 0; i < 26; i++) { const a = R.r(0, G.TAU), k = R.r(1.08, 1.38); c.push(G.ellipse(b.cx + Math.cos(a) * b.w * .56 * k, b.cy + Math.sin(a) * b.h * .6 * k, R.r(8, 38))); }
    return clampB(G.union(c));
  }

  function pattern(kind, U, T, R) {
    const b = G.bounds(U), out = [];
    if (kind === 'benek') for (let i = 0; i < 46; i++) { const r = R.r(.1, .36) * T; out.push(G.ellipse(R.r(b.x, b.x1), R.r(b.y, b.y1), r, r * R.r(.8, 1), R.r(0, 3), 26)); }
    if (kind === 'serit') { const w = T * .3; for (let x = b.x - b.h; x < b.x1; x += w * 2.6) out.push(G.orient([[x, b.y1], [x + w, b.y1], [x + w + b.h * .6, b.y], [x + b.h * .6, b.y]])); }
    if (kind === 'nokta') { const s = T * .34; for (let y = b.y + b.h * .42, j = 0; y < b.y1; y += s * .86, j++) for (let x = b.x + (j % 2) * s / 2; x < b.x1; x += s) { const r = s * .44 * ((y - b.y) / b.h - .3) / .7; if (r > 3) out.push(G.ellipse(x, y, r, r, 0, 14)); } }
    if (kind === 'akma') { const p = [[b.x, b.y - 50]]; for (let x = b.x; x < b.x1;) { const w = T * R.r(.16, .34), l = b.h * R.r(.14, .46), y = b.y + b.h * R.r(.1, .18); p.push([x, y], [x + w * .1, y + l * .8], [x + w * .5, y + l], [x + w * .9, y + l * .8], [x + w, y]); x += w * R.r(1.5, 2.1); } p.push([b.x1, b.y - 50]); out.push(G.orient(G.catmull(p, true, 5))); }
    if (kind === 'dilim') { const n = 3; for (let i = 0; i < n; i++) { const y = b.y + b.h * (.3 + i * .24), h = T * (.12 + i * .05), p = []; for (let x = b.x - 20; x <= b.x1 + 20; x += 40) p.push([x, y + Math.sin(x / 150 + i) * T * .14]); out.push(G.orient(p.concat(p.slice().reverse().map(q => [q[0], q[1] + h])))); } }
    if (kind === 'yildiz') for (let i = 0; i < 34; i++) out.push(star5(R.r(b.x, b.x1), R.r(b.y, b.y1), T * R.r(.12, .32), R.r(0, 3)));
    const c = G.inter(G.union(out.map(G.orient)), G.offset(U, -4));
    return c.filter(p => Math.abs(G.area(p)) > 60);
  }
  const PATN = { benek: 'Benek', serit: 'Çapraz şerit', nokta: 'Yarı ton nokta', akma: 'İçten akma', dilim: 'Dalga dilim', yildiz: 'Yıldız' };
  const BGN = { bulut: 'Bulut', kirik: 'Kırık cam', rulo: 'Rulo zemin', sicrama: 'Sıçrama' };

  // ---------- çizim fırçaları (hazır resim için) ----------
  const D = {
    fill(c, ps, col, o = {}) { const p = G.path(ps); c.fillStyle = col; c.fill(p); if (!o.hard) { c.strokeStyle = col; c.lineJoin = 'round'; c.globalAlpha = .28; c.lineWidth = 13; c.stroke(p); c.globalAlpha = 1; c.lineWidth = 4; c.stroke(p); } },
    line(c, runs, w, col, soft = 1) {
      c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col;
      const p = new Path2D(); for (const r of runs) p.addPath(G.path([r.pts], r.closed));
      if (soft) { c.globalAlpha = .16; c.lineWidth = w * 1.75; c.stroke(p); c.globalAlpha = .3; c.lineWidth = w * 1.28; c.stroke(p); c.globalAlpha = 1; }
      c.lineWidth = w; c.stroke(p);
    },
    dots(c, b, n, col, r0, r1, R, dens) {
      c.fillStyle = col; c.beginPath();
      for (let i = 0; i < n; i++) { const x = R.r(b.x, b.x1), y = R.r(b.y, b.y1); if (dens && R.f() > dens(x, y)) continue; const r = r0 + (r1 - r0) * R.f() ** 3; c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); }
      c.fill();
    },
    clip(c, ps, f) { c.save(); c.clip(G.path(ps)); f(); c.restore(); },
  };

  // ---------- ders adımları ----------
  const NUM = ['ilk', 'ikinci', 'üçüncü'];
  function build(spec) {
    if (spec.kind === 'drill') return Drills.build(spec);
    const R = G.rng(spec.seed), isWord = spec.kind !== 'char', mega = spec.kind === 'mega', style = spec.style;
    const pal = PAL[spec.pal ?? R.i(0, PAL.length - 1)], walls = ['tugla', 'beton', 'tren', 'kepenk', 'beyaz', 'panel'];
    const P = { spec, W, H, pal, style, wall: spec.wall || R.pick(walls), steps: [], T: 100 };
    const fr = mega ? { x: 170, y: 470, w: 2040, h: 1080 } : { x: 300, y: 380, w: 2600, h: 1150 };

    // --- şekiller
    let U = [], letters = [], chars = [], cons = [], geo = null, puff = null;
    if (isWord) {
      geo = wordGeom(spec.word, style, R, fr); P.T = geo.T;
      letters = geo.letters.map((L, i) => ({ name: L.ch, kind: 'letter', polys: L.polys, bars: L.bars, skel: L.skel, i }));
    }
    if (!isWord || mega) {
      const def = Chars.list[spec.char], made = def.make(R), s = mega ? 1.12 : 1.62, ox = mega ? 2010 : 800, oy = mega ? 450 : 190, f = (x, y) => [ox + x * s, oy + y * s];
      const C = { main: mega ? pal.bg[0] : pal.fill[1], lid: mix(mega ? pal.bg[0] : pal.fill[1], pal.out, .34), acc: pal.d3[0], white: '#ffffff', dark: mix(pal.out, '#2a2a33', .35), metal: '#c9d0d8', tongue: '#ff6b81' };
      chars = made.s.map(q => ({ name: q.n, kind: 'char', line: q.line, l: q.line && q.l.map(p => f(...p)), polys: q.line ? null : G.map(q.g, f), col: C[q.c], ck: q.c, thin: q.thin || q.line, no: q.no })).filter(q => q.line || q.polys.length);
      cons = made.cons.map(([p, ad, open]) => ({ ad, pts: G.even((open ? G.catmull(p, false, 6) : p).map(q => f(...q)), 12, !open), closed: !open }));
      if (made.puff) puff = f(...made.puff);
      if (!isWord) P.T = 150;
    }
    // öndelik sırası: harflerde rastgele yön, karakter en önde
    let order = letters.slice(); if (style === 'throw' || R.chance(.5)) order.reverse(); else if (R.chance(.5)) order.sort((a, b) => (a.i % 2) - (b.i % 2));
    const shapes = P.shapes = order.concat(chars);
    U = layerShapes(shapes);
    const T = P.T, lw = P.lw = isWord ? G.clamp(T * .115, 13, 26) : 17;
    if (style === 'semi' || style === 'wild') for (const l of letters) if (l.bars.length > 1) {
      let under = l.bars[0]; const vis = G.tester(G.offset(l.vis, -lw * .4)); l.inner = [];
      for (let k = 1; k < l.bars.length; k++) {
        const tin = G.tester(G.offset(under, -3));
        for (const p of l.bars[k]) for (const r of G.runs(G.even(p, 9, true), true, (x, y) => tin(x, y) && vis(x, y))) if (!r.closed && G.length(r.pts) > T * .45 && R.chance(.75)) l.inner.push({ pts: r.pts.slice(0, Math.ceil(r.pts.length * R.r(.55, 1))), closed: false });
        under = G.union(under, l.bars[k]);
      }
    }
    const wordU = letters.length ? G.union(...letters.map(l => l.vis)) : [], charU = chars.length ? G.union(...chars.filter(c => !c.line).map(c => c.vis)) : [];
    const inn = a => ({ pts: a, closed: false });

    if (style === 'tag' && isWord && !mega) return tagSteps(P, letters, R);

    // --- 3D
    const src = isWord ? wordU : charU, bb = G.bounds(src), vp = isWord && style !== 'throw' && R.chance(.35);
    const dep = isWord ? T * (style === 'throw' ? R.r(.2, .3) : R.r(.42, .62)) : 46, sgn = R.chance(.5) ? 1 : -1, ang = R.r(.6, 1.05);
    const dv = [Math.cos(ang) * dep * sgn, Math.sin(ang) * dep], V = [bb.cx + R.r(-300, 300), bb.y1 + 900];
    const ext = vp ? (q => G.mixP(q, V, .115)) : (q => [q[0] + dv[0], q[1] + dv[1]]);
    const srcS = src.map(p => G.simplify(p, 1.2)), X = isWord ? extrude(srcS, ext) : { E: U, faces: [] };
    const EU = G.union(X.E, U), d3 = G.diff(X.E, U), tU = G.tester(G.offset(U, 5));
    const eCont = X.E.flatMap(p => G.runs(G.even(p, 9, true), true, (x, y) => !tU(x, y))).filter(r => G.length(r.pts) > 20), eLines = isWord ? corners(srcS, ext) : [];
    const tC = chars.length && isWord ? G.tester(charU) : null, eAll = eCont.concat(eLines).flatMap(r => tC ? G.runs(r.pts, r.closed, (x, y) => !tC(x, y)) : [r]);
    // --- fon, dış hat, desen, ışık
    const bgKind = spec.bg || (style === 'throw' ? R.pick(['bulut', 'sicrama', 'rulo', 'bulut']) : R.pick(['bulut', 'kirik', 'sicrama', 'rulo'])), cloud = backdrop(EU, bgKind, R);
    const patKind = R.pick(style === 'throw' ? ['benek', 'akma', 'nokta'] : Object.keys(PATN)), pat = isWord ? pattern(patKind, wordU, T, R) : [];
    const field = G.offset(EU, lw * 1.5).filter(p => G.area(p) > 0);
    const lit = isWord ? letters.map(l => shine(l.vis, T, R)) : [], litC = chars.filter(c => !c.line && !c.thin && c.ck !== 'dark').map(c => ({ c, ...shine(c.vis, mega ? 78 : 104, R, .8) })).filter(q => q.out.length);
    const stars = [...lit, ...litC].flatMap(q => q.stars).slice(0, 7).map(q => star4(q[0], q[1], (isWord ? T : 150) * R.r(.32, .55)));
    const fly = [], speed = [], hull = field.filter(p => G.area(p) > 0), fb = G.bounds(EU);
    if (isWord) for (const a0 of R.shuffle([-2.75, -2.1, -1.05, -.42, .4, 1, 2.15, 2.75]).slice(0, style === 'throw' ? 4 : 6)) {
      const a = a0 + R.r(-.14, .14), ux = Math.cos(a) * fb.w, uy = Math.sin(a) * fb.h, ul = Math.hypot(ux, uy), d = [ux / ul, uy / ul]; let far = 0, q0 = null;
      for (const p of hull) for (const q of p) { const x = q[0] - fb.cx, y = q[1] - fb.cy, along = x * d[0] + y * d[1], off = Math.abs(x * d[1] - y * d[0]); if (off < 60 && along > far) { far = along; q0 = q; } }
      if (!q0) continue; const tan = Math.atan2(d[0], -d[1]) + R.r(-.2, .2), put = k => [q0[0] + d[0] * k, q0[1] + d[1] * k], l = R.r(210, 330), th = R.r(54, 84), c = put(112 + th * .4);
      if (Math.abs(q0[0] - fb.cx) < fb.w * .4 && Math.abs(q0[1] - fb.cy) < fb.h * .36) continue;
      const nrm = [Math.sin(tan), -Math.cos(tan)], g = Street.claw(c[0], c[1], l, th, tan + (nrm[0] * d[0] + nrm[1] * d[1] > 0 ? 0 : Math.PI)), gb = G.bounds([g]);
      if (gb.x < 46 || gb.y < 46 || gb.x1 > W - 46 || gb.y1 > H - 46) continue; fly.push(G.orient(g));
      for (let j = 0; j < R.i(1, 2); j++) { const m = put(196 + th * .5 + j * 44), h = l * (.34 - j * .1), arc = [-1, -.5, 0, .5, 1].map(t => [m[0] + Math.cos(tan) * h * t - d[0] * t * t * 26, m[1] + Math.sin(tan) * h * t - d[1] * t * t * 26]); if (arc.every(q => q[0] > 40 && q[1] > 40 && q[0] < W - 40 && q[1] < H - 40)) speed.push({ pts: G.even(G.catmull(arc, false, 6), 9), closed: false }); }
    }
    const sparks = isWord && style !== 'throw' ? [] : Array.from({ length: 5 }, (_, i) => { const l = i % 2; return star5(l ? fb.x - R.r(20, 110) + (fb.x < 200 ? 90 : 0) : fb.x1 + R.r(20, 110) - (fb.x1 > W - 200 ? 90 : 0), fb.y + fb.h * R.r(.02, .98), R.r(26, 58), R.r(0, 3)); });
    const shadeOf = (vis, k) => G.diff(vis, G.map(vis, (x, y) => [x - k * .62 * (sgn < 0 ? -1 : 1), y - k])).filter(p => G.area(p) > 260);
    const byPart = (list, f) => list.map(f).filter(p => (p.lines && p.lines.length) || p.region);
    const kC = pal.fill, sketchCol = LIGHT.includes(P.wall) ? '#d6331f' : '#ffe14d';
    P.sketchCol = sketchCol;
    const dark = !LIGHT.includes(P.wall);
    const lname = l => `${l.name} harfi`;
    const add = s => P.steps.push(s);
    const cg = Object.keys(chars.reduce((a, c) => (c.line || (a[c.ck] = 1), a), {}));
    const cname = { main: 'Ana renk', acc: 'Vurgu rengi', white: 'Beyaz alanlar', dark: 'Koyu alanlar', metal: 'Metal gri', lid: 'Koyu ton', tongue: 'Dil' };
    const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
    const charLineParts = pick => { const g = {}; for (const c of chars) { if (c.no) continue; const k = c.name; (g[k] ||= []).push(...c.conts); } const e = Object.entries(g).filter(x => x[1].length); return chunk(e, Math.ceil(e.length / Math.min(8, e.length))).map(q => ({ name: q[0][0] + (q.length > 1 ? ' ve çevresi' : ''), lines: q.flatMap(x => x[1]) })); };

    // 1 yerleşim
    if (isWord) {
      const b = G.bounds(letters.flatMap(l => l.polys)), top = [], bot = [], n = 40;
      for (let i = 0; i <= n; i++) { const u = i / n, x = b.x - 60 + (b.w + 120) * u; let y0 = 1e9, y1 = -1e9; for (const l of letters) for (const p of l.polys) for (const q of p) if (Math.abs(q[0] - x) < b.w / letters.length * .55) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } top.push([x, y0 > 1e8 ? null : y0 - 14]); bot.push([x, y1 < -1e8 ? null : y1 + 14]); }
      const sm = a => { const q = a.filter(p => p[1] !== null), k = q.map((p, i) => [p[0], q.slice(Math.max(0, i - 6), i + 7).reduce((s, z) => s + z[1], 0) / q.slice(Math.max(0, i - 6), i + 7).length]); return G.even(k, 14); };
      const boxes = letters.map(l => { const q = G.bounds(l.vis); return { name: lname(l), lines: [{ pts: G.even(G.ellipse(q.cx, q.cy, q.w * .5, q.h * .5), 14, true), closed: true }] }; });
      add({
        id: 'yer', t: 'Yerleşimi kur', layer: 0, kind: 'line', cap: 'tebesir', size: 7, col: sketchCol, tol: 60,
        parts: [{ name: 'Üst ve alt hat', lines: [inn(sm(top)), inn(sm(bot))] }, ...boxes],
        txt: `Önce kelimenin sınırları: üst hat ve alt hat. Sonra ${letters.length} harfin her birine birer oval yer ayır. Harf çizmek yok, yalnız alan paylaşımı var.`,
        tips: ['Kolu omuzdan oynat, bilekten değil; büyük duvarda düz hat omuzdan çıkar.', 'İlk ve son harfe biraz fazla yer bırak, parçayı onlar tutar.'], err: 'Harfleri soldan başlayıp sığdırmaya çalışmak. Son harf hep ezilir.',
        draw(c) { D.line(c, this.parts.flatMap(p => p.lines), 6, sketchCol, 0); },
      });
      add({
        id: 'iskelet', t: 'İskelet çizgisi', layer: 0, kind: 'line', cap: 'skinny', size: 9, col: sketchCol, tol: 42, num: 1,
        parts: letters.map(l => ({ name: lname(l), lines: l.skel })),
        txt: 'Her harfi tek çizgiyle yaz. Numaralar vuruş sırasını, oklar yönü gösterir. Harfin duruşu ve eğimi tam burada belirlenir.',
        tips: ['Vuruşu tek nefeste bitir, ortasında durma.', style === 'throw' ? 'Köşe yok; her dönüş yuvarlak.' : 'Dönüşleri keskin tut, yuvarlama.'], err: 'Harfleri aralıklı dizmek. Graffitide harfler birbirine yaslanır.',
        draw(c) { D.line(c, letters.flatMap(l => l.skel), 9, sketchCol, 0); },
      });
      add({
        id: 'govde', t: style === 'throw' ? 'Balonu şişir' : 'Harfe et giydir', layer: 0, kind: 'line', cap: 'skinny', size: 9, col: dark ? '#ffffff' : '#2b2b33', tol: 38,
        parts: letters.slice().sort((a, b) => shapes.indexOf(b) - shapes.indexOf(a)).map(l => ({ name: lname(l), lines: l.conts })),
        txt: style === 'throw' ? 'İskeletin çevresine eşit uzaklıkta yuvarlak hat çek. Öndeki harften başla; arkadakinin hattı öndekine değince biter.' : 'Harf artık çizgi değil, kütle. Kenarları içe çökert, köşeleri boynuz gibi dışarı sivrilt, delikleri küçücük bırak. Öndeki harften başla; arkadaki onun altına girer.',
        tips: [style === 'throw' ? 'Köşe bırakma, bütün hat tek nefeslik eğri olsun.' : 'Her kenarı tek yay gibi çek; iki yayın buluştuğu yerde boynuz kendiliğinden çıkar.', 'Bir parçayı bitirince sonrakine geç, alttaki harf düğmeleri sırayı tutar.'], err: 'Delikleri büyük, kenarları düz bırakmak. O zaman graffiti değil, düz yazı olur.',
        draw(c) { D.line(c, letters.flatMap(l => l.conts), 9, dark ? '#ffffff' : '#2b2b33', 0); },
      });
    }
    if (chars.length) {
      add({
        id: 'sekil', t: mega ? 'Karakterin şekilleri' : 'Basit şekillerle kur', layer: 0, kind: 'line', cap: 'tebesir', size: 7, col: sketchCol, tol: 55,
        parts: cons.map(k => ({ name: k.ad, lines: [k] })), txt: 'Karakter daire ve kutudan doğar. Büyük şekilden küçüğe git: önce gövde, sonra eller ve ayaklar.',
        tips: ['Daireyi havada iki tur çevir, üçüncüde duvara değ.', 'Eller kafadan küçük kalırsa zayıf durur; büyük eller çizgi film etkisi verir.'], err: 'Göze ayrıntıyla başlamak. Kafa yanlışsa göz de kayar.',
        draw(c) { D.line(c, cons, 6, sketchCol, 0); },
      });
      add({
        id: 'taslak', t: 'Karakteri oturt', layer: 0, kind: 'line', cap: 'skinny', size: 8, col: dark ? '#ffffff' : '#2b2b33', tol: 34,
        parts: charLineParts(), txt: 'Şekillerin üstüne gerçek hatları çek. Önce dış hat, sonra yüz, en son küçük ayrıntılar.',
        tips: ['Uzun eğrilerde sayfayı iki parmakla döndür; el hep rahat yönde çeksin.'], err: 'Her çizgiyi aynı önemde çizmek. Yüz net, geri kalan sade kalsın.',
        draw(c) { D.line(c, chars.filter(q => !q.no).flatMap(q => q.conts), 8, dark ? '#ffffff' : '#2b2b33', 0); },
      });
    }
    // fon
    add({
      id: 'fon', t: `Fon: ${BGN[bgKind].toLocaleLowerCase('tr')}`, layer: 1, kind: 'fill', cap: bgKind === 'rulo' ? 'rulo' : 'fat', size: bgKind === 'rulo' ? 90 : 95, col: pal.bg[0], cols: [pal.bg[0], pal.bg[1]], mask: cloud,
      parts: [{ name: 'Fon alanı', region: G.diff(cloud, EU) }],
      txt: { bulut: 'Harflerin arkasına bulut öbekleri. Kenarda yuvarlak daireler bırak, içini geniş uçla doldur.', kirik: 'Harflerden dışarı fırlayan sivri parçalar. Yönleri hep merkezden dışarı baksın.', rulo: 'Rulo ile yatay şeritler. Uçları düzgün kesme, rulo izi kalsın.', sicrama: 'Büyük bir sıçrama lekesi, çevresine kopuk damlalar.' }[bgKind],
      tips: ['Fon harfle yarışmaz: harfin renginden uzak bir renk seç.', 'Büyük alanda kutuyu 25–30 cm uzakta tut, yarım bindirmeli şeritlerle git.'], err: 'Aynı yerde beklemek. Boya birikir ve akar.',
      draw(c) {
        const r = G.rng(spec.seed + 5); D.fill(c, cloud, pal.bg[0]);
        D.clip(c, cloud, () => {
          const b = G.bounds(cloud), g = c.createLinearGradient(0, b.y, 0, b.y1); g.addColorStop(0, pal.bg[1]); g.addColorStop(.62, pal.bg[1] + '00'); c.fillStyle = g; c.fillRect(b.x, b.y, b.w, b.h);
          D.dots(c, b, 900, pal.bg[1], 2, 13, r, (x, y) => (y - b.y) / b.h); D.dots(c, b, 500, pal.bg[0], 2, 12, r, (x, y) => 1 - (y - b.y) / b.h);
          if (bgKind !== 'rulo') { c.lineWidth = 16; c.strokeStyle = mix(pal.bg[0], '#ffffff', .55); c.globalAlpha = .8; c.stroke(G.path(G.offset(cloud, -26).filter(p => G.area(p) > 9000))); c.globalAlpha = 1; }
        });
        const b = G.bounds(cloud); D.dots(c, { x: b.x - 60, y: b.y - 60, x1: b.x1 + 60, y1: b.y1 + 60 }, 260, pal.bg[0], 1.5, 8, r);
        if (puff) { D.dots(c, { x: puff[0] - 330, x1: puff[0] + 60, y: puff[1] - 190, y1: puff[1] + 190 }, 900, pal.d3[0], 2, 12, r, (x, y) => Math.max(0, 1 - Math.hypot((x - puff[0] + 130) / 210, (y - puff[1]) / 160))); }
      },
    });
    // 3D boya
    const c3 = [pal.d3[0], pal.d3[1]];
    if (isWord) add({
      id: 'uc', t: style === 'throw' ? 'Blok gölge' : '3D gövde', layer: 2, kind: 'fill', cap: 'standart', size: 42, col: c3[0], cols: c3, mask: d3, aux: eAll,
      parts: [{ name: '3D alan', region: d3 }],
      txt: vp ? 'Bütün köşelerden aynı kaçış noktasına çizgi indiğini düşün. Yan yüzleri açık, alta bakan yüzleri koyu tonla doldur.' : `Bütün köşeler ${sgn > 0 ? 'sağ' : 'sol'} alta, aynı açıyla ve aynı boyda uzar. Yan yüzler açık ton, alta bakan yüzler koyu ton.`,
      tips: ['Açı bir kez bozulursa hacim kaybolur; şüphede kalınca ilk köşeye bak.', 'Işık üstten geldiği için alt yüzler her zaman koyu.'], err: 'Her köşeyi farklı boyda uzatmak.',
      draw(c) { D.fill(c, d3, c3[0], { hard: 1 }); c.lineJoin = 'round'; for (const f of X.faces) { const k = mix(c3[0], c3[1], f.s > .55 ? .92 : f.s * .6); c.fillStyle = c.strokeStyle = k; c.lineWidth = 2.5; const p = G.path([f.q]); c.fill(p); c.stroke(p); } },
    });
    // harf dolgusu
    if (isWord) {
      const wb = G.bounds(wordU), band = (a, b) => G.inter(wordU, [[[wb.x - 20, wb.y + wb.h * a], [wb.x1 + 20, wb.y + wb.h * a], [wb.x1 + 20, wb.y + wb.h * b + 1], [wb.x - 20, wb.y + wb.h * b + 1]]]);
      const base = c => { D.fill(c, wordU, kC[0]); };
      add({
        id: 'dolgu', t: 'İlk kat dolgu', layer: 3, kind: 'fill', cap: 'fat', size: 80, col: kC[0], mask: wordU,
        parts: letters.map(l => ({ name: lname(l), region: l.vis })), txt: 'Harflerin içi önce en açık renkle dolar. Dolgu maskesi açık: boya harfin dışına taşmaz. Şeritleri yarı yarıya bindir.',
        tips: ['Kenarları önce dolaş, sonra ortayı doldur.', 'Tek kalın kat yerine iki ince kat; akma da olmaz.'], err: 'Boş nokta bırakmak. İkinci renk o noktalarda çamurlaşır.', draw: base,
      });
      const over = letters.map(l => { const f = shapes.slice(shapes.indexOf(l) + 1).filter(q => !q.line).flatMap(q => q.polys); return f.length ? G.inter(l.vis, G.offset(G.union(f), T * .2)) : []; }).flat(), rim = letters.flatMap(l => G.diff(l.vis, G.map(l.vis, (x, y) => [x - T * .1 * sgn, y - T * .16])));
      add({
        id: 'gecis', t: 'Renk geçişi', layer: 3, kind: 'fill', cap: 'soft', size: 135, col: kC[1], cols: [kC[1], kC[2]], mask: wordU,
        parts: [{ name: 'Orta ton', region: band(.4, .78), col: kC[1] }, { name: 'Koyu alt', region: band(.72, 1.01), col: kC[2] }, { name: 'Bindirme gölgesi', region: over, col: kC[2] }],
        txt: 'Alt yarıya ikinci rengi, en alta üçüncüyü uzaktan püskürt. Sınır keskin değil, tozlu olacak. Bu yumuşak geçişin adı fade. En son, öndeki harfin arkadakine değdiği yere koyu gölge.',
        tips: ['Kalemi hafif bastır ve hızlı geç; geçiş hafif dokunuşla olur.', 'Sınırda açık renge dönüp bir kez daha geçmek geçişi yumuşatır.'], err: 'Yakından sıkmak. Uzak mesafe tozu, tozu da geçiş yapar.',
        draw(c) {
          const r = G.rng(spec.seed + 9); D.clip(c, wordU, () => {
            const g = c.createLinearGradient(0, wb.y, 0, wb.y1); g.addColorStop(.24, kC[0] + '00'); g.addColorStop(.56, kC[1]); g.addColorStop(.68, kC[1]); g.addColorStop(.97, kC[2]); c.fillStyle = g; c.fillRect(wb.x - 20, wb.y - 20, wb.w + 40, wb.h + 40);
            const v = y => (y - wb.y) / wb.h; D.dots(c, wb, 5200, kC[1], 1.2, 6, r, (x, y) => Math.max(0, 1 - Math.abs(v(y) - .38) / .2)); D.dots(c, wb, 4200, kC[2], 1.2, 6, r, (x, y) => Math.max(0, 1 - Math.abs(v(y) - .76) / .18)); D.dots(c, wb, 1500, kC[0], 1.2, 5, r, (x, y) => Math.max(0, 1 - Math.abs(v(y) - .52) / .14));
            c.globalAlpha = .5; D.fill(c, rim, kC[2], { hard: 1 });
            const sh = mix(kC[2], pal.out, .3); for (const [k, a] of [[1, .32], [.62, .34], [.3, .4]]) { c.globalAlpha = a; for (const l of letters) { const f = shapes.slice(shapes.indexOf(l) + 1).filter(q => !q.line).flatMap(q => q.polys); if (f.length) D.clip(c, l.vis, () => D.fill(c, G.offset(f, T * .24 * k), sh, { hard: 1 })); } } c.globalAlpha = 1;
          });
        },
      });
      add({
        id: 'desen', t: `Desen: ${PATN[patKind].toLocaleLowerCase('tr')}`, layer: 3, kind: 'fill', cap: 'standart', size: 26, col: pal.pat, cols: [pal.pat, kC[0]], mask: G.offset(pat, 5), aux: pat.map(p => ({ pts: G.even(p, 9, true), closed: true })),
        parts: [{ name: 'Desen', region: pat }], txt: { benek: 'Harflerin içine farklı boyda yuvarlaklar. Bazısı kenardan yarım çıksın, öyle doğal durur.', serit: 'Aynı eğimde şeritler. Bir kalın, bir boş ritmi bozulmasın.', nokta: 'Üstte küçük, alta indikçe büyüyen noktalar. Çizgi roman baskısı etkisi verir.', akma: 'Harfin tepesinden aşağı süzülen boya. Boyları eşit olmasın.', dilim: 'Harflerin tamamını kesen dalgalı dilimler. Kelimeyi tek parça gösterir.', yildiz: 'Dağınık yıldızlar. Büyükler ortaya, küçükler kenara.' }[patKind],
        tips: ['Deseni kelime boyunca sürdür, her harfte yeniden başlatma.'], err: 'Her yeri doldurmak. Desen nefes alınca güzel.',
        draw(c) { c.globalAlpha = .82; D.fill(c, pat, pal.pat, { hard: 1 }); c.globalAlpha = 1; },
      });
    }
    if (chars.length) {
      add({
        id: 'krenk', t: mega ? 'Karakteri boya' : 'Düz renkler', layer: 3, kind: 'fill', cap: 'standart', size: 48, col: chars.find(q => q.ck === 'main').col, cols: cg.map(k => chars.find(q => q.ck === k).col), mask: null,
        parts: cg.map(k => ({ name: cname[k], col: chars.find(q => q.ck === k).col, region: G.union(...chars.filter(q => !q.line && q.ck === k).map(q => q.vis)) })),
        txt: 'Her renk grubu tek seferde biter: seçili grup duvarda parlar, maske öbür alanları korur. Geniş alandan küçüğe git.',
        tips: ['Açık renkler önce, koyular sonra; koyu açığı kapatır, tersi zor.'], err: 'Renk değiştirince ucu denemeden duvara sıkmak.',
        draw(c) { for (const q of chars) if (!q.line) D.fill(c, q.vis, q.col, { hard: q.thin }); },
      });
      add({
        id: 'kgolge', t: 'Karaktere hacim', layer: 3, kind: 'fill', cap: 'soft', size: 60, col: pal.out, op: .3, mask: charU, parts: [{ name: 'Gölge alanı', region: G.union(...chars.filter(q => !q.line && !q.thin && q.ck !== 'dark').map(q => shadeOf(q.vis, 34))) }],
        txt: `Işık üstten geliyor. Her parçanın alt ${sgn > 0 ? 'sağ' : 'sol'} kenarına koyu tonu hafifçe püskürt; düz renk yuvarlak görünmeye başlar.`, tips: ['Akış ayarı düşük gelir; iki üç hafif geçiş yap.'], err: 'Gölgeyi her yana koymak. Tek ışık, tek yön.',
        draw(c) { for (const q of chars) if (!q.line && !q.thin && q.ck !== 'dark') { const s = shadeOf(q.vis, 34); c.globalAlpha = .2; D.fill(c, s, pal.out, { hard: 1 }); c.globalAlpha = .13; D.fill(c, shadeOf(q.vis, 17), pal.out, { hard: 1 }); c.globalAlpha = 1; } },
      });
    }
    // kontur
    const oParts = [...letters.map(l => ({ name: lname(l), lines: l.conts.concat(l.inner || []) })), ...(isWord ? [{ name: '3D çizgileri', lines: eAll }] : []), ...(chars.length ? charLineParts() : [])];
    add({
      id: 'kontur', t: 'Ana kontur', layer: 4, kind: 'line', cap: 'skinny', size: Math.round(lw / 2 + 1), col: pal.out, tol: 30, parts: oParts,
      txt: 'Parçayı ayağa kaldıran adım. Taslak hattının üstünden tek ve kararlı çizgilerle geç. Uzun hatları bölmeden çek.',
      tips: ['Titreme önleyiciyi yükseltmek uzun hatlarda çok yardım eder.', 'Hızlı kol, dengeli kalınlık: yavaş çizgi hem titrer hem akar.', 'Köşede dur, kalemi kaldır, yeni yöne oradan başla.'], err: 'Aynı çizginin üstünden defalarca geçmek. Kalınlık bozulur.',
      draw(c) { D.line(c, [...letters.flatMap(l => l.conts)], lw, pal.out); D.line(c, letters.flatMap(l => l.inner || []), lw * .62, pal.out, 0); D.line(c, eAll, lw * .72, pal.out); D.line(c, chars.filter(q => !q.thin && !q.no).flatMap(q => q.conts), mega ? 14 : lw, pal.out); D.line(c, chars.filter(q => q.thin && !q.no).flatMap(q => q.conts), mega ? 9 : 11, pal.out); },
    });
    // ışık
    const sw = isWord ? G.clamp(T * .07, 9, 18) : 15;
    add({
      id: 'isik', t: 'Parlamalar', layer: 4, kind: 'line', cap: 'skinny', size: Math.round(sw / 2 + 1), col: '#ffffff', tol: 30,
      parts: [...letters.map((l, i) => ({ name: lname(l), lines: lit[i].out })), ...(litC.length ? [{ name: 'Karakter', lines: litC.flatMap(q => q.out) }] : [])].filter(p => p.lines.length),
      txt: 'Işık sol üstten vuruyor. Konturun hemen içine, yalnız o yöne bakan kenarlara beyaz çizgi. Çizgi biter, boşluk, sonra bir nokta.',
      tips: ['Birkaç köşeye yıldız parıltısı koy, hepsine değil.'], err: 'Parlamayı kontura değdirmek. Arada ince bir renk payı kalmalı.',
      draw(c) { D.line(c, [...lit, ...litC].flatMap(q => q.out), sw, '#ffffff', 0); for (const s of stars) D.fill(c, [s], '#ffffff'); },
    });
    // dış hat
    add({
      id: 'hat', t: isWord ? 'Dış hat ve pençeler' : 'Dış hat ve kıvılcım', layer: 4, kind: 'line', cap: 'standart', size: Math.round(lw * .62), col: pal.field, tol: 46,
      parts: [{ name: 'Dış hat', lines: field.map(p => ({ pts: G.even(p, 10, true), closed: true })) }, { name: 'Pençeler', lines: fly.map(p => ({ pts: G.even(p, 8, true), closed: true })), col: c3[0] }, { name: 'Hız çizgileri', lines: speed, col: c3[0] }, { name: 'Yıldızlar', lines: sparks.map(p => ({ pts: G.even(p, 8, true), closed: true })) }],
      txt: 'Bütün parçayı saran ikinci hat. Harfi fondan koparır, uzaktan okunmasını sağlar. ' + (isWord ? 'Ardından etrafa uçuşan pençeler ve hız çizgileri: parça hareket ediyormuş gibi durur.' : 'Ardından birkaç yıldız ve kenara imza.'),
      tips: ['Ana kontura değmeden, hep aynı aralıkla dolaş.', 'İmza küçük olur ve parçanın alt köşesine atılır.'], err: 'Dış hattı fonla yakın renkte seçmek. Kaybolur.',
      draw(c) { D.line(c, this.parts[0].lines, lw * 1.05, pal.field); for (const s of fly) { D.line(c, [{ pts: s, closed: true }], 26, pal.field, 0); D.fill(c, [s], c3[0], { hard: 1 }); D.line(c, [{ pts: s, closed: true }], 10, pal.out, 0); } D.line(c, speed, 24, pal.field, 0); D.line(c, speed, 13, c3[0], 0); for (const s of sparks) { D.fill(c, [s], pal.field); D.line(c, [{ pts: s, closed: true }], 6, pal.out, 0); } },
    });
    P.U = U; P.EU = EU; P.outline = field;
    return finish(P);
  }

  // ---------- tag (imza) ----------
  function tagSteps(P, letters, R) {
    const pal = P.pal, dark = !LIGHT.includes(P.wall), main = dark ? R.pick(['#ffffff', pal.fill[0], pal.field, '#c9d0d8']) : R.pick([pal.out, pal.d3[0], '#e0162b', '#1c49d1']), sh = dark ? pal.d3[0] : pal.fill[1];
    const b = G.bounds(letters.flatMap(l => l.polys)), sk = letters.flatMap(l => l.skel), w = G.clamp(b.h * .085, 34, 74), cl = dark ? '#ffe14d' : '#d6331f';
    const y1 = b.y1 + 90, sw = G.even(G.catmull([[b.x + b.w * .06, y1 + 30], [b.x + b.w * .5, y1 - 24], [b.x1 + 60, y1 - 40], [b.x1 - 40, y1 + 50], [b.x + b.w * .35, y1 + 84]], false, 12), 12);
    const cr = [[-90, 60], [-110, -40], [-45, 14], [0, -70], [45, 14], [110, -40], [90, 60], [-90, 60]].map(q => [b.x + b.w * .12 + q[0] * 1.2, b.y - 100 + q[1] * 1.2]);
    const st = star5(b.x1 + 50, b.y - 60, 104), deco = [{ pts: sw }, { pts: G.even(cr, 10) }, { pts: G.even(st, 10, true), closed: true }];
    const quote = [[b.x - 90, b.y + 60], [b.x - 60, b.y + 60]].map(q => ({ pts: G.subdivide([q, [q[0] + 14, q[1] - 64]], 10) }));
    const drips = []; for (let i = 0; i < 7; i++) { const s = R.pick(sk).pts, q = s.reduce((a, z) => z[1] > a[1] ? z : a); drips.push({ pts: G.subdivide([[q[0] + R.r(-10, 10), q[1]], [q[0] + R.r(-10, 10), q[1] + R.r(90, 300)]], 10) }); }
    // kesik uçlu kalem: yöne göre kalınlık
    const nib = (c, lines, ww, col, ox = 0, oy = 0) => {
      c.fillStyle = col; const a = -.72, hx = Math.cos(a) * ww / 2, hy = Math.sin(a) * ww / 2, t = ww * .3;
      for (const l of lines) { const q = G.even(l.pts, 5, l.closed), z = l.closed ? [...q, q[0], q[1]] : q; const p = new Path2D(); for (let i = 1; i < z.length; i++) { const [x, y] = z[i - 1], [u, v] = z[i]; p.addPath(G.path([G.orient([[x - hx + ox, y - hy + oy], [x + hx + ox, y + hy + oy], [u + hx + ox, v + hy + oy], [u - hx + ox, v - hy + oy]])])); } c.fill(p); c.strokeStyle = col; c.lineWidth = t; c.lineJoin = 'round'; c.stroke(p); }
    };
    P.nib = nib; P.T = w; P.lw = w;
    const parts = letters.map(l => ({ name: `${l.name} harfi`, lines: l.skel }));
    const line = [[b.x - 40, b.y1 + 16], [b.x1 + 40, b.y1 + 16]], line2 = [[b.x - 40, b.y - 10], [b.x1 + 40, b.y - 10]];
    P.steps = [
      { id: 'yer', t: 'Yazı hattını kur', layer: 0, kind: 'line', cap: 'tebesir', size: 7, col: cl, tol: 60, parts: [{ name: 'Üst ve alt hat', lines: [{ pts: G.subdivide(line, 14) }, { pts: G.subdivide(line2, 14) }] }, { name: 'Eğim çizgileri', lines: letters.map(l => { const q = G.bounds(l.polys); return { pts: G.subdivide([[q.cx + 90, b.y], [q.cx - 90, b.y1]], 14) }; }) }], txt: 'İki yatay hat ve hep aynı yöne yatan eğim çizgileri. İmzanın bütün havası bu eğimden gelir.', tips: ['Eğim çizgileri birbirine paralel olsun.'], err: 'Her harfi ayrı eğimde yazmak.', draw(c) { D.line(c, this.parts.flatMap(p => p.lines), 6, cl, 0); } },
      { id: 'iskelet', t: 'Vuruş sırasını öğren', layer: 0, kind: 'line', cap: 'skinny', size: 8, col: cl, tol: 42, num: 1, parts, txt: 'Her harfin vuruş sırası numaralı. Yavaş yavaş, okların yönünde geç. Amaç güzellik değil, elin yolu ezberlemesi.', tips: ['Aynı harfi üç kez üst üste yaz, sonra sonrakine geç.', 'Vuruşun sonunda kalemi hızla kaldır; uç incelir.'], err: 'Harfin yarısında durup düşünmek.', draw(c) { D.line(c, sk, 8, cl, 0); } },
      { id: 'golge', t: 'Gölge vuruşu', layer: 2, kind: 'line', cap: 'kesik', size: Math.round(w / 2), col: sh, tol: 50, parts: parts.map(p => ({ name: p.name, lines: p.lines.map(l => ({ closed: l.closed, pts: l.pts.map(q => [q[0] + w * .42, q[1] + w * .42]) })) })), txt: 'Aynı imza, sağ alta kaymış hâlde, ikinci renkle. Üstüne asıl imza geldiğinde yazı duvardan kalkar.', tips: ['Kaydırma miktarı her harfte aynı.'], err: 'Gölgeyi asıl renge yakın seçmek.', draw(c) { nib(c, sk, w, sh, w * .42, w * .42); } },
      { id: 'kontur', t: 'İmzayı at', layer: 4, kind: 'line', cap: 'kesik', size: Math.round(w / 2), col: main, tol: 46, num: 1, parts, txt: 'Şimdi tek akışta, güvenle. Kesik uç yöne göre kalınlaşıp incelir; güzelliği o yapar.', tips: ['Derin nefes al, kelimeyi bitirene kadar durma.', 'Hız titremeyi siler. İlk deneme bozulursa geri al, yine dene.'], err: 'Çizerek yazmak. İmza çizilmez, atılır.', draw(c) { nib(c, sk, w, main); } },
      { id: 'sus', t: 'Süsler', layer: 4, kind: 'line', cap: 'kesik', size: Math.round(w * .3), col: main, tol: 50, parts: [{ name: 'Alt kuyruk', lines: [deco[0]] }, { name: 'Taç', lines: [deco[1]] }, { name: 'Yıldız ve tırnak', lines: [deco[2], ...quote] }], txt: 'Altına savrulan bir kuyruk, üstüne taç, sona yıldız. Üçü yeter.', tips: ['Kuyruğu son harfin hızıyla devam ettir.'], err: 'Süsü yazıdan büyük yapmak.', draw(c) { nib(c, deco, w * .55, main); nib(c, quote, w * .4, main); } },
      { id: 'akma', t: 'Bilerek akıtma', layer: 4, kind: 'line', cap: 'marker', size: 7, col: main, tol: 40, parts: [{ name: 'Akmalar', lines: drips }], txt: 'Dolu bir marker bastırınca boya akar. Kalemi harfin altında bekletip aşağı doğru düz indir. Damlama düğmesi açıkken boya kendi de akar.', tips: ['Farklı boylarda bırak, eşit akma yapay durur.'], err: 'Akmayı her harfe koymak.', draw(c) { c.lineCap = 'round'; c.strokeStyle = c.fillStyle = main; for (const d of drips) { const p = d.pts, e = p[p.length - 1]; c.lineWidth = 11; c.stroke(G.path([p], false)); c.beginPath(); c.arc(e[0], e[1], 9, 0, 7); c.fill(); } } },
    ];
    P.U = []; P.outline = [];
    return finish(P);
  }

  function finish(P) {
    P.steps.forEach((s, i) => { s.i = i; s.parts = s.parts.filter(p => p.region ? p.region.length : p.lines.length); });
    P.steps = P.steps.filter(s => s.parts.length);
    P.bounds = G.bounds(P.steps.filter(s => s.id !== 'fon').flatMap(s => s.parts.flatMap(p => p.region || p.lines.map(l => l.pts))));
    P.title = P.spec.kind === 'char' ? Chars.list[P.spec.char].ad : P.spec.word || P.spec.ad;
    P.sub = P.spec.kind === 'char' ? 'Karakter' : P.spec.kind === 'mega' ? 'Dev duvar' : P.spec.kind === 'drill' ? 'Teknik' : STYLE[P.style].ad;
    P.lv = P.spec.kind === 'char' ? 2 : P.spec.kind === 'mega' ? 3 : P.spec.kind === 'drill' ? 1 : STYLE[P.style].lv;
    return P;
  }

  // Bitmiş (ya da upto adımına kadar) resmi çiz; sketch: taslak katmanı da görünsün mü
  function render(c, P, o = {}) {
    const last = o.upto ?? P.steps.length - 1;
    for (let L = 0; L < 5; L++) { if (L === 0 && !(o.sketch ?? last < P.steps.length - 1)) continue; for (const s of P.steps) if (s.layer === L && s.i <= last) { c.save(); s.draw(c); c.restore(); } }
  }

  return { W, H, PAL, STYLE, LV, build, render, finish, LIGHT, D, mix, star5, star4, PATN, BGN };
})();
