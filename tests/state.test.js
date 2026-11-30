import test from 'node:test'
import assert from 'node:assert/strict'
import { initialState, transition, availableResponses, ledgerView } from '../js/state.js'
import { proofSteps } from '../js/proof.js'
import { saveGame, loadGame, clearSavedGame } from '../js/persistence.js'

// Node has no localStorage — persistence.js degrades quietly. Provide a shim
// so the round-trip test can exercise the real save/load path.
if (typeof globalThis.localStorage === 'undefined') {
  const mem = new Map()
  globalThis.localStorage = /** @type {Storage} */ (/** @type {unknown} */ ({
    /** @param {string} k */
    getItem: k => (mem.has(k) ? mem.get(k) : null),
    /** @param {string} k @param {string} v */
    setItem: (k, v) => mem.set(k, String(v)),
    /** @param {string} k */
    removeItem: k => mem.delete(k)
  }))
}

// Helpers --------------------------------------------------------------------

/** Drive Act I to completion (cube proof, then tetrahedron proof). */
function finishAct1 () {
  let s = transition(initialState(), { type: 'start' })
  const cube = proofSteps({ V: 8, E: 12, F: 6, diagonals: 5 })
  s = transition(s, { type: 'begin-proof', shapeId: 'cube' })
  for (let i = 0; i < cube.length; i++) s = transition(s, { type: 'proof-step' })
  const tet = proofSteps({ V: 4, E: 6, F: 4, diagonals: 0 })
  s = transition(s, { type: 'begin-proof', shapeId: 'tetrahedron' })
  for (let i = 0; i < tet.length; i++) s = transition(s, { type: 'proof-step' })
  return transition(s, { type: 'finish-proof' })
}

/** State parked at the response gate for a shape whose counts refute.
 * @param {string} shapeId
 */
function atRefutation (shapeId) {
  let s = finishAct1()
  s = transition(s, { type: 'raise-counterexample', shapeId })
  s = transition(s, { type: 'submit-count' })
  return s
}

// Fresh state ----------------------------------------------------------------

test('fresh state: theorem v1, Def. 1 only, title scene', () => {
  const s = initialState()
  assert.equal(s.theorem.version, 1)
  assert.deepEqual(s.theorem.clauses, [])
  assert.equal(s.definitions.def1, true)
  assert.equal(s.scene, 'title')
  assert.equal(s.history.length, 0)
})

// Act I ----------------------------------------------------------------------

test('act1: playing both proofs opens Act II on the hollow cube', () => {
  const s = finishAct1()
  assert.equal(s.scene, 'act2')
  assert.equal(s.act, 2)
  assert.equal(s.currentShape, 'hollowCube')
  assert.equal(s.phase, 'offer')
})

// The refutation gate --------------------------------------------------------

test('hollow cube: counts refute, Beta\u2019s exception-barring is on the table', () => {
  const s = atRefutation('hollowCube')
  assert.equal(s.phase, 'refutation')
  assert.equal(s.flags.betaIntroduced, true)
  const methods = availableResponses(s).map(r => r.method)
  assert.ok(methods.includes('monster-bar'))
  assert.ok(methods.includes('exception-bar'), 'Beta introduced it this very scene')
  assert.ok(methods.includes('surrender'))
  assert.ok(!methods.includes('concept-stretch'), 'stretching is gated to the endgame')
  assert.ok(!methods.includes('lemma-incorporate'), 'the Teacher has not named it yet')
})

test('faceGlue passes (χ = 2) — a definition-testing trap, not a dead end', () => {
  let s = finishAct1()
  s = transition(s, { type: 'raise-counterexample', shapeId: 'faceGlue' })
  s = transition(s, { type: 'submit-count' })
  assert.equal(s.phase, 'pass')
  const methods = availableResponses(s).map(r => r.method)
  assert.ok(methods.includes('exclude-def3'))
  assert.ok(methods.includes('admit'))
})

// Consequences: same state, different response ⇒ different ledger -----------

test('same state + different responses ⇒ different ledgers and reachability', () => {
  const base = atRefutation('hollowCube')
  const barred = transition(base, { type: 'respond', method: 'monster-bar' })
  const excepted = transition(base, { type: 'respond', method: 'exception-bar' })

  // Definitions diverge: only monster-barring writes Def. 2.
  assert.equal(barred.definitions.def2, true)
  assert.ok(!excepted.definitions.def2)

  // Theorem diverges: only exception-barring adds a domain clause.
  assert.ok(barred.theorem.clauses.length === 0)
  assert.ok(excepted.theorem.clauses.includes('no-cavities-tunnels'))

  // Both bump the theorem version — the theory visibly moved.
  assert.equal(barred.theorem.version, 2)
  assert.equal(excepted.theorem.version, 2)
})

test('monster-barring the twins strands the urchin behind Def. 3', () => {
  const base = atRefutation('twinsEdge')
  const s = transition(base, { type: 'respond', method: 'monster-bar' })
  assert.equal(s.definitions.def3, true)
  assert.equal(s.counterexamples.urchin.status, 'unreachable', 'urchin unreachable under the narrowed definition')
  assert.notEqual(s.counterexamples.faceGlue.status, 'live', 'face-glued twins die too')
  assert.equal(s.counterexamples.hollowCube.status, 'live', 'earlier-refuted shapes stay as they were')
})

