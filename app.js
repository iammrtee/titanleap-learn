{ // TitanLeap Learn: pages, progress, saving
const $ = (s, r = document) => r.querySelector(s), app = $('#app'), home = $('#home');
const P = Object.setPrototypeOf(Object.fromEntries(PATHS.map(p => [p.id, p])), null);

/* ── Lessons written by TitanLeap: motion design and the ways to earn ── */
CLIENTS[1].v = ['upwork5'];
const L = Object.create(null); LESSONS.forEach(l => L[l.id] = l);
const SETS = { hire: ['Get hired', HIRED], client: ['Get clients', CLIENTS], grow: ['Grow a business', GROW], safe: ['Stay safe', [SAFE]] };
for (const [k, [, a]] of Object.entries(SETS)) a.forEach((l, i) => { l.id = `${k}-${i + 1}`; L[l.id] = l; });
const siblings = id => id.startsWith('a1-') ? LESSONS.filter(l => l.id.split('-')[1] === id.split('-')[1]) : SETS[id.split('-')[0]][1];

/* ── Path sums ── */
const stages = p => p.s.map(([t, vids, make, ai, more], i) => ({ i, k: `${p.id}-${i}`, t, make, ai, vids: p.own ? [] : vids, more: more || [], own: p.own ? LESSONS.filter(l => +l.id.split('-')[1] === vids) : [] }));
const mins = p => stages(p).reduce((a, s) => a + s.vids.reduce((b, v) => b + (V[v][4] || V[v][6] || 240), 0) + s.own.reduce((b, l) => b + l.m, 0), 0);
const weeks = (p, h) => Math.max(p.min || 1, Math.ceil((mins(p) * 1.5 + p.s.length * 150) / 60 / h));
const wks = n => n === 1 ? '1 week' : n + ' weeks';
const tm = m => m < 60 ? m + ' min' : '~' + Math.round(m / 60) + ' h';
const hrs = m => m < 60 ? `${m} min` : `${Math.round(m / 60)} hours`;
const vlen = (m, all) => !m ? 'Playlist' + (all ? `, about ${Math.round(all / 60)} h` : '') : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? m % 60 + ' min' : ''}`.trim();
const gb = p => Math.max(1, Math.round(mins(p) / 60 * .3));
const dev = p => p.dev === 'phone' ? 'Phone is enough' : p.dev === 1 ? 'Laptop needed' : `Laptop from stage ${p.dev}`;
const doneN = p => stages(p).filter(s => st.work[s.k]).length;
const nextS = p => stages(p).find(s => !st.work[s.k]);
const vurl = v => V[v][0].startsWith('PL') ? `https://www.youtube.com/playlist?list=${V[v][0]}` : `https://www.youtube.com/watch?v=${V[v][0]}`;

/* ── Saved progress: this browser always, plus the learner’s private record when signed in ── */
const LS = 'titanleap-learn-v1', blank = () => ({ done: {}, work: {}, draft: {}, fill: {}, days: {}, seen: {}, plan: null, name: '', asked: 0 });
let st = blank(); try { st = { ...st, ...JSON.parse(localStorage.getItem(LS) || '{}') }; } catch {}
{ // saved data can be damaged: keep what is usable
  const ob = x => x && typeof x === 'object' && !Array.isArray(x); for (const k of ['done', 'work', 'draft', 'fill', 'days', 'seen']) if (!ob(st[k])) st[k] = {};
  for (const k of ['work', 'draft']) for (const i in st[k]) if (!ob(st[k][i])) delete st[k][i]; if (!ob(st.plan) || !P[st.plan.id]) st.plan = null; else if (!(st.plan.h > 0)) st.plan.h = 5; if (typeof st.name !== 'string') st.name = '';
}
let kept = true, mine = null, tmr, busy = false, again = false, videos = {}, db = null, owner = false, sample = null, dl = null; const aiReady = [];
async function push() { if (!mine) return; if (busy) { again = true; return; } busy = true; try { await mine.set(JSON.parse(JSON.stringify(st))); } catch {} busy = false; if (again) { again = false; push(); } }
function save() { try { localStorage.setItem(LS, JSON.stringify(st)); kept = true; } catch { kept = false; } clearTimeout(tmr); tmr = setTimeout(push, 900); return kept || !!mine; }
const NOSAVE = 'This browser can’t save your work. Copy it somewhere safe.';
const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const S = {
  get st() { return st; }, save,
  onAI(f) { sample ? f() : aiReady.push(f); },
  async ask(msgs, on) { const r = await sample(msgs, { cache: false, onText: ({ text }) => on(text) }); on(r.text); return r.text; },
  err: e => e?.code === 'rate_limited' ? 'The tutor is busy. Try again in a minute.' : e?.code === 'not_granted' ? 'The tutor needs your permission to answer.' : 'No answer came back. Try again.'
};

