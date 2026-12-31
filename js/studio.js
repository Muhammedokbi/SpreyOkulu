// Stüdyo: ders akışı, kılavuz, isabet takibi, araç ve renk arayüzü.
const Studio = (() => {
  const $ = id => document.getElementById(id), el = $('studio'), NAMES = ['Taslak', 'Fon', '3D', 'Dolgu', 'Kontur'];
  const S = { P: null, free: false, step: 0, part: 0, done: [], id: null, spec: null, guide: true, maskOn: true, maskOut: false, ghost: 0, wallK: 'beton', track: [], recent: [], acc: [0, 0], open: false };
  const pref = Object.assign({ smooth: .45, drip: 1, tilt: 1, sound: 1, pen: 'auto', left: 0, ghost: 0 }, Store.pref('ayar') || {});
  const sizes = Store.pref('boy') || {};
  const E = Engine($('cMain'), $('cOver'), {
    view: () => { gDirty = true; ringSize(); }, frame: () => { if (gDirty || E.sten || E.opt.line && E.lineGhost()) drawGuide(); },
    dab: hit, hist: (u, r) => { $('bUndo').disabled = !u; $('bRedo').disabled = !r; }, change: () => later(), start: () => { stopDemo(); closePop(); }, end: () => { gDirty = true; E.kick(); syncParts(); },
    hover: moveRing, down: moveRing, pen: () => toast('Pencil görüldü: kalem çizer, parmak gezdirir'), pressure: () => toast('Basınç algılandı'),
    tap: n => toast(n === 2 ? 'Geri alındı' : 'Yinelendi'), picked: c => { setColor(c); setMode('paint'); }, acted: () => {}, stencil: s => { const p = shapeAt(s); if (p) E.stampShape(p); },
  });
  let gDirty = true, tT = 0;
  function toast(t) { const q = $('toast'); q.textContent = t; q.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => q.classList.remove('on'), 1900); }

  // ---------- uçlar ve boylar
  const rail = $('rail');
  function capThumb(k) {
    const c = document.createElement('canvas'); c.width = 132; c.height = 54; const x = c.getContext('2d'), R = G.rng(7), cap = CAPS[k], w = { tebesir: 4, skinny: 7, standart: 14, fat: 24, soft: 26, kesik: 17, marker: 11, rulo: 26, sicrat: 0, silgi: 20 }[k]; x.fillStyle = x.strokeStyle = '#121212'; x.lineCap = 'round';
    const at = t => [18 + t * 96, 27 - Math.sin(t * 6.2) * (w > 20 ? 5 : 12)];
    if (cap.k === 'nib') for (let t = 0; t < 1; t += .004) { const [a, b] = at(t); x.beginPath(); x.moveTo(a - 9, b + 7); x.lineTo(a + 9, b - 7); x.lineWidth = 3; x.stroke(); }
    else if (cap.k === 'pen') { x.lineWidth = w; x.beginPath(); for (let t = 0; t <= 1; t += .02) x.lineTo(...at(t)); x.stroke(); }
    else if (k === 'silgi') { x.lineWidth = 26; x.beginPath(); x.moveTo(20, 27); x.lineTo(112, 27); x.stroke(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 15; x.beginPath(); x.moveTo(34, 27); x.lineTo(98, 27); x.stroke(); }
    else if (k === 'sicrat') for (let i = 0; i < 46; i++) { x.beginPath(); x.arc(66 + (R.f() + R.f() - 1) * 56, 27 + (R.f() + R.f() - 1) * 24, .8 + R.f() ** 4 * 9, 0, 7); x.fill(); }
    else { const soft = k === 'soft' ? .16 : k === 'tebesir' ? .5 : .42; for (let i = 0; i < 2600; i++) { const [a, b] = at(R.f()), d = (R.f() + R.f() + R.f() - 1.5) / (k === 'rulo' ? 1.5 : 1.1) * w; x.globalAlpha = soft; const s = k === 'soft' ? 1.3 : 2; x.fillRect(a, b + (k === 'rulo' ? (R.f() - .5) * w * 1.1 : d), s, s); } }
    return c;
  }
  for (const k in CAPS) { const b = document.createElement('button'); b.dataset.cap = k; b.append(capThumb(k), CAPS[k].ad); b.title = CAPS[k].uz; b.onclick = () => { setMode('paint'); setCap(k); }; rail.append(b); }
  rail.append(document.createElement('hr'));
  for (const [m, i, t] of [['bucket', 'bucket', 'Kova'], ['pick', 'pick', 'Damlalık'], ['stencil', 'stencil', 'Şablon']]) { const b = document.createElement('button'); b.dataset.mode = m; b.innerHTML = `<svg><use href="#i-${i}"/></svg>${t}`; b.onclick = () => { setMode(E.mode === m && m !== 'stencil' ? 'paint' : m); if (m === 'stencil') popStencil(); }; rail.append(b); }
  const sync = () => { for (const b of rail.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.cap ? E.mode === 'paint' && b.dataset.cap === E.tool.cap : b.dataset.mode === E.mode); };
  function setMode(m) { E.mode = m; sync(); ringSize(); }
  const rng = () => CAPS[E.tool.cap].r, toR = v => { const [a, b] = rng(); return a * (b / a) ** (v / 100); }, toV = r => { const [a, b] = rng(); return Math.log(r / a) / Math.log(b / a) * 100; };
  function setCap(k, size) { E.tool.cap = k; E.tool.size = G.clamp(size || sizes[k] || CAPS[k].d, ...CAPS[k].r); $('rSize').value = toV(E.tool.size); $('oSize').textContent = Math.round(E.tool.size); sync(); ringSize(); }
  $('rSize').oninput = e => { E.tool.size = toR(+e.target.value); sizes[E.tool.cap] = E.tool.size; Store.pref('boy', sizes); $('oSize').textContent = Math.round(E.tool.size); ringSize(); ring.style.opacity = 1; place(E.cw / 2, E.ch / 2); };
  $('rFlow').oninput = e => setFlow(+e.target.value / 100);
  const setFlow = v => { E.tool.flow = v; $('rFlow').value = v * 100; $('oFlow').textContent = '%' + Math.round(v * 100); };
  const ring = $('ring'); let rs = 20, ra = 0;
  function ringSize() { rs = Math.max(3, E.tool.size * E.view.s); ring.style.width = ring.style.height = rs * 2 + 'px'; ring.style.margin = `${-rs}px 0 0 ${-rs}px`; }
  function place(x, y) { ring.style.transform = `translate(${x}px,${y}px)`; clearTimeout(ra); ra = setTimeout(() => ring.style.opacity = 0, 900); }
  function moveRing(e) { if (e.pointerType === 'touch' && E.penSeen) return; ring.style.opacity = E.mode === 'paint' ? 1 : 0; $('cOver').style.cursor = E.mode === 'paint' ? 'none' : 'crosshair'; place(e._x, e._y); }

  // ---------- renk
  const FAM = [['Sarı', 50, 100], ['Turuncu', 27, 100], ['Kırmızı', 357, 88], ['Pembe', 330, 92], ['Mor', 276, 78], ['Mavi', 220, 88], ['Gök', 197, 92], ['Turkuaz', 174, 78], ['Yeşil', 138, 66], ['Fıstık', 82, 78], ['Toprak', 26, 46], ['Gri', 220, 6]];
  const hsl = (h, s, l) => { s /= 100; l /= 100; const f = n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
  const RACK = []; for (const l of [94, 84, 74, 64, 55, 47, 39, 31, 22, 12]) for (const [n, h, s] of FAM) RACK.push([hsl(h, s, n === 'Gri' ? { 94: 100, 12: 4 }[l] ?? l : l), `${n} ${Math.round(100 - l)}`]);
  const toHsv = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), d = M - Math.min(r, g, b); return { h: d ? 60 * (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0, s: M ? d / M : 0, v: M }; };
  const fromHsv = ({ h, s, v }) => { const f = n => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(5) + f(3) + f(1); };
  function setColor(c, keep) { E.tool.color = c.toLowerCase(); if (!keep) E.tool.fin = 'normal'; $('cur').firstElementChild.style.background = { krom: 'linear-gradient(135deg,#eef,#889,#fff,#778)', altin: 'linear-gradient(135deg,#ffe58a,#b57a08,#ffe9a0)', gokkusagi: 'none' }[E.tool.fin] || c; if (CAPS[E.tool.cap].erase) setCap('standart'); cans(); }
  function useColor(c) { S.recent = [c, ...S.recent.filter(x => x !== c)].slice(0, 8); Store.pref('renk', S.recent); }
  function cans() {
    const st = cur(), a = st ? [...new Set([...st.parts.map(p => p.col), ...(st.cols || []), st.col].filter(Boolean))] : [], base = ['#ffffff', '#111111'], pal = S.P ? [...S.P.pal.fill, ...S.P.pal.d3, S.P.pal.bg[0], S.P.pal.field] : ['#ffd21f', '#ff7a1a', '#e5202b', '#f0349b', '#7a35e0', '#1f56f0', '#19b6d6', '#12a85a'];
    const set = [...a, '|', ...new Set([...pal, ...base, ...S.recent])].filter((c, i, z) => c === '|' ? a.length : i < a.length || !a.includes(c));
    $('cans').innerHTML = set.map(c => c === '|' ? '<hr>' : `<button data-c="${c}" style="--c:${c}" aria-label="Renk ${c}" aria-pressed="${c.toLowerCase() === E.tool.color}"></button>`).join('');
  }
  $('cans').onclick = e => { const c = e.target.dataset.c; if (c) { Sound.shake(); setColor(c); if (E.mode !== 'bucket') setMode('paint'); } };
  $('cur').onclick = () => $('pop').hidden || $('pop').dataset.k !== 'renk' ? popColor() : closePop();
  function popColor() {
    const p = pop('renk', 'Bütün renkler', true); let v = toHsv(E.tool.color);
    p.insertAdjacentHTML('beforeend', `<div class="cw"><div><div id="sv" role="slider" tabindex="0" aria-label="Doygunluk ve parlaklık" aria-valuenow="0"><b></b></div><div id="hu" role="slider" tabindex="0" aria-label="Renk tonu" aria-valuenow="0"><b></b></div><input id="hx" aria-label="Renk kodu" name="renk" maxlength="7" spellcheck="false" autocomplete="off"></div><div><div class="rack">${RACK.map(([c, n]) => `<button data-c="${c}" style="--c:${c}" aria-label="${n}" title="${n}"></button>`).join('')}</div></div></div><h4>Özel kutular</h4><div class="fin">${[['normal', 'Mat'], ['krom', 'Krom'], ['altin', 'Altın'], ['neon', 'Neon ışıma'], ['gokkusagi', 'Gökkuşağı']].map(([k, n]) => `<button data-f="${k}">${n}</button>`).join('')}</div>`);
    const sv = $('sv'), hu = $('hu'), hx = $('hx');
    const show = () => { const c = E.tool.color; sv.style.setProperty('--h', v.h); sv.firstChild.style.left = v.s * 100 + '%'; sv.firstChild.style.top = (1 - v.v) * 100 + '%'; hu.firstChild.style.left = `calc(12px + (100% - 24px) * ${v.h / 360})`; sv.setAttribute('aria-valuenow', Math.round(v.s * 100)); hu.setAttribute('aria-valuenow', Math.round(v.h)); if (document.activeElement !== hx) hx.value = c; for (const b of p.querySelectorAll('.rack button')) b.setAttribute('aria-pressed', b.dataset.c === c); for (const b of p.querySelectorAll('.fin button')) b.setAttribute('aria-pressed', b.dataset.f === E.tool.fin); };
    const put = () => { setColor(fromHsv(v), E.tool.fin === 'neon'); show(); };
    const drag = (n, f) => { const m = e => { const r = n.getBoundingClientRect(); f(G.clamp((e.clientX - r.left) / r.width, 0, 1), G.clamp((e.clientY - r.top) / r.height, 0, 1)); put(); }; n.onpointerdown = e => { n.setPointerCapture(e.pointerId); m(e); n.onpointermove = m; }; n.onpointerup = n.onpointercancel = () => { n.onpointermove = null; useColor(E.tool.color); }; };
    drag(sv, (x, y) => { v.s = x; v.v = 1 - y; }); drag(hu, x => { v.h = Math.min(359.9, x * 360); if (v.s < .05) v.s = 1; if (v.v < .1) v.v = 1; });
    sv.onkeydown = hu.onkeydown = e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!d) return; e.preventDefault(); if (e.target === hu) v.h = (v.h + (d[0] + d[1]) * 4 + 360) % 360; else { v.s = G.clamp(v.s + d[0] * .03, 0, 1); v.v = G.clamp(v.v + d[1] * .03, 0, 1); } put(); };
    hx.oninput = () => { const m = hx.value.trim().replace(/^#?/, '#'); if (/^#[0-9a-f]{6}$/i.test(m)) { v = toHsv(m); setColor(m); useColor(m.toLowerCase()); show(); } };
    p.querySelector('.rack').onclick = e => { const c = e.target.dataset.c; if (c) { v = toHsv(c); setColor(c, E.tool.fin === 'neon'); useColor(c); show(); Sound.shake(); } };
    p.querySelector('.fin').onclick = e => { const f = e.target.dataset.f; if (f) { E.tool.fin = f; setColor(E.tool.color, true); show(); } };
    show();
  }

  // ---------- açılır panel
  function pop(k, t, col) { const p = $('pop'); p.dataset.k = k; p.className = col ? 'col' : ''; p.innerHTML = ''; const h = document.createElement('h3'); h.textContent = t; p.append(h); p.hidden = false; p.scrollTop = 0; return p; }
  function closePop() { $('pop').hidden = true; $('pop').dataset.k = ''; }
  const toggle = (id, k, f) => { $(id).onclick = () => $('pop').dataset.k === k && !$('pop').hidden ? closePop() : f(); };
  const optBtn = (p, t, s, on, f) => { const b = document.createElement('button'); b.className = 'opt'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', !!on()); b.innerHTML = `<span><b>${t}</b><small>${s}</small></span><span class="sw"></span>`; b.onclick = () => { f(!on()); b.setAttribute('aria-checked', !!on()); savePref(); }; p.append(b); };
  const slide = (p, t, id, v, f) => { const d = document.createElement('div'); d.innerHTML = `<label class="opt" for="${id}"><span><b>${t}</b></span><output>%${Math.round(v * 100)}</output></label><input type="range" id="${id}" min="0" max="100" value="${v * 100}">`; d.querySelector('input').oninput = e => { f(e.target.value / 100); d.querySelector('output').textContent = '%' + e.target.value; savePref(); }; p.append(d); };
  function savePref() { Object.assign(pref, { smooth: E.opt.smooth, drip: E.opt.drip, tilt: E.opt.tilt, sound: E.opt.sound, pen: E.opt.pen, left: el.classList.contains('left') ? 1 : 0, ghost: S.ghost }); Store.pref('ayar', pref); }
  toggle('bSet', 'ayar', () => {
    const p = pop('ayar', 'Kalem ve ayarlar');
    slide(p, 'Titreme önleyici', 'rSm', E.opt.smooth, v => { E.opt.smooth = v; });
    slide(p, 'Bitmiş resmin hayaleti', 'rGh', S.ghost, v => { S.ghost = v; gDirty = true; E.kick(); });
    optBtn(p, 'Yalnız kalem çizsin', 'Parmak gezdirir, avuç içi iz bırakmaz. Pencil görülünce kendiliğinden açılır.', () => E.opt.pen === 'pen' || E.opt.pen === 'auto' && E.penSeen, v => { E.opt.pen = v ? 'pen' : 'touch'; });
    optBtn(p, 'Kalem eğimi', 'Kalemi yatırınca sprey konisi uzar.', () => E.opt.tilt, v => { E.opt.tilt = v ? 1 : 0; });
    optBtn(p, 'Damlama', 'Aynı yerde bekleyince boya akar.', () => E.opt.drip, v => { E.opt.drip = v ? 1 : 0; });
    optBtn(p, 'Düz çizgi', 'Başlangıçtan bitişe cetvel gibi çeker.', () => E.opt.line, v => { E.opt.line = v ? 1 : 0; });
    optBtn(p, 'Simetri', 'Sol ve sağ birlikte boyanır.', () => E.opt.sym, v => { E.opt.sym = v ? 1 : 0; gDirty = true; E.kick(); });
    optBtn(p, 'Sprey sesi', 'Kutunun tıslaması ve çalkalama.', () => E.opt.sound, v => { E.opt.sound = v ? 1 : 0; });
    optBtn(p, 'Solak düzeni', 'Uçlar sağa, ders sola geçer.', () => el.classList.contains('left'), v => { el.classList.toggle('left', v); fit(); });
    const h = document.createElement('p'); h.className = 'opt'; h.innerHTML = '<small>İki parmak: yakınlaş ve döndür. İki parmakla dokun: geri al. Üç parmakla dokun: yinele. USB-C Pencil basınç göndermez; o zaman basınç hızdan hesaplanır.</small>'; p.append(h);
  });
  toggle('bWall', 'duvar', () => {
    const p = pop('duvar', 'Duvar yüzeyi'), d = document.createElement('div'); d.className = 'walls';
    for (const k in Walls.list) { const b = document.createElement('button'), w = Walls.make(k, .1), c = document.createElement('canvas'); c.width = 320; c.height = 200; Walls.compose(c.getContext('2d'), w, 320, 200); b.append(c, Walls.list[k]); b.setAttribute('aria-pressed', k === S.wallK); b.onclick = () => { setWall(k); d.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); later(); }; d.append(b); }
    p.append(d);
  });
  toggle('bLayers', 'katman', function layers() {
    const p = pop('katman', 'Katmanlar');
    for (let i = 4; i >= 0; i--) {
      const l = E.layers[i], d = document.createElement('div'); d.className = 'ly' + (i === E.layer ? ' at' : '');
      d.innerHTML = `<button class="ic ${l.vis ? '' : 'off'}" aria-label="${NAMES[i]} görünsün" aria-pressed="false"><svg><use href="#i-eye"/></svg></button><button class="nm">${NAMES[i]}</button><button class="cl">Temizle</button><input type="range" min="0" max="100" value="${l.op * 100}" aria-label="${NAMES[i]} saydamlığı">`;
      const [v, n, c, o] = d.children; v.onclick = () => { l.vis = !l.vis; v.classList.toggle('off', !l.vis); E.redraw(); }; n.onclick = () => { E.layer = i; layers(); }; c.onclick = () => { E.clearLayer(i); toast(`${NAMES[i]} temizlendi, geri alınabilir`); }; o.oninput = () => { l.op = o.value / 100; E.redraw(); };
      p.append(d);
    }
  });

  // ---------- şablonlar
  const u = (ps, s = 1) => ps.map(p => [p[0] * s, p[1] * s, p[2]]);
  const STEN = {
    yildiz: [Piece.star5(0, 0, 1)], ok: [Street.curveP(u([[0, -1, -.1], [.8, .1, -.1], [.32, -.05, -.1], [.3, .95, 0], [-.3, .95, -.1], [-.32, -.05, -.1], [-.8, .1, -.1]]))], tac: [Street.curveP(u([[-.8, .6, 0], [-1, -.45, 0], [-.42, .02, 0], [0, -.75, 0], [.42, .02, 0], [1, -.45, 0], [.8, .6, -.06]]))],
    simsek: [Street.curveP(u([[.2, -1, 0], [-.62, .14, 0], [-.06, .08, 0], [-.34, 1, 0], [.62, -.26, 0], [.06, -.18, 0], [.5, -1, 0]]))], pence: [Street.claw(0, -.1, 2, .62, 0)], kalp: [G.catmull([[0, .9], [-.75, .1], [-.85, -.45], [-.4, -.75], [0, -.4], [.4, -.75], [.85, -.45], [.75, .1]], true, 8)],
    bulut: G.map(G.union(G.map([[-.62, .12, .36], [-.2, -.25, .44], [.32, -.18, .42], [.68, .14, .32], [.05, .2, .42]].map(([x, y, r]) => G.ellipse(x, y, r)), (x, y) => [x * 100, y * 100])), (x, y) => [x / 100, y / 100]),
    alev: [G.catmull([[0, -1], [.18, -.5], [.5, -.62], [.52, -.05], [.74, .2], [.5, .8], [0, 1], [-.5, .8], [-.74, .25], [-.5, -.15], [-.32, .02], [-.28, -.55]], true, 7)],
  };
  const SN = { yildiz: 'Yıldız', ok: 'Ok', tac: 'Taç', simsek: 'Şimşek', pence: 'Pençe', kalp: 'Kalp', bulut: 'Bulut', alev: 'Alev' };
  S.sten = 'yildiz';
  const shapeAt = s => { const c = Math.cos(s.a), d = Math.sin(s.a); return G.map(STEN[S.sten], (x, y) => [s.x + (x * c - y * d) * s.r, s.y + (x * d + y * c) * s.r]).map(G.orient); };
  function popStencil() {
    const p = pop('sten', 'Şablon'), d = document.createElement('div'); d.className = 'sten';
    for (const k in STEN) { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 120; const x = c.getContext('2d'); x.translate(60, 60); x.scale(50, 50); x.fill(G.path(STEN[k])); b.append(c); b.setAttribute('aria-label', SN[k]); b.setAttribute('aria-pressed', k === S.sten); b.onclick = () => { S.sten = k; setMode('stencil'); d.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); }; d.append(b); }
    p.append(d); p.insertAdjacentHTML('beforeend', '<p class="opt"><small>Kalemi şeklin ortasına koy, dışarı çekerek büyüt ve döndür. Kaldırınca boyanır.</small></p>');
  }

  // ---------- serbest moda kılavuz yazı
  let gStyle = 'sokak';
  toggle('bText', 'yazi', () => {
    const p = pop('yazi', 'Kılavuz yazı'); p.insertAdjacentHTML('beforeend', `<label for="gW">Kelime</label><input id="gW" name="kilavuz" maxlength="8" autocomplete="off" spellcheck="false" style="width:100%;height:48px;border:2px solid;border-radius:6px;padding:0 10px;font-size:18px;text-transform:uppercase" value="${(S.P && S.P.spec.word) || ''}" placeholder="ör. ROTA…"><div class="seg" id="gS">${Object.entries(Piece.STYLE).map(([k, v]) => `<button data-s="${k}" aria-pressed="${k === gStyle}">${v.ad}</button>`).join('')}</div><div class="row" style="margin-top:14px"><button class="btn main sm" id="gGo">Duvara koy</button><button class="btn sm" id="gNo">Kaldır</button></div><p class="opt"><small>Yalnız ince bir kılavuz gelir; boyamak kaleme kalır. Maske düğmesi harflerin içini korur.</small></p>`);
    $('gS').onclick = e => { if (e.target.dataset.s) { gStyle = e.target.dataset.s; for (const b of $('gS').children) b.setAttribute('aria-pressed', b === e.target); } };
    $('gGo').onclick = () => { const w = Letters.clean($('gW').value).slice(0, 8); if (!w) return toast('Önce bir kelime yaz'); S.P = Piece.build({ kind: 'word', word: w, style: gStyle, seed: Math.random() * 1e9 | 0 }); S.spec = S.P.spec; S.guide = true; ghost = null; mask(); cans(); gDirty = true; E.kick(); later(); };
    $('gNo').onclick = () => { S.P = null; S.spec = null; ghost = null; mask(); gDirty = true; E.kick(); closePop(); later(); };
  });

  // ---------- maske
  function region() { if (!S.P) return null; if (S.free) return S.P.U.length ? S.P.U : null; const s = cur(), p = s.parts[S.part]; return s.kind === 'fill' ? (s.id === 'krenk' || s.id === 'b' ? G.offset(p.region, 3) : s.mask || p.region) : S.P.U.length ? S.P.U : null; }
  function mask() {
    const r = region(), st = cur(), use = r && S.maskOn && (S.free || st.kind === 'fill' || S.maskForce); E.setMask(use ? r : null); E.maskOut = S.maskOut;
    $('bMask').disabled = !r; $('bMask').classList.toggle('on', !!use); $('maskT').textContent = !use ? 'Maske yok' : S.maskOut ? 'Dışını boya' : 'İçini boya';
  }
  $('bMask').onclick = () => { const on = !!E.mask; if (!on) { S.maskOn = S.maskForce = true; S.maskOut = false; } else if (!S.maskOut) S.maskOut = true; else { S.maskOn = S.maskForce = false; S.maskOut = false; } mask(); toast({ true: S.maskOut ? 'Şeklin içi korunuyor' : 'Boya şeklin dışına taşmaz', false: 'Maske kapalı: elde tutmak kaleme kalır' }[!!E.mask]); };

  // ---------- adım takibi
  const cur = () => S.P && !S.free ? S.P.steps[S.step] : null, CELL = 70;
  function buildTrack() {
    const st = cur(); S.track = []; S.acc = [0, 0]; if (!st) return;
    st.parts.forEach((p, pi) => {
      const t = { pts: [], n: 0, grid: new Map(), r: st.kind === 'fill' }, add = (x, y, l) => { const q = { x, y, h: false, l }; t.pts.push(q); const k = Math.floor(x / CELL) + ',' + Math.floor(y / CELL); (t.grid.get(k) || t.grid.set(k, []).get(k)).push(q); };
      if (p.region) { const b = G.bounds(p.region), ins = G.tester(p.region), g = G.clamp(Math.sqrt(b.w * b.h) / 22, 24, 74); for (let y = b.y + g / 2; y < b.y1; y += g) for (let x = b.x + g / 2; x < b.x1; x += g) if (ins(x, y)) add(x, y, 0); }
      else p.lines.forEach((l, li) => G.even(l.pts, 22, l.closed).forEach(q => add(q[0], q[1], li)));
      if (S.done[S.step]) { t.pts.forEach(q => { q.h = true; }); t.n = t.pts.length; }
      S.track[pi] = t;
    });
  }
  function hit(x, y, r) {
    const st = cur(); if (!st || CAPS[E.tool.cap].erase) return; const fill = st.kind === 'fill', tol = fill ? r * .85 : Math.max(st.tol, r * .7), k = Math.ceil(tol / CELL), cx = Math.floor(x / CELL), cy = Math.floor(y / CELL); let best = 1e9;
    S.track.forEach((t, pi) => {
      if (fill && st.parts.length > 1 && pi !== S.part) return;
      for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) { const c = t.grid.get((cx + i) + ',' + (cy + j)); if (!c) continue; for (const q of c) { const d = Math.hypot(q.x - x, q.y - y); if (d < best) best = d; if (d < tol && !q.h) { q.h = true; t.n++; gDirty = true; } } }
    });
    if (!fill) { S.acc[0] += best < tol ? 1 - best / tol * .45 : 0; S.acc[1]++; }
  }
  const pct = t => t && t.pts.length ? t.n / t.pts.length : 0, full = (t, st) => pct(t) >= (st.kind === 'fill' ? .86 : .9);
  function syncParts() {
    const st = cur(); if (!st) return; const bs = $('parts').children; S.track.forEach((t, i) => { if (bs[i]) { bs[i].style.setProperty('--p', Math.round(pct(t) * 100) + '%'); bs[i].setAttribute('aria-pressed', i === S.part); } });
    if (full(S.track[S.part], st)) { const n = S.track.findIndex(t => !full(t, st)); if (n >= 0) { if (n !== S.part) { toast(`${st.parts[S.part].name} tamam, sırada: ${st.parts[n].name}`); pickPart(n); } } else if (!S.done[S.step]) { S.done[S.step] = true; const a = S.acc[1] && st.kind === 'line' ? Math.round(S.acc[0] / S.acc[1] * 100) : 0; if (a) (S.score ||= []).push(a); toast(a ? `${st.t}: tamam, isabet %${a}` : `${st.t}: tamam`); dots(); $('bNext').classList.remove('go'); void $('bNext').offsetWidth; $('bNext').classList.add('go'); later(); } }
  }
  function pickPart(i) { S.part = i; const p = cur().parts[i]; if (p.col) setColor(p.col); mask(); gDirty = true; E.kick(); syncParts0(); }
  const syncParts0 = () => [...$('parts').children].forEach((b, i) => b.setAttribute('aria-pressed', i === S.part));
  function dots() { $('dots').innerHTML = S.P.steps.map((s, i) => `<button class="${S.done[i] ? 'ok' : ''} ${i === S.step ? 'at' : ''}" data-i="${i}" aria-label="${i + 1}. adım: ${s.t}"></button>`).join(''); }
  $('dots').onclick = e => { if (e.target.dataset.i) goStep(+e.target.dataset.i); };

  let finalView = false, pvWall = null;
  function preview() { const c = $('pv'), x = c.getContext('2d'), k = c.width / Piece.W; if (!pvWall || pvWall.kind !== S.wallK) pvWall = Walls.make(S.wallK, .2); x.setTransform(1, 0, 0, 1, 0, 0); Walls.compose(x, pvWall, c.width, c.height, q => { q.save(); q.scale(k, k); Piece.render(q, S.P, { upto: finalView ? undefined : S.step }); q.restore(); }); $('pvT').setAttribute('aria-pressed', finalView); }
  $('pvT').onclick = () => { finalView = !finalView; preview(); };

  function goStep(i) {
    stopDemo(); S.step = i; S.part = 0; const st = cur(); E.layer = st.layer; S.maskOn = true; S.maskForce = false; S.maskOut = false; finalView = false;
    setMode('paint'); setCap(st.cap, st.size); setFlow(st.op || 1); E.tool.fin = 'normal'; setColor(st.parts[0].col || st.col); buildTrack(); mask();
    $('sSub').textContent = `${i + 1} / ${S.P.steps.length} · ${st.t}`; $('lT').textContent = st.t; $('lX').textContent = st.txt;
    $('parts').innerHTML = ''; st.parts.forEach((p, k) => { const b = document.createElement('button'); if (p.col) { const m = document.createElement('em'); m.style.setProperty('--c', p.col); b.append(m); } b.append(p.name); b.onclick = () => pickPart(k); $('parts').append(b); });
    $('tips').innerHTML = ''; for (const t of st.tips || []) { const l = document.createElement('li'); l.textContent = t; $('tips').append(l); }
    $('err').textContent = 'Sık yapılan hata: ' + st.err; $('bPrev').disabled = !i; $('bNext').textContent = i === S.P.steps.length - 1 ? 'Duvarı bitir' : 'Sonraki adım';
    $('lesson').querySelector('.scroll').scrollTop = 0; dots(); syncParts(); preview(); gDirty = true; E.kick(); later();
  }
  $('bPrev').onclick = () => S.step && goStep(S.step - 1);
  $('bNext').onclick = () => S.step < S.P.steps.length - 1 ? goStep(S.step + 1) : finish();
  $('bAuto').onclick = () => { stopDemo(); const st = cur(); E.apply(st.layer, c => st.draw(c)); S.done[S.step] = true; buildTrack(); dots(); syncParts(); gDirty = true; E.kick(); toast('Adım boyandı, geri alınabilir'); };
  const partBox = p => { const b = G.bounds(p.region || p.lines.map(l => l.pts)), m = 130; return { x: b.x - m, y: b.y - m, w: b.w + m * 2, h: b.h + m * 2 }; };
  $('bZoom').onclick = () => E.fit(partBox(cur().parts[S.part]), ins(), true);

  // ---------- gösteri: kutu duvarda adımı çizer
  let demo = null, dRaf = 0;
  function stopDemo() { if (demo) { demo = null; cancelAnimationFrame(dRaf); $('bDemo').lastChild.textContent = 'Göster'; gDirty = true; E.kick(); } }
  $('bDemo').onclick = () => {
    if (demo) return stopDemo(); const st = cur(), p = st.parts[S.part], fill = st.kind === 'fill', w = st.cap === 'kesik' ? st.size * 1.6 : st.size * 2;
    let lines = fill ? G.hatch(p.region, st.size * 1.15, st.id === 'fon' ? 0 : -.5).map(q => ({ pts: G.subdivide(q, 20), closed: false })) : p.lines.map(l => ({ pts: l.closed ? [...l.pts, l.pts[0]] : l.pts }));
    lines = lines.map(l => ({ pts: l.pts, len: G.length(l.pts) })); const tot = lines.reduce((s, l) => s + l.len, 0), gap = 90; const dur = G.clamp((tot + gap * lines.length) / 1500, 1.4, 9);
    demo = { lines, w, col: p.col || st.col, sp: (tot + gap * lines.length) / dur, t0: performance.now(), dur, gap, reg: fill ? G.path(p.region) : null, a: st.op ? .5 : 1 }; $('bDemo').lastChild.textContent = 'Durdur';
    const go = () => { if (!demo) return; drawGuide(); if (performance.now() - demo.t0 > demo.dur * 1000 + 1100) return stopDemo(); dRaf = requestAnimationFrame(go); }; go();
  };
  function drawDemo(c) {
    const t = (performance.now() - demo.t0) / 1000; let left = t * demo.sp, tip = null; c.save(); c.globalAlpha = demo.a * G.clamp((demo.dur + 1.1 - t) / .6, 0, 1); if (demo.reg) { c.save(); c.clip(demo.reg); } c.strokeStyle = demo.col; c.lineWidth = demo.w; c.lineCap = c.lineJoin = 'round'; c.beginPath();
    for (const l of demo.lines) { if (left <= 0) break; const p = l.pts; c.moveTo(p[0][0], p[0][1]); tip = p[0]; let m = left; for (let i = 1; i < p.length && m > 0; i++) { const d = G.dist(p[i - 1], p[i]), k = Math.min(1, m / (d || 1)); tip = G.mixP(p[i - 1], p[i], k); c.lineTo(tip[0], tip[1]); m -= d; } left -= l.len + demo.gap; }
    c.stroke(); if (demo.reg) c.restore();
    if (tip && t < demo.dur) { // sprey kutusu imleci
      const s = 1 / E.view.s; c.translate(tip[0], tip[1]); c.rotate(-E.view.a); c.scale(s, s); c.globalAlpha = 1; c.lineWidth = 2.5; c.strokeStyle = '#121212'; const box = (x, y, w, h, f) => { c.fillStyle = f; c.beginPath(); c.rect(x, y, w, h); c.fill(); c.stroke(); };
      c.rotate(.42); box(4, 8, 13, 10, demo.col); box(-1, 18, 23, 8, '#c9d0d8'); box(-5, 26, 31, 62, demo.col); box(-5, 44, 31, 16, '#fff');
    }
    c.restore();
  }

  // ---------- kılavuz katmanı
  let ghost = null;
  function drawGuide() {
    gDirty = false; const c = E.ox, P = S.P, v = 1 / E.view.s; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); E.setV(c); c.lineJoin = c.lineCap = 'round';
    if (P && S.ghost > 0) { if (!ghost) { ghost = document.createElement('canvas'); ghost.width = 1600; ghost.height = 1000; const g = ghost.getContext('2d'); g.scale(.5, .5); Piece.render(g, P); } c.globalAlpha = S.ghost * .7; c.drawImage(ghost, 0, 0, E.W, E.H); c.globalAlpha = 1; }
    const two = (p, w, a, col = '#fff') => { c.globalAlpha = a; c.strokeStyle = '#111'; c.lineWidth = (w + 2.4) * v; c.stroke(p); c.strokeStyle = col; c.lineWidth = w * v; c.stroke(p); c.globalAlpha = 1; };
    const many = ls => { const p = new Path2D(); for (const l of ls) p.addPath(G.path([l.pts], l.closed)); return p; };
    if (E.opt.sym) { c.setLineDash([14 * v, 10 * v]); two(G.path([[[E.W / 2, 0], [E.W / 2, E.H]]], false), 1.5, .8, '#ffd21f'); c.setLineDash([]); }
    if (P && S.guide && !demo) {
      if (S.free) { const k = P.steps.find(s => s.id === 'kontur'); for (const p of k.parts) if (p.lines) two(many(p.lines), 1.6, .75); }
      else {
        const st = cur(); if (st.aux) two(many(st.aux), 1.2, .55);
        st.parts.forEach((p, i) => {
          const t = S.track[i], on = i === S.part; if (!t) return;
          if (p.region) { if (!on && st.parts.length > 1 && st.id === 'krenk') return; two(G.path(p.region), on ? 2 : 1, on ? .95 : .35, on ? '#ffd21f' : '#fff'); if (on) { const a = new Path2D(), r = 2.6 * v; for (const q of t.pts) if (!q.h) { a.moveTo(q.x + r, q.y); a.arc(q.x, q.y, r, 0, 7); } c.globalAlpha = .9; c.lineWidth = 1.6 * v; c.strokeStyle = '#111'; c.stroke(a); c.fillStyle = '#fff'; c.fill(a); c.globalAlpha = 1; } return; }
          const a = new Path2D(), b = new Path2D(), n = t.pts.length; for (let k = 0; k < n - 1; k++) { const q = t.pts[k], z = t.pts[k + 1]; if (q.l !== z.l) continue; const d = q.h && z.h ? b : a; d.moveTo(q.x, q.y); d.lineTo(z.x, z.y); }
          p.lines.forEach((l, li) => { if (l.closed) { const w = t.pts.filter(q => q.l === li), x = w[0], y = w[w.length - 1]; if (x) { const d = x.h && y.h ? b : a; d.moveTo(y.x, y.y); d.lineTo(x.x, x.y); } } if (l.pts.length < 3 && t.pts.some(q => q.l === li && !q.h)) { const [x, y] = l.pts[0]; a.moveTo(x + 26, y); a.arc(x, y, 26, 0, 7); } });
          two(a, on ? 2.6 : 1.3, on ? 1 : .45, on ? '#ffd21f' : '#fff'); if (!full(t, st)) { c.globalAlpha = on ? .7 : .3; c.strokeStyle = '#17c36f'; c.lineWidth = 2 * v; c.stroke(b); c.globalAlpha = 1; } else return;
          if (on && st.num) p.lines.forEach((l, li) => { const q = l.pts[0], z = l.pts[Math.min(l.pts.length - 1, Math.ceil(l.pts.length * .3))], an = Math.atan2(z[1] - q[1], z[0] - q[0]), r = 12 * v; if (!t.pts.some(w => w.l === li && !w.h)) return;
            c.save(); c.translate(z[0], z[1]); const e = l.pts[Math.max(0, l.pts.indexOf(z) - 2)]; c.rotate(Math.atan2(z[1] - e[1], z[0] - e[0])); c.beginPath(); c.moveTo(11 * v, 0); c.lineTo(-7 * v, 8 * v); c.lineTo(-7 * v, -8 * v); c.closePath(); c.fillStyle = '#ffd21f'; c.strokeStyle = '#111'; c.lineWidth = 1.6 * v; c.fill(); c.stroke(); c.restore();
            c.beginPath(); c.arc(q[0] - Math.cos(an) * r * .4, q[1] - Math.sin(an) * r * .4, r, 0, 7); c.fillStyle = '#111'; c.fill(); c.fillStyle = '#ffd21f'; c.save(); c.translate(q[0] - Math.cos(an) * r * .4, q[1] - Math.sin(an) * r * .4); c.rotate(-E.view.a); c.font = `700 ${14 * v}px Figtree,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(li + 1, 0, v); c.restore(); });
        });
      }
    }
    if (demo) drawDemo(c);
    if (E.sten) { const p = G.path(shapeAt(E.sten)); c.globalAlpha = .5; c.fillStyle = E.color(); c.fill(p); two(p, 2, 1); }
    const lg = E.lineGhost(); if (lg) { two(G.path([lg], false), 2, 1, '#ffd21f'); gDirty = true; }
  }

  // ---------- yerleşim
  const ins = () => { const g = (id, k) => { const n = $(id); return n.offsetParent === null ? 0 : n[k]; }, lo = $('lesson'), side = getComputedStyle(lo).display !== 'none' && lo.offsetWidth < el.offsetWidth * .6, low = getComputedStyle(lo).display !== 'none' && !side, r = g('rail', 'offsetWidth'), w = side ? lo.offsetWidth : 0, L = el.classList.contains('left'); return { l: (L ? w : r) + 8, r: (L ? r : w) + 8, t: g('bar', 'offsetHeight') + 8, b: $('dock').offsetHeight + (low ? lo.offsetHeight : 0) + 8 }; };
  const fit = s => E.fit(null, ins(), s);
  $('bFit').onclick = () => fit(true);
  $('bGuide').onclick = () => { S.guide = !S.guide; $('bGuide').setAttribute('aria-pressed', S.guide); gDirty = true; E.kick(); };
  $('bUndo').onclick = E.undo; $('bRedo').onclick = E.redo;
  $('bPanel').onclick = () => { const n = el.classList.toggle('nop'); $('bPanel').setAttribute('aria-pressed', !n); fit(true); };
  new ResizeObserver(() => { if (S.open) { E.resize(); fit(); } }).observe($('stage'));
  document.addEventListener('pointerdown', e => { if (!$('pop').hidden && !e.target.closest('#pop,#bar,#dock,#rail')) closePop(); }, true);
  addEventListener('keydown', e => {
    if (!S.open || /INPUT/.test(e.target.tagName) && e.target.type !== 'range') return; const k = e.key.toLowerCase();
    if ((e.metaKey || e.ctrlKey) && k === 'z') { e.preventDefault(); e.shiftKey ? E.redo() : E.undo(); } else if (k === ' ' && !e.target.closest('button')) { e.preventDefault(); E.space(true); } else if (k === 'escape') $('pop').hidden ? 0 : closePop(); else if (k === '[' || k === ']') { $('rSize').value = +$('rSize').value + (k === ']' ? 5 : -5); $('rSize').oninput({ target: $('rSize') }); }
  });
  addEventListener('keyup', e => { if (e.key === ' ') E.space(false); });

  function setWall(k) { S.wallK = k; E.wall = Walls.make(k); if (S.P && !S.free) preview(); E.redraw(); }

  // ---------- kayıt
  let sT = 0, saving = false, again = false;
  function later() { if (!S.open || !S.id) return; clearTimeout(sT); sT = setTimeout(save, 3200); }
  const blob = (c, t = 'image/png', q) => new Promise(r => c.toBlob(r, t, q));
  async function save() {
    clearTimeout(sT); if (!S.id || !S.painted && !E.layers.some(l => l.dirty)) return; if (saving) { again = true; return; } if (E.busy()) return later(); saving = true; S.painted = true;
    const id = S.id, meta = { id, t: Date.now(), spec: S.spec, free: S.free, wall: S.wallK, step: S.step, done: S.done.slice(), title: $('sTitle').textContent, sub: S.free ? 'Serbest' : S.P.sub, steps: S.P && !S.free ? S.P.steps.length : 0 };
    try {
      const cache = S.blobs; for (let i = 0; i < 5; i++) { const l = E.layers[i]; if (l.dirty) { l.dirty = false; cache[i] = await blob(l.cv); if (S.id !== id) break; } }
      if (S.id === id) { meta.thumb = await blob(E.flat(.18), 'image/jpeg', .85); meta.layers = cache.slice(); await Store.put(meta); }
    } catch { if (!S.warned) { S.warned = true; toast('Bu tarayıcı çizimi saklayamadı; resmi kaydetmeyi unutma'); } }
    saving = false; if (again) { again = false; later(); }
  }
  addEventListener('visibilitychange', () => { if (document.hidden && S.open) save(); });

  let dl = null; try { window.claude?.use?.('downloads').then(d => { dl = d; }); } catch { /* sayfa claude dışında */ }
  async function exportPng() {
    toast('Resim hazırlanıyor…'); const b = await blob(E.flat(1)), name = `sprey-okulu-${($('sTitle').textContent || 'duvar').toLocaleLowerCase('tr').replace(/\s+/g, '-')}.png`, f = new File([b], name, { type: 'image/png' });
    try {
      if (dl) { await dl.save({ filename: name, data: b }); return toast('Resim kaydedildi'); }
      if (navigator.maxTouchPoints > 1 && navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] });
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); toast('Resim indirildi');
    } catch (e) { if (e.name !== 'AbortError') toast('Kaydedilemedi, bir kez daha dene'); }
  }
  $('bSave').onclick = $('dSave').onclick = exportPng;

  function finish() {
    const c = $('dC'), f = E.flat(c.width / E.W); c.getContext('2d').drawImage(f, 0, 0); const a = S.score && S.score.length ? Math.round(S.score.reduce((x, y) => x + y) / S.score.length) : 0, n = S.done.filter(Boolean).length;
    $('dT').textContent = `${$('sTitle').textContent} bitti`; $('dX').textContent = `${S.P.steps.length} adımdan ${n} tanesi tamamlandı.` + (a ? ` Çizgilerde ortalama isabet %${a}.` : ''); $('done').hidden = false; $('dSave').focus();
    const k = S.P.spec.kind === 'word' ? S.P.style : S.P.spec.kind, z = Store.pref('biten') || {}; if (!S.counted) { S.counted = true; z[k] = (z[k] || 0) + 1; Store.pref('biten', z); } save();
  }
  $('dFree').onclick = () => { $('done').hidden = true; S.free = true; S.guide = false; $('bGuide').setAttribute('aria-pressed', false); el.classList.add('free'); $('sSub').textContent = 'Serbest'; mask(); cans(); fit(true); gDirty = true; };
  $('dHome').onclick = () => { $('done').hidden = true; close(); };

  // ---------- aç / kapat
  async function open(o) {
    S.free = !!o.free; S.spec = o.spec || null; S.id = o.id || 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); S.done = o.done || []; S.score = []; S.counted = false; S.painted = !!o.id; S.blobs = o.layers ? o.layers.slice() : []; S.guide = true; S.maskOut = false; S.maskOn = true; S.maskForce = false; ghost = null; S.track = [];
    S.recent = Store.pref('renk') || []; Object.assign(E.opt, { smooth: pref.smooth, drip: pref.drip, tilt: pref.tilt, sound: pref.sound, pen: pref.pen, line: 0, sym: 0 }); S.ghost = pref.ghost; el.classList.toggle('left', !!pref.left); el.classList.toggle('free', S.free); el.classList.remove('nop'); $('bPanel').setAttribute('aria-pressed', true); $('bGuide').setAttribute('aria-pressed', true); closePop(); $('done').hidden = true;
    $('home').hidden = true; el.hidden = false; S.open = true; document.body.style.overflow = 'hidden'; if (location.hash !== '#cizim') { S.y = scrollY; location.hash = 'cizim'; }
    S.P = S.spec ? Piece.build(S.spec) : null; E.resize(); E.reset(); S.wallK = o.wall || (S.P ? S.P.wall : 'beton'); E.wall = Walls.make(S.wallK);
    $('sTitle').textContent = o.title || (S.free ? 'Serbest duvar' : S.P.title);
    if (S.free) { E.layer = 4; setMode('paint'); setCap('standart'); setFlow(1); setColor('#e5202b'); $('sSub').textContent = 'Bütün uçlar, bütün renkler'; mask(); cans(); } else goStep(Math.min(o.step || 0, S.P.steps.length - 1));
    fit(); requestAnimationFrame(() => fit());
    if (o.layers) for (let i = 0; i < 5; i++) if (o.layers[i]) { try { const im = await createImageBitmap(o.layers[i]); if (S.id !== o.id) return; E.ctxLayer(i).ctx.drawImage(im, 0, 0); im.close && im.close(); E.redraw(); } catch { toast(`${NAMES[i]} katmanı açılamadı`); } }
  }
  async function close(fromHash) {
    if (!S.open) return; stopDemo(); await save(); S.open = false; S.id = null; clearTimeout(sT); E.free(); el.hidden = true; $('home').hidden = false; document.body.style.overflow = ''; if (!fromHash && location.hash === '#cizim') history.back(); Home.back(); scrollTo(0, S.y || 0);
  }
  $('bBack').onclick = () => close();
  addEventListener('hashchange', () => { if (S.open && location.hash !== '#cizim') close(true); });
  setFlow(1);
  return { open, close, E, S, toast, fromSaved: async id => { const w = await Store.get(id); if (w) open(w); }, state: () => S.open ? { id: S.id, spec: S.spec, free: S.free } : null };
})();
