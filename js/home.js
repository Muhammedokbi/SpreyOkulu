// Ana sayfa: her açılışta yeni duvarlar üretir.
const Home = (() => {
  const $ = id => document.getElementById(id);
  const WORDS = {
    tag: ['SOKAK', 'METRO', 'ASFALT', 'DUVAR', 'RİTİM', 'GECE', 'KAPAK', 'NOTA', 'DUMAN', 'SPREY', 'ZİRVE', 'MAHALLE'],
    throw: ['DUMAN', 'BOMBA', 'PUF', 'GÜÇ', 'SES', 'ROTA', 'OHA', 'BUM', 'KOD', 'YOL', 'HIZ', 'ASLAN'],
    sokak: ['ZEHİR', 'KAOS', 'KRAL', 'NEAZ', 'BETON', 'VOLT', 'AKIN', 'SERT', 'DEV', 'EFSANE', 'RÜZGAR', 'PENÇE'],
    semi: ['ROKET', 'VOLT', 'ŞAFAK', 'NEON', 'TURBO', 'ALEV', 'KURT', 'STİL', 'ZOR', 'GÖLGE'],
    wild: ['FLOW', 'KAOS', 'KRAL', 'VAHŞİ', 'ATEŞ', 'ZIRH', 'NOVA', 'ASİ', 'OKLU', 'RAW'],
    mega: ['VOLT', 'BOMBA', 'SES', 'KRAL', 'DEV', 'NEON', 'BOOM', 'STAR'],
  };
  const INFO = {
    tag: 'Tek vuruşta imza. El akışını kurar.', throw: 'Şişkin, köşesiz, iki renk. Hızlı ama sağlam.', sokak: 'İçe çöken kenarlar, boynuz uçlar, kilitli harfler.', semi: 'Boynuzların ucundan oklar çıkar, 3D derinleşir.', wild: 'Harfler iç içe, oklar her yönde. Okuması da zor.',
  };
  let seen = Store.pref('gorulen') || []; const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0], pick = a => a[rnd() % a.length];
  const word = k => { const free = WORDS[k].filter(w => !seen.includes(k + w)), w = pick(free.length ? free : WORDS[k]); seen.push(k + w); seen = seen.slice(-34); return w; };
  const walls = {}, thumbWall = (k, w) => walls[k + w] ||= Walls.make(k, w / Piece.W);
  function paint(c, spec, o = {}) { const P = o.P || Piece.build(spec), x = c.getContext('2d'), k = c.width / Piece.W; x.setTransform(1, 0, 0, 1, 0, 0); Walls.compose(x, thumbWall(P.wall, c.width), c.width, c.height, q => { q.save(); q.scale(k, k); Piece.render(q, P, o); q.restore(); }); return P; }

  // görünür olunca sırayla çiz
  const queue = []; let busy = false;
  const run = () => { const j = queue.shift(); if (!j) { busy = false; return; } try { j(); } catch (e) { console.error(e); } setTimeout(run, 8); };
  const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); queue.push(e.target._draw); if (!busy) { busy = true; setTimeout(run, 0); } } }, { rootMargin: '500px 300px' });
  const lazy = (n, f) => { n._draw = f; io.observe(n); };

  function card(spec, title, sub) {
    const b = document.createElement('button'); b.className = 'pc'; const c = document.createElement('canvas'); c.width = 640; c.height = 400; b.append(c); const s = document.createElement('span'); s.append(title); const m = document.createElement('small'); m.textContent = sub; s.append(m); b.append(s); lazy(c, () => paint(c, spec)); b.onclick = () => Studio.open({ spec }); return b;
  }
  const mkWord = (k, w = word(k)) => ({ kind: 'word', word: w, style: k, seed: rnd() });
  const mkChar = c => ({ kind: 'char', char: c, seed: rnd() }), mkMega = () => ({ kind: 'mega', word: word('mega'), char: pick(Object.keys(Chars.list)), style: pick(['sokak', 'semi', 'throw']), seed: rnd() });

  function levels() {
    const box = $('levels'); box.innerHTML = ''; const fin = Store.pref('biten') || {};
    const row = (key, no, name, info, cards) => { const d = document.createElement('div'); d.className = 'lv'; const l = document.createElement('div'), n = document.createElement('canvas'); n.className = 'n'; n.width = 300; n.height = 240; n.setAttribute('aria-hidden', 'true'); lazy(n, () => glyph(n, no, key in Piece.STYLE ? key : 'sokak', 3)); const h = document.createElement('h3'); h.textContent = name; const p = document.createElement('p'); p.textContent = info; l.append(n, h, p); if (fin[key]) { const q = document.createElement('p'); q.className = 'cnt'; q.textContent = `${fin[key]} duvar bitti`; l.append(q); } const s = document.createElement('div'); s.className = 'strip'; s.append(...cards); d.append(l, s); box.append(d); };
    Object.keys(Piece.STYLE).forEach((k, i) => row(k, String(i + 1), Piece.STYLE[k].ad, INFO[k], [0, 1, 2].map(() => { const s = mkWord(k); return card(s, s.word, Piece.LV[Piece.STYLE[k].lv]); })));
    const cs = G.rng(rnd()).shuffle(Object.keys(Chars.list)).slice(0, 3); row('char', 'K', 'Karakter', 'Daire ve kutudan doğan sokak tipleri.', cs.map(c => card(mkChar(c), Chars.list[c].ad, 'Orta')));
    row('mega', 'XL', 'Dev duvar', 'Kelime ve karakter yan yana, en uzun ders.', [0, 1, 2].map(() => { const s = mkMega(); return card(s, s.word, Chars.list[s.char].ad); }));
    Store.pref('gorulen', seen);
  }

  // tek harf amblemi
  function glyph(c, ch, style, seed) {
    const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); const R = G.rng(seed * 131 + ch.charCodeAt(0)), ls = [...ch].map((q, i) => (style === 'tag' ? Letters : Street).build(q, style, R, { first: !i, last: i === ch.length - 1 })); let off = 0; const ps = ls.map(l => { const b = G.bounds(l.polys), m = G.map(l.polys, (u, v) => [u - b.x + off, v]); off += b.w - 60; return m; });
    const all = ps.flat(), b = G.bounds(all), s = Math.min((c.width - 34) / b.w, (c.height - 34) / b.h); x.translate(c.width / 2 - 4, c.height / 2 - 4); x.scale(s, s); x.translate(-b.cx, -b.cy); x.lineJoin = 'round'; const w = 9 / s;
    for (const p of ps.reverse()) { const q = G.path(p); if (style !== 'tag') { x.fillStyle = '#e5202b'; x.strokeStyle = '#121212'; x.lineWidth = w; for (let i = 10; i > 0; i--) { x.save(); x.translate(i * 1.2 / s, i * 1.2 / s); x.stroke(q); x.fill(q); x.restore(); } x.stroke(q); x.fillStyle = '#fff'; x.fill(q); } else { x.fillStyle = '#121212'; x.fill(q); } }
  }

  let hero = null, hp = null, hT = 0;
  function setHero() { clearTimeout(hT); const k = pick(['sokak', 'sokak', 'semi', 'wild', 'mega']); hero = k === 'mega' ? mkMega() : mkWord(k); hp = paint($('heroC'), hero); $('heroT').textContent = hp.title; $('heroS').textContent = `${hp.sub}, ${Piece.LV[hp.lv].toLocaleLowerCase('tr')} seviye. ${hp.steps.length} adımda, boş duvardan imzaya.`; }
  $('heroGo').onclick = () => Studio.open({ spec: hero }); $('heroFree').onclick = () => Studio.open({ free: true });
  $('heroPlay').onclick = () => { clearTimeout(hT); let i = 0; const go = () => { if (!hp || $('home').hidden) return; paint($('heroC'), hero, { P: hp, upto: i }); $('heroS').textContent = i < hp.steps.length - 1 ? `${i + 1}. adım: ${hp.steps[i].t}` : `${hp.steps.length} adım tamam. Sıra kalemde.`; if (++i < hp.steps.length) hT = setTimeout(go, 850); }; go(); scrollTo({ top: 0, behavior: 'smooth' }); };
  $('again').onclick = () => { levels(); setHero(); };

  // istenen kelime
  let mk = { style: 'sokak', seed: rnd() }, mT = 0;
  const seg = (box, get, set) => { box.innerHTML = Object.entries(Piece.STYLE).map(([k, v]) => `<button type="button" data-s="${k}">${v.lv}. ${v.ad}</button>`).join(''); const sy = () => { for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.s === get()); }; box.onclick = e => { if (e.target.dataset.s) { set(e.target.dataset.s); sy(); } }; sy(); };
  const mkSpec = () => { const w = Letters.clean($('mkWord').value).slice(0, 8); return w && { kind: 'word', word: w, style: mk.style, seed: mk.seed }; };
  const mkDraw = () => { const s = mkSpec(), h = $('mkHint'); h.classList.toggle('bad', !s); h.textContent = s ? 'En çok 8 harf. Türkçe harfler ve rakamlar olur.' : 'En az bir harf ya da rakam yaz.'; if (s) paint($('mkC'), s); };
  $('mkWord').oninput = () => { clearTimeout(mT); mT = setTimeout(mkDraw, 220); }; $('mkDice').onclick = () => { mk.seed = rnd(); mkDraw(); };
  $('mkForm').onsubmit = e => { e.preventDefault(); const s = mkSpec(); if (s) Studio.open({ spec: s }); else { mkDraw(); $('mkWord').focus(); } };
  seg($('mkStyle'), () => mk.style, s => { mk.style = s; mkDraw(); }); lazy($('mkC'), mkDraw);

  // alfabe
  let ab = 'sokak';
  function abc() { const d = $('abc'); d.innerHTML = ''; for (const ch of 'ABCÇDEFGĞHIİJKLMNOÖPQRSŞTUÜVWXYZ0123456789') { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 170; b.setAttribute('aria-label', `${ch} harfini çalış`); b.append(c); const st = ab; lazy(c, () => glyph(c, ch, st, 5)); b.onclick = () => Studio.open({ spec: { kind: 'word', word: ch, style: st, seed: rnd() } }); d.append(b); } }
  seg($('abStyle'), () => ab, s => { ab = s; abc(); }); abc();
  for (const k in Drills.list) $('drills').append(card({ kind: 'drill', id: k }, Drills.list[k].ad, Drills.list[k].uz));

  // defter
  async function works() {
    const a = await Store.all(); $('defter').hidden = !a.length; const w = $('works'); w.querySelectorAll('img').forEach(i => URL.revokeObjectURL(i.src)); w.innerHTML = '';
    for (const o of a) { const d = document.createElement('div'); d.className = 'wk'; const b = document.createElement('button'); b.className = 'pc'; const i = document.createElement('img'); i.width = 576; i.height = 360; i.alt = ''; if (o.thumb) i.src = URL.createObjectURL(o.thumb); const s = document.createElement('span'), m = document.createElement('small'); s.append(o.title || 'Duvar'); m.textContent = o.free ? 'Serbest' : `${(o.done || []).filter(Boolean).length} / ${o.steps} adım`; s.append(m); b.append(i, s); b.onclick = () => Studio.fromSaved(o.id); const x = document.createElement('button'); x.className = 'del'; x.textContent = 'Sil'; x.onclick = async () => { if (x.classList.contains('q')) { await Store.del(o.id); works(); } else { x.classList.add('q'); x.textContent = 'Silinsin mi?'; setTimeout(() => { x.classList.remove('q'); x.textContent = 'Sil'; }, 2600); } }; d.append(b, x); w.append(d); }
  }
  setHero(); levels(); works();
  return { back: () => { works(); }, paint, glyph };
})();

{
  const h = window.claude?.hot; h?.snapshot?.(() => Studio.state()); const go = d => { if (d && d.id) Studio.fromSaved(d.id); else if (location.hash === '#cizim') history.replaceState(null, '', location.pathname); };
  h?.ready ? h.ready(go) : go(h?.data);
  if ('serviceWorker' in navigator && /github\.io$/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
}
