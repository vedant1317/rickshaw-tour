// The rickshaw radio, GTA style: a wheel of stations, each an original track synthesized live with Web
// Audio (no audio files ship with the site). An optional "Your Mixtape" station plays your own files if
// public/radio/playlist.json lists them. The master Sound toggle mutes the radio too (see features/radio/RadioHud.jsx).
import { audioContext } from './audio.js'

/** Station `colors` paint its logo on the wheel; `track` is what the "now playing" line shows. */
export const RADIO_STATIONS = [
  {
    id: 'vice',
    name: 'Vice Mumbai 88.8',
    short: 'VM',
    genre: 'Bollywood synthwave',
    colors: ['#ff3d8b', '#ff9a3d'],
    track: { title: 'Neon Nariman', artist: 'Bappi Byte' },
  },
  {
    id: 'dhol',
    name: 'Highway Dhol FM',
    short: 'HD',
    genre: 'Punjabi truck bhangra',
    colors: ['#f2c230', '#ff5a1f'],
    track: { title: 'Truck Wali Raat', artist: 'DJ Bypass' },
  },
  {
    id: 'chai',
    name: 'Cutting Chai AM',
    short: 'CC',
    genre: 'Barber-shop filmi',
    colors: ['#e0b070', '#7a4a2a'],
    track: { title: 'Saloon Ki Shaam', artist: 'Ustad Ustra' },
  },
  {
    id: 'lofi',
    name: 'Local Train Lo-Fi',
    short: 'LT',
    genre: 'Lo-fi beats',
    colors: ['#7aa7ff', '#9d8bff'],
    track: { title: 'Window Seat, 11:42 Fast', artist: 'Virar Slow' },
  },
  {
    id: 'mehfil',
    name: 'Mehfil 96',
    short: 'M96',
    genre: 'Qawwali claps & harmonium',
    colors: ['#47a248', '#d4ff3a'],
    track: { title: 'Taali Pe Taali', artist: 'The Midnight Mehfil' },
  },
  {
    id: 'techno',
    name: 'Dharavi Underground',
    short: 'DU',
    genre: 'Acid techno',
    colors: ['#5fd4ff', '#2b3a6e'],
    track: { title: 'Kaam Chalu Hai', artist: 'Acid Auto' },
  },
]

/** Real songs, streamed from YouTube through a hidden player (see youtubeRadio.js). */
export const YOUTUBE_STATIONS = [
  {
    id: 'truckwala',
    name: 'Truck Wala Radio',
    short: 'TW',
    genre: 'Highway hits · live from YouTube',
    colors: ['#e94e5b', '#f2c230'],
    kind: 'youtube',
    playlist: 'PLgObA3pAqvOh87Z03QG8Z4xE-uqlAWSBy',
  },
  {
    id: 'saloon',
    name: 'Deluxe Saloon 90s',
    short: 'DS',
    genre: '90s barber-shop hits · live from YouTube',
    colors: ['#c8262c', '#efe3cf'],
    kind: 'youtube',
    videos: ['Ih6LzQXTTD8', 'Rlw9eKOhNaA', 'Tl2RpqJRboo', 'oNJ8VToRlno'],
  },
]

export const MIXTAPE = {
  id: 'mixtape',
  name: 'Your Mixtape',
  short: 'MX',
  genre: 'Your own files',
  colors: ['#f4efe6', '#8f8aa0'],
  kind: 'files',
}

const mtof = (m) => 440 * 2 ** ((m - 69) / 12)
let noise = null
let master = null // radio master gain: the Sound toggle mutes this

function noiseBuffer(ctx) {
  if (noise) return noise
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const d = noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return noise
}

function radioOut(ctx) {
  if (!master) {
    master = ctx.createGain()
    master.gain.value = 1
    master.connect(ctx.destination)
  }
  return master
}

