// Fight choreography for the arrival cutscenes, as one pure function of time so it can be unit-tested.
// Each stop combines a villain attack pattern, a special move and an ultimate (SCENES[id].moves), so no two
// fights play the same. Hero frame: the hero starts at the origin facing +z; the villain hovers G ahead.
import * as THREE from 'three'
import { CUT, VILLAIN_GAP as G } from '../features/story/cutscenes.js'

const clamp01 = (x) => THREE.MathUtils.clamp(x, 0, 1)
const lerp = THREE.MathUtils.lerp
const ease = (x) => {
  const t = clamp01(x)
  return t * t * (3 - 2 * t)
}
const easeOut = (x) => 1 - (1 - clamp01(x)) ** 2
const easeIn = (x) => clamp01(x) ** 2
/** Progress 0..1 through a [start, end] window. */
export const span = (t, [a, b]) => clamp01((t - a) / (b - a))
const within = (t, [a, b]) => t >= a && t < b
/** Eased interpolation through [time, value] keys. */
function keys(t, list) {
  if (t <= list[0][0]) return list[0][1]
  for (let i = 0; i < list.length - 1; i++) {
    const [t0, v0] = list[i]
    const [t1, v1] = list[i + 1]
    if (t < t1) return lerp(v0, v1, ease((t - t0) / (t1 - t0)))
  }
  return list[list.length - 1][1]
}

export const MOVES = {
  attacks: ['barrage', 'beam', 'rain', 'charge', 'shockwave'],
  specials: ['kick', 'volley', 'zigzag'],
  ultimates: ['slam', 'spin', 'blink', 'rising', 'thousand'],
}

export const DASH = 1.6 // where specials leave him, and where he powers up
export const JUMP_H = 3.2
export const KNOCK = 0.18
export const ARM_REST = 0.15
export const ARM_READY = -0.6
export const ARM_GUARD = -1.25
export const ARM_OVERHEAD = -2.9
export const ARM_FOLLOW = 0.5
export const ARM_END = -0.45
export const VILLAIN_Y = 1.5 // villain centre height

// ----- villain attack timing (all inside CUT.attack) -----
export const BARRAGE = [4.25, 4.65, 5.05]
export const FLIGHT = 0.3
export const BEAM = [4.45, 5.3]
export const RUSH = [4.3, 4.7] // charge: the villain rams in...
export const RECOIL = [4.7, 5.2] // ...is parried and bounces back
// Meteor rain: [time it lands, x it lands at]. Each lands where he was standing a beat earlier.
export const DROPS = [
  [4.4, 0],
  [4.62, -0.7],
  [4.84, 0.7],
  [5.06, -0.7],
  [5.28, 0.6],
]
const DROP_FALL = 0.35
const DODGE = [
  [4.15, 0],
  [4.38, -0.7],
  [4.6, 0.7],
  [4.82, -0.7],
  [5.04, 0.6],
  [5.4, 0],
]
export const SLAM_AT = 4.45 // shockwave: the villain slams the ground...
export const SHOCK = [4.45, 5.15] // ...a ring races out to radius 7...
export const HOP = [4.62, 5.02] // ...and he jumps it

/** Where each attack leaves him (z), so the special picks up from there. */
const ATTACK_END_Z = { barrage: -KNOCK * 3, beam: -0.6, rain: 0, charge: -0.5, shockwave: 0 }

// ----- ultimates: where each one leaves him -----
const BEHIND = G + 1.1 // blink/thousand end up past the villain with their back to it
export const END = {
  slam: { z: 2.2 },
  spin: { z: G - 1.1 },
  blink: { z: BEHIND },
  rising: { z: G - 1.2 },
  thousand: { z: BEHIND },
}
export const THOUSAND = [-1.2, 2.1, 0.3, -2.6, 1.3] // angles around the villain for each blink-cut

function guard(p, t) {
  p.armSword = lerp(ARM_REST, ARM_GUARD, ease((t - CUT.attack[0]) / 0.2))
  p.legL = 0.35
  p.legR = -0.35
  p.lean = -0.08
}

