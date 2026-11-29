// Highway Rush, the 3D side: a dusk-lit Mumbai expressway on a treadmill (the rickshaw stays at z = 0 and
// the world scrolls by `sim.dist`), traffic drawn from the simulation as one InstancedMesh per vehicle type,
// and the chase camera. Also runs the game loop: input → sim.step → sounds, toasts and the HUD snapshot.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import Rickshaw from '../world/Rickshaw.jsx'
import { runtime } from '../../lib/runtime.js'
import { chime, horn, impact, setEngineSpeed, sfx } from '../../lib/audio.js'
import { BOOST_SPEED, ROAD_HALF, TYPES, fare, honk, kmh, score, step } from './sim.js'
import { game, useHighway } from './state.js'
import {
  HOARDING_COUNT,
  MODELS,
  PAINTS,
  TAIL,
  asphalt,
  dividerStripes,
  gantrySign,
  glowPool,
  hoarding,
  truckArt,
  windows,
} from './models.js'

const LOOP = 420 // metres of scenery before it repeats
const BEHIND = 30
const wrap = (z) => ((((z + BEHIND) % LOOP) + LOOP) % LOOP) - BEHIND
const CAPACITY = { taxi: 14, car: 14, bus: 6, truck: 6, rickshaw: 12, bike: 10, cow: 3, works: 3 }
const m4 = new THREE.Matrix4()
const q = new THREE.Quaternion()
const e = new THREE.Euler()
const v = new THREE.Vector3()
const one = new THREE.Vector3(1, 1, 1)
const col = new THREE.Color()
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}
const place = (mesh, i, x, y, z, ry = 0, s = one) => {
  q.setFromEuler(e.set(0, ry, 0))
  mesh.setMatrixAt(i, m4.compose(v.set(x, y, z), q, s))
}

function Sky() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          top: { value: new THREE.Color('#0f0c29') },
          mid: { value: new THREE.Color('#3a2a6e') },
          low: { value: new THREE.Color('#e9876a') },
        },
        vertexShader: `varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
        fragmentShader: /* glsl */ `
uniform vec3 top, mid, low;
varying vec3 d;
void main() {
  float h = d.y;
  vec3 c = mix(low, mid, smoothstep(-0.02, 0.2, h));
  c = mix(c, top, smoothstep(0.2, 0.7, h));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
      }),
    [],
  )
  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[900, 24, 12]} />
    </mesh>
  )
}

