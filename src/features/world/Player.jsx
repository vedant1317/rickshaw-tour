// Drives the rickshaw (story tour along the road, or free arcade driving) and flies the chase camera.
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import Rickshaw from './Rickshaw.jsx'
import RadioFX from './RadioFX.jsx'
import {
  ROAD_LENGTH,
  STATIONS,
  loopDelta,
  nearestRoadU,
  nearestStationId,
  resolveCollisions,
  roadCurve,
  wrap01,
} from '../../lib/layout.js'
import { runtime } from '../../lib/runtime.js'
import { useStore } from '../../lib/store.js'
import { chapterIndex } from '../story/chapters.js'
import { setEngineSpeed } from '../../lib/audio.js'
import { cutsceneCamera } from '../../lib/cutsceneCamera.js'
import { CUT, SCENES } from '../story/cutscenes.js'

const TOUR_SPEED = 22
const ACCEL = 16
const LANE = 1.5 // India drives on the left
const FOV = 36
const CUT_FOV = 30 // a slightly longer lens for cutscenes
const tmp = { a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3() }

const angleDiff = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
const forward = (h, v = new THREE.Vector3()) => v.set(Math.sin(h), 0, Math.cos(h))
const leftOf = (h, v = new THREE.Vector3()) => v.set(Math.cos(h), 0, -Math.sin(h))

function lanePoint(u, dir, out) {
  const t = roadCurve.getTangentAt(u)
  if (dir < 0) t.negate()
  const heading = Math.atan2(t.x, t.z)
  roadCurve.getPointAt(u, out).addScaledVector(leftOf(heading, tmp.c), LANE)
  return heading
}

function driveTour(store, p, dt) {
  const delta = loopDelta(p.u, STATIONS[store.tourIndex].u)
  const dir = Math.sign(delta) || 1
  const lane = tmp.a
  const laneHeading = lanePoint(p.u, dir, lane)
  const gap = Math.hypot(lane.x - p.position.x, lane.z - p.position.z)

  if (gap > 0.8) {
    // Off the road (after free driving): steer back onto the lane first.
    const desired = Math.atan2(lane.x - p.position.x, lane.z - p.position.z)
    const diff = angleDiff(p.heading, desired)
    p.heading += THREE.MathUtils.clamp(diff, -3 * dt, 3 * dt)
    p.speed = Math.min(12, p.speed + ACCEL * dt)
    const step = Math.min(gap, p.speed * dt)
    p.position.addScaledVector(forward(p.heading, tmp.b), step)
    resolveCollisions(p.position)
    p.u = nearestRoadU(p.position)
    return THREE.MathUtils.clamp(diff, -1, 1)
  }

  const remaining = Math.abs(delta) * ROAD_LENGTH
  if (remaining < 0.25) {
    p.speed = Math.max(0, p.speed - ACCEL * 2 * dt)
    store.arrive()
    return 0
  }
  // Long jumps (e.g. from the minimap) cruise faster so no trip takes much more than ~5 s.
  const cruise = THREE.MathUtils.clamp(remaining * 0.45, TOUR_SPEED, 70)
  const accel = Math.max(ACCEL, cruise * 0.9)
  const vMax = Math.min(cruise, Math.sqrt(2 * ACCEL * remaining) + 0.6)
  p.speed = Math.min(vMax, p.speed + accel * dt)
  p.u = wrap01(p.u + (dir * Math.min(remaining, p.speed * dt)) / ROAD_LENGTH)
  const heading = lanePoint(p.u, dir, p.position)
  const steer = THREE.MathUtils.clamp(angleDiff(laneHeading, heading) * 30, -1, 1)
  p.heading = heading
  return steer
}

function driveRoam(p, dt) {
  const k = runtime.keys
  let throttle = k.has('w') || k.has('arrowup') ? 1 : k.has('s') || k.has('arrowdown') ? -1 : 0
  let steer = k.has('a') || k.has('arrowleft') ? 1 : k.has('d') || k.has('arrowright') ? -1 : 0
  if (throttle || steer) runtime.target = null

  if (runtime.target) {
    const dx = runtime.target.x - p.position.x
    const dz = runtime.target.z - p.position.z
    if (Math.hypot(dx, dz) < 2.5) runtime.target = null
    else {
      const diff = angleDiff(p.heading, Math.atan2(dx, dz))
      steer = THREE.MathUtils.clamp(diff * 2, -1, 1)
      throttle = Math.abs(diff) > 1.4 ? 0.35 : 1
    }
  }

  const max = k.has('shift') ? 27 : 16
  const targetSpeed = throttle * max * (throttle < 0 ? 0.45 : 1)
  p.speed += (targetSpeed - p.speed) * (1 - Math.exp(-(throttle ? 2.2 : 3.5) * dt))
  p.heading += steer * 2.2 * Math.min(1, Math.abs(p.speed) / 5) * Math.sign(p.speed || 1) * dt
  p.position.addScaledVector(forward(p.heading, tmp.b), p.speed * dt)
  resolveCollisions(p.position)
  return steer
}

