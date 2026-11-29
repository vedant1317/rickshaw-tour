// Stops 08–11: the pit lane (PitLane), the bazaar (toolbox), the drive-in (after hours), the post box (contact).
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import fontBold from '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff?url'
import { NEON_LIME } from '../Island.jsx'
import { FilmCamera, CafeTable, ToteBag, Turntable } from '../props/Things.jsx'
import { WiredEarphones, Phone } from '../props/Gadgets.jsx'

const Box = ({ args, color, ...props }) => (
  <mesh castShadow receiveShadow {...props}>
    <boxGeometry args={args} />
    <meshStandardMaterial color={color} roughness={0.8} />
  </mesh>
)

// The three databases PitLane benchmarks, racing at (playfully) different paces.
const CARS = [
  { name: 'PG', color: '#336791', speed: 0.9, lane: 0 },
  { name: 'MDB', color: '#47a248', speed: 1.05, lane: 1 },
  { name: 'DDB', color: '#7b5cff', speed: 0.8, lane: 2 },
]

export function PitLane() {
  const cars = useRef([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    CARS.forEach((c, i) => {
      const a = t * c.speed + i * 0.9
      const rx = 4.7 + c.lane * 1.1
      const rz = 2.9 + c.lane * 0.6
      const m = cars.current[i]
      m.position.set(Math.cos(a) * rx, 0.35, Math.sin(a) * rz - 1)
      m.rotation.y = Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz)
    })
  })
  return (
    <group>
      <group scale={[1.6, 1, 1]} position-z={-1}>
        <mesh rotation-x={-Math.PI / 2} position-y={0.05} receiveShadow>
          <ringGeometry args={[2.6, 4.6, 48]} />
          <meshStandardMaterial color="#2a2733" />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={0.06}>
          <ringGeometry args={[4.6, 4.8, 48]} />
          <meshStandardMaterial color="#e94e5b" />
        </mesh>
      </group>
      {CARS.map((c, i) => (
        <group key={c.name} ref={(m) => (cars.current[i] = m)}>
          <Box args={[0.8, 0.4, 1.5]} color={c.color} />
          <Box args={[0.6, 0.3, 0.6]} position={[0, 0.3, -0.15]} color="#1a1533" />
        </group>
      ))}
      <group position={[0, 0, 3.2]}>
        {[-3, 3].map((x) => (
          <Box key={x} args={[0.3, 4, 0.3]} position={[x, 2, 0]} color="#9a9aa5" />
        ))}
        <Box args={[6.6, 1, 0.3]} position={[0, 4.2, 0]} color="#1a1533" />
        <Text font={fontBold} fontSize={0.55} position={[0, 4.2, 0.17]} anchorX="center" anchorY="middle">
          PG · MDB · DDB
          <meshBasicMaterial color={NEON_LIME} toneMapped={false} />
        </Text>
      </group>
    </group>
  )
}

const STALLS = ['#e94e5b', '#f2c230', '#3a6ea5', '#d4ff3a', '#47a248', '#ff8a3d']

function Stall({ color, ...props }) {
  return (
    <group {...props}>
      <Box args={[2.4, 1, 1.2]} position={[0, 0.5, 0.4]} color="#8a6a52" />
      {[
        [-1.1, -0.2],
        [1.1, -0.2],
        [-1.1, 1],
        [1.1, 1],
      ].map(([x, z]) => (
        <Box key={`${x}${z}`} args={[0.1, 2.6, 0.1]} position={[x, 1.3, z]} color="#5a4330" />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <Box
          key={i}
          args={[0.62, 0.08, 1.8]}
          position={[-0.93 + i * 0.62, 2.75, 0.5]}
          rotation-x={0.35}
          color={i % 2 ? '#f7efe3' : color}
        />
      ))}
      {[-0.6, 0, 0.6].map((x) => (
        <mesh key={x} position={[x, 1.15, 0.4]} castShadow>
          <icosahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color={color} flatShading />
        </mesh>
      ))}
    </group>
  )
}

export function Bazaar() {
  return (
    <group>
      {STALLS.map((c, i) => {
        const a = ((i - 2.5) / 5) * 1.9
        return <Stall key={c} color={c} position={[Math.sin(a) * 5.6, 0, Math.cos(a) * 5.6 - 5]} rotation-y={a} />
      })}
      {Array.from({ length: 13 }, (_, i) => {
        const a = ((i - 6) / 12) * 1.9
        return (
          <mesh
            key={i}
            position={[Math.sin(a) * 4.8, 3.2 - Math.cos(((i - 6) / 6) * 1.4) * 0.3, Math.cos(a) * 4.8 - 5]}
          >
            <sphereGeometry args={[0.1, 6, 4]} />
            <meshBasicMaterial color={[3.6, 2.6, 1]} toneMapped={false} />
          </mesh>
        )
      })}
    </group>
  )
}

