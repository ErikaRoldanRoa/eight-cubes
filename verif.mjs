// node verif.mjs : the engine against the paper, on every collection of usable cubes for Ba.
// It checks that the brute-force placements and Theorems 1 and 2 give the same number for each
// of the C(21, 8) = 203,490 collections, and that together they give Table 2 and its 17 cells.
import { CUBES, LAYOUTS } from './cubes.js';
import { buildGraph, components, solutionNumber, placements } from './graph.js';

const g = buildGraph(CUBES, 'Ba');
const fail = msg => { console.error('FAIL: ' + msg); process.exitCode = 1; };
if (g.edges.length !== 20 || g.unusable.length !== 9) fail(`M has ${g.edges.length} edges, ${g.unusable.length} unusable`);

const usable = ['Ba', ...g.edges.map(e => e.cube)];
const TABLE2 = { 2: 93000, 4: 15987, 6: 2664, 8: 19860, 10: 792, 12: 1296, 16: 81 };
const CELLS = { 'out,1': 62472, 'out,2': 4679, 'out,3': 108, 'out,4': 1, 'in,1,7': 17280,
  'in,2,0': 30528, 'in,2,1': 9580, 'in,2,2': 2664, 'in,2,3': 1920, 'in,2,4': 792, 'in,2,5': 1200,
  'in,3,0': 1728, 'in,3,1': 528, 'in,3,2': 96, 'in,3,3': 72, 'in,4,0': 24, 'in,4,1': 8 };
const dist = {}, cells = {};
let total = 0, disagreements = 0;
const pick = [];
(function choose(start) {
  if (pick.length === 8) {
    const W = new Set(pick);
    const s = solutionNumber(g, W), p = placements(g, W).length;
    total++;
    if (s.value !== p) disagreements++;
    if (p > 0) {
      dist[p] = (dist[p] || 0) + 1;
      const key = W.has('Ba') ? `in,${s.n},${s.k}` : `out,${s.n}`;
      cells[key] = (cells[key] || 0) + 1;
    }
    return;
  }
  for (let i = start; i < usable.length; i++) { pick.push(usable[i]); choose(i + 1); pick.pop(); }
})(0);

if (total !== 203490) fail(`${total} collections, expected 203,490`);
if (disagreements) fail(`${disagreements} collections where the placements and the theorems disagree`);
if (JSON.stringify(dist) !== JSON.stringify(TABLE2)) fail('distribution ' + JSON.stringify(dist));
for (const [k, v] of Object.entries(CELLS)) if (cells[k] !== v) fail(`cell ${k}: ${cells[k]} instead of ${v}`);
if (Object.keys(cells).length !== 17) fail(`${Object.keys(cells).length} cells`);
// an example of the paper: the four diagonal pairs (16 placements, four components)
const four = new Set(['Ac', 'Cb', 'Ad', 'Db', 'Ae', 'Eb', 'Af', 'Fb']);
if (placements(g, four).length !== 16 || components(g, four).length !== 4) fail('the four diagonal pairs');
if (!process.exitCode) console.log(`PASS: ${total} collections; placements = Theorems 1 and 2 for each; Table 2 and its 17 cells`);

// The faces of the 30 cubes (cubes.js) and the turns of a cube (die.js), against the corner numbers:
// each cube has exactly its corner numbers; there are 24 turns; a cube fits at a corner of the copy
// of Ba exactly when it has Ba's corner number there, in exactly one way; so it fits at 8 corners
// (Ba), at 2 (the 20 edges of M) or at none (the 9 unusable cubes), and Conway's eight are the
// row A and the column b of the tableau.
import { cornerNumbers, nameOf } from './corners.js';
import { FACES } from './cubes.js';
import { TURNS, turned, turnFor, CORNERS, outerSides } from './die.js';
import { conwayEight } from './build.js';
const names = Object.keys(FACES);
if (names.length !== 30 || names.some(n => nameOf(CUBES, FACES[n]) !== n)) fail('the faces of the 30 cubes do not give their corner numbers');
if (FACES.Ba.join() !== '6,3,2,4,5,1' || cornerNumbers(FACES.Ba)[0] !== '265') fail('Ba of Figure 2: top 6, front 2, right 5, with the corner 265');
if (TURNS.length !== 24) fail(`${TURNS.length} turns of a cube`);
if (names.some(n => TURNS.some(R => nameOf(CUBES, turned(FACES[n], R)) !== n))) fail('a turned cube changed its name');
const at = (faces, c) => {   // the corner number of the cube at corner c, read from its faces
  const all = cornerNumbers(faces), [x, y, z] = c;
  return all[(y > 0 ? 0 : 4) + (z > 0 ? 0 : 2) + (x > 0 ? 0 : 1)];
};
let fits = {};
for (const n of names) {
  let k = 0;
  for (const c of CORNERS) {
    const R = turnFor(FACES[n], FACES.Ba, c), has = CUBES[n].includes(at(FACES.Ba, c));
    if (!!R !== has) fail(`${n} at ${c}: the turn and the corner numbers disagree`);
    if (R) {
      k++;
      const ways = TURNS.filter(Q => outerSides(c).every(side => turned(FACES[n], Q)[side] === FACES.Ba[side])).length;
      if (ways !== 1) fail(`${n} fits ${ways} ways at ${c}`);
    }
  }
  fits[k] = (fits[k] || 0) + 1;
}
if (fits[8] !== 1 || fits[2] !== 20 || fits[0] !== 9) fail('fits at 8, 2, 0 corners: ' + JSON.stringify(fits));
if (conwayEight('Ba').sort().join() !== 'Ac,Ad,Ae,Af,Cb,Db,Eb,Fb') fail("Conway's eight for Ba");
if (!process.exitCode) console.log('PASS: the faces of the 30 cubes and the 24 turns agree with the corner numbers; each cube fits at 8, 2 or 0 corners of the copy of Ba, in one way at each');