function attackPhase(p, fx, t, kind) {
  if (t < CUT.attack[0]) return
  const inside = within(t, CUT.attack)
  if (kind === 'barrage') {
    p.z = -KNOCK * BARRAGE.filter((f) => t >= f + FLIGHT).length
    if (inside) guard(p, t)
    BARRAGE.forEach((f) => {
      if (within(t, [f, f + FLIGHT])) {
        const k = span(t, [f, f + FLIGHT])
        fx.shots.push({ x: 0, y: VILLAIN_Y + Math.sin(Math.PI * k) * 0.35, z: lerp(G - 0.4, p.z + 0.55, k) })
      }
      if (within(t, [f + FLIGHT, f + FLIGHT + 0.25])) fx.sparks = span(t, [f + FLIGHT, f + FLIGHT + 0.25])
    })
  } else if (kind === 'beam') {
    p.z = -0.6 * ease(span(t, BEAM))
    if (inside) guard(p, t)
    if (within(t, BEAM)) {
      p.legL = 0.55
      p.legR = -0.55
      p.lean = -0.18
      fx.beam = { from: G - 0.5, to: p.z + 0.55, power: Math.sin(Math.PI * span(t, BEAM)) }
      fx.sparks = (t * 4) % 1 // continuous sparks while it pushes him back
    }
  } else if (kind === 'charge') {
    p.z = t >= RUSH[1] ? -0.5 * ease(span(t, [RUSH[1], RUSH[1] + 0.25])) : 0
    if (inside) guard(p, t)
    if (within(t, [RUSH[1], RUSH[1] + 0.3])) fx.sparks = span(t, [RUSH[1], RUSH[1] + 0.3])
  } else if (kind === 'rain') {
    p.x = keys(t, DODGE)
    if (inside) {
      p.armSword = ARM_READY
      if (Math.abs(keys(t + 0.02, DODGE) - p.x) > 0.002) {
        p.legL = 0.5
        p.legR = -0.3
      }
    }
    for (const [land, x] of DROPS) {
      if (within(t, [land - DROP_FALL, land]))
        fx.drops.push({ x, y: lerp(7, 0.2, easeIn(span(t, [land - DROP_FALL, land]))), z: 0 })
      if (within(t, [land, land + 0.3])) fx.puffs.push({ x, z: 0, k: span(t, [land, land + 0.3]) })
    }
  } else if (kind === 'shockwave') {
    if (inside) p.armSword = ARM_READY
    if (within(t, SHOCK)) fx.shock = span(t, SHOCK) * 7
    if (within(t, HOP)) {
      p.y = 1.6 * Math.sin(Math.PI * span(t, HOP))
      p.legL = p.legR = -0.7
    }
  }
}

const VILLAIN_AT = { x: 0, y: VILLAIN_Y, z: G }
function ballArc(from, to, k, lift = 0.6) {
  return {
    x: lerp(from.x, to.x, k),
    y: lerp(from.y, to.y, k) + Math.sin(Math.PI * k) * lift,
    z: lerp(from.z, to.z, k),
    spin: k * 14,
  }
}
function run(p, t) {
  const stride = Math.sin(t * 26) * 0.9
  p.legL = stride
  p.legR = -stride
  p.armBall = -stride * 0.6
  p.lean = 0.25
}
const FOOT = { x: -0.15, y: 0.3, z: DASH + 0.35 }

