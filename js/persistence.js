/**
 * localStorage persistence for the serializable GameState.
 * Degrades quietly (spec: persistence-failure state) — the game stays
 * fully playable in memory when storage is unavailable.
 */

const KEY = 'lakatos-proofs-refutations-v1'

/** @param {import('./state.js').GameState} state @returns {boolean} saved? */
export function saveGame (state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

/** @returns {import('./state.js').GameState | null} */
export function loadGame () {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

/** @returns {boolean} storage is usable at all? */
export function storageAvailable () {
  try {
    const probe = '__lakatos_probe__'
    localStorage.setItem(probe, probe)
    localStorage.removeItem(probe)
    return true
  } catch {
    return false
  }
}

export function clearSavedGame () {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Nothing to clear without storage; harmless.
  }
}
