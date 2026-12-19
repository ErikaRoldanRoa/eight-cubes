/* Eight cubes: the board (the cube Ba unfolded, one door per face), the words in two languages,
   the two skins, the manual, and the pages behind the doors. */
import { STRINGS } from './strings.js';
import { faceElement, CORNERS } from './die.js';
import { cornerNumbers } from './corners.js';
import { FACES } from './cubes.js';
import { mountBuild, conwayEight } from './build.js';
import { mountEdges } from './edges.js';
import { mountCount } from './count.js';
import { mountCensus } from './census.js';
import { mountThirty } from './thirty.js';
import { mountInstall } from './install.js';

const root = document.documentElement;
let lang = root.lang === 'fr' ? 'fr' : 'en';
const raw = (key, x) => {
  const s = (STRINGS[lang][key] ?? STRINGS.en[key] ?? key);
  if (x === undefined) return s;
  if (typeof x === 'object') return s.replace(/\{(\w+)\}/g, (m, k) => (k in x ? x[k] : m));
  return s.replace('{x}', x);
};
/* Words may carry a little mathematics: G_W, and *n* for a variable. As text (for labels and
   titles) the marks go; as HTML, G_W is G with W below, and *n* is set in italics. */
const t = (key, x) => raw(key, x).replace(/G_W/g, 'G W').replace(/\*([^*]+)\*/g, '$1');
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const html = (key, x) => esc(raw(key, x)).replace(/G_W/g, '<i>G</i><sub><i>W</i></sub>').replace(/\*([^*]+)\*/g, '<i>$1</i>');
const mounted = {};      // the pages behind the doors, once opened
const kept = k => { try { return localStorage.getItem('eightcubes.' + k); } catch (e) { return null; } };
const store = (k, v) => { try { localStorage.setItem('eightcubes.' + k, v); } catch (e) { /* the page works without it */ } };
const status = document.getElementById('status');
const announce = msg => { status.textContent = ''; setTimeout(() => { status.textContent = msg; }, 30); };
const place = ([x, y, z]) => t('place').replace('{y}', t(y > 0 ? 'top' : 'bottom'))
  .replace('{z}', t(z > 0 ? 'front' : 'backSide')).replace('{x}', t(x > 0 ? 'right' : 'left'));

/* ---------- words ---------- */
function applyStrings() {
  root.lang = lang;
  document.title = t('docTitle');
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-t-html]')) el.innerHTML = html(el.dataset.tHtml);
  for (const el of document.querySelectorAll('[data-t-title]')) el.title = t(el.dataset.tTitle);
  for (const el of document.querySelectorAll('[data-t-aria]')) el.setAttribute('aria-label', t(el.dataset.tAria));
  for (const b of document.querySelectorAll('[data-lang-btn]')) b.setAttribute('aria-pressed', b.dataset.langBtn === lang);
  buildNet();
  faceList();
  for (const v of Object.values(mounted)) if (v && v.relabel) v.relabel();
  const on = document.querySelector('.view.on h1.ptitle');
  if (on) document.title = `${on.textContent} · ${t('brand')}`;
}
for (const b of document.querySelectorAll('[data-lang-btn]')) b.addEventListener('click', () => { lang = b.dataset.langBtn; store('lang', lang); applyStrings(); });

/* ---------- skins ---------- */
function setSkin(s) {
  root.dataset.skin = s;
  document.querySelector('meta[name="theme-color"]').content = s === 'paper' ? '#fbfaf6' : '#07060a';   // the window around the app
  for (const b of document.querySelectorAll('[data-skin-btn]')) b.setAttribute('aria-pressed', b.dataset.skinBtn === s);
  for (const v of Object.values(mounted)) if (v && v.recolor) v.recolor();
}
for (const b of document.querySelectorAll('[data-skin-btn]')) b.addEventListener('click', () => { setSkin(b.dataset.skinBtn); store('skin', b.dataset.skinBtn); });
let skinBeforePrint = null;
addEventListener('beforeprint', () => { skinBeforePrint = root.dataset.skin; setSkin('paper'); });
addEventListener('afterprint', () => { if (skinBeforePrint) setSkin(skinBeforePrint); });
setSkin(root.dataset.skin === 'paper' ? 'paper' : 'night');

