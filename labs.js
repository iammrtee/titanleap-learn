// Interactive labs. Each LAB.<name>(el, options) draws itself into el.
const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const INK = { p: '#6B21E8', m: '#8E54F2', g: '#F5C518', d: '#190D3E', d2: '#2C1662', l: '#CCB6F5', w: '#F7F3FF' };

// One clock for everything that moves. Reduced motion draws one still frame per change.
let loops = [];
function add(fn, el) { loops.push({ fn, el }); if (RM) fn(700); }
function kick() { if (RM) loops.forEach(l => l.fn(700)); }
function clearLoops() { loops = loops.filter(l => l.keep); }
if (!RM) (function tick(t) { for (const l of loops) if (l.el.getClientRects().length) l.fn(t); requestAnimationFrame(tick); })(0);

// cubic-bezier(x1,y1,x2,y2) as a function of time
function bez([a, b, c, d]) {
  const f = (p, q, t) => 3 * (1 - t) * (1 - t) * t * p + 3 * (1 - t) * t * t * q + t * t * t;
  return x => { let lo = 0, hi = 1, t = x; for (let i = 0; i < 18; i++) { t = (lo + hi) / 2; f(a, c, t) < x ? lo = t : hi = t; } return f(b, d, t); };
}
const peak = c => { const f = bez(c); let m = 0; for (let i = 0; i < 48; i++) m = Math.max(m, (f((i + 1) / 48) - f(i / 48)) * 48); return m; };

let uid = 0;
function slider(box, label, min, max, val, step, show, on) {
  const id = 'sl' + (++uid), d = document.createElement('div'); d.className = 'ctl';
  d.innerHTML = `<label for="${id}">${label}</label><output for="${id}">${show(val)}</output><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}">`;
  const i = d.querySelector('input'), o = d.querySelector('output');
  i.oninput = () => { o.textContent = show(+i.value); on(+i.value); kick(); };
  box.append(d); return i;
}
function frame(el, vb, say) {
  el.innerHTML = `${say ? `<p class="say">${say}</p>` : ''}<svg class="stage" viewBox="0 0 ${vb[0]} ${vb[1]}" role="img" aria-label="Live preview"></svg><div class="ctls"></div><p class="read" aria-live="polite"></p>`;
  return [el.querySelector('svg'), el.querySelector('.ctls'), el.querySelector('.read')];
}
function chips(box, items, on, sel = 0) {
  const d = document.createElement('div'); d.className = 'chips';
  d.innerHTML = items.map((x, i) => `<button type="button" aria-pressed="${i === sel}">${x}</button>`).join('');
  d.onclick = e => { const b = e.target.closest('button'); if (!b) return; [...d.children].forEach(x => x.setAttribute('aria-pressed', x === b)); on([...d.children].indexOf(b)); kick(); };
  box.append(d); return d;
}

const EASES = { 'Constant': [.33, .33, .67, .67], 'Easy ease': [.33, 0, .67, 1], 'Snappy': [.85, 0, .12, 1], 'Overshoot': [.3, 0, .3, 1.28] };
// Draggable speed curve, shared by the hero and the lessons
function curveEditor(el, start, on) {
  const S = 220, P = 34, N = S - 2 * P; let c = [...start];
  el.innerHTML = `<svg class="curve" viewBox="0 0 ${S} ${S}" aria-label="Speed curve editor"><g class="grid"></g><path class="cv"/><line/><line/><circle class="end" r="5"/><circle class="end" r="5"/>
    <g class="h" tabindex="0" role="slider" aria-label="Start handle"><circle r="24" fill="transparent"/><circle class="kn" r="10"/></g><g class="h" tabindex="0" role="slider" aria-label="End handle"><circle r="24" fill="transparent"/><circle class="kn" r="10"/></g></svg>`;
  const s = el.firstElementChild, [l1, l2] = s.querySelectorAll('line'), hs = s.querySelectorAll('.h'), ends = s.querySelectorAll('.end');
  s.querySelector('.grid').innerHTML = [0, 1, 2, 3, 4].map(i => `<path d="M${P + N * i / 4} ${P}V${S - P}M${P} ${P + N * i / 4}H${S - P}"/>`).join('');
  const X = x => P + x * N, Y = y => S - P - y * N;
  const chip = document.createElement('div'); el.append(chip);
  const ch = chips(chip, Object.keys(EASES), i => { c = [...Object.values(EASES)[i]]; draw(true); }, -1);
  function draw(fromChip) {
    s.querySelector('.cv').setAttribute('d', `M${X(0)} ${Y(0)}C${X(c[0])} ${Y(c[1])} ${X(c[2])} ${Y(c[3])} ${X(1)} ${Y(1)}`);
    [[l1, 0, 0, c[0], c[1]], [l2, 1, 1, c[2], c[3]]].forEach(([l, a, b, x, y], i) => {
      l.setAttribute('x1', X(a)); l.setAttribute('y1', Y(b)); l.setAttribute('x2', X(x)); l.setAttribute('y2', Y(y));
      hs[i].setAttribute('transform', `translate(${X(x)} ${Y(y)})`); hs[i].setAttribute('aria-valuenow', Math.round(x * 100)); hs[i].setAttribute('aria-valuetext', `influence ${Math.round((i ? 1 - x : x) * 100)} percent`);
      ends[i].setAttribute('cx', X(a)); ends[i].setAttribute('cy', Y(b));
    });
    if (!fromChip) [...ch.children].forEach((b, i) => b.setAttribute('aria-pressed', Object.values(EASES)[i].every((v, k) => Math.abs(v - c[k]) < .01)));
    on(c); kick();
  }
  hs.forEach((h, i) => {
    h.onpointerdown = e => { h.setPointerCapture(e.pointerId); e.preventDefault(); h.focus({ preventScroll: true }); };
    h.onpointermove = e => { if (!h.hasPointerCapture(e.pointerId)) return; const r = s.getBoundingClientRect(), k = S / r.width; c[i * 2] = clamp(((e.clientX - r.left) * k - P) / N, 0, 1); c[i * 2 + 1] = clamp((S - P - (e.clientY - r.top) * k) / N, -.18, 1.18); draw(); };
    h.onkeydown = e => { const m = { ArrowLeft: [0, -.05], ArrowRight: [0, .05], ArrowUp: [1, .05], ArrowDown: [1, -.05] }[e.key]; if (!m) return; e.preventDefault(); c[i * 2 + m[0]] = clamp(c[i * 2 + m[0]] + m[1], m[0] ? -.18 : 0, m[0] ? 1.18 : 1); draw(); };
  });
  draw();
}

