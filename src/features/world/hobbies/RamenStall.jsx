// A ramen yatai under sakura trees, with paper lanterns, a steaming bowl, a manga stack and falling petals.
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import fontBold from '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff?url'
import { Steam } from '../props/Drinks.jsx'
import { mulberry32 } from '../../../lib/layout.js'

const LANTERN = new THREE.Color(3.4, 0.7, 0.45)
const Box = ({ args, color, ...props }) => (
  <mesh castShadow receiveShadow {...props}>
    <boxGeometry args={args} />
    <meshStandardMaterial color={color} roughness={0.8} />
  </mesh>
)

function SakuraTree({ scale = 1, ...props }) {
  return (
    <group scale={scale} {...props}>
      <mesh position-y={1.3} rotation-z={0.08} castShadow>
        <cylinderGeometry args={[0.14, 0.24, 2.6, 7]} />
        <meshStandardMaterial color="#5a3d30" />
      </mesh>
      {[
        [0, 3, 0, 1.3, '#f6b6c8'],
        [0.9, 2.7, 0.3, 0.9, '#f3a3bb'],
        [-0.8, 2.8, -0.2, 1, '#f9c8d6'],
        [0.1, 3.6, -0.4, 0.8, '#f3a3bb'],
      ].map(([x, y, z, r, c]) => (
        <mesh key={`${x}${y}`} position={[x, y, z]} castShadow>
          <icosahedronGeometry args={[r, 0]} />
          <meshStandardMaterial color={c} flatShading roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

const PETALS = 70
function Petals() {
  const ref = useRef()
  const seeds = useMemo(() => {
    const rand = mulberry32(9)
    return Array.from({ length: PETALS }, () => ({
      x: (rand() - 0.5) * 9,
      z: (rand() - 0.5) * 8,
      speed: 0.35 + rand() * 0.4,
      phase: rand() * 10,
      spin: rand() * 3,
    }))
  }, [])
  const o = useMemo(() => new THREE.Object3D(), [])
  useLayoutEffect(() => {
    ref.current.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  }, [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    seeds.forEach((p, i) => {
      const k = (t * p.speed * 0.25 + p.phase) % 1
      o.position.set(p.x + Math.sin(t + p.phase) * 0.5, 4.6 - k * 4.6, p.z + Math.cos(t * 0.8 + p.phase) * 0.4)
      o.rotation.set(t * p.spin, t * p.spin * 0.7, 0)
      o.updateMatrix()
      ref.current.setMatrixAt(i, o.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[null, null, PETALS]}>
      <planeGeometry args={[0.14, 0.1]} />
      <meshBasicMaterial color="#ffc4d6" side={THREE.DoubleSide} />
    </instancedMesh>
  )
}

function RamenBowl(props) {
  return (
    <group {...props}>
      <mesh position-y={0.12}>
        <cylinderGeometry args={[0.32, 0.18, 0.24, 20]} />
        <meshStandardMaterial color="#b8282c" />
      </mesh>
      <mesh position-y={0.235} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.29, 20]} />
        <meshStandardMaterial color="#e0b070" />
      </mesh>
      {/* egg, naruto, nori */}
      <mesh position={[0.1, 0.24, 0.05]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.08, 14]} />
        <meshStandardMaterial color="#fff6e6" />
      </mesh>
      <mesh position={[0.1, 0.242, 0.05]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.04, 12]} />
        <meshStandardMaterial color="#f2a531" />
      </mesh>
      <mesh position={[-0.1, 0.242, 0.08]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.06, 12]} />
        <meshStandardMaterial color="#f7c9d6" />
      </mesh>
      <mesh position={[-0.05, 0.33, -0.18]} rotation-x={-0.2}>
        <planeGeometry args={[0.2, 0.22]} />
        <meshStandardMaterial color="#1f2b1f" side={THREE.DoubleSide} />
      </mesh>
      <Steam y={0.3} spread={0.08} />
    </group>
  )
}

function Yatai() {
  return (
    <group position={[0, 0, 0.2]}>
      <Box args={[3.2, 1.1, 1.3]} position-y={0.55} color="#8a5a3a" />
      <Box args={[3.4, 0.08, 1.5]} position-y={1.14} color="#c79a6b" />
      {[
        [-1.5, -0.55],
        [1.5, -0.55],
        [-1.5, 0.55],
        [1.5, 0.55],
      ].map(([x, z]) => (
        <Box key={`${x}${z}`} args={[0.1, 1.7, 0.1]} position={[x, 1.95, z]} color="#5a3d30" />
      ))}
      <Box args={[3.8, 0.14, 1.9]} position-y={2.85} color="#3b2a26" />
      {/* sign board */}
      <Box args={[2.4, 0.5, 0.08]} position={[0, 3.2, 0.7]} color="#efe3cf" />
      <Text
        font={fontBold}
        fontSize={0.34}
        letterSpacing={0.12}
        position={[0, 3.2, 0.75]}
        anchorX="center"
        anchorY="middle"
      >
        RAMEN
        <meshBasicMaterial color="#b8282c" />
      </Text>
      {/* noren curtains */}
      {[-1.05, 0, 1.05].map((x) => (
        <mesh key={x} position={[x, 2.45, 0.78]}>
          <planeGeometry args={[0.95, 0.7]} />
          <meshStandardMaterial color="#2b3a6e" side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* paper lanterns */}
      {[-1.75, 1.75].map((x) => (
        <mesh key={x} position={[x, 2.35, 0.8]} scale={[1, 1.35, 1]}>
          <sphereGeometry args={[0.24, 14, 10]} />
          <meshBasicMaterial color={LANTERN} toneMapped={false} />
        </mesh>
      ))}
      <RamenBowl position={[0.5, 1.18, 0.35]} />
      {/* manga stack */}
      {['#f4efe6', '#1c1c21', '#f4efe6', '#e94e5b'].map((c, i) => (
        <Box key={i} args={[0.42, 0.07, 0.6]} position={[-1, 1.22 + i * 0.075, 0.3]} rotation-y={i * 0.12} color={c} />
      ))}
      {/* stools */}
      {[-0.9, 0, 0.9].map((x) => (
        <group key={x} position={[x, 0, 1.25]}>
          <mesh position-y={0.7}>
            <cylinderGeometry args={[0.24, 0.24, 0.08, 14]} />
            <meshStandardMaterial color="#b8282c" />
          </mesh>
          <mesh position-y={0.35}>
            <cylinderGeometry args={[0.04, 0.04, 0.7, 6]} />
            <meshStandardMaterial color="#2b2838" />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export default function RamenStall() {
  return (
    <group>
      <Yatai />
      <SakuraTree position={[-3.1, 0, -1.9]} scale={1.1} />
      <SakuraTree position={[3, 0, -2.2]} scale={1.25} />
      <SakuraTree position={[0.4, 0, -3.3]} scale={0.9} />
      <Petals />
    </group>
  )
}
