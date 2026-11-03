/* Mission II: the graph M. A cube taken from the tableau flies to the cube Ba drawn as in
   Figure 4 and lands where it fits: on the edge between the two corners where it can go, at the
   middle if it fits every corner (the target), nowhere if it fits none (it comes back). The
   drawing then turns into Figure 5, and the collection of Mission I lights up as G_W. The words
   come from the page (ctx.t). */
import { Die, Scene } from './die.js';
import { CUBES, FACES, LAYOUTS } from './cubes.js';
import { buildGraph } from './graph.js';
import { GraphView, morphControls } from './graphview.js';
import { Tableau } from './tableau.js';

export function mountEdges(root, ctx) {
  const T = ctx.target, G = buildGraph(CUBES, T), L = LAYOUTS[T];
  const stage = root.querySelector('.graphStage'), svg = stage.querySelector('svg'), layer = stage.querySelector('.diceLayer');
  const readout = root.querySelector('.readout');
  const btnAll = root.querySelector('[data-act="all"]'), modeBtns = [...root.querySelectorAll('[data-mode]')];
  const next = root.querySelector('.next'), trayBox = root.querySelector('.playTray');
  const gv = new GraphView(svg, G, L);
  const edgeOf = new Map(G.edges.map(e => [e.cube, e]));
  const onM = new Set(), none = new Set();
  const riders = new Map();       // cube -> { el, die }
  let mode = 'eight', W = new Set(ctx.collection());

  gv.titles = {
    edge: (cube, ends) => ctx.t('m2edge', cube).replace('{a}', ends[0]).replace('{b}', ends[1]),
    corner: v => ctx.t('m1slot', v),
  };

  /* ---------- the cubes riding on their edges ---------- */
  const size = () => Math.max(13, Math.min(34, stage.getBoundingClientRect().width / 30));
  function spot(cube) {
    const r = stage.getBoundingClientRect();
    if (cube === T) return [Math.min(70, r.width * 0.08), Math.min(64, r.height * 0.1)];   // the target, in the corner of the stage
    const [x, y] = gv.toScreen(gv.labelPos(cube));
    return [x - r.left, y - r.top];
  }
  function rider(cube) {
    const el = document.createElement('div'); el.className = 'rider';
    const st = document.createElement('div'); st.className = 'stage';
    const sc = new Scene(st), die = sc.add(new Die(FACES[cube], size()));
    const nm = document.createElement('span'); nm.className = 'rname'; nm.textContent = cube;
    el.append(st, nm); layer.appendChild(el);
    el.setAttribute('aria-hidden', 'true');            // the tableau's buttons do the same, for the keyboard
    el.addEventListener('click', () => { if (riders.get(cube) && !riders.get(cube).flying) take(cube); });
    return { el, die, sc };
  }
  function moveTo(r, [x, y], fast = false) { r.el.classList.toggle('fast', fast); r.el.style.left = x + 'px'; r.el.style.top = y + 'px'; }
  function fromTrayPoint(cube) { const [x, y] = tray.centre(cube), s = stage.getBoundingClientRect(); return [x - s.left, y - s.top]; }
  /* each cube on its edge; cubes that would overlap (where edges cross) are nudged apart */
  function placeRiders(fast = true) {
    const list = [...riders].map(([cube, r]) => ({ r, p: spot(cube) })), min = size() * (stage.clientWidth < 600 ? 2.1 : 1.55);
    for (let it = 0; it < 10; it++) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i].p, b = list[j].p, dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 0.01;
      if (d >= min) continue;
      const push = (min - d) / 2, ux = dx / d, uy = dy / d;
      a[0] -= ux * push; a[1] -= uy * push; b[0] += ux * push; b[1] += uy * push;
    }
    for (const { r, p } of list) moveTo(r, p, fast && !r.flying);
  }
  gv.onDraw = () => placeRiders(true);

  const trying = new Set();                  // cubes of no corner, on their way and back
  async function put(cube, quiet = false) {
    if (onM.has(cube)) { take(cube); return; }
    if (trying.has(cube)) return;
    const r = rider(cube);
    moveTo(r, fromTrayPoint(cube), true);
    r.el.getBoundingClientRect();
    if (cube !== T && !edgeOf.has(cube)) {        // it fits no corner: it tries, and comes back
      trying.add(cube);
      moveTo(r, spot(T));
      await wait(650);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) r.el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(9px)' }, { transform: 'translateX(0)' }], { duration: 360 });
      await wait(380);
      moveTo(r, fromTrayPoint(cube));
      await wait(620);
      r.el.remove();
      trying.delete(cube); none.add(cube); refresh();
      if (!quiet) ctx.announce(ctx.t('m2none', cube));
      return;
    }
    r.flying = true;                            // redrawing the graph must not snap it to its edge
    riders.set(cube, r); onM.add(cube);
    refresh();
    moveTo(r, spot(cube));
    setTimeout(() => { r.flying = false; }, 650);
    if (!quiet) {
      const e = edgeOf.get(cube);
      ctx.announce(cube === T ? ctx.t('m2landedT', cube) : ctx.t('m2landed', { x: cube, a: e.ends[0], b: e.ends[1] }));
    }
  }
  function take(cube) {
    const r = riders.get(cube);
    if (r) { r.el.remove(); riders.delete(cube); }
    onM.delete(cube); refresh();
  }
  const wait = ms => new Promise(f => setTimeout(f, ms));

  /* ---------- the state, drawn ---------- */
  function refresh() {
    const shown = [...onM].filter(c => c !== T);
    gv.hideLabels = new Set(riders.keys());
    gv.set({ shown, chosen: shown.filter(c => W.has(c)), halo: onM.has(T) ? G.vertices : [] });
    for (const [c, r] of riders) r.el.classList.toggle('out', !W.has(c));
    for (const name of tray.cells.keys()) {
      const away = mode === 'eight' && !W.has(name);
      tray.set(name, { away, gone: onM.has(name), label: ctx.t(onM.has(name) ? 'm2remove' : none.has(name) ? 'm2none' : 'm2put', name) });
      tray.cells.get(name).b.classList.toggle('none', none.has(name));
    }
    modeBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
    modeBtns.find(b => b.dataset.mode === 'eight').textContent = ctx.t(ctx.fromMission1() ? 'm2your' : 'm1eight');
    readout.textContent = ctx.t('m2count', shown.length);
    next.hidden = ![...W].every(c => onM.has(c));
    trayBox.classList.toggle('eight', mode === 'eight');
    morph.label();
  }

  /* ---------- the controls ---------- */
  const morph = morphControls(root, gv, ctx.t);
  let timers = [];
  const stopAll = () => { timers.forEach(clearTimeout); timers = []; };
  btnAll.addEventListener('click', () => {
    stopAll();
    const offered = [...tray.cells.keys()].filter(n => (mode === 'all' || W.has(n)) && !onM.has(n) && !none.has(n));
    timers = offered.map((n, i) => setTimeout(() => { if (!onM.has(n) && (mode === 'all' || W.has(n))) put(n, true); }, i * 90));
    timers.push(setTimeout(() => ctx.announce(readout.textContent), offered.length * 90 + 800));
  });
  modeBtns.forEach(b => b.addEventListener('click', () => {
    stopAll();
    mode = b.dataset.mode;
    if (mode === 'eight') for (const c of [...onM]) if (!W.has(c)) take(c);
    refresh();
  }));

  const tray = new Tableau(root.querySelector('.tableau'), put);
  const ro = new ResizeObserver(() => { for (const r of riders.values()) { r.die.setSize(size()); r.die.render(); } placeRiders(true); });
  ro.observe(stage);
  refresh();

  return {
    /** the collection may have changed in Mission I */
    show() {
      stopAll();
      const next = new Set(ctx.collection());
      if ([...next].join() !== [...W].join()) { W = next; if (mode === 'eight') for (const c of [...onM]) if (!W.has(c)) take(c); }
      gv.recolor(); refresh(); placeRiders(true);
    },
    relabel() { gv.draw(); refresh(); },
    recolor() { gv.recolor(); },
    unmount() { ro.disconnect(); tray.destroy(); },
  };
}
