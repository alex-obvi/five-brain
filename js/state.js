/**
 * The game state machine — plain, serializable, pure.
 *
 * transition(state, action) is a pure function: it never mutates its input
 * and returns a fresh GameState. Rendering, persistence and the epilogue all
 * derive from the state. Tests assert purity, gating, and that the same
 * state plus different responses yield different ledgers and different
 * reachability.
 */
import { SHAPES, ACT2_QUEUE, DEFINITIONS } from './shapes.js'
import { countVerdict } from './proof.js'

/** @typedef {import('./shapes.js').ShapeDef} ShapeDef */

/** @type {Record<string, string>} */
export const METHOD_LABELS = {
  'monster-bar': 'Monster-bar it',
  'exception-bar': 'Bar the exception',
  'monster-adjust': 'Adjust the monster',
  'lemma-incorporate': 'Incorporate the lemma',
  'concept-stretch': 'Stretch the concepts',
  surrender: 'Surrender the conjecture',
  'exclude-def3': 'Exclude by definition (Def. 3)',
  admit: 'Admit it — the formula holds'
}

/**
 * Response catalogue. Each entry: gating flag, ledger cost copy (shown on
 * the button BEFORE commit), and an apply(state) factory of effects.
 * @type {Record<string, {
 *   flag: string|null,
 *   shapes: string[]|null,
 *   cost: (state: GameState, shape: ShapeDef) => string,
 *   effect: (state: GameState, shape: ShapeDef) => {
 *     defs: string[], clauses: string[], kills: string[], strands?: string[],
 *     statement?: string, final?: boolean, stretched?: boolean,
 *     surrendered?: boolean, admitted?: boolean
 *   }
 * }>}
 */
const RESPONSES = {
  'monster-bar': {
    flag: null,
    shapes: null, // any refuted shape
    cost: (_state, shape) => {
      const def = barDefFor(shape.id)
      return `Writes ${def.label} into the ledger ("${def.short}"). Narrower definition — some monsters may slip out of reach.`
    },
    effect: (_state, shape) => {
      const def = barDefFor(shape.id)
      const effects = {
        hollowCube: { kills: ['hollowCube'] },
        twinsEdge: { kills: ['twinsEdge', 'twinsVertex', 'faceGlue'], strands: ['urchin'] },
        twinsVertex: { kills: ['twinsVertex', 'faceGlue'] },
        urchin: { kills: ['urchin'] },
        pictureFrame: { kills: ['pictureFrame'] },
        crestedCube: { kills: ['crestedCube'] },
        cylinder: { kills: ['cylinder'] }
      }[shape.id] || { kills: [shape.id] }
      return {
        defs: [def.id],
        clauses: [],
        kills: effects.kills,
        strands: effects.strands || []
      }
    }
  },
  'exception-bar': {
    flag: 'betaIntroduced',
    shapes: ['hollowCube', 'twinsEdge', 'twinsVertex', 'pictureFrame', 'crestedCube'],
    cost: () => 'Adds a domain clause to the theorem without touching the definitions — exceptions pile up, and Gamma can always find one more.',
    effect: (_state, shape) => {
      const clause = shape.id === 'hollowCube' || shape.id === 'pictureFrame'
        ? 'no-cavities-tunnels'
        : shape.id === 'crestedCube' ? 'no-crests' : 'no-multiple-structure'
      const kills = clause === 'no-cavities-tunnels'
        ? shape.id === 'hollowCube' ? ['hollowCube', 'pictureFrame'] : ['pictureFrame']
        : shape.id === 'crestedCube' ? ['crestedCube'] : ['twinsEdge', 'twinsVertex', 'faceGlue']
      return { defs: [], clauses: [clause], kills, strands: [] }
    }
  },
  'monster-adjust': {
    flag: 'rhoIntroduced',
    shapes: ['urchin'],
    cost: () => 'Recounts the monster honestly instead of excluding it — no clause written, but the theorem now rests on a story about what its faces are.',
    effect: () => ({ defs: [], clauses: [], kills: ['urchin'], strands: [] })
  },
  'lemma-incorporate': {
    flag: 'teacherIntroduced',
    shapes: ['hollowCube', 'pictureFrame', 'crestedCube', 'cylinder'],
    cost: (state, shape) => shape.id === 'crestedCube'
      ? 'Adds "simply-connected faces" to the theorem — the historically settled form. Costs the most steps now; builds the theorem history kept.'
      : state.theorem.clauses.includes('simple')
        ? 'The "simple" clause is already in the theorem.'
        : 'Adds "simple" to the theorem — slower now, but it builds the theorem history actually settled on.',
    effect: (_state, shape) => shape.id === 'crestedCube'
      ? { defs: [], clauses: ['simply-connected-faces'], kills: ['crestedCube'], strands: [], final: true }
      : { defs: [], clauses: ['simple'], kills: ['hollowCube', 'pictureFrame'], strands: [] }
  },
  'concept-stretch': {
    flag: 'hiddenLemmasSurfaced',
    shapes: ['cylinder'],
    cost: () => 'Widens the terms until the exception becomes an example — with Epsilon\'s own warning about meaning.',
    effect: () => ({ defs: [], clauses: [], kills: ['cylinder'], strands: [], stretched: true })
  },
  surrender: {
    flag: null,
    shapes: null,
    cost: () => 'Ends the run early — the epilogue scores the unfinished route honestly.',
    effect: () => ({ defs: [], clauses: [], kills: [], strands: [], surrendered: true })
  },
  'exclude-def3': {
    flag: null,
    shapes: ['faceGlue'],
    cost: () => 'Writes Def. 3 ("exactly two faces at every edge") — which also bars the twin tetrahedra and strands whatever else fails the clause.',
    effect: () => ({ defs: ['def3'], clauses: [], kills: ['faceGlue', 'twinsEdge', 'twinsVertex'], strands: ['urchin'] })
  },
  admit: {
    flag: null,
    shapes: ['faceGlue'],
    cost: () => 'No clause, no bar. The count passed; the shape joins the theory\'s examples.',
    effect: () => ({ defs: [], clauses: [], kills: [], strands: [], admitted: true })
  }
}