// ---------- instruments (each creates short-lived nodes into `bus`) ----------
function env(ctx, bus, t, vol, attack, decay) {
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(vol, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
  g.connect(bus)
  return g
}

function drum(ctx, bus, t, f0, f1, decay, vol) {
  const o = ctx.createOscillator()
  o.frequency.setValueAtTime(f0, t)
  o.frequency.exponentialRampToValueAtTime(f1, t + decay * 0.8)
  o.connect(env(ctx, bus, t, vol, 0.003, decay))
  o.start(t)
  o.stop(t + decay + 0.05)
}

function slap(ctx, bus, t, freq, decay, vol, type = 'bandpass') {
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer(ctx)
  const f = ctx.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = 1.2
  src.connect(f).connect(env(ctx, bus, t, vol, 0.002, decay))
  src.start(t, Math.random() * 0.5)
  src.stop(t + decay + 0.05)
}

function pluck(ctx, bus, t, midi, decay, vol, type = 'square') {
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.value = mtof(midi)
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(4200, t)
  lp.frequency.exponentialRampToValueAtTime(700, t + decay)
  o.connect(lp).connect(env(ctx, bus, t, vol, 0.004, decay))
  o.start(t)
  o.stop(t + decay + 0.05)
}

/** Sustained voice: detuned oscillators, soft attack, vibrato. Harmonium (saw) or pad/lead. */
function reed(ctx, bus, t, midi, dur, vol, { type = 'sawtooth', cutoff = 1900, vibrato = 3, attack = 0.06 } = {}) {
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(vol, t + attack)
  g.gain.setValueAtTime(vol, t + Math.max(attack + 0.01, dur - 0.08))
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12)
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = cutoff
  lp.connect(g).connect(bus)
  const lfo = ctx.createOscillator()
  lfo.frequency.value = 5.2
  const depth = ctx.createGain()
  depth.gain.value = vibrato
  lfo.connect(depth)
  for (const detune of [-7, 7]) {
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.value = mtof(midi)
    o.detune.value = detune
    depth.connect(o.frequency)
    o.connect(lp)
    o.start(t)
    o.stop(t + dur + 0.2)
  }
  lfo.start(t)
  lfo.stop(t + dur + 0.2)
}

function bass(ctx, bus, t, midi, dur, vol, type = 'triangle') {
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.value = mtof(midi)
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 700
  o.connect(lp).connect(env(ctx, bus, t, vol, 0.01, dur))
  o.start(t)
  o.stop(t + dur + 0.05)
}

/** Electric-piano-ish chord stab for lo-fi: triangle + sine, slow decay. */
function keys(ctx, bus, t, notes, vol) {
  for (const m of notes)
    for (const type of ['triangle', 'sine']) {
      const o = ctx.createOscillator()
      o.type = type
      o.frequency.value = mtof(m)
      o.connect(env(ctx, bus, t, vol / notes.length, 0.01, 1.4))
      o.start(t)
      o.stop(t + 1.5)
    }
}

/** Squelchy 303-style acid note: saw through a resonant lowpass with a snappy filter envelope. */
function acid(ctx, bus, t, midi, cutoff, vol) {
  const o = ctx.createOscillator()
  o.type = 'sawtooth'
  o.frequency.value = mtof(midi)
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.Q.value = 14
  lp.frequency.setValueAtTime(cutoff, t)
  lp.frequency.exponentialRampToValueAtTime(Math.max(120, cutoff * 0.25), t + 0.16)
  o.connect(lp).connect(env(ctx, bus, t, vol, 0.003, 0.18))
  o.start(t)
  o.stop(t + 0.25)
}

const kick = (ctx, bus, t, vol = 0.9) => drum(ctx, bus, t, 150, 45, 0.3, vol)
const snare = (ctx, bus, t, vol = 0.4, decay = 0.18) => {
  slap(ctx, bus, t, 1800, decay, vol)
  drum(ctx, bus, t, 220, 160, 0.1, vol * 0.5)
}
const hat = (ctx, bus, t, vol = 0.12, decay = 0.04) => slap(ctx, bus, t, 7000, decay, vol, 'highpass')
const clap = (ctx, bus, t, vol = 0.45) => slap(ctx, bus, t, 1300, 0.12, vol)

/** Plays a bar's melody: list of [step, midi, lengthInSteps]. */
const phrase = (bar, s, fn) => {
  for (const [at, midi, len] of bar) if (at === s) fn(midi, len)
}