/* ── Cover art ── */
const covers = {
  start: `<path fill="#F5C518" d="M0 0h480v300H0z"/><path fill="#190D3E" d="M110 50h260v170H110z"/><path fill="#6B21E8" d="M122 62h236v146H122z"/><path fill="#fff" d="M146 92h120v12H146zM146 116h170v12H146zM146 140h90v12h-90z"/><path fill="#F5C518" d="M250 146h8v26h-8z"/><path fill="#CCB6F5" d="M84 226h312l24 34H60z"/><path fill="#190D3E" d="M100 234h280l4 7H96zM92 246h296l4 7H88z"/>`,
  auto: `<path fill="#190D3E" d="M0 0h480v300H0z"/><path fill="none" stroke="#8E54F2" stroke-width="6" d="M120 90h70c40 0 20 60 60 60h40c40 0 20-64 70-64h30M290 150c40 0 20 64 70 64h30"/><rect x="42" y="52" width="86" height="76" rx="16" fill="#CCB6F5"/><path fill="#190D3E" d="M62 76h46v30H62z"/><path fill="none" stroke="#CCB6F5" stroke-width="4" d="M62 78l23 16 23-16"/><rect x="212" y="106" width="92" height="88" rx="18" fill="#F5C518"/><path fill="#190D3E" d="M258 120q5 27 30 30q-25 4-30 30q-4-26-30-30q26-3 30-30z"/><rect x="362" y="46" width="80" height="76" rx="16" fill="#6B21E8"/><path fill="#fff" d="M380 66h44v8h-44zM380 80h44v8h-44zM380 94h28v8h-28z"/><rect x="362" y="176" width="80" height="76" rx="16" fill="#8E54F2"/><path fill="none" stroke="#fff" stroke-width="8" d="M384 214l14 14 24-26"/>`,
  data: `<path fill="#6B21E8" d="M0 0h480v300H0z"/><path fill="#5518C2" d="M0 240h480v60H0z"/><path fill="#8E54F2" d="M70 176h54v64H70zM146 146h54v94h-54zM222 162h54v78h-54z"/><path fill="#CCB6F5" d="M298 112h54v128h-54z"/><path fill="#F5C518" d="M374 62h54v178h-54z"/><path fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round" d="M97 140l76-36 76 22 76-58 76-36"/><g fill="#fff"><circle cx="97" cy="140" r="9"/><circle cx="173" cy="104" r="9"/><circle cx="249" cy="126" r="9"/><circle cx="325" cy="68" r="9"/><circle cx="401" cy="32" r="11"/></g>`,
  cyber: `<path fill="#2C1662" d="M0 0h480v300H0z"/><g fill="none" stroke="#4A2A9A" stroke-width="16"><circle cx="240" cy="150" r="130"/><circle cx="240" cy="150" r="190"/></g><path fill="#8E54F2" d="M240 40l92 32v70c0 62-40 100-92 122-52-22-92-60-92-122V72z"/><path fill="#6B21E8" d="M240 40l92 32v70c0 62-40 100-92 122z"/><path fill="none" stroke="#F7F3FF" stroke-width="12" d="M212 138v-20a28 28 0 0 1 56 0v20"/><rect x="196" y="136" width="88" height="68" rx="10" fill="#F5C518"/><circle cx="240" cy="164" r="9" fill="#190D3E"/><path fill="#190D3E" d="M236 166h8v22h-8z"/>`,
  cloud: `<path fill="#CCB6F5" d="M0 0h480v300H0z"/><path fill="#fff" d="M130 170a50 50 0 0 1 10-98 78 78 0 0 1 146-20 60 60 0 0 1 74 58 32 32 0 0 1-6 60z"/><path fill="#6B21E8" d="M130 200h220v34H130zM130 242h220v34H130z"/><g fill="#F5C518"><circle cx="152" cy="217" r="7"/><circle cx="152" cy="259" r="7"/></g><path fill="#CCB6F5" d="M250 212h80v10h-80zM250 254h80v10h-80z"/><path fill="none" stroke="#190D3E" stroke-width="7" d="M220 200v-60M206 156l14-16 14 16M264 134v58M250 178l14 16 14-16"/>`,
  python: `<path fill="#F5C518" d="M0 0h480v300H0z"/><rect x="50" y="36" width="380" height="228" rx="14" fill="#190D3E"/><g fill="#8E54F2"><circle cx="74" cy="58" r="6"/><circle cx="94" cy="58" r="6"/></g><g><path fill="#CCB6F5" d="M78 88h54v13H78z"/><path fill="#F5C518" d="M142 88h90v13h-90z"/><path fill="#8E54F2" d="M106 116h40v13h-40z"/><path fill="#fff" d="M156 116h112v13H156z"/><path fill="#8E54F2" d="M134 144h62v13h-62z"/><path fill="#F5C518" d="M206 144h54v13h-54z"/><path fill="#fff" d="M134 172h128v13H134z"/><path fill="#CCB6F5" d="M78 200h48v13H78z"/><path fill="#fff" d="M136 200h70v13h-70zM78 228h16v13H78z"/></g><g stroke="#8E54F2" stroke-width="3"><path d="M310 108l70 30M310 108l70 82M310 168l70-30M310 168l70 22M310 226l70-88M310 226l70-36"/></g><g fill="#F5C518"><circle cx="310" cy="108" r="12"/><circle cx="310" cy="168" r="12"/><circle cx="310" cy="226" r="12"/></g><g fill="#fff"><circle cx="380" cy="138" r="13"/><circle cx="380" cy="190" r="13"/></g>`,
  mkt: `<path fill="#6B21E8" d="M0 0h480v300H0z"/><path fill="#7A33EE" d="M250 40l230-40v300l-230-60z"/><path fill="#F5C518" d="M120 112l150-66v188l-150-66z"/><path fill="#D9A400" d="M120 140l150 0v94l-150-66z"/><path fill="#fff" d="M74 112h46v56H74a28 28 0 0 1 0-56z"/><path fill="#190D3E" d="M112 168h40l18 70h-38z"/><ellipse cx="270" cy="140" rx="24" ry="94" fill="#190D3E"/><circle cx="270" cy="140" r="17" fill="#8E54F2"/><g fill="#fff"><path d="M340 62h90v44h-56l-16 15v-15h-18z"/><path d="M356 168h80v40h-50l-14 13v-13h-16z" opacity=".75"/></g><path fill="#6B21E8" d="M382 98c-14-10-18-15-18-20 0-8 12-10 18-2 6-8 18-6 18 2 0 5-4 10-18 20z"/>`,
  va: `<path fill="#CCB6F5" d="M0 0h480v300H0z"/><rect x="62" y="48" width="210" height="204" rx="14" fill="#fff"/><path fill="#6B21E8" d="M62 62a14 14 0 0 1 14-14h182a14 14 0 0 1 14 14v34H62z"/>${Array.from({ length: 12 }, (_, i) => `<rect x="${80 + i % 4 * 46}" y="${114 + (i / 4 | 0) * 42}" width="34" height="30" rx="5" fill="${i === 6 ? '#F5C518' : i % 5 === 1 ? '#CCB6F5' : '#F1EAFF'}"/>`).join('')}<path fill="#190D3E" d="M300 116h140v96H300z"/><path fill="#8E54F2" d="M300 116l70 56 70-56z"/><circle cx="436" cy="114" r="22" fill="#F5C518"/><path fill="none" stroke="#190D3E" stroke-width="5" d="M426 114l8 8 13-15"/>`,
  sell: `<path fill="#190D3E" d="M0 0h480v300H0z"/><path fill="#CCB6F5" d="M96 70h122v176H96z"/><path fill="#F7F3FF" d="M106 60h122v176H106z"/><path fill="#6B21E8" d="M124 84h86v12h-86zM124 104h60v12h-60z"/><path fill="#CCB6F5" d="M124 134h86v8h-86zM124 150h86v8h-86zM124 166h70v8h-70z"/><path fill="#F5C518" d="M250 104l76-44h94v94l-76 88a16 16 0 0 1-22 0l-74-78a16 16 0 0 1 2-60z"/><circle cx="386" cy="92" r="13" fill="#190D3E"/><path fill="none" stroke="#190D3E" stroke-width="10" stroke-linecap="round" d="M290 150l50 46M316 128l40 40"/>`,
  struct: `<path fill="#F5C518" d="M0 0h480v300H0z"/><path fill="#D9A400" d="M0 252h480v48H0z"/><path fill="#190D3E" d="M96 60h288v20H96zM96 146h288v20H96zM104 80h20v172h-20zM230 80h20v172h-20zM356 80h20v172h-20z"/><path fill="#6B21E8" d="M84 244h60v22H84zM210 244h60v22h-60zM336 244h60v22h-60z"/><path fill="none" stroke="#6B21E8" stroke-width="5" stroke-dasharray="9 7" d="M124 166q53 30 106 0M250 166q53 30 106 0"/><path fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" d="M177 18v32m-9-10l9 10 9-10M303 18v32m-9-10l9 10 9-10"/>`,
  cad: `<path fill="#6B21E8" d="M0 0h480v300H0z"/><path stroke="#8E54F2" stroke-width="1.5" d="${Array.from({ length: 11 }, (_, i) => `M${40 + i * 40} 0v300`).join('')}${Array.from({ length: 7 }, (_, i) => `M0 ${30 + i * 40}h480`).join('')}"/><path fill="none" stroke="#fff" stroke-width="9" d="M96 236H60V64h210v172H146M170 64v70M170 184v52M60 150h36M146 150h24"/><path fill="none" stroke="#CCB6F5" stroke-width="3" d="M96 236v-50a50 50 0 0 1 50 50M170 134h50a50 50 0 0 1-50 50"/><path stroke="#F5C518" stroke-width="3" d="M60 38h210M60 30v16M270 30v16"/><path fill="#F5C518" d="M330 150l60-34 60 34-60 34z"/><path fill="#F7F3FF" d="M330 150l60 34v72l-60-34z"/><path fill="#CCB6F5" d="M450 150l-60 34v72l60-34z"/><path fill="#190D3E" d="M350 190l20 11v43l-20-11zM410 202l22-12v24l-22 12z"/>`,
  motion: `<path fill="#6B21E8" d="M0 0h480v300H0z"/><circle cx="240" cy="210" r="150" fill="#7D38F0"/><path fill="#190D3E" d="M0 240h480v60H0z"/>${Array.from({ length: 15 }, (_, i) => { const p = i / 14, x = 60 + 340 * p, y = 214 - 4 * 160 * p * (1 - p); return `<circle cx="${x}" cy="${y}" r="${i === 14 ? 0 : 6}" fill="#F5C518" opacity="${.25 + p * .5}"/>`; }).join('')}<circle cx="400" cy="206" r="34" fill="#F5C518"/><path fill="#D9A400" d="M383 235a34 34 0 0 0 47-46a41 41 0 0 1-47 46z"/>`,
  video: `<path fill="#CCB6F5" d="M0 0h480v300H0z"/><path fill="#190D3E" d="M0 150h480v150H0z"/><path fill="#6B21E8" d="M20 170h150v46H20z"/><path fill="#F5C518" d="M176 170h96v46h-96z"/><path fill="#F7F3FF" d="M278 170h182v46H278z"/>${Array.from({ length: 44 }, (_, i) => { const h = 6 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * .6)) * 34; return `<path stroke="#8E54F2" stroke-width="5" stroke-linecap="round" d="M${25 + i * 10} ${254 - h / 2}v${h}"/>`; }).join('')}<path fill="#190D3E" d="M150 24h180v104H150z"/><path fill="#F5C518" d="M222 50l48 27-48 27z"/><path fill="#fff" d="M271 138h6v150h-6z"/><path fill="#fff" d="M262 134h24v14l-12 12-12-12z"/>`,
  web: `<path fill="#F5C518" d="M0 0h480v300H0z"/><path fill="#190D3E" d="M60 44h360v256H60z"/><path fill="#F7F3FF" d="M66 74h348v226H66z"/><circle cx="80" cy="59" r="5" fill="#F5C518"/><circle cx="96" cy="59" r="5" fill="#8E54F2"/><path fill="#190D3E" d="M90 100h140v18H90zM90 126h104v18H90z"/><path fill="#CCB6F5" d="M90 158h132v8H90zM90 174h110v8H90z"/><path fill="#6B21E8" d="M90 198h84v26H90zM252 100h138v124H252z"/><path fill="#F5C518" d="M252 224l50-60 34 34 22-20 32 46z"/><circle cx="360" cy="130" r="13" fill="#F7F3FF"/><path fill="#CCB6F5" d="M90 248h92v52H90zM194 248h92v52h-92zM298 248h92v52h-92z"/>`,
  webai: `<path fill="#F1EAFF" d="M0 0h480v300H0z"/><path fill="none" stroke="#6B21E8" stroke-width="4" d="M150 130h42M302 170h42"/>${[[42, 50, '#6B21E8'], [192, 80, '#190D3E'], [344, 40, '#F5C518']].map(([x, y, c], i) => `<rect x="${x}" y="${y}" width="108" height="190" rx="14" fill="${c}"/><path fill="${i === 2 ? '#190D3E' : '#fff'}" d="M${x + 14} ${y + 24}h60v10h-60z"/><path fill="${i === 2 ? '#D9A400' : '#ffffff40'}" d="M${x + 14} ${y + 46}h80v${i === 1 ? 72 : 44}h-80zM${x + 14} ${y + 128}h80v10h-80z"/><rect x="${x + 14}" y="${y + 150}" width="80" height="24" rx="6" fill="${i === 0 ? '#F5C518' : i === 1 ? '#8E54F2' : '#190D3E'}"/>`).join('')}<path fill="#190D3E" stroke="#fff" stroke-width="3" d="M116 206l34 12-15 6-6 15z"/>`,
  design: `<path fill="#6B21E8" d="M0 0h240v300H0z"/><path fill="#F5C518" d="M240 0h240v300H240z"/><text x="28" y="196" font-family="Archivo,sans-serif" font-weight="900" font-size="150" fill="#fff" letter-spacing="-8">Aa</text><g fill="none" stroke="#190D3E" opacity=".45"><circle cx="360" cy="150" r="96"/><circle cx="360" cy="150" r="60"/><path d="M264 30v240M456 30v240M360 20v260M246 150h228"/></g><path fill="#190D3E" d="M360 54a96 96 0 0 1 96 96h-36a60 60 0 0 0-60-60zM264 150h36a60 60 0 0 0 60 60v36a96 96 0 0 1-96-96z"/><circle cx="360" cy="150" r="26" fill="#fff"/>`,
  aiwork: `<path fill="#190D3E" d="M0 0h480v300H0z"/>${[[0, 0, '#2C1662'], [1, 0, '#6B21E8'], [2, 0, '#2C1662'], [3, 0, '#4A2A9A'], [0, 1, '#4A2A9A'], [1, 1, '#2C1662'], [2, 1, '#F5C518'], [3, 1, '#2C1662']].map(([x, y, c]) => { const X = 28 + x * 108, Y = 34 + y * 120, on = c === '#F5C518'; return `<rect x="${X}" y="${Y}" width="100" height="112" rx="10" fill="${c}"/><path fill="${on ? '#190D3E' : '#8E54F2'}" d="M${X + 50} ${Y + 22}q5 29 34 34q-29 5-34 34q-5-29-34-34q29-5 34-34z" opacity="${on ? 1 : .55}"/>`; }).join('')}<path fill="none" stroke="#fff" stroke-width="4" d="M238 148h112v124H238z"/><path fill="#fff" stroke="#190D3E" stroke-width="3" d="M330 238l46 17-20 8-8 21z"/>`,
};
const cov = (id, cls = 'cov') => `<svg class="${cls}" viewBox="0 0 480 300" aria-hidden="true">${covers[id]}</svg>`;
const tick = d => `<span class="tk${d ? ' d' : ''}"><svg viewBox="0 0 16 16"><path d="M2.5 8.5l3.7 3.7L13.5 4"/></svg></span>`;
const play = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#F5C518"/><path fill="#190D3E" d="M15 11l15 9-15 9z"/></svg>';
const safe = u => /^https:\/\/[^\s"'<>]+$/i.test(u || '') ? u : '';
const card = p => `<a class="card" href="#path-${p.id}">${cov(p.id)}<h3>${p.t}</h3><p class="st">${doneN(p) ? `${doneN(p)} of ${p.s.length} projects done` : `About ${hrs(mins(p))} of ${p.own ? 'lessons' : 'video'}. ${dev(p)}`}</p></a>`;
// Videos play inside the page. claude.ai blocks embedded players, so there (and only there) they open on YouTube.
let EMBED = !/claude/i.test(location.hostname) && location.protocol.startsWith('http');
const player = (id, t, by, m, pic) => `<div class="ply" data-id="${id}" data-t="${esc(t)}"><button type="button" aria-label="Play ${esc(t)}"><img src="https://i.ytimg.com/vi/${pic || id}/hqdefault.jpg" alt="" loading="lazy">${play}</button></div>`;
const vitem = (id, url, t, small, foot, pic) => EMBED && id ? `<li class="em">${player(id, t, '', 0, pic)}<div class="cap"><span><b>${t}</b><small>${small} <a href="${url}" target="_blank" rel="noopener">Open on YouTube</a></small></span>${foot}</div></li>` : `<li><a class="pl1" href="${url}" target="_blank" rel="noopener">${play}<span><b>${t}</b><small>${small}</small></span></a>${foot}</li>`;
const vrow = v => { const [id, t, by, , m, pic, all] = V[v]; return vitem(id, vurl(v), t, `${by}. ${vlen(m, all)}.`, `<label class="sw"><input type="checkbox" id="w-${v}" data-w="${v}"${st.seen[v] ? ' checked' : ''}>Watched</label>`, pic); };
document.addEventListener('click', e => { const b = e.target.closest('.ply button'); if (!b) return; const p = b.parentElement, id = p.dataset.id;
  document.querySelectorAll('.ply iframe').forEach(f => { const o = f.parentElement; o.innerHTML = o.dataset.back; });
  p.dataset.back = p.innerHTML; const f = document.createElement('iframe'); f.title = p.dataset.t; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.src = 'https://www.youtube-nocookie.com/embed/' + (id.startsWith('PL') ? `videoseries?list=${id}&` : id + '?') + 'autoplay=1&rel=0&playsinline=1'; p.replaceChildren(f); f.focus(); st.days[today()] = 1; save(); });
document.addEventListener('securitypolicyviolation', e => { if (EMBED && /frame|child/.test(e.effectiveDirective)) { EMBED = false; route(true); } });
const lrow = (ls, cur) => `<ul class="ls">${ls.map(l => `<li><a href="#lesson-${l.id}"${l.id === cur ? ' aria-current="page"' : ''}>${tick(st.done[l.id])}<span class="tt">${l.t}</span><span class="mn">${l.m} min</span></a></li>`).join('')}</ul>`;
document.addEventListener('change', e => { const v = e.target.dataset?.w; if (!v) return; if (e.target.checked) { st.seen[v] = 1; st.days[today()] = 1; } else delete st.seen[v]; save(); });

/* ── Find my path ── */
const Q = [
  ['Which sounds most like you?', [['I like numbers and patterns', 'num'], ['I like solving puzzles', 'puz'], ['I like building things', 'bui'], ['I like talking and selling', 'tal'], ['I like making things look good', 'des'], ['I’m organised and helpful', 'org'], ['I’m not sure yet', 'any']]],
  ['What will you learn on?', [['A phone for now', 'phone'], ['A laptop or computer', 'laptop']]],
  ['How much time each week?', [['About 3 hours', 3], ['About 5 hours', 5], ['10 hours or more', 10]]]
];
const PICK = { // [path, other option]
  phone: { num: ['aiwork', 'start'], puz: ['cyber', 'aiwork'], bui: ['aiwork', 'sell'], tal: ['sell', 'mkt'], des: ['video', 'design'], org: ['va', 'aiwork'], any: ['aiwork', 'start'] },
  laptop: { num: ['data', 'python'], puz: ['cyber', 'cloud'], bui: ['webai', 'cad'], tal: ['mkt', 'auto'], des: ['design', 'video'], org: ['va', 'auto'], any: ['start', 'aiwork'] }
};
const WHY = { num: 'You like numbers', puz: 'You like puzzles', bui: 'You like building', tal: 'You like people', des: 'You have an eye for design', org: 'You keep things in order', any: 'You’re still deciding' };
const big = heroLeap($('#hs')), small = heroLeap($('#as')), leap = { set(g, l) { big.set(g, l); small.set(g, l); } }; let an = [];
const TAG = { num: 'Numbers', puz: 'Puzzles', bui: 'Building', tal: 'People', des: 'Design', org: 'Order', any: 'Curious', phone: 'Phone', laptop: 'Laptop', 3: '3 h a week', 5: '5 h a week', 10: '10 h a week' };
function finder(focus) {
  const f = $('#fnd'), n = an.length, dots = `<div class="dots" aria-hidden="true">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
  if (n < 3) { f.innerHTML = `<h2 id="askt">Find my path</h2>${dots}<p class="qn" tabindex="-1"><span class="vh">Question ${n + 1} of 3. </span>${Q[n][0]}</p><div class="q">${Q[n][1].map((o, i) => `<button type="button" data-o="${i}">${o[0]}</button>`).join('')}</div><div class="ft">${n ? '<button type="button" class="tx" data-b>Back</button>' : '<span></span>'}<button type="button" class="tx" data-x>Skip, just look around</button></div>`; leap.set('Your goal', an.map(x => TAG[x])); }
  else { const [a, b] = PICK[an[1]][an[0]].map(i => P[i]), d = new Date(); d.setDate(d.getDate() + 7 * weeks(a, an[2])); leap.set(a.t, an.map(x => TAG[x]));
    const note = an[1] === 'phone' && a.dev !== 'phone' ? ` You can begin on your phone. From stage ${a.dev} you need a laptop, so plan those days at a hub or borrow one.` : an[1] === 'phone' && an[0] === 'num' ? ' Data work needs a laptop, so this gets you started on your phone.' : an[1] === 'phone' && an[0] === 'bui' ? ' Building apps needs a laptop, so this gets you started on your phone.' : '';
    f.innerHTML = `<h2 class="qn" id="askt" style="margin:0" tabindex="-1">Your path</h2>${dots}<div class="res">${cov(a.id, '')}<div><h3>${a.t}</h3><p>${a.s.length} stages</p></div></div><p class="why">${WHY[an[0]]}. At ${an[2]} hours a week you could finish around ${d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}.${note}</p><button type="button" class="btn gold" data-go="${a.id}" style="width:100%">Start this path</button><p style="margin-top:14px">Or try <a href="#path-${b.id}"><b>${b.t}</b></a>.</p><button type="button" class="tx" data-r>Start again</button>`; }
  if (focus) f.querySelector('.qn').focus({ preventScroll: true });
}
$('#fnd').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.go) { st.plan = { id: b.dataset.go, h: an[2], at: Date.now() }; save(); ask.close(); location.hash = 'path-' + b.dataset.go; return; } if ('x' in b.dataset) return ask.close(); if ('b' in b.dataset) an.pop(); else if ('r' in b.dataset) an = []; else an.push(Q[an.length][1][b.dataset.o][1]); finder(true); };
finder();
// The questions open by themselves once, on a first visit to the home page. After that, only when asked for.
const ask = $('#ask'), openAsk = () => { if (ask.open) return; if (an.length === 3) an = []; st.asked = 1; save(); finder(); ask.showModal(); $('#fnd .qn').focus({ preventScroll: true }); };
$('#askx').onclick = () => ask.close(); ask.onclick = e => { if (e.target === ask) ask.close(); }; ask.addEventListener('close', () => { if (view !== 'home') return; drawHome(); $('#cta .btn').focus({ preventScroll: true }); });
document.addEventListener('click', e => { if (e.target.closest('[data-ask]')) { e.preventDefault(); openAsk(); } });
setTimeout(() => { if (view === 'home' && !st.asked && !st.plan && !Object.keys(st.work).length && scrollY < 200) openAsk(); }, 1500);

/* ── Home ── */
$('#want').innerHTML = EARN.map((w, i) => `<li><button type="button" aria-pressed="${!i}">${w[0]}</button></li>`).join('');
$('#want').onclick = e => { const b = e.target.closest('button'); if (!b) return; [...$('#want').querySelectorAll('button')].forEach(x => x.setAttribute('aria-pressed', x === b)); wantCard(); };
const wantCard = () => $('#wantc').innerHTML = card(P[EARN[[...$('#want').querySelectorAll('button')].findIndex(b => b.getAttribute('aria-pressed') === 'true')][1]]);
// The line-up: a poster of teachers. Tap a name and it opens up with their video.
const STARS = [ // [name, handle, video, paths that use it, fact checked on YouTube on 26 December 2026]
  ['Andrej Karpathy', 'AndrejKarpathy', 'uselm', 'aiwork', 'How AI really works, from the inside'],
  ['Alex The Analyst', 'AlexTheAnalyst', 'alex', 'data', 'Data analysis, from zero to projects'],
  ['Grow with Google', 'growwithgoogle', 'gcyber', 'cyber', 'Your first step into cyber security'],
  ['freeCodeCamp', 'freecodecamp', 'python', 'python', 'Coding, for free, for everyone'],
  ['Tina Huang', 'TinaHuang1', 'vibe33', 'webai', 'Build an app by talking to AI'],
  ['Ahrefs', 'AhrefsCom', 'seo', 'mkt', 'Get found on Google']
];
let star = 0;
function lineup() {
  $('#line').innerHTML = STARS.map(([n, , v, p, say], i) => `<li class="${i === star ? 'on' : ''}"><button type="button" class="nm" data-s="${i}" aria-expanded="${i === star}">${n}</button>${i === star ? `<div class="pn"><ul class="vv">${vrow(v).replace(/<label class="sw">.*?<\/label>/, '')}</ul><div><p>${say}</p><a class="btn gold" href="#path-${p}">Learn this in ${P[p].t}</a></div></div>` : ''}</li>`).join('');
}
$('#line').onclick = e => { const b = e.target.closest('.nm'); if (!b) return; const i = +b.dataset.s; star = star === i ? -1 : i; lineup(); const nb = $(`#line [data-s="${i}"]`); nb.focus({ preventScroll: true }); if (star === i && nb.getBoundingClientRect().top < 70) nb.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); };
const hubPics = el => { if (!el || !HUB_PHOTOS.length) return; el.classList.add('ph'); el.innerHTML = HUB_PHOTOS.slice(0, 4).map(([s, a]) => `<img src="${s}" alt="${esc(a)}" loading="lazy">`).join(''); }; hubPics($('.hubb .hp'));
function drawHome() { lineup(); wantCard(); const p = st.plan && P[st.plan.id], n = p && nextS(p); if (p && an.length < 3) big.set(p.t, []);
  $('#cta').innerHTML = p ? `<a class="btn gold" href="${n ? `#path-${p.id}-${n.i + 1}` : '#earn'}">${n ? `Continue ${p.t}` : 'See ways to earn'}</a><a href="#paths">See all paths</a>` : '<button type="button" class="btn gold" data-ask>Find my path</button><a href="#paths">See all paths</a>'; }
function footer() { const p = st.plan && P[st.plan.id], b = $('#go2'); b.textContent = p ? 'Continue my path' : 'Find my path'; b.href = p ? '#plan' : '#home'; b.toggleAttribute('data-ask', !p); $('#ftc').hidden = view !== 'home'; }

/* ── All paths ── */
let fD = 'all', fQ = '';
function vPaths() {
  app.innerHTML = `<div class="w head"><h1 tabindex="-1">Paths</h1><div class="filt"><input class="in" id="q" type="search" placeholder="Search a skill, tool or job" aria-label="Search paths" value="${esc(fQ)}"><div class="tabs" id="tb">${[['all', 'All'], ['phone', 'Can start on a phone']].map(([k, n]) => `<button type="button" data-k="${k}" aria-pressed="${k === fD}">${n}</button>`).join('')}</div></div></div><div class="w" id="gr" style="padding-block:28px 90px"></div>`;
  const draw = () => { const q = fQ.toLowerCase().trim(), ok = p => (fD === 'all' || p.dev !== 1) && (!q || [p.t, p.out, p.role, p.sell, ...stages(p).flatMap(s => [s.t, s.make, ...[...s.vids, ...s.more].flatMap(v => V[v].slice(1, 3))])].join(' ').toLowerCase().includes(q)); $('#gr').innerHTML = Object.entries(GROUPS).map(([g, n]) => { const r = PATHS.filter(p => p.g === g && ok(p)); return r.length ? `<h2 class="ghead">${n}</h2><div class="g3">${r.map(card).join('')}</div>` : ''; }).join('') || '<p>Nothing matches that yet. Try “Excel”, “Canva” or “support”.</p>'; };
  $('#q').oninput = e => { fQ = e.target.value; draw(); };
  $('#tb').onclick = e => { const b = e.target.closest('button'); if (!b) return; fD = b.dataset.k; [...$('#tb').children].forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }; draw();
}

/* ── One path ── */
const ownBox = k => owner ? `<form class="own" data-v="${k}"><label for="v-${k}">Only you see this. Add your own video link to this stage</label><div class="row"><input class="in" id="v-${k}" type="url" placeholder="https://" value="${esc(videos[k] || '')}"><button class="btn">Save link</button></div><p role="status"></p></form>` : '';
const ytId = u => (/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/.exec(u) || [])[1];
const extra = k => safe(videos[k]) ? vitem(ytId(videos[k]), esc(videos[k]), 'Extra video from TitanLeap', 'Added for this stage.', '') : '';
document.addEventListener('submit', async e => { const f = e.target.closest('.own'); if (!f) return; e.preventDefault(); const u = f.querySelector('input').value.trim(), p = f.querySelector('p'); if (u && !safe(u)) { p.textContent = 'Use a full link that starts with https://'; return; } try { await db.doc('videos/' + f.dataset.v).set({ url: u }); videos[f.dataset.v] = u; p.textContent = u ? 'Saved. Learners will see it.' : 'Removed.'; } catch { p.textContent = 'That didn’t save. Try again.'; } });
const workForm = (k, make, own) => { const d = st.draft[k] || st.work[k] || {}; return `<section class="task"><h2>${own ? 'Portfolio piece' : 'Make this'}</h2><p>${make}</p><details class="sv"${st.work[k] || st.draft[k] ? ' open' : ''}><summary class="btn">I made it</summary><form class="wf" data-k="${k}"><label for="l-${k}">Link to your work</label><input class="in" id="l-${k}" name="link" type="url" placeholder="https://" value="${esc(d.link || '')}"><label for="n-${k}">What did you make, and what did you learn?</label><textarea id="n-${k}" name="note" rows="3">${esc(d.note || '')}</textarea><button class="btn">${st.work[k] ? 'Update my project' : 'Save my project'}</button><p role="status" style="margin-top:10px;font-weight:650">${st.work[k] ? 'Saved. This stage is done.' : ''}</p></form></details></section>`; };
document.addEventListener('input', e => { const f = e.target.closest('.wf'); if (f) { st.draft[f.dataset.k] = { link: f.link.value, note: f.note.value }; save(); } });
document.addEventListener('submit', e => { const f = e.target.closest('.wf'); if (!f) return; e.preventDefault(); const k = f.dataset.k, fresh = !st.work[k], link = f.link.value.trim(), note = f.note.value.trim(), s = f.querySelector('[role=status]'); if (!link && !note) return s.textContent = 'Add a link or a few words first.'; if (link && !safe(link)) return s.textContent = 'Use a full link that starts with https://'; st.work[k] = { link, note, at: Date.now() }; delete st.draft[k]; st.days[today()] = 1; s.textContent = save() ? 'Saved. This stage is done.' : NOSAVE; f.querySelector('.btn').textContent = 'Update my project';
  const dt = f.closest('.sg'); if (dt) { dt.querySelector('.tk').classList.add('d'); const p = P[k.slice(0, k.lastIndexOf('-'))]; if (fresh) { const v = document.createElement('div'); v.className = 'hop'; f.closest('.task').append(v); stair(v, p.s.length, doneN(p), doneN(p) - 1); v.scrollIntoView({ block: 'center', behavior: RM ? 'auto' : 'smooth' }); }
    const nn = nextS(p); if (nn && st.plan?.id === p.id) { $('#sp').textContent = `Go to stage ${nn.i + 1}`; const o = $('#stp'); if (o) stair(o, p.s.length, doneN(p)); }
    if (!nextS(p)) { const h = location.hash; setTimeout(() => { if (location.hash !== h) return; route(true); const r = $('#rec'), t = r.querySelector('h2'); t.tabIndex = -1; t.focus({ preventScroll: true }); r.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); }, RM || !fresh ? 0 : 2600); } else if (!fresh) { const nx = dt.nextElementSibling; if (nx?.classList.contains('sg') && !st.work[`${p.id}-${+k.slice(k.lastIndexOf('-') + 1) + 1}`]) nx.open = true; } } });
function vPath(arg) {
  const [id, at] = arg.split('-');
  const p = P[id]; if (!p) return vPaths(); const ss = stages(p), n = nextS(p), h = st.plan?.id === id ? st.plan.h : 5, onIt = st.plan?.id === id;
  app.innerHTML = `<div class="chead"><div class="w"><div><a class="bk" href="#paths">All paths</a><h1 tabindex="-1">${p.t}</h1><p>${p.out}</p><div class="row"><button type="button" class="btn gold" id="sp">${n ? (onIt ? `Go to stage ${n.i + 1}` : 'Make this my path') : 'See your record'}</button></div></div>${onIt ? '<div id="stp"></div>' : cov(id, '')}</div></div>
  <div class="w"><div class="facts"><div><b>About ${hrs(mins(p))}</b><span>${p.own ? 'of lessons' : 'of free video'}</span></div><div><b id="wk2">${wks(weeks(p, h))}</b><span id="wkh">at ${h} hours a week</span></div><div><b>${dev(p)}</b><span>${p.own ? 'After Effects is paid' : `about ${gb(p)} GB of data`}</span></div></div>
  ${p.note ? `<p class="note">${p.note}</p>` : ''}<h2 id="stg" style="margin:44px 0 24px">The path</h2>
  ${ss.map(s => `<details class="sg" id="s-${s.k}"${n && s.i === n.i ? ' open' : ''}><summary>${tick(st.work[s.k])}<span>${s.t}</span><small>Stage ${s.i + 1}${s.vids.length ? `<br>${tm(s.vids.reduce((a, v) => a + (V[v][4] || V[v][6] || 240), 0))}` : ''}</small></summary><div class="in2">${s.own.length ? lrow(s.own) : `<h4>${s.vids.length ? 'Watch' : 'No video this time. You’re ready to do it.'}</h4><ul class="vv">${s.vids.map(vrow).join('')}${extra(s.k)}</ul>`}${s.vids.some(v => V[v][4] > 120) ? `<p class="soft" style="margin-top:10px">Long video? Watch 30 minutes, try it, then go on.</p>` : ''}${workForm(s.k, s.make, p.own)}${s.ai ? `<p style="margin-top:18px"><b>Then question AI.</b> ${s.ai}</p>` : ''}${s.more.length ? `<details class="fold" style="margin-top:18px"><summary>Go deeper</summary><div><ul class="vv">${s.more.map(vrow).join('')}</ul></div></details>` : ''}${ownBox(s.k)}</div></details>`).join('')}
  ${n ? '' : `<section id="rec" style="margin-top:56px"><h2>Your record</h2><p class="note">It lists the projects you made. It isn’t an accredited qualification, so let the work do the talking.</p><label for="nm" style="display:block;margin:16px 0 6px;font-weight:700">Your name</label><input class="in" id="nm" maxlength="40" style="max-width:420px" value="${esc(st.name)}"><canvas class="cert" id="cert" width="1600" height="1130" role="img" aria-label="Record of completion"></canvas><button type="button" class="btn" id="cdl" hidden>Download it</button></section>`}
  <div style="margin-top:52px"><details class="fold" id="tst"><summary>Try it for three minutes</summary><div><div class="lab" id="lab" role="group" aria-label="Try it"></div></div></details>
  <details class="fold"><summary>What it can lead to</summary><div><p><b>Sell first:</b> ${p.sell}.</p><p><b>Roles:</b> ${p.role}.</p><p style="margin-top:8px">${p.ai}</p><p style="margin-top:12px"><a class="link" href="#earn">See ways to earn</a></p></div></details>
  <details class="fold"><summary>Change my weekly hours</summary><div><div class="tabs" id="hr" role="group" aria-label="Hours each week">${[3, 5, 10, 20].map(x => `<button type="button" data-h="${x}" aria-pressed="${x === h}">${x}</button>`).join('')}</div></div></details></div>
  ${chatBox()}<p class="soft" style="margin:48px 0 80px;font-size:16px">${p.own ? 'These lessons were written by TitanLeap.' : `Videos belong to their teachers, who aren’t connected to TitanLeap. Links checked ${CHECKED}. If one stops working, write to hello@titanleap.co.`}</p></div>`;
  if (onIt) stair($('#stp'), ss.length, doneN(p));
  const go = at && $(`#s-${id}-${at - 1}`); if (go) { document.querySelectorAll('.sg').forEach(d => d.open = d === go); requestAnimationFrame(() => go.scrollIntoView()); }
  LAB[TASTE[p.lab][0]]($('#lab'), TASTE[p.lab][1], S);
  $('#hr').onclick = e => { const b = e.target.closest('button'); if (!b) return; const x = +b.dataset.h; [...$('#hr').children].forEach(y => y.setAttribute('aria-pressed', y === b)); $('#wk2').textContent = wks(weeks(p, x)); $('#wkh').textContent = `at ${x} hours a week`; if (st.plan?.id === id) { st.plan.h = x; save(); } };
  $('#sp').onclick = () => { const n = nextS(p); if (n && !(st.plan?.id === id)) { st.plan = { id, h: +$('#hr [aria-pressed=true]').dataset.h, at: Date.now() }; save(); footer(); route(true); } if (n) $('#s-' + n.k).open = true; (n ? $('#s-' + n.k) : $('#rec')).scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); };
  const nm = $('#nm'); if (nm) { nm.oninput = () => { st.name = nm.value; save(); cert(p); }; cert(p); document.fonts?.ready.then(() => $('#cert') && cert(p)); const b = $('#cdl'); if (dl) b.hidden = false; b.onclick = () => $('#cert').toBlob(async x => { try { await dl.save({ filename: `TitanLeap ${p.t}.png`, data: x }); } catch { b.textContent = 'That didn’t download. Try again'; } }); }
  chat(`the path "${p.t}". Its stages are: ${ss.map(s => `${s.i + 1}. ${s.t} (project: ${s.make})`).join(' ')} The learner is on stage ${n ? n.i + 1 : ss.length}.`);
}
function cert(p) {
  const v = $('#cert'), x = v.getContext('2d'), F = (w, s) => x.font = `${w} ${s}px Archivo, sans-serif`, fit = (t, w, s, m) => { do F(w, s -= 2); while (x.measureText(t).width > m); };
  x.fillStyle = '#6B21E8'; x.fillRect(0, 0, 1600, 1130); x.fillStyle = '#7A33EE'; x.beginPath(); x.arc(1350, 1180, 520, 0, 7); x.fill();
  x.fillStyle = '#fff'; F(800, 40); x.fillText('TitanLeap Learn', 110, 140); F(500, 34); x.fillText('Record of completion', 110, 270);
  fit(st.name || 'Your name', 850, 118, 1380); x.fillText(st.name || 'Your name', 110, 390); F(500, 34); x.fillText('finished the path', 110, 470);
  x.fillStyle = '#F5C518'; fit(p.t, 800, 74, 1380); x.fillText(p.t, 110, 555); x.fillStyle = '#fff'; F(700, 34); x.fillText('with a project for every stage', 110, 650); F(500, 32);
  stages(p).forEach((s, i) => { x.fillStyle = '#F5C518'; x.beginPath(); x.arc(122, 694 + i * 50, 7, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillText(s.t, 150, 705 + i * 50); });
  const d = Math.max(...stages(p).map(s => st.work[s.k]?.at || 0)); F(500, 30); x.fillText(new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }), 110, 1050);
}

