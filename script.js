// 小さな星をころがして、春夏秋冬の旅をひとまわりする。全景（45 度から）→ 春・夏・秋・冬（90 度ずつ）→ 全景で、ちょうど 360 度。
(() => {
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement, star = $('star'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const mix = (a, b, t) => a + (b - a) * t, rad = Math.PI / 180;
  const stops = [...document.querySelectorAll('.stop')], links = [...document.querySelectorAll('.menu a')], last = stops.length - 1;
  root.classList.add('js');

  // ---------- 季節と旅 ----------
  const SEASON = ['春', '夏', '秋', '冬'];
  const PAPER = '#f4f4ee', SKY = ['#f9b4c8', '#84cdc8', '#ffcf5e', '#b9c8e6'], INK = ['#ff5280', '#00808c', '#f08214', '#5b7fbb'];
  const SEASON_OF = [3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3], seasonOf = (t) => SEASON_OF[+t.id.slice(5, 7) - 1]; // 1 月から 12 月まで
  const by = SEASON.map((_, i) => TRIPS.filter((t) => seasonOf(t) === i));
  const first = ['2024-04-02', '2025-08-25', '2025-09-09', '2024-12-31'];
  const asked = (new URLSearchParams(location.search).get('t') || '').split('_');
  let now = first.map((id, i) => by[i].find((t) => asked.includes(t.id)) || by[i].find((t) => t.id === id));
  const seen = by.map((_, i) => new Set([now[i].id]));
  const src = (t) => `img/${t.id}${innerWidth * Math.min(2, devicePixelRatio || 1) > 1000 ? '' : '-s'}.webp`;
  const dates = ({ id, end }) => {
    const [y, m, d] = id.split('-').map(Number), s = `${y} 年 ${m} 月 ${d}`;
    if (!end) return `${s} 日`;
    const [y2, m2, d2] = end.split('-').map(Number);
    return y2 !== y ? `${s} 日〜${y2} 年 ${m2} 月 ${d2} 日` : m2 !== m ? `${s} 日〜${m2} 月 ${d2} 日` : `${s}〜${d2} 日`;
  };
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

  const write = (i) => {
    const t = now[i], o = stops[i + 1];
    o.querySelector('.when span').textContent = dates(t);
    const lines = (q, s) => o.querySelector(q).replaceChildren(...s.split('|').map((x) => el('span', { className: 'n', textContent: x })));
    lines('h2', t.title); lines('.text', t.text);
    o.querySelector('a').href = `https://portorifo.riumu.net/journey/trips/${t.id}/`;
    months[i].textContent = `${+t.id.slice(5, 7)}月`;
    picks[i].value = t.id;
  };
  // 選んだ旅の景色が、星の中から立ち上がる
  const turn = [0, 0, 0, 0];
  const plant = async (i, wait) => {
    const t = now[i], me = ++turn[i], img = el('img', { className: 'part down', alt: '', src: src(t) });
    img.style.setProperty('--i', i);
    await img.decode().catch(() => {});
    if (wait) await new Promise((r) => setTimeout(r, wait));
    if (me !== turn[i]) return;
    const old = star.querySelectorAll(`.part[data-i="${i}"]`);
    img.dataset.i = i; $('disc').before(img); img.offsetWidth; img.classList.remove('down');
    old.forEach((o) => { o.classList.add('down'); setTimeout(() => o.remove(), calm.matches ? 0 : 300); });
  };
  const choose = (list, quiet) => {
    let k = 0;
    list.forEach((t, i) => { if (t === now[i]) return; now[i] = t; seen[i].add(t.id); write(i); plant(i, calm.matches ? 0 : 90 * k++); });
    if (!k) return;
    history.replaceState(null, '', `?t=${now.map((t) => t.id).join('_')}${location.hash}`);
    if (!quiet) $('said').textContent = `${now.map((t, i) => `${SEASON[i]}は${t.place}`).join('、')}にしました。`;
    wake();
  };
  // おまかせ：まだ出ていない旅から選ぶ。全部出たら、はじめから
  const omakase = () => choose(by.map((all, i) => {
    let rest = all.filter((t) => !seen[i].has(t.id));
    if (!rest.length) { seen[i].clear(); rest = all.filter((t) => t !== now[i]); }
    return rest[Math.floor(Math.random() * rest.length)];
  }));

  // 星の内側は 12 か月の目盛り。季節ごとに、選んだ旅の月を印で出す（星が回っても、字はまっすぐ立てる）
  $('disc').insertAdjacentHTML('beforeend', Array.from({ length: 12 }, (_, m) => `<path transform="rotate(${m * 30 + 15})" d="M0 -90.6V-86"/>`).join(''));
  const months = SEASON.map((_, i) => { const m = el('b', { className: 'month', ariaHidden: 'true' }); m.style.cssText = `--c: ${INK[i]}; --n: ${i % 2 ? PAPER : '#06343b'}`; star.after(m); return m; });
  const picks = SEASON.map((s, i) => {
    const pick = el('select', { onchange: () => choose(now.map((t, n) => (n === i ? by[i].find((x) => x.id === pick.value) : t))) }, ...by[i].map((t) => el('option', { value: t.id, textContent: t.place })));
    pick.setAttribute('aria-label', `${s}の旅を選ぶ`);
    const box = el('div', { className: `corner ${i < 2 ? 'right' : 'left'}` }, el('b', { textContent: s, ariaHidden: 'true' }), pick);
    box.style.setProperty('--c', INK[i]);
    return pick;
  });
  // 置く順は 冬・春・秋・夏（左上・右上・左下・右下）。読む順と、見た目の順をそろえる
  [3, 0, 2, 1].forEach((i) => $('star').after(picks[i].parentNode) || $('sky').before(picks[i].parentNode));
  $('lead').innerHTML = '四つの角で、旅を<br>入れかえられます。';
  $('omakase-row').append(el('button', { type: 'button', className: 'btn', textContent: 'おまかせ', onclick: omakase }));
  document.body.append(el('p', { className: 'sr', id: 'said', role: 'status' }));
  $('again').textContent = 'ちがう旅でもう 1 周';
  star.querySelectorAll('.part').forEach((o, i) => { o.dataset.i = i; if (now[i].id !== first[i]) { o.remove(); plant(i, 0); } });
  now.forEach((_, i) => write(i));

  // ---------- 大きさ ----------
  const sky = $('sky'), g = sky.getContext('2d');
  const rnd = ((a) => () => (a = (a * 16807) % 2147483647) / 2147483647)(46);
  const bits = Array.from({ length: 110 }, () => [rnd(), rnd(), rnd(), rnd()]);
  let W, H, VH, dpr, shape = '', N, F;
  const size = () => {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    sky.width = W * dpr; sky.height = H * dpr;
    const key = `${W} ${$('small').offsetHeight}`;
    if (key === shape) return;           // アドレス欄が動いただけなら、組み直さない
    shape = key; VH = $('small').offsetHeight;
    const small = W <= 760, r = Math.max(W * (small ? .65 : .5), VH * (small ? .5 : .74)), arc = small ? Math.max(VH * .43, VH - 410) : VH * (VH <= 700 ? .45 : .5);
    N = { r, y: arc + r, arc };                                             // 近くで見るとき
    F = { r: Math.min(W * (small ? .97 : W < VH ? .8 : .56), VH * .86) / 2 / 1.42, y: VH * .5 }; // 全景
    $('track').style.height = `${VH * (last * 1.1 + 1)}px`;
    star.style.setProperty('--d', `${r * 3}px`);
    const half = Math.min(440, W * .86) / 2, R = r * .87, v = root.style;
    // 文章は、月の印の下で、上の角が円からはみ出さない高さに置く
    v.setProperty('--text', `${Math.max(N.y - r * .795 + 42, N.y - Math.sqrt(R * R - half * half)).toFixed(1)}px`);
    v.setProperty('--in', `${(F.r * .9).toFixed(1)}px`); v.setProperty('--edge', `${(F.r * 1.42).toFixed(1)}px`);
    v.setProperty('--cx', `${Math.min(F.r * 1.42 + 130, W / 2 - 132).toFixed(1)}px`);
  };
  const place = (s) => { const z = smooth(Math.min(s, last - s) / .85); return { z, k: Math.exp(mix(Math.log(F.r / N.r), 0, z)), y: mix(F.y, N.y, z * z) }; };
  // 文章を読むあいだはゆっくり、あいだは大きく回る
  const angle = (s) => { const i = Math.min(last - 1, Math.floor(s)), u = s - i, from = i === 0 ? 45 : -90 * (i - 1), to = i === last - 1 ? -315 : -90 * i; return mix(from, to, .86 * smooth(u) + .14 * u); };

  // ---------- 空：四つの季節の色に塗り分けて、星と一緒に回す ----------
  const paint = (s, p, a) => {
    const cx = W / 2, far = W + H * 2 + N.r;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (let i = 0; i < 4; i++) {
      const b = (a + i * 90 - 135) * rad; g.fillStyle = SKY[i];
      g.beginPath(); g.moveTo(cx, p.y); g.lineTo(cx + Math.cos(b) * far, p.y + Math.sin(b) * far); g.lineTo(cx + Math.cos(b + 45.3 * rad) * far * 1.42, p.y + Math.sin(b + 45.3 * rad) * far * 1.42); g.lineTo(cx + Math.cos(b + 90.6 * rad) * far, p.y + Math.sin(b + 90.6 * rad) * far); g.fill();
    }
    // 季節の字：景色のうしろに大きく刷る
    if (p.z > .35) {
      // 横長の画面では、山の頂と重ならないように左へずらして、字はまっすぐ立てる
      const small = W < VH * 1.15, lean = small ? 0 : 26 * rad, px = Math.min(N.arc * .7, W * .56), R = (p.y - N.arc * (small ? .43 : .4)) / Math.cos(lean);
      g.font = `400 ${px}px "Dela Gothic One", "Hiragino Kaku Gothic StdN", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i < 4; i++) { const t = (a + i * 90) * rad; if (Math.cos(t) < .3) continue; g.save(); g.translate(cx, p.y); g.rotate(t - lean); g.translate(0, -R); g.rotate(lean); g.globalAlpha = smooth((p.z - .35) / .5); g.fillStyle = INK[i]; g.fillText(SEASON[i], 0, 0); g.restore(); }
    }
    // 花びら・落ち葉・雪。スクロールの位置だけで決まるので、止めれば止まる
    for (let i = 0; i < 4; i++) {
      const air = now[i].air, v = 1 - smooth((Math.abs(s - i - 1) - .25) / .4); if (!air || v <= 0) continue;
      bits.forEach(([q, b, c, d], n) => {
        if (n >= (air === 'snow' ? 90 : 34)) return;
        const y = ((b + s * (1.1 + c)) % 1) * 1.1 - .05, x = ((q - s * (.25 + d * .4) + 8) % 1) * 1.1 - .05;
        g.save(); g.translate(x * W, y * H); g.globalAlpha = v;
        if (air === 'snow') { g.fillStyle = PAPER; g.beginPath(); g.arc(0, 0, 2 + d * 4, 0, 7); g.fill(); }
        else { const w = 5 + d * 5; g.rotate(q * 6 + s * (4 + c * 9)); g.fillStyle = air === 'leaf' ? (c > .5 ? '#d8432e' : '#f08214') : (c > .45 ? PAPER : '#ff5280'); g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(0, -w * .9, w, 0); g.quadraticCurveTo(0, w * .9, -w, 0); g.fill(); }
        g.restore();
      });
    }
    g.globalAlpha = 1;
  };

  // ---------- 1 コマ ----------
  const maxScroll = () => root.scrollHeight - innerHeight;
  const goal = () => clamp(scrollY / (maxScroll() || 1)) * last;
  const goTo = (i, behavior) => scrollTo({ top: maxScroll() * i / last, behavior: calm.matches ? 'auto' : behavior });
  let pos = 0, before = 0, busy = false;
  const frame = (t) => {
    const dt = Math.min(.05, (t - before) / 1000 || .016); before = t;
    const to = goal();
    pos = calm.matches || Math.abs(to - pos) < .0004 ? to : pos + (to - pos) * (1 - Math.exp(-dt * 5.5));
    const s = calm.matches ? Math.round(pos) : pos, p = place(s), a = angle(s);
    star.style.transform = `translate(${(W / 2).toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${a.toFixed(3)}deg) scale(${p.k.toFixed(4)})`;
    root.classList.toggle('away', p.z > .12); $('cue').classList.toggle('off', s > .06);
    paint(s, p, a);
    months.forEach((m, i) => { const t = (a + i * 90) * rad, R = N.r * p.k * mix(F.r < 170 ? .82 : .795, .795, p.z); m.style.transform = `translate(${(W / 2 + Math.sin(t) * R).toFixed(1)}px, ${(p.y - Math.cos(t) * R).toFixed(1)}px) scale(${mix(F.r < 170 ? .4 : .64, 1, p.z).toFixed(3)})`; });
    stops.forEach((o, n) => {
      const d = Math.abs(s - n), whole = n === 0 || n === last;
      o.style.opacity = calm.matches ? +(d < .5) : (1 - smooth((d - (whole ? .08 : .24)) / .16)).toFixed(3);
      if (!whole) o.style.transform = calm.matches ? '' : `translateY(${((n - s) * 60).toFixed(1)}px)`;
      o.classList.toggle('now', d < .42);
    });
    links.forEach((l, n) => { n === Math.round(s) % last ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'); });
    busy = !document.hidden && pos !== to;
    if (busy) requestAnimationFrame(frame);
  };
  const wake = () => { if (!busy) { busy = true; before = 0; requestAnimationFrame(frame); } };
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', () => { size(); wake(); });
  document.addEventListener('visibilitychange', wake);
  calm.addEventListener('change', wake);
  document.fonts?.ready.then(wake);
  document.addEventListener('click', (e) => {
    const l = e.target.closest('a[href^="#"]'), i = l ? stops.indexOf(document.querySelector(l.hash)) : -1;
    if (i < 0) return;
    e.preventDefault();
    // 終わりの全景は、はじめの全景と同じ向き。そのまま入れ替えて、ちがう旅でもう 1 周する
    if (l.id === 'again') { scrollTo({ top: 0, behavior: 'instant' }); pos = 0; omakase(); wake(); } else goTo(i, 'smooth');
  });
  document.addEventListener('focusin', (e) => {
    const i = e.target.closest('.corner') ? 0 : stops.indexOf(e.target.closest('.stop'));
    if (i >= 0 && Math.abs(goal() - i) > .3) goTo(i, 'smooth');
  });
  size();
  const start = location.hash ? stops.indexOf(document.querySelector(location.hash)) : -1;
  if (start > 0) goTo(start, 'auto');
  pos = goal(); wake();
})();
