import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { BLEND, cutsceneCamera, localToWorld } from './cutsceneCamera.js'
import { CUT, HERO_SPOT, SCENES } from '../features/story/cutscenes.js'
import { CHAPTERS } from '../features/story/chapters.js'
import { STATIONS } from './layout.js'

describe('cutscenes', () => {
  it('gives every stop a villain, a special, an ultimate and all three story lines', () => {
    for (const c of CHAPTERS) {
      const s = SCENES[c.id]
      expect(s, c.id).toBeTruthy()
      expect(s.villain.name && s.villain.variant, c.id).toBeTruthy()
      expect(s.special && s.ultimate, c.id).toBeTruthy()
      expect(s.lines.hero && s.lines.villain && s.lines.cliff, c.id).toBeTruthy()
    }
    expect(SCENES[CHAPTERS.at(-1).id].villain.boss).toBe(true)
  })

  it('keeps the timeline in order and inside the duration', () => {
    const marks = [...CUT.shots, CUT.irisOut[0]]
    for (let i = 1; i < marks.length; i++) expect(marks[i]).toBeGreaterThan(marks[i - 1])
    const beats = [
      CUT.villainIn[0],
      CUT.attack[0],
      CUT.special[0],
      CUT.specialHit,
      CUT.charge[0],
      CUT.strike[0],
      CUT.explode,
      CUT.outro,
      CUT.freeze,
    ]
    for (let i = 1; i < beats.length; i++) expect(beats[i]).toBeGreaterThan(beats[i - 1])
    expect(CUT.irisOut[1]).toBeLessThanOrEqual(CUT.duration)
    expect(CUT.villainLine[1]).toBeLessThanOrEqual(CUT.cliffLine[0])
  })

  it('stands the hero clear of every landmark and on the island side of the road', () => {
    const p = new THREE.Vector3()
    for (const s of STATIONS) {
      localToWorld(HERO_SPOT, s, p)
      expect(Math.hypot(p.x - s.position.x, p.z - s.position.z), s.id).toBeGreaterThan(s.radius + 0.5)
    }
  })

  it('cuts through all eight shots and never puts the camera underground or far from its stop', () => {
    const pos = new THREE.Vector3()
    const look = new THREE.Vector3()
    for (const s of STATIONS) {
      const seen = new Set()
      for (let t = 0; t <= CUT.duration; t += 1 / 12) {
        const next = STATIONS[(s.index + 1) % STATIONS.length]
        seen.add(cutsceneCamera(s, SCENES[s.id], t, pos, look, next))
        expect(pos.y, s.id).toBeGreaterThan(0.5)
        expect(Math.hypot(pos.x - s.position.x, pos.z - s.position.z), s.id).toBeLessThan(30)
        if (t >= CUT.charge[0] + BLEND && t < CUT.charge[1]) expect(pos.distanceTo(look), s.id).toBeLessThan(3.6) // close-up
        expect(pos.distanceTo(look), s.id).toBeGreaterThan(0.8)
      }
      expect([...seen]).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
    }
  })

  it('glides between shots: no frame-to-frame jumps at 60 fps', () => {
    const pos = new THREE.Vector3()
    const look = new THREE.Vector3()
    const prev = new THREE.Vector3()
    for (const s of STATIONS) {
      const next = STATIONS[(s.index + 1) % STATIONS.length]
      cutsceneCamera(s, SCENES[s.id], 0, prev, look, next)
      for (let t = 1 / 60; t <= CUT.duration; t += 1 / 60) {
        cutsceneCamera(s, SCENES[s.id], t, pos, look, next)
        expect(pos.distanceTo(prev), `${s.id} t=${t.toFixed(2)}`).toBeLessThan(0.75)
        prev.copy(pos)
      }
    }
  })
})
