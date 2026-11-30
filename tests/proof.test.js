import test from 'node:test'
import assert from 'node:assert/strict'
import { proofSteps, attemptProof, countVerdict, LEMMAS } from '../js/proof.js'
import { SHAPES } from '../js/shapes.js'

test('cube: proof steps preserve the invariant and land on 1 then 2', () => {
  const steps = proofSteps({ V: 8, E: 12, F: 6, diagonals: 5 })
  const process = steps.slice(0, -1)
  for (const s of process) {
    assert.equal(s.V - s.E + s.F, 1, `step ${s.id} must keep V−E+F = 1`)
  }
  assert.equal(process[process.length - 1].id, 'final-triangle')
  assert.deepEqual(
    [process[process.length - 1].V, process[process.length - 1].E, process[process.length - 1].F],
    [3, 3, 1],
    'the process ends at a single triangle'
  )
  const final = steps[steps.length - 1]
  assert.equal(final.id, 'restore-face')
  assert.equal(final.V - final.E + final.F, 2)
})

test('tetrahedron: proof runs with zero diagonals', () => {
  const steps = proofSteps({ V: 4, E: 6, F: 4, diagonals: 0 })
  const tri = steps.find(s => s.id === 'triangulate')
  assert.ok(tri, 'triangulate step must exist')
  assert.equal(tri.E, 6)
  assert.equal(tri.F, 3)
  for (const s of steps.slice(0, -1)) assert.equal(s.V - s.E + s.F, 1)
  assert.equal(steps[steps.length - 1].V - steps[steps.length - 1].E + steps[steps.length - 1].F, 2)
})

test('removal schedule uses only the two legal patterns and ends at 3/3/1', () => {
  const steps = proofSteps({ V: 8, E: 12, F: 6, diagonals: 5 })
  const removals = steps.filter(s => s.pattern)
  for (let i = 0; i < removals.length; i++) {
    const r = removals[i]
    assert.ok(r.pattern === 'edge' || r.pattern === 'vertex')
    const prev = i === 0 ? { F: 10, E: 17, V: 8 } : removals[i - 1]
    if (r.pattern === 'edge') {
      assert.deepEqual([r.F, r.E, r.V], [prev.F - 1, prev.E - 1, prev.V], `removal ${i}`)
    } else {
      assert.deepEqual([r.F, r.E, r.V], [prev.F - 1, prev.E - 2, prev.V - 1], `removal ${i}`)
    }
  }
  // Edge removals delete (1 face, 1 edge); vertex removals (1 face, 2 edges, 1 vertex).
  const edges = removals.filter(r => r.pattern === 'edge').length
  const verts = removals.filter(r => r.pattern === 'vertex').length
  assert.equal(edges + verts, 9, '10 triangles minus the final one')
  assert.equal(verts, 5, 'vertex removals = V − 3')
  assert.equal(edges, 4)
})

test('attemptProof: hollow cube breaks Lemma 1 at stretch-flat', () => {
  const { failure } = attemptProof(SHAPES.hollowCube)
  assert.ok(failure)
  assert.equal(failure.step, 'stretchFlat')
  assert.equal(failure.lemma, 'Lemma 1')
})

test('attemptProof: urchin and crested cube break Lemma 2 at triangulate', () => {
  for (const id of ['urchin', 'crestedCube']) {
    const { failure, steps } = attemptProof(SHAPES[id])
    assert.ok(failure, `${id} must fail the proof`)
    assert.equal(failure.lemma, 'Lemma 2')
    assert.equal(failure.step, 'triangulate')
    assert.equal(steps[steps.length - 1].id, 'stretch-flat', 'fails after stretching')
  }
})

test('attemptProof: cylinder surfaces hidden lemma H1', () => {
  const { failure } = attemptProof(SHAPES.cylinder)
  assert.ok(failure)
  assert.equal(failure.lemma, 'H1')
})

test('attemptProof: cube and tetrahedron complete the proof', () => {
  for (const id of ['cube', 'tetrahedron', 'faceGlue']) {
    const { failure } = attemptProof(SHAPES[id])
    assert.equal(failure, null, `${id} should pass the proof`)
  }
})

const NO_CLAUSES = { statement: 'V − E + F = 2 for every polyhedron.', clauses: [] }

test('countVerdict: board arithmetic must agree with the dossier χ', () => {
  for (const shape of Object.values(SHAPES)) {
    const v = countVerdict(shape, NO_CLAUSES)
    assert.equal(v.chi, shape.V - shape.E + shape.F)
    assert.equal(v.chi, shape.chi, `${shape.id}: board count disagrees with the dossier`)
  }
})

test('countVerdict: refutes exactly when χ ≠ 2', () => {
  assert.equal(countVerdict(SHAPES.cube, NO_CLAUSES).refuted, false)
  assert.equal(countVerdict(SHAPES.hollowCube, NO_CLAUSES).refuted, true)
  assert.equal(countVerdict(SHAPES.faceGlue, NO_CLAUSES).refuted, false)
})

test('the lemma register names all five load-bearing lemmas', () => {
  assert.deepEqual(Object.keys(LEMMAS).sort(), ['H1', 'H2', 'L1', 'L2', 'L3'])
})