/* ── Tutor ── */
const chatBox = () => `<section class="chat" id="chat" hidden><h2>Ask the tutor</h2><p class="soft">An AI tutor that knows this page. It can be wrong, so test what it tells you.</p><div id="ms"></div><form id="cf"><input class="in" id="ci" aria-label="Your question" placeholder="What are you stuck on?" autocomplete="off"><button class="btn">Ask</button></form></section>`;
function chat(ctx) {
  const log = [], box = $('#chat'); S.onAI(() => { if (box.isConnected) box.hidden = false; });
  $('#cf').onsubmit = async e => { e.preventDefault(); const i = $('#ci'), q = i.value.trim(), ms = $('#ms'), b = $('#cf button'); if (!q || b.disabled) return; const put = (t, m) => { const d = document.createElement('div'); d.className = 'msg' + (m ? ' me' : ''); d.textContent = t; ms.append(d); return d; }; put(q, 1); i.value = ''; const d = put('Thinking…'); b.disabled = true; log.push({ role: 'user', content: q });
    try { const t = await S.ask([{ role: 'user', content: `You are a patient tutor on TitanLeap Learn, a free site for beginners. Context: ${ctx}\n\nAnswer in under 130 words of plain, simple English. Give concrete steps when they ask how. If they ask you to do the project for them, help them do it instead. Never promise income or a job. If you are not sure of a menu name or fact, say so. Plain text only, no markdown.` }, { role: 'assistant', content: 'Understood. What are you stuck on?' }, ...log.slice(-8)], x => d.textContent = x); log.push({ role: 'assistant', content: t }); } catch (er) { d.textContent = S.err(er); log.pop(); } b.disabled = false; };
}

