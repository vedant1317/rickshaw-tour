// The island: ground, beach and cliff, the loop road, a necklace of streetlamps, and the neon name sign.
import { useLayoutEffect, useMemo, useRef } from 'react'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import fontBold from '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff?url'
import { ISLAND_R, ROAD_HALF_W, ROAD_SAMPLES, roadNormal } from '../../lib/layout.js'
import { ribbon } from '../../lib/geometry.js'
import { setDriveTarget } from '../../lib/runtime.js'
import { useStore } from '../../lib/store.js'
import { FilterCoffee, IcedMatcha } from './props/Drinks.jsx'
import { WiredEarphones } from './props/Gadgets.jsx'
import { ToteBag } from './props/Things.jsx'

export const NEON_LIME = new THREE.Color(2.4, 3.6, 0.5)
const NEON_CREAM = new THREE.Color(3.2, 2.6, 2)
const LAMP_GLOW = new THREE.Color(3.4, 2.3, 1.1)

function Road() {
  const geos = useMemo(() => {
    const n = ROAD_SAMPLES.length
    const normals = ROAD_SAMPLES.map((_, i) => roadNormal(i / n))
    return {
      asphalt: ribbon(ROAD_SAMPLES, normals, -ROAD_HALF_W, ROAD_HALF_W, 0.04),
      curbIn: ribbon(ROAD_SAMPLES, normals, -ROAD_HALF_W - 0.5, -ROAD_HALF_W, 0.07),
      curbOut: ribbon(ROAD_SAMPLES, normals, ROAD_HALF_W, ROAD_HALF_W + 0.5, 0.07),
      dashes: ribbon(ROAD_SAMPLES, normals, -0.12, 0.12, 0.06, (i) => i % 6 < 3),
    }
  }, [])
  return (
    <group>
      <mesh geometry={geos.asphalt} receiveShadow>
        <meshStandardMaterial color="#2a2733" roughness={0.9} />
      </mesh>
      <mesh geometry={geos.curbIn} receiveShadow>
        <meshStandardMaterial color="#b9b2c9" roughness={0.8} />
      </mesh>
      <mesh geometry={geos.curbOut} receiveShadow>
        <meshStandardMaterial color="#b9b2c9" roughness={0.8} />
      </mesh>
      <mesh geometry={geos.dashes}>
        <meshBasicMaterial color={[1.2, 1.7, 0.3]} toneMapped={false} />
      </mesh>
    </group>
  )
}

function Streetlamps() {
  const poles = useRef()
  const bulbs = useRef()
  const spots = useMemo(() => {
    const count = 72
    return Array.from({ length: count }, (_, i) => {
      const idx = Math.floor((i / count) * ROAD_SAMPLES.length)
      const n = roadNormal(idx / ROAD_SAMPLES.length)
      return ROAD_SAMPLES[idx].clone().addScaledVector(n, ROAD_HALF_W + 1.3)
    })
  }, [])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    spots.forEach((p, i) => {
      poles.current.setMatrixAt(i, m.makeTranslation(p.x, 2, p.z))
      bulbs.current.setMatrixAt(i, m.makeTranslation(p.x, 4.15, p.z))
    })
    poles.current.instanceMatrix.needsUpdate = true
    bulbs.current.instanceMatrix.needsUpdate = true
  }, [spots])
  return (
    <group>
      <instancedMesh ref={poles} args={[null, null, spots.length]} castShadow>
        <cylinderGeometry args={[0.07, 0.1, 4, 6]} />
        <meshStandardMaterial color="#2b2838" />
      </instancedMesh>
      <instancedMesh ref={bulbs} args={[null, null, spots.length]}>
        <sphereGeometry args={[0.28, 10, 8]} />
        <meshBasicMaterial color={LAMP_GLOW} toneMapped={false} />
      </instancedMesh>
    </group>
  )
}

function NameSign() {
  const face = (rotY) => (
    <group rotation-y={rotY} position={[0, 0, 0.36]}>
      <Text
        font={fontBold}
        fontSize={4.6}
        letterSpacing={0.04}
        position={[0, 10.6, 0.05]}
        anchorX="center"
        anchorY="middle"
      >
        VEDANT
        <meshBasicMaterial color={NEON_LIME} toneMapped={false} />
      </Text>
      <Text
        font={fontBold}
        fontSize={4.6}
        letterSpacing={0.04}
        position={[0, 5.8, 0.05]}
        anchorX="center"
        anchorY="middle"
      >
        WALUNJ
        <meshBasicMaterial color={NEON_CREAM} toneMapped={false} />
      </Text>
    </group>
  )
  return (
    <group position={[0, 3, 0]}>
      <mesh position={[0, 8.2, 0]} castShadow>
        <boxGeometry args={[24, 10.6, 0.6]} />
        <meshStandardMaterial color="#1a1533" roughness={0.6} />
      </mesh>
      {[-9, 9].map((x) => (
        <mesh key={x} position={[x, 1.5, 0]} castShadow>
          <boxGeometry args={[0.6, 3, 0.6]} />
          <meshStandardMaterial color="#2b2838" />
        </mesh>
      ))}
      {face(0)}
      <group rotation-y={Math.PI}>{face(0)}</group>
      {/* giant earphones slung over the sign, cable running down to the grass */}
      <WiredEarphones
        left={[7, 12.1, 0.75]}
        right={[9.3, 11.4, 0.75]}
        split={[8.2, 13.8, 0.1]}
        cable={[
          [9.6, 13.8, -0.25],
          [11.4, 13.4, -0.5],
          [12.3, 10.5, -0.55],
          [12.5, 5.5, -0.45],
          [12.5, 1.6, 0.1],
          [12.1, 0.2, 1.4],
          [11.2, 0.2, 2.6],
        ]}
        budSize={0.5}
        thickness={0.09}
      />
      <FilterCoffee position={[-9.5, 0, 5.5]} scale={2.8} />
      <IcedMatcha position={[8.3, 0, 5.8]} scale={3} />
      <ToteBag position={[-8, 0, -6]} rotation={[-0.1, Math.PI + 0.3, 0]} scale={2.6} />
    </group>
  )
}

export default function Island() {
  const phase = useStore((s) => s.phase)
  const onGround = (e) => {
    if (phase !== 'play' || e.button !== 0) return
    e.stopPropagation()
    setDriveTarget(e.point)
    useStore.getState().roam()
  }
  return (
    <group>
      <group onPointerDown={onGround}>
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <circleGeometry args={[ISLAND_R, 96]} />
          <meshStandardMaterial color="#5f8458" roughness={1} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={-0.03} receiveShadow>
          <ringGeometry args={[ISLAND_R - 0.5, ISLAND_R + 5, 96]} />
          <meshStandardMaterial color="#d8b48a" roughness={1} />
        </mesh>
      </group>
      <mesh position-y={-4} receiveShadow>
        <cylinderGeometry args={[ISLAND_R + 5, ISLAND_R + 3, 8, 96, 1, true]} />
        <meshStandardMaterial color="#8a6a52" />
      </mesh>
      <mesh position-y={1.5} receiveShadow castShadow>
        <cylinderGeometry args={[13, 16, 3, 40]} />
        <meshStandardMaterial color="#6a9160" roughness={1} />
      </mesh>
      <Road />
      <Streetlamps />
      <NameSign />
    </group>
  )
}
