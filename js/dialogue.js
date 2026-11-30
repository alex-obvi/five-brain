/**
 * Classroom dialogue — adapted paraphrase in the cast's voices, with
 * spot-quotes for the book's load-bearing lines only (spec, locked decisions).
 *
 * Cast positions are book-fixed (dossier §2.4). The player holds the swing
 * vote; the NPCs suggest, the player decides.
 *
 * @typedef {Object} Line
 * @property {string} speaker
 * @property {string} text
 * @property {'quote'|null} [quote]  marks a verbatim Lakatos line
 */

/** Opening beat — Teacher presents the conjecture and Cauchy's thought experiment. */
export const OPENING = [
  { speaker: 'Teacher', text: 'Welcome. Today we discuss a famous conjecture: for every polyhedron, V − E + F = 2. Vertices, edges, faces of any solid bounded by plane polygons — always two. This is our Def. 1 of a polyhedron: a solid bounded by plane polygonal faces. Legendre\'s definition, from 1794.' },
  { speaker: 'Alpha', text: 'I wonder whether it is really proven. Euler stated it for all polyhedra in 1750 and never found the exception — but has anyone tried to prove it properly?' },
  { speaker: 'Teacher', text: 'Cauchy has, in 1811. I propose to retain the time-honoured technical term "proof" for a thought-experiment which suggests a decomposition of the original conjecture into subconjectures.', quote: 'quote' },
  { speaker: 'Teacher', text: 'Do not simply believe the proof — play it. You will run it yourself, on real figures, step by step, and watch what each step costs. Then we shall see what it is worth.' }
]

/** Act I proof beats. */
export const PROOF_INTRO = {
  cube: [
    { speaker: 'Teacher', text: 'Take the cube. Count its vertices, edges and faces as you play the proof: V − E + F = 8 − 12 + 6 = 2. Now the thought experiment. Imagine the surface thin rubber, hollow inside.' }
  ],
  tetrahedron: [
    { speaker: 'Teacher', text: 'Now the tetrahedron — already made of triangles, so triangulation will have nothing to do. If the proof survives here too, we may believe we have something.' },
    { speaker: 'Beta', text: 'I have checked the data: cubes, prisms, pyramids, octahedra — all give 2. I begin to trust the pattern.' }
  ]
}

export const PROOF_OUTRO = [
  { speaker: 'Teacher', text: 'So the proof "works". But now we know what it really is: three lemmas in a trenchcoat. We have at least three opportunities for counterexamples instead of one.' },
  { speaker: 'Gamma', text: 'Then let us go monster-hunting. Bring me your strangest solids.' }
]

/** Per-counterexample beats. @type {Record<string, Line[]>} */
export const SHAPE_INTRO = {
  hollowCube: [
    { speaker: 'Teacher', text: 'Alpha, you had something on your mind.' },
    { speaker: 'Alpha', text: 'I wonder. Take a cube — and hollow it out, a smaller cube removed from inside, like a case for a case. Count: sixteen vertices, twenty-four edges, twelve faces.' },
    { speaker: 'Alpha', text: 'For each cube alone V − E + F = 2. For this hollow cube, 4 − and your "general theorem" dies at 16 − 24 + 12 = 4.' }
  ],
  twinsEdge: [
    { speaker: 'Gamma', text: 'While Delta polishes his definitions — two tetrahedra, glued together along one whole edge. Six vertices, eleven edges, eight faces.' },
    { speaker: 'Gamma', text: 'V − E + F = 3. What is a "polyhedron", such that this is not one? Count it and tell me.' }
  ],
  twinsVertex: [
    { speaker: 'Gamma', text: 'Or two tetrahedra touching at a single vertex — no shared edge, just a point. Seven vertices, twelve edges, eight faces: V − E + F = 3.' },
    { speaker: 'Delta', text: 'A woman with a child in her womb is not a counterexample. But... this pair barely clings together by a point. Let me think about what a definition should forbid.' }
  ],
  faceGlue: [
    { speaker: 'Gamma', text: 'Now a cunning one: two tetrahedra glued over an exact common triangular face. Five vertices, nine edges, six faces.' },
    { speaker: 'Gamma', text: 'V − E + F = 2. Your formula holds — and yet tell me honestly: is THAT a polyhedron?' }
  ],
  urchin: [
    { speaker: 'Gamma', text: 'Kepler drew this in 1619 and called it our urchin: twelve pentagram faces woven through each other. Vertices 12, edges 30, faces 12.' },
    { speaker: 'Gamma', text: 'V − E + F = −6. Do not adjust your eyes. Adjust your definitions — or your concept of what a "face" is.' }
  ],
  pictureFrame: [
    { speaker: 'Alpha', text: 'A picture frame. A cube-like frame with a square tunnel bored through it.' },
    { speaker: 'Alpha', text: 'Cut a face and try to stretch — you will not succeed. It can never be inflated into a sphere. And count: on the board each ring face has been cut by two spokes so every face is a true disk. 16 − 28 + 12 = 0.' }
  ],
  crestedCube: [
    { speaker: 'Alpha', text: 'Lhuilier found a crested cube in 1813: a small cube seated on the face of a big one. The big top face becomes a ring around the crest\'s footprint.' },
    { speaker: 'Alpha', text: 'Count it: 16 vertices, 24 edges, 11 faces — the ring face counts as one face, as it should. V − E + F = 3.' }
  ],
  cylinder: [
    { speaker: 'Gamma', text: 'Enough of edges and vertices for a moment. An ordinary cylinder. Three faces: top, bottom, jacket. Two edges: two circles. No vertices.' },
    { speaker: 'Gamma', text: 'V − E + F = 0 − 2 + 3 = 1. And before Delta reaches for his barricades: it is convex. It is smooth. It is as ordinary as a can.' }
  ]
}

