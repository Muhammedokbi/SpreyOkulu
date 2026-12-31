// Karakterler: 0..1000 kutuda, arkadan öne sıralı parçalar.
// parça: {n:ad, g:çokgen kümesi, c:renk anahtarı, line:yalnız çizgi, thin:ince kontur}; cons: kurulum şekilleri
const Chars = (() => {
  const E = (x, y, rx, ry, a) => [G.ellipse(x, y, rx, ry, a)];
  const B = (...p) => [G.orient(G.catmull(p, true, 9))];
  const P = (...p) => [G.orient(p)];
  const RR = (x, y, w, h, r) => [G.rrect(x, y, w, h, r)];
  const L = (pts, w0, w1 = w0) => G.noodle(G.even(G.catmull(pts, false, 8), 14), [w0, w1]);
  const mir = (ps, x = 500) => ps.map(p => p.map(q => [2 * x - q[0], q[1]]).reverse());
  const mv = (ps, dx, dy, s = 1, a = 0) => { const c = Math.cos(a) * s, d = Math.sin(a) * s; return G.map(ps, (x, y) => [x * c - y * d + dx, x * d + y * c + dy]); };

  // Eldiven: parmaklar bir yumruk/işaret/avuç olarak
  function hand(x, y, s, a, kind) {
    const palm = B([-46, -10], [-40, -52], [0, -64], [42, -50], [48, 0], [34, 44], [-30, 46]);
    let f = [];
    if (kind === 'fist') f = [B([-50, -58], [-24, -80], [4, -58], [0, -20], [-46, -20]), B([-8, -62], [18, -82], [46, -58], [44, -18], [-6, -18]), B([-60, -10], [-84, -26], [-86, 8], [-56, 26], [-14, 14], [-20, -14])];
    if (kind === 'point') f = [L([[-20, -40], [-30, -100], [-34, -150]], 44, 34), B([-4, -62], [22, -80], [50, -56], [46, -14], [0, -14]), B([-58, 0], [-86, -14], [-84, 20], [-50, 34], [-10, 20], [-20, -8])];
    if (kind === 'open') f = [L([[-34, -36], [-62, -84], [-76, -118]], 40, 34), L([[0, -48], [0, -104], [2, -136]], 42, 36), L([[32, -38], [58, -82], [74, -112]], 40, 34), L([[-40, 10], [-82, -4], [-112, -22]], 40, 34)];
    return { all: G.union(mv(palm, x, y, s, a), ...f.map(g => mv(g, x, y, s, a))), parts: [palm, ...f].map(g => mv(g, x, y, s, a)), cuff: mv(RR(-44, 34, 88, 34, 14), x, y, s, a) };
  }
  const handShapes = (n, h) => [{ n: n + ' bileği', g: h.cuff, c: 'acc' }, ...h.parts.map((g, i) => ({ n, g, c: 'white' }))];

  function eyes(R, cx, cy, s, o = {}) {
    const mood = o.mood || R.pick(['sleepy', 'angry', 'wide']), out = [], gap = 86 * s, look = R.r(-1, 1), one = o.one;
    const list = one ? [0] : [-1, 1];
    for (const k of list) {
      const x = cx + k * gap, rx = (one ? 130 : 92) * s, ry = (one ? 140 : 116) * s, eye = E(x, cy, rx, ry, k * .08);
      out.push({ n: 'Göz', g: eye, c: 'white' });
      out.push({ n: 'Göz bebeği', g: G.inter(E(x + look * 22 * s - k * 12 * s, cy + 18 * s, 40 * s * (one ? 1.4 : 1), 50 * s * (one ? 1.4 : 1)), eye), c: 'dark', thin: 1 });
      out.push({ n: 'Göz ışığı', g: E(x + look * 22 * s - k * 12 * s - 13 * s, cy - 2 * s, 12 * s, 15 * s), c: 'white', thin: 1, no: 1 });
      if (mood !== 'wide') {
        const t = mood === 'angry' ? k * -.34 : k * .06, y = cy - ry * (mood === 'angry' ? .42 : .22);
        const lid = mv(P([-200 * s, -260 * s], [200 * s, -260 * s], [200 * s, 0], [-200 * s, 0]), x, y, 1, one ? .08 : -t);
        out.push({ n: 'Göz kapağı', g: G.inter(lid, G.offset(eye, 4)), c: 'lid' });
      } else out.push({ n: 'Kaş', g: L([[x - 60 * s, cy - 150 * s], [x, cy - 178 * s], [x + 60 * s, cy - 156 * s]], 26 * s), c: 'dark', thin: 1 });
    }
    return out;
  }

  function mouth(R, cx, cy, s, kind = R.pick(['grin', 'open', 'fang'])) {
    const out = [];
    if (kind === 'grin') {
      const m = B([cx - 130 * s, cy - 20 * s], [cx - 60 * s, cy + 6 * s], [cx + 40 * s, cy], [cx + 140 * s, cy - 46 * s], [cx + 120 * s, cy + 40 * s], [cx + 10 * s, cy + 82 * s], [cx - 100 * s, cy + 52 * s]);
      out.push({ n: 'Ağız', g: m, c: 'white' });
      for (const k of [-70, -15, 45, 98]) out.push({ n: 'Diş çizgisi', line: 1, l: [[cx + k * s, cy - 6 * s - Math.max(0, k) * .22 * s], [cx + (k * .9) * s, cy + (74 - Math.abs(k - 10) * .32) * s]] });
      out.push({ n: 'Diş çizgisi', line: 1, l: [[cx - 118 * s, cy + 18 * s], [cx, cy + 40 * s], [cx + 128 * s, cy + 2 * s]] });
    } else {
      const m = B([cx - 125 * s, cy - 20 * s], [cx, cy], [cx + 125 * s, cy - 30 * s], [cx + 105 * s, cy + 70 * s], [cx, cy + 122 * s], [cx - 105 * s, cy + 74 * s]);
      out.push({ n: 'Ağız', g: m, c: 'dark' });
      out.push({ n: 'Dil', g: G.inter(E(cx + 14 * s, cy + 104 * s, 74 * s, 50 * s, -.1), G.offset(m, -8)), c: 'tongue', thin: 1 });
      if (kind === 'open') out.push({ n: 'Dişler', g: G.inter(P([cx - 95 * s, cy - 40 * s], [cx + 95 * s, cy - 40 * s], [cx + 86 * s, cy + 30 * s], [cx - 84 * s, cy + 32 * s]), G.offset(m, -8)), c: 'white', thin: 1 });
      else for (const [x, w, h] of [[-78, 26, 56], [-22, 20, 34], [26, 20, 34], [80, 26, 58]]) out.push({ n: 'Diş', g: G.inter(P([cx + (x - w) * s, cy - 40 * s], [cx + (x + w) * s, cy - 40 * s], [cx + x * s, cy + h * s]), G.offset(m, -6)), c: 'white', thin: 1 });
    }
    return out;
  }

  const shoe = (x, y, d) => {
    const f = q => [x + d * q[0], y + q[1]];
    return [{ n: 'Ayakkabı', g: B(...[[-50, -56], [10, -62], [44, -30], [110, -18], [138, 22], [120, 46], [-46, 46], [-62, 6]].map(f)), c: 'acc' },
      { n: 'Taban', g: [G.orient([[-64, 28], [140, 28], [140, 58], [-64, 58]].map(f))], c: 'white' },
      { n: 'Bağcık', line: 1, l: [[14, -40], [36, -14]].map(f) }, { n: 'Bağcık', line: 1, l: [[36, -34], [58, -12]].map(f) }];
  };

  const list = {
    kutu: {
      ad: 'Sprey Kutusu Usta', info: 'Kollu bacaklı bir sprey kutusu',
      make(R) {
        const s = [], h1 = hand(150, 330, 1.05, -.35, R.pick(['point', 'open'])), h2 = hand(858, 590, 1, 2.5, 'fist');
        s.push({ n: 'Sol kol', g: L([[320, 560], [215, 590], [150, 510], [152, 400]], 50, 44), c: 'dark' }, ...handShapes('Sol el', h1));
        s.push({ n: 'Sağ kol', g: L([[680, 500], [800, 440], [880, 480], [868, 545]], 50, 44), c: 'dark' }, ...handShapes('Sağ el', h2));
        s.push({ n: 'Sol bacak', g: L([[430, 830], [415, 890], [400, 930]], 56), c: 'dark' }, { n: 'Sağ bacak', g: L([[575, 830], [600, 890], [610, 930]], 56), c: 'dark' }, ...shoe(395, 940, -1), ...shoe(615, 940, 1));
        const body = [G.orient([[300, 300], [700, 300], [700, 810], ...G.ellipse(500, 810, 200, 52).slice(0, 25), [300, 810]])];
        const b2 = G.union(body);
        s.push({ n: 'Gövde', g: b2, c: 'main' });
        s.push({ n: 'Etiket', g: G.inter([G.orient([[280, 690], [380, 660], [500, 690], [620, 716], [720, 680], [720, 800], [620, 830], [500, 806], [380, 780], [280, 806]])], b2), c: 'acc' });
        s.push({ n: 'Alt bilezik', g: G.diff(b2, G.map(b2, (x, y) => [x, y - 30])).filter(p => G.area(p) > 1500), c: 'metal' });
        s.push({ n: 'Omuz', g: B([292, 312], [330, 236], [420, 196], [580, 196], [670, 236], [708, 312], [600, 336], [400, 336]), c: 'metal' });
        s.push({ n: 'Halka', g: RR(400, 176, 200, 36, 12), c: 'metal' });
        s.push({ n: 'Başlık', g: G.orient ? [G.orient([[432, 180], [440, 92], [560, 92], [568, 180]])] : [], c: 'acc' });
        s.push({ n: 'Püskürtme deliği', g: E(466, 128, 15, 12), c: 'dark', thin: 1 });
        s.push(...eyes(R, 500, 440, .95), ...mouth(R, 500, 598, .82));
        return { s, cons: [[G.rrect(300, 300, 400, 560, 20), 'Kutu'], [G.ellipse(500, 440, 180, 118), 'Göz çizgisi'], [G.ellipse(150, 330, 66, 66), 'El'], [G.ellipse(858, 590, 62, 62), 'El'], [G.ellipse(350, 930, 80, 45), 'Ayak'], [G.ellipse(665, 930, 80, 45), 'Ayak']], puff: [330, 120] };
      },
    },
    canavar: {
      ad: 'Sokak Canavarı', info: 'Boynuzlu, dişli bir yaratık',
      make(R) {
        const s = [], one = R.chance(.45), w = R.r(-20, 30);
        const h1 = hand(120, 500, 1.05, -.5, R.pick(['open', 'fist'])), h2 = hand(884, 430, 1.05, .45, R.pick(['open', 'point']));
        s.push({ n: 'Sol boynuz', g: B([330, 250], [262, 190], [232, 90], [262, 40], [318, 130], [420, 200]), c: 'metal' }, { n: 'Sağ boynuz', g: mir(B([330, 250], [262, 190], [232, 90], [262, 40], [318, 130], [420, 200])), c: 'metal' });
        s.push({ n: 'Sol kol', g: L([[270, 640], [150, 680], [100, 600], [116, 560]], 74, 56), c: 'main' }, { n: 'Sağ kol', g: L([[730, 640], [860, 640], [900, 550], [888, 500]], 74, 56), c: 'main' });
        s.push(...h1.parts.map(g => ({ n: 'Sol pençe', g, c: 'main' })), ...h2.parts.map(g => ({ n: 'Sağ pençe', g, c: 'main' })));
        s.push(...shoe(380, 930, -1), ...shoe(625, 930, 1));
        const body = B([500, 150], [650, 180], [740, 300], [764 + w, 480], [800, 700], [740, 870], [620, 905], [500, 880], [380, 905], [260, 870], [200, 700], [236 - w, 480], [260, 300], [350, 180]);
        s.push({ n: 'Gövde', g: body, c: 'main' });
        s.push({ n: 'Karın', g: G.inter(E(500, 830, 190, 150), G.offset(body, -10)), c: 'acc' });
        for (const y of [760, 806, 850]) s.push({ n: 'Karın çizgisi', line: 1, l: G.catmull([[390, y], [500, y + 20], [610, y]], false, 6) });
        s.push(...eyes(R, 500, 380, one ? 1.05 : 1.08, { one }), ...mouth(R, 500, 580, 1.25, R.pick(['open', 'fang'])));
        for (const [x, y, r] of [[300, 640, 20], [276, 720, 13], [712, 700, 18], [688, 262, 15], [716, 770, 11], [330, 280, 13]]) s.push({ n: 'Benek', g: E(x, y, r, r * .85), c: 'lid', thin: 1 });
        return { s, cons: [[G.ellipse(500, 390, 240, 240), 'Kafa'], [G.ellipse(500, 700, 280, 200), 'Gövde'], [G.ellipse(120, 500, 66, 66), 'El'], [G.ellipse(884, 430, 66, 66), 'El'], [G.ellipse(330, 925, 85, 45), 'Ayak'], [G.ellipse(675, 925, 85, 45), 'Ayak']] };
      },
    },
    kafatasi: {
      ad: 'Kral Kafatası', info: 'Taçlı kafatası',
      make(R) {
        const s = [];
        const bone = (a) => { const g = G.union(L([[170, 700], [830, 960]], 64), E(150, 668, 48, 44), E(136, 740, 46, 44), E(850, 992 - 8, 48, 40), E(868, 916, 46, 44)); return a ? mir(g) : g; };
        s.push({ n: 'Arka kemik', g: bone(0), c: 'white' }, { n: 'Ön kemik', g: bone(1), c: 'white' });
        s.push({ n: 'Çene', g: B([330, 660], [670, 660], [662, 800], [610, 880], [500, 900], [390, 880], [338, 800]), c: 'white' });
        const top = B([500, 190], [680, 220], [800, 350], [806, 510], [742, 620], [690, 700], [600, 726], [400, 726], [310, 700], [258, 620], [194, 510], [200, 350], [320, 220]);
        s.push({ n: 'Kafatası', g: top, c: 'white' });
        const sock = R.chance(.5) ? B([250, 480], [330, 420], [440, 450], [466, 540], [410, 620], [300, 610]) : B([240, 440], [340, 450], [462, 520], [440, 616], [330, 636], [250, 570]);
        s.push({ n: 'Sol göz çukuru', g: sock, c: 'dark' }, { n: 'Sağ göz çukuru', g: mir(sock), c: 'dark' });
        const gl = R.r(20, 32);
        s.push({ n: 'Göz ateşi', g: E(360, 540, gl, gl), c: 'acc', thin: 1 }, { n: 'Göz ateşi', g: E(640, 540, gl, gl), c: 'acc', thin: 1 });
        s.push({ n: 'Burun', g: P([500, 588], [548, 672], [516, 664], [500, 650], [484, 664], [452, 672]), c: 'dark', thin: 1 });
        for (let i = 0; i < 6; i++) { const x = 346 + i * 52; s.push({ n: 'Üst diş', g: RR(x, 706, 48, 66, 12), c: 'white' }); }
        for (let i = 0; i < 5; i++) { const x = 372 + i * 52; s.push({ n: 'Alt diş', g: RR(x, 782, 48, 56, 12), c: 'white' }); }
        s.push({ n: 'Çatlak', line: 1, l: [[640, 300], [606, 344], [640, 372], [598, 420]] }, { n: 'Çatlak', line: 1, l: [[640, 372], [676, 392]] });
        s.push({ n: 'Taç', g: P([262, 290], [214, 60], [356, 170], [420, 20], [500, 150], [588, 14], [648, 168], [790, 66], [738, 290], [620, 262], [500, 254], [380, 262]), c: 'acc' });
        s.push({ n: 'Taç bandı', g: [G.orient([[262, 290], [380, 258], [500, 248], [620, 258], [738, 290], [732, 346], [620, 314], [500, 304], [380, 314], [268, 346]])], c: 'main' });
        for (const [x, y] of [[214, 56], [420, 18], [588, 12], [790, 62]]) s.push({ n: 'Taç topu', g: E(x, y, 24, 24), c: 'main' });
        return { s, cons: [[G.ellipse(500, 460, 306, 270), 'Kafa topu'], [G.rrect(335, 660, 330, 235, 60), 'Çene kutusu'], [[[262, 290], [214, 60], [790, 60], [738, 290]], 'Taç alanı']] };
      },
    },
    bomba: {
      ad: 'Fitili Yanan Bomba', info: 'Öfkeli, yuvarlak bir karakter',
      make(R) {
        const s = [], h1 = hand(110, 560, 1.05, -.6, 'fist'), h2 = hand(890, 420, 1.05, .4, R.pick(['point', 'fist']));
        s.push({ n: 'Fitil', g: L([[590, 210], [640, 110], [740, 90], [790, 150]], 30, 26), c: 'metal' });
        const star = []; for (let i = 0; i < 16; i++) { const a = i / 16 * G.TAU, r = i % 2 ? 44 : 100 + (i % 4) * 14; star.push([815 + Math.cos(a) * r, 175 + Math.sin(a) * r]); }
        s.push({ n: 'Kıvılcım', g: [star], c: 'acc' }, { n: 'Kıvılcım çekirdeği', g: E(815, 175, 34, 34), c: 'white', thin: 1 });
        s.push({ n: 'Sol kol', g: L([[230, 640], [130, 690], [96, 620]], 52, 46), c: 'dark' }, ...handShapes('Sol el', h1), { n: 'Sağ kol', g: L([[770, 600], [890, 580], [900, 490]], 52, 46), c: 'dark' }, ...handShapes('Sağ el', h2));
        s.push({ n: 'Sol bacak', g: L([[420, 830], [400, 920]], 56), c: 'dark' }, { n: 'Sağ bacak', g: L([[580, 830], [610, 920]], 56), c: 'dark' }, ...shoe(385, 940, -1), ...shoe(620, 940, 1));
        s.push({ n: 'Boyun', g: mv(RR(-86, -46, 172, 92, 14), 580, 240, 1, .22), c: 'metal' });
        s.push({ n: 'Gövde', g: E(500, 555, 306, 306), c: 'main' });
        s.push(...eyes(R, 500, 480, 1.15, { mood: R.pick(['angry', 'angry', 'sleepy']) }), ...mouth(R, 500, 680, 1.15, R.pick(['grin', 'fang'])));
        return { s, cons: [[G.ellipse(500, 555, 306, 306), 'Ana top'], [[[194, 555], [350, 590], [500, 600], [650, 590], [806, 555]], 'Eğri eksen', 1], [G.ellipse(110, 560, 62, 62), 'El'], [G.ellipse(890, 420, 62, 62), 'El'], [G.ellipse(815, 175, 100, 100), 'Kıvılcım']] };
      },
    },
    teyp: {
      ad: 'Mahalle Teybi', info: 'Hoparlörlü eski kasetçalar',
      make(R) {
        const s = [];
        s.push({ n: 'Kulp', g: G.diff(RR(210, 170, 580, 260, 60), RR(268, 226, 464, 260, 34)), c: 'metal' });
        s.push({ n: 'Anten', g: L([[780, 330], [900, 90]], 20, 14), c: 'metal' }, { n: 'Anten topu', g: E(902, 84, 20, 20), c: 'acc' });
        s.push({ n: 'Yan yüzey', g: P([940, 340], [990, 300], [990, 760], [940, 810]), c: 'lid' }, { n: 'Üst yüzey', g: P([60, 340], [110, 300], [990, 300], [940, 340]), c: 'metal' });
        s.push({ n: 'Kasa', g: RR(60, 340, 880, 480, 34), c: 'main' });
        s.push({ n: 'Üst panel', g: RR(100, 372, 800, 96, 18), c: 'dark' });
        s.push({ n: 'Frekans camı', g: RR(330, 392, 340, 54, 10), c: 'white' }, { n: 'İbre', line: 1, l: [[R.r(400, 600), 396], [R.r(400, 600), 442]] });
        for (const x of [160, 240]) s.push({ n: 'Düğme', g: E(x, 420, 28, 28), c: 'acc' });
        for (let i = 0; i < 3; i++) s.push({ n: 'Tuş', g: RR(706 + i * 58, 396, 44, 48, 8), c: 'white' });
        for (const x of [252, 748]) {
          s.push({ n: 'Hoparlör', g: E(x, 646, 152, 152), c: 'dark' }, { n: 'Hoparlör halkası', g: E(x, 646, 118, 118), c: 'acc' }, { n: 'Hoparlör konisi', g: E(x, 646, 84, 84), c: 'dark' }, { n: 'Hoparlör göbeği', g: E(x, 646, 36, 36), c: 'white' });
        }
        s.push({ n: 'Kaset kapağı', g: RR(420, 540, 160, 118, 12), c: 'white' }, { n: 'Makara', g: E(462, 600, 20, 20), c: 'dark', thin: 1 }, { n: 'Makara', g: E(538, 600, 20, 20), c: 'dark', thin: 1 });
        for (let i = 0; i < 4; i++) s.push({ n: 'Oynat tuşu', g: RR(414 + i * 44, 712, 38, 56, 6), c: i === 1 ? 'acc' : 'metal' });
        return { s, cons: [[G.rrect(60, 340, 880, 480, 10), 'Kasa'], [G.ellipse(252, 646, 152, 152), 'Hoparlör'], [G.ellipse(748, 646, 152, 152), 'Hoparlör'], [G.rrect(210, 170, 580, 180, 20), 'Kulp']] };
      },
    },
  };
  return { list, L };
})();
