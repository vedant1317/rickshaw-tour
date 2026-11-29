// Fight choreography for the arrival cutscenes, as pure functions of time so it can be unit-tested.
// Hero frame: the hero starts at the origin facing +z; the villain hovers VILLAIN_GAP ahead.
import * as THREE from 'three'
import { CUT } from '../features/story/cutscenes.js'

const clamp01 = (x) => THREE.MathUtils.clamp(x, 0, 1)
const ease = (x) => {
  const t = clamp01(x)
  return t * t * (3 - 2 * t)
}
const easeOut = (x) => 1 - (1 - clamp01(x)) ** 2
const easeIn = (x) => clamp01(x) ** 2
/** Progress 0..1 through a [start, end] window. */
export const span = (t, [a, b]) => clamp01((t - a) / (b - a))
const within = (t, [a, b]) => t >= a && t < b

export const DASH = 1.6 // how far the special-move dash carries him
export const LUNGE = 2.2 // where the ultimate lands him
export const JUMP_H = 3.2
export const ARM_REST = 0.15
export const ARM_READY = -0.6
export const ARM_OVERHEAD = -2.9
export const ARM_FOLLOW = 0.5
export const ARM_END = -0.45

/**
 * Hero pose at time t (seconds into the cutscene). Negative t means "after the fight" (panel open).
 * Angles are radians: legs/arms rotate about x at the hip/shoulder (negative swings forward).
 */
export function heroPose(t) {
  if (t < 0) t = CUT.duration
  const p = {
    z: 0,
    y: 0,
    flip: 0,
    squash: 1,
    lean: 0,
    legL: 0,
    legR: 0,
    armSword: ARM_REST,
    armBall: 0,
    ballInHand: true,
    ballFly: -1,
    glow: 0,
    aura: 0,
    slash: -1,
    dust: -1,
  }

  // Special: dash in with running legs, then kick the ball at the villain.
  const dash = span(t, CUT.dash)
  p.z = ease(dash) * DASH
  if (within(t, CUT.dash)) {
    const stride = Math.sin(t * 26) * 0.9
    p.legL = stride
    p.legR = -stride
    p.armBall = -stride * 0.6
    p.lean = 0.25
  }
  if (within(t, [CUT.kick[0], CUT.kick[0] + 0.5]))
    p.legR = -1.4 * Math.sin(Math.PI * span(t, [CUT.kick[0], CUT.kick[0] + 0.5]))
  p.ballInHand = t < CUT.kick[0] - 0.02 || t >= CUT.land[1]
  if (within(t, CUT.ballFly)) p.ballFly = span(t, CUT.ballFly)

  // Ready stance after the hit, then the ultimate: jump + front flip with the sword overhead, slam down.
  if (t >= CUT.hit) p.armSword = THREE.MathUtils.lerp(ARM_REST, ARM_READY, ease((t - CUT.hit) / 0.4))
  const jump = span(t, CUT.jump)
  const slash = span(t, CUT.slash)
  if (t >= CUT.jump[0]) {
    p.z = DASH + (LUNGE - DASH) * ease(jump)
    p.armSword = THREE.MathUtils.lerp(ARM_READY, ARM_OVERHEAD, ease(jump * 1.6))
  }
  if (within(t, CUT.jump)) {
    p.y = JUMP_H * easeOut(jump)
    p.flip = -Math.PI * 2 * ease(span(t, [CUT.jump[0] + 0.05, CUT.jump[1] - 0.1]))
    p.legL = p.legR = -0.6 // tucked
  }
  if (within(t, CUT.slash)) {
    p.y = JUMP_H * (1 - easeIn(slash))
    p.armSword = THREE.MathUtils.lerp(ARM_OVERHEAD, ARM_FOLLOW, easeIn(slash))
  }
  if (t >= CUT.slash[1]) p.armSword = THREE.MathUtils.lerp(ARM_FOLLOW, ARM_END, ease((t - CUT.slash[1]) / 0.7))
  if (within(t, [CUT.slash[0] + 0.02, CUT.slash[1] + 0.45]))
    p.slash = span(t, [CUT.slash[0] + 0.02, CUT.slash[1] + 0.45])

  // Landing squash and dust.
  if (within(t, CUT.land)) {
    p.squash = 1 - 0.18 * Math.sin(Math.PI * span(t, CUT.land))
    p.dust = span(t, CUT.land)
  }

  // Aura and blade glow build through the ultimate and fade after.
  if (t >= CUT.aura[0]) {
    const up = ease((t - CUT.aura[0]) / 0.3)
    const down = 1 - ease((t - CUT.aura[1]) / 0.6)
    p.aura = up * clamp01(down)
    p.glow = p.aura
  }
  return p
}

/** Villain state at time t: rise in, hover, flinch when the ball hits, shatter on the slash. */
export function villainState(t) {
  if (t < 0) return { visible: false, appear: 0, shake: 0, explode: 0 }
  const appear = ease(span(t, CUT.villainIn))
  const shake = t >= CUT.hit && t < CUT.hit + 0.35 ? 1 - (t - CUT.hit) / 0.35 : 0
  const explode = t >= CUT.explode ? clamp01((t - CUT.explode) / 1.3) : 0
  return { visible: appear > 0 && explode < 1, appear, shake, explode }
}
