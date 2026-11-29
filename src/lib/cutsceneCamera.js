// Camera for the arrival fights: eight shots per stop in the landmark's local frame (+z faces the road),
// mirrored left/right on every other stop so consecutive fights don't look alike, each shot gliding into the
// next. Pure (no React) so it is unit-tested; Player.jsx calls it every frame.
import * as THREE from 'three'
import { CUT, HERO_EYES, HERO_SPOT, VILLAIN_GAP } from '../features/story/cutscenes.js'
import { DASH } from './choreography.js'

const ease = (x) => {
  const t = THREE.MathUtils.clamp(x, 0, 1)
  return t * t * (3 - 2 * t)
}
const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]

const [HX, , HZ] = HERO_SPOT
const VZ = HZ - VILLAIN_GAP // the villain hovers between the hero and the landmark
const SIGN = new THREE.Vector3(0, 10, 0) // the neon name sign: where the final cliffhanger looks
const CHARGE_Z = HZ - DASH // where he powers up for the ultimate

/** The eight shots, each { from, to, look } (or an `orbit`) in landmark-local coordinates. */
export function shotsFor(scene) {
  const { h } = scene
  const boss = Boolean(scene.villain?.boss)
  const face = [HX, HERO_EYES - 0.03, HZ]
  return [
    // 0: over-the-shoulder wide from his left, the landmark ahead (title card on the left)
    { from: [HX - 4.4, 3.2, HZ + 7.2], to: [HX - 3.2, 2.9, HZ + 6], look: [0, 1.6 + h * 0.18, 0] },
    // 1: villain reveal, low beside the hero looking up at it (further back for the bigger final boss)
    boss
      ? { from: [HX + 3.6, 0.8, HZ + 2.2], to: [HX + 3.2, 1.1, HZ + 1.4], look: [0, 2.6, VZ] }
      : { from: [HX + 2.4, 0.9, HZ - 0.6], to: [HX + 2, 1.2, HZ - 1.2], look: [0, 1.7, VZ] },
    // 2: extreme close-up on the mask's eyes, the stare before the fight
    { from: add(face, [0.3, 0.05, -1.6]), to: add(face, [0.12, 0.02, -1.1]), look: face },
    // 3: villain attack, wide and low from his right so the whole pattern reads
    { from: [HX + 6.4, 1.6, HZ - 0.6], to: [HX + 5.8, 1.9, HZ - 1.6], look: [0, 1.8, (HZ + VZ) / 2 + 0.6] },
    // 4: special move, side tracking shot from his left as he goes in
    { from: [HX - 6.2, 1.5, HZ + 0.4], to: [HX - 5.4, 1.7, HZ - 1.4], look: [0, 1.4, HZ - 2.2] },
    // 5: ULTIMATE slow-motion close-up: a slow low orbit round his upper body as he powers up
    {
      orbit: { centre: [HX, 1.9, CHARGE_Z], r: 3.3, a0: -1.0, a1: 0.45, y0: 1.3, y1: 2.1 },
      look: [HX, 2.05, CHARGE_Z],
    },
    // 6: the strike itself: low wide from his right, framing him and the villain
    { from: [HX + 9, 1.3, HZ - 1.4], to: [HX + 9.8, 1.5, HZ - 0.6], look: [0, 3.3, VZ + 0.3] },
    // 7: aftermath, crane up and back (the look pans to the next stop: see cutsceneCamera)
    { from: [HX - 3, 2.8, HZ + 4.5], to: [HX - 5.5, 6.5, HZ + 8.5], look: [0, 1.4, HZ - 2.5] },
  ]
}

const STARTS = [...CUT.shots, CUT.duration]
/** Seconds each shot spends gliding in from where the previous one ended (instead of a hard cut). */
export const BLEND = 0.5

function toWorld(local, station, out) {
  const [x, y, z] = local
  const c = Math.cos(station.rotationY)
  const s = Math.sin(station.rotationY)
  return out.set(station.position.x + x * c + z * s, y, station.position.z - x * s + z * c)
}

const tmp = new THREE.Vector3()
const mirrorX = (v, m) => (m ? [-v[0], v[1], v[2]] : v)

/** Shot `i`'s camera position and look target (local coords) at time `t`. */
function shotPose(shots, i, t) {
  const shot = shots[i]
  const lin = THREE.MathUtils.clamp((t - STARTS[i]) / (STARTS[i + 1] - STARTS[i]), 0, 1)
  if (!shot.orbit) return { pos: lerp3(shot.from, shot.to, ease(lin)), look: shot.look }
  // Linear (not eased) progress keeps the slow-motion orbit gliding at a constant, dreamy pace.
  const o = shot.orbit
  const a = o.a0 + (o.a1 - o.a0) * lin
  return {
    pos: [o.centre[0] + Math.sin(a) * o.r, o.y0 + (o.y1 - o.y0) * lin, o.centre[2] - Math.cos(a) * o.r],
    look: shot.look,
  }
}

/**
 * Writes the camera position and look-at target for time `t` (seconds into the cutscene). Each shot glides
 * in from where the previous one ended over its first BLEND seconds. Odd-numbered stops are mirrored. In the
 * last shot the look pans from the fight to `next` (the next stop) or, after the final boss, to the sign.
 * Returns the shot index.
 */
export function cutsceneCamera(station, scene, t, outPos, outLook, next = null) {
  const shots = shotsFor(scene)
  const mirror = station.index % 2 === 1
  let i = 0
  while (i < shots.length - 1 && t >= STARTS[i + 1]) i++
  let { pos, look } = shotPose(shots, i, t)
  const into = (t - STARTS[i]) / Math.min(BLEND, (STARTS[i + 1] - STARTS[i]) * 0.5)
  if (i > 0 && into < 1) {
    const prev = shotPose(shots, i - 1, STARTS[i])
    const k = ease(into)
    pos = lerp3(prev.pos, pos, k)
    look = lerp3(prev.look, look, k)
  }
  toWorld(mirrorX(pos, mirror), station, outPos)
  toWorld(mirrorX(look, mirror), station, outLook)
  if (i === shots.length - 1) {
    const target = next ? tmp.copy(next.position).setY(3.5) : tmp.copy(SIGN)
    outLook.lerp(target, ease((t - STARTS[i] - 0.6) / 1.6))
  }
  return i
}

/** World transform for something placed at landmark-local coords (used to stand the hero at a stop). */
export const localToWorld = toWorld
