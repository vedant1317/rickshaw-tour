// All sound is synthesized with Web Audio: no audio files to download. Off until the visitor turns it on.
let ctx = null
let master = null
let engine = null

function init() {
  if (ctx) return
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  ctx = new AC()
  master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)

  // Two-stroke "putt-putt": a low sawtooth, amplitude-modulated by a fast LFO, through a lowpass.
  const osc = ctx.createOscillator()
  osc.type = 'sawtooth'
  osc.frequency.value = 48
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 380
  const amp = ctx.createGain()
  amp.gain.value = 0.03
  const lfo = ctx.createOscillator()
  lfo.frequency.value = 14
  const lfoDepth = ctx.createGain()
  lfoDepth.gain.value = 0.02
  lfo.connect(lfoDepth).connect(amp.gain)
  osc.connect(filter).connect(amp).connect(master)
  osc.start()
  lfo.start()
  engine = { osc, amp, lfo }
}

/** The shared AudioContext (created on first use; call from a user gesture). Used by the radio too. */
export function audioContext() {
  init()
  if (ctx && ctx.state === 'suspended') ctx.resume()
  return ctx
}

/** A deep two-tone ship horn (only when sound effects are on). */
export function shipHorn() {
  if (!ctx) return
  const t = ctx.currentTime
  for (const f of [98, 131]) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sawtooth'
    o.frequency.value = f
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 420
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.07, t + 0.15)
    g.gain.setValueAtTime(0.07, t + 1.4)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2)
    o.connect(lp).connect(g).connect(master)
    o.start(t)
    o.stop(t + 2.1)
  }
}

export function setSound(on) {
  if (on) init()
  if (!ctx) return
  if (ctx.state === 'suspended') ctx.resume()
  master.gain.setTargetAtTime(on ? 0.6 : 0, ctx.currentTime, 0.15)
}

let lastSpeed = -1
export function setEngineSpeed(speed) {
  if (!engine) return
  const s = Math.min(Math.abs(speed), 26)
  if (Math.abs(s - lastSpeed) < 0.4) return
  lastSpeed = s
  const t = ctx.currentTime
  engine.osc.frequency.setTargetAtTime(48 + s * 3.2, t, 0.1)
  engine.lfo.frequency.setTargetAtTime(14 + s * 0.9, t, 0.1)
  engine.amp.gain.setTargetAtTime(0.025 + s * 0.0035, t, 0.1)
}

function tone(freq, start, dur, type = 'sine', gain = 0.12) {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.value = freq
  g.gain.setValueAtTime(0, start)
  g.gain.linearRampToValueAtTime(gain, start + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  o.connect(g).connect(master)
  o.start(start)
  o.stop(start + dur + 0.05)
}

export function chime() {
  if (!ctx) return
  const t = ctx.currentTime
  tone(659.25, t, 0.5)
  tone(987.77, t + 0.09, 0.7)
}

export function horn() {
  if (!ctx) return
  const t = ctx.currentTime
  for (const offset of [0, 0.28]) {
    tone(415, t + offset, 0.2, 'square', 0.05)
    tone(523, t + offset, 0.2, 'square', 0.04)
  }
}

export function sting() {
  if (!ctx) return
  const t = ctx.currentTime
  tone(392, t, 0.18, 'triangle', 0.09)
  tone(587.33, t + 0.07, 0.22, 'triangle', 0.09)
  tone(783.99, t + 0.14, 0.5, 'triangle', 0.1)
}

/** A pitch-dropping thud for hits; `big` for the ultimate's explosion. */
export function impact(big = false) {
  if (!ctx) return
  const t = ctx.currentTime
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = 'sine'
  o.frequency.setValueAtTime(big ? 160 : 220, t)
  o.frequency.exponentialRampToValueAtTime(big ? 30 : 60, t + (big ? 0.6 : 0.25))
  g.gain.setValueAtTime(big ? 0.5 : 0.3, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + (big ? 0.7 : 0.3))
  o.connect(g).connect(master)
  o.start(t)
  o.stop(t + 0.8)
  if (big) tone(880, t + 0.02, 0.4, 'square', 0.03)
}

/** A short rising sweep for dashes and jumps. */
export function whoosh() {
  if (!ctx) return
  const t = ctx.currentTime
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = 'sawtooth'
  o.frequency.setValueAtTime(120, t)
  o.frequency.exponentialRampToValueAtTime(900, t + 0.25)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(0.04, t + 0.05)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3)
  o.connect(g).connect(master)
  o.start(t)
  o.stop(t + 0.35)
}

// ---------- fight sound effects (all synthesized; silent unless Sound is on) ----------
let noiseBuf = null
function noise() {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  return noiseBuf
}

