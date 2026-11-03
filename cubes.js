import { cornerNumbers } from './corners.js';

/* The 30 MacMahon cubes, each by its eight corner numbers, in J. H. Conway's names.
   Copied from verify_graph_M.py (github.com/ErikaRoldanRoa/colored-cubes), which takes
   them from the authors' dataset C36.csv (github.com/IJohnson-math/Colored_Cube_Puzzles).
   A corner number lists the three colors meeting at a corner, read clockwise as seen from
   outside the cube, starting with the smallest. */
export const CUBES = {
  Ab: ['143', '345', '235', '132', '126', '256', '465', '164'],
  Ac: ['153', '134', '142', '125', '265', '246', '364', '356'],
  Ad: ['243', '123', '152', '254', '456', '165', '136', '346'],
  Ae: ['354', '145', '124', '234', '263', '162', '156', '365'],
  Af: ['245', '154', '135', '253', '236', '163', '146', '264'],
  Ba: ['123', '253', '354', '134', '146', '456', '265', '162'],
  Bc: ['143', '154', '245', '234', '263', '256', '165', '136'],
  Bd: ['153', '132', '124', '145', '465', '264', '236', '356'],
  Be: ['152', '135', '345', '254', '246', '364', '163', '126'],
  Bf: ['243', '235', '125', '142', '164', '156', '365', '346'],
  Ca: ['152', '124', '143', '135', '365', '346', '264', '256'],
  Cb: ['243', '254', '145', '134', '163', '156', '265', '236'],
  Cd: ['235', '345', '154', '125', '162', '146', '364', '263'],
  Ce: ['245', '253', '123', '142', '164', '136', '356', '465'],
  Cf: ['153', '354', '234', '132', '126', '246', '456', '165'],
  Da: ['245', '125', '132', '234', '364', '163', '156', '465'],
  Db: ['154', '142', '123', '135', '365', '263', '246', '456'],
  Dc: ['152', '145', '354', '253', '236', '346', '164', '126'],
  De: ['153', '235', '243', '134', '146', '264', '256', '165'],
  Df: ['143', '124', '254', '345', '356', '265', '162', '136'],
  Ea: ['243', '142', '154', '345', '356', '165', '126', '236'],
  Eb: ['245', '354', '153', '125', '162', '136', '346', '264'],
  Ec: ['124', '132', '235', '254', '456', '365', '163', '146'],
  Ed: ['143', '234', '253', '135', '156', '265', '246', '164'],
  Ef: ['152', '123', '134', '145', '465', '364', '263', '256'],
  Fa: ['235', '153', '145', '254', '246', '164', '136', '263'],
  Fb: ['124', '152', '253', '234', '364', '356', '165', '146'],
  Fc: ['123', '243', '345', '135', '156', '465', '264', '162'],
  Fd: ['354', '245', '142', '134', '163', '126', '256', '365'],
  Fe: ['154', '143', '132', '125', '265', '236', '346', '456'],
};

/* The 30 cubes by their faces [top, bottom, front, back, right, left], each turned as in
   Figure 1 of the paper: 1 on the left, and 2 in front (3 in front when 2 is opposite 1).
   verif.mjs checks that these faces have exactly the corner numbers above. */
export const FACES = {
  Ab: [3, 6, 2, 4, 5, 1], Ac: [4, 5, 2, 3, 6, 1], Ad: [5, 3, 2, 6, 4, 1], Ae: [6, 4, 2, 5, 3, 1], Af: [6, 5, 3, 4, 2, 1],
  Ba: [6, 3, 2, 4, 5, 1], Bc: [4, 6, 3, 5, 2, 1], Bd: [3, 4, 2, 5, 6, 1], Be: [5, 6, 2, 3, 4, 1], Bf: [4, 5, 2, 6, 3, 1],
  Ca: [5, 4, 2, 3, 6, 1], Cb: [6, 4, 3, 5, 2, 1], Cd: [6, 5, 2, 4, 3, 1], Ce: [4, 3, 2, 6, 5, 1], Cf: [3, 6, 2, 5, 4, 1],
  Da: [3, 5, 2, 6, 4, 1], Db: [4, 3, 2, 5, 6, 1], Dc: [5, 6, 2, 4, 3, 1], De: [5, 4, 3, 6, 2, 1], Df: [6, 4, 2, 3, 5, 1],
  Ea: [4, 6, 2, 5, 3, 1], Eb: [6, 5, 2, 3, 4, 1], Ec: [3, 4, 2, 6, 5, 1], Ed: [4, 5, 3, 6, 2, 1], Ef: [5, 3, 2, 4, 6, 1],
  Fa: [5, 6, 3, 4, 2, 1], Fb: [5, 4, 2, 6, 3, 1], Fc: [6, 3, 2, 5, 4, 1], Fd: [4, 6, 2, 3, 5, 1], Fe: [3, 5, 2, 4, 6, 1],
};

/* The two drawings of M for the target Ba, with the coordinates of the paper's own figures
   (TikZ, y upwards). Figure 4: M drawn on the cube Ba, each corner number at its corner.
   Figure 5: the same graph redrawn so that its cycles are easier to see. */
export const LAYOUTS = {
  Ba: {
    cube: {   // Figure 4: front face 123, 253, 265, 162; back face 134, 354, 456, 146
      123: [0, 0], 253: [6, 0], 162: [0, 6], 265: [6, 6],
      134: [3.8, 1.5], 354: [9.8, 1.5], 146: [3.8, 7.5], 456: [9.8, 7.5],
    },
    cycles: { // Figure 5: two squares, the diagonal pairs as 2-cycles
      123: [-4.4, 4], 162: [4.4, 4], 354: [4.4, -4], 456: [-4.4, -4],
      146: [-1.8, 1.2], 253: [1.8, 1.2], 265: [1.8, -1.2], 134: [-1.8, -1.2],
    },
    /* Where each corner number sits on the cube Ba, for the 2 x 2 x 2 model. */
    place: {
      123: 'bottom front left', 253: 'bottom front right', 162: 'top front left',
      265: 'top front right', 134: 'bottom back left', 354: 'bottom back right',
      146: 'top back left', 456: 'top back right',
    },
  },
};

/* The same two drawings for any target T: a corner of T takes the place of the corner of Ba that
   sits at the same corner of the cube, both cubes turned as in Figure 1. The recoloring that
   turns Ba into T, face by face, carries M for Ba onto M for T (Section 2 of the paper), so the
   drawings hold for every target; verif.mjs checks it for the 30. */
export function layoutFor(T) {
  if (LAYOUTS[T]) return LAYOUTS[T];
  const ba = cornerNumbers(FACES.Ba), t = cornerNumbers(FACES[T]), L = LAYOUTS.Ba, out = { cube: {}, cycles: {}, place: {} };
  ba.forEach((b, i) => { out.cube[t[i]] = L.cube[b]; out.cycles[t[i]] = L.cycles[b]; out.place[t[i]] = L.place[b]; });
  return out;
}
