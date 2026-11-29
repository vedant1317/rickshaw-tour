// Stops 01–04: the bus stop (hello), the campus, the hackathon arena, the workshop.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { NEON_LIME } from '../Island.jsx'
import { useStore } from '../../../lib/store.js'
import { runtime } from '../../../lib/runtime.js'
import { CUT } from '../../story/cutscenes.js'
import { FilterCoffee, IcedMatcha } from '../props/Drinks.jsx'
import { Laptop, WiredEarphones } from '../props/Gadgets.jsx'
import { ToteBag } from '../props/Things.jsx'

const Box = ({ args, color, ...props }) => (
  <mesh castShadow receiveShadow {...props}>
    <boxGeometry args={args} />
    <meshStandardMaterial color={color} roughness={0.8} />
  </mesh>
)

export function BusStop() {
  return (
    <group>
      <Box args={[6, 0.25, 3]} position={[0, 3.2, 0]} color="#c8262c" />
      {[-2.7, 2.7].map((x) => (
        <Box key={x} args={[0.18, 3.2, 0.18]} position={[x, 1.6, -1.2]} color="#2b2838" />
      ))}
      <Box args={[5.8, 2.6, 0.12]} position={[0, 1.7, -1.3]} color="#3b3460" />
      <Box args={[4.5, 0.2, 0.9]} position={[0, 0.9, -0.7]} color="#8a6a52" />
      <group position={[3.6, 0, 1.4]}>
        <Box args={[0.14, 3.6, 0.14]} position={[0, 1.8, 0]} color="#2b2838" />
        <mesh position={[0, 3.9, 0]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.65, 0.65, 0.12, 24]} />
          <meshBasicMaterial color={NEON_LIME} toneMapped={false} />
        </mesh>
      </group>
      {/* someone's stuff, set down in front of the shelter: tote, iced matcha, tangled wired earphones */}
      <ToteBag position={[-1.7, 0, 2.3]} rotation={[-0.12, 0.3, 0]} scale={1.8} />
      <IcedMatcha position={[-0.1, 0, 2.6]} scale={1.25} />
      <WiredEarphones
        left={[0.9, 0.14, 2.95]}
        right={[1.55, 0.14, 3.2]}
        split={[1.2, 0.07, 2.4]}
        cable={[
          [1.8, 0.06, 2.1],
          [2.35, 0.06, 2.5],
          [1.95, 0.06, 2.95],
          [2.45, 0.06, 3.3],
        ]}
        budSize={0.16}
        thickness={0.04}
      />
      {/* and a statue-sized filter coffee, because why not */}
      <FilterCoffee position={[-4.3, 0, 1.4]} scale={1.9} />
    </group>
  )
}

export function Campus() {
  const hand = useRef()
  useFrame((_, dt) => (hand.current.rotation.z -= dt * 0.6))
  return (
    <group>
      <Box args={[10, 4, 5]} position={[0, 2, -0.8]} color="#efe3cf" />
      <Box args={[10.6, 0.4, 5.6]} position={[0, 4.2, -0.8]} color="#a8473b" />
      {[-4, -2.4, -0.8, 0.8, 2.4, 4].map((x) => (
        <mesh key={x} position={[x, 1.9, 1.9]} castShadow>
          <cylinderGeometry args={[0.22, 0.26, 3.8, 10]} />
          <meshStandardMaterial color="#fff7ea" />
        </mesh>
      ))}
      <Box args={[2.4, 6, 2.4]} position={[0, 7, -0.8]} color="#e6d6bd" />
      <mesh position={[0, 11, -0.8]} castShadow>
        <coneGeometry args={[1.9, 2.2, 4]} />
        <meshStandardMaterial color="#a8473b" />
      </mesh>
      <group position={[0, 8.4, 0.42]}>
        <mesh>
          <circleGeometry args={[0.9, 24]} />
          <meshBasicMaterial color={[2.6, 2.4, 1.9]} toneMapped={false} />
        </mesh>
        <mesh ref={hand} position-z={0.02}>
          <boxGeometry args={[0.08, 1.5, 0.02]} />
          <meshBasicMaterial color="#1a1533" />
        </mesh>
      </group>
      {['#3a6ea5', '#d4ff3a', '#e94e5b'].map((c, i) => (
        <Box
          key={c}
          args={[1.6 - i * 0.15, 0.35, 1.1]}
          position={[-3.2, 0.18 + i * 0.36, 3.6]}
          rotation-y={i * 0.2}
          color={c}
        />
      ))}
      <Laptop position={[-3.2, 1.08, 3.6]} rotation-y={0.35} scale={0.85} />
      <IcedMatcha position={[-1.6, 0, 4]} scale={1.1} />
    </group>
  )
}

