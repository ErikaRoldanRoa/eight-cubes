# Eight cubes

A companion to *Solution Numbers for Eight Blocks to Madness, Part 1* (Inga Johnson and
Érika Roldán, in preparation; from the preprint arXiv:2407.13208): build the 2 × 2 × 2 copy
of a cube from eight cubes, see each cube become an edge of the graph M, and count the
copies.

**Online:** https://erikaroldanroa.github.io/eight-cubes/ (in English and in French). The paper is in preparation.

## Run it

```sh
python3 -m http.server 8765 --bind 127.0.0.1    # from this folder
```
then open http://127.0.0.1:8765/ (the page loads ES modules, so not from `file://`). Each door has its own address: `#build`, `#graph`, `#count`, `#cubes`, `#sandbox`, `#census`.
`?skin=paper` or `?skin=night` and `?lang=fr` or `?lang=en` choose the skin and the language
for one visit; otherwise the page keeps the last choice in this browser, or follows its language.

## The board

The board is the cube Ba of the paper's Figure 2, unfolded: its faces carry Ba's numbers in the
paper's face colors (left 1, front 2, right 5, back 4, top 6, bottom 3), and each face is a door.
Faces 1, 2 and 3 are the three missions, in order; faces 4, 5 and 6 are the labs. A « Start »
link sits in the empty corner above face 1, and the manual lists the six faces with what each opens. The button
under the board folds it back into the cube, which then stands as in Figure 2 (2 in front, 6 on
top, 5 on the right). On a phone the board turns upright (the back face then hangs under the bottom
face): it is still Ba.

| Face | Door |
|---|---|
| 1 | Mission I, *A copy of Ba*: the 2 × 2 × 2 copy, built from eight cubes (`build.js`) |
| 2 | Mission II, *The graph M*: each cube lands on the edge between the two corners where it fits; Figure 3 turns into Figure 4 (`edges.js`) |
| 3 | Mission III, *Swing and count*: G_W beside its 3D copy; a cycle swings, the target walks its tree; the copies found; the count and its theorem when asked (`count.js`) |
| 4 | *The thirty cubes*: the tableau in the hand, a cube with its corner numbers at its corners, its mirror across a mirror, and the tableau seen from it as a target (`thirty.js`) |
| 5 | *The sandbox*: any eight cubes, every tool; the link keeps the view, `#sandbox?W=Ac,Cb,Ad,Db,Ae,Eb,Af,Fb&t=1` (`count.js`, free) |
| 6 | *Table 1*: every collection counted in the page, laid out as in the paper; a number draws one of its collections; any of the 30 targets gives the same table (`census.js`) |

## The missions

**Mission I.** The target Ba and the frame of its copy turn together when the stage is dragged; the
cube in the hand stays as it was turned (drag the cube itself to turn it). A cube taken from
Conway's tableau goes to the hand; put at a corner of the frame, it turns into place if it can show
Ba's three faces there, and comes back if it cannot. The empty frame shows, dimly, what the copy
must show outside. The tray starts with Conway's eight for Ba (the rest of row A and column b of the
tableau, those of the mirror cube Ab); « All 30 » opens the whole tableau; « Pull apart » shows the inner
faces of the copy. The eight cubes of a finished copy become the collection of Missions II and III,
and a « Mission II » link appears; Mission II shows « Mission III » once the eight are on M. On a
phone, the eight offered cubes stay in one row at the bottom of the screen.

**Mission II.** A cube taken from the tableau flies to the cube Ba (Figure 3) and lands on the edge
between the two corners where it fits, nowhere for the 9 unusable cubes (it comes back, its cell
marked ∅), and Ba itself rings every corner. The collection is drawn thick, by component, the four
pairs in the colors of Figures 3 to 5; the slider and « Play » turn Figure 3 into Figure 4; corners
can be dragged.