/* ---------- the board ---------- */
/* The doors on the faces of Ba (top 6, bottom 3, front 2, back 4, right 5, left 1): the three
   missions on the faces 1, 2 and 3, the labs on 4, 5 and 6. */
const DOORS = {
  1: { href: '#build', k: 'd1k', title: 'd1t', desc: 'd1d', icon: 'build' },
  2: { href: '#graph', k: 'd2k', title: 'd2t', desc: 'd2d', icon: 'edges' },
  3: { href: '#count', k: 'd3k', title: 'd3t', desc: 'd3d', icon: 'swing' },
  4: { href: '#cubes', title: 'd4t', desc: 'd4d', icon: 'tableau' },
  5: { href: '#sandbox', title: 'd5t', desc: 'd5d', icon: 'sandbox' },
  6: { href: '#census', title: 'd6t', desc: 'd6d', icon: 'table' },
};

/* the icons, drawn in an isometric view: x to the right and down, z to the left and down, y up */
const iso = (k, cx, cy) => ([x, y, z]) => [cx + (x - z) * k * 0.866, cy + (x + z) * k * 0.5 - y * k].map(v => v.toFixed(1)).join(',');
function cubesIcon(cells, k, cx, cy) {
  const P = iso(k, cx, cy), has = new Set(cells.map(c => c.join(',')));
  const out = [];
  for (const [i, j, l] of cells.slice().sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2])) {
    const above = has.has([i, j + 1, l].join(',')), right = has.has([i + 1, j, l].join(',')), front = has.has([i, j, l + 1].join(','));
    if (!above) out.push(`<path d="M${P([i, j + 1, l])}L${P([i + 1, j + 1, l])}L${P([i + 1, j + 1, l + 1])}L${P([i, j + 1, l + 1])}Z" fill-opacity=".32"/>`);
    if (!right) out.push(`<path d="M${P([i + 1, j, l])}L${P([i + 1, j + 1, l])}L${P([i + 1, j + 1, l + 1])}L${P([i + 1, j, l + 1])}Z" fill-opacity=".16"/>`);
    if (!front) out.push(`<path d="M${P([i, j, l + 1])}L${P([i + 1, j, l + 1])}L${P([i + 1, j + 1, l + 1])}L${P([i, j + 1, l + 1])}Z" fill-opacity=".07"/>`);
  }
  return out.join('');
}
const ICONS = {
  build: () => {
    const block = [];
    for (const i of [0, 1]) for (const j of [0, 1]) for (const l of [0, 1]) if (!(i === 1 && j === 1 && l === 1)) block.push([i, j, l]);
    return `<g fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">${cubesIcon(block, 9.5, 32, 40)}${cubesIcon([[1, 2.15, 1]], 9.5, 32, 40)}</g>`
      + `<path d="M32 ${40 - 9.5 * 2.1 + 9.5 * 1} v6" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2 2.5" fill="none"/>`;
  },
  edges: () => {
    const P = iso(10.5, 32, 34), v = [];
    for (const x of [0, 2]) for (const y of [0, 2]) for (const z of [0, 2]) v.push([x, y, z]);
    const e = [];
    for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) {
      const d = v[a].map((c, i) => Math.abs(c - v[b][i])).filter(Boolean);
      if (d.length === 1) e.push(`<path d="M${P(v[a])}L${P(v[b])}"/>`);
    }
    const [ax, ay] = P([0, 0, 2]).split(',').map(Number), [bx, by] = P([2, 2, 0]).split(',').map(Number);
    return `<g fill="none" stroke="currentColor" stroke-width="1.3" stroke-opacity=".55">${e.join('')}</g>`
      + `<path d="M${P([0, 2, 2])}L${P([2, 2, 2])}" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`
      + `<path d="M${ax},${ay}Q${(ax + bx) / 2 - 7},${(ay + by) / 2 - 3} ${bx},${by}M${ax},${ay}Q${(ax + bx) / 2 + 7},${(ay + by) / 2 + 3} ${bx},${by}" fill="none" stroke="currentColor" stroke-width="2.2"/>`
      + `<g fill="currentColor">${v.map(p => { const [x, y] = P(p).split(','); return `<circle cx="${x}" cy="${y}" r="3.1"/>`; }).join('')}</g>`;
  },
  swing: () => '<g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'
    + '<path d="M15 32C21 16 43 16 49 32"/><path d="M49 32C43 48 21 48 15 32"/>'
    + '<path d="M29 20.2l5.2-1.7-3.6-4.2"/><path d="M35 43.8l-5.2 1.7 3.6 4.2"/></g>'
    + '<g fill="currentColor"><circle cx="15" cy="32" r="4.6"/><circle cx="49" cy="32" r="4.6"/></g>',
  tableau: () => {
    let s = '';
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
      const x = 8 + c * 8.2, y = 8 + r * 8.2;
      s += r === c ? `<rect x="${x + .6}" y="${y + .6}" width="5.6" height="5.6" rx="1.2" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="1.6 1.4" opacity=".7"/>`
        : `<rect x="${x}" y="${y}" width="6.8" height="6.8" rx="1.5" fill="currentColor" fill-opacity="${0.22 + ((r * 5 + c * 3) % 7) * 0.07}"/>`;
    }
    return s;
  },
  sandbox: () => '<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-opacity=".75"><path d="M10 12h44v40H10z"/><path d="M24 25h16v14H24z"/><path d="M10 12l14 13M54 12 40 25M54 52 40 39M10 52l14-13"/></g>'
    + '<path d="M10 52C17 40 29 36 40 39M10 52C21 53 35 47 40 39" fill="none" stroke="currentColor" stroke-width="2.4"/>'
    + '<g fill="currentColor"><circle cx="10" cy="12" r="3.2"/><circle cx="54" cy="12" r="3.2"/><circle cx="54" cy="52" r="3.2"/><circle cx="10" cy="52" r="3.2"/><circle cx="24" cy="25" r="3.2"/><circle cx="40" cy="25" r="3.2"/><circle cx="40" cy="39" r="3.2"/><circle cx="24" cy="39" r="3.2"/></g>',
  table: () => {
    // Table 1: a header row, five rows of parts (filled where the paper's table has a number), the totals
    const filled = ['1101001', '0001000', '1111110', '0101011', '0001001'];
    let out = '<rect x="6" y="9" width="52" height="7" rx="1.5" fill="currentColor" fill-opacity=".35"/>';
    filled.forEach((row, r) => [...row].forEach((f, c) => {
      out += `<rect x="${6 + c * 7.5}" y="${19 + r * 6.4}" width="5.6" height="4.4" rx="1" fill="currentColor" fill-opacity="${f === '1' ? 0.75 : 0.12}"/>`;
    }));
    return out + '<path d="M6 52.6h52" stroke="currentColor" stroke-width="1.4"/><rect x="6" y="55" width="52" height="4" rx="1" fill="currentColor" fill-opacity=".9"/>';
  },
};