/** Which Def. Delta writes when monster-barring each shape.
 * @param {string} shapeId
 */
function barDefFor (shapeId) {
  /** @type {Record<string, {id: string, label: string, short: string, text: string}>} */
  const map = {
    hollowCube: DEFINITIONS.def2,
    twinsEdge: DEFINITIONS.def3,
    twinsVertex: DEFINITIONS.def3,
    urchin: DEFINITIONS.def4,
    pictureFrame: DEFINITIONS.def5,
    crestedCube: DEFINITIONS.def5,
    cylinder: DEFINITIONS.def6
  }
  return map[shapeId] || DEFINITIONS.def2
}

/**
 * @typedef {Object} ShapeStatus
 * @property {'live'|'neutralized'|'unreachable'|'passed'} status
 * @property {string|null} response   method used, if any
 * @property {string} [via]           which response clause/def made it unreachable
 */

/**
 * @typedef {Object} GameState
 * @property {string} scene   'title'|'act1'|'act2'|'act3'|'epilogue'
 * @property {string} phase   'offer'|'proof'|'proof-done'|'counting'|'refutation'|'pass'|'response-done'|'endgame'
 * @property {number} act
 * @property {string|null} currentShape
 * @property {number|null} proofStep
 * @property {string|null} proofShape
 * @property {{version:number, statement:string, clauses:string[], final:boolean, stretched:boolean}} theorem
 * @property {Record<string, boolean>} definitions   defId -> active
 * @property {Record<string, ShapeStatus>} counterexamples
 * @property {Array<{speaker:string, text:string, quote?:string}>} transcript
 * @property {Array<{action:string, shapeId?:string, method?:string, chi?:number}>} history
 * @property {Record<string, boolean>} flags
 */

/**
 * @returns {GameState}
 */
export function initialState () {
  /** @type {Record<string, ShapeStatus>} */
  const counterexamples = {}
  for (const id of Object.keys(SHAPES)) {
    counterexamples[id] = { status: id === 'cube' || id === 'tetrahedron' ? 'neutralized' : 'live', response: null }
  }
  return {
    scene: 'title',
    phase: 'offer',
    act: 0,
    currentShape: null,
    proofStep: null,
    proofShape: null,
    theorem: {
      version: 1,
      statement: 'V − E + F = 2 for every polyhedron.',
      clauses: [],
      final: false,
      stretched: false
    },
    definitions: { def1: true },
    counterexamples,
    transcript: [],
    history: [],
    flags: {
      betaIntroduced: false,
      rhoIntroduced: false,
      teacherIntroduced: false,
      hiddenLemmasSurfaced: false
    }
  }
}

/** @returns {GameState} shallow-copied state with fresh mutable containers
 * @param {GameState} state
 */
