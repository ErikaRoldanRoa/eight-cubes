/* The graph M of a target, drawn in SVG: its corners at their places in Figure 4 (on the cube) or
   in Figure 5 (redrawn so that its cycles show), and every drawing in between (t from 0 to 1).
   The corners can be dragged. The page says which edges are shown, which cubes make the collection
   W, and which placement the arrows show; it gives the words (titles) and the colors (CSS custom
   properties). Nothing here is a word on the page. */
import { components } from './graph.js';

const NS = 'http://www.w3.org/2000/svg';
const FRAC = { ad: 0.27, ae: 0.36, ac: 0.64, af: 0.73 };   // where a pair's labels sit along it in Figure 4
const OTHER = ['--c4', '--c5', '--c6'];
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
};

function fit(layout, W, H, pad) {
  const xs = Object.values(layout).map(p => p[0]), ys = Object.values(layout).map(p => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const s = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (y1 - y0));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return Object.fromEntries(Object.entries(layout).map(([v, [x, y]]) => [v, [W / 2 + (x - cx) * s, H / 2 - (y - cy) * s]]));
}

export class GraphView {
  /** svg: an empty <svg>; graph: buildGraph(...); layout: LAYOUTS[target] (cube, cycles, place). */
  constructor(svg, graph, layout, { width = 1000, height = 700, pad = 70 } = {}) {
    this.svg = svg; this.G = graph; this.W = width; this.H = height;
    svg.replaceChildren();                                   // an svg holds one drawing
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.classList.add('gv');
    this.A = fit(layout.cube, width, height, pad);
    this.B = fit(layout.cycles, width, height, pad);
    this.t = 0;
    this.drag = Object.fromEntries(graph.vertices.map(v => [v, [0, 0]]));
    this.shown = new Set(graph.edges.map(e => e.cube));   // the edges drawn
    this.chosen = new Set();                             // the collection W
    this.placement = null;                               // Map corner -> cube, for the arrows
    this.halo = new Set();                               // corners ringed (where the target can go)
    this.guides = true;                                  // the cube's outline, in Figure 4
    this.hideLabels = new Set();                         // names the page draws itself
    this.onCorner = null; this.onEdge = null; this.onDraw = null;
    this.titles = { edge: (cube, ends) => `${cube}: ${ends.join(' · ')}`, corner: v => v };

    this.layerGuide = el('g', { class: 'guides' }, svg);
    this.layerEdges = el('g', {}, svg);
    this.layerLabels = el('g', {}, svg);
    this.layerVerts = el('g', {}, svg);
    // the cube's outline: the twelve edges of the cube Ba, between corners that differ in one place
    this.guideLines = [];
    const place = layout.place, axes = v => place[v].split(' ');
    for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
      const a = graph.vertices[i], b = graph.vertices[j];
      if (axes(a).filter((w, k) => w !== axes(b)[k]).length === 1) this.guideLines.push([a, b, el('path', {}, this.layerGuide)]);
    }
    this.byEnds = {};
    for (const e of graph.edges) (this.byEnds[e.ends.join('-')] = this.byEnds[e.ends.join('-')] || []).push(e.cube);
    /* the four pairs of cubes with the same two corner numbers keep the colors they have for Ba in
       Figures 3 to 5, by the corners of the cube they join */
    const PAIRCOLOR = { 'bottom back left|top front right': 'ac', 'bottom front left|top back right': 'ad',
      'bottom back right|top front left': 'ae', 'bottom front right|top back left': 'af' };
    this.pairOf = {};
    for (const [ends, cubes] of Object.entries(this.byEnds)) if (cubes.length === 2) {
      const c = PAIRCOLOR[ends.split('-').map(v => layout.place[v]).sort().join('|')];
      for (const cube of cubes) this.pairOf[cube] = c;
    }
    this.edgeShapes = new Map();
    for (const e of graph.edges) {
      const hit = el('path', { class: 'edge-hit' }, this.layerEdges);
      const line = el('path', { class: 'edge' }, this.layerEdges);
      const head = el('path', { class: 'head' }, this.layerEdges);
      const label = el('text', { class: 'elabel', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, this.layerLabels);
      label.textContent = e.cube;
      const title = el('title', {}, hit);
      hit.addEventListener('click', () => this.onEdge && this.onEdge(e.cube));
      this.edgeShapes.set(e.cube, { e, hit, line, head, label, title });
    }
    this.vertShapes = new Map();
    for (const v of graph.vertices) {
      const g = el('g', { class: 'vertex' }, this.layerVerts);
      const ring = el('circle', { r: 31, class: 'ring' }, g);
      const dot = el('circle', { r: 25, class: 'dot' }, g);
      const tx = el('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central' }, g); tx.textContent = v;
      const title = el('title', {}, g);
      this.vertShapes.set(v, { g, ring, dot, title });
      this.dragAndClick(g, v);
    }
    this.recolor();
    new ResizeObserver(() => this.draw()).observe(svg);      // the sizes follow the width on the screen
  }

  /** Make the corners keyboard controls (when a click on a corner does something), or not. */
  cornerControls(on, which = null) {      // which: the corners that are controls (all when null)
    for (const [v, { g }] of this.vertShapes) {
      if (on && (!which || which.has(v))) { g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); }
      else { g.removeAttribute('tabindex'); g.removeAttribute('role'); }
    }
  }
  pos(v) {
    const [a, b, d, t] = [this.A[v], this.B[v], this.drag[v], this.t];
    return [a[0] + (b[0] - a[0]) * t + d[0], a[1] + (b[1] - a[1]) * t + d[1]];
  }
  /** a point of the drawing, on the screen */
  toScreen([x, y]) { const r = this.svg.getBoundingClientRect(); return [r.left + x / this.W * r.width, r.top + y / this.H * r.height]; }
  setT(t) { this.t = Math.max(0, Math.min(1, t)); this.draw(); }
  undrag() { this.drag = Object.fromEntries(this.G.vertices.map(v => [v, [0, 0]])); this.draw(); }
  set({ shown, chosen, placement, halo } = {}) {
    if (shown) this.shown = new Set(shown);
    if (chosen) this.chosen = new Set(chosen);
    if (placement !== undefined) this.placement = placement;
    if (halo) this.halo = new Set(halo);
    this.comps = components(this.G, this.chosen);
    this.draw();
  }
  compOf(v) { return (this.comps || []).findIndex(c => c.corners.includes(v)); }
  /** The color of a component of G_W: a component that is exactly one of the four pairs keeps the
      pair's color; an isolated corner is gray; the other components take colors no pair uses. */
  compColor(i) {
    const c = this.comps[i];
    if (!c) return this.colors.edge;
    // a component whose cycle is one of the four pairs keeps that pair's color, wherever it is drawn
    const pair = d => {
      const keys = new Set(d.edges.map(e => this.pairOf[e.cube]).filter(Boolean)), both = [...keys].filter(k => d.edges.filter(e => this.pairOf[e.cube] === k).length === 2);
      return both.length === 1 && d.edges.length === d.corners.length ? both[0] : null;
    };
    const p = pair(c);
    if (p) return this.colors[p];
    if (!c.edges.length) return this.colors.c7;
    const k = this.comps.slice(0, i).filter(d => d.edges.length && !pair(d)).length;
    return this.colors[['c4', 'c5', 'c6'][k % 3]];
  }
  /** Read the colors again (after a change of skin). */
  recolor() {
    this.colors = Object.fromEntries(['ae', 'ad', 'ac', 'af', 'target', 'edge', 'faint', 'c4', 'c5', 'c6', 'c7', 'panel', 'text'].map(k => [k, css('--' + k)]));
    this.colors.stage = css('--stage-bg');
    this.comps = components(this.G, this.chosen);
    this.draw();
  }
  /** Where a cube's name sits along its edge. */
  labelPos(cube) {
    const s = this.edgeShapes.get(cube);
    return s ? s.labelAt : null;
  }

  /** Units of the drawing per pixel on the screen: labels and corners keep a readable size. */
  unitsPerPx() { const w = this.svg.getBoundingClientRect().width; return w > 0 ? this.W / w : 1; }

  draw() {
    const any = this.chosen.size > 0, ur = this.unitsPerPx();
    const R = Math.max(25, 15 * ur), fontV = Math.max(16, 13 * ur), fontE = Math.max(19, 12 * ur);
    const off = fontE * 0.85, wOn = Math.max(5.5, 3 * ur), wOff = Math.max(2.5, 1.6 * ur);
    const hl = Math.max(14, 9 * ur), hw = Math.max(7.5, 5 * ur);
    const covered = new Set(this.G.edges.filter(e => this.shown.has(e.cube)).map(e => e.ends.join('-')));
    for (const [a, b, path] of this.guideLines) {
      const [ax, ay] = this.pos(a), [bx, by] = this.pos(b);
      path.setAttribute('d', `M${ax},${ay} L${bx},${by}`);
      path.style.display = covered.has([a, b].sort().join('-')) ? 'none' : '';   // an edge drawn over it says more
    }
    this.layerGuide.style.opacity = this.guides ? String(Math.max(0, 1 - this.t * 1.6)) : '0';
    for (const [cube, s] of this.edgeShapes) {
      const [a, b] = s.e.ends, [ax, ay] = this.pos(a), [bx, by] = this.pos(b);
      const twin = this.byEnds[s.e.ends.join('-')], side = twin.length === 2 ? (twin[0] === cube ? 1 : -1) : 0;
      const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      const bend = side * Math.min(30, len * 0.12);
      const mx = (ax + bx) / 2 + nx * bend * 2, my = (ay + by) / 2 + ny * bend * 2;
      const d = side ? `M${ax},${ay} Q${mx},${my} ${bx},${by}` : `M${ax},${ay} L${bx},${by}`;
      const visible = this.shown.has(cube), on = this.chosen.has(cube), i = on ? this.compOf(a) : -1;
      const base = this.pairOf[cube] ? this.colors[this.pairOf[cube]] : this.colors.edge;
      for (const x of [s.hit, s.line, s.head]) x.style.display = visible ? '' : 'none';
      s.label.style.display = visible && !this.hideLabels.has(cube) ? '' : 'none';
      s.hit.setAttribute('d', d);
      s.line.setAttribute('d', d);
      s.line.setAttribute('stroke', on ? this.compColor(i) : any ? this.colors.edge : base);
      s.line.setAttribute('stroke-opacity', on || !any ? 1 : 0.5);
      s.line.setAttribute('stroke-width', on ? wOn : wOff);
      const u = side ? 0.5 + (FRAC[this.pairOf[cube]] - 0.5) * (1 - this.t) : 0.5;
      const qb = (p0, p1, p2) => (1 - u) * (1 - u) * p0 + 2 * (1 - u) * u * p1 + u * u * p2;
      // the name of the cube sits beside its edge, outside a pair's lens, never on the line
      const cx = side ? qb(ax, mx, bx) : (ax + bx) / 2, cy = side ? qb(ay, my, by) : (ay + by) / 2;
      const sg = side || 1, lx = cx + sg * nx * off, ly = cy + sg * ny * off;
      s.labelAt = [cx, cy];
      s.label.setAttribute('x', lx); s.label.setAttribute('y', ly);
      s.label.style.fontSize = fontE + 'px';
      s.label.classList.toggle('on', on);
      s.label.classList.toggle('dim', any && !on);
      s.title.textContent = this.titles.edge(cube, s.e.ends);
      let headD = '';
      if (on && this.placement) {
        const at = this.placement.get(a) === cube ? a : this.placement.get(b) === cube ? b : null;
        if (at) {
          const [px, py] = this.pos(at), from = side ? [mx, my] : at === a ? [bx, by] : [ax, ay];
          const ux = px - from[0], uy = py - from[1], ul = Math.hypot(ux, uy) || 1;
          const tipx = px - ux / ul * (R + 4), tipy = py - uy / ul * (R + 4);
          const wx = -uy / ul * hw, wy = ux / ul * hw, bx2 = tipx - ux / ul * hl, by2 = tipy - uy / ul * hl;
          headD = `M${bx2 + wx},${by2 + wy} L${tipx},${tipy} L${bx2 - wx},${by2 - wy}`;
        }
      }
      s.head.setAttribute('d', headD);
      s.head.setAttribute('stroke', on ? this.compColor(i) : 'none');
      s.head.setAttribute('stroke-width', wOn * 0.82);
    }
    for (const [v, s] of this.vertShapes) {
      const [x, y] = this.pos(v);
      s.g.setAttribute('transform', `translate(${x},${y})`);
      s.dot.setAttribute('r', R); s.ring.setAttribute('r', R + Math.max(6, 3.5 * ur));
      s.ring.setAttribute('stroke-width', Math.max(5, 3 * ur));
      s.g.querySelector('text').style.fontSize = fontV + 'px';
      const i = this.compOf(v), c = this.comps && this.comps[i];
      s.dot.style.fill = any && c && c.edges.length ? `color-mix(in srgb, ${this.compColor(i)} 24%, ${this.colors.stage})` : this.colors.stage;
      const ring = this.halo.has(v) || (this.placement && this.placement.get(v) === this.G.target);
      s.ring.setAttribute('stroke', ring ? this.colors.target : 'none');
      s.title.textContent = this.titles.corner(v);
    }
    if (this.onDraw) this.onDraw();
  }

  dragAndClick(g, v) {
    let start = null;
    // a finger on a corner drags the corner; anywhere else on the drawing it scrolls the page
    g.addEventListener('touchstart', ev => ev.preventDefault(), { passive: false });
    g.addEventListener('pointerdown', ev => {
      if (ev.button !== 0 || !ev.isPrimary) return;
      g.setPointerCapture(ev.pointerId); g.classList.add('drag');
      start = { p: this.svgPoint(ev), d: this.drag[v].slice(), moved: false };
    });
    g.addEventListener('pointermove', ev => {
      if (!start) return;
      const p = this.svgPoint(ev), dx = p[0] - start.p[0], dy = p[1] - start.p[1];
      if (Math.hypot(dx, dy) > 4) start.moved = true;
      if (start.moved) { this.drag[v] = [start.d[0] + dx, start.d[1] + dy]; this.draw(); if (this.onDragged) this.onDragged(); }
    });
    const end = () => { if (start && !start.moved && this.onCorner) this.onCorner(v); start = null; g.classList.remove('drag'); };
    g.addEventListener('pointerup', end);
    g.addEventListener('pointercancel', () => { start = null; g.classList.remove('drag'); });
    g.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && this.onCorner) { ev.preventDefault(); this.onCorner(v); } });
  }
  svgPoint(ev) {
    const r = this.svg.getBoundingClientRect();
    return [(ev.clientX - r.left) / r.width * this.W, (ev.clientY - r.top) / r.height * this.H];
  }
}

