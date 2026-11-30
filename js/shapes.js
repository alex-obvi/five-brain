/**
 * The counterexample roster — content spine of the game.
 *
 * All counts are the verified figures from the project's content dossier
 * (findings art_zOOrGwvg, §2.3, checked against the full text of Lakatos,
 * "Proofs and Refutations"). Where the game departs from the book's order
 * it does not depart from the book's numbers.
 *
 * @typedef {Object} ShapeDef
 * @property {string} id
 * @property {string} name
 * @property {string} discoverer   Historical discoverer (book's footnotes)
 * @property {number} V
 * @property {number} E
 * @property {number} F
 * @property {number} chi          V - E + F, the dossier's verified figure
 * @property {'lemma1'|'definition'|'terms'|'lemma2'|'hidden-lemmas'|'none'} breaks
 *   Which load-bearing piece the shape attacks.
 * @property {string} breaksNote   Human-readable statement of the attack.
 * @property {string} note         Board description shown in the classroom.
 * @property {string[]} barredBy   Definition ids whose adoption strands this shape.
 * @property {string[]} barredByClauses  Domain clauses whose adoption strands this shape.
 * @property {null|{step:'stretchFlat'|'triangulate', lemma:string, text:string}} proofFailure
 *   Where running Cauchy's proof on this shape breaks (null = proof completes).
 * @property {'act1'|'act2'|'act3'} act
 */

/** Definition ids used across the game (each historically real — see README). */
/** @type {Record<string, {id: string, label: string, short: string, text: string}>} */
export const DEFINITIONS = {
  def1: {
    id: 'def1',
    label: 'Def. 1',
    short: 'solid',
    text: 'A polyhedron is a solid bounded by plane polygonal faces. (Legendre, 1794 — the naive opening.)'
  },
  def2: {
    id: 'def2',
    label: 'Def. 2',
    short: 'surface, not a solid',
    text: 'A polyhedron is a surface: two polygons glued together along their sides… — a closed surface, not a solid with a cavity. (de Jonquières, 1890.)'
  },
  def3: {
    id: 'def3',
    label: 'Def. 3',
    short: 'exactly two faces at every edge',
    text: 'A polyhedron is a system of polygons arranged so that exactly two faces meet at every edge, meeting pairwise at proper vertices, without interpenetration. (Möbius, 1865.)'
  },
  def4: {
    id: 'def4',
    label: 'Def. 4',
    short: 'ordinary plane faces',
    text: 'A polyhedron has ordinary plane polygonal faces — no star polygons, no self-intersection. (Schläfli, 1852, refusing the urchin.)'
  },
  def5: {
    id: 'def5',
    label: 'Def. 5',
    short: 'no tunnels',
    text: 'A polyhedron is genuine only if some plane through any interior point cuts it in a single polygon — no tunnels. (de Jonquières, 1890.)'
  },
  def6: {
    id: 'def6',
    label: 'Def. 6',
    short: 'edges have two vertices',
    text: 'An edge has exactly two vertices; faces are bounded by such edges. Circles are not edges. (Delta\'s last barricade.)'
  }
}