/** Road surface, lane markings, divider, footpath and the oncoming carriageway's headlights. */
function Road() {
  const tex = useMemo(asphalt, [])
  const stripes = useMemo(dividerStripes, [])
  const dashes = useRef()
  const oncoming = useRef()
  const DASH_GAP = 9
  const perLine = Math.ceil(LOOP / DASH_GAP)
  const lines = [-3.2, 0, 3.2]
  useFrame(() => {
    const d = game.sim.dist
    tex.offset.y = (d / (LOOP / 60)) % 1
    stripes.offset.x = -(d / (LOOP / 60)) % 1
    lines.forEach((x, j) => {
      for (let i = 0; i < perLine; i++) place(dashes.current, j * perLine + i, x, 0.02, wrap(i * DASH_GAP - d))
    })
    dashes.current.instanceMatrix.needsUpdate = true
    // Oncoming headlights across the divider, rushing past at a combined speed.
    const t = game.sim.t
    for (let i = 0; i < 18; i++) {
      const x = -ROAD_HALF - 3 - (i % 3) * 3
      const z = wrap(hash(i) * LOOP - d - t * 16)
      place(oncoming.current, i * 2, x + 0.6, 0.8, z)
      place(oncoming.current, i * 2 + 1, x - 0.6, 0.8, z)
    }
    oncoming.current.instanceMatrix.needsUpdate = true
  })
  const len = LOOP + 60
  const mid = LOOP / 2 - BEHIND
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, mid]} receiveShadow>
        <planeGeometry args={[ROAD_HALF * 2 + 1, len]} />
        <meshStandardMaterial map={tex} roughness={0.92} />
      </mesh>
      {/* the other carriageway and the shoulders */}
      <mesh rotation-x={-Math.PI / 2} position={[-ROAD_HALF - 7.5, -0.01, mid]}>
        <planeGeometry args={[13, len]} />
        <meshStandardMaterial color="#1f1c27" roughness={0.95} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[ROAD_HALF + 6, -0.02, mid]}>
        <planeGeometry args={[12, len]} />
        <meshStandardMaterial color="#2a2733" roughness={1} />
      </mesh>
      <mesh position={[ROAD_HALF + 1.2, 0.12, mid]}>
        <boxGeometry args={[2.2, 0.24, len]} />
        <meshStandardMaterial color="#8d8796" roughness={0.9} />
      </mesh>
      {[ROAD_HALF - 0.15, -ROAD_HALF + 0.15].map((x) => (
        <mesh key={x} rotation-x={-Math.PI / 2} position={[x, 0.015, mid]}>
          <planeGeometry args={[0.18, len]} />
          <meshBasicMaterial color="#f0ead6" />
        </mesh>
      ))}
      <instancedMesh ref={dashes} args={[null, null, perLine * lines.length]} frustumCulled={false}>
        <boxGeometry args={[0.16, 0.02, 3]} />
        <meshBasicMaterial color="#f0ead6" />
      </instancedMesh>
      {/* the divider: a concrete wall in yellow-and-black stripes */}
      <mesh position={[-ROAD_HALF - 0.45, 0.45, mid]}>
        <boxGeometry args={[0.6, 0.9, len]} />
        <meshStandardMaterial map={stripes} roughness={0.8} />
      </mesh>
      <instancedMesh ref={oncoming} args={[null, null, 36]} frustumCulled={false}>
        <boxGeometry args={[0.35, 0.2, 0.1]} />
        <meshBasicMaterial color={[5, 4.6, 3.6]} toneMapped={false} />
      </instancedMesh>
    </group>
  )
}