function clone (state) {
  return {
    ...state,
    theorem: { ...state.theorem, clauses: [...state.theorem.clauses] },
    definitions: { ...state.definitions },
    counterexamples: Object.fromEntries(
      Object.entries(state.counterexamples).map(([k, v]) => [k, { ...v }])
    ),
    transcript: [...state.transcript],
    history: [...state.history],
    flags: { ...state.flags }
  }
}

/**
 * @param {GameState} state
 * @param {Array<{speaker: string, text: string, quote?: string}>} lines
 */
function say (state, lines) {
  for (const line of lines) {
    // Quote key only when present — JSON round-trips must be exact.
    /** @type {{speaker: string, text: string, quote?: string}} */
    const entry = { speaker: line.speaker, text: line.text }
    if (line.quote) entry.quote = line.quote
    state.transcript.push(entry)
  }
}

/**
 * Statuses recomputed after a response: anything untested and excluded by the
 * new definitions or clauses becomes unreachable (stranded).
 * @param {GameState} state  mutated in place, called within transition
 */
function recomputeExclusions (state) {
  for (const [id, status] of Object.entries(state.counterexamples)) {
    if (status.status !== 'live') continue
    const shape = SHAPES[id]
    const defHit = shape.barredBy.find(d => state.definitions[d])
    const clauseHit = shape.barredByClauses.find(c => state.theorem.clauses.includes(c))
    if (defHit || clauseHit) {
      state.counterexamples[id] = {
        ...status,
        status: 'unreachable',
        via: defHit ? DEFINITIONS[defHit].label : `clause "${clauseHit}"`
      }
    }
  }
}

/**
 * The pure transition function. Returns a new state; never mutates the input.
 * @param {GameState} state
 * @param {{type: string, shapeId?: string, method?: string}} action
 * @returns {GameState}
 */
export function transition (state, action) {
  const s = clone(state)
  switch (action.type) {
    case 'start': {
      s.scene = 'act1'
      s.act = 1
      s.phase = 'offer'
      s.currentShape = 'cube'
      s.transcript = []
      say(s, [
        { speaker: 'Teacher', text: 'The conjecture is on the board: V − E + F = 2 for every polyhedron. Def. 1 is on the ledger.' }
      ])
      return s
    }
    case 'begin-proof': {
      if (s.scene !== 'act1' || !action.shapeId) return state
      s.phase = 'proof'
      s.proofShape = action.shapeId
      s.proofStep = 0
      return s
    }
    case 'proof-step': {
      if (s.phase !== 'proof') return state
      s.proofStep = (s.proofStep ?? 0) + 1
      return s
    }
    case 'finish-proof': {
      // Act I complete → Act II begins with the hollow cube.
      s.scene = 'act2'
      s.act = 2
      s.phase = 'offer'
      s.proofShape = null
      s.proofStep = null
      s.currentShape = ACT2_QUEUE[0]
      say(s, [
        { speaker: 'Teacher', text: 'So the proof "works". But now we know what it really is: three lemmas in a trenchcoat — and each lemma is an open door for a counterexample.' },
        { speaker: 'Gamma', text: 'Then let us go monster-hunting.' }
      ])
      return s
    }
    case 'raise-counterexample': {
      if (!action.shapeId || s.counterexamples[action.shapeId]?.status !== 'live') return state
      s.currentShape = action.shapeId
      s.phase = 'counting'
      return s
    }
    case 'submit-count': {
      if (s.phase !== 'counting' || !s.currentShape) return state
      const shape = SHAPES[s.currentShape]
      const verdict = countVerdict(shape, s.theorem)
      s.history.push({ action: 'count', shapeId: shape.id, chi: verdict.chi })
      if (verdict.refuted) {
        s.phase = 'refutation'
        if (shape.id === 'hollowCube') s.flags.betaIntroduced = true
        if (shape.id === 'urchin') s.flags.rhoIntroduced = true
        if (shape.id === 'pictureFrame') s.flags.teacherIntroduced = true
        if (shape.id === 'cylinder') s.flags.hiddenLemmasSurfaced = true
        if (shape.id === 'cylinder') s.theorem.clauses.push(...['connected-network', 'every-face-has-a-diagonal'])
      } else {
        s.phase = 'pass'
      }
      return s
    }
    case 'respond': {
      const shapeId = s.currentShape
      if (!shapeId) return state
      if (s.phase !== 'refutation' && s.phase !== 'pass') return state
      const method = action.method || ''
      const spec = RESPONSES[method]
      if (!spec) return state
      const shape = SHAPES[shapeId]
      if (spec.shapes && !spec.shapes.includes(shapeId)) return state
      if (spec.flag && !s.flags[spec.flag]) return state
      const eff = spec.effect(s, shape)
      // Ledger writes.
      for (const defId of eff.defs) s.definitions[defId] = true
      for (const clause of eff.clauses) if (!s.theorem.clauses.includes(clause)) s.theorem.clauses.push(clause)
      const significant = eff.defs.length + eff.clauses.length > 0 || eff.stretched || method === 'surrender'
      if (significant) s.theorem.version += 1
      if (eff.statement) s.theorem.statement = eff.statement
      if (eff.final) s.theorem.final = true
      if (eff.stretched) s.theorem.stretched = true
      if (eff.surrendered) s.flags.surrendered = true
      if (eff.admitted) s.counterexamples[shapeId] = { status: 'passed', response: method }
      else s.counterexamples[shapeId] = { status: 'neutralized', response: method }
      for (const kill of eff.kills || []) {
        if (SHAPES[kill] && s.counterexamples[kill].status === 'live') {
          s.counterexamples[kill] = { status: 'neutralized', response: method, via: `by ${SHAPES[shapeId].name}'s ${METHOD_LABELS[method].toLowerCase()}` }
        }
      }
      recomputeExclusions(s)
      s.history.push({ action: 'respond', shapeId, method })
      s.phase = eff.surrendered ? 'surrendered' : 'response-done'
      return s
    }
    case 'continue': {
      if (s.phase !== 'response-done' && s.phase !== 'pass') return state
      if (s.act === 2) {
        const queue = ACT2_QUEUE
        const idx = s.currentShape ? queue.indexOf(s.currentShape) : -1
        // Next live shape, skipping anything the player's choices stranded.
        for (let i = idx + 1; i < queue.length; i++) {
          if (s.counterexamples[queue[i]].status === 'live') {
            s.currentShape = queue[i]
            s.phase = 'offer'
            return s
          }
        }
        // Act II done → Act III.
        s.scene = 'act3'
        s.act = 3
        s.currentShape = s.counterexamples.cylinder.status === 'live' ? 'cylinder' : null
        s.phase = s.currentShape ? 'offer' : 'endgame'
        return s
      }
      if (s.act === 3) {
        s.scene = 'epilogue'
        s.phase = 'endgame'
        s.currentShape = null
        return s
      }
      return state
    }
    case 'open-epilogue': {
      s.scene = 'epilogue'
      s.phase = 'endgame'
      s.currentShape = null
      s.history.push({ action: 'open-epilogue' })
      return s
    }
    case 'restart':
      return initialState()
    default:
      return state
  }
}

