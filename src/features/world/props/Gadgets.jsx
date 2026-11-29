// A stickered silver laptop, a phone, and wired earphones (the cable is a tube along any path you give it).
import { useMemo } from 'react'
import { RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import fontBold from '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff?url'

const ALU = { color: '#cfd2da', metalness: 0.3, roughness: 0.35 }
const SCREEN_BG = new THREE.Color(0.05, 0.05, 0.12)
const CODE = [
  new THREE.Color(1.4, 2, 0.35),
  new THREE.Color(0.5, 1.6, 2.2),
  new THREE.Color(2.2, 1, 0.8),
  new THREE.Color(1.6, 1.5, 1.4),
]

// Pseudo code lines: [indent, width, colour index]
const LINES = [
  [0, 0.5, 0],
  [0.08, 0.7, 1],
  [0.08, 0.45, 3],
  [0.16, 0.6, 2],
  [0.16, 0.35, 3],
  [0.08, 0.55, 1],
  [0, 0.25, 0],
  [0, 0.65, 3],
]

/** Open laptop, ~1.6 wide. The lid's back carries stickers. */
export function Laptop({ screen = 'code', ...props }) {
  return (
    <group {...props}>
      <RoundedBox args={[1.6, 0.06, 1.1]} radius={0.025} position-y={0.03} castShadow>
        <meshStandardMaterial {...ALU} />
      </RoundedBox>
      <mesh position={[0, 0.062, -0.12]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[1.36, 0.5]} />
        <meshStandardMaterial color="#26252c" />
      </mesh>
      <mesh position={[0, 0.062, 0.33]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.56, 0.3]} />
        <meshStandardMaterial color="#bfc2ca" />
      </mesh>
      <group position={[0, 0.06, -0.55]} rotation-x={-0.32}>
        <RoundedBox args={[1.6, 1.05, 0.04]} radius={0.02} position-y={0.525} castShadow>
          <meshStandardMaterial {...ALU} />
        </RoundedBox>
        <mesh position={[0, 0.53, 0.021]}>
          <planeGeometry args={[1.48, 0.92]} />
          <meshBasicMaterial color={SCREEN_BG} />
        </mesh>
        {screen === 'code' &&
          LINES.map(([indent, w, c], i) => (
            <mesh key={i} position={[-0.62 + indent + w / 2, 0.88 - i * 0.095, 0.023]}>
              <planeGeometry args={[w, 0.035]} />
              <meshBasicMaterial color={CODE[c]} toneMapped={false} />
            </mesh>
          ))}
        {screen === 'terminal' && (
          <Text
            font={fontBold}
            fontSize={0.075}
            position={[-0.68, 0.92, 0.024]}
            anchorX="left"
            anchorY="top"
            lineHeight={1.5}
          >
            {
              '$ python audit.py --env prod\n> root login: 0\n> MFA changes: 2\n> AdminAccess grants: 1\n> report: ready [ok]'
            }
            <meshBasicMaterial color={CODE[0]} toneMapped={false} />
          </Text>
        )}
        {/* stickers on the back of the lid */}
        <group position={[0, 0.5, -0.025]} rotation-y={Math.PI}>
          <mesh position={[-0.4, 0.15, 0]}>
            <circleGeometry args={[0.16, 20]} />
            <meshStandardMaterial color="#d4ff3a" />
          </mesh>
          <Text font={fontBold} fontSize={0.11} position={[-0.4, 0.15, 0.002]} anchorX="center" anchorY="middle">
            VW
            <meshBasicMaterial color="#1a1d05" />
          </Text>
          <mesh position={[0.35, 0.2, 0]} rotation-z={0.3}>
            <planeGeometry args={[0.42, 0.18]} />
            <meshStandardMaterial color="#e94e5b" />
          </mesh>
          <mesh position={[0.15, -0.2, 0]}>
            <circleGeometry args={[0.12, 6]} />
            <meshStandardMaterial color="#3a6ea5" />
          </mesh>
          <mesh position={[-0.2, -0.22, 0]} rotation-z={-0.2}>
            <planeGeometry args={[0.3, 0.12]} />
            <meshStandardMaterial color="#86b14a" />
          </mesh>
        </group>
      </group>
    </group>
  )
}