// Every target, not only Ba. For each of the 30 targets T: its 9 unusable cubes are the other
// cubes of its row and of its column, and its mirror (as Section 2 says for Ba); M for T joins the
// corners of the cube exactly as M for Ba does, so the drawings of Figures 4 and 5 hold for T
// (layoutFor); Conway's eight have 16 placements; the mirror of each cube (left and right faces
// swapped) is the cube Yx; and Table 2, counted by Theorems 1 and 2, is the same for all 30.
import { layoutFor } from './cubes.js';
const swapName = n => n[1].toUpperCase() + n[0].toLowerCase();
const posPairs = T => {
  const g = buildGraph(CUBES, T), place = layoutFor(T).place;
  return g.edges.map(e => e.ends.map(v => place[v]).sort().join('|')).sort().join(' ; ');
};
const baPairs = posPairs('Ba');
let tables = 0;
for (const T of names) {
  const g = buildGraph(CUBES, T);
  const rule = names.filter(n => n !== T && (n[0] === T[0] || n[1] === T[1] || n === swapName(T))).sort();
  if (g.unusable.slice().sort().join() !== rule.join()) fail(`${T}: the unusable cubes are not its row, its column and its mirror`);
  if (posPairs(T) !== baPairs) fail(`${T}: M does not join the corners as for Ba`);
  const C8 = new Set(conwayEight(T));
  if (C8.size !== 8 || solutionNumber(g, C8).value !== 16) fail(`${T}: Conway's eight do not have 16 placements`);
  const f = FACES[T], mirror = [f[0], f[1], f[2], f[3], f[5], f[4]];
  if (nameOf(CUBES, mirror) !== swapName(T)) fail(`${T}: its mirror is not ${swapName(T)}`);
  const use = [T, ...g.edges.map(e => e.cube)], d = {}, pick8 = [];
  (function choose(start) {
    if (pick8.length === 8) { const v = solutionNumber(g, new Set(pick8)).value; if (v) d[v] = (d[v] || 0) + 1; return; }
    for (let i = start; i < use.length; i++) { pick8.push(use[i]); choose(i + 1); pick8.pop(); }
  })(0);
  if (JSON.stringify(d) === JSON.stringify(TABLE2)) tables++; else fail(`${T}: Table 2 is ${JSON.stringify(d)}`);
}
if (JSON.stringify(layoutFor('Ba')) !== JSON.stringify(LAYOUTS.Ba)) fail('layoutFor(Ba) is not the layout of Figures 4 and 5');
if (!process.exitCode) console.log(`PASS: for all 30 targets, the unusable cubes are row, column and mirror; M joins the corners as for Ba; Conway's eight give 16; each mirror is Yx; Table 2 is the same (${tables} of 30)`);

// Each row and each column of the tableau holds each of the 40 corner numbers exactly once (the
// reason the page gives, under « Why these? », for the 9 unusable cubes of every target).
const rowsCols = [...'ABCDEF'].flatMap(X => [names.filter(n => n[0] === X), names.filter(n => n[1] === X.toLowerCase())]);
if (new Set(Object.values(CUBES).flat()).size !== 40 || rowsCols.some(g => { const a = g.flatMap(n => CUBES[n]); return a.length !== 40 || new Set(a).size !== 40; }))
  fail('a row or a column of the tableau does not hold the 40 corner numbers once each');
else console.log('PASS: each row and each column of the tableau holds each of the 40 corner numbers exactly once');