/* ── Lesson ── */
function vLesson(id) {
  const l = L[id]; if (!l) return vPaths(); const a1 = id.startsWith('a1-'), w = +id.split('-')[1], sib = siblings(id), nx = sib[sib.indexOf(l) + 1], back = a1 ? ['#path-motion', 'Motion design'] : ['#earn', SETS[id.split('-')[0]][0]];
  app.innerHTML = `<div class="w lgrid"><article class="les"><a class="link" href="${back[0]}">${back[1]}</a><h1 tabindex="-1">${l.t}</h1><div class="tx">${l.p.map(p => `<p>${p}</p>`).join('')}</div>${l.tip ? `<p class="tip"><b>Worth knowing.</b> ${l.tip}</p>` : ''}
  <div class="lab" id="lab" role="group" aria-label="Try it"></div>${l.v ? `<h2>Watch</h2><ul class="vv">${l.v.map(vrow).join('')}</ul>` : ''}
  <h2>Check yourself</h2><div id="qz">${l.q.map((q, i) => `<fieldset data-i="${i}"><legend>${q[0]}</legend><div class="op">${q[1].map((o, j) => `<button type="button" data-j="${j}">${o}</button>`).join('')}</div><p class="why" aria-live="polite"></p></fieldset>`).join('')}</div>
  ${workForm('L-' + id, l.task, l.piece)}${chatBox()}<div class="fin"><button type="button" class="btn" id="fin">${st.done[id] ? 'Next' : 'Finish lesson'}</button><p id="fs" role="status"></p></div></article>
  <aside class="ln"><h3>${a1 ? P.motion.s[w - 1][0] : back[1]}</h3>${lrow(sib, id)}</aside></div>`;
  app.querySelector('.wf [role=status]').textContent = st.work['L-' + id] ? 'Saved to your work.' : '';
  LAB[l.lab[0]]($('#lab'), l.lab[1], S); const right = new Set();
  $('#qz').onclick = e => { const b = e.target.closest('button'); if (!b) return; const f = b.closest('fieldset'), i = +f.dataset.i, q = l.q[i]; if (right.has(i)) return; if (+b.dataset.j === q[2]) { right.add(i); f.querySelectorAll('.x').forEach(x => x.className = ''); b.className = 'y'; f.querySelector('.why').textContent = 'Right. ' + q[3]; } else { b.className = 'x'; f.querySelector('.why').textContent = 'Not that one. Try again.'; } };
  $('#fin').onclick = () => { if (!st.done[id]) { if (right.size < l.q.length) { $('#fs').textContent = 'Answer both questions first.'; $('#qz').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); return; } st.done[id] = Date.now(); st.days[today()] = 1; save(); } location.hash = nx ? 'lesson-' + nx.id : back[0].slice(1); };
  chat(`the lesson "${l.t}". Lesson text: ${l.p.join(' ')} Task: ${l.task}`);
}

