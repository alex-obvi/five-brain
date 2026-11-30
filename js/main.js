/**
 * UI wiring — renders the GameState and dispatches actions.
 * Rendering derives entirely from state; every interaction dispatches an
 * action through the pure transition function. Undo is a stack of previous
 * states (pure transitions make this free).
 */
import { initialState, transition, availableResponses, ledgerView, METHOD_LABELS } from './state.js'
import { figureSvg, proofSvg } from './render.js'
import { proofSteps } from './proof.js'
import { SHAPES, ACT2_QUEUE, DEFINITIONS } from './shapes.js'
import { saveGame, loadGame, storageAvailable, clearSavedGame } from './persistence.js'
import { methodHistogram, routeComparison, HISTORICAL_ROUTE } from './epilogue.js'
import {
  OPENING, PROOF_INTRO, PROOF_OUTRO, SHAPE_INTRO, REFUTATION_BEATS, PASS_BEAT,
  RESPONSE_BEATS, ENDGAME, EPILOGUE_INTRO, EPILOGUE_OUTRO,
  CONVEXITY_BEAT, RING_FACE_BEAT
} from './dialogue.js'

/** @type {Record<string, number>} */
const DIAGONALS = { cube: 5, tetrahedron: 0 } // triangulation diagonals per figure (proof.js tests)

/** @type {import('./state.js').GameState} */
let state = initialState()
/** @type {import('./state.js').GameState[]} */
const undoStack = []
/** Click-to-count tallies for the current counting phase. */
let counted = /** @type {Record<string, Set<string>>} */ ({ vertex: new Set(), edge: new Set(), face: new Set() })

/** @param {string} id */
const $ = id => document.getElementById(id)
/** Buttons are always present in index.html — typed accessor for them.
 * @param {string} id @returns {HTMLButtonElement}
 */
const $btn = id => /** @type {HTMLButtonElement} */ ($(id))
/** Elements are always present in index.html — typed accessor for them.
 * @param {string} id @returns {HTMLElement}
 */
const $el = id => /** @type {HTMLElement} */ ($(id))

/* ---- tiny DOM helpers (no innerHTML with data) ---- */

/** @param {string} tag @param {string} [cls] @param {string} [text] */
function el (tag, cls, text) {
  const n = document.createElement(tag)
  if (cls) n.className = cls
  if (text !== undefined) n.textContent = text
  return n
}

/** @param {string} tag @param {string} cls @param {string} label @param {() => void} onClick */
function button (tag, cls, label, onClick) {
  const b = el(tag, cls, label)
  b.addEventListener('click', onClick)
  return b
}

/**
 * @param {HTMLElement} parent
 * @param {Array<{speaker: string, text: string, quote?: string|null}>} lines
 */
function renderLines (parent, lines) {
  for (const line of lines) {
    const row = el('p', 'line' + (line.quote ? ' quote' : ''))
    row.append(el('span', 'speaker', line.speaker + ':'), el('span', 'text', line.text))
    if (line.quote) row.append(el('span', 'quote-mark', '— as Lakatos wrote it'))
    parent.append(row)
  }
}

/** @param {string} label @param {string} cost @param {() => void} onClick */
function choiceButton (label, cost, onClick) {
  const b = el('button', 'choice')
  b.append(el('span', 'choice-label', label))
  if (cost) b.append(el('span', 'choice-cost', cost))
  b.addEventListener('click', onClick)
  return b
}

/* ---- dispatch & undo ---- */

/** @param {{type: string, shapeId?: string, method?: string}} action */
function dispatch (action) {
  const next = transition(state, action)
  if (next === state) return // rejected move — nothing to render
  undoStack.push(state)
  state = next
  counted = { vertex: new Set(), edge: new Set(), face: new Set() }
  saveGame(state)
  render()
}

function undo () {
  const prev = undoStack.pop()
  if (!prev) return
  state = prev
  counted = { vertex: new Set(), edge: new Set(), face: new Set() }
  saveGame(state)
  render()
}

function restart () {
  clearSavedGame()
  undoStack.length = 0
  state = initialState()
  render()
}

/* ---- dialogue for the current state (derived, deterministic) ---- */