function specialPhase(p, fx, t, kind, z0) {
  const S = CUT.special[0]
  if (t < S) return
  const hit = CUT.specialHit
  if (kind === 'kick') {
    const dash = [S, S + 0.5]
    p.z = lerp(z0, DASH, ease(span(t, dash)))
    if (within(t, dash)) run(p, t)
    if (within(t, [S + 0.5, S + 0.85])) p.legR = -1.4 * Math.sin(Math.PI * span(t, [S + 0.5, S + 0.85]))
    if (within(t, [S + 0.55, hit])) fx.ball = ballArc(FOOT, VILLAIN_AT, span(t, [S + 0.55, hit]))
  } else if (kind === 'volley') {
    // Toss it up, leap, bicycle-kick it in mid-air.
    const runIn = [S, S + 0.3]
    const leap = [S + 0.3, S + 0.85]
    p.z = lerp(z0, DASH - 0.4, ease(span(t, runIn)))
    if (within(t, runIn)) run(p, t)
    if (within(t, leap)) {
      const k = span(t, leap)
      p.y = 1.9 * Math.sin(Math.PI * k)
      p.flip = Math.PI * 1.6 * ease(k) // backwards over the top
      p.legR = -1.6 * Math.sin(Math.PI * clamp01(k * 1.6))
      p.legL = 0.4
    }
    if (t >= leap[1]) p.z = lerp(DASH - 0.4, DASH, ease(span(t, [leap[1], hit + 0.4])))
    const top = { x: 0.1, y: 3.1, z: DASH - 0.2 }
    if (within(t, [S, S + 0.55]))
      fx.ball = ballArc({ x: 0.45, y: 0.85, z: z0 + 0.16 }, top, span(t, [S, S + 0.55]), 0.4)
    if (within(t, [S + 0.55, hit])) fx.ball = ballArc(top, VILLAIN_AT, span(t, [S + 0.55, hit]), 0.1)
  } else if (kind === 'zigzag') {
    const weave = [S, S + 0.55]
    const k = span(t, weave)
    p.z = lerp(z0, DASH, ease(k))
    if (within(t, weave)) {
      p.x = 0.9 * Math.sin(k * Math.PI * 3) * (1 - k)
      run(p, t)
      p.yaw = Math.cos(k * Math.PI * 3) * 0.5 * (1 - k) // body follows the weave
    }
    if (within(t, [S + 0.55, S + 0.85])) p.legR = -1.4 * Math.sin(Math.PI * span(t, [S + 0.55, S + 0.85]))
    if (within(t, [S + 0.6, hit])) fx.ball = ballArc(FOOT, VILLAIN_AT, span(t, [S + 0.6, hit]), 0.3)
  }
  if (t >= hit) {
    p.armSword = lerp(ARM_REST, ARM_READY, ease((t - hit) / 0.4))
    p.z = lerp(p.z, DASH, ease((t - hit) / 0.4))
  }
}

/** The slow-motion close-up: a stance held and built up, different for each ultimate. */
function chargePhase(p, t, kind) {
  if (t < CUT.charge[0]) return
  const k = span(t, CUT.charge)
  p.z = DASH
  p.x = 0
  p.yaw = 0
  p.aura = ease(k * 1.4)
  p.glow = p.aura
  p.eyes = ease((k - 0.25) * 2)
  if (kind === 'slam') {
    p.armSword = lerp(ARM_READY, ARM_OVERHEAD, ease(k))
    p.legL = 0.35
    p.legR = -0.35
    p.lean = -0.1 * k
  } else if (kind === 'spin') {
    p.armSword = lerp(ARM_READY, 0, ease(k))
    p.armSide = lerp(0, -1.35, ease(k)) // blade out to his side
    p.yaw = lerp(0, -0.7, ease(k)) // winding up
    p.legL = 0.3
    p.legR = -0.3
  } else if (kind === 'blink' || kind === 'thousand') {
    // Iaido: low crouch, blade held back, perfectly still.
    p.armSword = lerp(ARM_READY, 0.7, ease(k))
    p.squash = lerp(1, 0.88, ease(k))
    p.lean = 0.3 * ease(k)
    p.legL = 0.5
    p.legR = -0.6
  } else if (kind === 'rising') {
    p.armSword = lerp(ARM_READY, 0.95, ease(k)) // blade low behind
    p.squash = lerp(1, 0.9, ease(k))
    p.lean = 0.2 * ease(k)
    p.legL = 0.45
    p.legR = -0.45
  }
  p.squash *= 1 + Math.sin(t * 2.2) * 0.008 // slow breathing
}

