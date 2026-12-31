// Duvar dokuları: taban rengi + boyanın üstüne çarpılan kabartma (boya duvara işlemiş görünsün diye)
const Walls = (() => {
  const list = {
    tugla: 'Tuğla', beton: 'Beton', tren: 'Vagon', kepenk: 'Kepenk', beyaz: 'Beyaz duvar', panel: 'Mavi panel', siyah: 'Siyah kâğıt', defter: 'Kareli defter',
  };
  const S = .5; // yarım çözünürlük yeter
  function grain(c, w, h, n, a, R) {
    for (let i = 0; i < n; i++) { const v = R.chance(.5) ? 0 : 255; c.fillStyle = `rgba(${v},${v},${v},${a * R.f()})`; const s = R.r(.6, 2.2); c.fillRect(R.r(0, w), R.r(0, h), s, s); }
  }
  function blot(c, w, h, n, a, R, dark = 0) {
    for (let i = 0; i < n; i++) { const x = R.r(0, w), y = R.r(0, h), r = R.r(60, 320), g = c.createRadialGradient(x, y, 0, x, y, r), v = dark || R.chance(.5) ? 0 : 255; g.addColorStop(0, `rgba(${v},${v},${v},${a * R.f()})`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  }
  function make(kind, scale = S) {
    const W = Math.round(Piece.W * scale), H = Math.round(Piece.H * scale), mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    const base = mk(), rel = mk(), b = base.getContext('2d'), r = rel.getContext('2d'), R = G.rng(77), k = scale / S;
    b.setTransform(k, 0, 0, k, 0, 0); r.setTransform(k, 0, 0, k, 0, 0);
    const w = 1600, h = 1000, q = Math.min(1, k * 1.4);
    r.fillStyle = '#fff'; r.fillRect(0, 0, w, h);
    const flat = c => { b.fillStyle = c; b.fillRect(0, 0, w, h); };
    if (kind === 'tugla') {
      flat('#6b5d55'); const bw = 100, bh = 34, g = 4;
      for (let y = 0, j = 0; y < h; y += bh, j++) for (let x = -(j % 2) * bw / 2; x < w; x += bw) {
        const t = R.r(-14, 14), sp = R.chance(.12) ? -20 : 0; b.fillStyle = `rgb(${150 + t + sp},${74 + t * .7 + sp * .6},${58 + t * .6 + sp * .5})`; b.fillRect(x + g / 2, y + g / 2, bw - g, bh - g);
        r.fillStyle = `rgba(0,0,0,${R.r(0, .07)})`; r.fillRect(x + g / 2, y + g / 2, bw - g, bh - g);
        r.fillStyle = 'rgba(0,0,0,.3)'; r.fillRect(x, y + bh - g / 2 - 1, bw, g); r.fillRect(x + bw - g / 2 - 1, y, g * .8, bh);
        r.fillStyle = 'rgba(0,0,0,.12)'; r.fillRect(x + g / 2, y + bh - g - 3, bw - g, 3);
      }
      blot(b, w, h, 26, .16, R); grain(b, w, h, 14000 * q, .16, R); grain(r, w, h, 12000 * q, .14, R);
    } else if (kind === 'beton') {
      flat('#b9b6b0'); blot(b, w, h, 60, .1, R); grain(b, w, h, 16000 * q, .13, R); grain(r, w, h, 14000 * q, .12, R);
      for (const x of [533, 1066]) { r.fillStyle = 'rgba(0,0,0,.34)'; r.fillRect(x, 0, 3, h); r.fillStyle = 'rgba(0,0,0,.08)'; r.fillRect(x + 3, 0, 6, h); }
      r.fillStyle = 'rgba(0,0,0,.3)'; r.fillRect(0, 500, w, 3);
      for (const x of [90, 443, 623, 976, 1156, 1510]) for (const y of [90, 410, 590, 910]) { r.fillStyle = 'rgba(0,0,0,.4)'; r.beginPath(); r.arc(x, y, 8, 0, 7); r.fill(); }
      r.strokeStyle = 'rgba(0,0,0,.24)'; for (let i = 0; i < 5; i++) { let x = R.r(0, w), y = R.r(0, h); r.beginPath(); r.moveTo(x, y); for (let j = 0; j < 14; j++) r.lineTo(x += R.r(-18, 22), y += R.r(4, 24)); r.lineWidth = R.r(.7, 1.6); r.stroke(); }
    } else if (kind === 'tren') {
      const g = b.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#c4cad0'); g.addColorStop(.5, '#a9b1b9'); g.addColorStop(1, '#8d959e'); b.fillStyle = g; b.fillRect(0, 0, w, h);
      b.fillStyle = '#c62f2a'; b.fillRect(0, 60, w, 46); b.fillStyle = '#f3f3ef'; b.fillRect(0, 110, w, 8);
      for (let y = 150; y < 900; y += 26) { r.fillStyle = 'rgba(0,0,0,.13)'; r.fillRect(0, y, w, 4); r.fillStyle = 'rgba(0,0,0,.05)'; r.fillRect(0, y + 4, w, 6); }
      for (const x of [400, 800, 1200]) { r.fillStyle = 'rgba(0,0,0,.4)'; r.fillRect(x, 0, 3, h); for (let y = 24; y < h; y += 30) for (const d of [-12, 14]) { r.fillStyle = 'rgba(0,0,0,.28)'; r.beginPath(); r.arc(x + d, y, 3, 0, 7); r.fill(); } }
      r.fillStyle = 'rgba(0,0,0,.35)'; r.fillRect(0, 930, w, 6); b.fillStyle = 'rgba(40,30,24,.5)'; b.fillRect(0, 936, w, 64); blot(b, w, h, 24, .12, R, 1); grain(r, w, h, 7000 * q, .1, R);
    } else if (kind === 'kepenk') {
      flat('#d9d5c9'); for (let y = 0; y < h; y += 40) { const g = r.createLinearGradient(0, y, 0, y + 40); g.addColorStop(0, 'rgba(0,0,0,.32)'); g.addColorStop(.12, 'rgba(0,0,0,.02)'); g.addColorStop(.62, 'rgba(0,0,0,.03)'); g.addColorStop(.94, 'rgba(0,0,0,.2)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); r.fillStyle = g; r.fillRect(0, y, w, 40); }
      blot(b, w, h, 30, .1, R, 1); grain(b, w, h, 6000 * q, .1, R);
    } else if (kind === 'beyaz') { flat('#efeeea'); blot(b, w, h, 40, .045, R, 1); grain(r, w, h, 26000 * q, .1, R); blot(r, w, h, 16, .05, R, 1); }
    else if (kind === 'panel') {
      flat('#2c5fa8'); for (let x = 0; x < w; x += 64) { const g = r.createLinearGradient(x, 0, x + 64, 0); g.addColorStop(0, 'rgba(0,0,0,.28)'); g.addColorStop(.2, 'rgba(0,0,0,0)'); g.addColorStop(.55, 'rgba(0,0,0,0)'); g.addColorStop(.72, 'rgba(0,0,0,.22)'); g.addColorStop(1, 'rgba(0,0,0,.1)'); r.fillStyle = g; r.fillRect(x, 0, 64, h); }
      b.fillStyle = 'rgba(120,58,28,.35)'; for (let i = 0; i < 40; i++) { const x = R.r(0, w), l = R.r(20, 150); b.fillRect(x, h - l, R.r(2, 7), l); } blot(b, w, h, 30, .13, R); grain(b, w, h, 9000 * q, .12, R);
    } else if (kind === 'siyah') { flat('#17171a'); grain(b, w, h, 12000 * q, .1, R); }
    else { flat('#fdfdfb'); b.strokeStyle = 'rgba(60,110,190,.22)'; b.lineWidth = 1; b.beginPath(); for (let x = 25; x < w; x += 25) { b.moveTo(x, 0); b.lineTo(x, h); } for (let y = 25; y < h; y += 25) { b.moveTo(0, y); b.lineTo(w, y); } b.stroke(); }
    return { base, rel, kind };
  }
  // Boyanmış yüzey: duvar + çizim + kabartma
  function compose(ctx, wall, w, h, paint) {
    ctx.drawImage(wall.base, 0, 0, w, h); paint && paint(ctx); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(wall.rel, 0, 0, w, h); ctx.restore();
  }
  return { list, make, compose };
})();
