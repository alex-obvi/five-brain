/**
 * The Cauchy triangulation proof, as a pure step engine.
 *
 * Decomposition follows the dossier (art_zOOrGwvg §2.2): remove a face,
 * stretch flat, triangulate, remove triangles in the two legal patterns,
 * land on the final triangle, restore the face. Each step carries its own
 * arithmetic justification, and the invariant V − E + F is asserted by the
 * tests at every step.
 *
 * @typedef {Object} ProofStep
 * @property {string} id          machine id of the step
 * @property {string} label       board label
 * @property {string} justification  arithmetic shown beside the figure
 * @property {'edge'|'vertex'|null} pattern  removal pattern, when applicable
 * @property {number} V
 * @property {number} E
 * @property {number} F
 * @property {boolean} invariant  whether V − E + F is unchanged from the start
 */

/**
 * @typedef {Object} ProofFailure
 * @property {'stretchFlat'|'triangulate'} step
 * @property {string} lemma   'Lemma 1' | 'Lemma 2' | 'H1'
 * @property {string} text
 */

/** The proof's three load-bearing lemmas plus the two hidden ones. */
export const LEMMAS = {
  L1: 'Lemma 1 — after removing a face, the rest stretches flat (as one connected piece).',
  L2: 'Lemma 2 — every face can be triangulated: drawing each diagonal always adds one face.',
  L3: 'Lemma 3 — the triangles can be numbered so that removal follows only the two legal patterns.',
  H1: 'Hidden lemma H1 — the stretched network stays connected.',
  H2: 'Hidden lemma H2 — every face has at least one diagonal.'
}

/**
 * Build the full step sequence for a shape that passes the proof.
 * @param {{V:number, E:number, F:number, diagonals:number}} spec
 *   counts of the whole polyhedron; diagonals = number of triangulation
 *   strokes the remaining faces need after the face removal.
 * @returns {ProofStep[]}
 */
export function proofSteps (spec) {
  const { V, E, F, diagonals } = spec
  const chi = V - E + F
  if (chi !== 2) throw new Error(`proofSteps: expected V−E+F=2, got ${chi}`)
  /** @type {ProofStep[]} */
  const steps = []

  // Step 1 — remove one face.
  steps.push({
    id: 'remove-face',
    label: 'Remove one face',
    justification: `Cut out a face: F drops by exactly 1. Network: V−E+F = ${V}−${E}+${F - 1} = 1.`,
    pattern: null,
    V, E, F: F - 1,
    invariant: true
  })
  // Step 2 — stretch flat.
  steps.push({
    id: 'stretch-flat',
    label: 'Stretch flat',
    justification: 'Stretching deforms nothing that V, E, F count: the network still has V−E+F = 1.',
    pattern: null,
    V, E, F: F - 1,
    invariant: true
  })
  // Step 3 — triangulate: each diagonal adds one edge and one face.
  const E2 = E + diagonals
  const F2 = (F - 1) + diagonals
  steps.push({
    id: 'triangulate',
    label: `Triangulate (${diagonals} diagonal${diagonals === 1 ? '' : 's'})`,
    justification: `Each diagonal adds one edge and splits one face into two: (E+1)+(F−1) keeps V−E+F = 1. Now ${V}−${E2}+${F2} = 1.`,
    pattern: null,
    V, E: E2, F: F2,
    invariant: true
  })
  // Step 4 — remove triangles one by one in the two legal patterns.
  // Ending at a bare triangle 3/3/1 fixes the counts of the two patterns:
  //   vertex removals vr = V − 3;   removals r = F2 − 1;   edge removals e = r − vr.
  const vr = V - 3
  const r = F2 - 1
  const e = r - vr
  if (vr < 0 || e < 0 || e + 2 * vr !== E2 - 3) {
    throw new Error(`proofSteps: no legal removal schedule for V=${V} E=${E} F=${F}`)
  }
  /** @type {Array<'edge'|'vertex'>} */
  const patterns = []
  const n = Math.min(e, vr)
  for (let i = 0; i < n; i++) patterns.push('edge', 'vertex')
  if (e > n) for (let i = 0; i < e - n; i++) patterns.push('edge')
  if (vr > n) for (let i = 0; i < vr - n; i++) patterns.push('vertex')
  let cv = V
  let ce = E2
  let cf = F2
  for (const pattern of patterns) {
    if (pattern === 'edge') {
      cv -= 0; ce -= 1; cf -= 1
      steps.push({
        id: 'remove-edge-triangle',
        label: 'Remove a boundary triangle (edge case)',
        justification: `The triangle shares ONE edge with the rest: removing it deletes 1 face and 1 edge. ${cv}−${ce}+${cf} = ${cv - ce + cf}.`,
        pattern,
        V: cv, E: ce, F: cf,
        invariant: true
      })
    } else {
      cv -= 1; ce -= 2; cf -= 1
      steps.push({
        id: 'remove-vertex-triangle',
        label: 'Remove a boundary triangle (vertex case)',
        justification: `The triangle shares TWO edges and the vertex between them: removing it deletes 1 face, 2 edges, 1 vertex. ${cv}−${ce}+${cf} = ${cv - ce + cf}.`,
        pattern,
        V: cv, E: ce, F: cf,
        invariant: true
      })
    }
  }
  // Termination.
  steps.push({
    id: 'final-triangle',
    label: 'Final triangle',
    justification: `The process ends at one triangle: V−E+F = 3−3+1 = 1 — matching the flat network's value.`,
    pattern: null,
    V: 3, E: 3, F: 1,
    invariant: true
  })
  steps.push({
    id: 'restore-face',
    label: 'Restore the removed face',
    justification: 'Restoring the face adds 1 back: V−E+F = 2. Q.E.D. — for anything the proof\'s lemmas cover.',
    pattern: null,
    V, E, F,
    invariant: true
  })
  return steps
}

