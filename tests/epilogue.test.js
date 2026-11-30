import test from 'node:test'
import assert from 'node:assert/strict'
import { HISTORICAL_ROUTE, HISTORY_BY_SHAPE, methodHistogram, routeComparison } from '../js/epilogue.js'

test('historical route opens with Descartes and closes with the settlement', () => {
  assert.ok(HISTORICAL_ROUTE[0].who.includes('Descartes'))
  assert.ok(HISTORICAL_ROUTE[0].year.includes('1639'))
  const last = HISTORICAL_ROUTE[HISTORICAL_ROUTE.length - 1]
  assert.ok(last.who.includes('Topology'))
  const poincare = HISTORICAL_ROUTE.find(e => e.who.includes('Poincaré'))
  assert.ok(poincare, 'Poincaré belongs on the route')
  assert.ok(poincare.year.includes('1893'))
  assert.ok(/Logic sometimes makes monsters/i.test(poincare.what))
})

test('historical route is chronological (anchor events in order)', () => {
  // Span entries (e.g. the 1794–1890 definitional counterattacks) are exempt:
  // they summarize an era. Anchor the point events.
  const order = ['Descartes', 'Euler', 'Poinsot', 'Cauchy', 'Lhuilier', 'Hessel', 'Poincaré']
  let idx = -1
  for (const who of order) {
    const i = HISTORICAL_ROUTE.findIndex((e, j) => j > idx && e.who.includes(who))
    assert.ok(i > idx, `${who} must appear in order after index ${idx}`)
    idx = i
  }
})

test('every roster counterexample has a historical settlement with valid methods', () => {
  const valid = new Set(['monster-bar', 'exception-bar', 'monster-adjust', 'lemma-incorporate', 'concept-stretch', 'surrender', 'exclude-def3', 'admit'])
  const needed = ['hollowCube', 'twinsEdge', 'twinsVertex', 'faceGlue', 'urchin', 'pictureFrame', 'crestedCube', 'cylinder']
  for (const id of needed) {
    const h = HISTORY_BY_SHAPE[id]
    assert.ok(h, `${id} missing from the settlement table`)
    for (const m of h.methods) assert.ok(valid.has(m), `${id}: unknown method ${m}`)
    assert.ok(h.settlement.length > 10)
  }
})

test('method histogram counts the player\u2019s responses only', () => {
  const history = [
    { action: 'respond', shapeId: 'hollowCube', method: 'exception-bar' },
    { action: 'count', shapeId: 'twinsEdge' },
    { action: 'respond', shapeId: 'twinsEdge', method: 'monster-bar' },
    { action: 'respond', shapeId: 'twinsEdge', method: 'monster-bar' }
  ]
  assert.deepEqual(methodHistogram(history), { 'exception-bar': 1, 'monster-bar': 2 })
})

test('route comparison flags divergences from the historical path', () => {
  const history = [
    { action: 'respond', shapeId: 'hollowCube', method: 'monster-bar' },
    { action: 'respond', shapeId: 'twinsEdge', method: 'monster-bar' }
  ]
  const rows = routeComparison(history)
  assert.equal(rows.length, 2)
  const hollow = rows.find(r => r.shapeId === 'hollowCube')
  assert.ok(hollow, 'hollow cube must have a route row')
  assert.equal(hollow.player, 'monster-bar')
  assert.equal(hollow.diverged, false, 'history also monster-barred the hollow cube (among other moves)')
  const twins = rows.find(r => r.shapeId === 'twinsEdge')
  assert.ok(twins, 'edge twins must have a route row')
  assert.equal(twins.diverged, false)
  assert.ok(twins.settlement.includes('Möbius') || twins.settlement.includes('Def. 3'))
})

test('an unplayed counterexample produces no row (no empty scolding)', () => {
  assert.deepEqual(routeComparison([]), [])
})