// Home page: each answer builds a step. The third one sends the ball to your goal.
function heroLeap(stage) {
  let goal = 'Your goal', labels = [], n = 0, W = 0, H = 0, plats = [], svg, ball, at = 0, queue = [], hop = null, bits = [], rise = [0, 0, 0], flag = 0, last = 0;
  const now = () => performance.now(), ease = bez([.3, 0, .2, 1]), up = bez([.2, 1.3, .4, 1]);
  function draw() {
    W = stage.clientWidth; H = stage.clientHeight; if (!W) return; const sm = W < 640, m = sm ? 12 : W * .055, tw = sm ? 78 : Math.min(230, W * .17), gw = sm ? 128 : Math.min(310, W * .24), gap = (W - 2 * m - tw - gw), sw = gap / 3 * .74, sp = gap / 3;
    const top = [.74, .68, .6, .52, .44].map(v => v * H); plats = [[m, tw], ...[0, 1, 2].map(k => [m + tw + sp * k + (sp - sw) / 2, sw]), [W - m - gw, gw]].map(([x, w], k) => ({ x, w, y: top[k] }));
    const lip = sm ? 5 : 9, fs = sm ? 13 : 22, g = plats[4], t = plats[0], box = (p, top, face, side) => `<path fill="${face}" d="M${p.x} ${p.y}h${p.w}v${H}h${-p.w}z"/><path fill="${side}" d="M${p.x + p.w * .74} ${p.y}h${p.w * .26}v${H}h${-p.w * .26}z"/><path fill="${top}" d="M${p.x} ${p.y}h${p.w}v${lip}h${-p.w}z"/>`;
    const words = goal.split(' '), two = goal.length > (sm ? 13 : 16) && words.length > 1, cut = Math.ceil(words.length / 2), lines = two ? [words.slice(0, cut).join(' '), words.slice(cut).join(' ')] : [goal];
    stage.innerHTML = `<svg width="${W}" height="${H}" aria-hidden="true"><circle cx="${W * .5}" cy="${H * .66}" r="${Math.min(W * .3, H * .62)}" fill="#7A33EE"/>${box(t, '#8E54F2', INK.d2, INK.d)}<text x="${t.x + (sm ? 9 : 20)}" y="${t.y + (sm ? 26 : 46)}" font-size="${fs}" font-weight="800" fill="#F7F3FF">Today</text>
      ${[1, 2, 3].map(k => `<path fill="none" stroke="#A67BF7" stroke-width="2" stroke-dasharray="4 7" d="M${plats[k].x} ${H}V${plats[k].y}h${plats[k].w}V${H}"/><g class="st">${box(plats[k], '#FFE27A', '#F5C518', '#D9A400')}${sm ? '' : `<text x="${plats[k].x + 14}" y="${plats[k].y + 38}" font-size="17" font-weight="800" fill="#190D3E">${esc(labels[k - 1] || '')}</text>`}</g>`).join('')}
      <g class="fl"><path stroke="#F7F3FF" stroke-width="${sm ? 2 : 3}" d="M${g.x + g.w - (sm ? 16 : 34)} ${g.y}v${sm ? -44 : -80}"/><path fill="#F5C518" d="M${g.x + g.w - (sm ? 16 : 34)} ${g.y - (sm ? 44 : 80)}h${sm ? -26 : -50}l${sm ? 7 : 14} ${sm ? 8 : 15}l${sm ? -7 : -14} ${sm ? 8 : 15}h${sm ? 26 : 50}z"/></g>${box(g, '#FFE27A', '#F7F3FF', '#DCCBFA')}${lines.map((l, k) => `<text x="${g.x + (sm ? 10 : 22)}" y="${g.y + (sm ? 26 : 46) + k * fs * 1.12}" font-size="${fs}" font-weight="800" fill="#190D3E">${esc(l)}</text>`).join('')}
      <g class="cf"></g><g class="ball"><circle r="${sm ? 12 : 19}" fill="#F5C518"/><path d="M${sm ? -6 : -9.5} ${sm ? 10.3 : 16.3}a${sm ? 12 : 19} ${sm ? 12 : 19} 0 0 0 ${sm ? 16.3 : 25.8} ${sm ? -16.3 : -25.8}a${sm ? 14.4 : 22.8} ${sm ? 14.4 : 22.8} 0 0 1 ${sm ? -16.3 : -25.8} ${sm ? 16.3 : 25.8}z" fill="#D9A400"/><circle cx="${sm ? -4 : -6.5}" cy="${sm ? -4.3 : -6.8}" r="${sm ? 2.4 : 3.8}" fill="#FFF3C0"/></g></svg>`;
    svg = stage.firstChild; ball = svg.querySelector('.ball'); paint(now());
  }
  const spot = k => { const p = plats[k], r = W < 640 ? 12 : 19; return [p.x + p.w * (k === 4 ? .4 : .5), p.y - r]; };
  function paint(t) {
    if (!ball) return; const dt = Math.min(40, t - last); last = t;
    svg.querySelectorAll('.st').forEach((g, k) => { const want = k < n ? 1 : 0; rise[k] = RM ? want : clamp(rise[k] + (want ? dt : -dt) / 460, 0, 1); g.setAttribute('transform', `translate(0 ${(1 - (want ? up(rise[k]) : rise[k])) * (H - plats[k + 1].y + 4)})`); });
    const f = at === 4 && !hop ? 1 : 0; flag = RM ? f : clamp(flag + (f ? dt : -dt) / 380, 0, 1); svg.querySelector('.fl').setAttribute('transform', `translate(0 ${(1 - up(flag)) * (W < 640 ? 50 : 88)})`);
    if (!hop && queue.length) { const to = queue.shift(); hop = { a: at, b: to, t0: t + 120, d: to === 4 ? 820 : 560 }; }
    let [x, y] = spot(at), sx = 1, sy = 1;
    if (hop) { const u = RM ? 1 : clamp((t - hop.t0) / hop.d, 0, 1), A = spot(hop.a), B = spot(hop.b), h = (hop.b === 4 ? .42 : .24) * H; x = lerp(A[0], B[0], u); y = lerp(A[1], B[1], u) - h * 4 * u * (1 - u); const v = Math.abs(1 - 2 * u); sy = 1 + .22 * v * (u > 0 && u < 1 ? 1 : 0); sx = 1 / sy; if (u >= 1) { at = hop.b; hop.land = t; if (at === 4 && !RM) burst(B); hop = null; sq = t; } }
    else { const q = RM ? 1 : clamp((t - sq) / 420, 0, 1); sy = 1 - .3 * Math.exp(-5 * q) * Math.cos(q * 14) * (q < 1 ? 1 : 0); sx = 1 / sy; if (!RM && !n && q >= 1) { const c = t % 2600; if (c < 620) { const u = c / 620; y -= H * .13 * 4 * u * (1 - u); } } }
    ball.setAttribute('transform', `translate(${x} ${y + (1 - sy) * (W < 640 ? 12 : 19)}) scale(${sx} ${sy})`);
    if (bits.length) { bits = bits.filter(b => (b.l -= dt) > 0); for (const b of bits) { b.v += dt * .0011; b.x += b.u * dt; b.y += b.v * dt; b.r += b.w * dt; } svg.querySelector('.cf').innerHTML = bits.map(b => `<path fill="${b.c}" opacity="${Math.min(1, b.l / 400)}" transform="translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.r.toFixed(0)})" d="M-5 -3h10v6h-10z"/>`).join(''); }
  }
  let sq = 0; const burst = ([x, y]) => { const c = ['#F5C518', '#F7F3FF', '#CCB6F5', '#190D3E']; bits = Array.from({ length: 46 }, (_, i) => ({ x, y, u: (Math.random() - .5) * .62, v: -.25 - Math.random() * .45, r: Math.random() * 360, w: (Math.random() - .5) * .8, l: 1300 + Math.random() * 700, c: c[i % 4] })); };
  const ro = new ResizeObserver(draw); ro.observe(stage); loops.push({ keep: true, el: stage, fn: paint });
  return { set(g, l) { const k = l.length; goal = g; labels = l; if (k > n) for (let i = n + 1; i <= k; i++) queue.push(i); else if (k < n) { queue = [k]; } if (k === 3 && n < 3) queue.push(4); n = k; draw(); if (RM) { at = queue.length ? queue.pop() : at; queue = []; hop = null; draw(); } } };
}

// n stages, `done` finished. from < done plays the build and the hop.
function stair(el, n, done, from = done) {
  const g = 8, w = (480 - g * n) / (n + 1), x = k => k * (w + g), y = k => 236 - 150 * k / n, E = bez([.2, 1.3, .4, 1]);
  const box = (k, a, b, c) => `<path fill="${a}" d="M${x(k)} ${y(k)}h${w}V300h${-w}z"/><path fill="${b}" d="M${x(k) + w * .74} ${y(k)}h${w * .26}V300h${-w * .26}z"/><path fill="${c}" d="M${x(k)} ${y(k)}h${w}v7h${-w}z"/>`;
  el.innerHTML = `<svg viewBox="0 0 480 300" role="img" aria-label="${done} of ${n} projects done" style="overflow:hidden">${box(0, INK.d2, INK.d, INK.m)}${Array.from({ length: n }, (_, i) => i + 1).map(k => k > done ? `<path fill="none" stroke="#A67BF7" stroke-width="2" stroke-dasharray="4 7" d="M${x(k) + 1} 300V${y(k)}h${w - 2}V300"/>` : `<g${k > from ? ' class="up"' : ''}>${k === n ? box(k, INK.w, '#DCCBFA', '#FFE27A') : box(k, INK.g, '#D9A400', '#FFE27A')}</g>`).join('')}${done === n ? `<path stroke="#F7F3FF" stroke-width="3" d="M${x(n) + w - 12} ${y(n)}v-60"/><path fill="${INK.g}" d="M${x(n) + w - 12} ${y(n) - 60}h-34l9 11l-9 11h34z"/>` : ''}<g class="bl"><circle r="16" cy="-16" fill="${INK.g}"/><circle r="3" cx="-5" cy="-22" fill="#FFF3C0"/></g></svg>`;
  const b = el.querySelector('.bl'), ups = el.querySelectorAll('.up'); let t0;
  add(t => { t0 ??= t; const s = RM ? 9e3 : t - t0, r = clamp((s - 200) / 460, 0, 1), u = from === done ? 1 : clamp((s - 700) / 620, 0, 1), q = clamp((s - 1320) / 420, 0, 1);
    ups.forEach(p => p.setAttribute('transform', `translate(0 ${(1 - E(r)) * 230})`));
    const k = u < 1 ? (u > 0 ? 1 + .2 * Math.abs(1 - 2 * u) : 1) : from === done ? 1 : 1 - .3 * Math.exp(-5 * q) * Math.cos(q * 14) * (q < 1);
    b.setAttribute('transform', `translate(${lerp(x(from), x(done), u) + w * .4} ${lerp(y(from), y(done), u) - 70 * 4 * u * (1 - u)}) scale(${1 / k} ${k})`); }, el);
}

