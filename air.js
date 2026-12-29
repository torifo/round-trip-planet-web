// 旅の空気。花びら・落ち葉・雪・波・雲などを、星と同じ座標（角度 q と、星の半径を 100 とした高さ h）で動かす。
// 星と同じ座標なので、星が回っても、枝から散る所・地面に着く所・水の光が、景色とずれない。
const AIR = (() => {
  const PAPER = '#f4f4ee', PINK = '#f54a75', YELLOW = '#f5b428', TEAL = '#005a64', RED = '#f53a12', GREEN = '#004410', DARK = '#06343b', BLUE = '#5b7fbb'; // 赤は桃＋山吹、緑は青緑＋山吹の刷り重ね
  const rad = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), swell = (t) => Math.sin(clamp(t) * Math.PI);
  const rnd = ((a) => () => (a = (a * 16807) % 2147483647) / 2147483647)(46);
  const between = (a, b) => a + (b - a) * rnd(), pick = (list) => list[Math.floor(rnd() * list.length)], many = (n, make) => Array.from({ length: Math.round(n) }, (_, i) => make(i));
  const warm = 12;
  let unit = 0, W = 0, H = 0, g, V, tilt = 0, grow = 1, T = 100, rush = 0;

  // ---------- 刷る：形は先に小さな絵にしておき、毎コマは置くだけにする ----------
  const poly = (...p) => (g) => { p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  const disc = (x, y, r, ry = r) => (g) => { g.moveTo(x + r, y); g.ellipse(x, y, r, ry, 0, 0, 7); };
  const ink = (g, path, color, dx = 0, dy = dx) => { g.save(); g.translate(dx, dy); g.beginPath(); path(g); g.fillStyle = color; g.fill(); g.restore(); };
  const dots = (g, path, color, tone, turn = .4) => {
    if (g.pitch > .5) return;             // 小さい粒は、網点にすると形がつぶれる
    const n = Math.ceil(1.6 / g.pitch), c = Math.cos(turn) * g.pitch, s = Math.sin(turn) * g.pitch;
    g.save(); g.beginPath(); path(g); g.clip(); g.beginPath();
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const x = i * c - j * s, y = i * s + j * c, r = g.pitch * .72 * Math.sqrt(clamp(tone(x, y))); if (r > g.pitch * .12) disc(x, y, r)(g); }
    g.fillStyle = color; g.fill(); g.restore();
  };
  const petal = (g) => { g.moveTo(-1, 0); g.bezierCurveTo(-.5, -.72, .5, -.8, .95, -.26); g.lineTo(.7, 0); g.lineTo(.95, .26); g.bezierCurveTo(.5, .8, -.5, .72, -1, 0); };
  const blade = (g) => { g.moveTo(-1, 0); g.quadraticCurveTo(-.1, -.82, 1, 0); g.quadraticCurveTo(-.1, .82, -1, 0); };
  const maple = poly(...[[0, 1], [48, .95], [98, .74], [145, .42], [215, .42], [262, .74], [312, .95]].flatMap(([a, l], i, all) => {
    const at = (d, r) => [Math.sin(d * rad) * r, -Math.cos(d * rad) * r + .08], next = all[i + 1]?.[0] ?? 360;
    return [at(a - 15, l * .6), at(a, l), at(a + 15, l * .6), at((a + next) / 2, .33)];
  }));
  const stem = poly([-.035, .1], [.035, .1], [.1, .98], [.02, .98]);
  const clump = (g) => [[0, 0, .5], [-.5, -.2, .36], [.42, -.34, .4], [.5, .3, .34], [-.2, .48, .4], [-.12, -.58, .3], [-.62, .3, .24]].forEach((c) => disc(...c)(g));
  const crystal = (g) => { for (let i = 0; i < 6; i++) { const c = Math.cos(i * 60 * rad), s = Math.sin(i * 60 * rad), at = (x, y) => [x * c - y * s, x * s + y * c]; [[[0, -.07], [1, -.07], [1, .07], [0, .07]], [[.42, 0], [.72, -.36], [.82, -.28], [.56, 0], [.82, .28], [.72, .36]]].forEach((p) => poly(...p.map((q) => at(...q)))(g)); } };
  const drop = (g) => { g.moveTo(0, -1); g.bezierCurveTo(.2, -.4, .62, 0, .62, .38); g.arc(0, .38, .62, 0, Math.PI); g.bezierCurveTo(-.62, 0, -.2, -.4, 0, -1); };
  const wave = (g) => { g.moveTo(-1, .3); g.quadraticCurveTo(-.35, -.42, .2, -.34); g.quadraticCurveTo(.62, -.26, .5, .06); g.quadraticCurveTo(.34, -.14, .12, -.04); g.quadraticCurveTo(.2, .2, 1, .3); };
  const wing = (f, side) => (g) => { g.moveTo(0, -.1); g.quadraticCurveTo(side * .24, -.16 - f * .5, side * .46, -.1 - f * .44); g.quadraticCurveTo(side * .8, -.06 - f * .4, side, .16 - f * .6); g.quadraticCurveTo(side * .7, .16 - f * .22, side * .48, .16 - f * .24); g.quadraticCurveTo(side * .26, .2 - f * .1, 0, .16); };
  // 雲の輪かく（x・y・大きさ）。0 は入道雲、1 と 2 はたなびく雲
  const HEAP = [
    [[-.02, -.56, .22], [.17, -.46, .2], [-.2, -.42, .2], [.02, -.3, .3], [.36, -.26, .19], [-.4, -.22, .2], [.5, -.06, .2], [-.12, -.05, .34], [.26, -.02, .28], [-.6, .02, .17], [.68, .12, .14], [-.38, .14, .24], [-.76, .18, .13], [.5, .2, .2], [.08, .2, .28], [.8, .25, .09], [-.88, .26, .07], [-.62, .24, .12]],
    [[-.1, -.12, .18], [.12, -.08, .17], [-.3, -.04, .15], [.34, -.02, .15], [-.48, .04, .12], [.52, .04, .12], [-.63, .08, .09], [.66, .08, .08], [-.74, .11, .06], [.76, .11, .05], [0, .05, .15], [.22, .08, .11], [-.24, .08, .12]],
    [[.28, -.1, .16], [.08, -.05, .15], [.46, -.03, .14], [-.12, 0, .13], [-.3, .04, .11], [.62, .05, .1], [-.45, .07, .09], [.74, .09, .07], [-.58, .1, .07], [.83, .11, .05], [-.68, .12, .05], [.25, .07, .13], [.02, .08, .1]],
  ];
  const ART = {
    petal: (g, back) => { ink(g, petal, back ? PAPER : PINK, .1); ink(g, petal, back ? PINK : PAPER); dots(g, petal, back ? PAPER : PINK, (x) => (back ? .3 + x * .4 : .34 - x * .5)); },
    maple: (g, back) => { ink(g, maple, back ? RED : YELLOW, .09); ink(g, stem, DARK); ink(g, maple, back ? YELLOW : RED); dots(g, maple, back ? RED : YELLOW, (x, y) => (back ? .16 : .24) + (back ? y : -y) * .35); },
    leaf: (g, back) => { ink(g, blade, back ? GREEN : RED, .08); ink(g, blade, YELLOW); dots(g, blade, back ? PAPER : GREEN, (x, y) => (back ? .4 : .3 + y) - x * .25); ink(g, poly([-1.1, -.03], [.8, -.02], [.8, .02], [-1.1, .04]), DARK); },
    snow: (g, kind) => { const p = [disc(0, 0, .9), clump, crystal][kind]; ink(g, p, BLUE, .12); ink(g, p, PAPER); if (kind < 2) dots(g, p, TEAL, (x, y) => (x + y) * .45 - .22); },
    cloud: (g, kind) => {
      const p = (g) => HEAP[kind].forEach((c) => disc(...c)(g)), low = kind ? .1 : .3; // 下がわと、ふくらみの右下に影の点を置く
      const shade = (x, y) => (y + .1) * 1.1 + Math.max(...HEAP[kind].map(([a, b, r]) => { const d = Math.hypot(x - a, y - b) / r; return d < 1 ? d * ((x - a) * .5 + (y - b) * .8) / r : -1; })) * (kind ? .5 : .62) - (kind ? 0 : .06);
      ink(g, p, PINK, -g.pitch * .12, -g.pitch * .24); ink(g, p, PAPER); dots(g, p, PINK, (x, y) => shade(x, y) * .55 - low * .1, .1); dots(g, p, TEAL, (x, y) => shade(x, y) * .7 - low * .5, .7);
    },
    mist: (g, kind) => dots(g, disc(0, 0, 1.1, .5), PAPER, (x, y) => Math.max(...[[0, 0, 1, .15], [-.35, -.13, .55, .1], [.4 - kind * .7, .14, .6, .09], [.3, -.17 + kind * .05, .4, .07]].map(([a, b, w, t]) => 1.05 - ((x - a) / w) ** 2 - ((y - b) / t) ** 2 * .55)), .2),
    scale: (g) => { const p = (g) => { g.moveTo(-1, .2); g.quadraticCurveTo(-.7, -.32, 0, -.34); g.quadraticCurveTo(.7, -.32, 1, .2); g.quadraticCurveTo(0, .02, -1, .2); }; ink(g, p, PAPER); dots(g, p, YELLOW, (x, y) => y * 1.4 + .24); },
    glint: (g, color) => ink(g, (g) => { g.moveTo(-1, 0); g.quadraticCurveTo(0, -.17, 1, 0); g.quadraticCurveTo(0, .17, -1, 0); }, color),
    crest: (g) => { ink(g, wave, TEAL, .1); ink(g, wave, PAPER); dots(g, wave, TEAL, (x, y) => y * 1.6 - .1); },
    ring: (g) => { g.lineWidth = .16; g.strokeStyle = PAPER; g.beginPath(); g.ellipse(0, 0, .9, .26, 0, 0, 7); g.stroke(); },
    drop: (g) => { ink(g, drop, TEAL, .16); ink(g, drop, PAPER); dots(g, drop, TEAL, (x, y) => x * .6 + y * .4 - .1); },
    gull: (g, pose) => { const f = Math.sin(pose / 6 * Math.PI - Math.PI / 2) * .8; [-1, 1].forEach((s) => { const w = wing(f, s); ink(g, w, TEAL, .05); ink(g, w, PAPER); if (g.pitch < .2) dots(g, w, TEAL, (x, y) => .04 + (s < 0 ? .12 : 0) + y * .5); g.save(); g.beginPath(); w(g); g.clip(); ink(g, disc(s * 1.04, .1 - f * .6, .22), DARK); g.restore(); }); const body = (g) => { disc(-.02, .06, .24, .13)(g); disc(.2, -.02, .12)(g); }; ink(g, body, TEAL, .05); ink(g, poly([.28, -.08], [.46, .01], [.28, .06]), YELLOW); ink(g, body, PAPER); },
    tombo: (g, up) => { [[-.95, .5], [-.8, .12]].forEach(([y, x]) => [-1, 1].forEach((s) => { const w = (g) => { g.moveTo(x - .1, 0); g.quadraticCurveTo(x - .25, s * .7, x + (up ? .12 : -.12), s * -y); g.quadraticCurveTo(x + .2, s * .6, x + .08, 0); }; ink(g, w, TEAL, .05); ink(g, w, PAPER); dots(g, w, TEAL, () => .2); })); ink(g, disc(-.25, 0, .75, .07), DARK, .04); ink(g, disc(-.25, 0, .75, .07), RED); ink(g, disc(.4, 0, .24, .12), RED); ink(g, disc(.66, 0, .14), DARK); },
    flower: (g, [a, b]) => { const p = (g) => { for (let i = 0; i < 5; i++) disc(Math.cos(i * 72 * rad) * .55, Math.sin(i * 72 * rad) * .55, .4)(g); }; ink(g, p, DARK, .12); ink(g, p, a); ink(g, disc(0, 0, .3), b); },
    ear: (g) => { ink(g, blade, YELLOW, .1); ink(g, blade, PAPER); dots(g, blade, YELLOW, (x, y) => .2 + y); },
    lamp: (g) => { g.beginPath(); disc(0, 0, .62)(g); g.lineWidth = .26; g.strokeStyle = DARK; g.stroke(); ink(g, disc(0, 0, .62), YELLOW); ink(g, disc(0, 0, .4), PAPER); },
    steam: (g) => { g.lineWidth = .2; g.strokeStyle = PAPER; g.beginPath(); g.moveTo(0, 1); g.bezierCurveTo(-.7, .4, .6, -.2, 0, -1); g.stroke(); },
  };
  const drawer = new Map();
  // worn は 0〜3。消えるときは薄くせず、網点を抜いてまばらにする
  const pic = (name, size, face = 0, worn = 0) => {
    let sizes = drawer.get(name); if (!sizes) drawer.set(name, sizes = new Map());
    let faces = sizes.get(size); if (!faces) sizes.set(size, faces = new Map());
    let copies = faces.get(face); if (!copies) faces.set(face, copies = []);
    let c = copies[worn];
    if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = Math.ceil(size * unit * 2.4) + 2;
    const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.scale(size * unit, size * unit); g.pitch = .85 / size;
    ART[name](g, face);
    if (worn) { g.globalCompositeOperation = 'destination-out'; g.pitch = Math.min(.45, g.pitch * 1.3); dots(g, disc(0, 0, 1.6), DARK, () => worn * .27, .2); }
    copies[worn] = c; return c;
  };
  const put = (c, q, h, turn = 0, sx = 1, sy = 1) => {
    // となりの季節へはみ出さないよう、区画の端と空の上のほうでは小さくする
    const s = Math.min(1, (45 - Math.abs(q)) / 3, (V.top - h) / 9) * grow; if (s <= .03 || !sx || !sy) return;
    const t = (tilt + q) * rad, x = V.x + Math.sin(t) * h * V.k, y = V.y - Math.cos(t) * h * V.k, k = V.k / unit * s, pad = c.width / 2 * k * Math.max(1, Math.abs(sx), Math.abs(sy));
    if (x < -pad || x > W + pad || y < -pad || y > H + pad) return;
    const cos = Math.cos(t + turn) * k, sin = Math.sin(t + turn) * k;
    g.setTransform(cos * sx, sin * sx, -sin * sy, cos * sy, x, y); g.drawImage(c, -c.width / 2, -c.height / 2);
  };

  // ---------- 風：みんなで同じ風を受ける。突風は左から右へ、少しずつ遅れて届く。スクロールすると、回した向きの風が立つ ----------
  const phase = (q) => (T - q / 30) % 9;
  const gust = (q) => { const t = phase(q); return t < 2.6 ? swell(t / 2.6) ** 2 : 0; };
  const wind = (q) => 4 + 2 * Math.sin(T * .6 - q * .06) + 20 * gust(q) + rush;
  const slide = (p, dt, k) => { p.q += wind(p.q) * k / p.h / rad * dt; };

  // ---------- 動きの種類。step で進め、draw で置く（0：字のうしろ、1：景色のうしろ、2：景色の手前） ----------
  const ripples = () => {
    const all = [];
    return {
      add: (q, h, size) => all.push({ q, h, size, t: 0 }),
      step(dt) { all.forEach((p) => (p.t += dt * 1.1)); while (all[0]?.t >= 1) all.shift(); },
      draw() { for (let i = 0; i < all.length && (V.letter || i < 3); i++) { const p = all[i], s = (.3 + p.t) * p.size; put(pic('ring', 2.4, 0, Math.floor(p.t * 4)), p.q, p.h, 0, s, s); } },
    };
  };
  const FALL = { // 数・大きさ・落ちる速さは、奥・中・手前の順
    petal: { n: [84, 44, 7], size: [.85, 2, 4.4], v: [3.6, 5, 7.5], sway: 6, rest: 2, far: .3 },
    maple: { n: [36, 30, 7], size: [1, 2.3, 4.8], v: [5, 7, 10], sway: 7, rest: 3.4, hop: 13, far: .35 },
    leaf: { n: [22, 14, 4], size: [.9, 1.8, 3.4], v: [4.5, 6, 9], sway: 7, rest: 3, hop: 11, far: .5 },
    snow: { n: [112, 32, 8], size: [.42, 1, 3.4], v: [5.5, 8, 13], sway: 2.4, rest: .5, far: 1 },
  };
  // 手前の大きい粒は、上のメニューの近くでは小さくする
  const fall = (kind, trees = [], pond = [], much = 1) => {
    const f = FALL[kind], snow = kind === 'snow', rings = ripples(), drift = [.55, .85, 1.25];
    const start = (p, again) => {
      const tree = trees.length && p.z < 2 && rnd() > f.far ? pick(trees) : null;
      // 同じ枝には同じ時刻に風が届く。残りの花びらは風を待たずに散る
      const bunch = tree && kind === 'petal' && rnd() < .75;
      if (bunch) { p.q = tree[0] + between(-2, 2); p.h = tree[1] + between(-3, 3); p.w = (9 + .55 - phase(tree[0])) % 9 + between(0, .36); }
      else if (tree) { p.q = tree[0] + between(-5, 5); p.h = tree[1] + between(-7, 6); p.w = again ? between(0, 5) : 0; }
      else { p.q = between(-44, p.z === 2 && !snow ? 20 : 44); p.h = between(again ? 150 : 100, snow && p.z === 2 ? 170 : 205); p.w = 0; }
      Object.assign(p, { t: 0, v: 0, rest: 0, hop: 0, a: rnd() * 7, r: between(-.6, .6), s: between(.8, 1.2), roll: rnd() < .35, down: p.z ? between(95, 99.5) : 94, face: snow && p.z === 2 ? 1 + (rnd() < .4) : 0 });
    };
    // 全景では同じ粒を間引き、近づいたときも軌道をつなげる
    const all = f.n.flatMap((n, z) => many(z === 2 ? Math.min(8, n * much) : n * much, (i) => { const p = { z, skip: i % (z < 2 ? 2 : 1) }; start(p); return p; }));
    return {
      step(dt) {
        rings.step(dt);
        for (const p of all) {
          if (p.w > 0) { p.w -= dt * (kind === 'petal' ? 1 : .8 + 9 * gust(p.q)); continue; }
          const blow = wind(p.q); p.t += dt;
          if (p.rest) {
            p.rest -= dt; if (p.float) slide(p, dt, .25);
            if (f.hop && !p.float && blow > 17 && p.rest > 1 && rnd() < dt * 3) { p.rest = 0; p.v = f.hop * 1.2; p.hop = 1; } else if (p.rest <= 0) start(p, true);
            continue;
          }
          p.a += dt * p.s * 2.3; if (p.roll) p.r += dt * 1.4;
          p.v += (-f.v[p.z] * p.s * (1 + Math.min(1, Math.abs(rush) / 40)) + (snow ? 0 : (blow - 5) * .22) - p.v) * dt * 3.5;
          p.h += p.v * dt; p.q += (blow * drift[p.z] * p.s + Math.cos(p.a) * f.sway * (1 + p.z * .3)) / p.h / rad * dt;
          if (Math.abs(p.q) > 45) p.q -= Math.sign(p.q) * 90;
          if (p.h > p.down) continue;
          p.h = p.down; p.float = pond.length && p.q > pond[0] && p.q < pond[1];
          if (p.float && p.z) rings.add(p.q, p.h - .6, .7 + p.z * .5);
          if (f.hop && !p.hop && !p.float && p.z) { p.hop = 1; p.v = f.hop; } else p.rest = p.z ? f.rest * p.s : .01;
        }
      },
      draw(pass) {
        if (pass === 2) rings.draw();
        for (const p of all) {
          if ((!V.letter && p.skip) || p.w > 0 || (p.z ? 2 : 1) !== pass) continue;
          const s = Math.min(1, p.t * 2.5) * p.s * (p.z === 2 && V.menu ? clamp(Math.hypot(p.q * p.h * rad / V.menu.w, (p.h - V.menu.h) / V.menu.r) * 2 - 1.6) : 1);
          if (snow) { put(pic('snow', f.size[p.z], p.face, p.rest ? Math.floor((1 - p.rest / f.rest / p.s) * 4) : 0), p.q, p.h, p.face ? p.r + Math.sin(p.a * .5) * .4 : 0, s, s); continue; }
          const flip = p.rest ? .9 : Math.cos(p.roll ? p.a * 1.5 : Math.sin(p.a) * 1.25), lie = p.rest ? .5 : 1;
          put(pic(kind, f.size[p.z], +(flip < 0), p.rest && p.rest < .8 ? 3 - Math.floor(p.rest * 3.7) : 0), p.q, p.h, p.rest ? p.r * .3 : p.r + Math.sin(p.a) * .5, s, s * lie * Math.max(.12, Math.abs(flip)));
        }
      },
    };
  };
  // 水：光の横線が、ひらいては閉じる。波がしらは、風の向きへ進む
  const water = (q0, q1, h0, h1, inks = [PAPER, PAPER, TEAL], crests = 1) => {
    const lay = (p) => Object.assign(p, { t: 0, q: between(q0, q1), h: between(h0, h1), v: between(.18, .5), w: between(.35, 1.15), ink: pick(inks) });
    const all = many(clamp((q1 - q0) * (h1 - h0) / 7, 7, 34), () => Object.assign(lay({}), { t: rnd() })), tops = many((q1 - q0) / 9 * crests, () => Object.assign(lay({}), { t: rnd() }));
    const move = (list, dt, speed, drift) => { for (const p of list) { p.t += dt * p.v * speed; p.q = Math.min(q1, p.q + wind(p.q) * dt * drift); if (p.t > 1) lay(p); } };
    return {
      step(dt) { move(all, dt, 1, .04); move(tops, dt, .5, .13); },
      draw(pass) {
        if (pass < 2) return;
        all.forEach((p, i) => (V.letter || !(i % 2)) && put(pic('glint', 4, p.ink), p.q, p.h, 0, swell(p.t) * p.w, .8));
        tops.forEach((p) => put(pic('crest', 2.3), p.q, p.h + Math.sin(T * 2 + p.w * 9) * .25, 0, Math.min(1, swell(p.t) * 1.6), Math.min(1, swell(p.t) * 1.6)));
      },
    };
  };
  // カモメ：輪をえがいて飛び、折り返しで身をひるがえす。はばたいては、すべる
  const gull = (n, q, h) => {
    const all = many(n, (i) => ({ a: i * 2.4, w: between(.3, .42), h: h + i * between(4, 7), size: i ? 2.9 : 5.4 }));
    return { step(dt) { all.forEach((p) => (p.a += dt * p.w * (1 + Math.abs(rush) / 60))); }, draw(pass) { all.forEach((p, i) => {
      if ((i ? 0 : 2) !== pass) return;
      const x = (q + Math.cos(p.a) * 14 + i * 2) * V.spread, y = p.h + Math.sin(p.a * 2) * 3;
      const beat = Math.sin(T * .9 + i * 2) > -.1 ? Math.round(3 + 3 * Math.sin(T * 8 + i)) : 4; put(pic('gull', p.size, beat), x, y, -Math.sin(p.a) * .18 - x * rad * .5, Math.sin(p.a) > 0 ? -1 : 1);
    }); } };
  };
  // 赤とんぼ：止まっては、すっと動く
  const tombo = (n, q0, q1, h0, h1) => {
    const all = many(n, (i) => ({ q: between(q0, q1), h: between(h0, h1), to: [between(q0, q1), between(h0, h1)], w: rnd() * 2, r: 0, size: i ? 2.4 : 4 }));
    return { step(dt) { all.forEach((p) => {
      if ((p.w -= dt) < 0) { p.w = between(1.2, 3); p.to = [between(q0, q1), between(h0, h1)]; p.r = Math.atan2(p.h - p.to[1], (p.to[0] - p.q) * p.h * rad); }
      const k = 1 - Math.exp(-dt * 2.6); p.q += (p.to[0] - p.q) * k + rush * .02 * dt; p.h += (p.to[1] - p.h) * k;
    }); }, draw(pass) { if (pass === 2) all.forEach((p, i) => put(pic('tombo', p.size, Math.floor(T * 22 + i) % 2), p.q * V.spread, Math.max(h0, p.h + Math.sin(T * 3 + i) * .4), p.r)); } };
  };
  // 雲：空をゆっくり流れながら、ふくらんでは、しぼむ
  const cloud = (q, h, size, kind = 0) => {
    const from = T + warm;
    return { draw(pass) {
      if (pass) return;
      const x = (q + (T - from) * .3 + 155) % 110 - 55, s = V.spread < 1 ? clamp((45 - Math.abs(x)) / 3) : 1;
      put(pic('cloud', size, kind), x * V.spread, h, 0, s * (1 + .03 * Math.sin(T * .5 + q)), s * (1 + .05 * Math.sin(T * .7 + q)));
    } };
  };
  // 雲の帯：山の手前とうしろを、ちがう速さで流れる。とぎれた所から、山肌が見える
  const band = (h, q0, q1, size, speed, layer, n) => ({ draw(pass) {
    if (pass === layer) for (let i = 0; i < n; i++) { const u = (i / n + T * speed) % 1, s = Math.min(1, swell(u) * 2.2) * (.82 + .24 * Math.sin(i * 2.3 + T * .12)); put(pic('cloud', size, 1 + i % 2), q0 + (q1 - q0) * u, h + Math.sin(i * 2.1 + T * .2) * size * .12, 0, s * 1.08, s); }
  } });
  // 霧と地吹雪：横長の網点が、風で流れる。地吹雪は、突風で強くなる
  const mist = (q0, q1, h0, h1, n, size, smoke) => {
    const all = many(n, (i) => ({ q: between(q0, q1), h: between(h0, h1), s: between(.7, 1.25), k: between(.4, .9), i }));
    return { step(dt) { all.forEach((p) => { slide(p, dt, smoke ? p.k * 2 : p.k); if (p.q > q1) p.q = q0; if (p.q < q0) p.q = q1; }); }, draw(pass) { all.forEach((p) => {
      if ((!V.letter && p.i % 2) || (p.i % 3 ? 2 : 0) !== pass) return; const s = Math.min(1, swell((p.q - q0) / (q1 - q0)) * 1.8) * p.s * (smoke ? clamp((wind(p.q) - 5) / 12, .2) : 1 + .1 * Math.sin(T * .5 + p.i * 2));
      put(pic('mist', size, p.i % 2), p.q, p.h, smoke ? -.12 : 0, s, s);
    }); } };
  };
  // 雨：細い線と、地面の波紋。近くで見るときは、画面の下へまっすぐ落とす。drip の花からは、しずくがふくらんで落ちる
  const rain = (n, drip) => {
    const rings = ripples(), lean = (p) => { const a = p.at + p.q; return (V && Math.abs(a) < 80 && V.letter ? a * .8 * rad : 0) + wind(p.q) * .012; };
    const all = many(n, () => ({ q: between(-45, 45), h: between(98, 200), v: between(75, 110), at: 0 })), drops = drip.map(([q, h]) => ({ q, h, y: h, t: rnd() * -3, v: 0 }));
    return {
      step(dt) {
        rings.step(dt);
        all.forEach((p) => { const a = lean(p); p.h -= p.v * Math.cos(a) * dt; p.q += p.v * Math.sin(a) / p.h / rad * dt; if (p.h < 97) { if (rnd() < .4) rings.add(p.q, between(93.5, 98.5), .6); p.h = between(180, 205); p.q = between(-45, 45); } });
        drops.forEach((p) => { p.t += dt; if (p.t > 1) { p.v += 60 * dt; p.y -= p.v * dt; } if (p.y < 96) { rings.add(p.q, 95.5, 1.3); Object.assign(p, { y: p.h, t: -between(.5, 3), v: 0 }); } });
      },
      draw(pass) {
        if (pass === 1) return;
        g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath();
        all.forEach((p, i) => { p.at = (tilt % 360 + 540) % 360 - 180; if ((i % 2) * 2 !== pass || p.h > V.top || Math.abs(p.q) > 44) return; const a = (tilt + p.q) * rad, b = a - lean(p), len = V.k * (pass === 2 ? 7 : 4.5) * grow, x = V.x + Math.sin(a) * p.h * V.k, y = V.y - Math.cos(a) * p.h * V.k; g.moveTo(x, y); g.lineTo(x + Math.sin(b) * len, y - Math.cos(b) * len); });
        g.lineWidth = V.k * (pass === 2 ? .42 : .26); g.strokeStyle = PAPER; g.stroke();
        if (pass === 2) { rings.draw(); drops.forEach((p) => p.t > 0 && put(pic('drop', 1.5), p.q, p.y, 0, Math.min(1, p.t), Math.min(1, p.t))); }
      },
    };
  };
  // 花の帯：風の通った所から、順になびく
  const field = (q0, q1, h0, h1, n, faces) => {
    const all = many(n, () => ({ q: between(q0, q1), h: between(h0, h1), s: between(.75, 1.2), a: rnd() * 7, face: pick(faces) })).sort((a, b) => b.h - a.h);
    return { draw(pass) { if (pass === 2) all.forEach((p, i) => { if (!V.letter && i % 4) return; const b = wind(p.q) * .05 + Math.sin(T * 1.8 + p.a) * .12; put(pic('flower', 1.15, p.face), p.q + b * .5, p.h - b * b * .14, b, p.s, p.s * (1 - Math.min(.35, b * .2))); }); } };
  };
  // 草とすすき：根もとは地面に付けて、先だけをしならせる
  const grass = (q0, q1, n, tall, ear) => {
    const all = many(n, () => ({ q: between(q0, q1), h: between(98.4, 100), l: tall * between(.55, 1.15), a: rnd() * 7 }));
    return { draw(pass) {
      if (pass < 2) return;
      for (let side = 0; side < 2; side++) {
        g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath();
        for (let i = side; i < all.length; i += 2) {
          const p = all[i], t = (tilt + p.q) * rad, c = Math.cos(t) * V.k, s = Math.sin(t) * V.k, x = V.x + p.h * s, y = V.y - p.h * c;
          const l = p.l * grow, b = clamp(wind(p.q) * .045 + Math.sin(T * 2.2 + p.a) * .1, -1.1, 1.1), dx = Math.sin(b) * l, dy = Math.cos(b) * l;
          g.moveTo(x - .22 * c, y - .22 * s); g.quadraticCurveTo(x + l * .6 * s, y - l * .6 * c, x + dx * c + dy * s, y + dx * s - dy * c);
          g.quadraticCurveTo(x + .3 * c + l * .5 * s, y + .3 * s - l * .5 * c, x + .24 * c, y + .24 * s);
          if (ear && !(i % 3)) { p.tip = p.q + dx / p.h / rad; p.top = p.h + dy; p.turn = b - Math.PI / 2; }
        }
        g.fillStyle = side ? YELLOW : GREEN; g.fill();
      }
      if (ear) all.forEach((p, i) => i % 3 || put(pic('ear', 2.6), p.tip, p.top, p.turn));
    } };
  };
  // 灯り：1 つずつ、間をおいてまたたく。輪に並べた灯りは、順に回る
  const lamp = (spots, wheel) => {
    const all = wheel ? many(26, (i) => ({ q: wheel[0] + Math.sin(i / 26 * 2 * Math.PI) * wheel[2] / wheel[1] / rad, h: wheel[1] + Math.cos(i / 26 * 2 * Math.PI) * wheel[2], a: i / 26 * -4 * Math.PI, v: 1.3 })) : [];
    spots.forEach(([q, h]) => all.push({ q, h, a: rnd() * 7, v: between(.6, 1.5) }));
    return { draw(pass) { if (pass === 2) all.forEach((p) => { const s = clamp(Math.sin(T * p.v + p.a) * 3 - 1.4); if (s > .1) put(pic('lamp', 2.2), p.q, p.h, 0, s, s); }); } };
  };
  // 朝の光の筋：網点の帯が、山のうしろでゆっくり開いては閉じる
  const rays = (q, h, list) => ({ draw(pass) {
    if (pass) return; const t = (tilt + q) * rad, x = V.x + Math.sin(t) * h * V.k, y = V.y - Math.cos(t) * h * V.k, far = (V.top - h) * V.k * 1.5 * grow;
    g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath();
    list.forEach(([a, w], i) => { const b = (tilt + a + 3 * Math.sin(T * .13 + i)) * rad, d = w * (.6 + .4 * Math.sin(T * .4 + i * 2)) * rad; g.moveTo(x, y); g.lineTo(x + Math.sin(b - d) * far, y - Math.cos(b - d) * far); g.lineTo(x + Math.sin(b + d) * far, y - Math.cos(b + d) * far); });
    g.fillStyle = screen; g.fill();
  } });
  // うろこ雲：うろこの列が、まとまって流れる
  const uroko = (h, cols) => {
    const gap = 90 / cols, offset = (cols - 12) * 1.7;
    return { draw(pass) {
      if (pass || !V.letter) return;
      for (let i = 0; i < cols * 5; i++) {
        const row = i % 5, col = Math.floor(i / 5), q = ((col + row * .46) * gap + offset + T * .45) % 90 - 45;
        const s = clamp(.55 + .75 * Math.sin(col * 1.1 + row * .5 + offset));
        if (s) put(pic('scale', 3.6), q, h + row * 4.6, .06, s * (1 - row * .08), s);
      }
    } };
  };
  const steam = (q, h) => ({ draw(pass) { if (pass === 2) for (let i = 0; i < 3; i++) { const t = (T * .28 + i / 3) % 1; put(pic('steam', 2.6, 0, Math.floor(t * 4)), q + i + Math.sin(T + i * 2) * .3 + t * 2, h + t * 9, t * .4, Math.min(1, t * 4) * (i % 2 ? 1 : -1), Math.min(1, t * 4)); } } });

  const KIND = { water, gull, tombo, cloud, band, mist, rain, field, grass, lamp, rays, uroko, steam };
  const airs = [[], [], [], []], born = [-9, -9, -9, -9];
  let screen = null;
  return {
    size(w, h, k) { // k：近くで見るときの、星の半径の 1/100 の画素数
      W = w; H = h; if (k === unit) return;
      unit = k; drawer.clear(); const c = document.createElement('canvas'), p = c.width = c.height = Math.max(4, Math.round(unit * 1.3)), s = c.getContext('2d');
      s.fillStyle = PAPER; [[0, 0], [p, 0], [0, p], [p, p], [p / 2, p / 2]].forEach(([x, y]) => { s.beginPath(); s.arc(x, y, p * .2, 0, 7); s.fill(); }); screen = s.createPattern(c, 'repeat');
    },
    // はじめから空に散っているように、12 秒ぶん先に動かしておく
    plant(i, list = []) {
      const all = airs[i] = []; born[i] = T; if (!list.length) return;
      T -= warm;
      for (const [kind, ...a] of list) {
        if (Object.hasOwn(FALL, kind)) all.push(fall(kind, ...a));
        else if (Object.hasOwn(KIND, kind)) all.push(KIND[kind](...a));
      }
      for (let n = warm * 10 - 1; n >= 0; n--) { T = born[i] - n / 10; all.forEach((o) => o.step?.(.1)); }
    },
    // turned：この 1 コマで星が回った角度。止まると、1 秒ほどで静かな風に戻る
    step(dt, turned) { if (!dt) { rush = 0; return; } rush += (clamp(-turned / dt * .7, -48, 48) - rush) * (1 - Math.exp(-dt * 3.2)); T += dt; airs.forEach((a) => a.forEach((o) => o.step?.(dt))); },
    draw(pass, ctx, view) { g = ctx; V = view; airs.forEach((a, i) => { tilt = view.a + i * 90; if (view.still) born[i] = T - 1; grow = clamp((T - born[i]) / .7); a.forEach((o) => o.draw(pass)); }); g.setTransform(1, 0, 0, 1, 0, 0); },
  };
})();