export function DriveIn() {
  const screen = useRef()
  const beacon = useRef()
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    screen.current.color.setHSL((t * 0.03) % 1, 0.55, 0.42).multiplyScalar(1.15)
    beacon.current.visible = Math.sin(t * 4) > 0
  })
  return (
    <group>
      <group position={[-1, 0, -2]}>
        <Box args={[9.4, 5.4, 0.3]} position={[0, 4.4, -0.2]} color="#1a1533" />
        <mesh position={[0, 4.4, 0]}>
          <planeGeometry args={[8.8, 4.8]} />
          <meshBasicMaterial ref={screen} toneMapped={false} />
        </mesh>
        <Text font={fontBold} fontSize={0.9} position={[0, 4.6, 0.02]} anchorX="center" anchorY="middle" maxWidth={8}>
          NOW SHOWING · 105 FILMS
          <meshBasicMaterial color="#120f2e" />
        </Text>
        {[-3.5, 3.5].map((x) => (
          <Box key={x} args={[0.35, 1.7, 0.35]} position={[x, 0.85, -0.2]} color="#2b2838" />
        ))}
      </group>
      <group position={[5, 0, -1.5]}>
        <mesh position-y={4.5} castShadow>
          <cylinderGeometry args={[0.06, 0.3, 9, 4]} />
          <meshStandardMaterial color="#9a9aa5" />
        </mesh>
        <mesh ref={beacon} position-y={9.1}>
          <sphereGeometry args={[0.2, 8, 6]} />
          <meshBasicMaterial color={[4, 0.4, 0.3]} toneMapped={false} />
        </mesh>
      </group>
      <group position={[-4.2, 0, 3]} rotation-y={0.4}>
        <RoundedBox args={[2.2, 1, 2.2]} radius={0.25} position-y={0.5} castShadow>
          <meshStandardMaterial color="#efe3cf" />
        </RoundedBox>
        <Text
          font={fontBold}
          fontSize={0.6}
          position={[0, 1.02, 0]}
          rotation-x={-Math.PI / 2}
          anchorX="center"
          anchorY="middle"
        >
          102
          <meshBasicMaterial color="#1a1533" />
        </Text>
      </group>
      {/* after-hours corner: vinyl on the turntable, a film camera, the tote */}
      <mesh position={[1.6, 0.4, 2.7]} castShadow>
        <boxGeometry args={[1.7, 0.8, 1.3]} />
        <meshStandardMaterial color="#5a4330" />
      </mesh>
      <Turntable position={[1.6, 0.8, 2.7]} rotation-y={-0.2} scale={0.95} />
      <FilmCamera position={[3.4, 0, 3.2]} rotation-y={-0.6} scale={1.1} />
      <ToteBag position={[-2.4, 0, 3.8]} rotation={[-0.15, 0.3, 0]} scale={1.2} print={'filter\ncoffee\nsupremacy'} />
      <Phone position={[-1.2, 0, 4.4]} rotation={[-1.45, 0, 0.4]} scale={0.7} glow="#ff8a6b" />
      <WiredEarphones
        left={[-0.6, 0.06, 4.9]}
        right={[-0.3, 0.06, 4.6]}
        split={[-0.7, 0.04, 4.4]}
        cable={[
          [-0.9, 0.04, 4.15],
          [-1.05, 0.06, 3.95],
        ]}
        budSize={0.09}
        thickness={0.02}
      />
    </group>
  )
}

export function PostBox() {
  const letter = useRef()
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    letter.current.position.y = 5.2 + Math.sin(t * 1.6) * 0.3
    letter.current.rotation.y = t * 0.8
  })
  return (
    <group>
      <mesh position-y={1.5} castShadow>
        <cylinderGeometry args={[0.9, 0.95, 3, 20]} />
        <meshStandardMaterial color="#c8102e" roughness={0.5} />
      </mesh>
      <mesh position-y={3}>
        <sphereGeometry args={[0.92, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#c8102e" roughness={0.5} />
      </mesh>
      <Box args={[1.92, 0.14, 1.92]} position={[0, 2.4, 0]} color="#1a1533" />
      <Box args={[0.8, 0.1, 0.1]} position={[0, 2.1, 0.92]} color="#1a1533" />
      <group ref={letter}>
        <Box args={[1.4, 0.9, 0.06]} color="#f7efe3" />
        <mesh position-z={0.04} rotation-z={Math.PI / 4} scale={[1, 1, 0.1]}>
          <boxGeometry args={[0.7, 0.7, 0.5]} />
          <meshStandardMaterial color="#e3d6c3" />
        </mesh>
      </group>
      <mesh rotation-x={-Math.PI / 2} position-y={0.05}>
        <ringGeometry args={[1.6, 1.8, 48]} />
        <meshBasicMaterial color={NEON_LIME} toneMapped={false} />
      </mesh>
      <group position={[2.2, 0, 0.6]} rotation-y={-0.4}>
        <Box args={[0.12, 2.2, 0.12]} position={[0, 1.1, 0]} color="#2b2838" />
        <Box args={[1.8, 0.9, 0.1]} position={[0, 2.4, 0]} color="#1a1533" />
        <Text font={fontBold} fontSize={0.34} position={[0, 2.4, 0.06]} anchorX="center" anchorY="middle">
          SAY HI →
          <meshBasicMaterial color={NEON_LIME} toneMapped={false} />
        </Text>
      </group>
      {/* "let's talk" works best over coffee (or matcha) */}
      <CafeTable position={[-3, 0, 0.5]} rotation-y={0.35} />
    </group>
  )
}
