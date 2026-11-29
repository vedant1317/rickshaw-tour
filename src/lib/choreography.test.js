import { describe, expect, it } from 'vitest'
import { ARM_GUARD, BARRAGE, DASH, FLIGHT, JUMP_H, MOVES, fight } from './choreography.js'
import { CUT, SCENES, VILLAIN_GAP } from '../features/story/cutscenes.js'
import { CHAPTERS } from '../features/story/chapters.js'

const times = Array.from({ length: Math.ceil(CUT.duration * 24) + 1 }, (_, i) => i / 24)
const allMoves = MOVES.attacks.flatMap((attack) =>
  MOVES.specials.flatMap((special) => MOVES.ultimates.map((ultimate) => ({ attack, special, ultimate }))),
)

describe('every stop gets its own fight', () => {
  it('uses a different move combination at every stop, and neighbours never repeat an attack or ultimate', () => {
    const combos = CHAPTERS.map((c) => SCENES[c.id].moves)
    expect(new Set(combos.map((m) => `${m.attack}/${m.special}/${m.ultimate}`)).size).toBe(combos.length)
    combos.forEach((m, i) => {
      expect(MOVES.attacks).toContain(m.attack)
      expect(MOVES.specials).toContain(m.special)
      expect(MOVES.ultimates).toContain(m.ultimate)
      if (i > 0) {
        expect(m.attack).not.toBe(combos[i - 1].attack)
        expect(m.ultimate).not.toBe(combos[i - 1].ultimate)
      }
    })
  })
})

describe('choreography, for every combination of moves', () => {
  it('starts idle, ends on the ground with the ball back in hand, and holds that pose afterwards', () => {
    for (const m of allMoves) {
      const start = fight(0, m).hero
      expect(start.z).toBe(0)
      expect(start.ballInHand).toBe(true)
      const end = fight(CUT.duration, m).hero
      expect(end.y).toBe(0)
      expect(end.visible).toBe(true)
      expect(end.ballInHand).toBe(true)
      expect(fight(-1, m)).toEqual(fight(CUT.duration, m))
    }
  })

  it('never goes underground, never flies off, and never stands inside the villain', () => {
    for (const m of allMoves)
      for (const t of times) {
        const { hero, villain } = fight(t, m)
        expect(hero.y, `${JSON.stringify(m)} t=${t}`).toBeGreaterThanOrEqual(0)
        expect(hero.y).toBeLessThanOrEqual(JUMP_H + 1e-9)
        if (hero.visible && villain.visible && villain.explode === 0) {
          const d = Math.hypot(hero.x, hero.z - (VILLAIN_GAP + villain.dz))
          expect(d, `${JSON.stringify(m)} t=${t}`).toBeGreaterThan(0.85)
        }
      }
  })

  it('powers up in the slow-motion close-up: still, glowing, eyes lit', () => {
    for (const m of allMoves) {
      const mid = fight((CUT.charge[0] + CUT.charge[1]) / 2, m).hero
      expect(mid.z).toBe(DASH)
      expect(mid.y).toBe(0)
      expect(fight(CUT.charge[1] - 0.05, m).hero.aura).toBeGreaterThan(0.9)
      expect(fight(CUT.charge[1] - 0.05, m).hero.eyes).toBeGreaterThan(0.9)
    }
  })

  it('lands the special on the villain and shatters it on the ultimate', () => {
    for (const m of allMoves) {
      expect(fight(CUT.specialHit + 0.05, m).villain.shake).toBeGreaterThan(0.5)
      expect(fight(CUT.special[0] + 0.7, m).fx.ball).not.toBeNull()
      expect(fight(CUT.explode + 0.5, m).villain.explode).toBeGreaterThan(0)
      expect(fight(CUT.duration, m).villain.visible).toBe(false)
    }
  })
})

describe('villain attacks', () => {
  const base = { special: 'kick', ultimate: 'slam' }
  it('barrage: three shots, each blocked with the guard up and sparks', () => {
    for (const f of BARRAGE) {
      const mid = fight(f + FLIGHT / 2, { ...base, attack: 'barrage' })
      expect(mid.fx.shots.length).toBe(1)
      expect(mid.hero.armSword).toBeCloseTo(ARM_GUARD, 1)
      expect(fight(f + FLIGHT + 0.05, { ...base, attack: 'barrage' }).fx.sparks).toBeGreaterThanOrEqual(0)
    }
  })
  it('beam, rain, charge and shockwave each do their own thing', () => {
    expect(fight(4.9, { ...base, attack: 'beam' }).fx.beam).not.toBeNull()
    expect(fight(4.5, { ...base, attack: 'rain' }).fx.drops.length).toBeGreaterThan(0)
    expect(Math.abs(fight(4.4, { ...base, attack: 'rain' }).hero.x)).toBeGreaterThan(0.5) // dodging
    expect(fight(4.65, { ...base, attack: 'charge' }).villain.dz).toBeLessThan(-1.5) // rammed in
    expect(fight(4.8, { ...base, attack: 'shockwave' }).fx.shock).toBeGreaterThan(0)
    expect(fight(4.82, { ...base, attack: 'shockwave' }).hero.y).toBeGreaterThan(1) // jumped it
  })
})
