/**
 * SVG rendering — pre-computed fixed views (spec, locked decisions).
 *
 * Every counting view exposes clickable elements tagged data-kind
 * ("vertex" | "edge" | "face"); the drawn element counts match the
 * dossier's verified figures for each shape. Hidden/back faces are dashed
 * and count via their (fat, transparent) boundary stroke.
 *
 * Pure string builders — no DOM here; ui.js injects the markup.
 */

/** @param {number[][]} pts @returns {string} "x,y x,y ..." */
const ptsAttr = pts => pts.map(p => p.join(',')).join(' ')

/** @param {string} inner @param {string} [cls] */
function wrap (inner, cls = '') {
  return `<svg class="figure ${cls}" viewBox="0 0 320 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="polyhedron figure">${inner}</svg>`
}

/** @param {number[]} a @param {number[]} b @param {string} id @param {boolean} [dashed] */
function edge (a, b, id, dashed = false) {
  return `<line class="el edg${dashed ? ' hidden-part' : ''}" data-kind="edge" data-id="${id}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`
}

/** @param {number[]} p @param {string} id */
function vtx (p, id) {
  return `<circle class="el vtx" data-kind="vertex" data-id="${id}" cx="${p[0]}" cy="${p[1]}" r="5"/>`
}

/** @param {number[][]} pts @param {string} id */
function face (pts, id) {
  return `<polygon class="el fce" data-kind="face" data-id="${id}" points="${ptsAttr(pts)}"/>`
}

/** Hidden (dashed) face: fill transparent, fat transparent stroke as hit area.
 * @param {number[][]} pts
 * @param {string} id
 */
function faceHidden (pts, id) {
  return `<polygon class="el fce hidden-part" data-kind="face" data-id="${id}" points="${ptsAttr(pts)}" fill="transparent" stroke="transparent" stroke-width="14"/>`
}

/** Ring face (square with square hole), fill-transparent with fat hit stroke.
 * @param {number[][]} outerPts
 * @param {number[][]} innerPts
 * @param {string} id
 */
function faceRing (outerPts, innerPts, id) {
  return `<path class="el fce hidden-part" data-kind="face" data-id="${id}" fill="transparent" stroke="transparent" stroke-width="12" fill-rule="evenodd" d="M ${ptsAttr(outerPts)} Z M ${ptsAttr(innerPts)} Z"/>`
}

/** 8-vertex cube wireframe from its front top-left corner.
 * @param {string} tag
 * @param {number} fx
 * @param {number} fy
 * @param {number} s
 * @param {number} dx
 * @param {number} dy
 * @param {{skipFaces?: string[], dashedBack?: boolean}} [opts]
 */
function cubeFigure (tag, fx, fy, s, dx, dy, opts = {}) {
  const { skipFaces = [], dashedBack = true } = opts
  const F = [[fx, fy], [fx + s, fy], [fx + s, fy + s], [fx, fy + s]]
  const B = F.map(p => [p[0] + dx, p[1] + dy])
  const [ftl, ftr, fbr, fbl] = F
  const [btl, btr, bbr, bbl] = B
  /** @type {string[]} */
  const el = []
  /** @type {Array<[string, number[][]]>} */
  const allFaces = [
    ['back', [btl, btr, bbr, bbl]], ['left', [ftl, fbl, bbl, btl]], ['bottom', [fbl, fbr, bbr, bbl]],
    ['top', [ftl, btl, btr, ftr]], ['right', [ftr, btr, bbr, fbr]], ['front', [ftl, ftr, fbr, fbl]]
  ]
  for (const [name, pts] of allFaces) {
    if (skipFaces.includes(name)) continue
    el.push(dashedBack && ['back', 'left', 'bottom'].includes(name) ? faceHidden(pts, `${tag}-f-${name}`) : face(pts, `${tag}-f-${name}`))
  }
  el.push(edge(btl, btr, `${tag}-e-bt`, dashedBack))
  el.push(edge(btr, bbr, `${tag}-e-br`, dashedBack))
  el.push(edge(bbr, bbl, `${tag}-e-bb`, dashedBack))
  el.push(edge(bbl, btl, `${tag}-e-bl`, dashedBack))
  el.push(edge(ftl, btl, `${tag}-e-tl`, dashedBack))
  el.push(edge(ftr, btr, `${tag}-e-tr`, dashedBack))
  el.push(edge(fbr, bbr, `${tag}-e-br2`, dashedBack))
  el.push(edge(fbl, bbl, `${tag}-e-bl2`, dashedBack))
  el.push(edge(ftl, ftr, `${tag}-e-ft`))
  el.push(edge(ftr, fbr, `${tag}-e-fr`))
  el.push(edge(fbr, fbl, `${tag}-e-fb`))
  el.push(edge(fbl, ftl, `${tag}-e-fl`))
  ;[...F, ...B].forEach((p, i) => el.push(vtx(p, `${tag}-v${i}`)))
  return el.join('')
}