// ---------- songs: 16 steps per bar, 8-bar loops ----------
const _ = null
const TUMBI = {
  A: [74, _, 74, 76, 74, _, 72, _, 69, _, 72, 74, 76, _, 74, _],
  B: [74, _, 76, _, 78, _, 81, _, 79, 78, 76, _, 74, _, 72, _],
  C: [72, _, 72, 74, 72, _, 69, _, 67, _, 69, 72, 74, _, 72, _],
  D: [69, _, 69, _, 71, _, 73, _, 74, _, _, _, _, _, _, _],
}
const VICE_LEAD = [
  [
    [0, 76, 3],
    [3, 74, 1],
    [4, 72, 4],
    [8, 71, 2],
    [10, 72, 2],
    [12, 69, 4],
  ],
  [
    [0, 77, 4],
    [4, 76, 2],
    [6, 74, 2],
    [8, 72, 8],
  ],
  [
    [0, 76, 3],
    [3, 79, 1],
    [4, 81, 4],
    [8, 79, 2],
    [10, 76, 2],
    [12, 74, 4],
  ],
  [
    [0, 74, 6],
    [6, 72, 2],
    [8, 74, 8],
  ],
]
const VICE_CHORDS = [
  [57, 60, 64],
  [53, 57, 60],
  [48, 52, 55],
  [55, 59, 62],
  [57, 60, 64],
  [53, 57, 60],
  [55, 59, 62],
  [52, 56, 59],
]
const MEHFIL = [
  [
    [0, 76, 4],
    [4, 77, 2],
    [6, 76, 2],
    [8, 74, 4],
    [12, 72, 4],
  ],
  [
    [0, 70, 4],
    [4, 72, 2],
    [6, 70, 2],
    [8, 69, 8],
  ],
  [
    [0, 81, 4],
    [4, 79, 2],
    [6, 77, 2],
    [8, 76, 4],
    [12, 77, 4],
  ],
  [
    [0, 76, 8],
    [8, 74, 4],
    [12, 72, 4],
  ],
]
const ACID = [33, 33, 45, 33, 36, 33, 45, 38, 33, 33, 45, 33, 40, 38, 36, 33]

