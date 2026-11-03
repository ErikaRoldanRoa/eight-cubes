/* Table 2, counted in the page: every collection of eight usable cubes for the target, by Theorems 1
   and 2, laid out as in the paper (the parts by the shape of G_W, the totals in the last row). A
   click on a number draws one of its collections. Another target gives the same table. The words
   come from the page (ctx.t). */
import { CUBES, FACES, layoutFor } from './cubes.js';
import { buildGraph, solutionNumber, placements } from './graph.js';
import { GraphView } from './graphview.js';
import { theoremText } from './count.js';

const COLS = [2, 4, 6, 8, 10, 12, 16];
/* the rows of Table 2: T not in W, then T in W with n = 1 to 4 components */
const ROWS = [['out'], ['in', 1], ['in', 2], ['in', 3], ['in', 4]];
/* the possible values of k for each n (Table 1 of the paper) */
const KS = { 1: [7], 2: [0, 1, 2, 3, 4, 5], 3: [0, 1, 2, 3], 4: [0, 1] };
const fmt = (n, lang) => n.toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US');

export function mountCensus(root, ctx) {
  const table = root.querySelector('table.t2'), sel = root.querySelector('select.tsel');
  const readout = root.querySelector('.readout'), sample = root.querySelector('.sample');
  const svg = sample.querySelector('svg'), info = sample.querySelector('.sampleInfo');
  const btnBrute = root.querySelector('.brute'), bruteOut = root.querySelector('.bruteOut');
  let T = 'Ba', G = null, cells = new Map(), run = 0, gv = null, picked = null, last = null;

  for (const n of Object.keys(FACES).sort((a, b) => a.localeCompare(b))) {
    const o = document.createElement('option'); o.value = n; o.textContent = n; sel.appendChild(o);
  }
  sel.value = T;
  sel.addEventListener('change', () => { T = sel.value; count(); });

  /* ---------- the table, empty ---------- */
  function build() {
    table.innerHTML = '';
    const head = table.createTHead().insertRow();
    const h0 = document.createElement('th'); h0.scope = 'col'; h0.dataset.h = 'sol'; head.appendChild(h0);
    for (const c of COLS) { const th = document.createElement('th'); th.scope = 'col'; th.textContent = c; head.appendChild(th); }
    const body = table.createTBody();
    for (const [side, n] of ROWS) {
      const tr = body.insertRow(), th = document.createElement('th');
      th.scope = 'row'; th.dataset.h = side; if (n) th.dataset.n = n;
      tr.appendChild(th);
      for (const c of COLS) {
        const td = tr.insertCell();
        const k = side === 'out' ? Math.log2(c) : c / 2 ** (n - 1) - 1;
        const fits = side === 'out' ? Number.isInteger(k) && k >= 1 && k <= 4 : KS[n].includes(k);
        if (!fits) continue;
        const key = side === 'out' ? `out,${k}` : `in,${n},${k}`;
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'num';
        b.innerHTML = '<span class="v"></span><span class="sub"></span>';
        b.querySelector('.sub').innerHTML = side === 'out' ? `<i>n</i>\u00a0=\u00a0${k}` : `<i>k</i>\u00a0=\u00a0${k}`;
        b.addEventListener('click', () => show(key));
        td.appendChild(b);
        cells.set(key, { b, count: 0, keep: [], td });
      }
    }
    const foot = table.createTFoot().insertRow(), f0 = document.createElement('th');
    f0.scope = 'row'; f0.dataset.h = 'total'; foot.appendChild(f0);
    for (const c of COLS) { const td = foot.insertCell(); td.dataset.col = c; }
    headers();
  }
  /* the words of the table, again after a change of language */
  function headers() {
    for (const th of table.querySelectorAll('th[data-h]')) {
      const h = th.dataset.h;
      th.innerHTML = h === 'sol' ? ctx.html('t2sol') : h === 'total' ? ctx.html('t2total') : h === 'out' ? ctx.html('t2out', T) : ctx.html('t2in', { T, n: th.dataset.n });
    }
  }

  /* ---------- counting, a slice at a time so that the page stays alive ---------- */
  function count() {
    const me = ++run;
    G = buildGraph(CUBES, T);
    cells = new Map();
    build();
    const use = [T, ...G.edges.map(e => e.cube)], N = use.length;
    const idx = [0, 1, 2, 3, 4, 5, 6, 7];
    let done = 0, total = 0;
    const t0 = performance.now();
    const totals = Object.fromEntries(COLS.map(c => [c, 0]));
    const step = () => {
      if (me !== run) return;
      const until = performance.now() + 14;
      while (performance.now() < until) {
        const W = new Set(idx.map(i => use[i]));
        const s = solutionNumber(G, W);
        if (s.value) {
          const key = W.has(T) ? `in,${s.n},${s.k}` : `out,${s.n}`, cell = cells.get(key);
          cell.count++; totals[s.value]++; total++;
          // keep a fair sample of each cell's collections (reservoir of 40)
          if (cell.keep.length < 120) cell.keep.push([...W]);
          else { const j = Math.floor(Math.random() * cell.count); if (j < 120) cell.keep[j] = [...W]; }
        }
        done++;
        // the next 8 of N, in order
        let i = 7;
        while (i >= 0 && idx[i] === N - 8 + i) i--;
        if (i < 0) { finish(); return; }
        idx[i]++;
        for (let j = i + 1; j < 8; j++) idx[j] = idx[j - 1] + 1;
      }
      paint(done, total, totals, false);
      requestAnimationFrame(step);
    };
    const finish = () => {
      paint(done, total, totals, true, performance.now() - t0);
      ctx.announce(readout.textContent);
      if (!picked || picked.T !== T) show('out,4');
    };
    requestAnimationFrame(step);
  }
  function paint(done, total, totals, end, ms) {
    if (done === undefined) ({ done, total, totals, end, ms } = last || {});
    if (done === undefined) return;
    last = { done, total, totals, end, ms };
    for (const { b, count } of cells.values()) {
      b.querySelector('.v').textContent = count ? fmt(count, ctx.lang()) : '0';
      b.disabled = !count;
    }
    for (const td of table.tFoot.rows[0].cells) if (td.dataset.col) td.textContent = fmt(totals[td.dataset.col], ctx.lang());
    readout.textContent = end
      ? ctx.t('t2done', { c: fmt(done, ctx.lang()), w: fmt(total, ctx.lang()), s: (ms / 1000).toFixed(1).replace('.', ctx.lang() === 'fr' ? ',' : '.') })
      : ctx.t('t2running', fmt(done, ctx.lang()));
  }

  /* ---------- one collection of a cell ---------- */
  function show(key) {
    const cell = cells.get(key);
    if (!cell || !cell.keep.length) return;
    for (const c of cells.values()) c.b.setAttribute('aria-pressed', c === cell);
    picked = { T, key, W: cell.keep[Math.floor(Math.random() * cell.keep.length)] };
    drawSample();
  }
  function drawSample() {
    const { key, W } = picked, refocus = document.activeElement && document.activeElement.classList.contains('again');
    if (!gv || gv.G.target !== T) { svg.innerHTML = ''; gv = new GraphView(svg, G, layoutFor(T), { width: 720, height: 560, pad: 52 }); gv.guides = false; gv.t = 1; }
    gv.titles = { edge: (cube, ends) => ctx.t('m2edge', cube).replace('{a}', ends[0]).replace('{b}', ends[1]), corner: v => ctx.t('m1slot', v) };
    gv.set({ shown: W.filter(c => c !== T), chosen: W, placement: null, halo: [] });
    const s = solutionNumber(G, new Set(W));
    info.innerHTML = '';
    const h = document.createElement('p'); h.className = 'wnames'; h.textContent = W.join(' · '); info.appendChild(h);
    const p = document.createElement('p');
    p.innerHTML = theoremText(ctx, s, T);
    info.appendChild(p);
    const row = document.createElement('p'); row.className = 'links';
    const again = document.createElement('button'); again.type = 'button'; again.className = 'pill again'; again.textContent = ctx.t('t2another');
    again.addEventListener('click', () => show(key));
    row.appendChild(again);
    if (T === 'Ba') {
      const a = document.createElement('a'); a.className = 'pill go'; a.href = `#sandbox?W=${W.join(',')}&t=1`; a.textContent = ctx.t('t2open');
      row.appendChild(a);
    } else {
      const n = document.createElement('span'); n.className = 'note'; n.textContent = ctx.t('t2sandboxBa');
      row.appendChild(n);
    }
    info.appendChild(row);
    sample.hidden = false;
    if (refocus) again.focus({ preventScroll: true });
  }

  /* the check the theorems cannot give themselves: every collection placed cube by cube, its
     placements counted one by one, and compared with the number the theorems give */
  let bruteRun = 0;
  btnBrute.addEventListener('click', () => {
    const me = ++bruteRun, use = [T, ...G.edges.map(e => e.cube)], N = use.length, idx = [0, 1, 2, 3, 4, 5, 6, 7];
    let done = 0, diff = 0;
    const t0 = performance.now();
    btnBrute.disabled = true;
    const step = () => {
      if (me !== bruteRun) return;
      const until = performance.now() + 14;
      while (performance.now() < until) {
        const W = new Set(idx.map(i => use[i]));
        if (placements(G, W).length !== solutionNumber(G, W).value) diff++;
        done++;
        let i = 7;
        while (i >= 0 && idx[i] === N - 8 + i) i--;
        if (i < 0) {
          const secs = ((performance.now() - t0) / 1000).toFixed(1).replace('.', ctx.lang() === 'fr' ? ',' : '.');
          bruteOut.textContent = diff ? ctx.t('t2bruteDiff', fmt(diff, ctx.lang())) : ctx.t('t2bruteDone', { x: fmt(done, ctx.lang()), s: secs });
          btnBrute.disabled = false;
          return;
        }
        idx[i]++;
        for (let j = i + 1; j < 8; j++) idx[j] = idx[j - 1] + 1;
      }
      bruteOut.textContent = ctx.t('t2bruteRun', fmt(done, ctx.lang()));
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  sel.addEventListener('change', () => { bruteRun++; bruteOut.textContent = ''; btnBrute.disabled = false; });

  count();
  return {
    relabel() { headers(); paint(); if (picked && picked.T === T) drawSample(); },
    recolor() { if (gv) gv.recolor(); },
  };
}
