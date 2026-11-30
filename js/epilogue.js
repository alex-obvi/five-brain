/**
 * Epilogue — the rational reconstruction.
 *
 * Compares the player's route (read out of the transition history) with the
 * historical settlement, per the dossier (art_zOOrGwvg §2.5). Every dated
 * item below appeared in retrieved sources this session; do not edit dates
 * from memory.
 */

/** @typedef {'monster-bar'|'exception-bar'|'monster-adjust'|'lemma-incorporate'|'concept-stretch'|'surrender'|'exclude-def3'|'admit'} Method */

/** The historical timeline shown in the epilogue. */
export const HISTORICAL_ROUTE = [
  { year: 'c. 1639', who: 'Descartes', what: 'Precursor formula in an unpublished manuscript (Leibniz\'s copy 1675–76; published 1860). No concept of V, E, F.' },
  { year: '1750–58', who: 'Euler', what: 'The conjecture stated for all polyhedra (letter to Goldbach 1750; papers 1758); first, flawed proof by pyramid removal.' },
  { year: '1809', who: 'Poinsot', what: 'Rediscovers the star-polyhedra; states the Euler formula fails for the small stellated dodecahedron (Kepler drew the urchin first, 1619).' },
  { year: '1811/13', who: 'Cauchy', what: 'The triangulation proof — implicitly assuming every polyhedron is sphere-like (his p. 79 "trivially executable" removal instruction).' },
  { year: '1812–13', who: 'Lhuilier', what: 'A new proof plus the first catalogue of exceptions: cavities, tunnels, crested solids, ring-shaped faces.' },
  { year: '1832', who: 'Hessel', what: 'The twin tetrahedra; a fuller classification of exceptions.' },
  { year: '1794–1890', who: 'The definitional counterattacks', what: 'Legendre 1794 (Def. 1), Möbius 1865 (Def. 3), Schläfli 1852 (refuses the urchin), Baltzer 1860 ("Eulerian polyhedra"), Matthiessen 1863 (monster-adjustment), de Jonquières 1890 (Defs. 2, 5).' },
  { year: '1855–69', who: 'Riemann → Becker', what: 'Multiply-connected domains enter; ring-shaped faces and tunnels become mainstream geometry.' },
  { year: '1893/1908', who: 'Poincaré', what: 'Retro-reads Euler as having proved the theorem "for convex polyhedra" — and diagnoses the era: "Logic sometimes makes monsters."' },
  { year: 'settlement', who: 'Topology', what: 'χ = V − E + F as a topological invariant: 2 for sphere-like surfaces, 0 for the torus-like frame, 2 − 2g generally. The "exceptions" were the concept polyhedron growing until the theorem became true under its final definitions.' }
]

/**
 * What history did with each counterexample, per the dossier's summary table.
 * @type {Record<string, {methods: Method[], settlement: string}>}
 */
export const HISTORY_BY_SHAPE = {
  hollowCube: {
    methods: ['exception-bar', 'monster-bar', 'admit'],
    settlement: 'Surrender debated; monster-barred (Def. 2); finally accepted as a genuine global counterexample.'
  },
  twinsEdge: {
    methods: ['monster-bar'],
    settlement: 'Monster-barred by Def. 3 (Möbius, 1865).'
  },
  twinsVertex: {
    methods: ['monster-bar'],
    settlement: 'Monster-barred by Def. 3.'
  },
  faceGlue: {
    methods: ['exclude-def3'],
    settlement: 'Definitional exclusion (Def. 3, clause 1) — refutes nothing arithmetically.'
  },
  urchin: {
    methods: ['monster-bar', 'monster-adjust'],
    settlement: 'Monster-barred (Schläfli, Def. 4) versus monster-adjusted (60 triangles → χ = 2).'
  },
  pictureFrame: {
    methods: ['monster-bar', 'exception-bar', 'lemma-incorporate'],
    settlement: 'Monster-barred (Def. 5); exception-barred ("no cavities… or tunnels"); finally lemma-incorporated ("simple").'
  },
  crestedCube: {
    methods: ['exception-bar', 'lemma-incorporate'],
    settlement: 'Lemma-incorporation: "simple + simply-connected faces" — the theorem history kept.'
  },
  cylinder: {
    methods: ['monster-bar', 'lemma-incorporate', 'concept-stretch'],
    settlement: 'Monster-barred (Def. 6); hidden-lemma incorporation; finally concept-stretching.'
  }
}

/**
 * Per-counterexample method histogram from the player's history.
 * @param {Array<{action:string, shapeId?:string, method?:string}>} history
 * @returns {Record<string, number>}
 */
export function methodHistogram (history) {
  /** @type {Record<string, number>} */
  const hist = {}
  for (const entry of history) {
    if (entry.action === 'respond' && entry.method) {
      hist[entry.method] = (hist[entry.method] || 0) + 1
    }
  }
  return hist
}

/**
 * Route comparison: for each counterexample the player answered, what they
 * chose versus what history did — divergences are the teachable moments.
 * @param {Array<{action:string, shapeId?:string, method?:string}>} history
 * @returns {Array<{shapeId:string, player: Method|null, history: Method[], diverged: boolean, settlement: string}>}
 */
export function routeComparison (history) {
  const playerByShape = new Map()
  for (const entry of history) {
    if (entry.action === 'respond' && entry.shapeId) playerByShape.set(entry.shapeId, entry.method || null)
  }
  const rows = []
  for (const [shapeId, hist] of Object.entries(HISTORY_BY_SHAPE)) {
    const player = playerByShape.get(shapeId) ?? null
    if (!playerByShape.has(shapeId)) continue
    rows.push({
      shapeId,
      player,
      history: hist.methods,
      diverged: player !== null && !hist.methods.includes(player),
      settlement: hist.settlement
    })
  }
  return rows
}
