// World layout: the island, the loop road and where every chapter's landmark sits.
// Pure geometry (no React) so it can be unit-tested and shared by the 3D scene and the minimap.
import * as THREE from 'three'
import { CHAPTERS } from '../features/story/chapters.js'

export const ISLAND_R = 72
export const ROAD_HALF_W = 3.2
export const NEAR_R = 13 // how close the rickshaw must be to "arrive" at a landmark

const CTRL_POINTS = 24
export const roadRadius = (a) => 48 + 4 * Math.sin(3 * a + 0.6)

const polar = (a, r, y = 0) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)

export const roadCurve = new THREE.CatmullRomCurve3(
  Array.from({ length: CTRL_POINTS }, (_, i) => {
    const a = (i / CTRL_POINTS) * Math.PI * 2
    return polar(a, roadRadius(a))
  }),
  true,
  'centripetal',
)

export const ROAD_LENGTH = roadCurve.getLength()
export const ROAD_SAMPLES = roadCurve.getSpacedPoints(720).slice(0, -1) // closed loop: drop duplicate end

/** Nearest normalized position (0..1) on the road loop to a world point. */
export function nearestRoadU(pos) {
  let best = 0
  let bestD = Infinity
  for (let i = 0; i < ROAD_SAMPLES.length; i++) {
    const p = ROAD_SAMPLES[i]
    const d = (p.x - pos.x) ** 2 + (p.z - pos.z) ** 2
    if (d < bestD) {
      bestD = d
      best = i
    }
  }
  return best / ROAD_SAMPLES.length
}

/** Signed shortest distance from u `from` to `to` around a loop of length 1, in (-0.5, 0.5]. */
export function loopDelta(from, to) {
  let d = (to - from) % 1
  if (d > 0.5) d -= 1
  if (d <= -0.5) d += 1
  return d
}

export const wrap01 = (u) => ((u % 1) + 1) % 1

/** Horizontal outward normal of the road at u (points away from island centre). */
export function roadNormal(u, target = new THREE.Vector3()) {
  const t = roadCurve.getTangentAt(wrap01(u))
  target.set(t.z, 0, -t.x).normalize()
  const p = roadCurve.getPointAt(wrap01(u))
  if (target.dot(p) < 0) target.negate()
  return target
}

// One landmark per chapter, spaced evenly around the loop starting at the front (+z, facing the intro camera).
// side: 'in' = towards the island centre, 'out' = towards the coast.
const STATION_META = {
  hello: { side: 'in', r: 5 },
  foundations: { side: 'in', r: 6 },
  community: { side: 'in', r: 6 },
  mahindra: { side: 'in', r: 5.5 },
  arcon: { side: 'in', r: 5 },
  nerve: { side: 'in', r: 5 },
  pathfinder: { side: 'out', r: 4 },
  pitlane: { side: 'in', r: 7 },
  toolbox: { side: 'in', r: 7 },
  afterhours: { side: 'in', r: 6.5 },
  contact: { side: 'in', r: 5 },
}

export const STATIONS = CHAPTERS.map((ch, i) => {
  const meta = STATION_META[ch.id]
  const angle = Math.PI / 2 + (i / CHAPTERS.length) * Math.PI * 2
  const roadPoint = polar(angle, roadRadius(angle))
  const u = nearestRoadU(roadPoint)
  const onRoad = roadCurve.getPointAt(u)
  const n = roadNormal(u)
  const offset = meta.side === 'in' ? -12 : 11
  const position = onRoad.clone().addScaledVector(n, offset)
  // Rotate so the landmark's local +z faces the road (and therefore the passing rickshaw).
  const toRoad = onRoad.clone().sub(position)
  const rotationY = Math.atan2(toRoad.x, toRoad.z)
  return { id: ch.id, index: i, u, position, rotationY, radius: meta.r }
})

export const START = (() => {
  const u = wrap01(STATIONS[0].u - 0.012)
  const t = roadCurve.getTangentAt(u)
  return { u, position: roadCurve.getPointAt(u), heading: Math.atan2(t.x, t.z) }
})()

// Hobby corners that sit between stops (not chapters, just scenery): halfway between stop `after`
// and the next one, `inset` units off the road on the given side.
function spotBetween(after, side, inset, radius) {
  const angle = Math.PI / 2 + ((after + 0.5) / CHAPTERS.length) * Math.PI * 2
  const u = nearestRoadU(polar(angle, roadRadius(angle)))
  const onRoad = roadCurve.getPointAt(u)
  const position = onRoad.clone().addScaledVector(roadNormal(u), side === 'in' ? -inset : inset)
  const toRoad = onRoad.clone().sub(position)
  return { position, rotationY: Math.atan2(toRoad.x, toRoad.z), radius }
}

export const HOBBY_SPOTS = {
  gym: spotBetween(0, 'out', 12, 5.5), // open-air beach gym
  cyberCafe: spotBetween(9, 'out', 12, 4.5), // gaming den by the sea
  ramen: spotBetween(2, 'in', 24, 4.5), // ramen stall under the sakura trees
  dock: spotBetween(4, 'out', 13, 5), // dockyard on the sunset coast: the next chapter's ship
}

/** Keep a point on the island and outside landmark/hill colliders. Mutates and returns `pos`. */
export function resolveCollisions(pos, playerR = 1.4) {
  const maxR = ISLAND_R + 2.5
  const d = Math.hypot(pos.x, pos.z)
  if (d > maxR) {
    pos.x *= maxR / d
    pos.z *= maxR / d
  }
  const circles = [
    { x: 0, z: 0, r: 15 },
    ...[...STATIONS, ...Object.values(HOBBY_SPOTS)].map((s) => ({ x: s.position.x, z: s.position.z, r: s.radius })),
  ]
  for (const c of circles) {
    const dx = pos.x - c.x
    const dz = pos.z - c.z
    const dist = Math.hypot(dx, dz)
    const min = c.r + playerR
    if (dist < min && dist > 1e-6) {
      pos.x = c.x + (dx / dist) * min
      pos.z = c.z + (dz / dist) * min
    }
  }
  return pos
}

/** Id of the nearest landmark within NEAR_R, or null. */
export function nearestStationId(pos) {
  let best = null
  let bestD = NEAR_R
  for (const s of STATIONS) {
    const d = Math.hypot(pos.x - s.position.x, pos.z - s.position.z) - s.radius
    if (d < bestD) {
      bestD = d
      best = s.id
    }
  }
  return best
}

/** Deterministic PRNG so decor placement is identical on every load. */
export function mulberry32(seed) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
