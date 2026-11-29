// The dockyard on the sunset coast: a jetty, a container crane, stacked containers, and the cargo ship
// MV NEXT CHAPTER, smoking and rocking at its berth, about to sail. A small tag over the ship, shown only
// when you drive close, hints that Chapter 12 is coming soon. Local frame: +z faces the road, -z runs out to sea.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, Text } from '@react-three/drei'
import * as THREE from 'three'
import fontBold from '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff?url'
import { useStore } from '../../../lib/store.js'
import { shipHorn } from '../../../lib/audio.js'
import { mulberry32 } from '../../../lib/layout.js'
import { runtime } from '../../../lib/runtime.js'

const SEA_Y = -0.7
const PIER_Y = 0.35
const COAST = 9 // the grass edge is this far seaward of the spot
const PIER_END = 32
const SHIP = { x: 10, z: -(PIER_END + 7.4) }

const Box = ({ args, color, ...props }) => (
  <mesh castShadow receiveShadow {...props}>
    <boxGeometry args={args} />
    <meshStandardMaterial color={color} roughness={0.8} />
  </mesh>
)

function Jetty() {
  const piles = useMemo(() => {
    const list = []
    for (let z = -COAST - 2; z > -PIER_END; z -= 4) list.push([-1.6, z], [1.6, z])
    for (let x = -4; x <= 26; x += 5) list.push([x, -PIER_END - 0.4], [x, -PIER_END - 3.6])
    return list
  }, [])
  return (
    <group>
      <Box
        args={[3.6, 0.3, PIER_END - COAST + 2]}
        position={[0, PIER_Y, -(COAST + PIER_END) / 2 - 0.5]}
        color="#8a6a52"
      />
      <Box args={[32, 0.3, 4.4]} position={[11, PIER_Y, -PIER_END - 2]} color="#8a6a52" />
      {piles.map(([x, z]) => (
        <mesh key={`${x},${z}`} position={[x, -1, z]}>
          <cylinderGeometry args={[0.18, 0.18, 2.8, 6]} />
          <meshStandardMaterial color="#4a3a30" />
        </mesh>
      ))}
      {/* bollards with mooring ropes to the ship */}
      {[2, 18].map((x) => (
        <group key={x}>
          <mesh position={[x, PIER_Y + 0.35, -PIER_END - 3.8]}>
            <cylinderGeometry args={[0.18, 0.22, 0.5, 8]} />
            <meshStandardMaterial color="#1a1533" />
          </mesh>
          <mesh position={[x + 0.5, PIER_Y + 0.9, -PIER_END - 4.6]} rotation={[0.9, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 2, 4]} />
            <meshStandardMaterial color="#e6d6bd" />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Crane() {
  const hook = useRef()
  useFrame(({ clock }) => (hook.current.position.y = 5.2 + Math.sin(clock.elapsedTime * 0.6) * 1.2))
  return (
    <group position={[5, PIER_Y, -PIER_END - 2]}>
      {[
        [-1.8, -1.8],
        [1.8, -1.8],
        [-1.8, 1.8],
        [1.8, 1.8],
      ].map(([x, z]) => (
        <Box key={`${x}${z}`} args={[0.35, 10, 0.35]} position={[x, 5, z]} color="#f2c230" />
      ))}
      <Box args={[4, 0.5, 4]} position={[0, 10, 0]} color="#f2c230" />
      <Box args={[1.4, 1.2, 1.6]} position={[0, 10.8, 0.6]} color="#e94e5b" />
      {/* boom out over the ship */}
      <Box args={[0.6, 0.5, 14]} position={[0, 10.4, -6]} color="#f2c230" />
      <group ref={hook} position={[0, 5.2, -8]}>
        <mesh position-y={2.5}>
          <cylinderGeometry args={[0.03, 0.03, 5, 4]} />
          <meshStandardMaterial color="#2b2838" />
        </mesh>
        <Box args={[2.4, 1.2, 1.2]} position-y={-0.2} color="#3a6ea5" />
      </group>
    </group>
  )
}

const CONTAINER_COLORS = ['#e94e5b', '#3a6ea5', '#f2c230', '#47a248', '#ff8a3d', '#7b5cff', '#efe3cf']

function Containers({ spots, seed }) {
  const ref = useRef()
  const list = useMemo(() => {
    const rand = mulberry32(seed)
    return spots.flatMap(([x, z, layers, rot = 0]) =>
      Array.from({ length: layers }, (_, i) => ({
        p: [x, 1.3 + i * 2.6, z],
        r: rot,
        c: CONTAINER_COLORS[Math.floor(rand() * CONTAINER_COLORS.length)],
      })),
    )
  }, [spots, seed])
  useFrame(() => {
    if (ref.current.userData.done) return
    const o = new THREE.Object3D()
    const col = new THREE.Color()
    list.forEach((b, i) => {
      o.position.set(...b.p)
      o.rotation.set(0, b.r, 0)
      o.updateMatrix()
      ref.current.setMatrixAt(i, o.matrix)
      ref.current.setColorAt(i, col.set(b.c))
    })
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.instanceColor.needsUpdate = true
    ref.current.userData.done = true
  })
  return (
    <instancedMesh ref={ref} args={[null, null, list.length]} castShadow receiveShadow>
      <boxGeometry args={[2.4, 2.6, 6]} />
      <meshStandardMaterial roughness={0.7} />
    </instancedMesh>
  )
}

function Smoke() {
  const puffs = useRef([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    puffs.current.forEach((m, i) => {
      if (!m) return
      const k = (t * 0.18 + i / 7) % 1
      m.position.set(-k * 3.5, k * 7, Math.sin(t + i) * 0.4)
      m.scale.setScalar(0.5 + k * 2.2)
      m.material.opacity = 0.5 * (1 - k)
    })
  })
  return Array.from({ length: 7 }, (_, i) => (
    <mesh key={i} ref={(m) => (puffs.current[i] = m)}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#5b5566" transparent depthWrite={false} />
    </mesh>
  ))
}

/** MV NEXT CHAPTER: a cargo ship along local x, bow at +x, name on the coast-facing (+z) side. */
function Ship() {
  const rock = useRef()
  const wake = useRef()
  const lastHorn = useRef(0)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    rock.current.rotation.z = Math.sin(t * 0.5) * 0.015
    rock.current.rotation.x = Math.sin(t * 0.7) * 0.02
    rock.current.position.y = Math.sin(t * 0.6) * 0.15
    wake.current.material.opacity = 0.35 + Math.sin(t * 3) * 0.15
    // "About to sail": the horn sounds every so often while you're driving (if sound effects are on).
    const s = useStore.getState()
    if (t - lastHorn.current > 28 && s.sound && s.phase === 'play' && !s.cutscene) {
      lastHorn.current = t
      shipHorn()
    }
  })
  const deck = useMemo(() => {
    const rand = mulberry32(5)
    const out = []
    for (let x = -2; x <= 10; x += 2.6)
      for (const z of [-1.4, 1.4])
        for (let y = 0; y < 1 + Math.floor(rand() * 2); y++)
          out.push({ p: [x, 3.7 + y * 1.3, z], c: CONTAINER_COLORS[Math.floor(rand() * CONTAINER_COLORS.length)] })
    return out
  }, [])
  return (
    <group position={[SHIP.x, SEA_Y, SHIP.z]}>
      <group ref={rock}>
        {/* hull, waterline, pointed bow */}
        <Box args={[28, 3.6, 6]} position-y={1.2} color="#1f2a44" />
        <Box args={[28.1, 0.5, 6.05]} position-y={-0.4} color="#b22d2d" />
        <mesh position={[14, 1.2, 0]} rotation-y={Math.PI / 4} scale={[1, 1, 1]} castShadow>
          <boxGeometry args={[4.24, 3.6, 4.24]} />
          <meshStandardMaterial color="#1f2a44" roughness={0.8} />
        </mesh>
        <Box args={[28.4, 0.2, 6.2]} position-y={3.05} color="#e6d6bd" />
        {/* name on the side facing the jetty */}
        <Text
          font={fontBold}
          fontSize={0.9}
          position={[2, 1.8, 3.04]}
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.08}
        >
          MV NEXT CHAPTER
          <meshStandardMaterial color="#f4efe6" />
        </Text>
        {/* stern superstructure, bridge windows, funnel and smoke */}
        <Box args={[6, 5, 5.2]} position={[-10, 5.6, 0]} color="#efe3cf" />
        <mesh position={[-10, 6.8, 2.62]}>
          <planeGeometry args={[5.4, 0.7]} />
          <meshBasicMaterial color={[3, 2.4, 1.2]} toneMapped={false} />
        </mesh>
        <Box args={[6.6, 0.3, 5.8]} position={[-10, 8.25, 0]} color="#1a1533" />
        <mesh position={[-11.5, 10, 0]} castShadow>
          <cylinderGeometry args={[0.9, 1.0, 3.2, 12]} />
          <meshStandardMaterial color="#c8102e" />
        </mesh>
        <mesh position={[-11.5, 11.8, 0]}>
          <cylinderGeometry args={[0.92, 0.92, 0.6, 12]} />
          <meshStandardMaterial color="#141418" />
        </mesh>
        <group position={[-11.5, 12.2, 0]}>
          <Smoke />
        </group>
        {/* deck containers and a mast with lights */}
        {deck.map((b, i) => (
          <Box key={i} args={[2.4, 1.25, 2.6]} position={b.p} color={b.c} />
        ))}
        <mesh position={[12, 7, 0]}>
          <cylinderGeometry args={[0.1, 0.12, 7, 6]} />
          <meshStandardMaterial color="#c3c3cf" />
        </mesh>
        <mesh position={[12, 10.6, 0]}>
          <sphereGeometry args={[0.2, 8, 6]} />
          <meshBasicMaterial color={[4, 3.6, 2.4]} toneMapped={false} />
        </mesh>
        {/* port (red) and starboard (green) running lights */}
        <mesh position={[-7, 8.5, 2.9]}>
          <sphereGeometry args={[0.18, 8, 6]} />
          <meshBasicMaterial color={[4, 0.3, 0.3]} toneMapped={false} />
        </mesh>
        <mesh position={[-7, 8.5, -2.9]}>
          <sphereGeometry args={[0.18, 8, 6]} />
          <meshBasicMaterial color={[0.3, 4, 0.6]} toneMapped={false} />
        </mesh>
      </group>
      {/* churned water at the stern: the engines are already running */}
      <mesh ref={wake} rotation-x={-Math.PI / 2} position={[-17, 0.05, 0]}>
        <planeGeometry args={[6, 5]} />
        <meshBasicMaterial color="#f7e8d6" transparent depthWrite={false} />
      </mesh>
    </group>
  )
}

/**
 * The only "coming soon" hint: a small dashed tag over the ship that fades in when the rickshaw comes
 * close to the dock, so it reads as something you discover rather than an ad.
 */
function ProximityHint() {
  const anchor = useRef()
  const tag = useRef()
  const here = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    if (!anchor.current || !tag.current) return
    anchor.current.getWorldPosition(here)
    const d = Math.hypot(here.x - runtime.player.position.x, here.z - runtime.player.position.z)
    tag.current.style.opacity = String(THREE.MathUtils.clamp((30 - d) / 8, 0, 1))
  })
  return (
    <group ref={anchor}>
      <Html position={[SHIP.x, 13.5, SHIP.z]} center zIndexRange={[20, 0]} className="tag-anchor">
        <span ref={tag} className="tag tag--soon" style={{ opacity: 0 }}>
          <span className="tag__num">12</span>
          Coming soon
        </span>
      </Html>
    </group>
  )
}

export default function Dockyard() {
  return (
    <group>
      <ProximityHint />
      <Containers
        seed={21}
        spots={[
          [-6, -COAST - 2.2, 3],
          [-8.6, -COAST - 2.2, 2],
          [6, -COAST - 2.2, 2],
          [8.6, -COAST - 2.2, 3],
          [-4, -2.5, 1, Math.PI / 2],
        ]}
      />
      <Jetty />
      <Crane />
      <Ship />
    </group>
  )
}