const net = document.getElementById('net');
let tallNet = null, folded = false;
function door(n) {
  const d = DOORS[n];
  const a = document.createElement('a');
  a.className = `door n${n}`;
  a.href = d.href;
  const idx = document.createElement('span'); idx.className = 'idx'; idx.appendChild(faceElement(n)); idx.setAttribute('aria-hidden', 'true');
  const ico = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ico.setAttribute('viewBox', '0 0 64 64'); ico.setAttribute('class', 'ico'); ico.setAttribute('aria-hidden', 'true');
  ico.innerHTML = ICONS[d.icon]();
  const tt = document.createElement('span'); tt.className = 'dtitle';
  if (d.k) { const k = document.createElement('span'); k.className = 'kick'; k.textContent = t(d.k); tt.appendChild(k); }
  tt.appendChild(document.createTextNode(t(d.title)));
  const dd = document.createElement('span'); dd.className = 'ddesc'; dd.textContent = t(d.desc); tt.appendChild(dd);
  a.append(idx, ico, tt);
  const label = [d.k && t(d.k), t(d.title), t(d.desc)].filter(Boolean).join(' · ');
  a.setAttribute('aria-label', label);
  a.title = [t(d.title), t(d.desc)].join(' · ');
  return a;
}
function flap(n, dir) {
  const f = document.createElement('div');
  f.className = 'flap ' + (dir ? 'to-' + dir : 'root');
  f.appendChild(door(n));
  return f;
}
function buildNet() {
  tallNet = innerWidth < 760;
  net.innerHTML = '';
  net.classList.toggle('tall', tallNet);
  const front = flap(2), left = flap(1, 'w'), right = flap(5, 'e'), top = flap(6, 'n'), bottom = flap(3, 's');
  const back = flap(4, tallNet ? 's' : 'e');
  // in the order of the doors, 1 to 6, for the keyboard (the faces lie where Ba puts them)
  front.prepend(left);
  front.append(bottom, right, top);
  if (tallNet) bottom.appendChild(back); else right.prepend(back);
  const start = document.createElement('a');
  start.className = 'startTag'; start.href = '#build';
  start.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg><span class="txt"></span>';
  start.querySelector('.txt').textContent = t('startLink');
  net.append(start, front);
  foldState();
}
/* folded, the board stands as the cube Ba: the faces 1, 3 and 4 face away, out of reach */
const foldBtn = document.querySelector('.foldBtn');
function foldState() {
  net.classList.toggle('folded', folded);
  for (const n of [1, 3, 4]) { const d = net.querySelector(`.door.n${n}`); if (d) d.inert = folded; }
  const st = net.querySelector('.startTag'); if (st) st.inert = folded;
  foldBtn.querySelector('.lbl').textContent = t(folded ? 'unfold' : 'fold');
  foldBtn.setAttribute('aria-label', t('fold'));     // one name, its state in aria-pressed
  foldBtn.setAttribute('aria-pressed', folded);
}
foldBtn.addEventListener('click', () => { folded = !folded; foldState(); });
/* On a touch screen, a first tap shows what a door opens; a second tap opens it. */
let lastPointer = 'mouse';
net.addEventListener('pointerdown', ev => { lastPointer = ev.pointerType; }, true);
net.addEventListener('click', ev => {
  const d = ev.target.closest('.door');
  if (!d) return;
  if (lastPointer === 'touch' && ev.detail > 0 && !d.classList.contains('peek')) {   // a key press has detail 0
    ev.preventDefault();
    for (const o of net.querySelectorAll('.door.peek')) if (o !== d) o.classList.remove('peek');
    d.classList.add('peek');
    return;
  }
  lastDoor = [...d.classList].find(c => /^n\d$/.test(c));
});
let lastDoor = null;
document.addEventListener('pointerdown', ev => { if (!ev.target.closest('.door')) for (const o of net.querySelectorAll('.door.peek')) o.classList.remove('peek'); });
addEventListener('resize', () => { if ((innerWidth < 760) !== tallNet) buildNet(); });