export default function Player() {
  const vehicle = useRef()
  const parts = useRef()
  const look = useRef(new THREE.Vector3())
  const lastMode = useRef(null)
  const roll = useRef(0)
  const cut = useRef({ key: null, start: 0, fromPos: new THREE.Vector3(), fromLook: new THREE.Vector3(), fov: FOV })

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05) * runtime.timeScale
    const store = useStore.getState()
    const p = runtime.player
    const cam = state.camera
    let steer = 0

    if (store.phase === 'intro') {
      const t = state.clock.elapsedTime * 0.05
      cam.position.set(Math.sin(t) * 125, 88, Math.cos(t) * 125)
      look.current.set(0, 0, 0)
      cam.lookAt(look.current)
    } else if (store.cutscene) {
      playCutscene(state, cam, look.current, p, store.cutscene, cut.current)
    } else {
      if (lastMode.current !== store.mode && store.mode === 'tour') p.u = nearestRoadU(p.position)
      lastMode.current = store.mode
      steer = store.mode === 'tour' ? driveTour(store, p, dt) : driveRoam(p, dt)
      store.setNear(nearestStationId(p.position))
      setEngineSpeed(p.speed)
      followCamera(cam, look.current, p, store, dt)
    }

    // Pose the rickshaw.
    const g = vehicle.current
    g.visible = !store.cutscene // out of shot during cutscenes: it blocked the fights
    g.position.copy(p.position)
    g.rotation.y = p.heading
    const { body, wheels } = parts.current
    for (const w of wheels) w.rotation.x += (p.speed * dt) / 0.38
    roll.current = THREE.MathUtils.lerp(
      roll.current,
      steer * Math.min(Math.abs(p.speed), 20) * 0.009,
      1 - Math.exp(-6 * dt),
    )
    body.rotation.z = roll.current
    body.position.y = Math.sin(state.clock.elapsedTime * 38) * 0.012 * (0.4 + Math.min(Math.abs(p.speed), 20) / 20)
  })

  return (
    <group ref={vehicle}>
      <Rickshaw ref={parts} scale={1.15} />
      <RadioFX />
      <spotLight position={[0, 1.6, 1.6]} angle={0.55} penumbra={0.7} distance={26} intensity={60} color="#fff1d6">
        <object3D attach="target" position={[0, 0, 12]} />
      </spotLight>
    </group>
  )
}

const ENTER = 1.1 // seconds the camera takes to glide from the chase view into the first shot
const smooth = (x) => {
  const t = THREE.MathUtils.clamp(x, 0, 1)
  return t * t * (3 - 2 * t)
}

// Runs the arrival cutscene: the rickshaw parks and the camera glides from the chase view into the fight's
// shots (cutsceneCamera.js). Ends itself after CUT.duration; Skip ends it early, and followCamera eases back.
function playCutscene(state, cam, look, p, cutscene, clock) {
  if (clock.key !== cutscene.key) {
    clock.key = cutscene.key
    clock.start = state.clock.elapsedTime
    clock.fromPos.copy(cam.position)
    clock.fromLook.copy(look)
    clock.fov = cam.fov
    runtime.keys.clear()
    runtime.target = null
    p.speed = 0
    setEngineSpeed(0)
  }
  const t = state.clock.elapsedTime - clock.start
  // After the JoJo freeze frame everything holds still: camera and poses read the frozen time.
  const shown = Math.min(t, CUT.freeze)
  runtime.cutT = shown
  if (t >= CUT.duration) {
    runtime.cutT = -1
    useStore.getState().endCutscene()
    return
  }
  const idx = chapterIndex(cutscene.id)
  const next = idx < STATIONS.length - 1 ? STATIONS[idx + 1] : null // the final cliffhanger looks at the sign
  cutsceneCamera(STATIONS[idx], SCENES[cutscene.id], shown, cam.position, look, next)
  const k = smooth(t / ENTER)
  if (k < 1) {
    cam.position.lerpVectors(clock.fromPos, cam.position, k)
    look.lerpVectors(clock.fromLook, look, k)
  }
  cam.lookAt(look)
  // Portrait screens get a wider lens, otherwise the horizontal view is a sliver.
  const target = cam.aspect < 1 ? 52 : CUT_FOV
  const fov = clock.fov + (target - clock.fov) * k
  if (Math.abs(cam.fov - fov) > 0.01) {
    cam.fov = fov
    cam.updateProjectionMatrix()
  }
}

function followCamera(cam, look, p, store, dt) {
  runtime.cutT = -1
  if (Math.abs(cam.fov - FOV) > 0.01) {
    cam.fov += (FOV - cam.fov) * (1 - Math.exp(-3 * dt))
    cam.updateProjectionMatrix()
  }
  const desired = tmp.a
  const target = tmp.b
  const idx = chapterIndex(store.openId)
  if (idx >= 0) {
    // Frame the open chapter's landmark, leaving room for the panel (right on desktop, bottom on mobile).
    const s = STATIONS[idx]
    const toRoad = roadCurve.getPointAt(s.u, tmp.c).sub(s.position).setY(0).normalize()
    desired.copy(s.position).addScaledVector(toRoad, 30).setY(19)
    const wide = window.innerWidth >= 900
    const right = tmp.c.set(toRoad.z, 0, -toRoad.x)
    target
      .copy(s.position)
      .setY(wide ? 3 : -1)
      .addScaledVector(right, wide ? 9 : 0)
  } else {
    const f = forward(p.heading, tmp.c)
    desired.copy(p.position).addScaledVector(f, -15).setY(9.5)
    target.copy(p.position).addScaledVector(f, 4).setY(1.5)
  }
  cam.position.lerp(desired, 1 - Math.exp(-2.4 * dt))
  look.lerp(target, 1 - Math.exp(-4 * dt))
  cam.lookAt(look)
}