/** Phone standing ~1 unit tall, screen facing +z. */
export function Phone({ glow = '#7aa7ff', ...props }) {
  const screen = useMemo(() => new THREE.Color(glow).multiplyScalar(1.6), [glow])
  return (
    <group {...props}>
      <RoundedBox args={[0.5, 1, 0.06]} radius={0.06} position-y={0.5} castShadow>
        <meshStandardMaterial color="#3b3a44" metalness={0.3} roughness={0.35} />
      </RoundedBox>
      <mesh position={[0, 0.5, 0.032]}>
        <planeGeometry args={[0.44, 0.92]} />
        <meshBasicMaterial color={screen} toneMapped={false} />
      </mesh>
      <group position={[-0.1, 0.83, -0.035]}>
        <RoundedBox args={[0.2, 0.2, 0.03]} radius={0.04}>
          <meshStandardMaterial color="#2a2930" />
        </RoundedBox>
        {[
          [-0.045, 0.045],
          [-0.045, -0.045],
          [0.045, 0],
        ].map(([x, y]) => (
          <mesh key={`${x}${y}`} position={[x, y, -0.02]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.035, 0.035, 0.02, 12]} />
            <meshStandardMaterial color="#111" metalness={0.5} roughness={0.2} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

const v = (p) => new THREE.Vector3(...p)
const tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v)), pts.length * 12, r, 6, false)

function Bud({ position, look }) {
  const quat = useMemo(() => {
    const dir = v(look).sub(v(position)).normalize()
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
  }, [position, look])
  return (
    <group position={position} quaternion={quat}>
      <mesh castShadow>
        <sphereGeometry args={[1, 14, 10]} />
        <meshStandardMaterial color="#f6f6f4" roughness={0.3} />
      </mesh>
      <mesh position-y={1.1}>
        <cylinderGeometry args={[0.35, 0.5, 1.4, 10]} />
        <meshStandardMaterial color="#f6f6f4" roughness={0.3} />
      </mesh>
    </group>
  )
}

/**
 * Classic white wired earphones. `left`/`right` are bud positions, `split` the Y-splitter,
 * `cable` the main cable path after the splitter (last point gets the jack).
 */
export function WiredEarphones({ left, right, split, cable, budSize = 0.12, thickness = 0.025, ...props }) {
  const geos = useMemo(() => {
    const sag = (a, b) => [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.15 * budSize * 10, (a[2] + b[2]) / 2]
    return {
      l: tube([left, sag(left, split), split], thickness),
      r: tube([right, sag(right, split), split], thickness),
      main: tube([split, ...cable], thickness * 1.3),
    }
  }, [left, right, split, cable, budSize, thickness])
  const end = cable[cable.length - 1]
  const beforeEnd = cable[cable.length - 2] || split
  const jackQuat = useMemo(() => {
    const dir = v(end).sub(v(beforeEnd)).normalize()
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
  }, [end, beforeEnd])
  return (
    <group {...props}>
      {[geos.l, geos.r, geos.main].map((g, i) => (
        <mesh key={i} geometry={g} castShadow>
          <meshStandardMaterial color="#f2f2ef" roughness={0.4} />
        </mesh>
      ))}
      <group scale={budSize}>
        <Bud position={left.map((c) => c / budSize)} look={split.map((c) => c / budSize)} />
        <Bud position={right.map((c) => c / budSize)} look={split.map((c) => c / budSize)} />
      </group>
      <mesh position={split}>
        <cylinderGeometry args={[thickness * 2, thickness * 2, thickness * 6, 8]} />
        <meshStandardMaterial color="#f2f2ef" />
      </mesh>
      <group position={end} quaternion={jackQuat}>
        <mesh>
          <cylinderGeometry args={[thickness * 2.2, thickness * 2.2, thickness * 8, 10]} />
          <meshStandardMaterial color="#f2f2ef" />
        </mesh>
        <mesh position-y={thickness * 6}>
          <cylinderGeometry args={[thickness * 0.9, thickness * 0.9, thickness * 5, 8]} />
          <meshStandardMaterial color="#cfd2da" metalness={0.5} roughness={0.25} />
        </mesh>
      </group>
    </group>
  )
}
