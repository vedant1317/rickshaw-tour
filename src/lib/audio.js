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