/** @returns {Array<{speaker: string, text: string, quote?: string|null}>} */
function beatLines () {
  const s = state
  const shape = s.currentShape
  switch (s.scene) {
    case 'title': return OPENING
    case 'act1':
      if (s.phase === 'offer') return PROOF_INTRO.cube
      if (s.phase === 'proof') return []
      return PROOF_OUTRO
    case 'act2':
    case 'act3': {
      if (!shape) return []
      if (s.phase === 'offer') return SHAPE_INTRO[shape] || []
      if (s.phase === 'refutation') {
        const lines = [...(REFUTATION_BEATS[shape] || [])]
        if (shape === 'cylinder') lines.push(...CONVEXITY_BEAT)
        if (shape === 'pictureFrame') lines.push(...RING_FACE_BEAT)
        return lines
      }
      if (s.phase === 'pass') return PASS_BEAT[shape] || []
      if (s.phase === 'response-done' || s.phase === 'surrendered') {
        const entry = s.counterexamples[shape]
        const beats = RESPONSE_BEATS[entry.response || ''] || { reaction: [] }
        return beats.reaction
      }
      if (s.phase === 'endgame') return ENDGAME
      return []
    }
    case 'epilogue': return [...EPILOGUE_INTRO, ...EPILOGUE_OUTRO]
    default: return []
  }
}

/* ---- board rendering ---- */

function renderBoard () {
  const s = state
  const heading = $el('board-heading')
  const stage = $el('stage')
  const tally = $el('count-tally')
  const actions = $el('board-actions')
  heading.textContent = ''
  stage.textContent = ''
  tally.textContent = ''
  actions.textContent = ''

  if (s.scene === 'title') {
    heading.textContent = 'The conjecture, before the storm: V − E + F = 2'
    stage.innerHTML = figureSvg('cube')
    actions.append(
      button('button', '', 'Enter the classroom', () => dispatch({ type: 'start' })),
      button('button', '', 'Resume a saved class', resume)
    )
    return
  }

  if (s.scene === 'epilogue') { renderEpilogue(); return }

  if (s.scene === 'act1') {
    const shapeId = s.proofShape || 'cube'
    if (s.phase === 'proof') {
      const steps = proofSteps({ V: SHAPES[shapeId].V, E: SHAPES[shapeId].E, F: SHAPES[shapeId].F, diagonals: DIAGONALS[shapeId] })
      const i = s.proofStep ?? 0
      const step = steps[Math.min(i, steps.length - 1)]
      heading.textContent = `Act I — Cauchy's proof, played on the ${SHAPES[shapeId].name.toLowerCase()} (step ${Math.min(i + 1, steps.length)} of ${steps.length})`
      stage.innerHTML = proofSvg(shapeId, i, steps)
      tally.textContent = `${step.label}: V − E + F = ${step.V} − ${step.E} + ${step.F} = ${step.V - step.E + step.F}`
      const atLast = i >= steps.length - 1
      if (!atLast) {
        actions.append(button('button', '', 'Next step', () => dispatch({ type: 'proof-step' })))
      } else {
        if (shapeId === 'cube') {
          actions.append(button('button', '', 'Run it on the tetrahedron', () => dispatch({ type: 'begin-proof', shapeId: 'tetrahedron' })))
        }
        actions.append(button('button', '', 'Close Act I', () => dispatch({ type: 'finish-proof' })))
      }
      return
    }
    // offer
    heading.textContent = 'Act I — the proof'
    stage.innerHTML = figureSvg('cube')
    tally.textContent = 'V − E + F = 8 − 12 + 6 = 2 on the cube'
    actions.append(button('button', '', "Play the proof on the cube", () => dispatch({ type: 'begin-proof', shapeId: 'cube' })))
    return
  }

  // Act II / III shapes
  const def = s.currentShape ? SHAPES[s.currentShape] : null
  if (!def) { heading.textContent = 'The roster is exhausted — open the epilogue.'; return }
  stage.innerHTML = figureSvg(def.id)
  switch (s.phase) {
    case 'offer':
      heading.textContent = `${s.act === 3 ? 'Act III — the finale: ' : 'Act II — '}“${def.name}”`
      tally.textContent = def.note
      actions.append(button('button', '', 'Put it to the test', () => dispatch({ type: 'raise-counterexample', shapeId: def.id })))
      renderShelf(actions)
      break
    case 'counting':
      heading.textContent = `Count the ${def.name.toLowerCase()} — click vertices, edges, faces`
      wireCounting(stage, tally)
      actions.append(
        button('button', '', 'Reveal the counts', () => {
          tally.textContent = `Dossier-verified: V = ${def.V}, E = ${def.E}, F = ${def.F} → V − E + F = ${def.chi}`
        }),
        button('button', '', 'Submit the count', () => dispatch({ type: 'submit-count' }))
      )
      break
    case 'refutation':
    case 'pass':
    case 'response-done':
    case 'surrendered':
      heading.textContent = `The ${def.name.toLowerCase()} against the theorem`
      tally.textContent = `V − E + F = ${def.V} − ${def.E} + ${def.F} = ${def.chi}`
      break
    default:
      heading.textContent = def.name
  }
}