function strikePhase(p, fx, t, kind) {
  const [S, E] = CUT.strike
  if (t < S) return
  const k = span(t, CUT.strike)
  p.aura = t < E ? 1 : clamp01(1 - (t - E) / 0.6)
  p.glow = p.aura
  p.eyes = p.aura
  if (t >= E) return
  if (kind === 'slam') {
    const up = [S, S + 0.4]
    const down = [S + 0.4, E]
    p.z = lerp(DASH, END.slam.z, ease(span(t, up)))
    if (within(t, up)) {
      p.y = JUMP_H * easeOut(span(t, up))
      p.flip = -Math.PI * 2 * ease(span(t, [S + 0.05, S + 0.35]))
      p.armSword = ARM_OVERHEAD
      p.legL = p.legR = -0.6
    } else {
      p.y = JUMP_H * (1 - easeIn(span(t, down)))
      p.armSword = lerp(ARM_OVERHEAD, ARM_FOLLOW, easeIn(span(t, down)))
    }
  } else if (kind === 'spin') {
    p.z = lerp(DASH, END.spin.z, ease(k))
    p.y = 0.8 * Math.sin(Math.PI * k)
    p.yaw = -0.7 + Math.PI * 4 * ease(k) // two full turns
    p.armSide = -1.35
    p.armSword = 0
  } else if (kind === 'blink') {
    // Gone in a flash, then standing past the villain with the cut already made.
    p.visible = !within(t, [S + 0.08, S + 0.22])
    if (t >= S + 0.22) {
      p.z = END.blink.z
      p.armSword = ARM_FOLLOW
      p.squash = 0.88
      p.lean = 0.3
    }
  } else if (kind === 'rising') {
    const dash = [S, S + 0.18]
    const up = [S + 0.18, S + 0.45]
    p.z = lerp(DASH, END.rising.z, ease(span(t, dash)))
    if (within(t, dash)) run(p, t)
    if (within(t, up)) {
      p.y = 2.6 * easeOut(span(t, up))
      p.armSword = lerp(0.95, ARM_OVERHEAD, easeOut(span(t, up)))
    } else if (t >= up[1]) {
      p.y = 2.6 * (1 - easeIn(span(t, [up[1], E])))
      p.armSword = ARM_OVERHEAD
    }
  } else if (kind === 'thousand') {
    const step = (E - S - 0.15) / THOUSAND.length
    const i = Math.floor((t - S) / step)
    if (i < THOUSAND.length) {
      // Each cut: appear on a point around the villain, facing it, then vanish.
      const a = THOUSAND[i]
      p.visible = (t - S) % step > step * 0.35
      p.x = Math.sin(a) * 1.7
      p.z = G + Math.cos(a) * 1.7
      p.yaw = Math.atan2(-p.x, G - p.z)
      p.armSword = ARM_FOLLOW
    } else {
      p.z = END.thousand.z
      p.armSword = ARM_FOLLOW
      p.squash = 0.88
      p.lean = 0.3
    }
  }
}

/** Slash effects for each ultimate (they linger a little past the strike). */
function strikeFx(fx, t, kind) {
  const [S, E] = CUT.strike
  if (kind === 'slam' && within(t, [S + 0.42, E + 0.15]))
    fx.slash = { type: 'crescent', k: span(t, [S + 0.42, E + 0.15]) }
  if (kind === 'rising' && within(t, [S + 0.2, E + 0.1]))
    fx.slash = { type: 'vcrescent', k: span(t, [S + 0.2, E + 0.1]) }
  if (kind === 'spin' && within(t, [S + 0.1, E + 0.1])) fx.ring = span(t, [S + 0.1, E + 0.1])
  if (kind === 'blink' && within(t, [S + 0.08, E + 0.2]))
    fx.lines.push({ angle: -0.25, k: span(t, [S + 0.08, E + 0.2]) })
  if (kind === 'thousand') {
    const step = (E - S - 0.15) / THOUSAND.length
    THOUSAND.forEach((a, j) => {
      const at = S + j * step + step * 0.35
      if (within(t, [at, E + 0.2])) fx.lines.push({ angle: a, k: span(t, [at, E + 0.2]) })
    })
  }
}

function afterPhase(p, fx, t, kind) {
  if (t < CUT.land[0]) return
  p.x = 0
  p.y = 0
  p.yaw = 0
  p.flip = 0
  p.visible = true
  p.armSide = 0
  p.z = END[kind].z
  if (kind === 'blink' || kind === 'thousand') {
    // Holds the follow-through while it bursts behind him, then stands and flicks the blade down.
    const rise = span(t, [CUT.land[0] + 0.2, CUT.land[1] + 0.3])
    p.squash = lerp(0.88, 1, ease(rise))
    p.lean = lerp(0.3, 0, ease(rise))
    p.armSword = lerp(ARM_FOLLOW, ARM_END, ease(rise))
  } else {
    const k = span(t, CUT.land)
    p.squash = 1 - 0.18 * Math.sin(Math.PI * k)
    p.armSword = lerp(ARM_FOLLOW, ARM_END, ease((t - CUT.land[0]) / 0.7))
    p.lean = 0
    if (within(t, CUT.land)) fx.dust = { k, z: p.z }
  }
  p.ballInHand = t >= CUT.land[1]
}