/** @type {Record<string, ShapeDef>} */
export const SHAPES = {
  cube: {
    id: 'cube',
    name: 'Cube',
    discoverer: 'Euler\'s own test case, 1750',
    V: 8, E: 12, F: 6, chi: 2,
    breaks: 'none',
    breaksNote: 'Satisfies the conjecture: 8 − 12 + 6 = 2.',
    note: 'The proof\'s first test bed. Count it, then play the proof on it.',
    barredBy: [], barredByClauses: [],
    proofFailure: null,
    act: 'act1'
  },
  tetrahedron: {
    id: 'tetrahedron',
    name: 'Tetrahedron',
    discoverer: 'Euler\'s own test case, 1750',
    V: 4, E: 6, F: 4, chi: 2,
    breaks: 'none',
    breaksNote: 'Satisfies the conjecture: 4 − 6 + 4 = 2.',
    note: 'Already made of triangles — the proof\'s easiest run.',
    barredBy: [], barredByClauses: [],
    proofFailure: null,
    act: 'act1'
  },
  hollowCube: {
    id: 'hollowCube',
    name: 'Hollow cube',
    discoverer: 'Lhuilier 1812–13; Hessel 1832',
    V: 16, E: 24, F: 12, chi: 4,
    breaks: 'lemma1',
    breaksNote: 'Breaks Lemma 1 (global): with a face removed it will not stretch flat — the cavity keeps the surface closed.',
    note: 'A cube with a smaller cube hollowed out inside. Two nested surfaces.',
    barredBy: ['def2'], barredByClauses: ['no-cavities-tunnels', 'simple'],
    proofFailure: {
      step: 'stretchFlat',
      lemma: 'Lemma 1',
      text: 'Remove a face and try to stretch: the cavity keeps the surface closed. It will not lie flat. Lemma 1 fails — globally.'
    },
    act: 'act2'
  },
  twinsEdge: {
    id: 'twinsEdge',
    name: 'Twin tetrahedra (edge)',
    discoverer: 'Hessel 1832',
    V: 6, E: 11, F: 8, chi: 3,
    breaks: 'definition',
    breaksNote: 'Two tetrahedra glued along a whole edge. Nothing in Def. 1 forbids it — the definition, not the proof, breaks. (Twins χ = 3, not 2: a secondary-source error the dossier flags.)',
    note: 'Two tetrahedra sharing one whole edge. Count carefully: V = 6, E = 11, F = 8.',
    barredBy: ['def3'], barredByClauses: ['no-multiple-structure'],
    proofFailure: {
      step: 'stretchFlat',
      lemma: 'Lemma 1',
      text: 'Remove a face from one twin: the rest stretches — but the joined edge drags the second tetrahedron with it. The pair will not flatten as one piece.'
    },
    act: 'act2'
  },
  twinsVertex: {
    id: 'twinsVertex',
    name: 'Twin tetrahedra (vertex)',
    discoverer: 'Hessel 1832',
    V: 7, E: 12, F: 8, chi: 3,
    breaks: 'definition',
    breaksNote: 'Two tetrahedra meeting at a single vertex. The second clause of a proper definition ("no interpenetration at vertices") is what bars it.',
    note: 'Two tetrahedra touching at exactly one vertex. V = 7, E = 12, F = 8.',
    barredBy: ['def3'], barredByClauses: ['no-multiple-structure'],
    proofFailure: {
      step: 'stretchFlat',
      lemma: 'Lemma 1',
      text: 'Remove a face: each twin stretches, but they hang together by one point. One flat piece? Only by courtesy.'
    },
    act: 'act2'
  },
  faceGlue: {
    id: 'faceGlue',
    name: 'Face-glued twins (exact)',
    discoverer: 'Hessel 1832 (the book\'s analogue of 2a)',
    V: 5, E: 9, F: 6, chi: 2,
    breaks: 'none',
    breaksNote: 'Two tetrahedra glued over an exact common face. V − E + F = 2 — it refutes nothing arithmetically. It tests what your definitions do: the trap that looks like a monster.',
    note: 'Two tetrahedra sharing one exact triangular face. The count comes out 5 − 9 + 6 = 2. A pass — or is it?',
    barredBy: ['def3'], barredByClauses: ['no-multiple-structure'],
    proofFailure: null,
    act: 'act2'
  },
  urchin: {
    id: 'urchin',
    name: 'Urchin (small stellated dodecahedron)',
    discoverer: 'Kepler 1619; Poinsot 1809',
    V: 12, E: 30, F: 12, chi: -6,
    breaks: 'terms',
    breaksNote: 'Its faces are star pentagons that interpenetrate. The conjecture\'s own terms — "face", "edge" — buckle before any lemma is reached.',
    note: 'Twelve pentagram faces woven around a core. Count the vertices, edges and star faces as the book does: 12, 30, 12.',
    barredBy: ['def3', 'def4'], barredByClauses: [],
    proofFailure: {
      step: 'triangulate',
      lemma: 'Lemma 2',
      text: 'Try to triangulate a star face: its "diagonals" pass outside the face. Drawing each diagonal does not always add one face — Lemma 2 fails.'
    },
    act: 'act2'
  },
  pictureFrame: {
    id: 'pictureFrame',
    name: 'Picture frame',
    discoverer: 'Lhuilier 1812–13, p. 185',
    V: 16, E: 28, F: 12, chi: 0,
    breaks: 'lemma1',
    breaksNote: 'A frame with a tunnel through it. It can never be inflated into a sphere — and its count reads 0, not 2. Globally refutes the conjecture.',
    note: 'A cube-like frame with a square tunnel. The board shows each ring face cut by two spokes — the count 16 − 28 + 12 = 0 is the book\'s verdict.',
    barredBy: ['def5'], barredByClauses: ['no-cavities-tunnels', 'simple'],
    proofFailure: {
      step: 'stretchFlat',
      lemma: 'Lemma 1',
      text: 'Cut a face and stretch: you will not succeed. The frame can never be inflated into a sphere — the tunnel forbids it. Lemma 1 fails, globally.'
    },
    act: 'act2'
  },
  crestedCube: {
    id: 'crestedCube',
    name: 'Crested cube',
    discoverer: 'Lhuilier 1812–13, p. 186',
    V: 16, E: 24, F: 11, chi: 3,
    breaks: 'lemma2',
    breaksNote: 'A small cube seated on a big cube\'s face. The big face becomes a ring — and a ring face has no honest diagonal. Lemma 2 fails; the count reads 3.',
    note: 'A cube crested with a second, smaller cube. The big top face is now a ring around the crest\'s footprint.',
    barredBy: ['def5'], barredByClauses: ['no-crests'],
    proofFailure: {
      step: 'triangulate',
      lemma: 'Lemma 2',
      text: 'Triangulate the ring-shaped top face: the honest diagonals fall through the hole. Drawing each diagonal does not add one face — Lemma 2 fails.'
    },
    act: 'act2'
  },
  cylinder: {
    id: 'cylinder',
    name: 'Cylinder',
    discoverer: 'Lakatos\'s invention (Gamma\'s Counterexample 5)',
    V: 0, E: 2, F: 3, chi: 1,
    breaks: 'hidden-lemmas',
    breaksNote: 'Three faces (top, bottom, jacket), two edges (circles), no vertices: 0 − 2 + 3 = 1. It breaches Def. 6 first, then the hidden lemmas H1 (the network stays connected) and H2 (every face has a diagonal).',
    note: 'An ordinary solid cylinder — Gamma insists curved faces are admissible. It is convex, too. Remember that.',
    barredBy: ['def6'], barredByClauses: [],
    proofFailure: {
      step: 'stretchFlat',
      lemma: 'H1',
      text: 'Remove the jacket and stretch: the network falls into two disconnected pieces. The proof never said the network must stay connected — a hidden lemma, H1. (And H2 waits behind it: the circle faces have no diagonal at all.)'
    },
    act: 'act3'
  }
}

/** Order in which counterexamples arrive (roughly the book's). */
export const ACT2_QUEUE = ['hollowCube', 'twinsEdge', 'twinsVertex', 'faceGlue', 'urchin', 'pictureFrame', 'crestedCube']
export const ACT3_QUEUE = ['cylinder']

/**
 * χ of every roster shape, for the tests.
 * @returns {Array<{id:string, chi:number, V:number, E:number, F:number}>}
 */
export function rosterCounts () {
  return Object.values(SHAPES).map(s => ({ id: s.id, V: s.V, E: s.E, F: s.F, chi: s.chi }))
}