/** Sodium street lights on both sides, buildings, hoardings and overhead gantries, all scrolling. */
function Roadside() {
  const poles = useRef()
  const heads = useRef()
  const pools = useRef()
  const blocks = useRef()
  const winTex = useMemo(windows, [])
  const poolTex = useMemo(glowPool, [])
  const ads = useMemo(() => Array.from({ length: HOARDING_COUNT }, (_, i) => hoarding(i)), [])
  const adRefs = useRef([])
  const signs = useMemo(
    () => [gantrySign('Bandra', 'Airport'), gantrySign('Andheri', 'Powai'), gantrySign('Borivali', 'Thane')],
    [],
  )
  const gantries = useRef([])
  const LAMP_GAP = 30
  const lamps = Math.ceil(LOOP / LAMP_GAP)
  const BUILD = 34
  const builds = useMemo(
    () =>
      Array.from({ length: BUILD * 2 }, (_, i) => {
        const side = i < BUILD ? 1 : -1
        const r = (k) => hash(i * 7 + k)
        return {
          x: side * (side > 0 ? 17 + r(1) * 12 : 24 + r(1) * 12),
          z0: (i % BUILD) * (LOOP / BUILD) + r(2) * 4,
          s: new THREE.Vector3(7 + r(3) * 7, 10 + r(4) ** 1.6 * 40, 7 + r(5) * 5),
        }
      }),
    [],
  )
  useFrame(() => {
    const d = game.sim.dist
    for (let i = 0; i < lamps; i++) {
      const z = wrap(i * LAMP_GAP - d)
      place(poles.current, i * 2, ROAD_HALF + 1.6, 3.5, z)
      place(poles.current, i * 2 + 1, -ROAD_HALF - 0.45, 3.5, wrap(z + LAMP_GAP / 2))
      place(heads.current, i * 2, ROAD_HALF + 0.6, 6.9, z)
      place(heads.current, i * 2 + 1, -ROAD_HALF + 0.55, 6.9, wrap(z + LAMP_GAP / 2))
      place(pools.current, i * 2, ROAD_HALF - 1.2, 0.03, z)
      place(pools.current, i * 2 + 1, -ROAD_HALF + 1.5, 0.03, wrap(z + LAMP_GAP / 2))
    }
    for (const m of [poles, heads, pools]) m.current.instanceMatrix.needsUpdate = true
    builds.forEach((b, i) => place(blocks.current, i, b.x, b.s.y / 2, wrap(b.z0 - d), 0, b.s))
    blocks.current.instanceMatrix.needsUpdate = true
    adRefs.current.forEach((g, i) => g && g.position.set(ROAD_HALF + 7, 0, wrap(i * (LOOP / HOARDING_COUNT) + 20 - d)))
    gantries.current.forEach((g, i) => g && (g.position.z = wrap(i * (LOOP / 2) + 90 - d)))
  })
  return (
    <group>
      <instancedMesh ref={poles} args={[null, null, lamps * 2]} frustumCulled={false}>
        <boxGeometry args={[0.18, 7, 0.18]} />
        <meshStandardMaterial color="#5b5866" />
      </instancedMesh>
      <instancedMesh ref={heads} args={[null, null, lamps * 2]} frustumCulled={false}>
        <boxGeometry args={[2.2, 0.16, 0.36]} />
        <meshBasicMaterial color={[5, 2.6, 0.9]} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={pools} args={[null, null, lamps * 2]} frustumCulled={false}>
        <boxGeometry args={[9, 0.01, 9]} />
        <meshBasicMaterial map={poolTex} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </instancedMesh>
      <instancedMesh ref={blocks} args={[null, null, builds.length]} frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial map={winTex} emissiveMap={winTex} emissive="#ffffff" emissiveIntensity={0.55} />
      </instancedMesh>
      {ads.map((tex, i) => (
        <group key={i} ref={(g) => (adRefs.current[i] = g)} rotation-y={-0.5}>
          {[-3, 3].map((x) => (
            <mesh key={x} position={[x, 3, 0]}>
              <boxGeometry args={[0.25, 6, 0.25]} />
              <meshStandardMaterial color="#4a4656" />
            </mesh>
          ))}
          <mesh position={[0, 7, 0]} rotation-y={Math.PI}>
            <planeGeometry args={[9, 3.4]} />
            <meshBasicMaterial map={tex} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
      {[0, 1].map((i) => (
        <group key={i} ref={(g) => (gantries.current[i] = g)}>
          {[ROAD_HALF + 0.8, -ROAD_HALF - 0.45].map((x) => (
            <mesh key={x} position={[x, 3.6, 0]}>
              <boxGeometry args={[0.35, 7.2, 0.35]} />
              <meshStandardMaterial color="#6d6a78" />
            </mesh>
          ))}
          <mesh position={[0, 7.1, 0]}>
            <boxGeometry args={[ROAD_HALF * 2 + 1.4, 0.3, 0.3]} />
            <meshStandardMaterial color="#6d6a78" />
          </mesh>
          <mesh position={[0, 6.0, -0.2]} rotation-y={Math.PI}>
            <planeGeometry args={[8, 2]} />
            <meshBasicMaterial map={signs[i % signs.length]} />
          </mesh>
        </group>
      ))}
      {/* a far skyline on the horizon */}
      {Array.from({ length: 22 }, (_, i) => (
        <mesh key={i} position={[(i - 11) * 22 + hash(i) * 10, 0, 330 + hash(i + 9) * 60]}>
          <boxGeometry args={[14 + hash(i + 3) * 10, 40 + hash(i + 5) * 90, 10]} />
          <meshBasicMaterial color="#1c1538" />
        </mesh>
      ))}
    </group>
  )
}

/** All the traffic: one InstancedMesh per type, plus shared tail lights, truck rear art and potholes. */
function Traffic() {
  const meshes = useRef({})
  const tails = useRef()
  const art = useRef()
  const holes = useRef()
  const geos = useMemo(() => Object.fromEntries(Object.keys(TYPES).map((k) => [k, MODELS[k]()])), [])
  const artTex = useMemo(truckArt, [])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), [])
  const tailMax = Object.values(CAPACITY).reduce((a, b) => a + b, 0) * 2

  useFrame(() => {
    const s = game.sim
    const n = Object.fromEntries(Object.keys(TYPES).map((k) => [k, 0]))
    let t = 0
    let a = 0
    for (const c of s.cars) {
      const mesh = meshes.current[c.type]
      if (!mesh || n[c.type] >= CAPACITY[c.type]) continue
      const i = n[c.type]++
      const yaw = c.tx === c.x ? 0 : Math.sign(c.tx - c.x) * 0.12
      place(mesh, i, c.x, 0, c.z, yaw)
      const paints = PAINTS[c.type]
      mesh.setColorAt(i, col.set(paints ? paints[c.id % paints.length] : '#ffffff'))
      const tail = TAIL[c.type]
      if (tail) {
        const braking = c.speed < c.base - 0.8
        for (const x of tail.xs) {
          if (t >= tailMax) break
          place(tails.current, t, c.x + x, tail.y, c.z + tail.z, yaw)
          tails.current.setColorAt(t++, col.setRGB(braking ? 6 : 2.6, braking ? 0.3 : 0.12, braking ? 0.25 : 0.1))
        }
      }
      if (c.type === 'truck') place(art.current, a++, c.x, 2.05, c.z - 3.83, Math.PI + yaw)
    }
    for (const [k, mesh] of Object.entries(meshes.current)) {
      mesh.count = n[k]
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    tails.current.count = t
    tails.current.instanceMatrix.needsUpdate = true
    if (tails.current.instanceColor) tails.current.instanceColor.needsUpdate = true
    art.current.count = a
    art.current.instanceMatrix.needsUpdate = true
    let h = 0
    for (const p of s.potholes) if (h < 16) place(holes.current, h++, p.x, 0.025, p.z)
    holes.current.count = h
    holes.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group>
      {Object.keys(TYPES).map((k) => (
        <instancedMesh
          key={k}
          ref={(m) => m && (meshes.current[k] = m)}
          args={[geos[k], mat, CAPACITY[k]]}
          frustumCulled={false}
        />
      ))}
      <instancedMesh ref={tails} args={[null, null, tailMax]} frustumCulled={false}>
        <boxGeometry args={[0.3, 0.16, 0.06]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={art} args={[null, null, CAPACITY.truck]} frustumCulled={false}>
        <planeGeometry args={[2.3, 2.4]} />
        <meshStandardMaterial map={artTex} roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={holes} args={[null, null, 16]} frustumCulled={false}>
        <cylinderGeometry args={[0.75, 0.75, 0.02, 10]} />
        <meshStandardMaterial color="#141118" roughness={1} />
      </instancedMesh>
    </group>
  )
}

/** Reads keyboard and touch into the sim's input shape. Brake is S/↓; steering A/D or ←/→. */
function readInput() {
  const k = runtime.keys
  const t = game.touch
  const left = k.has('a') || k.has('arrowleft') || t.left
  const right = k.has('d') || k.has('arrowright') || t.right
  return {
    steer: (left ? 1 : 0) - (right ? 1 : 0),
    brake: k.has('s') || k.has('arrowdown') || t.brake,
    boost: k.has('shift') || t.boost,
    throttle: true, // the meter's running: it drives itself forward, you steer, brake and boost
  }
}

const CRASH_LINES = {
  cow: 'Holy cow!',
  works: 'Road works!',
  bus: 'You hit a bus?!',
  truck: 'Horn OK Please!',
}

function handleEvents(events) {
  const hud = useHighway.getState()
  for (const ev of events) {
    if (ev.type === 'close') {
      sfx.zip()
      hud.toast(`Close call ×${ev.combo}  +${ev.points}`, 'close')
    } else if (ev.type === 'crash') {
      impact(true)
      game.shake = 0.7
      const left = game.sim.health
      if (left > 0) hud.toast(`${CRASH_LINES[ev.with] ?? 'Dent!'}  ${left} left`, 'crash')
    } else if (ev.type === 'pothole') {
      sfx.land()
      game.shake = Math.max(game.shake, 0.3)
      hud.toast('Pothole!', 'info')
    } else if (ev.type === 'km') {
      chime()
      hud.toast(`KM ${ev.km} · ${ev.area}  +250`, 'km')
    } else if (ev.type === 'honk') {
      horn()
    } else if (ev.type === 'over') {
      // WASTED: grey, slow motion and the sting straight away; the word and the results follow (see the HUD).
      sfx.wasted()
      const s = game.sim
      hud.finish({
        score: score(s),
        km: s.dist / 1000,
        fare: fare(s.dist),
        closeCalls: s.closeCalls,
        bestCombo: s.bestCombo,
      })
    }
  }
}

export default function HighwayScene() {
  const player = useRef()
  const parts = useRef()
  const look = useRef(new THREE.Vector3(0, 1.3, 14))
  const hudTimer = useRef(0)

  useFrame((state, rawDt) => {
    const { status } = useHighway.getState()
    const s = game.sim
    // Slow motion once you're wasted, like the real thing.
    const dt = Math.min(rawDt, 0.05) * runtime.timeScale * (status === 'over' ? 0.25 : 1)
    if (status === 'running' || status === 'over') {
      if (status === 'running' && (runtime.keys.has(' ') || runtime.keys.has('h'))) {
        runtime.keys.delete(' ')
        runtime.keys.delete('h')
        honk(s)
      }
      handleEvents(step(s, status === 'running' ? readInput() : {}, dt))
    }
    setEngineSpeed(status === 'running' ? s.speed * 0.75 : 0)

    // The rickshaw: lane position, a lean into the steer, wheels turning, a blink while it can't be hurt.
    const g = player.current
    if (!g || !parts.current) return // first frame after a remount: refs not attached yet
    g.position.set(s.x, 0, 0)
    g.rotation.y = Math.atan2(s.vx, Math.max(6, s.speed)) * 0.9
    const { body, wheels } = parts.current
    body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, -s.vx * 0.025, 1 - Math.exp(-8 * dt))
    body.position.y = Math.sin(state.clock.elapsedTime * 40) * 0.012 * Math.min(1, s.speed / 20)
    for (const w of wheels) w.rotation.x += (s.speed * dt) / 0.38
    g.visible = !(status === 'running' && s.invuln > 0 && Math.floor(s.invuln * 10) % 2 === 0 && s.t > 1.3)

    // Chase camera: lower and wider the faster you go, shakes on hits.
    const cam = state.camera
    const fast = (s.speed - 14) / (BOOST_SPEED - 14)
    // Wasted: the camera creeps in on the wreck.
    if (status === 'over') v.set(s.x * 0.9 + 1.4, 2.4, -4.4)
    else v.set(s.x * 0.55, 3.7 - fast * 0.5, -7.6 + fast * 1.2)
    cam.position.lerp(v, 1 - Math.exp(-(status === 'over' ? 1.2 : 5) * Math.min(rawDt, 0.05)))
    game.shake = Math.max(0, game.shake - dt * 1.6)
    if (game.shake > 0)
      cam.position.add(v.set((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake * 0.6, 0))
    look.current.lerp(v.set(s.x * 0.7, 1.4, 16), 1 - Math.exp(-6 * dt))
    cam.lookAt(look.current)
    const fov = status === 'over' ? 44 : 60 + fast * 14 + (s.boosting ? 6 : 0)
    if (Math.abs(cam.fov - fov) > 0.05) {
      cam.fov += (fov - cam.fov) * (1 - Math.exp(-4 * dt))
      cam.updateProjectionMatrix()
    }

    // HUD snapshot ~12 times a second.
    if ((hudTimer.current += rawDt) > 0.08) {
      hudTimer.current = 0
      useHighway.getState().setHud({
        speed: kmh(s),
        score: score(s),
        km: s.dist / 1000,
        fare: fare(s.dist),
        health: s.health,
        boost: s.boost,
        boosting: s.boosting,
        combo: s.combo,
      })
    }
  })

  return (
    <>
      <Sky />
      <fog attach="fog" args={['#3b2a5e', 70, 330]} />
      <hemisphereLight args={['#8f7bd6', '#2a1d22', 0.9]} />
      <directionalLight position={[-30, 40, -20]} intensity={0.5} color="#ffd2b0" />
      <ambientLight intensity={0.25} />
      <Road />
      <Roadside />
      <Traffic />
      <group ref={player}>
        <Rickshaw ref={parts} scale={1.0} />
        <spotLight position={[0, 1.4, 1.4]} angle={0.5} penumbra={0.6} distance={40} intensity={70} color="#fff1d6">
          <object3D attach="target" position={[0, 0, 14]} />
        </spotLight>
      </group>
    </>
  )
}
