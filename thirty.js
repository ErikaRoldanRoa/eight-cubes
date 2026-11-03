/* The thirty cubes: Conway's tableau (Figure 1) in the hand. The chosen cube turns on the stage with
   its eight corner numbers at its corners (Figure 2); its mirror image can stand beside it, across a
   mirror; as a target, the tableau shows which cubes fit two of its corners and which fit none.
   The words come from the page (ctx.t). */
import { Die, Scene, I3, mul, apply } from './die.js';
import { CUBES, FACES } from './cubes.js';
import { cornerNumbers } from './corners.js';
import { buildGraph } from './graph.js';
import { conwayEight } from './build.js';
import { Tableau } from './tableau.js';

const CORNER8 = [];   // in the order of cornerNumbers: top/bottom, front/back, right/left
for (const y of [1, -1]) for (const z of [1, -1]) for (const x of [1, -1]) CORNER8.push([x, y, z]);
const mirrorFaces = f => [f[0], f[1], f[2], f[3], f[5], f[4]];
const mirrorName = n => n[1].toUpperCase() + n[0].toLowerCase();

export function mountThirty(root, ctx) {
  const stage = root.querySelector('.cubeStage'), labels = stage.querySelector('.cornerLabels');
  const nameEl = root.querySelector('.cname'), lines = root.querySelector('.cubeLines');
  const btnMirror = root.querySelector('[data-act="mirror"]'), btnTarget = root.querySelector('[data-act="target"]');
  const scene = new Scene(stage);
  let sel = 'Ba', mirror = false, asTarget = false, why = false, s = 90, die = null, twin = null;
  const glass = document.createElement('div'); glass.className = 'mirrorPlane'; scene.el.appendChild(glass);

  function load() {
    if (die) scene.remove(die);
    if (twin) scene.remove(twin);
    die = scene.add(new Die(FACES[sel], s));
    twin = scene.add(new Die(mirrorFaces(FACES[sel]), s));
    die.el.setAttribute('aria-hidden', 'true'); twin.el.setAttribute('aria-hidden', 'true');
    place();
    render();
  }
  function place() {
    const d = mirror ? 0.95 * s : 0;
    die.place(I3, [-d, 0, 0], 1);
    twin.place(I3, [d, 0, 0], 1);
    twin.el.style.display = mirror ? '' : 'none';
    glass.style.display = mirror ? '' : 'none';
    glass.style.setProperty('--s', s + 'px');
    corners();
  }
  /* the corner numbers of the chosen cube, each tied to its corner by a short line; the corner at
     the back, hidden by the cube, has none (as in Figure 2, whose hidden corner is drawn apart) */
  function corners() {
    labels.innerHTML = '';
    const r = stage.getBoundingClientRect(), o = scene.el.getBoundingClientRect();
    const svgL = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svgL.setAttribute('class', 'leaders'); svgL.setAttribute('width', r.width); svgL.setAttribute('height', r.height);
    labels.appendChild(svgL);
    const nums = cornerNumbers(FACES[sel]), VR = mul(scene.V, die.R), Vp = apply(scene.V, die.p);
    const screen = v => [o.left - r.left + v[0] + Vp[0], o.top - r.top - (v[1] + Vp[1])];
    const [ox, oy] = screen([0, 0, 0]);
    CORNER8.forEach((c, i) => {
      if (apply(VR, c)[2] < -1.05) return;
      const [cx, cy] = screen(apply(VR, c.map(v => v * 0.5 * s)));
      const dx = cx - ox, dy = cy - oy, dl = Math.hypot(dx, dy) || 1, lx = cx + dx / dl * 30, ly = cy + dy / dl * 22;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      line.setAttribute('d', `M${cx},${cy} L${cx + (lx - cx) * 0.6},${cy + (ly - cy) * 0.6}`);
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('cx', cx); dot.setAttribute('cy', cy); dot.setAttribute('r', 3);
      svgL.append(line, dot);
      const el = document.createElement('span');
      el.className = 'clab';
      el.textContent = nums[i];
      el.style.left = `${lx}px`; el.style.top = `${ly}px`;
      labels.appendChild(el);
    });
  }
  scene.onTurn = () => { if (die) corners(); };

  function render() {
    nameEl.textContent = sel;
    const f = FACES[sel], and = ctx.t('and');
    const opp = [[f[0], f[1]], [f[2], f[3]], [f[4], f[5]]].map(([a, b]) => `${a} ${and} ${b}`).join(', ');
    const out = [ctx.t('c4mirror', mirrorName(sel)), ctx.t('c4corners', CUBES[sel].slice().sort().join('\u00a0· ')), ctx.t('c4opp', opp)];
    if (f[0] + f[1] === 7 && f[2] + f[3] === 7 && f[4] + f[5] === 7) out.push(ctx.t('c4dice'));
    if (asTarget) out.push(ctx.t('c4target', sel));
    lines.innerHTML = '';
    for (const l of out) { const p = document.createElement('p'); p.textContent = l; lines.appendChild(p); }
    // why those cubes: only when asked, so that the tableau's marks speak first
    if (asTarget) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'pill why'; b.textContent = ctx.t('c4why'); b.setAttribute('aria-pressed', why);
      b.addEventListener('click', () => { why = !why; render(); lines.querySelector('.why').focus({ preventScroll: true }); });
      lines.appendChild(b);
      if (why) { const p = document.createElement('p'); p.textContent = ctx.t('c4whyText'); lines.appendChild(p); }
    }
    btnMirror.setAttribute('aria-pressed', mirror);
    btnTarget.setAttribute('aria-pressed', asTarget);
    const G = asTarget ? buildGraph(CUBES, sel) : null, eight = asTarget ? new Set(conwayEight(sel)) : null;
    for (const n of tray.cells.keys()) {
      const mark = G && G.unusable.includes(n) ? ctx.t('c4none') : eight && eight.has(n) ? ctx.t('c4eight') : '';
      tray.set(n, { on: n === sel, label: ctx.t('c4pick', n) + (mark ? ` (${mark})` : '') });
      const b = tray.cells.get(n).b;
      b.classList.toggle('none', !!G && G.unusable.includes(n));
      b.classList.toggle('eight', !!eight && eight.has(n));
      b.classList.toggle('mirrorOf', mirror && n === mirrorName(sel));
    }
  }
  btnMirror.addEventListener('click', () => { mirror = !mirror; place(); render(); });
  btnTarget.addEventListener('click', () => { asTarget = !asTarget; why = false; render(); });
  const tray = new Tableau(root.querySelector('.tableau'), n => { sel = n; why = false; load(); }, { toggle: true });

  function layout() {
    const r = stage.getBoundingClientRect();
    s = Math.round(Math.min(r.width / 4.6, r.height / 2.6));
    if (die) { die.setSize(s); twin.setSize(s); place(); }
  }
  scene.draggable();
  const ro = new ResizeObserver(layout);
  ro.observe(stage);
  layout();
  load();
  return { relabel() { render(); corners(); }, unmount() { ro.disconnect(); tray.destroy(); } };
}
