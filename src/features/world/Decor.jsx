// Scenery that sells "coastal city at dusk": palms, a distant skyline across the bay, and fishing boats.
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { HOBBY_SPOTS, ISLAND_R, ROAD_HALF_W, ROAD_SAMPLES, STATIONS, mulberry32 } from '../../lib/layout.js'
import { merge, paint } from '../../lib/geometry.js'

function palmGeometry() {
  const parts = [paint(new THREE.CylinderGeometry(0.16, 0.28, 6, 6).translate(0, 3, 0), '#7a5a3e')]
  for (let i = 0; i < 6; i++) {
    const frond = new THREE.ConeGeometry(0.55, 3.4, 4)
    frond
      .scale(1, 1, 0.25)
      .rotateZ(-Math.PI / 2 - 0.45)
      .translate(1.5, 5.6, 0)
      .rotateY((i / 6) * Math.PI * 2)
    parts.push(paint(frond, i % 2 ? '#2f6b3a' : '#3d7d45'))
  }
  parts.push(paint(new THREE.IcosahedronGeometry(0.45, 0).translate(0, 6, 0), '#5a4330'))
  return merge(parts)
}

function scatter(count, seed, accept) {
  const rand = mulberry32(seed)
  const out = []
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const a = rand() * Math.PI * 2
    const r = Math.sqrt(rand()) * ISLAND_R
    const p = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)
    if (accept(p, r)) out.push({ p, s: 0.75 + rand() * 0.6, rot: rand() * Math.PI * 2 })
  }
  return out
}

const clearOfRoad = (p, margin) => ROAD_SAMPLES.every((q) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 > margin * margin)
const clearOfStations = (p, margin) =>
  STATIONS.every((s) => s.position.distanceTo(p) > s.radius + margin) &&
  // Hobby corners get a wider berth so palms don't hide them from the road.
  Object.values(HOBBY_SPOTS).every((s) => s.position.distanceTo(p) > s.radius + margin + 4)

function Palms() {
  const ref = useRef()
  const geometry = useMemo(palmGeometry, [])
  const spots = useMemo(
    () =>
      scatter(
        95,
        7,
        (p, r) => r > 18 && r < ISLAND_R - 1.5 && clearOfRoad(p, ROAD_HALF_W + 3) && clearOfStations(p, 3.5),
      ),
    [],
  )
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    spots.forEach(({ p, s, rot }, i) => {
      o.position.copy(p)
      o.rotation.set(0, rot, 0)
      o.scale.setScalar(s)
      o.updateMatrix()
      ref.current.setMatrixAt(i, o.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  }, [spots])
  return (
    <instancedMesh ref={ref} args={[geometry, null, spots.length]} castShadow>
      <meshStandardMaterial vertexColors flatShading roughness={0.9} />
    </instancedMesh>
  )
}

function Skyline() {
  const towers = useRef()
  const lights = useRef()
  const data = useMemo(() => {
    const rand = mulberry32(42)
    const list = []
    // A city arc across the bay to the north-east, opposite the sunset.
    for (let i = 0; i < 140; i++) {
      const a = -0.3 + rand() * 2.2
      const r = 240 + rand() * 90
      const h = 10 + rand() ** 2 * 70
      list.push({ x: Math.cos(a) * r, z: -Math.sin(a) * r * 0.9 + 60, w: 6 + rand() * 10, h })
    }
    return list
  }, [])
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    data.forEach((b, i) => {
      o.position.set(b.x, b.h / 2 - 1, b.z)
      o.scale.set(b.w, b.h, b.w)
      o.updateMatrix()
      towers.current.setMatrixAt(i, o.matrix)
      o.position.set(b.x, b.h + 0.5, b.z)
      o.scale.set(0.8, 0.8, 0.8)
      o.updateMatrix()
      lights.current.setMatrixAt(i, o.matrix)
    })
    towers.current.instanceMatrix.needsUpdate = true
    lights.current.instanceMatrix.needsUpdate = true
  }, [data])
  return (
    <group>
      <instancedMesh ref={towers} args={[null, null, data.length]}>
        <boxGeometry />
        <meshStandardMaterial color="#2a2350" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={lights} args={[null, null, data.length]}>
        <sphereGeometry args={[1, 6, 4]} />
        <meshBasicMaterial color={[4, 0.6, 0.5]} toneMapped={false} fog={false} />
      </instancedMesh>
    </group>
  )
}

function Boat({ position, rotation, phase }) {
  const ref = useRef()
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + phase
    ref.current.position.y = -0.55 + Math.sin(t * 1.3) * 0.18
    ref.current.rotation.z = Math.sin(t * 1.1) * 0.06
    ref.current.rotation.x = Math.sin(t * 0.9) * 0.04
  })
  return (
    <group position={position} rotation-y={rotation}>
      <group ref={ref}>
        <mesh castShadow>
          <boxGeometry args={[1.6, 0.7, 4.4]} />
          <meshStandardMaterial color="#2f6fb0" />
        </mesh>
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[1.7, 0.12, 4.5]} />
          <meshStandardMaterial color="#e3b23c" />
        </mesh>
        <mesh position={[0, 2, 0.6]}>
          <cylinderGeometry args={[0.06, 0.06, 3.2, 5]} />
          <meshStandardMaterial color="#5a4330" />
        </mesh>
        <mesh position={[0, 2.3, 0.6]} rotation-y={Math.PI / 2}>
          <planeGeometry args={[1.6, 2]} />
          <meshStandardMaterial color="#e94e5b" side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  )
}

const BOATS = [
  { position: [-96, 0, 18], rotation: 0.6, phase: 0 },
  { position: [-84, 0, -46], rotation: 2.1, phase: 1.7 },
  { position: [58, 0, 82], rotation: -0.4, phase: 3.1 },
  { position: [92, 0, -30], rotation: 1.2, phase: 4.4 },
]

export default function Decor() {
  return (
    <>
      <Palms />
      <Skyline />
      {BOATS.map((b) => (
        <Boat key={b.position.join()} {...b} />
      ))}
    </>
  )
}