/** 4-vertex tetrahedron: apex A above base triangle B-C-D with D interior.
 * Exactly 4 face elements: silhouette ABC (counted via its fat stroke)
 * plus the three visible sub-triangles ABD, ACD, BCD.
 * @param {string} tag
 */
function tetraFigure (tag) {
  const A = [150, 40]; const B = [50, 230]; const C = [270, 230]; const D = [115, 140]
  /** @type {string[]} */
  const el = []
  el.push(`<polygon class="el fce hidden-part" data-kind="face" data-id="${tag}-f-abc" points="${ptsAttr([A, B, C])}" fill="transparent" stroke="transparent" stroke-width="14"/>`)
  el.push(face([A, B, D], `${tag}-f-abd`))
  el.push(face([A, D, C], `${tag}-f-acd`))
  el.push(face([B, D, C], `${tag}-f-bcd`))
  el.push(edge(A, B, `${tag}-e-ab`))
  el.push(edge(A, C, `${tag}-e-ac`))
  el.push(edge(A, D, `${tag}-e-ad`))
  el.push(edge(B, C, `${tag}-e-bc`))
  el.push(edge(B, D, `${tag}-e-bd`))
  el.push(edge(C, D, `${tag}-e-cd`))
  ;[A, B, C, D].forEach((p, i) => el.push(vtx(p, `${tag}-v${i}`)))
  return el.join('')
}

