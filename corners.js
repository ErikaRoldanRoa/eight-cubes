/* From the six faces of a cube to its eight corner numbers. A cube is written as the 6-tuple of
   its face numbers [top, bottom, front, back, right, left]. A corner number lists the three faces
   meeting at a corner, read clockwise as seen from outside the cube, starting with the smallest
   (Section 2 of the paper; for the cube Ba of its Figure 2, the top front right corner is 265). */

// outward normals, x to the right, y up, z towards the viewer
const NORMAL = [[0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]];
const det = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0])
  + a[2] * (b[0] * c[1] - b[1] * c[0]);

export function cornerNumbers(faces) {
  const out = [];
  for (const i of [0, 1]) for (const j of [2, 3]) for (const k of [4, 5]) {
    // i, j, k read in this order turn counterclockwise seen from outside when det > 0
    const order = det(NORMAL[i], NORMAL[j], NORMAL[k]) < 0 ? [i, j, k] : [i, k, j];
    const v = order.map(f => faces[f]);
    const m = v.indexOf(Math.min(...v));
    out.push([v[m], v[(m + 1) % 3], v[(m + 2) % 3]].join(''));
  }
  return out;
}

/** The cube of `cubes` (a table name -> corner numbers) that this die is, or null. */
export function nameOf(cubes, faces) {
  const key = cornerNumbers(faces).sort().join(' ');
  return Object.keys(cubes).find(n => cubes[n].slice().sort().join(' ') === key) || null;
}