/**
 * Run the proof against a shape, truncating at the step where one of its
 * lemmas (or a hidden lemma) fails — per the shape's dossier entry.
 * @param {import('./shapes.js').ShapeDef} shape
 * @param {{diagonals?: number}} [opts]
 * @returns {{steps: ProofStep[], failure: ProofFailure|null}}
 */
export function attemptProof (shape, opts = {}) {
  const failure = shape.proofFailure
  if (!failure) {
    const diagonals = opts.diagonals ?? (shape.id === 'cube' ? 5 : shape.id === 'tetrahedron' ? 0 : 0)
    return { steps: proofSteps({ V: shape.V, E: shape.E, F: shape.F, diagonals }), failure: null }
  }
  // Build the steps the shape survives, then stop at the failing one.
  const { V, E, F } = shape
  /** @type {ProofStep[]} */
  const steps = []
  if (failure.step === 'stretchFlat') {
    steps.push({
      id: 'remove-face',
      label: 'Remove one face',
      justification: `Cut out a face: F drops to ${F - 1}. Network would need V−E+F = ${V}−${E}+${F - 1} = ${V - E + F - 1} = 1.`,
      pattern: null, V, E, F: F - 1, invariant: true
    })
    return { steps, failure }
  }
  if (failure.step === 'triangulate') {
    steps.push({
      id: 'remove-face',
      label: 'Remove one face',
      justification: `F drops to ${F - 1}; V−E+F = ${V - E + F - 1}.`,
      pattern: null, V, E, F: F - 1, invariant: true
    })
    steps.push({
      id: 'stretch-flat',
      label: 'Stretch flat',
      justification: 'This much succeeds — the surface does flatten (however oddly).',
      pattern: null, V, E, F: F - 1, invariant: true
    })
    return { steps, failure }
  }
  return { steps, failure: null }
}

/**
 * Verdict of a count against the current theorem. Pure helper used by the
 * state machine: a shape refutes when χ differs from the theorem's promise.
 * @param {{id:string, V:number, E:number, F:number, chi:number}} shape
 * @param {{statement:string, clauses:string[]}} theorem
 * @returns {{refuted: boolean, chi: number, reading: string}}
 */
export function countVerdict (shape, theorem) {
  const chi = shape.V - shape.E + shape.F
  if (shape.chi !== chi) {
    throw new Error(`countVerdict: board counts for ${shape.id} give χ=${chi} but the dossier says ${shape.chi}`)
  }
  const refuted = chi !== 2
  const reading = refuted
    ? `${shape.V} − ${shape.E} + ${shape.F} = ${chi} ≠ 2. Refuted.`
    : `${shape.V} − ${shape.E} + ${shape.F} = 2. The count passes — ${theorem.clauses.length ? 'but the definitions still have something to say.' : 'or does it?'}`
  return { refuted, chi, reading }
}
