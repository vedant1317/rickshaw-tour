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
