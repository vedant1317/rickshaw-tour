// Highway Rush: an endless traffic-weaving run down a crowded Mumbai highway. This is the whole game
// minus the drawing: pure functions over plain objects, so it is unit-tested and the 3D scene only reads it.
//
// Frame of reference: a treadmill. The player's rickshaw stays at z = 0 and the world (traffic, potholes)
// slides past at the player's speed; +z is ahead and +x is the driver's left (the kerb side: India drives on
// the left, so the divider is on the right, at -x). Units are metres and seconds.

export const LANES = [-4.8, -1.6, 1.6, 4.8] // lane centres; four lanes, one direction (it's a divided highway)
export const ROAD_HALF = 6.4
export const PLAYER = { w: 1.35, l: 2.7 }
export const MAX_SPEED = 31 // m/s, ~110 km/h: an auto-rickshaw with ambitions
export const BOOST_SPEED = 41
export const HEALTH = 3
const ACCEL = 9
const BRAKE = 22
const DRAG = 3
const INVULN = 1.4 // seconds of grace after a crash
const NEAR = 0.75 // a pass with less side gap than this counts as a close call
const COMBO_TIME = 3.2 // seconds a combo survives without another close call
const SPAWN_AHEAD = [120, 190]
const DESPAWN_BEHIND = -30
const KM = 1000

/** Vehicle types: size, speed range (m/s), how often they change lanes (per second), spawn weight. */
export const TYPES = {
  taxi: { w: 1.7, l: 4.0, speed: [11, 17], weave: 0.04, weight: 5 },
  car: { w: 1.8, l: 4.3, speed: [13, 21], weave: 0.05, weight: 5 },
  bus: { w: 2.5, l: 10, speed: [8, 13], weave: 0.01, weight: 2 },
  truck: { w: 2.5, l: 8, speed: [7, 11], weave: 0.01, weight: 2.5 },
  rickshaw: { w: 1.4, l: 2.7, speed: [8, 13], weave: 0.12, weight: 4 },
  bike: { w: 0.7, l: 1.9, speed: [12, 20], weave: 0.25, weight: 3 },
  cow: { w: 1.0, l: 2.2, speed: [0, 0], weave: 0, weight: 0.6, from: 600 }, // standing in the lane, unbothered
  works: { w: 3.0, l: 2.4, speed: [0, 0], weave: 0, weight: 0.5, from: 1200 }, // road works: cones and a sign
}

/** Neighbourhoods called out as the kilometres go by. */
export const AREAS = [
  'Colaba',
  'Marine Drive',
  'Worli',
  'Bandra',
  'Santacruz',
  'Andheri',
  'Goregaon',
  'Malad',
  'Kandivali',
  'Borivali',
  'Dahisar',
  'Thane',
]

/** Small seeded PRNG (mulberry32) so runs and tests are reproducible. */
export function rng(seed = Date.now()) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function newRun(seed) {
  return {
    rand: rng(seed),
    t: 0,
    x: LANES[1], // starts in the second lane
    vx: 0,
    speed: 14,
    dist: 0,
    bonus: 0,
    combo: 0,
    comboLeft: 0,
    bestCombo: 0,
    closeCalls: 0,
    boost: 0.35,
    boosting: false,
    health: HEALTH,
    invuln: 0,
    honkCooldown: 0,
    over: false,
    cars: [],
    potholes: [],
    nextId: 1,
    nextKm: KM,
    events: [],
  }
}

export const score = (s) => Math.floor(s.dist) + s.bonus
/** Mumbai auto meter: ₹27 minimum for the first 1.5 km, then ₹18 a km, ticking over every 100 m. */
export const FARE = { base: 27, baseKm: 1.5, perKm: 18 }
export function fare(dist) {
  const km = Math.floor(dist / 100) / 10
  return km <= FARE.baseKm ? FARE.base : Math.round(FARE.base + (km - FARE.baseKm) * FARE.perKm)
}
export const kmh = (s) => Math.round(s.speed * 3.6)
/** How busy the road is: from a steady 9 vehicles up to 26 as the run goes on. */
export const density = (dist) => Math.min(26, 9 + Math.floor(dist / 220))

const overlapX = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2
const laneOf = (x) => LANES.reduce((best, l, i) => (Math.abs(l - x) < Math.abs(LANES[best] - x) ? i : best), 0)

