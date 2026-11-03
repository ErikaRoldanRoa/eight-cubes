/* Conway's tableau of the 30 cubes as a tray of dice: row X and column y hold the cube Xy, and
   the diagonal is empty (Figure 1 of the paper). The page decides what a click does and how each
   cell looks; this file holds no words. */
import { Die, Scene } from './die.js';
import { FACES } from './cubes.js';

const LETTERS = 'ABCDEF';

export class Tableau {
  /** el: an empty element (class "tableau"); onPick(name, event) is called when a cube is clicked;
      toggle: the cells are chosen and unchosen (aria-pressed), not just taken. */
  constructor(el, onPick, { toggle = false } = {}) {
    this.el = el; this.toggle = toggle;
    this.cells = new Map();
    el.innerHTML = '';
    el.appendChild(document.createElement('span'));
    for (const c of LETTERS) this.label(c.toLowerCase());
    for (const r of LETTERS) {
      this.label(r);
      for (const c of LETTERS) {
        const name = r + c.toLowerCase();
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cell';
        if (r === c) { b.classList.add('diag'); b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); el.appendChild(b); continue; }
        const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = name;
        const st = document.createElement('div'); st.className = 'stage';
        const scene = new Scene(st);
        const die = scene.add(new Die(FACES[name], 30));
        b.append(st, nm);
        b.addEventListener('click', ev => onPick(name, ev));
        this.cells.set(name, { b, die, scene });
        el.appendChild(b);
      }
    }
    this.ro = new ResizeObserver(() => this.size());
    this.ro.observe(el);
  }
  label(text) { const l = document.createElement('span'); l.className = 'lab'; l.textContent = text; this.el.appendChild(l); }
  size() {
    for (const { b, die } of this.cells.values()) {
      const w = b.getBoundingClientRect().width || 60;
      die.setSize(Math.round(w * 0.36));   // above the name, not over it
      die.render();
    }
  }
  /** How a cell looks: away (not offered), gone (its cube is elsewhere), on (chosen); its label. */
  set(name, { away = false, gone = false, on = false, label = '' } = {}) {
    const { b, die } = this.cells.get(name);
    b.classList.toggle('away', away);
    b.classList.toggle('gone', !away && gone);
    b.classList.toggle('on', on);
    die.el.style.visibility = away || gone ? 'hidden' : '';
    b.disabled = away;
    if (label) b.setAttribute('aria-label', label);
    if (this.toggle) b.setAttribute('aria-pressed', on);
  }
  /** The centre of a cell, on the screen. */
  centre(name) { const r = this.cells.get(name).b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  dieSize(name) { return this.cells.get(name).die.size; }
  destroy() { this.ro.disconnect(); }
}