/** Reactions when the count refutes the current theorem. @type {Record<string, Line[]>} */
export const REFUTATION_BEATS = {
  hollowCube: [
    { speaker: 'Delta', text: 'It is a monster, a pathological case, not a counterexample.', quote: 'quote' },
    { speaker: 'Teacher', text: 'Or — note what the proof assumed. Remove a face and stretch: the cavity will not let the surface lie flat. Our first lemma was silently doing all the work.' }
  ],
  twinsEdge: [
    { speaker: 'Delta', text: 'Two solids fused along an edge — no honest polyhedron looks like that. Define polyhedron so that it is excluded, and the theorem stands.' },
    { speaker: 'Teacher', text: 'Mind you: nothing in Cauchy\'s proof fails here. The proof never broke. The DEFINITION did. Decide what mathematics should do with such a case.' }
  ],
  twinsVertex: [
    { speaker: 'Gamma', text: 'Its sibling: same trick, one shared vertex instead of a shared edge. Still 3.' },
    { speaker: 'Delta', text: 'Then the definition must forbid meeting at a point without proper faces around it. I look for order and harmony in mathematics.' }
  ],
  faceGlue: [],
  urchin: [
    { speaker: 'Gamma', text: 'Call them hopeful monsters if you like. This one breaks your terms before your lemmas: what is a "face" that passes through itself?' },
    { speaker: 'Rho', text: 'Wait. Do not bar it — describe it honestly. Its twelve pentagram faces are 60 ordinary triangles, doubled along the interpenetrations. Recounted that way, the urchin gives V − E + F = 2.' }
  ],
  pictureFrame: [
    { speaker: 'Teacher', text: 'A genuine global counterexample — and a genuine local one: Lemma 1 itself. Cut a face, and the frame will not stretch.' },
    { speaker: 'Teacher', text: 'And look at the board once more. With the ring faces left uncut, the same figure counts 16 − 24 + 10 = 2 — and lies. Euler\'s arithmetic is only as honest as the faces: a face must be a disk for the count to mean anything. The frame\'s rings are not disks; cut each ring twice and the truth comes out: 0.' }
  ],
  crestedCube: [
    { speaker: 'Teacher', text: 'The count refutes the conjecture again — 3 — but see HOW the proof dies. The surface stretches fine. It is the ring-shaped top face that kills Lemma 2: an honest diagonal falls through the hole.' },
    { speaker: 'Alpha', text: 'So "simple" is not enough! Your refined theorem dies of the same disease one organ later.' }
  ],
  cylinder: [
    { speaker: 'Delta', text: 'Circles as edges? Edges with no vertices? This breaches the very grammar of the words. Defend whatever definition you like — I shall defend the words.' },
    { speaker: 'Gamma', text: 'Run Cauchy\'s proof on it, Teacher. Remove the jacket and stretch: the network falls into TWO disconnected pieces. Did your proof ever say it would not?' },
    { speaker: 'Teacher', text: 'It did not say. There — hidden lemma one: the stretched network stays connected. And behind it, hidden lemma two: every face has a diagonal. The cylinder\'s circle faces have none at all. Our "trivially true" steps were assumptions all along.' }
  ]
}

/** Beats when the shape's count passes the theorem. @type {Record<string, Line[]>} */
export const PASS_BEAT = {
  faceGlue: [
    { speaker: 'Gamma', text: 'It passes your arithmetic. And yet it is the very twin of the monsters you just barred — if Def. 3 bars the twins, it bars this too, clause one: exactly two faces at every edge.' },
    { speaker: 'Teacher', text: 'This is the interesting case: nothing to fix in the numbers, everything to fix in the words. What do we do with a shape the formula cannot see?'
    }
  ]
}

/**
 * Reaction lines per response method. `after` lines play after the ledger
 * updates. @type {Record<string, {reaction: Line[]}>}
 */