**Mission III.** It starts from the copy built in Mission I, if there is one. The collection's G_W (Figure 4) beside its 3D copy; each cycle has a swing button
(only the cubes of the cycle move: those hanging off it are forced), « Swing all at once » swings
every cycle; with Ba in the collection, a click on a corner of the tree puts Ba there. The copies
found are numbered; « Pull apart » shows each cube of the copy with its name; « How many copies? » gives the
number and its theorem, and the name the paper gives it, the solution number. Three collections: the
one of Mission I (or the four diagonal pairs, 16 copies), Ba and a tree (16), an isolated corner (8).

## As an app

The page can be installed: a button beside the board where the browser offers it; on an iPhone or
iPad, Share, then Add to Home Screen; the manual names the step of each browser. It then opens in
its own window and works without a connection. A new version comes by itself and replaces the old
one whole; the page shows it at its next opening, or while it is out of sight if no door has been
opened. The skin and the language chosen stay. The page sends nothing and counts no visits.

## Files

| File | What |
|---|---|
| `index.html`, `app.css`, `app.js` | The page: the board, the manual, the two skins (night and paper; paper is also used to print), the words, the pages behind the doors. |
| `boot.js` | Sets the skin and the language before the page is drawn. |
| `strings.js` | Every word of the page, in English and in French (the same keys in both). A word may carry a little mathematics: `G_W` is drawn as G with W below, `*n*` in italics. |
| `build.js`, `edges.js`, `count.js`, `thirty.js`, `census.js` | The pages behind the doors. |
| `die.js` | A cube with pips, drawn in CSS 3D with parallel projection, and the 24 turns of a cube (`turnFor`: the turn that puts a cube at a corner of a copy). No words, no colors. |
| `graphview.js` | The graph M drawn in SVG, from Figure 3 to Figure 4, with dragging, the components of G_W and the arrows of a placement. No words. |
| `tableau.js` | Conway's tableau as a tray of dice. No words. |
| `graph.js` | The engine, pure: M for a target, the components of G_W, the solution number by Theorem 1, every placement by brute force, swings. |
| `cubes.js` | The 30 cubes by their corner numbers (from `verify_graph_M.py`, after the dataset C36.csv of the preprint) and by their faces, turned as in Figure 1; the two layouts of M for Ba (Figures 3 and 4), and for any target (`layoutFor`). |
| `corners.js` | From the six faces of a cube to its corner numbers, and its name in the tableau. |
| `install.js` | The page as an app: the offer to install it, and the new versions. No words. |
| `sw.js` | The copy kept for when there is no connection: one whole version at a time, each file checked against its digest. Its table is written when the page is published; a copy run on your own computer, as above, keeps nothing. |
| `manifest.json`, `icons/` | The name and the icons of the installed app. |
| `verif.mjs` | The checks (`node verif.mjs`). |

## Checks

`node verif.mjs` (13 s):
- on all C(21, 8) = 203,490 collections of usable cubes for Ba, the brute-force placements
  equal Theorem 1 for each, and together they give Table 1 and its 17 cells by shape;
- the faces of the 30 cubes give exactly their corner numbers, and every turn keeps a cube's
  name; there are 24 turns;
- a cube fits at a corner of the copy of Ba exactly when it has Ba's corner number there, and
  then in one way only; so Ba fits at 8 corners, 20 cubes at 2, and 9 cubes at none;
- for each of the 30 targets: the 9 unusable cubes are the rest of its row and of its column, and
  its mirror; M joins the corners of the cube exactly as for Ba (so the drawings of Figures 3 and 4
  hold for every target); Conway's eight have 16 placements; the mirror of each cube is Yx; and
  Table 1, counted by Theorem 1, is the same for all 30.
- each row and each column of the tableau holds each of the 40 corner numbers exactly once (the
  reason the thirty cubes give for the 9 unusable cubes of every target).

In the page, Table 1's « Check by placing the cubes » does the same without Theorem 1: it places
the cubes of every collection, counts the placements one by one, and compares (about 4 s).

## Reuse

`die.js`, `graphview.js`, `tableau.js`, `graph.js` and `corners.js` hold no words: another page can
mount them as they are, giving its own words and colors (the CSS custom properties `--n1` to `--n6` and
`--f1` to `--f6` of `app.css`). `turnFor(faces, target, corner)` answers the 2 × 2 × 2 target
puzzle for any of the 30 targets.