export function Arena() {
  const screen = useRef()
  const beams = useRef()
  const people = useRef()
  const crowd = useMemo(
    () => Array.from({ length: 16 }, (_, i) => [((i % 8) - 3.5) * 1.05, 0, 2.2 + Math.floor(i / 8) * 1.1]),
    [],
  )
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    screen.current.color.setRGB(0.6 + Math.sin(t) * 0.4, 0.5, 2 + Math.sin(t * 0.7) * 0.6)
    beams.current.children.forEach((b, i) => (b.rotation.z = Math.sin(t * 0.9 + i * 2) * 0.5))
    // When the villain crashes the hackathon, the crowd scatters off both sides (and drifts back afterwards).
    const fight = useStore.getState().cutscene?.id === 'community' && runtime.cutT >= 0
    const k = fight ? THREE.MathUtils.clamp((runtime.cutT - CUT.villainIn[0]) / 1.2, 0, 1) : 0
    people.current.children.forEach((m, i) => {
      const [x, , z] = crowd[i]
      const run = k * k * (7 + (i % 3))
      m.position.x = x + Math.sign(x) * run
      m.position.y = 0.75 + Math.abs(Math.sin(k * 14 + i)) * 0.25 * (k > 0 && k < 1 ? 1 : 0)
      m.position.z = z + run * 0.3
    })
    people.current.visible = k < 1 // the group, so it doesn't fight the per-mesh occlusion in Station.jsx
  })
  return (
    <group>
      <Box args={[10, 0.8, 4.5]} position={[0, 0.4, -1.6]} color="#2b2838" />
      <mesh position={[0, 3.6, -3.5]}>
        <planeGeometry args={[8.5, 4.5]} />
        <meshBasicMaterial ref={screen} toneMapped={false} />
      </mesh>
      <Box args={[9.4, 0.35, 0.35]} position={[0, 6.1, -3.5]} color="#9a9aa5" />
      {[-4.7, 4.7].map((x) => (
        <Box key={x} args={[0.35, 6.2, 0.35]} position={[x, 3.1, -3.5]} color="#9a9aa5" />
      ))}
      <group position={[2.8, 0.8, -1.4]}>
        <mesh position-y={0.5} castShadow>
          <cylinderGeometry args={[0.35, 0.2, 1, 12]} />
          <meshStandardMaterial color="#c9c9d6" metalness={0.8} roughness={0.25} />
        </mesh>
      </group>
      <group ref={beams}>
        {[-3.5, 3.5].map((x) => (
          <mesh key={x} position={[x, 6, -3]}>
            <coneGeometry args={[1.2, 10, 16, 1, true]} />
            <meshBasicMaterial
              color={[1.2, 1.4, 0.4]}
              transparent
              opacity={0.12}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>
      <group ref={people}>
        {crowd.map((p, i) => (
          <mesh key={i} position={[p[0], 0.75, p[2]]} castShadow>
            <capsuleGeometry args={[0.28, 0.8, 4, 8]} />
            <meshStandardMaterial color={['#e94e5b', '#3a6ea5', '#f2c230', '#efe3cf'][i % 4]} />
          </mesh>
        ))}
      </group>
      {/* hackathon table: laptops facing the crowd, filter coffee for the 3 a.m. stretch */}
      <mesh position={[-2.2, 1.05, -1.2]} castShadow>
        <boxGeometry args={[3.4, 0.5, 1.1]} />
        <meshStandardMaterial color="#efe3cf" />
      </mesh>
      <Laptop position={[-3.1, 1.3, -1.25]} scale={0.75} />
      <Laptop position={[-1.4, 1.3, -1.25]} scale={0.75} />
      <FilterCoffee position={[-2.25, 1.3, -0.95]} scale={0.32} steam={false} />
    </group>
  )
}

function Gear({ radius, teeth, speed, ...props }) {
  const ref = useRef()
  useFrame((_, dt) => (ref.current.rotation.z += dt * speed))
  return (
    <group ref={ref} {...props}>
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[radius, radius, 0.35, 24]} />
        <meshStandardMaterial color="#c3c3cf" metalness={0.7} roughness={0.35} />
      </mesh>
      {Array.from({ length: teeth }, (_, i) => {
        const a = (i / teeth) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * radius, Math.sin(a) * radius, 0]} rotation-z={a}>
            <boxGeometry args={[0.5, 0.35, 0.35]} />
            <meshStandardMaterial color="#c3c3cf" metalness={0.7} roughness={0.35} />
          </mesh>
        )
      })}
    </group>
  )
}

export function Workshop() {
  return (
    <group>
      <Box args={[8, 3.6, 6]} position={[0, 1.8, -0.8]} color="#5b5f6e" />
      {[-2.6, 0, 2.6].map((x) => (
        <mesh key={x} position={[x, 4.1, -0.8]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[1.55, 1.55, 6, 3]} />
          <meshStandardMaterial color="#c3002f" roughness={0.7} />
        </mesh>
      ))}
      <Box args={[3, 2.4, 0.1]} position={[0, 1.2, 2.25]} color="#2b2838" />
      <Gear radius={1.1} teeth={10} speed={1.2} position={[-2.4, 2.4, 2.4]} />
      <Gear radius={0.7} teeth={7} speed={-1.9} position={[-0.75, 3.05, 2.4]} />
      <Box args={[0.8, 5, 0.8]} position={[3, 3.5, -2.8]} color="#8f8aa0" />
      <mesh position={[2.6, 0.4, 3]} castShadow>
        <boxGeometry args={[0.9, 0.8, 0.9]} />
        <meshStandardMaterial color="#8a6a52" />
      </mesh>
      <FilterCoffee position={[2.6, 0.8, 3]} scale={0.55} />
    </group>
  )
}
