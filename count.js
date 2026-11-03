/* Mission III, and the sandbox: swing and count. The collection's graph G_W (Figure 5) beside its
   2 x 2 x 2 copy in 3D. Swinging a cycle sends each of its cubes to the other end of its edge: in the copy, they
   change corners and turn. With the target in the collection, a click on a corner of the tree puts
   the target there. Each new copy is kept; how many there are, and why (Theorems 1 and 2), only
   when asked. In the sandbox (free), any eight cubes are chosen in the tableau, M is drawn whole
   and can turn from Figure 4 into Figure 5, and the view is kept in the link. The words come
   from the page (ctx.t). */
import { Die, Scene, turnFor, I3, apply } from './die.js';
import { CUBES, FACES, LAYOUTS } from './cubes.js';
import { buildGraph, components, solutionNumber, placements, swung, targetAt } from './graph.js';
import { GraphView, morphControls } from './graphview.js';
import { Tableau } from './tableau.js';

export const PRESETS = {
  tree: ['Ba', 'Ad', 'Db', 'Ae', 'Eb', 'Ed', 'Ac', 'De'],
  lone: ['Ba', 'Ae', 'Eb', 'Af', 'Fb', 'Ac', 'Cb', 'Fe'],
};

/** The cycle of a component with one cycle: what is left once the leaves are cut off, one by one
    (the cubes that hang off the cycle do not move when it swings). */
export function cycleOf(comp) {
  let edges = comp.edges.slice();
  for (;;) {
    const deg = new Map();
    for (const { ends: [a, b] } of edges) { deg.set(a, (deg.get(a) || 0) + 1); deg.set(b, (deg.get(b) || 0) + 1); }
    const leaf = [...deg].find(([, d]) => d === 1);
    if (!leaf) return edges;
    edges = edges.filter(e => !e.ends.includes(leaf[0]));
  }
}

/** The count of a collection with copies, and why: Theorem 1, or Theorem 2 and its three cases. */
export function theoremText(ctx, sn, T) {   // as HTML
  if (sn.reason === 'theorem 1') return ctx.html(sn.n === 1 ? 'm3thm1one' : 'm3thm1', { v: sn.value, n: sn.n });
  const m = sn.n - 1;
  const key = sn.k === 0 ? (m === 1 ? 'm3thm2lonem1' : 'm3thm2lone') : sn.n === 1 ? 'm3thm2one' : m === 1 ? 'm3thm2m1' : 'm3thm2';
  return ctx.html(key, { v: sn.value, n: sn.n, k: sn.k, k1: sn.k + 1, m: sn.n - 1, T });
}

