// UI/game state shared by the 3D scene and the DOM overlay (two React trees -> a small store is warranted).
// Per-frame values (position, speed, held keys) live in runtime.js instead so they never trigger renders.
import { create } from 'zustand'
import { CHAPTERS, chapterIndex } from '../features/story/chapters.js'
import { RADIO_STATIONS, YOUTUBE_STATIONS } from './radio.js'

const N = CHAPTERS.length
const QUALITY_KEY = 'vw-night-drive-quality'

const reducedMotion = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

function readQuality() {
  try {
    return localStorage.getItem(QUALITY_KEY) || 'auto'
  } catch {
    return 'auto'
  }
}

export const useStore = create((set, get) => ({
  ready: false,
  phase: 'intro', // 'intro' | 'play' | 'highway' (the endless driving mode)
  mode: 'tour', // 'tour' (story, drives itself) | 'roam' (free drive)
  tourIndex: 0,
  arrivedIndex: -1,
  openId: null,
  nearId: null,
  cutscene: null, // { id, key } while an arrival cutscene plays
  seen: {}, // stops whose cutscene already played this visit
  showList: false,
  sound: false,
  // Rickshaw radio (lib/radio.js). `wheel` is the GTA-style station wheel; `pick` is its highlighted slot;
  // `tunedAt` changes on every tune so the station-name toast replays.
  radio: { on: false, id: RADIO_STATIONS[0].id, wheel: false, viaKey: false, pick: RADIO_STATIONS[0].id, tunedAt: 0 },
  radioStations: [...YOUTUBE_STATIONS, ...RADIO_STATIONS],
  liveTrack: null, // { title, artist } of the song a YouTube station is playing
  quality: readQuality(), // 'auto' | 'low' | 'medium' | 'high'
  autoTier: 'medium',

  setReady: () => set({ ready: true }),
  startTour: () =>
    set({ phase: 'play', mode: 'tour', tourIndex: 0, arrivedIndex: -1, openId: null, cutscene: null, showList: false }),
  startRoam: () => set({ phase: 'play', mode: 'roam', openId: null, cutscene: null, showList: false }),
  startHighway: () => set({ phase: 'highway', openId: null, cutscene: null, showList: false }),
  exitHighway: () => set({ phase: 'play', mode: 'roam', openId: null, cutscene: null }),
  /** Back to the landing card (Esc from the drive): the city orbits behind it again. */
  goHome: () => set({ phase: 'intro', openId: null, cutscene: null, showList: false, arrivedIndex: -1 }),
  goTo: (i) =>
    set({
      phase: 'play',
      mode: 'tour',
      tourIndex: ((i % N) + N) % N,
      arrivedIndex: -1,
      openId: null,
      cutscene: null,
      showList: false,
    }),
  step: (dir) => {
    const { mode, tourIndex, nearId, openId } = get()
    const here = mode === 'tour' ? tourIndex : chapterIndex(openId || nearId)
    get().goTo(here < 0 ? 0 : here + dir)
  },
  arrive: () => {
    const { tourIndex, arrivedIndex } = get()
    if (arrivedIndex === tourIndex) return
    set({ arrivedIndex: tourIndex })
    get().playOrOpen(CHAPTERS[tourIndex].id)
  },
  /** Arriving at a stop: play its cutscene the first time this visit, otherwise open the panel straight away. */
  playOrOpen: (id) => {
    if (get().seen[id] || reducedMotion()) set({ openId: id })
    else set({ cutscene: { id, key: Date.now() }, openId: null })
  },
  replayCutscene: (id) => set({ cutscene: { id, key: Date.now() }, openId: null }),
  endCutscene: () => {
    const { cutscene, seen } = get()
    if (cutscene) set({ cutscene: null, openId: cutscene.id, seen: { ...seen, [cutscene.id]: true } })
  },
  roam: () => {
    if (get().mode !== 'roam' || get().openId) set({ mode: 'roam', openId: null })
  },
  open: (id) => set({ openId: id }),
  close: () => set({ openId: null }),
  setNear: (id) => get().nearId !== id && set({ nearId: id }),
  toggleList: (v) => set((s) => ({ showList: v ?? !s.showList })),
  // Sound is the master switch: turning it off silences the radio too.
  toggleSound: () =>
    set((s) => (s.sound ? { sound: false, radio: { ...s.radio, on: false, wheel: false } } : { sound: true })),
  // Turning the radio on also turns sound on, so it never plays silently.
  toggleRadio: () =>
    set((s) => ({ sound: s.sound || !s.radio.on, radio: { ...s.radio, on: !s.radio.on, tunedAt: Date.now() } })),
  tuneRadio: (id) =>
    set((s) => ({
      sound: s.sound || id !== 'off',
      radio: { ...s.radio, on: id !== 'off', id: id === 'off' ? s.radio.id : id, wheel: false, tunedAt: Date.now() },
    })),
  openWheel: (viaKey = false) =>
    set((s) => ({ radio: { ...s.radio, wheel: true, viaKey, pick: s.radio.on ? s.radio.id : 'off' } })),
  closeWheel: () => set((s) => ({ radio: { ...s.radio, wheel: false } })),
  pickStation: (pick) => set((s) => ({ radio: { ...s.radio, pick } })),
  stepPick: (dir) =>
    set((s) => {
      const slots = ['off', ...s.radioStations.map((st) => st.id)]
      const i = slots.indexOf(s.radio.pick)
      return { radio: { ...s.radio, pick: slots[(i + dir + slots.length) % slots.length] } }
    }),
  commitWheel: () => get().tuneRadio(get().radio.pick),
  setRadioStations: (radioStations) => set({ radioStations }),
  setLiveTrack: (liveTrack) => set({ liveTrack: liveTrack && { ...liveTrack, at: Date.now() } }),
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
