// Stops 05–07: the cloud-security citadel (ARCON), the neural tower (NERVE), the lighthouse (PathFinder).
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { NEON_LIME } from '../Island.jsx'
import { Laptop, Phone } from '../props/Gadgets.jsx'

const CYAN = new THREE.Color(0.4, 2.2, 3)
const RED = new THREE.Color(4, 0.4, 0.3)

export function Citadel() {
  const ring = useRef()
  const scan = useRef()
  const leds = useRef([])
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    ring.current.rotation.z += dt * 0.5
    ring.current.rotation.x = Math.PI / 2 + Math.sin(t * 0.6) * 0.2
    scan.current.rotation.y += dt * 1.4
    leds.current.forEach((m, i) => m && (m.visible = Math.sin(t * 3 + i * 1.7) > -0.3))
  })
  return (
    <group>
      {Array.from({ length: 5 }, (_, i) => (
        <group key={i} position={[0, 0.8 + i * 1.55, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[3.2 - i * 0.2, 1.4, 3.2 - i * 0.2]} />
            <meshStandardMaterial color="#232037" roughness={0.4} metalness={0.4} />
          </mesh>
          <mesh ref={(m) => (leds.current[i] = m)} position={[0, 0.2, 1.62 - i * 0.1]}>
            <boxGeometry args={[2.2 - i * 0.2, 0.1, 0.02]} />
            <meshBasicMaterial color={i % 2 ? CYAN : NEON_LIME} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <group position={[0, 9.2, 0]}>
        {[
          [0, 0, 0, 1.2],
          [1, -0.2, 0.3, 0.9],
          [-1.1, -0.25, -0.2, 0.85],
          [0.3, 0.5, -0.6, 0.8],
        ].map(([x, y, z, r]) => (
          <mesh key={x} position={[x, y, z]} castShadow>
            <icosahedronGeometry args={[r, 1]} />
            <meshStandardMaterial color="#eef0ff" flatShading />
          </mesh>
        ))}
      </group>
      <mesh ref={ring} position={[0, 4.5, 0]}>
        <torusGeometry args={[3.6, 0.08, 8, 64]} />
        <meshBasicMaterial color={CYAN} toneMapped={false} />
      </mesh>
      <group ref={scan} position={[0, 0.05, 0]}>
        <mesh rotation-x={-Math.PI / 2} position={[2.4, 0, 0]}>
          <planeGeometry args={[4.8, 0.25]} />
          <meshBasicMaterial color={CYAN} toneMapped={false} transparent opacity={0.8} />
        </mesh>
      </group>
      <mesh rotation-x={-Math.PI / 2} position-y={0.04}>
        <ringGeometry args={[4.6, 4.8, 64]} />
        <meshBasicMaterial color={CYAN} toneMapped={false} />
      </mesh>
      {/* the audit pipeline, running */}
      <Laptop position={[1.7, 0, 3]} rotation-y={-0.25} scale={1.15} screen="terminal" />
      <Phone position={[3.2, 0, 2.4]} rotation={[-0.2, -0.5, 0]} scale={0.8} glow="#d4ff3a" />
    </group>
  )
}

const AGENTS = Array.from({ length: 10 }, (_, i) => ({
  radius: 2.4 + (i % 3) * 0.9,
  speed: 0.5 + (i % 4) * 0.18,
  tilt: (i % 3) * 0.6 - 0.6,
  offset: (i / 10) * Math.PI * 2,
}))

export function NeuralTower() {
  const core = useRef()
  const orbs = useRef([])
  const lines = useRef()
  const positions = useMemo(() => new Float32Array(AGENTS.length * 6), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const pulse = 1 + Math.sin(t * 2.4) * 0.08
    core.current.scale.setScalar(pulse)
    core.current.rotation.y = t * 0.4
    AGENTS.forEach((a, i) => {
      const ang = t * a.speed + a.offset
      const x = Math.cos(ang) * a.radius
      const z = Math.sin(ang) * a.radius
      const y = 7.5 + Math.sin(ang) * a.radius * a.tilt * 0.5
      orbs.current[i].position.set(x, y, z)
      positions.set([0, 7.5, 0, x, y, z], i * 6)
    })
    lines.current.geometry.attributes.position.needsUpdate = true
  })
  return (
    <group>
      <mesh position-y={0.4} castShadow receiveShadow>
        <cylinderGeometry args={[3, 3.4, 0.8, 8]} />
        <meshStandardMaterial color="#232037" />
      </mesh>
      <mesh position-y={3.6} castShadow>
        <cylinderGeometry args={[0.35, 0.6, 6, 8]} />
        <meshStandardMaterial color="#3b3460" />
      </mesh>
      <mesh ref={core} position-y={7.5}>
        <icosahedronGeometry args={[1.25, 0]} />
        <meshBasicMaterial color={NEON_LIME} toneMapped={false} wireframe={false} />
      </mesh>
      {AGENTS.map((_, i) => (
        <mesh key={i} ref={(m) => (orbs.current[i] = m)}>
          <sphereGeometry args={[0.26, 12, 8]} />
          <meshBasicMaterial color={i % 2 ? CYAN : new THREE.Color(3, 2.6, 2.2)} toneMapped={false} />
        </mesh>
      ))}
      <lineSegments ref={lines}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={[0.8, 1.2, 0.3]} transparent opacity={0.55} toneMapped={false} />
      </lineSegments>
      <Laptop position={[-1.7, 0.8, 1.7]} rotation-y={0.5} scale={0.8} />
    </group>
  )
}

export function Lighthouse() {
  const beam = useRef()
  useFrame((_, dt) => (beam.current.rotation.y += dt * 0.9))
  const stripes = ['#efe3cf', '#c8262c', '#efe3cf', '#c8262c']
  return (
    <group>
      <mesh position-y={0.6} castShadow receiveShadow>
        <dodecahedronGeometry args={[3.4, 0]} />
        <meshStandardMaterial color="#6d6478" flatShading />
      </mesh>
      {stripes.map((c, i) => (
        <mesh key={i} position-y={2.6 + i * 1.6} castShadow>
          <cylinderGeometry args={[1.3 - (i + 1) * 0.12, 1.3 - i * 0.12, 1.6, 16]} />
          <meshStandardMaterial color={c} />
        </mesh>
      ))}
      <mesh position-y={8.7}>
        <cylinderGeometry args={[1.2, 1.2, 0.18, 16]} />
        <meshStandardMaterial color="#2b2838" />
      </mesh>
      <mesh position-y={9.5}>
        <cylinderGeometry args={[0.7, 0.7, 1.4, 12]} />
        <meshBasicMaterial color={[4, 3.4, 2]} toneMapped={false} />
      </mesh>
      <mesh position-y={10.6}>
        <coneGeometry args={[0.95, 0.9, 12]} />
        <meshStandardMaterial color="#c8262c" />
      </mesh>
      <group ref={beam} position-y={9.5}>
        <mesh position-x={9} rotation-z={Math.PI / 2}>
          <coneGeometry args={[1.8, 18, 20, 1, true]} />
          <meshBasicMaterial
            color={[1.6, 1.4, 0.9]}
            transparent
            opacity={0.16}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
      <mesh position={[1.6, 9.2, 1.6]}>
        <sphereGeometry args={[0.12, 8, 6]} />
        <meshBasicMaterial color={RED} toneMapped={false} />
      </mesh>
    </group>
  )
}