/* ── Earn ── */
function vEarn() {
  app.innerHTML = `<div class="chead"><div class="w" style="grid-template-columns:minmax(0,1fr)"><div><h1 tabindex="-1">Ways to earn online</h1><p style="max-width:56ch">Learn a skill, finish an example, ask the right person.</p><a class="btn gold" href="#lesson-safe-1">First, learn to spot scams</a></div></div></div>
  <div class="w"><div class="rise">${['hire', 'client', 'grow'].map(k => `<div><h3>${SETS[k][0]}</h3>${lrow(SETS[k][1])}</div>`).join('')}</div></div>`;
}

/* ── Hub day ── */
function vHub() {
  const p = st.plan && P[st.plan.id], n = p && nextS(p), d = ['Set YouTube to 1080p and watch the hard part of your video, where you need to see the screen clearly', 'Ask one person at the hub to look at your work'];
  app.innerHTML = `<div class="chead"><div class="w"${HUB_PHOTOS.length ? '' : ' style="grid-template-columns:minmax(0,1fr)"'}><div><h1 tabindex="-1">Make a hub day count</h1><p style="max-width:56ch">${n ? `You’re on stage ${n.i + 1} of ${p.t}. Bring it with you.` : 'At home, watch at low quality and make notes. At the hub, do what needs power, a laptop and fast internet.'}</p><a class="btn gold" ${p ? '' : 'data-ask '}href="${n ? `#path-${p.id}-${n.i + 1}` : p ? '#path-' + p.id : '#home'}">${p ? 'Open my stage' : 'Find my path first'}</a></div>${HUB_PHOTOS.length ? `<figure class="hv"><video src="${HUB_VIDEO[0]}" poster="${HUB_VIDEO[1]}" width="720" height="900" muted loop playsinline preload="none"${RM ? '' : ' autoplay'} aria-label="Inside TitanLeap Hub: people working at laptops, the lights and AC, and a speed test at 160 Mbps"></video><button type="button" class="hvb">${RM ? 'Play' : 'Pause'}</button></figure>` : ''}</div></div>
  <div class="w"><div class="facts"><div><b>₦1,000</b><span>for the day</span></div><div><b>160 Mbps</b><span>on our test, 28 December. Data and light included</span></div><div><b>Free classes</b><span>in practical skills</span></div></div><p style="margin-top:24px">Want a day or a monthly plan? Write to <a class="link" href="mailto:hello@titanleap.co?subject=Hub%20day">hello@titanleap.co</a>.</p></div>
  <div class="w band"><div class="tl2" style="margin-top:0">${[['One hour', ['Download the software your next stage needs', 'Update your phone and apps', 'Save your project online so you can’t lose it', 'Send one application or one pitch']], ['Half a day', ['Do one project from start to finish', ...d, 'Save it to your plan before you leave']], ['A full day', ['Morning: watch and copy what the teacher does', 'Midday: build your own version without the video', 'Afternoon: question AI, then fix what it finds', 'Before you go: publish it and send it to three people']]].map(([t, a]) => `<div><h3>${t}</h3><ul>${a.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>
  <section class="shift" style="margin-bottom:0"><h2>Taking videos home</h2><p>If your YouTube app shows a Download button, use it at the hub and watch later without data. It isn’t offered for every video or in every country. Please don’t use other download sites: they break YouTube’s rules, take money from the teacher and often carry viruses.</p></section></div>`;
  const vd = app.querySelector('.hv video'), vb = app.querySelector('.hvb'); if (vd) { vd.muted = true; if (!RM) vd.play().catch(() => { vb.textContent = 'Play'; }); vd.onplay = () => vb.textContent = 'Pause'; vd.onpause = () => vb.textContent = 'Play'; vb.onclick = () => vd.paused ? vd.play() : vd.pause(); }
}

/* ── Teachers ── */
function vTeachers() {
  const m = {}; const used = new Set([...PATHS.flatMap(p => stages(p).flatMap(s => [...s.vids, ...s.more])), ...Object.values(L).flatMap(l => l.v || [])]);
  used.forEach(v => (m[V[v][3]] ??= []).push(v)); const nm = h => h === 'freecodecamp' ? 'freeCodeCamp' : V[m[h][0]][2];
  app.innerHTML = `<div class="w band"><h1 tabindex="-1">The teachers</h1><p class="lead2" style="margin-bottom:0">These people made the courses and gave them away. We only chose the order. They own their videos, and none of them is connected to TitanLeap or endorses it. If one helps you, subscribe to their channel.</p><ul class="tch">${Object.keys(m).sort((a, b) => nm(a).localeCompare(nm(b))).map(h => `<li><h3><a href="https://www.youtube.com/@${h}" target="_blank" rel="noopener">${nm(h)}</a></h3>${m[h].map(v => `<p class="soft"><a href="${vurl(v)}" target="_blank" rel="noopener">${V[v][1]}</a></p>`).join('')}</li>`).join('')}</ul><p class="note soft" style="margin-top:40px">Titles, teachers and lengths were checked on YouTube in December 2026. If you teach one of these and want it changed or removed, write to hello@titanleap.co.</p></div>`;
}

/* ── My plan ── */
function vPlan() {
  const p = st.plan && P[st.plan.id], n = p && nextS(p), W = Object.entries(st.work).sort((a, b) => b[1].at - a[1].at), act = PATHS.filter(x => doneN(x) || x === p), days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return `<div><i class="${st.days[today(d)] ? 'on' : ''}"></i>${d.toLocaleDateString(undefined, { weekday: 'short' })}</div>`; }).join('');
  const lab = k => { if (k.startsWith('L-')) return [L[k.slice(2)]?.t || 'Practice', '#lesson-' + k.slice(2)]; const i = k.lastIndexOf('-'), q = P[k.slice(0, i)]; return q ? [q.s[+k.slice(i + 1)]?.[0] || q.t, `#path-${q.id}-${+k.slice(i + 1) + 1}`] : ['Practice', '#paths']; };
  app.innerHTML = `<div class="now"><div class="w"><div><h1 tabindex="-1">My plan</h1><p>${n ? `${p.t}, stage ${n.i + 1}: ${n.t}.` : p ? `You finished ${p.t}. Now choose how to earn from it.` : 'Answer three questions and your path will wait for you here.'}</p><a class="btn gold"${p ? '' : ' data-ask'} href="${n ? `#path-${p.id}-${n.i + 1}` : p ? '#earn' : '#home'}">${n ? 'Continue' : p ? 'See ways to earn' : 'Find my path'}</a>${p ? '<button type="button" class="txb" data-ask>Choose again</button>' : ''}</div><div id="stp"></div></div></div>
  <div class="w band">${act.length ? `<h2>Your paths</h2><div class="pl">${act.map(c => `<a href="#path-${c.id}">${cov(c.id, '')}<div><h3>${c.t}</h3><div class="bar"><i style="width:${100 * doneN(c) / c.s.length}%"></i></div><p class="soft">${doneN(c)} of ${c.s.length} projects done</p></div></a>`).join('')}</div>` : ''}
  <h2 style="margin-top:${act.length ? 72 : 0}px">Your work</h2>${W.length ? `<ul class="wrk">${W.map(([k, w]) => { const [t, h] = lab(k); return `<li><h3>${t}</h3>${w.note ? `<p>${esc(w.note)}</p>` : ''}<div class="row" style="margin-top:12px">${safe(w.link) ? `<a class="link" href="${esc(w.link)}" target="_blank" rel="noopener">Open work</a>` : ''}<a class="link" href="${esc(h)}">Edit</a></div></li>`; }).join('')}</ul>` : '<p style="margin-top:14px">Every stage ends with something to make. Save it there and your portfolio builds up here.</p>'}<p class="soft" style="margin-top:56px;font-size:16px">${mine ? 'Saved to your account. Only you can see it.' : kept ? 'Saved in this browser only.' : NOSAVE}</p></div>`;
  stair($('#stp'), p ? p.s.length : 4, p ? doneN(p) : 0);
}

/* ── Router ── */
let view = ''; const VIEWS = { __proto__: null, paths: vPaths, path: vPath, lesson: vLesson, earn: vEarn, hub: vHub, teachers: vTeachers, plan: vPlan };
function route(soft) {
  const h = location.hash.slice(1) || 'home', [v, ...r] = h.split('-'), arg = r.join('-'), isHome = !VIEWS[v]; clearLoops(); view = isHome ? 'home' : v;
  home.hidden = !isHome; app.hidden = isHome; if (!isHome) $('#line').innerHTML = ''; if (isHome) { app.innerHTML = ''; drawHome(); } else VIEWS[v](arg); footer();
  const nav = { path: '#paths', lesson: arg.startsWith('a1-') ? '#paths' : '#earn' }[v] || '#' + v;
  document.querySelector('.top nav').classList.toggle('off', isHome);
  document.querySelectorAll('.top nav a').forEach(a => a.hash === nav ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const h1 = !isHome && app.querySelector('h1'); document.title = h1 ? `${h1.textContent}, TitanLeap Learn` : 'TitanLeap Learn';
  if (soft !== true) { scrollTo(0, 0); (isHome ? home : app).querySelector('h1')?.focus({ preventScroll: true }); }
}
document.addEventListener('click', e => { const c = e.target.closest('a.card'); if (!c) return; document.querySelectorAll('svg.cov').forEach(s => s.style.viewTransitionName = ''); c.querySelector('svg.cov').style.viewTransitionName = 'cover'; }, true);
// Back and Forward return to where you were on the page.
history.scrollRestoration = 'manual'; const pos = {}; let cur;
const mark = () => { const old = history.state?.k; cur = old || Date.now() + '-' + Math.random(); if (!old) history.replaceState({ k: cur }, ''); return old; };
mark(); addEventListener('scroll', () => { if (history.state?.k === cur) pos[cur] = scrollY; }, { passive: true });
addEventListener('hashchange', () => { ask.close(); const y = mark() ? pos[cur] : undefined, go = () => { route(); if (y !== undefined) { scrollTo(0, y); requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(0, y))); } };
  if (document.startViewTransition && !RM) { const t = document.startViewTransition(go); t.ready.catch(() => {}); t.finished.catch(() => {}); } else go(); }); route(true);

/* ── Account features: light up when available ── */
const use = async n => { try { return await window.claude?.use(n) || null; } catch { return null; } };
(async () => {
  use('sample').then(s => { if (!s) return; sample = s; aiReady.splice(0).forEach(f => f()); });
  use('downloads').then(d => { dl = d; const b = $('#cdl'); if (d && b) b.hidden = false; });
  const [d, user] = await Promise.all([use('db'), use('user')]); if (!d) return; db = d;
  try { owner = !!(await user?.isOwner()); } catch {}
  try { (await d.collection('videos').get()).docs.forEach(x => videos[x.id] = x.data().url); } catch {}
  try { const id = await user?.id(); if (id) { const doc = d.doc(`data/users/${id}/progress`), s = await doc.get(); if (!s.metadata?.fromCache || s.exists) { if (s.exists) { const o = s.data(); for (const k of ['done', 'work', 'draft', 'fill', 'days', 'seen']) st[k] = { ...o[k], ...st[k] }; st.name = st.name || o.name || ''; st.asked = st.asked || o.asked || 0; st.plan = st.plan || o.plan || null; } mine = doc; save(); } } } catch {}
  if (view === 'plan' || view === 'hub') route(true);
  if (view === 'path' && !app.contains(document.activeElement?.closest?.('input,textarea') || null)) { const y = scrollY; route(true); scrollTo(0, y); }
})();
}
