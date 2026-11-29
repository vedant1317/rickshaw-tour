// Camera for the arrival fights: six shots per stop in the landmark's local frame (+z faces the road).
// Pure (no React) so it is unit-tested; Player.jsx feeds it time quantized to 12 fps ("on twos").
import * as THREE from 'three'
import { CUT, HERO_EYES, HERO_SPOT, VILLAIN_GAP } from '../features/story/cutscenes.js'

const ease = (x) => {
  const t = THREE.MathUtils.clamp(x, 0, 1)
  return t * t * (3 - 2 * t)
}
const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]

const [HX, , HZ] = HERO_SPOT
const VZ = HZ - VILLAIN_GAP // the villain hovers between the hero and the landmark
const SIGN = new THREE.Vector3(0, 10, 0) // the neon name sign: where the final cliffhanger looks

/** The six shots, each { from, to, look } in landmark-local coordinates. */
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
    // 3: special move, side tracking shot as he dashes in and kicks
    { from: [HX - 5.8, 1.4, HZ + 0.6], to: [HX - 5.2, 1.5, HZ - 1.2], look: [0, 1.1, HZ - 2.2] },
    // 4: ultimate, low wide angle looking up at the jump and slam
    { from: [HX + 5.2, 0.7, HZ + 1.2], to: [HX + 6.2, 0.9, HZ + 2.4], look: [0, 2.4, HZ - 2.6] },
    // 5: aftermath, crane up and back (the look pans to the next stop: see cutsceneCamera)
    { from: [HX - 3, 2.8, HZ + 4.5], to: [HX - 5.5, 6.5, HZ + 8.5], look: [0, 1.4, HZ - 2.5] },
  ]
}

const STARTS = [...CUT.shots, CUT.duration]

function toWorld(local, station, out) {
  const [x, y, z] = local
  const c = Math.cos(station.rotationY)
  const s = Math.sin(station.rotationY)
  return out.set(station.position.x + x * c + z * s, y, station.position.z - x * s + z * c)
}

const tmp = new THREE.Vector3()

/**
 * Writes the camera position and look-at target for time `t` (seconds into the cutscene). In the last
 * shot the look pans from the battle to `next` (the next stop) or, after the final boss, to the sign.
 * Returns the shot index.
 */
export function cutsceneCamera(station, scene, t, outPos, outLook, next = null) {
  const shots = shotsFor(scene)
  let i = 0
  while (i < shots.length - 1 && t >= STARTS[i + 1]) i++
  const k = ease((t - STARTS[i]) / (STARTS[i + 1] - STARTS[i]))
  toWorld(lerp3(shots[i].from, shots[i].to, k), station, outPos)
  toWorld(shots[i].look, station, outLook)
  if (i === shots.length - 1) {
    const target = next ? tmp.copy(next.position).setY(3.5) : tmp.copy(SIGN)
    outLook.lerp(target, ease((t - STARTS[i] - 0.6) / 1.6))
  }
  return i
}

/** World transform for something placed at landmark-local coords (used to stand the hero at a stop). */
export const localToWorld = toWorld