const LAB = {
  scale(el) {
    const [s, box, read] = frame(el, [330, 236], 'Fit a room on a sheet of A4. The scale decides how big it prints.');
    let w = 6, h = 4, k = 1; const K = [20, 50, 100, 200];
    const go = () => { const W = w * 1000 / K[k], H = h * 1000 / K[k], fits = W <= 257 && H <= 170, x = 165 - W / 2, y = 114 - H / 2, t = 200 / K[k], d = 900 / K[k];
      s.innerHTML = `<path fill="${INK.w}" d="M16 13h297v210H16z"/><g fill="none" stroke="${fits ? INK.p : '#C2255C'}"><path stroke-width="${Math.max(1.6, t)}" d="M${x + W * .2 + d} ${y + H}H${x + W}V${y}H${x}V${y + H}H${x + W * .2}"/><path stroke-width="1" d="M${x + W * .2} ${y + H}v${-d}a${d} ${d} 0 0 1 ${d} ${d}"/></g><path stroke="${INK.d}" stroke-width=".8" d="M${x} ${y - 9}h${W}M${x} ${y - 12}v6M${x + W} ${y - 12}v6"/><text x="165" y="${Math.max(24, y - 13)}" text-anchor="middle" font-size="10" font-weight="700" fill="${INK.d}">${w} m</text>`;
      read.textContent = `At 1:${K[k]}, ${w} m prints ${Math.round(W)} mm wide. ${!fits ? 'Too big for A4. Try the next scale.' : W < 60 ? 'It fits, but it is too small to read well.' : 'It fits, and people can read it.'}`; read.classList.toggle('win', fits && W >= 60); };
    chips(box, K.map(v => '1:' + v), i => { k = i; go(); }, 1);
    slider(box, 'Room width', 3, 12, w, .5, v => v + ' m', v => { w = v; go(); }); slider(box, 'Room depth', 3, 10, h, .5, v => v + ' m', v => { h = v; go(); }); go();
  },
  graph(el, o) {
    const [s, box, read] = frame(el, [600, 130], o.say); el.classList.add('two');
    let f, c; const x = p => 50 + 500 * p;
    s.innerHTML = `<path d="M50 100H550" stroke="${INK.m}" stroke-width="2"/><g class="dots"></g><circle class="b" cy="50" r="24" fill="${INK.g}"/>`;
    curveEditor(box, o.c, v => { c = v; f = bez(c); s.querySelector('.dots').innerHTML = Array.from({ length: 25 }, (_, i) => `<circle cx="${x(f(i / 24))}" cy="100" r="5" fill="${INK.l}"/>`).join(''); const k = peak(c); read.textContent = o.goal && k >= 3 ? `Peak speed ${k.toFixed(1)}× constant. That is the snappy look.` : `Peak speed ${k.toFixed(1)}× constant. 24 frames, one dot per frame.`; read.classList.toggle('win', !!o.goal && k >= 3); });
    const b = s.querySelector('.b'); add(t => b.setAttribute('cx', x(f(clamp((t % 1800) / 1000, 0, 1)))), s);
  },
  keys(el) {
    const [s, , read] = frame(el, [600, 250], 'Three layers with the same two keyframes. Only the keyframe type is different.');
    const E = bez(EASES['Easy ease']), rows = [['Linear', p => p], ['Easy ease', E], ['Hold', p => p < 1 ? 0 : 1]];
    s.innerHTML = rows.map((r, i) => `<text x="30" y="${34 + i * 80}" fill="${INK.l}" font-size="19" font-weight="700">${r[0]}</text><path d="M170 ${50 + i * 80}H560" stroke="${INK.m}" stroke-width="2"/><rect class="b" y="${28 + i * 80}" width="44" height="44" rx="8" fill="${INK.g}"/>`).join('');
    const bs = s.querySelectorAll('.b'); read.textContent = 'Hold waits, then jumps. It never passes through the middle.';
    add(t => { const p = clamp((t % 2200) / 1400, 0, 1); bs.forEach((b, i) => b.setAttribute('x', 150 + 370 * rows[i][1](p))); }, s);
  },
  bounce(el) {
    const [s, box, read] = frame(el, [600, 300], 'Set how long the first bounce lasts and how much of that time each new bounce keeps.');
    let n = 24, k = .5, segs, total;
    const G = 262, hMax = 200;
    s.innerHTML = `<path d="M0 ${G + 20}H600V300H0z" fill="${INK.d2}"/><g class="d"></g><g class="b"><circle r="20" cy="-20" fill="${INK.g}"/></g>`;
    const at = fr => { let a = 0; for (const [len, h] of segs) { if (fr <= a + len) { const u = (fr - a) / len; return h * 4 * u * (1 - u); } a += len; } return 0; };
    const calc = () => { segs = []; let L = n; for (let i = 0; i < 7 && L >= 2; i++) { segs.push([L, hMax * (L / n) ** 2 * Math.min(1, (n / 26) ** 2)]); L *= k; } total = segs.reduce((a, b) => a + b[0], 0); s.querySelector('.d').innerHTML = Array.from({ length: Math.floor(total) + 1 }, (_, i) => `<circle cx="${40 + 520 * i / total}" cy="${G + 16 - 20 - at(i)}" r="4" fill="${INK.l}"/>`).join(''); read.textContent = `Bounces last ${segs.slice(0, 4).map(x => Math.round(x[0])).join(', ')} frames. The second reaches ${Math.round(k * k * 100)}% of the first one’s height.`; };
    slider(box, 'First bounce', 12, 26, n, 1, v => v + ' frames', v => { n = v; calc(); });
    slider(box, 'Time kept each bounce', .3, .85, k, .05, v => Math.round(v * 100) + '%', v => { k = v; calc(); }); calc();
    const b = s.querySelector('.b'); add(t => { const fr = Math.min(total, (t / 1000 * 24) % (total + 16)), y = at(fr), hit = y < 6 && fr < total ? .84 : 1; b.setAttribute('transform', `translate(${40 + 520 * fr / total} ${G + 16 - y}) scale(${1 / hit} ${hit})`); }, s);
  },
  squash(el) {
    const [s, box, read] = frame(el, [600, 300], 'One jump. Add force, then add the crouch that warns the viewer.');
    let a = .25, w = 8; s.innerHTML = `<path d="M0 262H230V300H0zM370 262H600V300H370z" fill="${INK.d2}"/><g class="b"><rect x="-30" y="-60" width="60" height="60" rx="8" fill="${INK.g}"/></g>`;
    const b = s.querySelector('.b'), say = () => read.textContent = a === 0 ? 'No squash: it moves like a solid block.' : a < .15 ? 'Subtle. Right for logos and interfaces.' : a < .35 ? 'Lively. Right for characters and icons.' : 'Full cartoon.';
    slider(box, 'Squash and stretch', 0, .5, a, .05, v => Math.round(v * 100) + '%', v => { a = v; say(); });
    slider(box, 'Anticipation', 0, 16, w, 1, v => v + ' frames', v => w = v); say();
    add(t => { const fr = (t / 1000 * 24) % (w + 46); let x = 150, y = 262, k = 1; if (fr < w) k = 1 - a * Math.sin(fr / w * Math.PI / 2); else if (fr < w + 18) { const u = (fr - w) / 18; x = lerp(150, 450, u); y = 262 - 170 * 4 * u * (1 - u); k = 1 + a * Math.abs(1 - 2 * u); } else { x = 450; const u = (fr - w - 18) / 24; k = 1 - a * Math.exp(-4 * u) * Math.cos(u * 12); } b.setAttribute('transform', `translate(${x} ${y}) scale(${1 / k} ${k})`); }, s);
  },
  type(el, o) {
    el.innerHTML = `<p class="say">Type your own line, then find a stagger that feels quick but readable.</p><div class="stage typ" aria-hidden="true"></div><div class="ctls"><div class="ctl"><label for="typ">Your line</label><input id="typ" type="text" maxlength="22" value="${esc(o.text)}"></div></div><p class="read" aria-live="polite"></p>`;
    const st = el.querySelector('.typ'), box = el.querySelector('.ctls'), read = el.querySelector('.read'), E = bez([.16, 1, .3, 1]); let d = o.d, rise = 60, sp;
    const set = () => { st.innerHTML = el.querySelector('#typ').value.split(' ').map(w => `<b>${[...w].map(c => `<span>${esc(c)}</span>`).join('')}</b>`).join(' '); sp = [...st.querySelectorAll('span')]; info(); };
    const info = () => { const f = Math.max(0, sp.length - 1) * d + 14; read.textContent = `Fully on screen after ${f} frames, ${(f / 24).toFixed(1)} seconds. ${f > 60 ? 'That is slow. Try fewer frames or animate by word.' : ''}`; };
    el.querySelector('#typ').oninput = () => { set(); kick(); };
    slider(box, 'Delay per letter', 0, 10, d, 1, v => v + ' frames', v => { d = v; info(); }); slider(box, 'Rise', 0, 120, rise, 10, v => v + ' px', v => rise = v); set();
    add(t => { const len = sp.length * d + 60, fr = RM ? 999 : (t / 1000 * 24) % len; sp.forEach((x, i) => { const p = E(clamp((fr - i * d) / 14, 0, 1)); x.style.transform = `translateY(${(1 - p) * rise}px)`; x.style.opacity = p; }); }, st);
  },
  star(el, o) {
    const [s, box, read] = frame(el, [600, 300], o.morph ? 'A clean morph: both shapes have the same number of points, so every point has a partner.' : 'A polystar. Change its points and inner radius, and watch what the shape becomes.');
    let n = o.morph ? 5 : 3, r = .5, tw = 0; s.innerHTML = `<path class="b" fill="${INK.g}"/><g class="v"></g>`;
    const E = bez([.7, 0, .2, 1]), P = (n, inner, rot, m) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI * i / n - Math.PI / 2 + rot, R = i % 2 ? lerp(118 * Math.cos(Math.PI / n), 118 * inner, m) : 118; return [300 + R * Math.cos(a), 156 + R * Math.sin(a)]; });
    slider(box, 'Points', 3, 12, n, 1, v => v, v => { n = v; say(); }); slider(box, 'Inner radius', .15, 1, r, .05, v => Math.round(v * 100) + '%', v => { r = v; say(); });
    if (o.morph) slider(box, 'Mismatch the first point', 0, 3, 0, 1, v => v ? v + ' off' : 'Matched', v => { tw = v; say(); });
    const say = () => read.textContent = tw ? 'Each point now travels to the wrong partner, so the shape twists and collapses on the way.' : o.morph ? 'Matched points. The outline opens cleanly.' : n === 3 && r > .44 && r < .56 ? 'A plain triangle. Now lower the inner radius or add points.' : r > .85 ? 'Nearly a gear or a circle.' : r < .3 ? 'Thin rays. Good for a sparkle.' : 'A classic star.'; say();
    const b = s.querySelector('.b'), v = s.querySelector('.v');
    add(t => { let pts; if (o.morph) { const u = t % 4000, m = u < 2000 ? E(clamp(u / 1100, 0, 1)) : 1 - E(clamp((u - 2000) / 1100, 0, 1)), A = P(n, r, 0, 0), B = P(n, r, 0, 1); pts = A.map((a, i) => { const q = B[(i + tw * 2) % B.length]; return [lerp(a[0], q[0], m), lerp(a[1], q[1], m)]; }); } else pts = P(n, r, RM ? 0 : Math.sin(t / 1400) * .25, 1); b.setAttribute('d', 'M' + pts.map(p => p.map(x => x.toFixed(1)).join(' ')).join('L') + 'z'); v.innerHTML = pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="${INK.w}" stroke="${INK.p}" stroke-width="2"/>`).join(''); }, s);
  },
  color(el) {
    const [s, box, read] = frame(el, [600, 300], 'Pick a rule, then turn the wheel. Watch the grey strip: that is your contrast.');
    let h = 268, S = 80, B = 90, rule = 0; const R = [['Complementary', [0, 180]], ['Split', [0, 150, 210]], ['Triadic', [0, 120, 240]], ['Analogous', [0, 30, 60]]];
    const hsl = (h, s, b) => { const l = b * (1 - s / 200), q = l && l < 100 ? (b - l) / Math.min(l, 100 - l) * 100 : 0; return `hsl(${(h + 360) % 360} ${q.toFixed(1)}% ${l.toFixed(1)}%)`; };
    const draw = () => { const a = R[rule][1], cs = [0, 1, 2].map(i => a[i] !== undefined ? hsl(h + a[i], S, i ? clamp(B + 6, 0, 100) : B) : hsl(h, S * .25, 98));
      const wheel = Array.from({ length: 36 }, (_, i) => { const A = i * 10 * Math.PI / 180 - Math.PI / 2, Z = A + .18, p = (r, t) => `${130 + r * Math.cos(t)} ${150 + r * Math.sin(t)}`; return `<path fill="${hsl(i * 10, S, B)}" d="M${p(108, A)}L${p(108, Z)}L${p(74, Z)}L${p(74, A)}z"/>`; }).join('');
      s.innerHTML = wheel + a.map((d, i) => { const A = (h + d) * Math.PI / 180 - Math.PI / 2; return `<path d="M130 150L${130 + 91 * Math.cos(A)} ${150 + 91 * Math.sin(A)}" stroke="${INK.l}" stroke-width="2"/><circle cx="${130 + 91 * Math.cos(A)}" cy="${150 + 91 * Math.sin(A)}" r="${i ? 10 : 14}" fill="${cs[i]}" stroke="#fff" stroke-width="3"/>`; }).join('')
        + `<path fill="${cs[0]}" d="M290 30H570V230H290z"/><circle cx="480" cy="110" r="58" fill="${cs[1]}"/><path fill="${cs[2]}" d="M290 230l90-110 80 60 50-40 60 90z"/><g style="filter:grayscale(1)">${cs.map((c, i) => `<path fill="${c}" d="M${290 + i * 93.4} 242h93.4v28h-93.4z"/>`).join('')}</g>`;
      read.textContent = S < 25 ? 'Muted. Calm, serious, a little cold.' : B < 45 ? 'Dark. Heavy and dramatic.' : S > 70 && B > 75 ? 'Bright and strong. Loud, young, urgent.' : 'Balanced. Easy to live with.'; };
    chips(box, R.map(r => r[0]), i => { rule = i; draw(); }); slider(box, 'Hue', 0, 359, h, 1, v => v + '°', v => { h = v; draw(); }); slider(box, 'Saturation', 0, 100, S, 1, v => v + '%', v => { S = v; draw(); }); slider(box, 'Brightness', 15, 100, B, 1, v => v + '%', v => { B = v; draw(); }); draw();
  },
  logo(el) {
    const [s, box, read] = frame(el, [600, 300], 'A practice mark made of four pieces. Tune how they land.');
    let ov = .12, g = 3; const ps = ['M215 230V150H255V230z', 'M270 230V110H310V230z', 'M325 230V70H365V230z', 'M215 130L345 40L330 28L372 24L364 66L352 52L222 146z'];
    s.innerHTML = ps.map((d, i) => `<path class="b" d="${d}" fill="${i === 3 ? INK.g : INK.w}"/>`).join('');
    const bs = s.querySelectorAll('.b'), say = () => read.textContent = ov === 0 ? 'No overshoot: it stops dead.' : ov < .18 ? 'A confident settle. Safe for most brands.' : 'Playful. Good for a game or a children’s app.';
    slider(box, 'Overshoot', 0, .4, ov, .02, v => Math.round(v * 100) + '%', v => { ov = v; say(); }); slider(box, 'Offset between pieces', 0, 8, g, 1, v => v + ' frames', v => g = v); say();
    add(t => { const fr = RM ? 99 : (t / 1000 * 24) % 72; bs.forEach((b, i) => { const u = clamp((fr - i * g) / 20, 0, 1), k = u >= 1 ? 1 : u <= 0 ? 0 : 1 - Math.exp(-6 * u) * (1 - u) * Math.cos(u * 9) * (1) + ov * Math.sin(u * Math.PI * 2) * (1 - u) * 1.6; b.setAttribute('transform', i === 3 ? `translate(${(1 - k) * -170} ${(1 - k) * 120})` : `translate(0 ${230 * (1 - k)}) scale(1 ${Math.max(0, k)})`); b.setAttribute('opacity', u > 0 ? 1 : 0); }); }, s);
  },
  path(el) {
    const [s, , read] = frame(el, [600, 300], 'Drag the two round handles to bend the path. The dots stay evenly spaced, so the speed never stutters.');
    let h = [[190, 60], [410, 60]]; const A = [60, 250], B = [540, 220]; let pts;
    s.innerHTML = `<path class="c" fill="none" stroke="${INK.m}" stroke-width="3"/><g class="d"></g><path class="k" stroke="${INK.l}" stroke-width="1.5"/><path class="b" d="M22 0L-16 -14L-8 0L-16 14z" fill="${INK.g}"/>${[0, 1].map(i => `<g class="h" tabindex="0" role="button" aria-label="Path handle ${i + 1}, use arrow keys"><circle r="34" fill="transparent"/><circle class="kn" r="13"/></g>`).join('')}`;
    const cv = t => { const q = 1 - t; return [0, 1].map(i => q * q * q * A[i] + 3 * q * q * t * h[0][i] + 3 * q * t * t * h[1][i] + t * t * t * B[i]); };
    const hs = s.querySelectorAll('.h'), draw = () => { const raw = Array.from({ length: 201 }, (_, i) => cv(i / 200)), L = [0]; for (let i = 1; i < 201; i++) L[i] = L[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]); pts = u => { const d = u * L[200]; let i = L.findIndex(x => x >= d); return raw[Math.max(0, i)]; }; s.querySelector('.c').setAttribute('d', `M${A}C${h[0]} ${h[1]} ${B}`); s.querySelector('.k').setAttribute('d', `M${A}L${h[0]}M${B}L${h[1]}`); s.querySelector('.d').innerHTML = Array.from({ length: 21 }, (_, i) => `<circle cx="${pts(i / 20)[0]}" cy="${pts(i / 20)[1]}" r="4.5" fill="${INK.l}"/>`).join(''); hs.forEach((g, i) => g.setAttribute('transform', `translate(${h[i]})`)); const st = Math.hypot(B[0] - A[0], B[1] - A[1]); read.textContent = L[200] / st < 1.03 ? 'Almost straight. It will feel like a slide.' : L[200] / st < 1.35 ? 'A natural arc.' : 'A big swoop. Give it more frames.'; kick(); };
    hs.forEach((g, i) => { g.onpointerdown = e => { g.setPointerCapture(e.pointerId); e.preventDefault(); }; g.onpointermove = e => { if (!g.hasPointerCapture(e.pointerId)) return; const r = s.getBoundingClientRect(), k = 600 / r.width; h[i] = [clamp((e.clientX - r.left) * k, 16, 584), clamp((e.clientY - r.top) * k, 16, 284)]; draw(); }; g.onkeydown = e => { const m = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key]; if (!m) return; e.preventDefault(); h[i] = [clamp(h[i][0] + m[0], 16, 584), clamp(h[i][1] + m[1], 16, 284)]; draw(); }; });
    const b = s.querySelector('.b'); draw(); add(t => { const u = clamp((t % 3000) / 2200, 0, .985), p = pts(u), q = pts(Math.min(1, u + .015)); b.setAttribute('transform', `translate(${p}) rotate(${Math.atan2(q[1] - p[1], q[0] - p[0]) * 57.3})`); }, s);
  },
  cut(el) {
    const [s, box, read] = frame(el, [600, 300], 'Eight beats, four clips. Move the three cuts until each one lands on a beat.');
    let c = [1.35, 3.6, 5.3], t0 = 0, playing = false, ac; const X = b => 30 + b * 67.5, col = [INK.m, INK.g, '#F7F3FF', INK.p], N = 8, BT = .6;
    const art = ['M250 150V60H350V150z', 'M300 50L360 150H240z', 'M300 100m-46 0a46 46 0 1 0 92 0a46 46 0 1 0-92 0', 'M235 90H365V120H235z'];
    const draw = b => { const e = [0, ...c, N], k = Math.max(0, e.findIndex((x, i) => b >= x && b < (e[i + 1] ?? 99))), kk = Math.min(3, k); s.innerHTML = `<path d="M190 20H410V176H190z" fill="${col[kk]}"/><path d="${art[kk]}" fill="${kk % 2 || kk === 2 ? INK.d : INK.w}"/>` + [0, 1, 2, 3].map(i => `<path fill="${col[i]}" d="M${X(e[i]) + 1.5} 200H${X(e[i + 1]) - 1.5}V244H${X(e[i]) + 1.5}z"/>`).join('') + Array.from({ length: N + 1 }, (_, i) => `<path d="M${X(i)} 252V${i % 4 ? 270 : 284}" stroke="${c.some(x => Math.abs(x - i) < .06) ? INK.g : INK.l}" stroke-width="${c.some(x => Math.abs(x - i) < .06) ? 5 : 2}"/>`).join('') + `<path d="M${X(b)} 192V290" stroke="#fff" stroke-width="3"/>`; };
    const say = () => { const ok = c.filter(x => Math.abs(x - Math.round(x)) < .06).length; read.textContent = `${ok} of 3 cuts land on a beat.${ok === 3 ? ' Press play and feel the difference.' : ''}`; read.classList.toggle('win', ok === 3); if (!playing) draw(0); };
    ['First cut', 'Second cut', 'Third cut'].forEach((n, i) => slider(box, n, [.3, 2.5, 4.6][i], [2.4, 4.5, 7.6][i], c[i], .05, v => 'beat ' + v.toFixed(2), v => { c[i] = v; say(); }));
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn gold'; b.textContent = 'Play with sound'; box.append(b);
    b.onclick = () => { try { ac = ac || new AudioContext(); ac.resume(); const T = ac.currentTime + .06; for (let i = 0; i < N; i++) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(i % 4 ? 190 : 120, T + i * BT); o.frequency.exponentialRampToValueAtTime(45, T + i * BT + .12); g.gain.setValueAtTime(.5, T + i * BT); g.gain.exponentialRampToValueAtTime(.001, T + i * BT + .18); o.connect(g).connect(ac.destination); o.start(T + i * BT); o.stop(T + i * BT + .2); } } catch {} t0 = performance.now(); playing = true; if (RM) setTimeout(() => playing = false, 5000); };
    say(); add(() => { if (!playing || RM) return; const bt = (performance.now() - t0) / 1000 / BT; if (bt >= N) { playing = false; draw(0); } else draw(Math.max(0, bt)); }, s);
  },
  grade(el) {
    const [s, box, read] = frame(el, [600, 250], 'Left is your reference. Right is a flat shot from another camera. Make them match.');
    const G = { b: 1, c: 1.2, s: 1.1, w: .3 }; let v = { b: 1.2, c: .7, s: .5, w: 0 };
    const scene = (x, id) => `<svg x="${x}" y="20" width="280" height="210" viewBox="0 0 280 210"><g id="${id}"><path fill="#7FB4DE" d="M0 0H280V210H0z"/><circle cx="210" cy="56" r="26" fill="#FFE9B0"/><path fill="#5D7FA6" d="M0 130L70 66L130 122L180 84L280 146V210H0z"/><path fill="#3F7A56" d="M0 150Q90 120 180 152T280 150V210H0z"/><path fill="#C2543B" d="M92 168V128L122 104L152 128V168z"/><path fill="#7E2F22" d="M84 130L122 98L160 130L154 136L122 110L90 136z"/><path fill="#F3DFA8" d="M114 142H130V168H114z"/><path fill="#2C5A3E" d="M0 178Q140 156 280 180V210H0z"/></g><path id="${id}w" fill="#FF9A3C" d="M0 0H280V210H0z" style="mix-blend-mode:soft-light"/></svg>`;
    s.innerHTML = scene(14, 'ga') + scene(306, 'gb'); const ap = (id, g) => { s.querySelector('#' + id).style.filter = `brightness(${g.b}) contrast(${g.c}) saturate(${g.s})`; s.querySelector('#' + id + 'w').style.opacity = g.w; };
    const go = () => { ap('gb', v); const m = Math.round(100 * (1 - clamp((Math.abs(v.b - G.b) + Math.abs(v.c - G.c) + Math.abs(v.s - G.s) + Math.abs(v.w - G.w)) / 1.6, 0, 1))); read.textContent = m > 92 ? `${m}% match. These two shots now cut together.` : `${m}% match. ${Math.abs(v.b - G.b) > .1 || Math.abs(v.c - G.c) > .1 ? 'Fix brightness and contrast first.' : Math.abs(v.w - G.w) > .1 ? 'Now the warmth.' : 'Now saturation.'}`; read.classList.toggle('win', m > 92); };
    ap('ga', G); const pc = x => Math.round(x * 100) + '%'; [['Brightness', 'b', .7, 1.4], ['Contrast', 'c', .6, 1.6], ['Warmth', 'w', 0, .8], ['Saturation', 's', .2, 1.8]].forEach(([n, k, a, b]) => slider(box, n, a, b, v[k], .05, pc, x => { v[k] = x; go(); })); go();
  },
  layout(el) {
    el.innerHTML = `<p class="say">Same words, same font. Give this card a clear order using only size, space and color.</p><div class="stage lay"><div class="lc"><h4>Sunrise yoga by the water</h4><p>Saturdays at 6:30. All levels, mats provided, coffee after.</p><i>Save my place</i></div></div><div class="ctls"></div><p class="read" aria-live="polite"></p>`;
    const c = el.querySelector('.lc'), box = el.querySelector('.ctls'), read = el.querySelector('.read'); let z = 18, g = 4, q = 0;
    const go = () => { c.querySelector('h4').style.fontSize = z + 'px'; c.querySelector('p').style.cssText = `margin-top:${g}px;opacity:${1 - q / 100}`; c.querySelector('i').style.marginTop = g * 2.2 + 'px'; const r = z / 16, ok = r >= 1.7 && r <= 2.6 && g >= 8 && g <= 20 && q >= 10 && q <= 40; read.textContent = ok ? 'Clear order: title, detail, action.' : r < 1.7 ? `The title is only ${r.toFixed(1)} times the body. Go bigger.` : r > 2.6 ? 'The title now crushes everything else.' : g < 8 ? 'The lines need room between them.' : g > 20 ? 'Too far apart. They stop belonging together.' : q < 10 ? 'Let the supporting text step back a little.' : 'The supporting text is too faint to read.'; read.classList.toggle('win', ok); };
    slider(box, 'Title size', 16, 48, z, 1, v => v + ' px', v => { z = v; go(); }); slider(box, 'Space', 0, 32, g, 1, v => v + ' px', v => { g = v; go(); }); slider(box, 'Quieten the detail', 0, 70, q, 5, v => v + '%', v => { q = v; go(); }); go();
  },
  contrast(el) {
    el.innerHTML = `<p class="say">Pick a background and a text color. The ratio updates as you move.</p><div class="stage con"><b>Open this Friday</b><span>Small text has to work too.</span></div><div class="ctls"></div><p class="read" aria-live="polite"></p>`;
    const st = el.querySelector('.con'), box = el.querySelector('.ctls'), read = el.querySelector('.read'); let h = 262, b = 40, t = 58, th = 262;
    const lum = (h, l) => { const s = .8, a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12, v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(0) + .7152 * f(8) + .0722 * f(4); };
    const go = () => { st.style.background = `hsl(${h} 80% ${b}%)`; st.style.color = `hsl(${th} 80% ${t}%)`; const A = lum(h, b / 100), B = lum(th, t / 100), r = (Math.max(A, B) + .05) / (Math.min(A, B) + .05); read.textContent = `${(Math.floor(r * 10) / 10).toFixed(1)} to 1. ${r >= 4.5 ? 'Passes for all text.' : r >= 3 ? 'Large text only.' : 'Fails. Many people can’t read this.'}`; read.classList.toggle('win', r >= 4.5); };
    slider(box, 'Background hue', 0, 359, h, 1, v => v + '°', v => { h = v; go(); }); slider(box, 'Background lightness', 0, 100, b, 1, v => v + '%', v => { b = v; go(); }); slider(box, 'Text hue', 0, 359, th, 1, v => v + '°', v => { th = v; go(); }); slider(box, 'Text lightness', 0, 100, t, 1, v => v + '%', v => { t = v; go(); }); go();
  },
  mesh(el) {
    el.innerHTML = `<p class="say">One ring, built from flat faces. Raise the detail, then move the light.</p><canvas class="stage" width="1200" height="600" role="img" aria-label="A shaded 3D ring"></canvas><div class="ctls"></div><p class="read" aria-live="polite"></p>`;
    const cv = el.querySelector('canvas'), x = cv.getContext('2d'), box = el.querySelector('.ctls'), read = el.querySelector('.read'); let n = 10, L = -40, w = true, last = 0;
    const draw = rot => { x.fillStyle = INK.d; x.fillRect(0, 0, 1200, 600); const m = Math.max(5, Math.round(n * .6)), F = [], ti = .95, a = L * Math.PI / 180, li = [Math.sin(a) * .8, -.55, -Math.cos(a) * .8], ln = Math.hypot(...li); const pt = (u, v) => { const R = 175 + 78 * Math.cos(v); let X = R * Math.cos(u), Y = 78 * Math.sin(v), Z = R * Math.sin(u); [X, Z] = [X * Math.cos(rot) - Z * Math.sin(rot), X * Math.sin(rot) + Z * Math.cos(rot)]; return [X, Y * Math.cos(ti) - Z * Math.sin(ti), Y * Math.sin(ti) + Z * Math.cos(ti)]; };
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = i * 2 * Math.PI / n, U = (i + 1) * 2 * Math.PI / n, v = j * 2 * Math.PI / m, V = (j + 1) * 2 * Math.PI / m, q = [pt(u, v), pt(U, v), pt(U, V), pt(u, V)], c = pt((u + U) / 2, (v + V) / 2), e1 = q[2].map((k, z) => k - q[0][z]), e2 = q[3].map((k, z) => k - q[1][z]); let N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const nl = Math.hypot(...N) || 1; N = N.map(k => k / nl); const o = pt((u + U) / 2, (v + V) / 2), ctr = (() => { let X = 175 * Math.cos((u + U) / 2), Z = 175 * Math.sin((u + U) / 2);[X, Z] = [X * Math.cos(rot) - Z * Math.sin(rot), X * Math.sin(rot) + Z * Math.cos(rot)]; return [X, -Z * Math.sin(ti), Z * Math.cos(ti)]; })(); if (N[0] * (o[0] - ctr[0]) + N[1] * (o[1] - ctr[1]) + N[2] * (o[2] - ctr[2]) < 0) N = N.map(k => -k); if (N[2] > .12) continue; F.push([c[2], q, clamp((N[0] * li[0] + N[1] * li[1] + N[2] * li[2]) / ln, 0, 1)]); }
      F.sort((a, b) => b[0] - a[0]); x.lineJoin = 'round'; for (const [, q, k] of F) { const s = .16 + .84 * k; x.fillStyle = x.strokeStyle = `rgb(${lerp(58, 255, s) | 0} ${lerp(26, 208, s) | 0} ${lerp(130, 60, s) | 0})`; x.beginPath(); q.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](600 + p[0] * 1.05, 300 + p[1] * 1.05)); x.closePath(); x.fill(); if (w) x.strokeStyle = 'rgba(25,13,62,.55)'; x.lineWidth = w ? 2 : 1; x.stroke(); } };
    const say = () => { read.textContent = `${n * Math.max(5, Math.round(n * .6))} faces. ${n < 14 ? 'You can see every flat side.' : n < 34 ? 'The outline is starting to look round.' : 'It reads as smooth, but it is still flat faces.'}`; draw(last); };
    slider(box, 'Detail around the ring', 5, 56, n, 1, v => v, v => { n = v; say(); }); slider(box, 'Light position', -90, 90, L, 5, v => v + '°', v => { L = v; draw(last); }); chips(box, ['Show edges', 'Hide edges'], i => { w = !i; draw(last); }); say(); add(t => draw(last = t / 3200), cv);
  },
  layers(el) {
    const [s, box, read] = frame(el, [600, 240], 'Something is covering the title. Reorder the layers, then drag the playhead to see when each one appears.');
    // name, color, first second, last second, drawing
    const T = { bg: ['Background', INK.m, 0, 5, `<path fill="${INK.m}" d="M0 0h600v240H0z"/><circle cx="470" cy="190" r="130" fill="${INK.p}"/>`], card: ['Card', INK.w, .5, 5, `<rect x="120" y="50" width="360" height="140" rx="14" fill="${INK.w}"/>`], title: ['Title', INK.g, 1.5, 5, `<text x="300" y="138" text-anchor="middle" font-size="50" font-weight="850" fill="${INK.d}">Your name</text>`], ball: ['Ball', INK.g, 2.5, 4, `<circle cx="150" cy="180" r="38" fill="${INK.g}"/>`] };
    let o = ['card', 'ball', 'title', 'bg'], sec = 3; const tl = document.createElement('ol'); tl.className = 'tl';
    const draw = () => { s.innerHTML = [...o].reverse().filter(k => sec >= T[k][2] && sec <= T[k][3]).map(k => T[k][4]).join('');
      tl.innerHTML = o.map((k, i) => `<li><b>${T[k][0]}</b><button type="button" data-k="${k}" data-d="-1" aria-label="Move ${T[k][0]} up"${i ? '' : ' disabled'}>↑</button><button type="button" data-k="${k}" data-d="1" aria-label="Move ${T[k][0]} down"${i < 3 ? '' : ' disabled'}>↓</button><span><i style="left:${T[k][2] * 20}%;width:${(T[k][3] - T[k][2]) * 20}%;background:${T[k][1]}"></i><u style="left:${sec * 20}%"></u></span></li>`).join('');
      const at = k => o.indexOf(k), ok = at('title') < at('card') && at('card') < at('bg') && at('ball') < at('bg'), hid = Object.keys(T).filter(k => sec < T[k][2] || sec > T[k][3]).map(k => T[k][0]);
      read.textContent = (at('bg') < at('title') ? 'The background is above the title, so it hides it.' : at('card') < at('title') ? 'The card is above the title. Move the title up.' : ok ? 'The title is clear. Order fixed.' : 'The title shows, but something else is still buried.') + (hid.length ? ` Not on screen at this moment: ${hid.join(', ').toLowerCase()}.` : ''); read.classList.toggle('win', ok); };
    box.before(tl); tl.onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = o.indexOf(b.dataset.k), j = i + +b.dataset.d; [o[i], o[j]] = [o[j], o[i]]; draw(); const same = tl.querySelector(`[data-k="${b.dataset.k}"][data-d="${b.dataset.d}"]`); (same.disabled ? tl.querySelector(`[data-k="${b.dataset.k}"]:not(:disabled)`) : same).focus(); };
    slider(box, 'Playhead', 0, 5, sec, .1, v => v.toFixed(1) + ' s', v => { sec = v; draw(); }); draw();
  },
  // Tap the parts that are wrong. parts: [text, 1 if wrong, why]
  spot(el, o) {
    let found = 0; el.innerHTML = `<p class="say">${o.ask}</p>${o.src || ''}<div class="spot">${o.parts.map((p, i) => `<button type="button" data-i="${i}">${p[0]}</button>`).join('')}</div><p class="read" aria-live="polite">Found 0 of ${o.n}.</p>`;
    const read = el.querySelector('.read');
    el.querySelector('.spot').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const p = o.parts[b.dataset.i]; b.disabled = true; b.className = p[1] ? 'hit' : 'fine'; if (p[1]) found++; read.textContent = `${p[1] ? p[2] : 'That part is fine.'} Found ${found} of ${o.n}.`; read.classList.toggle('win', found === o.n); };
  },
  // A tiny database you can question
  sql(el) {
    const D = [['Cola', 'Drinks', 42, 300], ['Bread', 'Food', 65, 900], ['Water', 'Drinks', 88, 200], ['Soap', 'Home', 19, 450], ['Juice', 'Drinks', 31, 700], ['Rice', 'Food', 27, 1500], ['Candles', 'Home', 12, 250]];
    el.innerHTML = '<p class="say">A shop owner asks: “Which drink sells best?” Build the question for the database.</p><div class="ctls sq"></div><pre class="stage out code"></pre><div class="scroll"><table class="tb"></table></div><p class="read" aria-live="polite"></p>';
    const box = el.querySelector('.sq'), read = el.querySelector('.read'); let cat = 0, sort = 0; const cs = ['', 'Drinks', 'Food', 'Home'], ss = ['', 'sold DESC', 'price DESC'];
    const go = () => { let r = D.filter(d => !cat || d[1] === cs[cat]); if (sort) r = [...r].sort((a, b) => b[sort + 1] - a[sort + 1]); el.querySelector('pre').textContent = `SELECT item, category, sold, price\nFROM sales${cat ? `\nWHERE category = '${cs[cat]}'` : ''}${sort ? `\nORDER BY ${ss[sort]}` : ''};`; el.querySelector('table').innerHTML = '<thead><tr><th>Item</th><th>Category</th><th>Sold</th><th>Price</th></tr></thead><tbody>' + r.map(d => `<tr>${d.map(x => `<td>${x}</td>`).join('')}</tr>`).join('') + '</tbody>'; const ok = cat === 1 && sort === 1; read.textContent = ok ? 'Water, 88 sold. You just wrote a real SQL query and answered a real question.' : cat !== 1 ? `${r.length} rows. She only asked about drinks.` : sort === 2 ? 'That shows the most expensive drink, not the best seller.' : 'Only drinks now. Which one is on top?'; read.classList.toggle('win', ok); };
    const lab = (t, items, f) => { const p = document.createElement('p'); p.className = 'sl'; p.textContent = t; box.append(p); chips(box, items, i => { f(i); go(); }); };
    lab('Show only', ['Everything', 'Drinks', 'Food', 'Home'], i => cat = i); lab('Sort by', ['No order', 'Most sold', 'Highest price'], i => sort = i); go();
  },
  // Does the advert make money?
  ads(el) {
    el.innerHTML = '<p class="say">You spend money on an advert. Change the numbers and find out when it pays.</p><div class="stage rt"><div><b class="r1"></b><span>to win one customer</span></div><div><b class="r2"></b><span class="r3"></span></div></div><div class="ctls"></div><p class="read" aria-live="polite"></p>';
    const box = el.querySelector('.ctls'), read = el.querySelector('.read'); let s = 100, c = .5, b = 2, m = 15; const F = v => (Math.round(v * 100) / 100).toLocaleString('en-US');
    const go = () => { const v = s / c, n = v * b / 100, p = n * m - s; el.querySelector('.r1').textContent = F(s / n); el.querySelector('.r2').textContent = F(Math.abs(p)); el.querySelector('.r3').textContent = p >= 0 ? 'profit' : 'lost'; read.textContent = `${F(v)} visitors, ${F(n)} buyers. ${p < 0 ? (b < 4 ? 'Try the third slider first. Getting more visitors to buy costs nothing extra.' : 'Close. Your profit on each sale has to beat the cost of winning a customer.') : 'It pays. Now you know the most you can afford for a customer.'}`; read.classList.toggle('win', p >= 0); };
    slider(box, 'Money spent', 20, 500, s, 10, F, v => { s = v; go(); }); slider(box, 'Cost of one visitor', .1, 2, c, .05, F, v => { c = v; go(); }); slider(box, 'Visitors who buy', .5, 10, b, .5, v => v + '%', v => { b = v; go(); }); slider(box, 'Profit on one sale', 2, 60, m, 1, F, v => { m = v; go(); }); go();
  },
  order(el, o) {
    const n = o.items.length, mix = [3, 0, 4, 1, 2].filter(i => i < n); let k = 0;
    el.innerHTML = `<p class="say">${o.ask}</p><ol class="ord">${mix.map(i => `<li><button type="button" data-i="${i}"><span></span>${o.items[i]}</button></li>`).join('')}</ol><p class="read" aria-live="polite">Tap step one.</p>`;
    const read = el.querySelector('.read');
    el.querySelector('.ord').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (+b.dataset.i === k) { b.disabled = true; b.firstChild.textContent = ++k; read.textContent = k === n ? 'That’s the order.' : 'Yes. What comes next?'; read.classList.toggle('win', k === n); } else { read.textContent = 'Not yet. Something has to happen before that.'; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } };
  },
  fill(el, o, S) {
    const sv = S.st.fill[o.id] || {};
    el.innerHTML = `<p class="say">${o.ask} Your version is saved as you type.</p><div class="ctls">${o.f.map(([k, l, d]) => `<div class="ctl"><label for="f-${o.id}-${k}">${l}</label><input id="f-${o.id}-${k}" data-k="${k}" type="text" placeholder="${esc(d)}" value="${esc(sv[k] || '')}"></div>`).join('')}</div><div class="stage out"></div><div class="row"><button type="button" class="btn gold cp">Copy</button><button type="button" class="btn line ai" hidden>Get feedback</button></div><p class="read" aria-live="polite"></p>`;
    const out = el.querySelector('.out'), read = el.querySelector('.read'), go = () => { const v = {}; o.f.forEach(([k, , d]) => v[k] = (sv[k] || '').trim() || d); out.textContent = o.out(v); };
    el.querySelectorAll('input').forEach(i => i.oninput = () => { sv[i.dataset.k] = i.value; S.st.fill[o.id] = sv; S.save(); go(); }); go();
    el.querySelector('.cp').onclick = async () => { try { await navigator.clipboard.writeText(out.textContent); read.textContent = 'Copied.'; } catch { getSelection().selectAllChildren(out); read.textContent = 'Selected. Copy it from here.'; } };
    if (o.ai && S.ask) { const b = el.querySelector('.ai'); S.onAI(() => b.hidden = false); b.onclick = async () => { b.disabled = true; read.textContent = 'Reading your pitch…'; try { await S.ask([{ role: 'user', content: 'You review freelance outreach messages for beginner creatives. In plain, kind, direct English, give: one thing that works, the one change that would help most, then a rewritten version under 90 words. No markdown, no headings. The message:\n\n' + out.textContent }], t => read.textContent = t); } catch (e) { read.textContent = S.err(e); } b.disabled = false; }; }
  },
  rate(el) {
    el.innerHTML = `<p class="say">Work out your floor. Prices are in naira.</p><div class="stage rt"><div><b class="r1"></b><span>per billable hour</span></div><div><b class="r2"></b><span>for this project</span></div></div><div class="ctls"></div><p class="read" aria-live="polite"></p>`;
    const box = el.querySelector('.ctls'), read = el.querySelector('.read'); let m = 150000, h = 20, p = 14, b = 20; const F = v => '₦' + (Math.round(v / 50) * 50).toLocaleString('en-US');
    const go = () => { const r = m / (h * 52 / 12), q = r * p * (1 + b / 100); el.querySelector('.r1').textContent = F(r); el.querySelector('.r2').textContent = F(q); read.textContent = `At this price you need about ${Math.max(1, Math.ceil(m / q))} projects like this a month. This is the lowest you should go, before tax and fees.`; };
    slider(box, 'What you need each month', 50000, 1000000, m, 10000, F, v => { m = v; go(); }); slider(box, 'Hours you can bill each week', 5, 40, h, 1, v => v + ' h', v => { h = v; go(); }); slider(box, 'Hours this project takes', 2, 80, p, 1, v => v + ' h', v => { p = v; go(); }); slider(box, 'Extra for changes and surprises', 0, 60, b, 5, v => v + '%', v => { b = v; go(); }); go();
  }
};

// The three-minute taster on each path page
const TASTE = {
  load: ['order', { ask: 'The weight on a roof has to reach the ground. Put its journey in order.', items: ['Roof slab', 'Beam', 'Column', 'Foundation', 'Soil'] }],
  scale: ['scale', {}],
  sql: ['sql', {}], ads: ['ads', {}], layout: ['layout', {}], contrast: ['contrast', {}], cut: ['cut', {}], bounce: ['bounce', {}],
  phish: ['spot', { n: 4, ask: 'This email arrives at work. Tap the four signs that it is fake.', parts: [['From: Accounts &lt;accounts@n0rthpay-support.co&gt;', 1, 'A zero instead of an “o”, and a strange address.'], ['Subject: Your invoice', 0], ['Dear customer,', 1, 'A company that bills you knows your name.'], ['Your account will be closed in 2 hours.', 1, 'Rushing you is how they stop you thinking.'], ['You can view past invoices at any time.', 0], ['Confirm your password here to keep it open.', 1, 'No honest company asks for your password.'], ['Thank you for your business.', 0]] }],
  aicheck: ['spot', { n: 2, ask: 'An AI tool summarised this receipt. Two of its sentences are wrong. Tap them.', src: '<div class="stage out">Rice, 2 bags: 30\nOil, 1 bottle: 12\nSoap, 4 bars: 8\nTotal: 50</div>', parts: [['There are three kinds of item.', 0], ['The rice cost 30.', 0], ['The total is 48.', 1, '30 + 12 + 8 is 50. AI often slips on sums.'], ['Four bars of soap were bought.', 0], ['The shop gave a 10% discount.', 1, 'The receipt never says that. The AI made it up.']] }],
  prompt: ['fill', { id: 'prompt', ask: 'Give the AI a proper job. Fill in the five parts, then copy it into any AI tool.', f: [['role', 'Who should it act as?', 'a patient customer service lead'], ['task', 'What should it do?', 'write a reply to a customer whose order is late'], ['ctx', 'What does it need to know?', 'the order is three days late because of the rain'], ['form', 'How should it look?', 'under 80 words, friendly, no excuses'], ['chk', 'What must it not do?', 'promise a refund']], out: v => `Act as ${v.role}. Your task: ${v.task}. Background: ${v.ctx}. Format: ${v.form}. Do not ${v.chk}. If something is missing, ask me before you answer.` }],
  headline: ['fill', { id: 'headline', ask: 'Describe something you could sell, in one plain sentence.', f: [['get', 'What they get', 'a 12-week exam timetable that fits on one page'], ['who', 'Who it is for', 'final-year students'], ['proof', 'Why believe you', 'I used it to pass seven subjects']], out: v => `For ${v.who}: ${v.get}. ${v.proof.charAt(0).toUpperCase() + v.proof.slice(1)}.` }],
  flow: ['order', { ask: 'A shop gets 40 messages a day. Order the automation that helps.', items: ['A customer sends a message', 'AI decides what kind of message it is', 'AI drafts a reply', 'A person approves it', 'The reply is sent and saved to a sheet'] }],
  ship: ['order', { ask: 'You have an app idea. Order a sensible first week.', items: ['Write who it is for and the one thing it does', 'Ask AI to build only that one thing', 'Test it yourself and break it', 'Put it online with a link', 'Watch three people use it'] }],
  code: ['order', { ask: 'Put this small program in order so it adds up a bill.', items: ['prices = [30, 12, 8]', 'total = 0', 'for price in prices:', '&nbsp;&nbsp;&nbsp;&nbsp;total = total + price', 'print(total)'] }],
  ticket: ['order', { ask: 'A customer says “the internet is down.” Order your questions.', items: ['Is it one device or all of them?', 'Are the lights on the router normal?', 'Can you open the router’s own page?', 'Does a phone on mobile data work?', 'Call the provider with what you found'] }],
  inbox: ['order', { ask: 'It is 9 a.m. and your client has five messages. Which do you handle first?', items: ['Their 10 a.m. meeting link is broken', 'A customer is waiting for a refund', 'A supplier needs an answer today', 'A newsletter draft for Friday', 'A sales email from a stranger'] }]
};