const SONGS = {
  vice: {
    bpm: 118,
    play(ctx, bus, step, t, spb) {
      const bar = Math.floor(step / 16) % 8
      const s = step % 16
      if (s % 4 === 0) kick(ctx, bus, t)
      if (s === 4 || s === 12) snare(ctx, bus, t, 0.45, 0.3)
      if (s % 4 === 2) hat(ctx, bus, t, 0.14, 0.06)
      const root = VICE_CHORDS[bar][0] - 24
      if (s % 2 === 0) bass(ctx, bus, t, root + (s % 4 ? 12 : 0), spb * 1.6, 0.32, 'sawtooth')
      if (s === 0)
        for (const m of VICE_CHORDS[bar])
          reed(ctx, bus, t, m, 16 * spb, 0.03, { cutoff: 1200, vibrato: 1, attack: 0.3 })
      const lead =
        bar === 7
          ? [
              [0, 80, 4],
              [4, 76, 4],
              [8, 71, 8],
            ]
          : bar === 6
            ? [
                [0, 79, 4],
                [4, 77, 2],
                [6, 76, 2],
                [8, 74, 4],
                [12, 76, 4],
              ]
            : VICE_LEAD[bar % 4]
      phrase(lead, s, (m, len) => reed(ctx, bus, t, m, len * spb, 0.05, { type: 'square', cutoff: 3200, vibrato: 4 }))
    },
  },
  dhol: {
    bpm: 104,
    play(ctx, bus, step, t) {
      const bar = Math.floor(step / 16) % 8
      const s = step % 16
      const fill = bar === 7 && s >= 8
      if ([0, 3, 6, 8, 11, 14].includes(s)) drum(ctx, bus, t, 120, 55, 0.28, 0.9)
      if ([2, 4, 7, 10, 12, 15].includes(s) || fill) slap(ctx, bus, t, 2600, 0.08, fill ? 0.5 : 0.35)
      if (s === 4 || s === 12) clap(ctx, bus, t)
      const note = TUMBI[['A', 'B', 'C', 'B', 'A', 'B', 'C', 'D'][bar]][s]
      if (note) pluck(ctx, bus, t, note, 0.18, 0.11)
      const root = [38, 38, 36, 38, 38, 38, 36, 33][bar]
      if (s === 0 || s === 8) bass(ctx, bus, t, root, 0.32, 0.35)
      if (s === 6 || s === 14) bass(ctx, bus, t, root + 12, 0.18, 0.25)
    },
  },
  chai: {
    bpm: 84,
    melody: [
      [
        [0, 76, 4],
        [4, 74, 2],
        [6, 72, 2],
        [8, 74, 6],
        [14, 72, 2],
      ],
      [
        [0, 69, 6],
        [6, 71, 2],
        [8, 72, 4],
        [12, 74, 4],
      ],
      [
        [0, 76, 4],
        [4, 79, 4],
        [8, 77, 2],
        [10, 76, 2],
        [12, 74, 4],
      ],
      [
        [0, 76, 8],
        [12, 72, 2],
        [14, 74, 2],
      ],
      [
        [0, 79, 4],
        [4, 81, 4],
        [8, 79, 2],
        [10, 77, 2],
        [12, 76, 4],
      ],
      [
        [0, 74, 4],
        [4, 76, 2],
        [6, 74, 2],
        [8, 72, 4],
        [12, 71, 4],
      ],
      [
        [0, 72, 4],
        [4, 74, 4],
        [8, 71, 2],
        [10, 69, 2],
        [12, 67, 4],
      ],
      [[0, 69, 12]],
    ],
    chords: [
      [57, 60, 64],
      [55, 59, 62],
      [53, 57, 60],
      [52, 55, 59],
      [48, 52, 55],
      [50, 53, 57],
      [52, 56, 59],
      [57, 60, 64],
    ],
    play(ctx, bus, step, t, spb) {
      const bar = Math.floor(step / 16) % 8
      const s = step % 16
      if (s === 0 || s === 8) {
        drum(ctx, bus, t, 95, 62, 0.45, 0.6)
        drum(ctx, bus, t, 540, 520, 0.25, 0.18)
      }
      if (s === 4 || s === 12) drum(ctx, bus, t, 600, 580, 0.3, 0.22)
      if (s % 4 === 2) drum(ctx, bus, t, 820, 800, 0.08, 0.08)
      phrase(this.melody[bar], s, (m, len) => reed(ctx, bus, t, m, len * spb, 0.07))
      if (s === 0) for (const m of this.chords[bar]) reed(ctx, bus, t, m - 12, 16 * spb, 0.025)
    },
  },
  lofi: {
    bpm: 72,
    swing: 0.18,
    chords: [
      [62, 65, 69, 72],
      [60, 64, 67, 71],
      [57, 60, 64, 67],
      [59, 62, 65, 69],
    ],
    play(ctx, bus, step, t) {
      const bar = Math.floor(step / 16) % 4
      const s = step % 16
      if (s === 0 || s === 7 || s === 10) kick(ctx, bus, t, 0.6)
      if (s === 4 || s === 12) snare(ctx, bus, t, 0.22, 0.14)
      if (s % 2 === 0) hat(ctx, bus, t, 0.05)
      if (s === 0 || s === 9) keys(ctx, bus, t, this.chords[bar], 0.2)
      if (s === 0 || s === 10) bass(ctx, bus, t, this.chords[bar][0] - 24, 0.6, 0.3)
    },
  },
  mehfil: {
    bpm: 96,
    play(ctx, bus, step, t, spb) {
      const bar = Math.floor(step / 16) % 8
      const s = step % 16
      if ([0, 3, 6, 8, 11, 14].includes(s)) clap(ctx, bus, t, 0.5) // taali
      if (s === 0 || s === 8) drum(ctx, bus, t, 110, 60, 0.35, 0.7) // dholak
      if (s === 4 || s === 12) drum(ctx, bus, t, 480, 460, 0.15, 0.25)
      const lead =
        bar === 7
          ? [
              [0, 70, 4],
              [4, 69, 12],
            ]
          : MEHFIL[bar % 4]
      phrase(lead, s, (m, len) => reed(ctx, bus, t, m, len * spb, 0.07))
      if (s === 0) for (const m of [45, 52]) reed(ctx, bus, t, m, 16 * spb, 0.025)
    },
  },
  techno: {
    bpm: 128,
    play(ctx, bus, step, t) {
      const bar = Math.floor(step / 16) % 8
      const s = step % 16
      if (s % 4 === 0) kick(ctx, bus, t, 1)
      if (s % 4 === 2) hat(ctx, bus, t, 0.16, 0.09)
      hat(ctx, bus, t, 0.04)
      if (bar % 2 === 1 && (s === 4 || s === 12)) clap(ctx, bus, t, 0.35)
      const sweep = 400 + 2200 * (0.5 + 0.5 * Math.sin((bar / 8) * Math.PI * 2))
      acid(ctx, bus, t, ACID[s] + 12, s % 4 === 2 ? sweep * 1.6 : sweep, 0.12)
    },
  },
}