/** Is there room for a vehicle of length `l` in lane `x` around `z` (ignoring `self`)? */
function laneFree(s, x, z, l, self = null) {
  return !s.cars.some((c) => c !== self && Math.abs(c.x - x) < 2 && Math.abs(c.z - z) < (c.l + l) / 2 + 6)
}

function pickType(s) {
  const pool = Object.entries(TYPES).filter(([, t]) => s.dist >= (t.from ?? 0))
  let r = s.rand() * pool.reduce((sum, [, t]) => sum + t.weight, 0)
  for (const [name, t] of pool) if ((r -= t.weight) <= 0) return name
  return pool[0][0]
}

function spawn(s) {
  const type = pickType(s)
  const T = TYPES[type]
  const z = SPAWN_AHEAD[0] + s.rand() * (SPAWN_AHEAD[1] - SPAWN_AHEAD[0])
  const lane = Math.floor(s.rand() * LANES.length)
  const x = LANES[lane]
  if (!laneFree(s, x, z, T.l)) return
  // Never wall off the road: at most three lanes may be taken around the same spot.
  const near = new Set(s.cars.filter((c) => Math.abs(c.z - z) < 14).map((c) => laneOf(c.x)))
  near.add(lane)
  if (near.size > 3) return
  const speed = T.speed[0] + s.rand() * (T.speed[1] - T.speed[0])
  s.cars.push({ id: s.nextId++, type, x, tx: x, z, w: T.w, l: T.l, speed, base: speed, passed: false, hit: false })
  if (s.rand() < 0.12 && s.dist > 200) {
    // a pothole somewhere nearby: no damage, but it bites into your speed
    const px = LANES[Math.floor(s.rand() * LANES.length)] + (s.rand() - 0.5) * 1.4
    s.potholes.push({ x: px, z: z + 25 + s.rand() * 30, hit: false })
  }
}

/** Traffic AI: keep a gap to whoever is ahead, sometimes weave, and get out of the way when honked at. */
function drive(s, c, dt) {
  const T = TYPES[c.type]
  if (c.base > 0) {
    const ahead = s.cars
      .filter((o) => o !== c && o.z > c.z && Math.abs(o.x - c.x) < (o.w + c.w) / 2 + 0.3)
      .sort((a, b) => a.z - b.z)[0]
    const gap = ahead ? ahead.z - c.z - (ahead.l + c.l) / 2 : Infinity
    const want = gap < 6 ? Math.min(c.base, ahead.speed) * Math.max(0, gap / 6) : c.base
    c.speed += (want - c.speed) * Math.min(1, dt * 2)
    if (c.tx === c.x && s.rand() < T.weave * dt) changeLane(s, c, s.rand() < 0.5 ? -1 : 1)
  }
  if (c.tx !== c.x) {
    const step = (c.type === 'bike' ? 3 : 2) * dt
    c.x = Math.abs(c.tx - c.x) <= step ? c.tx : c.x + Math.sign(c.tx - c.x) * step
  }
  c.z += (c.speed - s.speed) * dt
}

function changeLane(s, c, dir) {
  const lane = laneOf(c.x) + dir
  if (lane < 0 || lane >= LANES.length) return false
  if (!laneFree(s, LANES[lane], c.z, c.l, c)) return false
  // never cut straight into the player
  if (Math.abs(c.z) < (c.l + PLAYER.l) / 2 + 2 && Math.abs(LANES[lane] - s.x) < (c.w + PLAYER.w) / 2 + 0.4) return false
  c.tx = LANES[lane]
  return true
}

/** Horn: vehicles just ahead in your lane try to move over (cows and road works don't care). */
export function honk(s) {
  if (s.over || s.honkCooldown > 0) return 0
  s.honkCooldown = 0.6
  let moved = 0
  for (const c of s.cars) {
    if (c.base === 0 || c.z < 0 || c.z > 45 || Math.abs(c.x - s.x) > 1.9) continue
    const away = c.x >= s.x ? 1 : -1
    if (changeLane(s, c, away) || changeLane(s, c, -away)) moved++
  }
  s.events.push({ type: 'honk', moved })
  return moved
}

/**
 * Advances the run by `dt` seconds. `input`: { steer: -1..1 (+ is left), throttle: bool, brake: bool,
 * boost: bool }. Returns the events of this step ({ type: 'crash' | 'close' | 'pothole' | 'km' | 'over' … }).
 */
