// Highway Rush state. The simulation itself lives in `game` (mutated every frame, never rendered); the HUD
// reads a throttled snapshot from the small store below.
import { create } from 'zustand'
import { HEALTH, newRun, step } from './sim.js'

const BEST_KEY = 'vw-highway-best'
const readBest = () => {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0
  } catch {
    return 0
  }
}

/** A fresh run with traffic already flowing (simulated for a few seconds, then the clock reset). */
export function freshRun() {
  const s = newRun(Date.now())
  for (let i = 0; i < 240; i++) {
    s.invuln = 99
    step(s, { throttle: true }, 1 / 60)
  }
  Object.assign(s, {
    t: 0,
    speed: 17,
    dist: 0,
    bonus: 0,
    nextKm: 1000,
    invuln: 1.2,
    health: HEALTH,
    combo: 0,
    comboLeft: 0,
  })
  s.events = []
  return s
}

/** Mutable per-frame game data: the run, on-screen touch controls, and camera shake. */
export const game = {
  sim: freshRun(),
  touch: { left: false, right: false, brake: false, boost: false },
  shake: 0,
}

let toastId = 0
export const useHighway = create((set, get) => ({
  status: 'ready', // 'ready' | 'running' | 'paused' | 'over'
  hud: { speed: 0, score: 0, km: 0, fare: 27, health: HEALTH, boost: 0, boosting: false, combo: 0 },
  toasts: [], // { id, text, kind }
  best: readBest(),
  result: null, // { score, km, fare, closeCalls, bestCombo, record }

  start: () => {
    game.sim = freshRun()
    game.shake = 0
    set({ status: 'running', toasts: [], result: null })
  },
  pause: () => get().status === 'running' && set({ status: 'paused' }),
  resume: () => get().status === 'paused' && set({ status: 'running' }),
  setHud: (hud) => set({ hud }),
  toast: (text, kind = 'info') => {
    const id = ++toastId
    set({ toasts: [...get().toasts.slice(-2), { id, text, kind }] })
    setTimeout(() => set({ toasts: get().toasts.filter((t) => t.id !== id) }), 1600)
  },
  finish: (result) => {
    const record = result.score > get().best
    if (record)
      try {
        localStorage.setItem(BEST_KEY, String(result.score))
      } catch {
        /* private mode: the record just won't persist */
      }
    set({ status: 'over', result: { ...result, record }, best: Math.max(get().best, result.score) })
  },
}))