export function mountCount(root, ctx, { free = false } = {}) {
  const T = ctx.target, G = buildGraph(CUBES, T), L = LAYOUTS[T], TF = FACES[T];
  const gstage = root.querySelector('.graphStage'), cstage = root.querySelector('.copyStage');
  const swings = root.querySelector('.swings'), found = root.querySelector('.found'), count = root.querySelector('.countOut');
  const readout = root.querySelector('.readout'), btnCount = root.querySelector('[data-act="count"]');
  const presetBtns = [...root.querySelectorAll('[data-preset]')];
  const btnApart = root.querySelector('[data-act="apart3"]'), names = cstage.querySelector('.copyLabels');
  const gv = free ? new GraphView(gstage.querySelector('svg'), G, L) : new GraphView(gstage.querySelector('svg'), G, L, { width: 720, height: 560, pad: 52 });
  if (!free) { gv.guides = false; gv.t = 1; }
  gv.titles = { edge: (cube, ends) => ctx.t('m2edge', cube).replace('{a}', ends[0]).replace('{b}', ends[1]), corner: v => ctx.t('m1slot', v) };
  const cornerOf = Object.fromEntries(Object.entries(L.place).map(([v, p]) => {
    const [y, z, x] = p.split(' ');
    return [v, [x === 'right' ? 1 : -1, y === 'top' ? 1 : -1, z === 'front' ? 1 : -1]];
  }));

  const scene = new Scene(cstage);
  let s = 70, apart = false, preset = 'yours', W = new Set(), comps = [], all = [], current = null, seen = [], revealed = false;
  const dice = new Map();
  const at = v => cornerOf[v].map(c => c * (apart ? 0.92 : 0.53) * s);

  function load(list) {
    W = new Set(list);
    for (const d of dice.values()) scene.remove(d);
    dice.clear();
    for (const c of W) { const d = scene.add(new Die(FACES[c], s)); d.el.setAttribute('aria-hidden', 'true'); dice.set(c, d); }
    comps = components(G, W);
    all = placements(G, W);
    const built = preset === 'yours' && ctx.builtPlacement ? ctx.builtPlacement() : null;
    current = (built && all.find(p => [...p].every(([v, c]) => built.get(v) === c))) || all[0] || null;
    seen = current ? [key(current)] : [];
    revealed = false;
    gv.set({ shown: free ? G.edges.map(e => e.cube) : [...W].filter(c => c !== T), chosen: [...W], placement: current });
    pose(false);
    render();
    if (free) keep();
  }
  const key = p => [...p].sort((a, b) => a[0].localeCompare(b[0])).map(([v, c]) => v + c).join(' ');

  /* every cube of the copy at its corner, turned to show the target's faces there */
  async function pose(smooth = true, moved = new Set()) {
    if (!current) {             // no copy: the chosen cubes lie loose, two rows of four, within the stage
      const r = cstage.getBoundingClientRect(), sl = Math.min(r.width / 6.2, r.height / 3.2), k = sl / s;
      [...dice.values()].forEach((d, i) => {
        d.el.style.visibility = '';
        const p = scene.fromView([((i % 4) - 1.5) * 1.3 * sl, (i < 4 ? 0.75 : -0.75) * sl, 0]);
        if (smooth) d.move(I3, p, k, 400); else d.place(I3, p, k);
      });
      return;
    }
    const jobs = [];
    for (const [v, c] of current) {
      const d = dice.get(c), R = turnFor(FACES[c], TF, cornerOf[v]);
      d.el.style.visibility = '';
      if (smooth && moved.has(c)) jobs.push(d.move(R, at(v), 1, 900, scene.fromView([0, 0.25 * s, 1.9 * s])));
      else if (smooth) jobs.push(d.move(R, at(v), 1, 300));
      else d.place(R, at(v), 1);
    }
    await Promise.all(jobs);
    nameDice();
  }
  /* pulled apart, each cube of the copy carries its name: one can see which cube sits where */
  function nameDice() {
    names.innerHTML = '';
    if (!apart || !current) return;
    const r = cstage.getBoundingClientRect(), o = scene.el.getBoundingClientRect();
    for (const [v, c] of current) {
      const w = apply(scene.V, at(v)), el = document.createElement('span');
      el.className = 'cname3'; el.textContent = c;
      el.style.left = `${o.left - r.left + w[0]}px`; el.style.top = `${o.top - r.top - w[1] + 0.62 * s}px`;
      names.appendChild(el);
    }
  }
  function goTo(p) {
    if (!p) return;
    const moved = new Set([...p].filter(([v, c]) => current.get(v) !== c).map(([, c]) => c));
    current = p;
    if (!seen.includes(key(p))) seen.push(key(p));
    gv.set({ placement: current });
    pose(true, moved);
    // the cubes that changed corners light up for a moment: from outside, the copy looks the same
    for (const c of moved) { const d = dice.get(c); d.el.classList.remove('moved'); void d.el.offsetWidth; d.el.classList.add('moved'); }
    render();
  }
  let note = '', noteTimer = null;
  const say = text => { note = text; ctx.announce(text); render(); clearTimeout(noteTimer); noteTimer = setTimeout(() => { note = ''; render(); }, 3500); };
  gv.onCorner = v => {
    if (!current || !W.has(T)) return;
    const i = comps.findIndex(c => c.corners.includes(v));
    if (comps[i].kind !== 'tree') { say(ctx.t('m3cycleCorner', T)); return; }
    goTo(targetAt(all, comps, current, T, v));
  };

  function render() {
    // the buttons below are drawn again: keep the keyboard focus on the same one
    const had = document.activeElement && root.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    presetBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.preset === preset));
    if (tray) for (const name of tray.cells.keys()) tray.set(name, { on: W.has(name), label: ctx.t(W.has(name) ? 'm5drop' : 'm5add', name) });
    presetBtns.find(b => b.dataset.preset === 'yours').textContent = ctx.t(ctx.fromMission1() ? 'm2your' : 'm3conway');
    swings.innerHTML = '';
    if (current) {
      const ar = document.createElement('p'); ar.className = 'hint'; ar.textContent = ctx.t('m3arrows');
      const cycles = comps.map((c, i) => [c, i]).filter(([c]) => c.kind === 'cycle');
      for (const [c, i] of cycles) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'pill swing'; b.dataset.k = 'sw' + cycleOf(c).map(e => e.cube).join('');
        b.style.setProperty('--sw', gv.compColor(i));
        b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 0 1 12-4.9M19 12a7 7 0 0 1-12 4.9M17 3v4.3h-4.3M7 21v-4.3h4.3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        b.append(ctx.t('m3swing', cycleOf(c).map(e => e.cube).join(' ')));
        b.addEventListener('click', () => goTo(swung(all, comps, current, new Set([i]))));
        swings.appendChild(b);
      }
      if (cycles.length > 1) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'pill swing all'; b.dataset.k = 'swAll';
        b.textContent = ctx.t('m3swingAll');
        b.addEventListener('click', () => goTo(swung(all, comps, current, new Set(cycles.map(([, i]) => i)))));
        swings.appendChild(b);
      }
      const tree = comps.find(c => c.kind === 'tree');
      const onTree = W.has(T) && tree && tree.edges.length > 0;
      gv.cornerControls(onTree, onTree ? new Set(tree.corners) : null);
      gv.titles.corner = v => (current && current.get(v) === T ? ctx.t('m3here', { v, T }) : onTree && tree.corners.includes(v) ? ctx.t('m3putHere', { v, T }) : ctx.t('m1slot', v));
      if (onTree) { const p = document.createElement('p'); p.className = 'hint'; p.textContent = ctx.t('m3treeHint'); swings.appendChild(p); }
      if (W.has(T)) { const p = document.createElement('p'); p.className = 'hint'; p.textContent = ctx.t('m3ring', T); swings.appendChild(p); }
      swings.appendChild(ar);
      if (note) { const p = document.createElement('p'); p.className = 'hint note'; p.textContent = note; swings.appendChild(p); }
    }
    found.innerHTML = '';
    seen.forEach((k, j) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.dataset.k = 'c' + j;
      b.textContent = j + 1;
      b.setAttribute('aria-pressed', current && key(current) === k);
      b.setAttribute('aria-label', ctx.t('m3copyN', j + 1));
      b.addEventListener('click', () => goTo(all.find(p => key(p) === k)));
      found.appendChild(b);
    });
    readout.innerHTML = current ? ctx.html('m3found', seen.length) : why();
    btnCount.hidden = !current;
    btnCount.textContent = ctx.t(revealed ? 'm3hide' : 'm3ask');
    // the count is a live region: write it only when it changes
    const text = revealed && current ? `<p>${theoremText(ctx, solutionNumber(G, W), T)}</p><p class="sol">${ctx.html('m3sol')}</p>` : '';
    if (count.innerHTML !== text) count.innerHTML = text;
    if (had) { const again = root.querySelector(`[data-k="${had}"]`); if (again) again.focus({ preventScroll: true }); }
  }
  /* why there is no copy */
  function why() {   // as HTML
    if (W.size < 8) return ctx.html('m5pick', W.size);
    const bad = [...W].filter(c => G.unusable.includes(c));
    if (bad.length) return ctx.html(bad.length > 1 ? 'm5unusable2' : 'm5unusable', bad.length > 1 ? `${bad.slice(0, -1).join(', ')} ${ctx.t('and')} ${bad[bad.length - 1]}` : bad[0]);
    const trees = comps.filter(c => c.kind === 'tree').length;
    return ctx.html(W.has(T) ? 'm5treesBa' : trees === 1 ? 'm5tree1' : 'm5trees', trees);
  }
  btnCount.addEventListener('click', () => { revealed = !revealed; render(); });
  btnApart.addEventListener('click', () => { apart = !apart; btnApart.textContent = ctx.t(apart ? 'm1together' : 'm1apart'); btnApart.setAttribute('aria-pressed', apart); pose(true); });
  scene.onTurn = () => nameDice();
  btnApart.textContent = ctx.t('m1apart');
  presetBtns.forEach(b => b.addEventListener('click', () => {
    preset = b.dataset.preset;
    load(preset === 'yours' ? ctx.collection() : PRESETS[preset]);
  }));
  /* the sandbox: the tableau, the drawing from Figure 4 to Figure 5, and the link */
  const tray = free ? new Tableau(root.querySelector('.tableau'), name => {
    if (W.has(name)) W.delete(name); else if (W.size < 8) W.add(name); else { say(ctx.t('m5full')); return; }
    preset = null; load([...W]);
  }, { toggle: true }) : null;
  const morph = free ? morphControls(root, gv, ctx.t, () => keep()) : null;
  const btnClear = root.querySelector('[data-act="clear"]');
  if (btnClear) btnClear.addEventListener('click', () => { preset = null; load([]); });
  function keep() {
    const q = `#sandbox?W=${[...W].join(',')}&t=${Math.round(gv.t * 100) / 100}`;
    if (location.hash.startsWith('#sandbox') && location.hash !== q) history.replaceState(null, '', q);
  }
  function fromLink() {
    const q = new URLSearchParams(location.hash.split('?')[1] || '');
    if (q.has('t')) { gv.setT(Number(q.get('t')) || 0); morph.sync(); }
    if (q.has('W')) return [...new Set(q.get('W').split(','))].filter(c => Object.hasOwn(FACES, c)).slice(0, 8);
    return null;
  }

  function layout() {
    const r = cstage.getBoundingClientRect();
    s = Math.round(Math.min(r.width / 3.3, r.height / 3.3));
    for (const d of dice.values()) d.setSize(s);
    pose(false);
  }
  scene.draggable();
  const ro = new ResizeObserver(layout);
  ro.observe(cstage);
  const linked = free ? fromLink() : null;
  if (linked) preset = null;
  load(linked || ctx.collection());
  layout();

  return {
    show() {
      const l = free ? fromLink() : null;
      if (l) { if (l.join() !== [...W].join()) { preset = null; load(l); } }
      else if (preset === 'yours') { const next = ctx.collection(); if (next.join() !== [...W].join()) load(next); }
      if (free) keep();
      gv.recolor(); render();
    },
    relabel() { gv.draw(); render(); if (morph) morph.label(); btnApart.textContent = ctx.t(apart ? 'm1together' : 'm1apart'); },
    recolor() { gv.recolor(); render(); },
    unmount() { ro.disconnect(); if (tray) tray.destroy(); },
  };
}