/**
 * Response options for the current crisis, with gating and cost copy.
 * @param {GameState} state
 * @returns {Array<{method:string, label:string, cost:string}>}
 */
export function availableResponses (state) {
  const shapeId = state.currentShape
  if (!shapeId || (state.phase !== 'refutation' && state.phase !== 'pass')) return []
  const shape = SHAPES[shapeId]
  return Object.entries(RESPONSES)
    .filter(([method, spec]) => {
      if (spec.shapes && !spec.shapes.includes(shapeId)) return false
      if (state.phase === 'pass' && !['exclude-def3', 'admit', 'surrender'].includes(method)) return false
      if (state.phase === 'refutation' && ['exclude-def3', 'admit'].includes(method)) return false
      if (spec.flag && !state.flags[spec.flag]) return false
      return true
    })
    .map(([method, spec]) => ({
      method,
      label: METHOD_LABELS[method],
      cost: spec.cost(state, shape)
    }))
}

/**
 * Ledger view: active definitions, theorem, and the fate of each shape.
 * @param {GameState} state
 * @returns {{definitions: Array<{id:string,label:string,text:string,active:boolean}>,
 *            theorem: GameState['theorem'],
 *            live: string[], neutralized: string[], unreachable: string[], passed: string[]}}
 */
export function ledgerView (state) {
  /** @type {Record<'live'|'neutralized'|'unreachable'|'passed', string[]>} */
  const buckets = { live: [], neutralized: [], unreachable: [], passed: [] }
  for (const [id, st] of Object.entries(state.counterexamples)) {
    if (id === 'cube' || id === 'tetrahedron') continue
    buckets[st.status === 'live' ? 'live' : st.status].push(id)
  }
  return {
    definitions: Object.values(DEFINITIONS).map(d => ({ ...d, active: !!state.definitions[d.id] })),
    theorem: state.theorem,
    ...buckets
  }
}

/**
 * Whether Act I's proof has been played on both shapes (preview helper).
 * @param {GameState} state */
export function act1Done (state) {
  return state.scene !== 'act1'
}