export const RESPONSE_BEATS = {
  'monster-bar': {
    reaction: [
      { speaker: 'Delta', text: 'Good. A monster, a pathological case, not a counterexample. The definition will keep it out.' }
    ]
  },
  'exception-bar': {
    reaction: [
      { speaker: 'Beta', text: 'No conjecture is generally valid, but only valid in a certain restricted domain that excludes the exceptions. They are just exceptions.', quote: 'quote' },
      { speaker: 'Teacher', text: 'A restricted domain, Beta. But how can you be sure that you have enumerated all exceptions?' }
    ]
  },
  'monster-adjust': {
    reaction: [
      { speaker: 'Rho', text: 'Sixty ordinary triangles, counted as twelve doubled star faces — that is all the monster ever was. Recounted, it fits the formula.' },
      { speaker: 'Gamma', text: 'You have not killed the monster. You have translated it. Interesting.' }
    ]
  },
  'lemma-incorporate': {
    reaction: [
      { speaker: 'Teacher', text: 'Criticism is not necessarily destruction. The lemma that failed becomes a condition of the theorem: the proof is improved and extended at a stroke.', quote: 'quote' }
    ]
  },
  'concept-stretch': {
    reaction: [
      { speaker: 'Epsilon', text: 'Then let us stretch the concepts. Widen "polyhedron", "edge", "face" until the exceptions become examples — and watch what the theorem turns into.' }
    ]
  },
  surrender: {
    reaction: [
      { speaker: 'Teacher', text: 'Surrender? Columbus did not reach India but he discovered something quite interesting.', quote: 'quote' }
    ]
  },
  'exclude-def3': {
    reaction: [
      { speaker: 'Delta', text: 'Clause one of my definition settles it: exactly two faces at every edge. The glue is excluded with its twins.' }
    ]
  },
  admit: {
    reaction: [
      { speaker: 'Teacher', text: 'Admitted without a clause. Sometimes the honest answer is that the formula simply holds.' }
    ]
  }
}

/** Act III endgame: Epsilon's stretching and Lambda's naming. */
export const ENDGAME = [
  { speaker: 'Epsilon', text: 'The infinite regress can be halted by trivially true lemmas, which need not be turned into conditions. This is no game but a serious matter.', quote: 'quote' },
  { speaker: 'Epsilon', text: 'So stretch: let "polyhedron" mean whatever your final clauses admit — surfaces, simply-connected, honestly counted. The stretched theorem is no longer about solids; it is about what counting can see.' },
  { speaker: 'Alpha', text: 'And if stretching goes too far?' },
  { speaker: 'Epsilon', text: 'Unlimited concept-stretching destroys meaning. Mitigated stretching may turn mathematical truth into logical truth — the theorem true by construction of its terms.' },
  { speaker: 'Lambda', text: 'Then let me name what this classroom has been doing since Alpha said "I wonder": the method of proofs and refutations. Its pattern: conjecture, proof, counterexample, and the choice — bar, except, adjust, incorporate, or stretch.' },
  { speaker: 'Lambda', text: 'One law binds the methods: the principle of retransmission of falsity. A counterexample to a lemma is a counterexample to the conjecture it props up — and to every theorem built on the same terms.' }
]

export const EPILOGUE_INTRO = [
  { speaker: 'Teacher', text: 'Let the class minute your choices beside history\'s. Not as a grade — as a rational reconstruction: the route you took, beside the route mathematics took.' }
]

export const EPILOGUE_OUTRO = [
  { speaker: 'Teacher', text: 'Poincaré closed the century with a diagnosis that could head this whole classroom\'s minutes: "Logic sometimes makes monsters."', quote: 'quote' },
  { speaker: 'Teacher', text: 'And history\'s own verdict — the exceptions were never errors. They were the concept polyhedron, growing until the theorem became true under its final definitions.' },
  { speaker: 'Zeta', text: 'I began by observing nothing. You will want Part IV for deductive guessing — that, and the salt domes, are another lesson.', quote: 'quote' }
]

/** Beta's convexity stronghold, broken from inside (cylinder beat, Act III). @type {Line[]} */
export const CONVEXITY_BEAT = [
  { speaker: 'Beta', text: 'Then let us retreat to safety: all convex polyhedra are Eulerian. No monster of yours is convex.' },
  { speaker: 'Gamma', text: 'What about my cylinder? It is convex!', quote: 'quote' },
  { speaker: 'Beta', text: 'It is a joke!' }
]

/** The ring-face teachable moment (picture-frame arc). @type {Line[]} */
export const RING_FACE_BEAT = [
  { speaker: 'Kappa', text: '(aside) First the frame\'s rings had to be cut twice before the count told the truth. Now a crest grows a ring on a cube. Is no face safe from becoming an annulus?' }
]
