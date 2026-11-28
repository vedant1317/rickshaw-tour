// UI/game state shared by the 3D scene and the DOM overlay (two React trees -> a small store is warranted).
// Per-frame values (position, speed, held keys) live in runtime.js instead so they never trigger renders.
import { create } from 'zustand'
import { CHAPTERS, chapterIndex } from '../features/story/chapters.js'

const N = CHAPTERS.length
const QUALITY_KEY = 'vw-night-drive-quality'

function readQuality() {
  try {
    return localStorage.getItem(QUALITY_KEY) || 'auto'
  } catch {
    return 'auto'
  }
}

export const useStore = create((set, get) => ({
  ready: false,
  phase: 'intro', // 'intro' | 'play'
  mode: 'tour', // 'tour' (story, drives itself) | 'roam' (free drive)
  tourIndex: 0,
  arrivedIndex: -1,
  openId: null,
  nearId: null,
  showList: false,
  sound: false,
  quality: readQuality(), // 'auto' | 'low' | 'medium' | 'high'
  autoTier: 'medium',

  setReady: () => set({ ready: true }),
  startTour: () => set({ phase: 'play', mode: 'tour', tourIndex: 0, arrivedIndex: -1, openId: null, showList: false }),
  startRoam: () => set({ phase: 'play', mode: 'roam', openId: null, showList: false }),
  goTo: (i) =>
    set({ phase: 'play', mode: 'tour', tourIndex: ((i % N) + N) % N, arrivedIndex: -1, openId: null, showList: false }),
  step: (dir) => {
    const { mode, tourIndex, nearId, openId } = get()
    const here = mode === 'tour' ? tourIndex : chapterIndex(openId || nearId)
    get().goTo(here < 0 ? 0 : here + dir)
  },
  arrive: () => {
    const { tourIndex, arrivedIndex } = get()
    if (arrivedIndex !== tourIndex) set({ arrivedIndex: tourIndex, openId: CHAPTERS[tourIndex].id })
  },
  roam: () => {
    if (get().mode !== 'roam' || get().openId) set({ mode: 'roam', openId: null })
  },
  open: (id) => set({ openId: id }),
  close: () => set({ openId: null }),
  setNear: (id) => get().nearId !== id && set({ nearId: id }),
  toggleList: (v) => set((s) => ({ showList: v ?? !s.showList })),
  toggleSound: () => set((s) => ({ sound: !s.sound })),
  setQuality: (quality) => {
    try {
      localStorage.setItem(QUALITY_KEY, quality)
    } catch {
      /* storage blocked: keep it in memory only */
    }
    set({ quality })
  },
  setAutoTier: (autoTier) => set({ autoTier }),
}))

export const selectTier = (s) => (s.quality === 'auto' ? s.autoTier : s.quality)