/** Shape shelf: raise any other live counterexample instead.
 * @param {HTMLElement} actions
 */
function renderShelf (actions) {
  for (const id of ACT2_QUEUE) {
    if (id === state.currentShape) continue
    if (state.counterexamples[id]?.status !== 'live') continue
    actions.append(button('button', 'ghost', `Raise ${SHAPES[id].name} instead`, () => dispatch({ type: 'raise-counterexample', shapeId: id })))
  }
}

/** Click-to-count: tapping elements lights them and ticks the tally.
 * @param {HTMLElement} stage
 * @param {HTMLElement} tally
 */
function wireCounting (stage, tally) {
  const showTally = () => {
    tally.textContent = 'Counted so far — V: ' + counted.vertex.size +
      ' · E: ' + counted.edge.size + ' · F: ' + counted.face.size
  }
  showTally()
  stage.addEventListener('click', (e) => {
    const t = /** @type {Element|null} */ (e.target)
    const part = t?.closest?.('.el')
    if (!part) return
    const kind = part.getAttribute('data-kind') || ''
    const id = part.getAttribute('data-id') || ''
    if (!counted[kind]) return
    if (counted[kind].has(id)) {
      counted[kind].delete(id)
      part.classList.remove('counted')
    } else {
      counted[kind].add(id)
      part.classList.add('counted')
    }
    showTally()
  })
}

/* ---- epilogue rendering ---- */

function renderEpilogue () {
  $el('board-heading').textContent = 'Epilogue — rational reconstruction'
  const hist = methodHistogram(state.history)
  const rows = routeComparison(state.history)

  const wrap = el('div', 'epilogue-tables')

  // Method histogram
  const h = el('table')
  h.append(el('caption', '', 'Your methods, counted'))
  const hr = el('tr')
  for (const label of ['Method', 'Times chosen']) hr.append(el('th', '', label))
  const methods = Object.entries(hist)
  if (methods.length === 0) wrap.append(el('p', '', 'You answered no refutation — the class is still waiting.'))
  for (const [method, n] of methods) {
    const tr = el('tr')
    const name = el('td', '', METHOD_LABELS[method] || method)
    const bar = el('td')
    const b = el('span', 'hist-bar')
    b.style.width = (n * 28) + 'px'
    bar.append(b, el('span', '', String(n)))
    tr.append(name, bar)
    h.append(tr)
  }
  wrap.append(h)

  // Route comparison
  const t = el('table')
  const head = el('tr')
  for (const label of ['Counterexample', 'You chose', 'History chose', 'What history settled on']) head.append(el('th', '', label))
  t.append(head)
  for (const row of rows) {
    const tr = el('tr')
    tr.append(
      el('td', '', SHAPES[row.shapeId]?.name || row.shapeId),
      el('td', '', row.player ? (METHOD_LABELS[row.player] || row.player) : '—'),
      el('td', '', row.history.map(m => METHOD_LABELS[m] || m).join(', ')),
      el('td', '', row.settlement + (row.diverged ? ' (You diverged from history here — why?)' : ''))
    )
    t.append(tr)
  }
  wrap.append(t)

  // Historical timeline
  const tl = el('table')
  const th = el('tr')
  for (const label of ['When', 'Who', 'What happened']) th.append(el('th', '', label))
  tl.append(th)
  for (const item of HISTORICAL_ROUTE) {
    const tr = el('tr')
    tr.append(el('td', '', item.year), el('td', '', item.who), el('td', '', item.what))
    tl.append(tr)
  }
  wrap.append(tl)

  $el('stage').append(wrap)
  $el('board-actions').append(button('button', '', 'Begin the class again', restart))
}

