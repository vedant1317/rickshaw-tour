// Open-air beach gym (Juhu-style): squat rack, bench, dumbbells, kettlebell, pull-up bar with a swinging heavy bag.
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import fontBold from '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff?url'
import { NEON_LIME } from '../Island.jsx'

const STEEL = { color: '#b9bcc6', metalness: 0.4, roughness: 0.3 }
const Box = ({ args, color, ...props }) => (
  <mesh castShadow receiveShadow {...props}>
    <boxGeometry args={args} />
    <meshStandardMaterial color={color} roughness={0.8} />
  </mesh>
)
const Bar = ({ length, ...props }) => (
  <mesh rotation-z={Math.PI / 2} castShadow {...props}>
    <cylinderGeometry args={[0.04, 0.04, length, 8]} />
    <meshStandardMaterial {...STEEL} />
  </mesh>
)
const Plate = ({ r, color, ...props }) => (
  <mesh rotation-z={Math.PI / 2} castShadow {...props}>
    <cylinderGeometry args={[r, r, 0.12, 20]} />
    <meshStandardMaterial color={color} roughness={0.6} />
  </mesh>
)

function Barbell(props) {
  return (
    <group {...props}>
      <Bar length={2.8} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Plate r={0.45} color="#c8262c" position-x={s * 1.0} />
          <Plate r={0.38} color="#3a6ea5" position-x={s * 1.14} />
        </group>
      ))}
    </group>
  )
}

function Dumbbell(props) {
  return (
    <group {...props}>
      <Bar length={0.5} />
      {[-0.3, 0.3].map((x) => (
        <mesh key={x} position-x={x} rotation-z={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.13, 0.13, 0.14, 6]} />
          <meshStandardMaterial color="#1c1c21" roughness={0.7} />
        </mesh>
      ))}
    </group>
  )
}

export default function BeachGym() {
  const bag = useRef()
  useFrame(({ clock }) => (bag.current.rotation.z = Math.sin(clock.elapsedTime * 1.7) * 0.18))
  return (
    <group>
      <Box args={[9, 0.12, 7]} position-y={0.06} color="#2c2a33" />

      {/* squat rack with a loaded barbell */}
      <group position={[-1.8, 0.12, -2]}>
        {[-1.1, 1.1].map((x) => (
          <Box key={x} args={[0.14, 3, 0.14]} position={[x, 1.5, 0]} color="#2b2838" />
        ))}
        <Box args={[2.4, 0.12, 0.14]} position={[0, 3, 0]} color="#2b2838" />
        <Barbell position={[0, 1.75, 0.15]} />
      </group>

      {/* flat bench */}
      <group position={[2.2, 0.12, -1.6]}>
        <Box args={[0.55, 0.16, 1.9]} position-y={0.55} color="#18181d" />
        {[-0.7, 0.7].map((z) => (
          <Box key={z} args={[0.4, 0.5, 0.1]} position={[0, 0.25, z]} color="#2b2838" />
        ))}
      </group>

      {/* dumbbell rack, plus the shaker on top */}
      <group position={[2.4, 0.12, 1.8]} rotation-y={-0.2}>
        <Box args={[2.2, 0.5, 0.6]} position-y={0.25} color="#2b2838" />
        {[-0.75, -0.25, 0.25, 0.75].map((x) => (
          <Dumbbell key={x} position={[x, 0.65, 0]} rotation-y={Math.PI / 2} />
        ))}
        <mesh position={[0.9, 0.93, -0.15]} castShadow>
          <cylinderGeometry args={[0.13, 0.12, 0.45, 12]} />
          <meshStandardMaterial color="#efe3cf" />
        </mesh>
        <mesh position={[0.9, 1.19, -0.15]}>
          <cylinderGeometry args={[0.11, 0.13, 0.08, 12]} />
          <meshStandardMaterial color={NEON_LIME} toneMapped={false} />
        </mesh>
      </group>

      {/* kettlebell */}
      <group position={[-0.2, 0.12, 2]}>
        <mesh position-y={0.3} castShadow>
          <sphereGeometry args={[0.3, 16, 12]} />
          <meshStandardMaterial color="#d4ff3a" roughness={0.6} />
        </mesh>
        <mesh position-y={0.62}>
          <torusGeometry args={[0.17, 0.045, 8, 16, Math.PI]} />
          <meshStandardMaterial color="#1c1c21" />
        </mesh>
      </group>

      {/* pull-up bar with a heavy bag */}
      <group position={[-3.4, 0.12, 1.4]}>
        {[-0.9, 0.9].map((z) => (
          <Box key={z} args={[0.14, 3.2, 0.14]} position={[0, 1.6, z]} color="#2b2838" />
        ))}
        <mesh position-y={3.15} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.05, 0.05, 1.95, 8]} />
          <meshStandardMaterial {...STEEL} />
        </mesh>
        <group ref={bag} position-y={3.1}>
          <mesh position-y={-0.5}>
            <cylinderGeometry args={[0.015, 0.015, 1, 4]} />
            <meshStandardMaterial color="#1c1c21" />
          </mesh>
          <mesh position-y={-1.65} castShadow>
            <cylinderGeometry args={[0.32, 0.32, 1.3, 14]} />
            <meshStandardMaterial color="#c8262c" roughness={0.5} />
          </mesh>
        </group>
      </group>

      {/* sign */}
      <group position={[3.8, 0, -3]} rotation-y={-0.5}>
        <Box args={[0.12, 2.4, 0.12]} position-y={1.2} color="#2b2838" />
        <Box args={[2, 0.8, 0.1]} position-y={2.6} color="#1a1533" />
        <Text font={fontBold} fontSize={0.3} position={[0, 2.7, 0.06]} anchorX="center" anchorY="middle">
          OPEN GYM
          <meshBasicMaterial color={NEON_LIME} toneMapped={false} />
        </Text>
        <Text font={fontBold} fontSize={0.15} position={[0, 2.42, 0.06]} anchorX="center" anchorY="middle">
          no rest days
          <meshBasicMaterial color="#c9c2dd" />
        </Text>
      </group>
    </group>
  )
}