export function step(s, input, dt) {
  s.events = []
  if (s.over) {
    s.speed = Math.max(0, s.speed - BRAKE * dt)
    return s.events
  }
  s.t += dt
  s.invuln = Math.max(0, s.invuln - dt)
  s.honkCooldown = Math.max(0, s.honkCooldown - dt)

  // Speed: throttle, brake, coast; boost burns the meter for a higher top speed.
  s.boosting = Boolean(input.boost) && s.boost > 0 && !input.brake
  if (s.boosting) s.boost = Math.max(0, s.boost - 0.32 * dt)
  const top = s.boosting ? BOOST_SPEED : MAX_SPEED
  if (input.brake) s.speed -= BRAKE * dt
  else if (s.speed > top)
    s.speed += (top - s.speed) * Math.min(1, dt * 2) // easing down after a boost
  else if (input.throttle || s.boosting)
    s.speed = Math.min(top, s.speed + (s.boosting ? ACCEL * 1.8 : ACCEL) * dt * (1 - s.speed / (top * 1.08)))
  else s.speed -= DRAG * dt
  s.speed = Math.max(4, s.speed) // the meter's running: you never fully stop

  // Steering: a rickshaw turns sharper at speed but never instantly.
  const want = (input.steer || 0) * (3.2 + s.speed * 0.11)
  s.vx += (want - s.vx) * Math.min(1, dt * 7)
  s.x += s.vx * dt // +steer is left; the camera looks down +z, so screen-left is +x
  const edge = ROAD_HALF - PLAYER.w / 2 - 0.15
  if (Math.abs(s.x) > edge) {
    // scraping the divider: shoved back and slowed, but no dent
    s.x = Math.sign(s.x) * edge
    s.vx = 0
    s.speed *= 1 - 1.2 * dt
    s.events.push({ type: 'scrape' })
  }

  s.dist += s.speed * dt
  if (s.dist >= s.nextKm) {
    const km = Math.round(s.nextKm / KM)
    s.events.push({ type: 'km', km, area: AREAS[km % AREAS.length] })
    s.bonus += 250
    s.nextKm += KM
  }

  // Traffic.
  while (s.cars.length < density(s.dist)) {
    const before = s.cars.length
    spawn(s)
    if (s.cars.length === before) break // no room this frame; try again next one
  }
  for (const c of s.cars) drive(s, c, dt)
  for (const p of s.potholes) p.z -= s.speed * dt

  const me = { x: s.x, w: PLAYER.w }
  for (const c of s.cars) {
    const touching = overlapX(me, c) && Math.abs(c.z) < (c.l + PLAYER.l) / 2
    if (touching && s.invuln === 0) {
      s.health--
      s.invuln = INVULN
      s.speed *= 0.45
      s.combo = 0
      s.comboLeft = 0
      c.hit = true
      if (c.base > 0) c.speed = Math.max(c.speed, s.speed + 4) // shunted forward (cows and road works stay put)
      s.x += (c.x > s.x ? -1 : 1) * (c.base > 0 ? 0.6 : 1.1)
      s.events.push({ type: 'crash', with: c.type })
      if (s.health <= 0) {
        s.over = true
        s.events.push({ type: 'over' })
        return s.events
      }
    }
    // A close call: just passed it (its rear went behind our front... and now behind us) without touching.
    if (!c.passed && c.z < -(c.l + PLAYER.l) / 2) {
      c.passed = true
      const gap = Math.abs(c.x - s.x) - (c.w + PLAYER.w) / 2
      if (!c.hit && gap < NEAR && s.speed > 15) {
        s.combo++
        s.comboLeft = COMBO_TIME
        s.closeCalls++
        s.bestCombo = Math.max(s.bestCombo, s.combo)
        const points = 50 * s.combo
        s.bonus += points
        s.boost = Math.min(1, s.boost + 0.2)
        s.events.push({ type: 'close', combo: s.combo, points, with: c.type })
      }
    }
  }
  for (const p of s.potholes) {
    if (!p.hit && Math.abs(p.z) < 0.9 && Math.abs(p.x - s.x) < 0.8) {
      p.hit = true
      s.speed *= 0.82
      s.events.push({ type: 'pothole' })
    }
  }
  if (s.comboLeft > 0 && (s.comboLeft -= dt) <= 0) s.combo = 0

  s.cars = s.cars.filter((c) => c.z > DESPAWN_BEHIND && c.z < SPAWN_AHEAD[1] + 40)
  s.potholes = s.potholes.filter((p) => p.z > DESPAWN_BEHIND)
  return s.events
}
