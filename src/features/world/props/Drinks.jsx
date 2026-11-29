// South-Indian filter coffee (steel tumbler + davara) and an iced matcha latte. Both ~1 unit tall; scale to taste.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const STEEL = { color: '#d9dce6', metalness: 0.35, roughness: 0.22 }

const lathe = (pts, segments = 28) =>
  new THREE.LatheGeometry(
    pts.map(([x, y]) => new THREE.Vector2(x, y)),
    segments,
  )

export function Steam({ y, spread = 0.12, count = 4 }) {
  const puffs = useRef([])
  const seeds = useMemo(() => Array.from({ length: count }, (_, i) => i / count), [count])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    puffs.current.forEach((m, i) => {
      if (!m) return
      const k = (t * 0.35 + seeds[i]) % 1
      m.position.set(Math.sin(t * 1.3 + i * 2) * spread, y + k * 0.9, Math.cos(t + i) * spread * 0.6)
      m.scale.setScalar(0.06 + k * 0.12)
      m.material.opacity = 0.35 * Math.sin(k * Math.PI)
    })
  })
  return seeds.map((_, i) => (
    <mesh key={i} ref={(m) => (puffs.current[i] = m)}>
      <sphereGeometry args={[1, 8, 6]} />
      <meshBasicMaterial color="#fff6ea" transparent depthWrite={false} />
    </mesh>
  ))
}

export function FilterCoffee({ steam = true, ...props }) {
  const geo = useMemo(
    () => ({
      davara: lathe([
        [0, 0],
        [0.42, 0],
        [0.5, 0.06],
        [0.56, 0.26],
        [0.6, 0.3],
        [0.58, 0.31],
      ]),
      tumbler: lathe([
        [0, 0],
        [0.22, 0],
        [0.24, 0.04],
        [0.3, 0.72],
        [0.33, 0.76],
        [0.31, 0.77],
      ]),
    }),
    [],
  )
  return (
    <group {...props}>
      <mesh geometry={geo.davara} castShadow>
        <meshStandardMaterial {...STEEL} side={THREE.DoubleSide} />
      </mesh>
      <mesh position-y={0.1} geometry={geo.tumbler} castShadow>
        <meshStandardMaterial {...STEEL} side={THREE.DoubleSide} />
      </mesh>
      {/* frothy decoction-and-milk top */}
      <mesh position-y={0.8} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.3, 24]} />
        <meshStandardMaterial color="#c99a6b" roughness={0.9} />
      </mesh>
      <mesh position-y={0.805} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.18, 0.29, 24]} />
        <meshStandardMaterial color="#e7cfa9" roughness={1} />
      </mesh>
      {steam && <Steam y={0.85} />}
    </group>
  )
}

export function IcedMatcha(props) {
  return (
    <group {...props}>
      {/* milk layer, matcha layer on top, ice, paper straw, clear glass */}
      <mesh position-y={0.24}>
        <cylinderGeometry args={[0.27, 0.25, 0.42, 20]} />
        <meshStandardMaterial color="#f4efe2" roughness={0.6} />
      </mesh>
      <mesh position-y={0.58}>
        <cylinderGeometry args={[0.285, 0.27, 0.26, 20]} />
        <meshStandardMaterial color="#86b14a" roughness={0.6} />
      </mesh>
      <mesh position-y={0.47}>
        <cylinderGeometry args={[0.275, 0.275, 0.05, 20]} />
        <meshStandardMaterial color="#c3d79a" roughness={0.7} />
      </mesh>
      {[
        [0.08, 0.76, 0.05, 0.4],
        [-0.1, 0.74, -0.04, 1.1],
      ].map(([x, y, z, r]) => (
        <mesh key={x} position={[x, y, z]} rotation={[r, r, 0]}>
          <boxGeometry args={[0.16, 0.16, 0.16]} />
          <meshStandardMaterial color="#e9fbff" transparent opacity={0.55} roughness={0.05} />
        </mesh>
      ))}
      <mesh position={[0.08, 0.95, 0]} rotation-z={-0.18}>
        <cylinderGeometry args={[0.03, 0.03, 0.75, 8]} />
        <meshStandardMaterial color="#5e8f35" />
      </mesh>
      <mesh position-y={0.42}>
        <cylinderGeometry args={[0.31, 0.27, 0.84, 24, 1, true]} />
        <meshStandardMaterial
          color="#ffffff"
          transparent
          opacity={0.22}
          roughness={0.05}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh position-y={0.01}>
        <cylinderGeometry args={[0.27, 0.27, 0.02, 24]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.4} />
      </mesh>
    </group>
  )
}
