import { describe, expect, it } from 'vitest'
import { DASH, JUMP_H, LUNGE, heroPose, villainState } from './choreography.js'
import { CUT, VILLAIN_GAP } from '../features/story/cutscenes.js'

const times = Array.from({ length: Math.ceil(CUT.duration * 24) + 1 }, (_, i) => i / 24)

describe('hero choreography', () => {
  it('starts idle with the ball in hand and ends landed, ball back in hand', () => {
    const start = heroPose(0)
    expect(start.z).toBe(0)
    expect(start.y).toBe(0)
    expect(start.ballInHand).toBe(true)
    const end = heroPose(CUT.duration)
    expect(end.y).toBe(0)
    expect(end.z).toBeCloseTo(LUNGE)
    expect(end.ballInHand).toBe(true)
    expect(heroPose(-1)).toEqual(end) // after the fight (panel open) he holds the end pose
  })

  it('never moves backwards, never goes underground and never reaches the villain', () => {
    let lastZ = 0
    for (const t of times) {
      const p = heroPose(t)
      expect(p.z).toBeGreaterThanOrEqual(lastZ - 1e-9)
      expect(p.y).toBeGreaterThanOrEqual(0)
      expect(p.y).toBeLessThanOrEqual(JUMP_H + 1e-9)
      expect(p.z).toBeLessThan(VILLAIN_GAP - 0.8)
      lastZ = p.z
    }
  })

  it('kicks the ball during the special and swings the sword during the ultimate', () => {
    const dash = heroPose((CUT.dash[0] + CUT.dash[1]) / 2)
    expect(dash.z).toBeGreaterThan(0)
    expect(dash.z).toBeLessThan(DASH)
    expect(heroPose(CUT.ballFly[0] + 0.1).ballInHand).toBe(false)
    expect(heroPose(CUT.ballFly[0] + 0.1).ballFly).toBeGreaterThan(0)
    const air = heroPose(CUT.jump[1] - 0.01)
    expect(air.y).toBeGreaterThan(JUMP_H * 0.9)
    expect(air.armSword).toBeLessThan(-2) // overhead
    expect(heroPose(CUT.slash[1] - 0.01).armSword).toBeGreaterThan(0) // swung through
    expect(heroPose((CUT.aura[0] + CUT.aura[1]) / 2).glow).toBeGreaterThan(0.9)
  })
})

describe('villain choreography', () => {
  it('is hidden before it rises and after it shatters, and flinches when hit', () => {
    expect(villainState(0).visible).toBe(false)
    expect(villainState(CUT.villainIn[1]).visible).toBe(true)
    expect(villainState(CUT.hit + 0.05).shake).toBeGreaterThan(0.5)
    expect(villainState(CUT.explode + 0.5).visible).toBe(true)
    expect(villainState(CUT.explode + 0.5).explode).toBeGreaterThan(0)
    expect(villainState(CUT.duration).visible).toBe(false)
    expect(villainState(-1).visible).toBe(false)
  })
})
