# Proofs & Refutations — an interactive Lakatos game

A single-page browser game where you live the refutation: prove **V − E + F = 2**
the way Cauchy did, watch it break, and choose — as Lakatos's classroom did — how
mathematics should respond.

No build step, no backend, no dependencies at runtime. Serve the repo root as
static files and open the page.

## How to run

Any static file server from the repo root works:

```sh
npm start            # serves the repo root on http://localhost:8080
# or: python3 -m http.server 8080
```

Then open <http://localhost:8080>.

## How to play

You sit in the classroom as its newest student, holding the swing vote. The
screen has three regions:

- **The blackboard** — the SVG figure under discussion. Act I has you play
  Cauchy's triangulation proof step by step on the cube and the tetrahedron;
  Act II hands you the monsters.
- **The classroom column** — the transcript in the cast's voices, plus your
  action buttons. Response choices appear here when a refutation lands, each
  stating its cost *before* you commit.
- **The ledger** — the evolving theory: the current definition(s) of
  *polyhedron*, the theorem version with its domain clauses, and every
  counterexample's fate (live, neutralized, stranded, or passed).

One loop per counterexample: **test → count → refute (or pass) → respond →
watch the ledger move**.

1. **Play the proof** (Act I). Each step — remove a face, stretch flat,
   triangulate, remove triangles, land on the final triangle, restore the face —
   is a player-executed action with the arithmetic shown. Run it on the cube,
   then on the tetrahedron.
2. **Test a shape** (Act II). Count V, E, F by *clicking* vertices, edges and
   faces on the blackboard; a quiet "Reveal the counts" affordance shows the
   verified numbers. Submit and the class reacts.
3. **Respond** when a refutation lands: monster-bar, bar the exception, adjust
   the monster, incorporate the lemma, or (after the cylinder) stretch the
   concept. You can always surrender — the game ends early, scored honestly.
   Choices write to the ledger and can strand *later* counterexamples behind
   narrowed definitions.
4. **Read the epilogue.** Your route is set beside the historical one, from
   Descartes (c. 1639) to Poincaré (1893/1908) — a rational reconstruction, not
   a grade.

Progress saves to `localStorage`; there is free undo (the state machine is pure
by construction). If storage is unavailable the game plays on in memory and says
so quietly.

## The mathematics

Everything below is governed by the project's verified content dossier; where
the game departs from the book's *order* it does not depart from the book's
*numbers*.

### The conjecture and the proof

For every polyhedron, **V − E + F = 2** (Euler, 1750–58). The game's Act I plays
Cauchy's 1811/13 proof as a thought experiment: remove one face (the tally drops
to 1), stretch the remaining network flat, triangulate (V − E + F invariant
under each diagonal), remove boundary triangles one by one — first the
edge-sharing kind (−1 E, −1 F), then the vertex kind (−1 V, −2 E, −1 F) — until a
single triangle (1) remains; restore the face (2).

The proof silently assumes more than it says. Under pressure it surfaces three
named lemmas plus two hidden ones:

- **Lemma 1** — after removing a face, the network stretches flat without
  tearing or overlapping (fails globally for the hollow cube and the picture
  frame).
- **Lemma 2** — every face has a diagonal (fails for ring-shaped faces).
- **Lemma 3** — the triangulation stays connected throughout.
- **H1** (hidden) — the stretched network stays connected (fails for the
  cylinder's two-circle network).
- **H2** (hidden) — every face has a diagonal *in the stretched sense* — the
  cylinder's circle faces have none.

### The counterexample roster (verified counts)

| Shape | V | E | F | V−E+F | What breaks |
| --- | --: | --: | --: | ---: | --- |
| Hollow cube | 16 | 24 | 12 | **4** | Lemma 1 — the cavity will not stretch flat |
| Twin tetrahedra (edge) | 6 | 11 | 8 | **3** | The definition of *polyhedron* |
| Twin tetrahedra (vertex) | 7 | 12 | 8 | **3** | The definition, second clause |
| Face-glued twins (exact) | 5 | 9 | 6 | **2** | Nothing arithmetically — the definition-testing trap |
| Urchin (small stellated dodecahedron) | 12 | 30 | 12 | **−6** | The conjecture's terms (star faces) |
| Picture frame | — | — | — | **0** | Lemma 1 — can never inflate to a sphere |
| Crested cube | 16 | 24 | 11 | **3** | The "simple polyhedra" theorem; Lemma 2 |
| Cylinder | 0 | 2 | 3 | **1** | Def. 6, then hidden lemmas H1 and H2 |

### The ring-face counting subtlety

The picture frame is shown with its **annular (ring-shaped) faces unsplit**.
Raw V, E, F for such a figure depend on how you decompose the ring faces —
that ambiguity is *content*, not a bug. Left uncut, the same frame "counts"
2 and lies: Euler's arithmetic is only as honest as its faces. Cut each ring
twice (as the board's figure does) and the honest count emerges: 16 − 28 + 12
= **0**. The crested cube repeats the lesson one act later: a ring-shaped top
face is what kills Lemma 2 for the refined "simple" theorem.

### The definitions

Each response move writes a historically real definition or clause to the
ledger:

- **Def. 1** — a solid bounded by plane polygonal faces (Legendre, 1794).
- **Def. 2** — a closed surface, not a solid with a cavity (de Jonquières, 1890).
- **Def. 3** — exactly two faces at every edge, no interpenetration (Möbius, 1865).
- **Def. 4** — ordinary plane faces only (Schläfli, 1852).
- **Def. 5** — no tunnels (de Jonquières, 1890).
- **Def. 6** — edges have exactly two vertices; circles are not edges (Delta's last barricade).

Monster-barring adds restrictive clauses; lemma-incorporation costs more steps
but produces the theorem history settled on: *V − E + F = 2 for simple
polyhedra with simply-connected faces*. Concept-stretching — widening the terms
until the exceptions become examples — is Epsilon's endgame, unlocked only
after the cylinder surfaces the hidden lemmas.

### The historical route (epilogue)

Descartes c. 1639 → Euler 1750–58 → Poinsot 1809 → Cauchy 1811/13 → Lhuilier
1812–13 (the first catalogue of exceptions) → Hessel 1832 → the definitional
counterattacks 1794–1890 → Riemann→Becker 1855–69 → Poincaré 1893/1908 →
topology's settlement: χ = 2 − 2g.

## Content

Adapted paraphrase of Lakatos's *Proofs and Refutations* in the cast's voices;
only load-bearing lines are quoted verbatim (marked "as Lakatos wrote it").
NPC positions are book-fixed — exception-barring is Beta's, monster-adjustment
is Rho's, concept-stretching is Epsilon's.

## Development

```sh
npm install        # dev dependencies: eslint, typescript, @types/node
npm test           # node --test over the pure state machine and content modules
npm run lint       # eslint + tsc checkJs over all ES modules
```

The game state is a plain serializable object; transitions are pure functions
of `(state, action)`, which makes undo, save/resume, and the epilogue's route
comparison free and keeps the test suite browser-free.

## Source

Imre Lakatos, *Proofs and Refutations: The Logic of Mathematical Discovery*
(1976), Parts I–IV. The appendices (salt domes; full deductive guessing) are out
of scope for this build.
