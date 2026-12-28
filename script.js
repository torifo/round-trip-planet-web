// 小さな星をころがして、5 つの旅を季節の順にひとまわりする。全景 → 5 つの旅（72 度ずつ）→ 全景で、ちょうど 360 度。
(() => {
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const mix = (a, b, t) => a + (b - a) * t;
  const stops = [...document.querySelectorAll('.stop')], links = [...document.querySelectorAll('.menu a')], last = stops.length - 1;
  root.classList.add('js');

  // 全景は夜の空、旅は行った季節の空：[上, 下]
  const SKY = [['1d2757', '34427f'], ['8fc4ea', 'fbdfe4'], ['4a5a9c', 'f6b27c'], ['64aee4', 'dff1f4'], ['3c86d8', 'dbecf8'], ['38a6dc', 'd3f3ee'], ['1d2757', '34427f']]
    .map((p) => p.map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))));
  const LABEL = ['春　長瀞', '夏　富士山', '秋のはじめ　北海道', '冬　白馬', '冬の終わり　与論島'];

  // 星の中身：紙の円盤と、旅の札（1 = 地面の半径 100）
  $('disc').innerHTML = '<circle r="92" fill="#c9b37e"/><circle r="87.5" fill="#fff6e2"/><circle r="76" fill="none" stroke="#d9c7a0" stroke-width=".35"/>'
    + LABEL.map((t, i) => `<g transform="rotate(${i * 72})"><text y="-80">${t}</text></g><path transform="rotate(${i * 72 + 36})" d="M0 -87.5V-76" stroke="#d9c7a0" stroke-width=".35"/>`).join('');

  const air = $('air'), g = air.getContext('2d');
  const rnd = ((a) => () => (a = (a * 16807) % 2147483647) / 2147483647)(46);
  const bits = Array.from({ length: 150 }, () => [rnd(), rnd(), rnd(), rnd()]);
  let W, H, VH, dpr, shape = '';
  const size = () => {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    air.width = W * dpr; air.height = H * dpr;
    const now = `${W} ${$('small').offsetHeight}`;
    if (now === shape) return;           // アドレス欄が動いただけなら、組み直さない
    shape = now; VH = $('small').offsetHeight;
    $('track').style.height = `${VH * (last * 1.1 + 1)}px`;
    $('star').style.setProperty('--d', `${near().r * 3}px`); // 絵の端は、地面の半径の 1.5 倍
  };
  // 近くで見るとき・全景のときの、星の半径と中心
  const near = () => { const r = Math.min(Math.max(W * .8, VH * (W < 760 ? .58 : .68)), VH * 1.3); return { r, y: VH * (W < 760 ? .77 : .83) + r }; };
  const far = () => ({ r: Math.min(W * .94, VH * .87) / 2 / 1.42, y: VH * .505 });
  const place = (s) => {
    const n = near(), f = far(), z = smooth(Math.min(s, last - s) / .85);
    return { k: Math.exp(mix(Math.log(f.r / n.r), 0, z)), y: mix(f.y, n.y, z * z), z };
  };
  // 文章を読むあいだはゆっくり、あいだは大きく回る
  const angle = (s) => { const i = Math.min(last - 1, Math.floor(s)), u = s - i, from = i === 0 ? 36 : -72 * (i - 1), to = i === last - 1 ? -324 : -72 * i; return mix(from, to, .84 * smooth(u) + .16 * u); };

  const maxScroll = () => root.scrollHeight - innerHeight;
  const goal = () => clamp(scrollY / (maxScroll() || 1)) * last;
  const goTo = (i, behavior) => scrollTo({ top: maxScroll() * i / last, behavior: calm.matches ? 'auto' : behavior });
  let pos = 0, before = 0, busy = false;
  const frame = (now) => {
    const dt = Math.min(.05, (now - before) / 1000 || .016); before = now;
    const to = goal();
    pos = calm.matches || Math.abs(to - pos) < .0004 ? to : pos + (to - pos) * (1 - Math.exp(-dt * 5.5));
    const s = calm.matches ? Math.round(pos) : pos, p = place(s);
    $('star').style.transform = `translate(${(W / 2).toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${angle(s).toFixed(3)}deg) scale(${p.k.toFixed(4)})`;

    const i = Math.min(last - 1, Math.floor(s)), u = smooth((s - i - .2) / .6);
    ['--a', '--b'].forEach((v, c) => root.style.setProperty(v, `rgb(${SKY[i][c].map((q, n) => Math.round(mix(q, SKY[i + 1][c][n], u))).join(' ')})`));

    // 空気：全景は星、春は花びら、雪山は雪。スクロールの位置だけで決まるので、止めれば止まる
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const night = 1 - smooth(Math.min(s, last - s) / .5), near1 = (k) => 1 - smooth((Math.abs(s - k) - .25) / .4), petal = near1(1), snow = near1(4);
    bits.forEach(([a, b, c, d], n) => {
      if (night > 0) { g.globalAlpha = night * (.35 + .65 * c); g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(a * W, b * H, .6 + d * d * 1.5, 0, 7); g.fill(); }
      const v = petal > 0 && n < 46 ? petal : snow > 0 && n < 110 ? snow : 0;
      if (!v) return;
      const fall = ((b + s * (1.1 + c)) % 1) * 1.1 - .05, x = ((a - s * (.25 + d * .4) + 8) % 1) * 1.1 - .05;
      g.globalAlpha = v * .9; g.save(); g.translate(x * W, fall * H);
      if (petal > 0) { g.rotate(a * 6 + s * (4 + c * 9)); g.fillStyle = c > .5 ? '#f7b9c6' : '#fbd3da'; g.beginPath(); g.ellipse(0, 0, 4 + d * 3.5, 2.6 + d * 2, 0, 0, 7); g.fill(); }
      else { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 1.2 + d * 2.6, 0, 7); g.fill(); }
      g.restore();
    });

    stops.forEach((o, n) => {
      const d = Math.abs(s - n), whole = n === 0 || n === last;
      o.style.opacity = calm.matches ? +(d < .5) : (1 - smooth((d - (whole ? .1 : .26)) / .2)).toFixed(3);
      if (!whole) o.style.transform = calm.matches ? '' : `translateY(${((n - s) * 46).toFixed(1)}px)`;
      o.classList.toggle('now', d < .45);
    });
    links.forEach((a, n) => { n === Math.round(s) % last ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
    $('cue').classList.toggle('off', s > .08);
    busy = !document.hidden && pos !== to;
    if (busy) requestAnimationFrame(frame);
  };
  const wake = () => { if (!busy) { busy = true; before = 0; requestAnimationFrame(frame); } };
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', () => { size(); wake(); });
  document.addEventListener('visibilitychange', wake);
  calm.addEventListener('change', wake);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'), i = a ? stops.indexOf(document.querySelector(a.hash)) : -1;
    if (i >= 0) { e.preventDefault(); goTo(i, 'smooth'); }
  });
  document.addEventListener('focusin', (e) => { const i = stops.indexOf(e.target.closest('.stop')); if (i >= 0 && Math.abs(goal() - i) > .3) goTo(i, 'smooth'); });
  size();
  const start = location.hash ? stops.indexOf(document.querySelector(location.hash)) : -1;
  if (start > 0) goTo(start, 'auto');
  pos = goal(); wake();
})();