/**
 * Everything at time t (seconds into the cutscene) for a stop's `moves`. Negative t means "after the fight"
 * (panel open): he holds his end pose. Returns { hero, villain, fx }.
 * hero: x/y/z/yaw/visible plus limb angles (radians; negative swings forward); villain: visibility, rise,
 * flinch, shatter, lunge and displacement; fx: projectiles, beam, shockwave, sparks, ball, slashes, dust.
 */
export function fight(t, moves) {
  if (t < 0) t = CUT.duration
  const { attack, special, ultimate } = moves
  const p = {
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    visible: true,
    flip: 0,
    squash: 1,
    lean: 0,
    legL: 0,
    legR: 0,
    armSword: ARM_REST,
    armSide: 0,
    armBall: 0,
    ballInHand: true,
    glow: 0,
    aura: 0,
    eyes: 0,
  }
  const fx = {
    shots: [],
    drops: [],
    puffs: [],
    beam: null,
    shock: -1,
    sparks: -1,
    ball: null,
    slash: null,
    ring: -1,
    lines: [],
    dust: null,
  }
  attackPhase(p, fx, t, attack)
  specialPhase(p, fx, t, special, ATTACK_END_Z[attack])
  if (t >= CUT.special[0]) p.ballInHand = false
  chargePhase(p, t, ultimate)
  strikePhase(p, fx, t, ultimate)
  strikeFx(fx, t, ultimate)
  afterPhase(p, fx, t, ultimate)
  return { hero: p, villain: villainAt(t, moves), fx }
}

function villainAt(t, { attack, ultimate }) {
  const appear = ease(span(t, CUT.villainIn))
  const hitAt = (at) => (t >= at && t < at + 0.35 ? 1 - (t - at) / 0.35 : 0)
  let shake = hitAt(CUT.specialHit)
  const explode = t >= CUT.explode ? clamp01((t - CUT.explode) / 1.3) : 0
  let lean = 0
  let dz = 0
  let dy = 0
  if (attack === 'barrage')
    for (const f of BARRAGE)
      if (within(t, [f - 0.18, f + 0.14])) lean = Math.sin(Math.PI * span(t, [f - 0.18, f + 0.14]))
  if (attack === 'beam' && within(t, [BEAM[0] - 0.4, BEAM[1]]))
    lean = t < BEAM[0] ? -0.6 * span(t, [BEAM[0] - 0.4, BEAM[0]]) : 0.6
  if (attack === 'rain' && within(t, [4.05, 5.3])) lean = -0.7 * Math.sin(Math.PI * span(t, [4.05, 5.3]))
  if (attack === 'charge') {
    const rush = within(t, RUSH) ? easeIn(span(t, RUSH)) : within(t, RECOIL) ? 1 - easeOut(span(t, RECOIL)) : 0
    dz = -(G - 0.95) * rush
    if (within(t, RUSH)) lean = 0.7
    shake = Math.max(shake, hitAt(RUSH[1]))
  }
  if (attack === 'shockwave' && within(t, [SLAM_AT - 0.35, SLAM_AT + 0.2])) {
    const k = span(t, [SLAM_AT - 0.35, SLAM_AT + 0.2])
    dy = 1.2 * Math.sin(Math.PI * Math.min(1, k * 1.6)) // hops up...
    lean = k < 0.6 ? -0.4 : 0.6 // ...and slams down
  }
  if (ultimate === 'rising' && t >= CUT.strike[0] + 0.2)
    dy = 2.8 * easeOut(span(t, [CUT.strike[0] + 0.2, CUT.explode - 0.1])) // launched into the air
  if ((ultimate === 'blink' || ultimate === 'thousand') && within(t, [CUT.strike[0] + 0.2, CUT.explode])) shake = 0.4
  return { visible: appear > 0 && explode < 1, appear, shake, explode, lean, dz, dy }
}