let paused = false
let resumeFile = false
/** Silences the synth/mixtape radio while a cutscene plays, and brings it back afterwards. */
export function pauseRadio(on) {
  if (on === paused) return
  paused = on
  if (master) master.gain.setTargetAtTime(on ? 0 : 1, master.context.currentTime, on ? 0.12 : 0.4)
  if (!audioEl) return
  if (on) {
    resumeFile = !audioEl.paused
    audioEl.pause()
  } else if (resumeFile) audioEl.play().catch(() => {})
}

// ---------- transport ----------
let current = null

/** Starts a synthesized station (stops whatever was playing). Call from a user gesture. */
export function playSynth(id, volume = 0.45) {
  stopRadio()
  const ctx = audioContext()
  if (!ctx) return
  const song = SONGS[id]
  const out = ctx.createGain()
  out.gain.setValueAtTime(0.0001, ctx.currentTime)
  out.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.5)
  out.connect(radioOut(ctx))
  const extras = []
  const crackle = (level) => {
    const src = ctx.createBufferSource()
    src.buffer = noiseBuffer(ctx)
    src.loop = true
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 3000
    const g = ctx.createGain()
    g.gain.value = level
    src.connect(hp).connect(g).connect(out)
    src.start()
    extras.push(src)
  }
  let bus
  if (id === 'chai') {
    // AM radio: band-limited, slightly driven, with crackle.
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 1150
    bp.Q.value = 0.55
    const drive = ctx.createWaveShaper()
    drive.curve = Float32Array.from({ length: 256 }, (_, i) => Math.tanh(((i / 255) * 2 - 1) * 1.8))
    bp.connect(drive).connect(out)
    bus = bp
    crackle(0.012)
  } else if (id === 'lofi') {
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 3200
    lp.connect(out)
    bus = lp
    crackle(0.008)
  } else {
    const comp = ctx.createDynamicsCompressor()
    comp.connect(out)
    bus = comp
  }
  const spb = 60 / song.bpm / 4
  const swing = song.swing ?? 0.08
  let step = 0
  let next = ctx.currentTime + 0.12
  const tick = () => {
    while (next < ctx.currentTime + 0.3) {
      song.play(ctx, bus, step, next + (step % 2 ? spb * swing : 0), spb)
      next += spb
      step++
    }
  }
  tick()
  current = { stop: () => fadeOut(ctx, out, extras), timer: setInterval(tick, 60) }
}

function fadeOut(ctx, out, extras) {
  out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08)
  setTimeout(() => {
    extras.forEach((n) => n.stop())
    out.disconnect()
  }, 400)
}

let audioEl = null
/** Plays your own files (from public/radio/playlist.json) in order, looping the list. */
export function playFiles(files, volume = 0.6) {
  stopRadio()
  if (!files?.length) return
  let i = Math.floor(Math.random() * files.length)
  audioEl = audioEl || new Audio()
  audioEl.volume = volume
  audioEl.muted = false
  const play = () => {
    audioEl.src = `/radio/${files[i % files.length]}`
    audioEl.play().catch(() => {})
  }
  audioEl.onended = () => {
    i++
    play()
  }
  play()
  current = { stop: () => audioEl.pause(), timer: null }
}

export function stopRadio() {
  if (!current) return
  clearInterval(current.timer)
  current.stop()
  current = null
}

/** A short burst of tuning static between stations. */
export function tuningStatic() {
  const ctx = audioContext()
  if (!ctx) return
  const t = ctx.currentTime
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer(ctx)
  const bp = ctx.createBiquadFilter()
  bp.type = 'bandpass'
  bp.Q.value = 2
  bp.frequency.setValueAtTime(600, t)
  bp.frequency.exponentialRampToValueAtTime(3800, t + 0.35)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.12, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4)
  src.connect(bp).connect(g).connect(radioOut(ctx))
  src.start(t)
  src.stop(t + 0.45)
}

/** Loads public/radio/playlist.json (a JSON array of file names) if you've added one. */
export async function loadMixtape(signal) {
  try {
    const res = await fetch('/radio/playlist.json', { signal })
    if (!res.ok) return null
    const files = await res.json()
    return Array.isArray(files) && files.length ? { ...MIXTAPE, files } : null
  } catch {
    return null
  }
}
