// Tote bag, turntable, film camera and a two-seat café table.
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'
import fontBold from '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff?url'
import { FilterCoffee, IcedMatcha } from './Drinks.jsx'

/** Canvas tote, ~1 unit tall, print facing +z. */
export function ToteBag({ print = 'matcha &\nmerge\nconflicts', ...props }) {
  return (
    <group {...props}>
      <mesh position-y={0.45} castShadow>
        <boxGeometry args={[0.85, 0.9, 0.14]} />
        <meshStandardMaterial color="#efe6d2" roughness={1} />
      </mesh>
      {[-0.2, 0.2].map((x) => (
        <mesh key={x} position={[x, 0.9, 0]} rotation-y={Math.PI / 2}>
          <torusGeometry args={[0.16, 0.025, 6, 16, Math.PI]} />
          <meshStandardMaterial color="#e3d7bd" roughness={1} />
        </mesh>
      ))}
      <Text
        font={fontBold}
        fontSize={0.1}
        lineHeight={1.05}
        position={[0, 0.45, 0.072]}
        anchorX="center"
        anchorY="middle"
        textAlign="center"
      >
        {print}
        <meshBasicMaterial color="#2f5d2a" />
      </Text>
    </group>
  )
}

/** Record player with a spinning vinyl. ~1.4 wide. */
export function Turntable(props) {
  const disc = useRef()
  useFrame((_, dt) => (disc.current.rotation.y -= dt * 3.5))
  return (
    <group {...props}>
      <RoundedBox args={[1.4, 0.2, 1.1]} radius={0.04} position-y={0.1} castShadow>
        <meshStandardMaterial color="#8a5a3a" roughness={0.7} />
      </RoundedBox>
      <group ref={disc} position={[-0.12, 0.22, 0]}>
        <mesh>
          <cylinderGeometry args={[0.45, 0.45, 0.03, 32]} />
          <meshStandardMaterial color="#141418" roughness={0.3} />
        </mesh>
        <mesh position-y={0.017}>
          <cylinderGeometry args={[0.15, 0.15, 0.005, 20]} />
          <meshStandardMaterial color="#d4ff3a" />
        </mesh>
        <mesh position={[0.06, 0.021, 0]}>
          <boxGeometry args={[0.05, 0.002, 0.05]} />
          <meshStandardMaterial color="#1a1d05" />
        </mesh>
      </group>
      <mesh position={[0.5, 0.27, 0.3]} rotation-y={0.5}>
        <boxGeometry args={[0.04, 0.04, 0.7]} />
        <meshStandardMaterial color="#cfd2da" metalness={0.4} roughness={0.3} />
      </mesh>
      <mesh position={[0.5, 0.26, -0.35]}>
        <cylinderGeometry args={[0.07, 0.07, 0.1, 12]} />
        <meshStandardMaterial color="#cfd2da" metalness={0.4} roughness={0.3} />
      </mesh>
    </group>
  )
}

/** Compact film camera, ~0.9 wide, lens facing +z. */
export function FilmCamera(props) {
  return (
    <group {...props}>
      <RoundedBox args={[0.9, 0.3, 0.32]} radius={0.04} position-y={0.15} castShadow>
        <meshStandardMaterial color="#1c1c21" roughness={0.8} />
      </RoundedBox>
      <RoundedBox args={[0.9, 0.22, 0.32]} radius={0.04} position-y={0.41}>
        <meshStandardMaterial color="#cfd2da" metalness={0.4} roughness={0.3} />
      </RoundedBox>
      <mesh position={[0, 0.26, 0.22]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.15, 0.17, 0.14, 20]} />
        <meshStandardMaterial color="#26252c" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.26, 0.295]}>
        <circleGeometry args={[0.1, 20]} />
        <meshStandardMaterial color="#3a4a7a" metalness={0.6} roughness={0.1} />
      </mesh>
      <mesh position={[0.3, 0.44, 0.165]}>
        <planeGeometry args={[0.16, 0.1]} />
        <meshBasicMaterial color={[2.6, 2.6, 2.4]} toneMapped={false} />
      </mesh>
      <mesh position={[-0.28, 0.55, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.06, 12]} />
        <meshStandardMaterial color="#1c1c21" />
      </mesh>
    </group>
  )
}

/** Round café table with two stools, a filter coffee and an iced matcha. */
export function CafeTable({ sign = 'COFFEE CHAT?', ...props }) {
  return (
    <group {...props}>
      <mesh position-y={1.3} castShadow receiveShadow>
        <cylinderGeometry args={[0.95, 0.95, 0.08, 28]} />
        <meshStandardMaterial color="#efe3cf" roughness={0.6} />
      </mesh>
      <mesh position-y={0.65}>
        <cylinderGeometry args={[0.07, 0.07, 1.3, 8]} />
        <meshStandardMaterial color="#2b2838" />
      </mesh>
      <mesh position-y={0.03}>
        <cylinderGeometry args={[0.45, 0.45, 0.06, 16]} />
        <meshStandardMaterial color="#2b2838" />
      </mesh>
      {[-1.35, 1.35].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position-y={0.85} castShadow>
            <cylinderGeometry args={[0.38, 0.38, 0.08, 16]} />
            <meshStandardMaterial color="#c8262c" />
          </mesh>
          <mesh position-y={0.42}>
            <cylinderGeometry args={[0.05, 0.05, 0.85, 6]} />
            <meshStandardMaterial color="#2b2838" />
          </mesh>
        </group>
      ))}
      <FilterCoffee position={[-0.4, 1.34, 0.15]} scale={0.6} />
      <IcedMatcha position={[0.38, 1.34, -0.1]} scale={0.6} />
      <group position={[0, 0, -1.1]}>
        <mesh position-y={1.1}>
          <boxGeometry args={[0.08, 2.2, 0.08]} />
          <meshStandardMaterial color="#2b2838" />
        </mesh>
        <mesh position-y={2.35}>
          <boxGeometry args={[1.9, 0.6, 0.08]} />
          <meshStandardMaterial color="#1a1533" />
        </mesh>
        <Text font={fontBold} fontSize={0.26} position={[0, 2.35, 0.05]} anchorX="center" anchorY="middle">
          {sign}
          <meshBasicMaterial color={[1.4, 2, 0.35]} toneMapped={false} />
        </Text>
      </group>
    </group>
  )
}
