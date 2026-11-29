import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import {
  HOBBY_SPOTS,
  ISLAND_R,
  ROAD_HALF_W,
  ROAD_SAMPLES,
  NEAR_R,
  STATIONS,
  START,
  loopDelta,
  nearestRoadU,
  nearestStationId,
  resolveCollisions,
  roadCurve,
} from './layout.js'
import { CHAPTERS } from '../features/story/chapters.js'

describe('loopDelta', () => {
  it('takes the short way round the loop', () => {
    expect(loopDelta(0.1, 0.3)).toBeCloseTo(0.2)
    expect(loopDelta(0.95, 0.05)).toBeCloseTo(0.1)
    expect(loopDelta(0.05, 0.95)).toBeCloseTo(-0.1)
  })
})

describe('road + stations', () => {
  it('finds a point it sampled on the road', () => {
    const p = roadCurve.getPointAt(0.37)
    expect(nearestRoadU(p)).toBeCloseTo(0.37, 2)
  })

  it('places one landmark per chapter, on the island, in story order around the loop', () => {
    expect(STATIONS.map((s) => s.id)).toEqual(CHAPTERS.map((c) => c.id))
    for (const s of STATIONS) expect(Math.hypot(s.position.x, s.position.z)).toBeLessThan(ISLAND_R - s.radius)
    const deltas = STATIONS.map((s, i) => loopDelta(s.u, STATIONS[(i + 1) % STATIONS.length].u))
    for (const d of deltas) expect(Math.sign(d)).toBe(Math.sign(deltas[0]))
  })

  it('keeps landmarks from overlapping each other', () => {
    for (const a of STATIONS)
      for (const b of STATIONS)
        if (a !== b) expect(a.position.distanceTo(b.position)).toBeGreaterThan(a.radius + b.radius + 4)
  })

  it('reports the first landmark as near at the spawn point', () => {
    expect(nearestStationId(START.position)).toBe('hello')
    expect(nearestStationId(new THREE.Vector3(0, 0, 0))).toBe(null)
    expect(NEAR_R).toBeGreaterThan(0)
  })
})

describe('resolveCollisions', () => {
  it('pushes the rickshaw out of a landmark and keeps it on the island', () => {
    const s = STATIONS[3]
    const p = resolveCollisions(s.position.clone().add(new THREE.Vector3(0.3, 0, 0)))
    expect(Math.hypot(p.x - s.position.x, p.z - s.position.z)).toBeGreaterThanOrEqual(s.radius + 1.39)
    const far = resolveCollisions(new THREE.Vector3(500, 0, 0))
    expect(Math.hypot(far.x, far.z)).toBeLessThanOrEqual(ISLAND_R + 2.5 + 1e-9)
  })
})

describe('hobby corners', () => {
  const spots = Object.entries(HOBBY_SPOTS)
  it('sit on the island, clear of the road, the hill, landmarks and each other', () => {
    for (const [id, h] of spots) {
      const r = Math.hypot(h.position.x, h.position.z)
      expect(r + h.radius, id).toBeLessThan(ISLAND_R)
      expect(r - h.radius, id).toBeGreaterThan(15)
      const roadGap = Math.min(...ROAD_SAMPLES.map((p) => Math.hypot(p.x - h.position.x, p.z - h.position.z)))
      expect(roadGap, id).toBeGreaterThan(h.radius + ROAD_HALF_W + 1)
      for (const s of STATIONS)
        expect(s.position.distanceTo(h.position), `${id}/${s.id}`).toBeGreaterThan(s.radius + h.radius + 2)
      for (const [other, o] of spots)
        if (other !== id) expect(o.position.distanceTo(h.position)).toBeGreaterThan(o.radius + h.radius + 2)
    }
  })
})