/* ---- classroom & ledger ---- */

function renderClassroom () {
  const transcript = $el('transcript')
  transcript.textContent = ''
  renderLines(transcript, state.transcript)
  const beat = $el('beat')
  beat.textContent = ''
  renderLines(beat, beatLines())
  if (beat.children.length > 0 && state.transcript.length > 0) beat.prepend(el('hr', 'beat-sep'))

  const choices = $el('choices')
  choices.textContent = ''
  for (const r of availableResponses(state)) {
    choices.append(choiceButton(r.label, r.cost, () => dispatch({ type: 'respond', method: r.method })))
  }
  if (state.phase === 'response-done') {
    choices.append(button('button', '', 'Continue', () => dispatch({ type: 'continue' })))
  }
  if (state.phase === 'surrendered' || (state.scene === 'act3' && state.phase === 'endgame')) {
    choices.append(button('button', '', 'Open the epilogue', () => dispatch({ type: 'open-epilogue' })))
  }
  transcript.scrollTop = transcript.scrollHeight
}

function renderLedger () {
  const view = ledgerView(state)
  const th = $el('ledger-theorem')
  th.textContent = ''
  th.append(
    el('div', 'stmt', view.theorem.statement),
    el('div', 'ver', `Theorem v${view.theorem.version}` + (view.theorem.final ? ' — the settled version' : view.theorem.stretched ? ' — concept-stretched' : ''))
  )
  if (view.theorem.clauses.length > 0) {
    const ul = el('ul')
    for (const c of view.theorem.clauses) ul.append(el('li', '', c))
    th.append(ul)
  }

  const defs = $el('ledger-definitions')
  defs.textContent = ''
  for (const d of view.definitions) {
    const row = el('div', 'def ' + (d.active ? 'active' : 'inactive'))
    row.append(el('span', 'label', d.label + ' — ' + (d.active ? 'in force' : 'not adopted')))
    if (d.active) row.append(el('div', '', d.text))
    defs.append(row)
  }
  void DEFINITIONS // definitions render through the ledger view

  const shapes = $el('ledger-shapes')
  shapes.textContent = ''
  /** @type {Array<[string, string[], string]>} */
  const groups = [
    ['Live counterexamples', view.live, 'status-live'],
    ['Neutralized', view.neutralized, 'status-neutralized'],
    ['Stranded (unreachable)', view.unreachable, 'status-unreachable'],
    ['Passed the test', view.passed, 'status-passed']
  ]
  for (const [title, ids, cls] of groups) {
    if (ids.length === 0) continue
    shapes.append(el('div', 'label', title))
    for (const id of ids) {
      const st = state.counterexamples[id]
      const row = el('div', 'shape-row')
      row.append(el('span', '', SHAPES[id]?.name || id))
      row.append(el('span', cls, st.via ? `χ = ${SHAPES[id].chi} — ${st.via}` : `χ = ${SHAPES[id].chi}`))
      shapes.append(row)
    }
  }

  // Epilogue is reachable any time after Act II begins.
  const ep = $btn('btn-epilogue')
  ep.classList.toggle('hidden', !(state.scene === 'act2' || state.scene === 'act3'))
}

/* ---- boot & render ---- */

function resume () {
  const saved = loadGame()
  if (!saved || saved.scene === 'title') return
  undoStack.length = 0
  state = saved
  render()
}

function render () {
  renderBoard()
  renderClassroom()
  renderLedger()
  $btn('btn-undo').disabled = undoStack.length === 0
  $btn('btn-restart').disabled = state.scene === 'title' && undoStack.length === 0
}

$btn('btn-undo').addEventListener('click', undo)
$btn('btn-restart').addEventListener('click', restart)
$btn('btn-epilogue').addEventListener('click', () => dispatch({ type: 'open-epilogue' }))

if (!storageAvailable()) $el('persistence-banner').classList.remove('hidden')

render()