/* ---------- the manual ---------- */
/* the six faces, written out: the words the board keeps for its bubbles */
function faceList() {
  const ul = document.querySelector('.manual .faces');
  ul.innerHTML = '';
  for (const n of [1, 2, 3, 4, 5, 6]) {
    const d = DOORS[n], li = document.createElement('li'), a = document.createElement('a'), ix = document.createElement('span');
    ix.className = `idx n${n}`; ix.appendChild(faceElement(n)); ix.setAttribute('aria-hidden', 'true');
    a.href = d.href; a.append(ix);
    const txt = document.createElement('span');
    txt.innerHTML = `<b></b><span></span>`;
    txt.querySelector('b').textContent = [d.k && t(d.k), t(d.title)].filter(Boolean).join(' · ');
    txt.querySelector('span').textContent = t(d.desc);
    a.append(txt); li.appendChild(a); ul.appendChild(li);
  }
  for (const a of ul.querySelectorAll('a')) a.addEventListener('click', () => closeManual());
}
const manual = document.getElementById('manual'), scrim = document.getElementById('scrim'), manualBtn = document.getElementById('manualBtn');
let opener = null;
const behind = () => [document.querySelector('main'), document.querySelector('.topright')];
function openManual(at) {
  opener = document.activeElement;
  for (const e of behind()) e.inert = true;
  manual.inert = false; manual.classList.add('open'); scrim.hidden = false; manualBtn.setAttribute('aria-expanded', 'true');
  document.getElementById('manualClose').focus({ preventScroll: true });
  (at ? document.getElementById(at) : manual.firstElementChild).scrollIntoView({ block: 'start' });
}
function closeManual() {
  for (const e of behind()) e.inert = false;
  manual.classList.remove('open'); manual.inert = true; scrim.hidden = true; manualBtn.setAttribute('aria-expanded', 'false');
  (opener && document.contains(opener) && opener !== document.body ? opener : manualBtn).focus();
}
manualBtn.addEventListener('click', () => openManual());
document.getElementById('manualClose').addEventListener('click', closeManual);
scrim.addEventListener('click', closeManual);
addEventListener('keydown', ev => { if (ev.key === 'Escape' && manual.classList.contains('open')) closeManual(); });
for (const b of document.querySelectorAll('.citeBtn')) b.addEventListener('click', () => openManual('cite'));
document.getElementById('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(document.getElementById('bibtex').textContent); announce(t('copied')); }
  catch (e) { const r = document.createRange(); r.selectNodeContents(document.getElementById('bibtex')); getSelection().removeAllRanges(); getSelection().addRange(r); }
});

