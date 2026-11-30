import test from 'node:test'
import assert from 'node:assert/strict'
import { SHAPES, DEFINITIONS, ACT2_QUEUE, rosterCounts } from '../js/shapes.js'
import { figureSvg, proofSvg } from '../js/render.js'
import { proofSteps } from '../js/proof.js'

test('dossier counts, verbatim: the eight counterexamples', () => {
  const expected = {
    hollowCube: { V: 16, E: 24, F: 12, chi: 4 },
    twinsEdge: { V: 6, E: 11, F: 8, chi: 3 },
    twinsVertex: { V: 7, E: 12, F: 8, chi: 3 },
    faceGlue: { V: 5, E: 9, F: 6, chi: 2 },
    urchin: { V: 12, E: 30, F: 12, chi: -6 },
    pictureFrame: { V: 16, E: 28, F: 12, chi: 0 },
    crestedCube: { V: 16, E: 24, F: 11, chi: 3 },
    cylinder: { V: 0, E: 2, F: 3, chi: 1 }
  }
  const counts = Object.fromEntries(rosterCounts().map(c => [c.id, c]))
  for (const [id, want] of Object.entries(expected)) {
    assert.deepEqual(
      { V: counts[id].V, E: counts[id].E, F: counts[id].F, chi: counts[id].chi },
      want,
      `${id} must match the dossier`
    )
  }
})

test('every shape parses V−E+F consistently into its χ', () => {
  for (const c of rosterCounts()) {
    assert.equal(c.V - c.E + c.F, c.chi, `${c.id}`)
  }
})

test('Act II queue covers the roster; cylinder is the Act III finale', () => {
  assert.deepEqual(ACT2_QUEUE, ['hollowCube', 'twinsEdge', 'twinsVertex', 'faceGlue', 'urchin', 'pictureFrame', 'crestedCube'])
  for (const s of Object.values(SHAPES)) {
    if (s.id === 'cylinder') assert.equal(s.act, 'act3')
  }
})

test('definitions ledger ships Def. 1–6, each historically attributed', () => {
  assert.deepEqual(Object.keys(DEFINITIONS), ['def1', 'def2', 'def3', 'def4', 'def5', 'def6'])
  for (const d of Object.values(DEFINITIONS)) {
    assert.ok(/\d{4}/.test(d.text) || d.id === 'def6', `${d.id} should cite its provenance`)
  }
})

// --- The board must show the dossier's numbers ------------------------------
// Every counting figure is drawn as SVG elements with data-kind; the drawn
// counts must equal the dossier's figures for every shape.

test('drawn element counts match the dossier for every shape', () => {
  for (const shape of Object.values(SHAPES)) {
    if (shape.id === 'cube' || shape.id === 'tetrahedron') continue
    const svg = figureSvg(shape.id)
    /** @param {string} kind */
    const n = kind => [...svg.matchAll(new RegExp(`data-kind="${kind}"`, 'g'))].length
    assert.equal(n('vertex'), shape.V, `${shape.id}: drawn vertices ≠ dossier V`)
    assert.equal(n('edge'), shape.E, `${shape.id}: drawn edges ≠ dossier E`)
    assert.equal(n('face'), shape.F, `${shape.id}: drawn faces ≠ dossier F`)
  }
})

test('cube and tetrahedron boards also carry their exact counts', () => {
  assert.equal([...figureSvg('cube').matchAll(/data-kind="vertex"/g)].length, 8)
  assert.equal([...figureSvg('cube').matchAll(/data-kind="edge"/g)].length, 12)
  assert.equal([...figureSvg('cube').matchAll(/data-kind="face"/g)].length, 6)
  assert.equal([...figureSvg('tetrahedron').matchAll(/data-kind="vertex"/g)].length, 4)
  assert.equal([...figureSvg('tetrahedron').matchAll(/data-kind="edge"/g)].length, 6)
  assert.equal([...figureSvg('tetrahedron').matchAll(/data-kind="face"/g)].length, 4)
})

test('the picture frame board shows the two subdivision spokes per ring', () => {
  const svg = figureSvg('pictureFrame')
  assert.equal([...svg.matchAll(/data-id="spoke-[a-z]+\d"/g)].length, 4)
  assert.ok(svg.includes('spoke-f0') && svg.includes('spoke-b1'))
})

test('proof figures render for every step of cube and tetrahedron', () => {
  /** @type {Array<[string, number]>} */
  const rosters = [['cube', 5], ['tetrahedron', 0]]
  for (const [id, diagonals] of rosters) {
    const steps = proofSteps({ V: SHAPES[id].V, E: SHAPES[id].E, F: SHAPES[id].F, diagonals })
    steps.forEach((s, i) => {
      const svg = proofSvg(id, i, steps)
      assert.ok(svg.startsWith('<svg'), `${id} step ${i} (${s.id}) must render an SVG`)
    })
  }
})