/** Filtered noise burst; `f0`→`f1` sweeps the filter. */
function noiseHit(t, { type = 'bandpass', f0 = 1000, f1 = f0, q = 1, dur = 0.2, vol = 0.2 } = {}) {
  const src = ctx.createBufferSource()
  src.buffer = noise()
  const f = ctx.createBiquadFilter()
  f.type = type
  f.Q.value = q
  f.frequency.setValueAtTime(f0, t)
  f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur)
  const g = ctx.createGain()
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(f).connect(g).connect(master)
  src.start(t, Math.random() * 0.5)
  src.stop(t + dur + 0.05)
}

/** Oscillator pitch sweep. */
function sweep(t, { type = 'sine', f0, f1 = f0, dur = 0.3, vol = 0.1, attack = 0.005 } = {}) {
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(f0, t)
  o.frequency.exponentialRampToValueAtTime(f1, t + dur)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(vol, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(master)
  o.start(t)
  o.stop(t + dur + 0.05)
}

const now = () => (ctx ? ctx.currentTime : 0)

export const sfx = {
  /** Villain rises out of the ground. */
  rumble() {
    if (!ctx) return
    noiseHit(now(), { type: 'lowpass', f0: 90, f1: 420, dur: 0.9, vol: 0.35 })
    sweep(now(), { f0: 55, f1: 38, dur: 0.9, vol: 0.25 })
  },
  /** Villain charging an attack. */
  charge() {
    if (!ctx) return
    sweep(now(), { type: 'sawtooth', f0: 180, f1: 950, dur: 0.45, vol: 0.05, attack: 0.1 })
  },
  /** A villain shot. */
  zap() {
    if (!ctx) return
    sweep(now(), { type: 'square', f0: 1400, f1: 180, dur: 0.22, vol: 0.06 })
    noiseHit(now(), { f0: 3000, f1: 800, dur: 0.18, vol: 0.06 })
  },
  /** Shot blocked by the sword: metallic clang plus sparks. */
  clang() {
    if (!ctx) return
    const t = now()
    for (const [f, v] of [
      [523, 0.09],
      [1187, 0.06],
      [1893, 0.04],
      [2793, 0.03],
    ])
      sweep(t, { type: 'triangle', f0: f, f1: f * 0.98, dur: 0.45, vol: v })
    noiseHit(t, { type: 'highpass', f0: 4000, dur: 0.12, vol: 0.12 })
  },
  /** Running footsteps for the dash. */
  steps() {
    if (!ctx) return
    for (let i = 0; i < 4; i++) sweep(now() + i * 0.11, { f0: 110, f1: 50, dur: 0.07, vol: 0.18 })
  },
  /** Ball kicked: a thump and a rushing whoosh. */
  kick() {
    if (!ctx) return
    sweep(now(), { f0: 160, f1: 60, dur: 0.12, vol: 0.3 })
    noiseHit(now() + 0.03, { f0: 600, f1: 2600, dur: 0.35, vol: 0.12 })
  },
  /** Ultimate charging up: a rising arpeggio over a swelling tone. */
  powerUp() {
    if (!ctx) return
    const t = now()
    ;[523, 659, 784, 1047, 1319].forEach((f, i) =>
      sweep(t + i * 0.07, { type: 'triangle', f0: f, dur: 0.3, vol: 0.06 }),
    )
    sweep(t, { type: 'sawtooth', f0: 110, f1: 440, dur: 0.7, vol: 0.04, attack: 0.2 })
  },
  /** Sword swing through the air. */
  swing() {
    if (!ctx) return
    noiseHit(now(), { f0: 700, f1: 3200, q: 2, dur: 0.22, vol: 0.18 })
  },
  /** The blade connecting: a bright metallic "shing". */
  shing() {
    if (!ctx) return
    const t = now()
    sweep(t, { type: 'sine', f0: 2400, f1: 2350, dur: 0.7, vol: 0.06 })
    sweep(t, { type: 'sine', f0: 3600, f1: 3500, dur: 0.5, vol: 0.04 })
    noiseHit(t, { type: 'highpass', f0: 5000, dur: 0.15, vol: 0.1 })
  },
  /** Voxel debris raining down after the explosion. */
  debris() {
    if (!ctx) return
    for (let i = 0; i < 9; i++)
      noiseHit(now() + 0.1 + Math.random() * 0.7, { f0: 1500 + Math.random() * 3000, q: 4, dur: 0.05, vol: 0.08 })
  },
  /** Landing on the ground. */
  land() {
    if (!ctx) return
    sweep(now(), { f0: 95, f1: 40, dur: 0.3, vol: 0.4 })
    noiseHit(now(), { type: 'lowpass', f0: 500, f1: 120, dur: 0.3, vol: 0.15 })
  },
  /** Slow-motion heartbeat: a low double thump. */
  heartbeat() {
    if (!ctx) return
    sweep(now(), { f0: 70, f1: 45, dur: 0.18, vol: 0.45 })
    sweep(now() + 0.2, { f0: 62, f1: 40, dur: 0.22, vol: 0.32 })
  },
  /** The WASTED sting: a rising reversed swell that cuts into a deep boom and a long, low, detuned drone. */
  wasted() {
    if (!ctx) return
    const t = now()
    // reversed swell: noise and a pitch riser ramping UP into the hit
    const src = ctx.createBufferSource()
    src.buffer = noise()
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.setValueAtTime(300, t)
    f.frequency.exponentialRampToValueAtTime(2400, t + 0.42)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.42)
    g.gain.linearRampToValueAtTime(0, t + 0.45)
    src.connect(f).connect(g).connect(master)
    src.start(t)
    src.stop(t + 0.5)
    sweep(t, { type: 'sawtooth', f0: 90, f1: 520, dur: 0.44, vol: 0.04, attack: 0.4 })
    const hit = t + 0.45
    sweep(hit, { f0: 95, f1: 32, dur: 1.6, vol: 0.7 })
    noiseHit(hit, { type: 'lowpass', f0: 900, f1: 60, dur: 1.2, vol: 0.4 })
    // the drone underneath: two low saws a hair apart, through a closing lowpass
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(700, hit)
    lp.frequency.exponentialRampToValueAtTime(120, hit + 2.6)
    const dg = ctx.createGain()
    dg.gain.setValueAtTime(0.0001, hit)
    dg.gain.linearRampToValueAtTime(0.09, hit + 0.05)
    dg.gain.exponentialRampToValueAtTime(0.0001, hit + 2.8)
    lp.connect(dg).connect(master)
    for (const fr of [55, 55.7, 82.4]) {
      const o = ctx.createOscillator()
      o.type = 'sawtooth'
      o.frequency.value = fr
      o.connect(lp)
      o.start(hit)
      o.stop(hit + 2.9)
    }
  },
  /** Time slowing down: a deep descending swell. */
  timeStop() {
    if (!ctx) return
    sweep(now(), { type: 'sawtooth', f0: 420, f1: 60, dur: 1.1, vol: 0.05, attack: 0.05 })
    noiseHit(now(), { type: 'lowpass', f0: 3000, f1: 200, dur: 1.2, vol: 0.18 })
  },
  /** A sustained energy beam. */
  beam(dur = 0.85) {
    if (!ctx) return
    const t = now()
    for (const [f, type] of [
      [110, 'sawtooth'],
      [221, 'square'],
    ]) {
      const o = ctx.createOscillator()
      o.type = type
      o.frequency.value = f
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 18
      const depth = ctx.createGain()
      depth.gain.value = 9
      lfo.connect(depth).connect(o.frequency)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(0.05, t + 0.06)
      g.gain.setValueAtTime(0.05, t + dur - 0.1)
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      o.connect(g).connect(master)
      o.start(t)
      lfo.start(t)
      o.stop(t + dur + 0.05)
      lfo.stop(t + dur + 0.05)
    }
  },
  /** Heavy villain footfalls (the ram). */
  stomp() {
    if (!ctx) return
    for (let i = 0; i < 3; i++) sweep(now() + i * 0.12, { f0: 80, f1: 35, dur: 0.14, vol: 0.4 })
  },
  /** A falling meteor's whistle. */
  whistle() {
    if (!ctx) return
    sweep(now(), { type: 'sine', f0: 1800, f1: 500, dur: 0.33, vol: 0.05 })
  },
  /** Ground slam. */
  boom() {
    if (!ctx) return
    sweep(now(), { f0: 120, f1: 28, dur: 0.6, vol: 0.55 })
    noiseHit(now(), { type: 'lowpass', f0: 900, f1: 80, dur: 0.6, vol: 0.3 })
  },
  /** Teleport: a very fast rising zip. */
  zip() {
    if (!ctx) return
    sweep(now(), { type: 'square', f0: 300, f1: 4200, dur: 0.09, vol: 0.05 })
  },
  /**
   * The freeze-frame sting under TO BE CONTINUED: an original bass-and-guitar riff in the spirit of
   * 70s prog rock (not a copy of any song).
   */
  toBeContinued() {
    if (!ctx) return
    const t0 = now()
    const beat = 0.2
    const bassLine = [40, 40, 43, 45, 47, 45, 43, 38, 40]
    bassLine.forEach((m, i) => {
      const f = 440 * 2 ** ((m - 69) / 12)
      const o = ctx.createOscillator()
      o.type = 'sawtooth'
      o.frequency.value = f
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 600
      const g = ctx.createGain()
      const t = t0 + i * beat
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(0.14, t + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, t + beat * (i === bassLine.length - 1 ? 4 : 0.95))
      o.connect(lp).connect(g).connect(master)
      o.start(t)
      o.stop(t + beat * 4.2)
    })
    // Bright acoustic-style plucks on the off-beats.
    ;[
      [64, 67, 71],
      [62, 66, 69],
      [64, 67, 71],
      [59, 62, 66],
    ].forEach((chord, i) =>
      chord.forEach((m, j) =>
        sweep(t0 + beat / 2 + i * beat * 2 + j * 0.015, {
          type: 'triangle',
          f0: 440 * 2 ** ((m - 69) / 12),
          dur: 0.35,
          vol: 0.035,
        }),
      ),
    )
  },
}