/** @type {Record<string, () => string>} */
const FIGURES = {
  cube: () => cubeFigure('cube', 60, 110, 120, 60, -60),
  tetrahedron: () => tetraFigure('tetra'),
  // Two nested closed cubes: 16 V, 24 E (12 + 12), 12 F (6 + 6).
  hollowCube: () => {
    const outer = cubeFigure('outer', 50, 90, 120, 55, -55)
    const inner = cubeFigure('inner', 85, 125, 60, 35, -35)
    return outer + inner.replace(/class="el /g, 'class="el inner-part ')
  },
  // Two tetrahedra sharing one whole edge: 6 V, 11 E, 8 F.
  twinsEdge: () => {
    const P1 = [80, 30]; const P2 = [80, 90]
    const A1 = [20, 190]; const A2 = [170, 190]
    const B1 = [220, 120]; const B2 = [160, 230]
    /** @type {string[]} */
    const el = []
    el.push(face([P1, P2, A1], 'ta-f1'))
    el.push(face([P1, P2, A2], 'ta-f2'))
    el.push(face([P1, A1, A2], 'ta-f3'))
    el.push(face([P2, A1, A2], 'ta-f4'))
    el.push(face([P1, P2, B1], 'tb-f1'))
    el.push(face([P1, P2, B2], 'tb-f2'))
    el.push(face([P1, B1, B2], 'tb-f3'))
    el.push(face([P2, B1, B2], 'tb-f4'))
    el.push(edge(P1, P2, 'sh-e0')) // the shared edge, counted once
    ;[A1, A2, B1, B2].forEach((p, i) => {
      el.push(edge(P1, p, `e-p1-${i}`))
      el.push(edge(P2, p, `e-p2-${i}`))
    })
    el.push(edge(A1, A2, 'e-a12'))
    el.push(edge(B1, B2, 'e-b12'))
    ;[P1, P2, A1, A2, B1, B2].forEach((p, i) => el.push(vtx(p, `v${i}`)))
    return el.join('')
  },
  // Two tetrahedra meeting at one vertex: 7 V, 12 E, 8 F.
  twinsVertex: () => {
    const P = [80, 40]
    const A = [[20, 190], [160, 190], [80, 120]]
    const B = [[210, 80], [260, 180], [170, 160]]
    /** @type {string[]} */
    const el = []
    el.push(face([P, A[0], A[1]], 'ta-f0'))
    el.push(face([P, A[1], A[2]], 'ta-f1'))
    el.push(face([P, A[2], A[0]], 'ta-f2'))
    el.push(face([A[0], A[1], A[2]], 'ta-f3'))
    el.push(face([P, B[0], B[1]], 'tb-f0'))
    el.push(face([P, B[1], B[2]], 'tb-f1'))
    el.push(face([P, B[2], B[0]], 'tb-f2'))
    el.push(face([B[0], B[1], B[2]], 'tb-f3'))
    for (let i = 0; i < 3; i++) {
      el.push(edge(P, A[i], `ea${i}`))
      el.push(edge(A[i], A[(i + 1) % 3], `ea${i + 3}`))
      el.push(edge(P, B[i], `eb${i}`))
      el.push(edge(B[i], B[(i + 1) % 3], `eb${i + 3}`))
    }
    ;[P, ...A, ...B].forEach((p, i) => el.push(vtx(p, `v${i}`)))
    return el.join('')
  },
  // Two tetrahedra glued over an exact common face: 5 V, 9 E, 6 F.
  faceGlue: () => {
    const v1 = [60, 110]; const v2 = [200, 110]; const v3 = [130, 170]
    const A = [130, 20]; const B = [130, 250]
    /** @type {string[]} */
    const el = []
    el.push(face([A, v1, v2], 'fa0'))
    el.push(face([A, v2, v3], 'fa1'))
    el.push(face([A, v3, v1], 'fa2'))
    el.push(face([B, v1, v2], 'fb0'))
    el.push(face([B, v2, v3], 'fb1'))
    el.push(face([B, v3, v1], 'fb2'))
    el.push(`<polygon class="seam" points="${ptsAttr([v1, v2, v3])}" fill="none"/>`)
    el.push(edge(A, v1, 'e0')); el.push(edge(A, v2, 'e1')); el.push(edge(A, v3, 'e2'))
    el.push(edge(B, v1, 'e3')); el.push(edge(B, v2, 'e4')); el.push(edge(B, v3, 'e5'))
    el.push(edge(v1, v2, 'e6')); el.push(edge(v2, v3, 'e7')); el.push(edge(v3, v1, 'e8'))
    ;[A, B, v1, v2, v3].forEach((p, i) => el.push(vtx(p, `v${i}`)))
    return el.join('')
  },
  // Urchin: the icosahedron graph (12 V, 30 E); 12 countable face regions.
  urchin: () => {
    const T = [160, 25]; const B = [160, 285]
    const O = [[160, 45], [260, 118], [222, 235], [98, 235], [60, 118]]
    const I = [[192, 106], [212, 167], [160, 205], [108, 167], [128, 106]]
    /** @type {string[]} */
    const el = []
    // Region faces first (under the triangles): inner pentagon + outer band.
    el.push(`<polygon class="el fce" data-kind="face" data-id="f-inner" points="${ptsAttr(I)}" fill="transparent"/>`)
    el.push(`<polygon class="el fce" data-kind="face" data-id="f-outer" points="${ptsAttr(O)}" fill="transparent" stroke="transparent" stroke-width="10"/>`)
    for (let k = 0; k < 5; k++) {
      el.push(face([T, O[k], O[(k + 1) % 5]], `f-top${k}`))
      el.push(face([B, I[k], I[(k + 1) % 5]], `f-bot${k}`))
    }
    for (let k = 0; k < 5; k++) {
      el.push(edge(O[k], O[(k + 1) % 5], `eo${k}`))
      el.push(edge(I[k], I[(k + 1) % 5], `ei${k}`))
      el.push(edge(T, O[k], `et${k}`))
      el.push(edge(B, I[k], `eb${k}`))
      el.push(edge(O[k], I[k], `ec${k}a`))
      el.push(edge(O[k], I[(k + 4) % 5], `ec${k}b`))
    }
    ;[T, B, ...O, ...I].forEach((p, i) => el.push(vtx(p, `v${i}`)))
    return el.join('')
  },
  // Frame with a square tunnel; each annulus cut by two spokes into disks:
  // 16 V, 28 E (8 + 8 + 8 tunnel + 4 spokes), 12 F (2 + 2 + 4 + 4).
  pictureFrame: () => {
    const A = [40, 90]; const B = [200, 90]; const C = [200, 250]; const D = [40, 250]
    const E = [90, 140]; const F = [150, 140]; const G = [150, 200]; const H = [90, 200]
    const d = [55, -55]
    /** @param {number[]} p */
    const off = p => [p[0] + d[0], p[1] + d[1]]
    const [A2, B2, C2, D2] = [A, B, C, D].map(off)
    const [E2, F2, G2, H2] = [E, F, G, H].map(off)
    /** @type {string[]} */
    const el = []
    // Back annulus faces (two disks), behind everything.
    el.push(faceRing([A2, B2, C2, D2], [E2, F2, G2, H2], 'f-backring1'))
    el.push(faceRing([C2, D2, A2, B2], [G2, H2, E2, F2], 'f-backring2'))
    // Back annulus edges (dashed).
    el.push(edge(A2, B2, 'eb0', true)); el.push(edge(B2, C2, 'eb1', true))
    el.push(edge(C2, D2, 'eb2', true)); el.push(edge(D2, A2, 'eb3', true))
    el.push(edge(E2, F2, 'eb4', true)); el.push(edge(F2, G2, 'eb5', true))
    el.push(edge(G2, H2, 'eb6', true)); el.push(edge(H2, E2, 'eb7', true))
    // Tunnel connectors.
    el.push(edge(A, A2, 'ec0', true)); el.push(edge(B, B2, 'ec1', true))
    el.push(edge(C, C2, 'ec2', true)); el.push(edge(D, D2, 'ec3', true))
    el.push(edge(E, E2, 'ec4', true)); el.push(edge(F, F2, 'ec5', true))
    el.push(edge(G, G2, 'ec6', true)); el.push(edge(H, H2, 'ec7', true))
    // Outer side faces and tunnel walls.
    el.push(faceHidden([A, B, B2, A2], 'f-side-top'))
    el.push(faceHidden([B, C, C2, B2], 'f-side-right'))
    el.push(faceHidden([C, D, D2, C2], 'f-side-bottom'))
    el.push(faceHidden([D, A, A2, D2], 'f-side-left'))
    el.push(faceHidden([E, F, F2, E2], 'f-tun-top'))
    el.push(faceHidden([F, G, G2, F2], 'f-tun-right'))
    el.push(faceHidden([G, H, H2, G2], 'f-tun-bottom'))
    el.push(faceHidden([H, E, E2, H2], 'f-tun-left'))
    // Front ring, split by spokes A-E and C-G into two disk faces.
    el.push(face([A, B, C, G, F, E], 'f-front1'))
    el.push(face([C, D, A, E, H, G], 'f-front2'))
    // Front ring edges.
    el.push(edge(A, B, 'ef0')); el.push(edge(B, C, 'ef1'))
    el.push(edge(C, D, 'ef2')); el.push(edge(D, A, 'ef3'))
    el.push(edge(E, F, 'ef4')); el.push(edge(F, G, 'ef5'))
    el.push(edge(G, H, 'ef6')); el.push(edge(H, E, 'ef7'))
    // The four subdivision spokes — the cuts that make the rings disks.
    el.push(edge(A, E, 'spoke-f0')); el.push(edge(C, G, 'spoke-f1'))
    el.push(edge(A2, E2, 'spoke-b0', true)); el.push(edge(C2, G2, 'spoke-b1', true))
    ;[A, B, C, D, E, F, G, H, A2, B2, C2, D2, E2, F2, G2, H2].forEach((p, i) => el.push(vtx(p, `v${i}`)))
    return el.join('')
  },
  // Crested cube: big cube (top face = ring around the crest footprint)
  // + small cube without a bottom face: 16 V, 24 E, 11 F.
  crestedCube: () => {
    const bigTop = [[60, 110], [120, 50], [240, 170], [180, 230]]
    const footprint = [[140, 96], [176, 60], [224, 108], [188, 144]]
    const el = [cubeFigure('big', 60, 110, 120, 60, -60, { skipFaces: ['top'] })]
    el.push(faceRing(bigTop, footprint, 'big-f-top'))
    el.push(cubeFigure('small', 140, 70, 48, 36, -36, { skipFaces: ['bottom'] }))
    return el.join('')
  },
  // Cylinder: 0 V, 2 E (the two circle rims, drawn as seams), 3 F.
  cylinder: () => {
    /** @type {string[]} */
    const el = []
    el.push(`<ellipse class="el fce hidden-part" data-kind="face" data-id="f-bottom" cx="160" cy="230" rx="90" ry="28" fill="transparent" stroke="transparent" stroke-width="12"/>`)
    el.push(`<path class="el fce" data-kind="face" data-id="f-jacket" d="M 70 70 A 90 28 0 0 0 250 70 L 250 230 A 90 28 0 0 1 70 230 Z" fill="transparent"/>`)
    el.push(`<ellipse class="el fce" data-kind="face" data-id="f-top" cx="160" cy="70" rx="90" ry="28" fill="transparent"/>`)
    el.push(edge([70, 70], [70, 230], 'e-left'))
    el.push(edge([250, 70], [250, 230], 'e-right'))
    return el.join('')
  }
}

/**
 * Counting view of a shape.
 * @param {string} shapeId
 * @returns {string} SVG markup
 */
export function figureSvg (shapeId) {
  const build = FIGURES[shapeId]
  if (!build) throw new Error(`figureSvg: unknown shape ${shapeId}`)
  return wrap(build())
}

// ---- Act I: the proof, step by step -------------------------------------

/** Triangulated flat network of the cube minus its top face: 10 triangles. */
function cubeNetTriangles () {
  const O = [[40, 40], [280, 40], [280, 280], [40, 280]]
  const I = [[100, 100], [200, 100], [200, 200], [100, 200]]
  const quads = [
    [O[0], O[1], I[1], I[0]],
    [O[1], O[2], I[2], I[1]],
    [O[2], O[3], I[3], I[2]],
    [O[3], O[0], I[0], I[3]]
  ]
  const tris = []
  quads.forEach((q, i) => {
    tris.push({ pts: [q[0], q[1], q[2]], id: `t${i}a` })
    tris.push({ pts: [q[0], q[2], q[3]], id: `t${i}b` })
  })
  tris.push({ pts: [I[0], I[1], I[2]], id: 't4a' })
  tris.push({ pts: [I[0], I[2], I[3]], id: 't4b' })
  return { O, I, quads, tris }
}

/** Flat cube network: quads (before triangulation) or triangles (after).
 * @param {boolean} withDiagonals
 * @param {Set<string>} removedIds
 */
function cubeNet (withDiagonals, removedIds) {
  const { O, I, quads, tris } = cubeNetTriangles()
  /** @type {string[]} */
  const el = []
  if (withDiagonals) {
    tris.forEach(t => { if (!removedIds.has(t.id)) el.push(face(t.pts, t.id)) })
  } else {
    quads.forEach((q, i) => el.push(face(q, `q${i}`)))
    el.push(face(I, 'q-inner'))
  }
  for (let i = 0; i < 4; i++) {
    el.push(edge(O[i], O[(i + 1) % 4], `no${i}`))
    el.push(edge(I[i], I[(i + 1) % 4], `ni${i}`))
    el.push(edge(O[i], I[i], `ns${i}`))
  }
  if (withDiagonals) {
    const diags = [[O[0], I[1]], [O[1], I[2]], [O[2], I[3]], [O[3], I[0]], [I[0], I[2]]]
    diags.forEach((d, i) => el.push(edge(d[0], d[1], `nd${i}`)))
  }
  ;[...O, ...I].forEach((p, i) => el.push(vtx(p, `nv${i}`)))
  return el.join('')
}

/** Flat tetrahedron network minus its base: 3 triangles.
 * @param {Set<string>} removedIds
 */
function tetraNet (removedIds) {
  const A = [160, 60]; const B = [40, 260]; const C = [280, 260]; const D = [160, 160]
  const tris = [
    { pts: [A, B, D], id: 't0' },
    { pts: [B, C, D], id: 't1' },
    { pts: [C, A, D], id: 't2' }
  ]
  /** @type {string[]} */
  const el = []
  tris.forEach(t => { if (!removedIds.has(t.id)) el.push(face(t.pts, t.id)) })
  el.push(edge(A, B, 'n0')); el.push(edge(B, C, 'n1')); el.push(edge(C, A, 'n2'))
  el.push(edge(A, D, 'n3')); el.push(edge(B, D, 'n4')); el.push(edge(C, D, 'n5'))
  ;[A, B, C, D].forEach((p, i) => el.push(vtx(p, `nv${i}`)))
  return el.join('')
}

const CUBE_REMOVALS = ['t0a', 't0b', 't1a', 't1b', 't2a', 't2b', 't3a', 't3b', 't4a']
const TETRA_REMOVALS = ['t0', 't1']

/**
 * Proof-stage view for step i of the given step sequence. The most recently
 * removed triangle is highlighted.
 * @param {string} shapeId 'cube' | 'tetrahedron'
 * @param {number} stepIndex
 * @param {import('./proof.js').ProofStep[]} steps
 * @returns {string}
 */
export function proofSvg (shapeId, stepIndex, steps) {
  const step = steps[Math.min(stepIndex, steps.length - 1)]
  const removalsDone = steps.slice(0, stepIndex).filter(st => st.pattern).length
  const order = shapeId === 'cube' ? CUBE_REMOVALS : TETRA_REMOVALS
  const removed = new Set(order.slice(0, removalsDone))
  const lastRemoved = removalsDone > 0 ? order[removalsDone - 1] : null
  switch (step.id) {
    case 'remove-face': {
      const highlight = shapeId === 'cube'
        ? `<polygon points="${ptsAttr([[60, 110], [120, 50], [240, 170], [180, 230]])}" class="removed-face"/>`
        : `<polygon points="${ptsAttr([[50, 230], [270, 230], [115, 140]])}" class="removed-face"/>`
      return wrap((shapeId === 'cube' ? cubeFigure('cube', 60, 110, 120, 60, -60) : tetraFigure('tetra')) + highlight)
    }
    case 'stretch-flat':
      return wrap(shapeId === 'cube' ? cubeNet(false, removed) : tetraNet(removed))
    case 'triangulate':
      return wrap(shapeId === 'cube' ? cubeNet(true, removed) : tetraNet(removed))
    case 'remove-edge-triangle':
    case 'remove-vertex-triangle': {
      const base = shapeId === 'cube' ? cubeNet(true, removed) : tetraNet(removed)
      let highlight = ''
      if (lastRemoved) {
        const { tris } = shapeId === 'cube' ? cubeNetTriangles() : { tris: [{ pts: [], id: '' }] }
        const t = shapeId === 'cube'
          ? tris.find(x => x.id === lastRemoved)
          : [{ pts: [[160, 60], [40, 260], [160, 160]], id: 't0' },
             { pts: [[40, 260], [280, 260], [160, 160]], id: 't1' },
             { pts: [[280, 260], [160, 60], [160, 160]], id: 't2' }].find(x => x.id === lastRemoved)
        if (t) highlight = `<polygon points="${ptsAttr(t.pts)}" class="removed-face"/>`
      }
      return wrap(base + highlight)
    }
    case 'final-triangle': {
      const tri = shapeId === 'cube' ? [[100, 100], [200, 100], [100, 200]] : [[120, 60], [240, 260], [40, 260]]
      const inner = `<polygon points="${ptsAttr(tri)}" class="final-tri"/>` +
        tri.map((p, i) => vtx(p, `fv${i}`) + edge(p, tri[(i + 1) % 3], `fe${i}`)).join('')
      return wrap(inner)
    }
    case 'restore-face':
      return wrap(shapeId === 'cube' ? cubeFigure('cube', 60, 110, 120, 60, -60) : tetraFigure('tetra'), 'restored')
    default:
      return wrap(shapeId === 'cube' ? cubeFigure('cube', 60, 110, 120, 60, -60) : tetraFigure('tetra'))
  }
}
