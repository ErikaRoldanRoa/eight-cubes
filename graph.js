/* The corner graph M of a target cube, and what a collection of eight cubes does on it.
   No page and no drawing here: the page draws it, and another page can mount this same module.

   M (Section 2 of the paper): the vertices are the eight corner numbers of the target T;
   each other cube that shares exactly two corner numbers with T is an edge between them;
   a cube sharing none is unusable. A collection W of eight cubes picks the subgraph G_W.
   A placement puts each cube of W at one corner of the 2 x 2 x 2 model, turned so that it
   shows the corner number of T there: an edge cube at one of its two ends, T at any corner.
   The solution number of W is the number of placements (Theorems 1 and 2). */

export function buildGraph(cubes, target) {
  const corners = cubes[target];
  const own = new Set(corners);
  const edges = [], unusable = [];
  for (const [cube, cs] of Object.entries(cubes)) {
    if (cube === target) continue;
    const shared = cs.filter(c => own.has(c)).sort();
    if (shared.length === 2) edges.push({ cube, ends: shared });
    else if (shared.length === 0) unusable.push(cube);
    else throw new Error(`${cube} shares ${shared.length} corner numbers with ${target}`);
  }
  return { target, vertices: corners.slice(), edges, unusable };
}

/** The components of G_W: each with its corners, its edges and its kind. */
export function components(graph, chosen) {
  const edges = graph.edges.filter(e => chosen.has(e.cube));
  const parent = new Map(graph.vertices.map(v => [v, v]));
  const find = v => (parent.get(v) === v ? v : find(parent.get(v)));
  for (const { ends: [a, b] } of edges) parent.set(find(a), find(b));
  const byRoot = new Map();
  for (const v of graph.vertices) {
    const r = find(v);
    if (!byRoot.has(r)) byRoot.set(r, { corners: [], edges: [] });
    byRoot.get(r).corners.push(v);
  }
  for (const e of edges) byRoot.get(find(e.ends[0])).edges.push(e);
  return [...byRoot.values()].map(c => ({
    ...c,
    kind: c.edges.length === c.corners.length - 1 ? 'tree'
        : c.edges.length === c.corners.length ? 'cycle' : 'more',
  }));
}

/** The solution number by Theorems 1 and 2, with the reason, for a collection of 8 cubes. */
export function solutionNumber(graph, chosen) {
  const comps = components(graph, chosen);
  const n = comps.length;
  const trees = comps.filter(c => c.kind === 'tree');
  const unusable = [...chosen].filter(c => graph.unusable.includes(c));
  const m = graph.edges.filter(e => chosen.has(e.cube)).length;
  if (chosen.size !== 8) return { value: null, reason: 'eight cubes' };
  if (unusable.length) return { value: 0, reason: 'unusable', unusable };
  if (!chosen.has(graph.target)) {
    return m === 8 && trees.length === 0
      ? { value: 2 ** n, reason: 'theorem 1', n }
      : { value: 0, reason: 'trees', n, trees: trees.length };
  }
  return m === 7 && trees.length === 1
    ? { value: 2 ** (n - 1) * (trees[0].edges.length + 1), reason: 'theorem 2', n, k: trees[0].edges.length }
    : { value: 0, reason: 'trees', n, trees: trees.length };
}

/** Every placement of the collection, by brute force: a Map from corner number to cube. */
export function placements(graph, chosen) {
  const edges = graph.edges.filter(e => chosen.has(e.cube));
  const withTarget = chosen.has(graph.target);
  if (chosen.size !== 8 || edges.length + (withTarget ? 1 : 0) !== 8) return [];
  const out = [];
  for (let mask = 0; mask < 1 << edges.length; mask++) {
    const at = new Map();
    let ok = true;
    for (let i = 0; i < edges.length && ok; i++) {
      const v = edges[i].ends[(mask >> i) & 1];
      if (at.has(v)) ok = false; else at.set(v, edges[i].cube);
    }
    if (!ok) continue;
    if (withTarget) {
      const free = graph.vertices.filter(v => !at.has(v));
      if (free.length !== 1) continue;
      at.set(free[0], graph.target);
    }
    if (at.size === 8) out.push(at);
  }
  return out;
}

/** The placement that differs from `current` exactly on the components in `swing`
    (a set of component indices) and agrees with it everywhere else; null if none. */
export function swung(all, comps, current, swing) {
  const inComp = new Map();
  comps.forEach((c, i) => c.corners.forEach(v => inComp.set(v, i)));
  return all.find(p => [...p].every(([v, cube]) =>
    swing.has(inComp.get(v)) ? true : current.get(v) === cube)
    && comps.every((c, i) => !swing.has(i) || c.corners.some(v => p.get(v) !== current.get(v)))) || null;
}

/** The placement that puts the target at corner v and agrees with `current` elsewhere,
    apart from the tree that carries v. */
export function targetAt(all, comps, current, target, v) {
  const tree = comps.findIndex(c => c.corners.includes(v));
  const inTree = new Set(comps[tree].corners);
  return all.find(p => p.get(v) === target
    && [...p].every(([w, cube]) => inTree.has(w) || current.get(w) === cube)) || null;
}