/* ---------- the pages ---------- */
/* The collection W travels from Mission I to the next missions: the eight cubes of the copy the
   learner built, or Conway's eight until a copy is built. */
let built = null, builtAt = null;
const ctx = {
  t: (k, x) => t(k, x), html: (k, x) => html(k, x), lang: () => lang, place, announce, target: 'Ba',
  onChange: c => {
    built = c.W.length === 8 ? c.W.slice().sort() : null;
    // where each cube of the copy sits, by the corner number of Ba there
    const nums = cornerNumbers(FACES.Ba), at = ([x, y, z]) => nums[(y > 0 ? 0 : 4) + (z > 0 ? 0 : 2) + (x > 0 ? 0 : 1)];
    builtAt = built ? new Map([...c.placement].map(([i, name]) => [at(CORNERS[i]), name])) : null;
  },
  builtPlacement: () => builtAt,
  collection: () => built || conwayEight('Ba'),
  fromMission1: () => !!built,
};
const VIEWS = { '': ['v-hub'], build: ['v-build', mountBuild], graph: ['v-graph', mountEdges], count: ['v-count', mountCount], sandbox: ['v-sandbox', (r, c) => mountCount(r, c, { free: true })], census: ['v-census', mountCensus], cubes: ['v-cubes', mountThirty] };
function route(ev) {
  const key = location.hash.replace(/^#/, '').split('?')[0];
  const [id, mount] = VIEWS[key] || VIEWS[''];
  for (const v of document.querySelectorAll('.view')) v.classList.toggle('on', v.id === id);
  if (mount) {
    if (!mounted[key]) mounted[key] = mount(document.getElementById(id), ctx);
    else if (mounted[key].show) mounted[key].show();
  }
  scrollTo(0, 0);
  const h = id !== 'v-hub' && document.querySelector(`#${id} h1`);
  document.title = h ? `${h.textContent} · ${t('brand')}` : t('docTitle');   // the tab says which page
  if (!ev) return;
  // after a visitor's move, the keyboard focus goes to the page they opened, or back to its door
  if (id === 'v-hub') { const d = lastDoor && net.querySelector(`.door.${lastDoor}`); if (d) d.focus({ preventScroll: true }); }
  else { const h = document.querySelector(`#${id} h1`); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
}
addEventListener('hashchange', route);
applyStrings();
route();
mountInstall({ t, kept, keep: store, idle: () => !Object.keys(mounted).length });