test('exception-barring the frame kills it without touching the definitions', () => {
  let s = atRefutation('hollowCube')
  s = transition(s, { type: 'respond', method: 'monster-bar' }) // Def. 2 only; frame stays live
  s = transition(s, { type: 'continue' })
  s = transition(s, { type: 'raise-counterexample', shapeId: 'pictureFrame' })
  s = transition(s, { type: 'submit-count' })
  assert.equal(s.flags.teacherIntroduced, true, 'the Teacher names lemma-incorporation here')
  s = transition(s, { type: 'respond', method: 'exception-bar' })
  assert.equal(s.counterexamples.pictureFrame.status, 'neutralized')
  assert.ok(s.theorem.clauses.includes('no-cavities-tunnels'))
  assert.ok(!['def3', 'def4', 'def5', 'def6'].some(d => s.definitions[d]), 'no definition written')
})

test('cost copy is present on every response button before commit', () => {
  const s = atRefutation('urchin')
  for (const r of availableResponses(s)) {
    assert.ok(r.cost.length > 20, `${r.method} must state its cost`)
  }
})

// Surrender ------------------------------------------------------------------

test('surrender ends the run early; the epilogue scores it honestly', () => {
  let s = atRefutation('hollowCube')
  s = transition(s, { type: 'respond', method: 'surrender' })
  assert.equal(s.phase, 'surrendered')
  assert.equal(s.flags.surrendered, true)
  s = transition(s, { type: 'open-epilogue' })
  assert.equal(s.scene, 'epilogue')
})

// Purity, undo, persistence --------------------------------------------------

test('pure transitions: replaying the same action yields identical states', () => {
  const base = atRefutation('hollowCube')
  assert.deepEqual(
    transition(base, { type: 'respond', method: 'monster-bar' }),
    transition(base, { type: 'respond', method: 'monster-bar' })
  )
})

test('transitions never mutate the input state — undo is keeping the old object', () => {
  const base = atRefutation('hollowCube')
  const snapshot = JSON.parse(JSON.stringify(base))
  transition(base, { type: 'respond', method: 'monster-bar' })
  assert.deepEqual(base, snapshot, 'base state must be untouched')
})

test('save/resume round-trips through JSON', () => {
  const s = transition(atRefutation('hollowCube'), { type: 'respond', method: 'monster-bar' })
  assert.ok(saveGame(s))
  assert.deepEqual(loadGame(), s)
  clearSavedGame()
  assert.equal(loadGame(), null)
})

// Full arc -------------------------------------------------------------------

test('full arc: every refuted shape answered, theorem ends settled, epilogue reachable', () => {
  let s = finishAct1()
  /** @param {string} id */
  const refute = (id) => {
    s = transition(s, { type: 'raise-counterexample', shapeId: id })
    s = transition(s, { type: 'submit-count' })
  }
  refute('hollowCube')
  s = transition(s, { type: 'respond', method: 'monster-bar' }) // Def. 2 strands nothing else
  s = transition(s, { type: 'continue' })
  refute('twinsEdge')
  s = transition(s, { type: 'respond', method: 'exception-bar' }) // clause, not Def. 3 — urchin stays live
  s = transition(s, { type: 'continue' })
  refute('urchin')
  s = transition(s, { type: 'respond', method: 'monster-adjust' })
  s = transition(s, { type: 'continue' })
  refute('pictureFrame')
  s = transition(s, { type: 'respond', method: 'lemma-incorporate' })
  s = transition(s, { type: 'continue' })
  refute('crestedCube')
  s = transition(s, { type: 'respond', method: 'lemma-incorporate' })
  assert.equal(s.theorem.final, true, 'crested-cube incorporation settles the theorem')
  s = transition(s, { type: 'continue' })
  assert.equal(s.scene, 'act3')
  assert.equal(s.currentShape, 'cylinder')
  refute('cylinder')
  assert.equal(s.flags.hiddenLemmasSurfaced, true)
  s = transition(s, { type: 'respond', method: 'concept-stretch' })
  assert.equal(s.theorem.stretched, true)
  s = transition(s, { type: 'continue' })
  s = transition(s, { type: 'continue' })
  assert.equal(s.scene, 'epilogue')
  const ledger = ledgerView(s)
  assert.ok(ledger.neutralized.length >= 7)
  assert.equal(ledger.live.length, 0)
  assert.equal(ledger.unreachable.length, 0, 'the careful route strands nobody')
})

test('the monster-barring spree: early bars strand the roster and impoverish the end', () => {
  let s = finishAct1()
  /** @param {string} id */
  const refute = (id) => {
    s = transition(s, { type: 'raise-counterexample', shapeId: id })
    s = transition(s, { type: 'submit-count' })
  }
  refute('hollowCube')
  s = transition(s, { type: 'respond', method: 'monster-bar' })
  s = transition(s, { type: 'continue' })
  refute('twinsEdge')
  s = transition(s, { type: 'respond', method: 'monster-bar' }) // Def. 3: urchin, faceGlue stranded
  s = transition(s, { type: 'continue' })
  assert.equal(s.currentShape, 'pictureFrame', 'the loop skips the stranded shapes')
  assert.equal(s.counterexamples.urchin.status, 'unreachable')
  assert.notEqual(s.counterexamples.faceGlue.status, 'live', 'face-glued twins die too')
  // The frame survives Def. 3, so the Teacher still introduces lemma-incorporation —
  // but the route has already lost the urchin and the face-glue trap.
  refute('pictureFrame')
  s = transition(s, { type: 'respond', method: 'lemma-incorporate' })
  s = transition(s, { type: 'continue' })
  refute('crestedCube')
  s = transition(s, { type: 'respond', method: 'lemma-incorporate' })
  assert.equal(s.theorem.final, true)
  const ledger = ledgerView(s)
  assert.ok(ledger.unreachable.includes('urchin'), 'the spree strands the urchin behind Def. 3')
  assert.ok(!ledger.neutralized.includes('urchin'))
})