/** The slider from Figure 4 to Figure 5, with « Play » and « Undo my dragging », for a GraphView in
    `root`; t(key) gives the words. */
export function morphControls(root, gv, t, onMove) {
  const slider = root.querySelector('.morph input'), play = root.querySelector('[data-act="play"]');
  const undrag = root.querySelector('[data-act="undrag"]');
  let playing = null;
  const label = () => { play.textContent = t(playing ? 'pause' : 'play'); };
  slider.value = Math.round(gv.t * 1000);
  // spoken as where it is between the two figures; the arrow keys move it by a twentieth
  const said = () => { const v = Number(slider.value); slider.setAttribute('aria-valuetext', v <= 0 ? t('fig4') : v >= 1000 ? t('fig5') : `${t('fig4')} → ${t('fig5')} : ${Math.round(v / 10)} %`); };
  slider.addEventListener('input', () => { gv.setT(slider.value / 1000); said(); });
  slider.addEventListener('keydown', ev => {
    const d = { ArrowLeft: -50, ArrowDown: -50, ArrowRight: 50, ArrowUp: 50 }[ev.key];
    if (!d) return;
    ev.preventDefault();
    slider.value = Math.max(0, Math.min(1000, Number(slider.value) + d));
    gv.setT(slider.value / 1000); said();
    if (onMove) onMove();
  });
  said();
  slider.addEventListener('change', () => { if (onMove) onMove(); });   // on release: the link is written once
  play.addEventListener('click', () => {
    if (playing) { cancelAnimationFrame(playing); playing = null; label(); return; }
    const from = gv.t, to = gv.t < 0.5 ? 1 : 0, t0 = performance.now(), dur = 2600;
    const step = now => {
      const u = Math.min(1, (now - t0) / dur), e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
      gv.setT(from + (to - from) * e); slider.value = Math.round(gv.t * 1000);
      if (u < 1) playing = requestAnimationFrame(step); else { playing = null; label(); if (onMove) onMove(); }
    };
    playing = requestAnimationFrame(step);
    label();
  });
  undrag.disabled = true;                 // nothing to undo until a corner is dragged
  gv.onDragged = () => { undrag.disabled = false; };
  undrag.addEventListener('click', () => { gv.undrag(); undrag.disabled = true; });
  label();
  return { label, sync() { slider.value = Math.round(gv.t * 1000); } };
}
