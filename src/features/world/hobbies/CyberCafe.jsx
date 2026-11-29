// A seaside cyber café: one tactical-shooter setup (crosshair on screen, RGB keyboard, headset, gaming chair).
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import fontBold from '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff?url'
import { NEON_LIME } from '../Island.jsx'

const PINK = new THREE.Color(3.4, 0.6, 2.2)
const CORAL = new THREE.Color(3.2, 0.8, 0.6)
const Box = ({ args, color, ...props }) => (
  <mesh castShadow receiveShadow {...props}>
    <boxGeometry args={args} />
    <meshStandardMaterial color={color} roughness={0.8} />
  </mesh>
)

function Monitor() {
  const ace = useRef()
  useFrame(({ clock }) => (ace.current.visible = clock.elapsedTime % 4 < 1.4))
  return (
    <group position={[0, 1.24, -1.75]}>
      <Box args={[0.08, 0.5, 0.08]} position-y={0.25} color="#1c1c21" />
      <Box args={[0.5, 0.04, 0.35]} position-y={0.02} color="#1c1c21" />
      <Box args={[1.7, 0.98, 0.06]} position-y={0.95} color="#1c1c21" />
      <mesh position={[0, 0.95, 0.035]}>
        <planeGeometry args={[1.6, 0.88]} />
        <meshBasicMaterial color="#26324a" />
      </mesh>
      {/* crosshair */}
      {[
        [0.09, 0, 0.1, 0.022],
        [-0.09, 0, 0.1, 0.022],
        [0, 0.09, 0.022, 0.1],
        [0, -0.09, 0.022, 0.1],
        [0, 0, 0.022, 0.022],
      ].map(([x, y, w, h]) => (
        <mesh key={`${x}${y}`} position={[x, 0.95 + y, 0.04]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial color={NEON_LIME} toneMapped={false} />
        </mesh>
      ))}
      <Text ref={ace} font={fontBold} fontSize={0.16} position={[0, 1.24, 0.04]} anchorX="center" anchorY="middle">
        ACE
        <meshBasicMaterial color={CORAL} toneMapped={false} />
      </Text>
    </group>
  )
}

function Desk() {
  const rgb = useRef()
  useFrame(({ clock }) => rgb.current.material.color.setHSL((clock.elapsedTime * 0.25) % 1, 1, 0.5).multiplyScalar(2.5))
  return (
    <group>
      <Box args={[3.2, 0.08, 1.2]} position={[0, 1.2, -1.5]} color="#1c1c21" />
      {[-1.5, 1.5].map((x) => (
        <Box key={x} args={[0.08, 1.2, 1.1]} position={[x, 0.6, -1.5]} color="#2b2838" />
      ))}
      <Monitor />
      {/* mouse pad, keyboard with RGB underglow, mouse */}
      <mesh position={[0.2, 1.245, -1.25]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[1.6, 0.55]} />
        <meshStandardMaterial color="#141418" />
      </mesh>
      <Box args={[0.85, 0.05, 0.28]} position={[-0.15, 1.27, -1.25]} color="#26252c" />
      <mesh ref={rgb} position={[-0.15, 1.25, -1.1]}>
        <boxGeometry args={[0.87, 0.02, 0.02]} />
        <meshBasicMaterial toneMapped={false} />
      </mesh>
      <RoundedBox args={[0.12, 0.05, 0.2]} radius={0.025} position={[0.7, 1.27, -1.2]}>
        <meshStandardMaterial color="#efe3cf" />
      </RoundedBox>
      {/* headset resting on the desk */}
      <group position={[-1.1, 1.24, -1.45]} rotation-y={0.5}>
        <mesh position-y={0.2}>
          <torusGeometry args={[0.2, 0.025, 6, 16, Math.PI]} />
          <meshStandardMaterial color="#1c1c21" />
        </mesh>
        {[-0.2, 0.2].map((x) => (
          <mesh key={x} position={[x, 0.12, 0]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.1, 0.1, 0.07, 14]} />
            <meshStandardMaterial color="#e94e5b" />
          </mesh>
        ))}
      </group>
      {/* gaming chair, swivelled aside so the screen shows from the road */}
      <group position={[1, 0, -0.35]} rotation-y={0.8}>
        <Box args={[0.9, 0.14, 0.85]} position-y={0.75} color="#18181d" />
        <Box args={[0.9, 1.4, 0.14]} position={[0, 1.5, 0.4]} rotation-x={0.1} color="#18181d" />
        <Box args={[0.92, 0.1, 0.16]} position={[0, 1.95, 0.42]} rotation-x={0.1} color="#d4ff3a" />
        <Box args={[0.1, 0.7, 0.1]} position-y={0.35} color="#2b2838" />
      </group>
    </group>
  )
}

export default function CyberCafe() {
  return (
    <group>
      <Box args={[7, 0.15, 5]} position-y={0.07} color="#2b2838" />
      <Box args={[7, 3.4, 0.2]} position={[0, 1.7, -2.4]} color="#3b3460" />
      {[-3.4, 3.4].map((x) => (
        <Box key={x} args={[0.2, 3.4, 3.6]} position={[x, 1.7, -0.7]} color="#3b3460" />
      ))}
      <Box args={[7.4, 0.4, 3.8]} position={[0, 3.6, -0.7]} color="#1a1533" />
      <group scale={1.2} position-z={0.1}>
        <Desk />
      </group>
      {/* neon fill so the setup reads from the road */}
      <pointLight position={[0, 2.9, 0.4]} color="#ff7ad9" intensity={14} distance={8} decay={1.6} />
      {/* poster on the inside wall */}
      <group position={[-3.28, 2.1, -0.6]} rotation-y={Math.PI / 2}>
        <mesh>
          <planeGeometry args={[1.3, 1.6]} />
          <meshStandardMaterial color="#e94e5b" />
        </mesh>
        <Text
          font={fontBold}
          fontSize={0.2}
          lineHeight={1.1}
          position-z={0.01}
          anchorX="center"
          anchorY="middle"
          textAlign="center"
        >
          {'5-STACK\nTONIGHT\n9 PM'}
          <meshBasicMaterial color="#120f2e" />
        </Text>
      </group>
      {/* neon sign */}
      <Text
        font={fontBold}
        fontSize={0.62}
        letterSpacing={0.06}
        position={[0, 4.25, 1.05]}
        anchorX="center"
        anchorY="middle"
      >
        CYBER CAFE
        <meshBasicMaterial color={PINK} toneMapped={false} />
      </Text>
      <Text font={fontBold} fontSize={0.2} position={[0, 3.6, 1.22]} anchorX="center" anchorY="middle">
        tactical shooters · Rs 40/hr
        <meshBasicMaterial color="#c9c2dd" />
      </Text>
    </group>
  )
}
