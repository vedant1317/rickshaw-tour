import { describe, expect, it } from 'vitest'
import { HEALTH, LANES, MAX_SPEED, PLAYER, ROAD_HALF, density, fare, honk, newRun, score, step } from './sim.js'

const DT = 1 / 60
const run = (s, input, seconds) => {
  const events = []
  for (let t = 0; t < seconds; t += DT) events.push(...step(s, input, DT))
  return events
}
const place = (s, car) => s.cars.push({ id: 999, passed: false, hit: false, tx: car.x, base: car.speed, ...car })

describe('highway rush', () => {
  it('accelerates to top speed, never stops dead, and scores by distance', () => {
    const s = newRun(1)
    s.cars = []
    run(s, { throttle: true }, 0.1)
    s.cars = [] // empty road for this check
    for (let i = 0; i < 60 * 20; i++) {
      s.cars = []
      s.potholes = []
      step(s, { throttle: true }, DT)
    }
    expect(s.speed).toBeGreaterThan(MAX_SPEED * 0.9)
    expect(s.speed).toBeLessThanOrEqual(MAX_SPEED + 0.01)
    for (let i = 0; i < 60 * 10; i++) {
      s.cars = []
      s.potholes = []
      step(s, { brake: true }, DT)
    }
    expect(s.speed).toBeGreaterThanOrEqual(4)
    expect(score(s)).toBeGreaterThan(300)
  })

  it('keeps the rickshaw on the road', () => {
    const s = newRun(2)
    for (let i = 0; i < 60 * 5; i++) {
      s.cars = []
      step(s, { steer: 1, throttle: true }, DT)
    }
    expect(Math.abs(s.x)).toBeLessThanOrEqual(ROAD_HALF - PLAYER.w / 2)
  })

  it('dents on a crash, grants a moment of grace, and ends the run after three', () => {
    const s = newRun(3)
    s.cars = []
    let crashes = 0
    for (let n = 0; n < HEALTH; n++) {
      s.invuln = 0
      s.cars = []
      place(s, { type: 'truck', x: s.x, z: 3, w: 2.5, l: 8, speed: 0 })
      const ev = step(s, {}, DT)
      crashes += ev.filter((e) => e.type === 'crash').length
      expect(step(s, {}, DT).some((e) => e.type === 'crash')).toBe(false) // grace period
    }
    expect(crashes).toBe(HEALTH)
    expect(s.over).toBe(true)
  })

  it('rewards close calls with a growing combo and boost', () => {
    const s = newRun(4)
    s.speed = 25
    s.cars = []
    place(s, { type: 'car', x: s.x + PLAYER.w / 2 + 0.9 + 0.3, z: 4, w: 1.8, l: 4.3, speed: 5 })
    const boost = s.boost
    let events = []
    for (let i = 0; i < 60; i++) {
      s.cars = s.cars.filter((c) => c.id === 999)
      events = events.concat(step(s, { throttle: true }, DT))
    }
    const close = events.find((e) => e.type === 'close')
    expect(close?.combo).toBe(1)
    expect(s.boost).toBeGreaterThan(boost)
  })

  it('makes traffic ahead in your lane move over when you honk', () => {
    const s = newRun(5)
    s.cars = []
    place(s, { type: 'taxi', x: LANES[1], z: 20, w: 1.7, l: 4, speed: 12 })
    s.x = LANES[1]
    expect(honk(s)).toBe(1)
    expect(s.cars[0].tx).not.toBe(LANES[1])
  })

  it('fills the road with more traffic the further you go, but always leaves a way through', () => {
    expect(density(0)).toBeLessThan(density(3000))
    const s = newRun(6)
    for (let i = 0; i < 60 * 90; i++) {
      step(s, { throttle: true, steer: Math.sin(i / 40) }, DT)
      s.health = HEALTH // keep the run alive for the whole check
      s.over = false
    }
    expect(s.dist).toBeGreaterThan(1500)
  })

  it('never spawns a vehicle into the last open lane', () => {
    const s = newRun(7)
    s.dist = 3000 // dense traffic, every vehicle type unlocked
    for (let i = 0; i < 400; i++) {
      s.cars = [0, 1, 2].map((l) => ({
        id: -l - 1,
        type: 'truck',
        x: LANES[l],
        tx: LANES[l],
        z: 150,
        w: 2.5,
        l: 8,
        speed: s.speed,
        base: s.speed,
        passed: false,
        hit: false,
      }))
      s.potholes = []
      step(s, { throttle: true }, DT)
      s.health = HEALTH
      const blocked = s.cars.filter((c) => c.id > 0 && Math.abs(c.z - 150) < 14 && c.x === LANES[3])
      expect(blocked).toEqual([])
    }
  })

  it('runs the meter like a Mumbai auto: ₹27 minimum, then by the kilometre', () => {
    expect(fare(0)).toBe(27)
    expect(fare(1500)).toBe(27)
    expect(fare(1600)).toBe(29)
    expect(fare(2500)).toBe(45)
    expect(fare(10_000)).toBe(180)
  })
})
