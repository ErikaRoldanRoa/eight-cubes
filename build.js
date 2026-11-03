/* Mission I: a 2 x 2 x 2 copy of the target, built from eight cubes.

   The stage holds one scene (parallel projection, turned by dragging): the frame of the copy at
   its centre, the target on one side and the cube in the learner's hand on the other. The target
   and the frame turn with the scene; the cube in the hand stays as the learner turned it. A cube
   taken from Conway's tableau goes to the hand; put at a corner of the frame, it turns into place
   if it can show the target's three faces there, and comes back to the hand if it cannot. Nothing
   tells the learner where a cube fits: the frame does. The words come from the page (ctx.t). */
import { Die, Scene, CORNERS, outerSides, turnFor, transpose, mul, apply, rotX, rotY, I3 } from './die.js';
import { FACES } from './cubes.js';
import { Tableau } from './tableau.js';

/* Conway's eight for a target Xy: the other cubes of the row and of the column of its mirror Yx
   (Section 2 of the paper); for Ba, row A and column b, without Ab. */
export function conwayEight(target) {
  const mirror = target[1].toUpperCase() + target[0].toLowerCase();
  return Object.keys(FACES).filter(n => n !== mirror && (n[0] === mirror[0] || n[1] === mirror[1]));
}

export function mountBuild(root, ctx) {
  const T = ctx.target, TF = FACES[T];
  const stageEl = root.querySelector('.buildStage');
  const trayEl = root.querySelector('.tableau');
  const readout = root.querySelector('.readout');
  const btnApart = root.querySelector('[data-act="apart"]');
  const btnEmpty = root.querySelector('[data-act="empty"]');
  const btnView = root.querySelector('[data-act="view"]'), next = root.querySelector('.next'), trayBox = root.querySelector('.playTray');
  const modeBtns = [...root.querySelectorAll('[data-mode]')];
  const labTarget = stageEl.querySelector('.lab-target'), labHand = stageEl.querySelector('.lab-hand'), hint = stageEl.querySelector('.stageHint');
  const eight = new Set(conwayEight(T));

  let s = 80, tall = false, apart = false, mode = 'eight';
  const scene = new Scene(stageEl);
  const target = scene.add(new Die(TF, s));
  target.el.classList.add('target');
  target.el.setAttribute('aria-hidden', 'true');
  let hand = null;                 // { name, die, Rv }: Rv, the turn as seen (view coordinates)
  const model = new Map();         // corner index -> { name, die }
  const ghosts = CORNERS.map((c, i) => {
    const g = new Die(TF, s), outer = new Set(outerSides(c));
    g.el.classList.add('ghost');
    g.faceEls.forEach((f, side) => {
      if (outer.has(side)) f.classList.add('outer');
      else { f.className = `face ${f.classList[1]}`; f.textContent = ''; }
    });
    g.el.tabIndex = 0;
    g.el.setAttribute('role', 'button');
    g.el.dataset.corner = i;
    scene.add(g);
    return g;
  });

  /* ---------- geometry ---------- */
  const h = () => (apart ? 0.84 : 0.53) * s;
  const cornerPos = i => CORNERS[i].map(v => v * h());
  const targetView = () => (tall ? [-1.25 * s, 2.5 * s, 0] : [-2.9 * s, 0.1 * s, 0]);
  const handView = () => (tall ? [1.25 * s, 2.5 * s, 0] : [2.9 * s, 0.1 * s, 0]);
  const V0 = scene.V;              // the view the tableau's cubes are drawn in

  function layout(smooth = false) {
    const r = stageEl.getBoundingClientRect();
    tall = r.width < 640 || r.width < 1.45 * r.height;
    // pulled apart, the copy needs more room: the cubes get smaller
    s = Math.round(tall ? Math.min(r.width / 4.4, r.height / (apart ? 6.6 : 5.7)) : Math.min(r.width / 7.6, r.height / (apart ? 4.9 : 3.9)));
    scene.el.style.top = tall ? '67%' : '52%';
    for (const d of [target, ...ghosts, ...[...model.values()].map(m => m.die), ...(hand ? [hand.die] : [])]) d.setSize(s);
    place(smooth);
  }
  /* every die at its place, at once or smoothly */
  function place(smooth = true) {
    target.place(I3, scene.fromView(targetView()), 1);
    ghosts.forEach((g, i) => { g.place(I3, cornerPos(i), 1); g.el.hidden = model.has(i); });
    for (const [i, m] of model) {
      const R = turnFor(FACES[m.name], TF, CORNERS[i]);
      if (smooth) m.die.move(R, cornerPos(i), 1, 450); else m.die.place(R, cornerPos(i), 1);
    }
    if (hand && !hand.busy) hand.die.place(mul(transpose(scene.V), hand.Rv), scene.fromView(handView()), 1);
    labels();
  }
  function labels() {
    const r = stageEl.getBoundingClientRect(), o = scene.el.getBoundingClientRect();
    labHand.textContent = hand ? ctx.t('m1hand') : model.size === 8 ? '' : ctx.t('m1handEmpty');
    const put = (el, v) => {
      el.style.maxWidth = `${tall ? 2.3 * s : 2.6 * s}px`;
      const half = el.offsetWidth / 2, x = o.left - r.left + v[0];
      el.style.left = `${Math.max(half + 8, Math.min(r.width - half - 8, x))}px`;   // inside the stage
      el.style.top = `${o.top - r.top - v[1] + (tall ? 0.8 : 0.95) * s}px`;
    };
    put(labTarget, targetView());
    put(labHand, handView());
  }
  scene.onTurn = () => { if (hand && !hand.busy) hand.die.place(mul(transpose(scene.V), hand.Rv), scene.fromView(handView()), 1); target.place(I3, scene.fromView(targetView()), 1); };

  /* ---------- the tableau ---------- */
  let tray = null;
  const where = name => (hand && hand.name === name ? 'hand' : [...model.values()].some(m => m.name === name) ? 'model' : 'tray');
  function trayState() {
    for (const name of tray.cells.keys()) {
      const away = mode === 'eight' && !eight.has(name), w = where(name);
      tray.set(name, { away, gone: w !== 'tray' || landing.has(name),
        label: away ? ctx.t('m1away', name) : `${ctx.t(w === 'tray' ? 'm1take' : 'm1putBack', name)}: ${facesSaid(FACES[name])}` });
    }
    modeBtns.forEach(m => m.setAttribute('aria-pressed', m.dataset.mode === mode));
    const n = model.size;
    readout.textContent = n === 8 ? ctx.t('m1done') : ctx.t('m1filled', n);
    readout.classList.toggle('done', n === 8);
    root.classList.toggle('complete', n === 8);
    btnEmpty.disabled = n === 0 && !hand;
    btnApart.textContent = ctx.t(apart ? 'm1together' : 'm1apart');
    next.hidden = n !== 8;
    trayBox.classList.toggle('eight', mode === 'eight');
    trayBox.classList.toggle('done', n === 8);
    ghosts.forEach((g, i) => g.el.setAttribute('aria-label', `${ctx.t('m1slot', ctx.place(CORNERS[i]))}: ${ctx.t('m1shows', facesSaid(TF, outerSides(CORNERS[i])))}`));
    for (const [, m] of model) m.die.el.setAttribute('aria-label', ctx.t('m1placed', m.name));
    if (ctx.onChange) ctx.onChange(collection());
    labels();
  }
  const collection = () => ({ W: [...model.values()].map(m => m.name), placement: new Map([...model].map(([i, m]) => [i, m.name])) });

  /* ---------- moving cubes ---------- */
  function cellView(name) {
    const [x, y] = tray.centre(name), o = scene.el.getBoundingClientRect();
    return [x - o.left, -(y - o.top), 0];
  }
  function newDie(name) {
    const die = scene.add(new Die(FACES[name], s));
    die.el.classList.add('cube');
    die.el.dataset.name = name;
    asButton(die, false);
    return die;
  }
  /* only a cube in the frame is a control (to take it back); in the hand it is drawn only */
  function asButton(die, on) {
    if (on) { die.el.tabIndex = 0; die.el.setAttribute('role', 'button'); die.el.removeAttribute('aria-hidden'); }
    else { die.el.removeAttribute('tabindex'); die.el.removeAttribute('role'); die.el.removeAttribute('aria-label'); die.el.setAttribute('aria-hidden', 'true'); }
  }
  /* the cube in the hand, at its place beside the frame, as it was turned */
  function settleHand(m) {
    if (hand !== m) return;
    m.busy = false;
    m.die.place(mul(transpose(scene.V), m.Rv), scene.fromView(handView()), 1);
    if (pending !== null) { const i = pending; pending = null; tryCorner(i); }
  }
  const landing = new Set();
  async function toTray(m) {
    const { die, name } = m, k = tray.dieSize(name) / s;
    m.busy = true; landing.add(name); asButton(die, false);
    await die.move(mul(transpose(scene.V), V0), scene.fromView(cellView(name)), k, 420);
    scene.remove(die); landing.delete(name);
    trayState();
  }
  function fromTray(name, ev) {
    if (landing.has(name)) return;                 // still flying back to its cell
    const w = where(name);
    if (w === 'hand') { const m = hand; hand = null; toTray(m); trayState(); return; }
    if (w === 'model') { const [i, m] = [...model].find(([, x]) => x.name === name); model.delete(i); place(); toTray(m); trayState(); return; }
    if (hand) { const m = hand; hand = null; toTray(m); }
    const die = newDie(name), k = tray.dieSize(name) / s;
    die.el.classList.add('hand');
    die.place(mul(transpose(scene.V), V0), scene.fromView(cellView(name)), k);
    hand = { name, die, Rv: V0, busy: true };
    trayState();
    const me = hand;
    const keyboard = ev && ev.detail === 0;          // with the keyboard, the focus goes on to the frame
    die.move(mul(transpose(scene.V), V0), scene.fromView(handView()), 1, 520).then(() => {
      settleHand(me);
      if (keyboard) { const g = ghosts.find(x => !x.el.hidden); if (g) g.el.focus({ preventScroll: true }); }
    });
  }
  let pending = null, misses = 0;
  async function tryCorner(i) {
    if (!hand) return;
    if (hand.busy) { pending = i; return; }
    const m = hand, R = turnFor(FACES[m.name], TF, CORNERS[i]);
    m.busy = true;
    if (R) {
      hand = null;
      if (model.has(i)) { const old = model.get(i); model.delete(i); toTray(old); }
      const keyboard = document.activeElement === ghosts[i].el;
      model.set(i, m);
      m.die.el.classList.remove('hand'); m.die.el.classList.add('inmodel');
      asButton(m.die, true);
      ghosts[i].el.classList.remove('hot');
      trayState();
      misses = 0;
      await m.die.move(R, cornerPos(i), 1, 700);   // false if pulled apart or moved meanwhile: place() carries it on
      m.busy = false;
      if (model.get(i) === m) {
        ghosts[i].el.hidden = true;
        if (keyboard) focusNext();
        if (model.size === 8) turnOnce();
      }
      return;
    }
    // it does not fit: it tries, and comes back (any other move of the cube stops this)
    ctx.announce(ctx.t('m1nofit', m.name));
    if (++misses >= 2) { hint.classList.remove('nudge'); void hint.offsetWidth; hint.classList.add('nudge'); }
    ghosts[i].el.classList.add('nofit');
    setTimeout(() => ghosts[i].el.classList.remove('nofit'), 800);
    const Rw = m.die.R, p = CORNERS[i].map(v => v * (h() + 0.62 * s));   // just outside its corner
    const axis = apply(transpose(scene.V), [0, 0, 1]), wob = a => mul(axisTurn(axis, a), Rw);
    for (const [R1, p1, ms] of [[Rw, p, 380], [wob(0.22), p, 110], [wob(-0.22), p, 140], [Rw, p, 110]]) {
      if (!(await m.die.move(R1, p1, 1, ms))) return;
    }
    if (!(await m.die.move(mul(transpose(scene.V), m.Rv), scene.fromView(handView()), 1, 420))) return;
    settleHand(m);
  }
  function fromModel(i) {
    const m = model.get(i);
    if (!m || m.busy) return;
    const keyboard = document.activeElement === m.die.el;
    if (hand) { const h0 = hand; hand = null; toTray(h0); }
    model.delete(i);
    m.die.el.classList.remove('inmodel'); m.die.el.classList.add('hand');
    asButton(m.die, false);
    m.Rv = mul(scene.V, m.die.R);
    hand = m; m.busy = true;
    place(); trayState();
    if (keyboard) ghosts[i].el.focus({ preventScroll: true });   // the corner it left, now empty
    m.die.move(m.die.R, scene.fromView(handView()), 1, 480).then(() => settleHand(m));
  }
  /* with the keyboard: after a cube is placed, the next cube of the tableau (or the next mission) */
  function focusNext() {
    const free = [...tray.cells.entries()].find(([n, c]) => where(n) === 'tray' && !c.b.disabled);
    (free ? free[1].b : next.hidden ? stageEl : next).focus({ preventScroll: true });
  }
  /* the copy, once finished, turns once about itself: every side shows Ba */
  function turnOnce() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const y0 = scene.yaw, t0 = performance.now();
    const step = now => { const u = Math.min(1, (now - t0) / 2600), e = u * u * (3 - 2 * u); scene.turn(y0 + e * 2 * Math.PI, scene.pitch); if (u < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  /* what the faces show, in words, for screen readers: [top, bottom, front, back, right, left] */
  const SIDEKEY = ['sTop', 'sBottom', 'sFront', 'sBack', 'sRight', 'sLeft'];
  const facesSaid = (faces, sides = [0, 2, 4, 5, 3, 1]) => sides.map(i => `${faces[i]} ${ctx.t(SIDEKEY[i])}`).join(', ');
  function axisTurn(u, a) {             // a turn by angle a about the unit axis u
    const [x, y, z] = u, c = Math.cos(a), sn = Math.sin(a), C = 1 - c;
    return [[c + x * x * C, x * y * C - z * sn, x * z * C + y * sn],
            [y * x * C + z * sn, c + y * y * C, y * z * C - x * sn],
            [z * x * C - y * sn, z * y * C + x * sn, c + z * z * C]];
  }

  /* ---------- pointer: a click picks, a drag turns (the scene, or the cube in the hand) ---------- */
  let press = null;
  stageEl.addEventListener('pointerdown', ev => {
    if (ev.button !== 0 || !ev.isPrimary) return;
    const onHand = hand && ev.target.closest('.die.hand') === hand.die.el;
    press = { x: ev.clientX, y: ev.clientY, moved: false, onHand, yaw: scene.yaw, pitch: scene.pitch, Rv: hand && hand.Rv, target: ev.target };
    stageEl.setPointerCapture(ev.pointerId);
  });
  stageEl.addEventListener('pointermove', ev => {
    if (!press) return;
    const dx = ev.clientX - press.x, dy = ev.clientY - press.y;
    if (!press.moved && Math.hypot(dx, dy) < 6) return;
    press.moved = true;
    if (press.onHand && hand && !hand.busy) {
      hand.Rv = mul(mul(rotX(dy * 0.01), rotY(dx * 0.01)), press.Rv);
      hand.die.place(mul(transpose(scene.V), hand.Rv), hand.die.p, 1);
    } else {
      stageEl.classList.add('turning');
      scene.turn(press.yaw + dx * 0.008, press.pitch + dy * 0.008);
    }
  });
  const release = () => {
    if (press && !press.moved) activate(press.target);
    press = null; stageEl.classList.remove('turning');
  };
  stageEl.addEventListener('pointerup', release);
  stageEl.addEventListener('pointercancel', () => { press = null; stageEl.classList.remove('turning'); });
  function activate(el) {
    const g = el.closest('.die.ghost'), c = el.closest('.die.inmodel');
    if (g) tryCorner(Number(g.dataset.corner));
    else if (c) {
      const e = [...model].find(([, m]) => m.die.el === c);
      if (!e) return;
      if (hand) tryCorner(e[0]);      // a cube in the hand: the placed cube marks the corner to try
      else fromModel(e[0]);           // an empty hand: the placed cube comes back to it
    }
  }
  stageEl.addEventListener('keydown', ev => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      if (ev.target.closest('.die')) { ev.preventDefault(); activate(ev.target); }
      return;
    }
    const k = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2] }[ev.key];
    if (k) { ev.preventDefault(); scene.turn(scene.yaw + k[0], scene.pitch + k[1]); }
  });
  stageEl.addEventListener('pointerover', ev => { const g = ev.target.closest('.die.ghost'); ghosts.forEach(x => x.el.classList.toggle('hot', x.el === g && !!hand)); });
  stageEl.addEventListener('pointerleave', () => ghosts.forEach(x => x.el.classList.remove('hot')));

  /* ---------- the buttons ---------- */
  btnApart.addEventListener('click', () => { apart = !apart; layout(true); trayState(); });
  btnEmpty.addEventListener('click', () => {
    if (hand) { const m = hand; hand = null; toTray(m); }
    for (const [i, m] of [...model]) { model.delete(i); toTray(m); }
    place(); trayState();
  });
  btnView.addEventListener('click', () => {
    const from = [scene.yaw, scene.pitch], to = [-0.6, 0.44], t0 = performance.now();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { scene.turn(...to); return; }
    const step = now => { const u = Math.min(1, (now - t0) / 500), e = u * u * (3 - 2 * u); scene.turn(from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e); if (u < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  modeBtns.forEach(b => b.addEventListener('click', () => {
    mode = b.dataset.mode;
    if (mode === 'eight') {
      if (hand && !eight.has(hand.name)) { const m = hand; hand = null; toTray(m); }
      for (const [i, m] of [...model]) if (!eight.has(m.name)) { model.delete(i); toTray(m); }
      place();
    }
    trayState();
  }));

  tray = new Tableau(trayEl, fromTray);
  const ro = new ResizeObserver(() => layout());
  ro.observe(stageEl);
  layout(); trayState();

  return {
    relabel() { trayState(); },
    unmount() { ro.disconnect(); tray.destroy(); },
  };
}
