// Geometri yardımcıları: rastgelelik, eğriler, çokgen birleştirme / kesme / kaydırma (Clipper üstünde).
// Çokgen kümesi = [[ [x,y], ... ], ...]; dış sınır ve delikler ters yönlüdür, nonzero ile doldurulur.
const G = (() => {
  const C = ClipperLib, S = 16;
  const TAU = Math.PI * 2;

  function rng(seed) {
    let a = seed >>> 0;
    const f = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return {
      f,
      r: (lo, hi) => lo + (hi - lo) * f(),
      i: (lo, hi) => Math.floor(lo + (hi - lo + 1) * f()),
      pick: a => a[Math.floor(f() * a.length)],
      chance: p => f() < p,
      shuffle: a => {
        const b = a.slice();
        for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
        return b;
      },
    };
  }

  const toC = ps => ps.map(p => p.map(q => ({ X: Math.round(q[0] * S), Y: Math.round(q[1] * S) })));
  const fromC = ps => ps.map(p => p.map(q => [q.X / S, q.Y / S]));

  function bool(op, a, b) {
    const c = new C.Clipper(), out = new C.Paths(), nz = C.PolyFillType.pftNonZero;
    c.AddPaths(toC(a), C.PolyType.ptSubject, true);
    if (b && b.length) c.AddPaths(toC(b), C.PolyType.ptClip, true);
    c.Execute(op, out, nz, nz);
    return fromC(out).filter(p => p.length > 2);
  }
  const area = p => { let s = 0; for (let i = 0, n = p.length; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  const orient = p => area(p) < 0 ? p.slice().reverse() : p;
  const union = (...sets) => bool(C.ClipType.ctUnion, sets.flat(), null);
  const diff = (a, b) => b.length ? bool(C.ClipType.ctDifference, a, b) : a;
  const inter = (a, b) => bool(C.ClipType.ctIntersection, a, b);

  function offset(ps, d, join = 'round') {
    const co = new C.ClipperOffset(2.5, S * 0.4), out = new C.Paths();
    co.AddPaths(toC(ps), join === 'miter' ? C.JoinType.jtMiter : C.JoinType.jtRound, C.EndType.etClosedPolygon);
    co.Execute(out, d * S);
    return fromC(out).filter(p => p.length > 2);
  }

  const lerp = (a, b, t) => a + (b - a) * t;
  const mixP = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  function catmull(pts, closed, seg = 8) {
    const n = pts.length, out = [];
    if (n < 3) return pts.slice();
    const at = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
    const m = closed ? n : n - 1;
    for (let i = 0; i < m; i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
      for (let k = 0; k < seg; k++) {
        const t = k / seg, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
      }
    }
    if (!closed) out.push(pts[n - 1]);
    return out;
  }

  // Eşit aralıklı yeniden örnekleme (köşeler korunur)
  function subdivide(pts, step, closed) {
    const out = [], n = pts.length, m = closed ? n : n - 1;
    for (let i = 0; i < m; i++) {
      const a = pts[i], b = pts[(i + 1) % n], k = Math.max(1, Math.ceil(dist(a, b) / step));
      for (let j = 0; j < k; j++) out.push(mixP(a, b, j / k));
    }
    if (!closed) out.push(pts[n - 1]);
    return out;
  }
  // Köşe tanımadan tam eşit aralık
  function even(pts, step, closed) {
    const src = closed ? pts.concat([pts[0]]) : pts, out = [src[0]];
    let need = step;
    for (let i = 1; i < src.length; i++) {
      let a = src[i - 1]; const b = src[i]; let d = dist(a, b);
      while (d >= need && d > 0) { a = mixP(a, b, need / d); out.push(a); d = dist(a, b); need = step; }
      need -= d;
    }
    if (!closed && dist(out[out.length - 1], src[src.length - 1]) > step * 0.3) out.push(src[src.length - 1]);
    return out;
  }
  const length = pts => { let s = 0; for (let i = 1; i < pts.length; i++) s += dist(pts[i - 1], pts[i]); return s; };

  const ellipse = (cx, cy, rx, ry = rx, rot = 0, n = 48) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    return Array.from({ length: n }, (_, i) => { const a = i / n * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; return [cx + x * c - y * s, cy + x * s + y * c]; });
  };
  function rrect(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    const out = [], arc = (cx, cy, a0) => { for (let i = 0; i <= 8; i++) { const a = a0 + i / 8 * Math.PI / 2; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
    arc(x + w - r, y + r, -Math.PI / 2); arc(x + w - r, y + h - r, 0); arc(x + r, y + h - r, Math.PI / 2); arc(x + r, y + r, Math.PI);
    return out;
  }

  // Köşeli şerit: her noktada ayrı kalınlık, gönyeli köşe, eğik uç kesimi
  function ribbon(pts, w, o = {}) {
    const n = pts.length, W = i => (Array.isArray(w) ? w[i] : w) / 2, L = [], R = [], quads = [];
    const dir = (a, b) => { const d = dist(a, b) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
    const closed = o.closed, m = closed ? n : n - 1;
    // her parça ayrı dörtgen + köşe gönyesi, sonra birleşim: kendiyle kesişme sorunu yok
    for (let i = 0; i < m; i++) {
      const a = pts[i], b = pts[(i + 1) % n], d = dir(a, b), nx = -d[1], ny = d[0], wa = W(i), wb = W((i + 1) % n);
      let a1 = [a[0] + nx * wa, a[1] + ny * wa], a2 = [a[0] - nx * wa, a[1] - ny * wa], b1 = [b[0] + nx * wb, b[1] + ny * wb], b2 = [b[0] - nx * wb, b[1] - ny * wb];
      if (!closed && i === 0 && o.cut0) { a1 = [a1[0] - d[0] * o.cut0, a1[1] - d[1] * o.cut0]; a2 = [a2[0] + d[0] * o.cut0, a2[1] + d[1] * o.cut0]; }
      if (!closed && i === m - 1 && o.cut1) { b1 = [b1[0] + d[0] * o.cut1, b1[1] + d[1] * o.cut1]; b2 = [b2[0] - d[0] * o.cut1, b2[1] - d[1] * o.cut1]; }
      quads.push(orient([a1, b1, b2, a2]));
      if (i < m - 1 || closed) {
        const c = pts[(i + 2) % n], e = dir(b, c), mx = -e[1], my = e[0], cr = d[0] * e[1] - d[1] * e[0], s = cr > 0 ? -1 : 1;
        const p1 = [b[0] + s * nx * wb, b[1] + s * ny * wb], p2 = [b[0] + s * mx * wb, b[1] + s * my * wb];
        const bx = s * (nx + mx), by = s * (ny + my), bl = Math.hypot(bx, by);
        if (bl > 0.02) {
          const k = Math.min(2 / bl, o.miter || 2.1) * wb, tip = [b[0] + bx / bl * k, b[1] + by / bl * k];
          quads.push(orient([b, p1, tip, p2]));
        }
      }
    }
    return union(quads);
  }

  // Yuvarlak uçlu, kalınlığı değişen boru
  function noodle(pts, w, closed) {
    const n = pts.length, W = i => (typeof w === 'function' ? w(pts[i], i / (n - 1)) : Array.isArray(w) ? lerp(w[0], w[1], i / (n - 1)) : w) / 2, set = [];
    for (let i = 0; i < n; i++) {
      set.push(ellipse(pts[i][0], pts[i][1], W(i), W(i), 0, 22));
      const j = closed ? (i + 1) % n : i + 1;
      if (j < n) {
        const a = pts[i], b = pts[j], d = dist(a, b) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, wa = W(i), wb = W(j);
        set.push(orient([[a[0] + nx * wa, a[1] + ny * wa], [b[0] + nx * wb, b[1] + ny * wb], [b[0] - nx * wb, b[1] - ny * wb], [a[0] - nx * wa, a[1] - ny * wa]]));
      }
    }
    return union(set);
  }

  function bounds(ps) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of ps) for (const [x, y] of p) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  }

  // Hızlı nokta-içinde testi (kutu ön elemeli)
  function tester(ps) {
    const bs = ps.map(p => bounds([p]));
    return (x, y) => {
      let c = false;
      for (let k = 0; k < ps.length; k++) {
        const b = bs[k]; if (x < b.x || x > b.x1 || y < b.y || y > b.y1) continue;
        const p = ps[k];
        for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
          const yi = p[i][1], yj = p[j][1];
          if ((yi > y) !== (yj > y) && x < (p[j][0] - p[i][0]) * (y - yi) / (yj - yi) + p[i][0]) c = !c;
        }
      }
      return c;
    };
  }

  // Bir çizgiyi teste göre parçalara ayır; döner: [{pts, closed}]
  function runs(pts, closed, keep) {
    const n = pts.length, k = pts.map((p, i) => keep(p[0], p[1], i));
    if (k.every(Boolean)) return [{ pts, closed }];
    if (!k.some(Boolean)) return [];
    let start = 0; if (closed) while (k[start]) start++;
    const out = []; let cur = null;
    for (let q = 0; q < n; q++) {
      const i = (start + q) % n;
      if (k[i]) (cur ||= []).push(pts[i]); else if (cur) { out.push(cur); cur = null; }
    }
    if (cur) out.push(cur);
    return out.filter(r => r.length > 1).map(r => ({ pts: r, closed: false }));
  }

  function path(ps, closed = true) {
    const p = new Path2D();
    for (const q of ps) { if (!q.length) continue; p.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) p.lineTo(q[i][0], q[i][1]); if (closed) p.closePath(); }
    return p;
  }
  const map = (ps, f) => ps.map(p => p.map(q => f(q[0], q[1])));

  function simplify(p, eps) {
    const c = C.Clipper.CleanPolygon(toC([p])[0], eps * S);
    return c.length > 2 ? c.map(q => [q.X / S, q.Y / S]) : p;
  }

  // Bölge içi tarama çizgileri: gösteri ve dolgu yönü için
  function hatch(ps, step, ang) {
    const c = Math.cos(-ang), s = Math.sin(-ang), rot = map(ps, (x, y) => [x * c - y * s, x * s + y * c]);
    const b = bounds(rot), out = []; let flip = false;
    for (let y = b.y + step / 2; y < b.y1; y += step) {
      const xs = [];
      for (const p of rot) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        if ((p[i][1] > y) !== (p[j][1] > y)) xs.push((p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]);
      }
      xs.sort((a, b) => a - b);
      const row = [];
      for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > step * 0.3) row.push([[xs[i], y], [xs[i + 1], y]]);
      if (flip) row.reverse().forEach(r => r.reverse());
      flip = !flip;
      for (const r of row) out.push(r.map(([x, yy]) => [x * c + yy * s, -x * s + yy * c]));
    }
    return out;
  }

  return { TAU, rng, union, diff, inter, offset, area, orient, lerp, mixP, dist, clamp, catmull, subdivide, even, length, ellipse, rrect, ribbon, noodle, bounds, tester, runs, path, map, simplify, hatch };
})();
