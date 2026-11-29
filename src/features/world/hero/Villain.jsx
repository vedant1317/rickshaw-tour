// Voxel villains. Each variant is a list of cubes (one instanced mesh for the body, one glowing mesh for
// eyes/flames), so they can rise in, flinch and shatter into flying voxels cheaply.
// Parts: { p: [x,y,z], s: size or [sx,sy,sz], c: colour, glow?, r?: [rx,ry,rz], ring?, orbit?, hand?, flicker? }
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mulberry32 } from '../../../lib/layout.js'

const EYE = '#ff2d4a'
const eyes = (y, z, gap = 0.22, size = [0.16, 0.08, 0.04], c = EYE) => [
  { p: [-gap, y, z], s: size, c, glow: true },
  { p: [gap, y, z], s: size, c, glow: true },
]

const VARIANTS = {
  // Snooze: an angry alarm clock with bells.
  alarm: () => [
    { p: [0, 0.8, 0], s: [1.3, 1.1, 0.8], c: '#e9e3d2' },
    { p: [0, 0.8, 0.41], s: [1.0, 0.8, 0.04], c: '#1b1830' },
    ...eyes(0.95, 0.44),
    { p: [0, 0.6, 0.44], s: [0.5, 0.08, 0.04], c: EYE, glow: true },
    { p: [-0.45, 1.5, 0], s: [0.42, 0.3, 0.42], c: '#c0c4cc' },
    { p: [0.45, 1.5, 0], s: [0.42, 0.3, 0.42], c: '#c0c4cc' },
    { p: [0, 1.45, 0], s: [0.1, 0.35, 0.1], c: '#8f8aa0' },
    { p: [-0.4, 0.12, 0], s: [0.16, 0.25, 0.16], c: '#2b2838' },
    { p: [0.4, 0.12, 0], s: [0.16, 0.25, 0.16], c: '#2b2838' },
  ],
  // The Backlog: a teetering stack of unread books with paper arms.
  stack: () => [
    ...['#f4efe6', '#3a6ea5', '#e94e5b', '#f2c230', '#f4efe6', '#47a248', '#3a6ea5'].map((c, i) => ({
      p: [Math.sin(i * 1.7) * 0.12, 0.15 + i * 0.25, 0],
      s: [1.3 - i * 0.06, 0.22, 0.95],
      c,
      r: [0, Math.sin(i * 2.3) * 0.25, 0],
    })),
    ...eyes(1.68, 0.47),
    { p: [-0.95, 1.1, 0], s: [0.6, 0.12, 0.42], c: '#f4efe6', r: [0, 0, 0.4] },
    { p: [0.95, 1.1, 0], s: [0.6, 0.12, 0.42], c: '#f4efe6', r: [0, 0, -0.4] },
  ],
  // Imposter: a shadow copy of the hero, hat and all.
  shadow: () => [
    { p: [-0.15, 0.45, 0], s: [0.3, 0.9, 0.3], c: '#24123d' },
    { p: [0.15, 0.45, 0], s: [0.3, 0.9, 0.3], c: '#24123d' },
    { p: [0, 1.35, 0], s: [0.6, 0.9, 0.3], c: '#2c1650' },
    { p: [-0.45, 1.35, 0], s: [0.3, 0.9, 0.3], c: '#24123d' },
    { p: [0.45, 1.35, 0], s: [0.3, 0.9, 0.3], c: '#24123d' },
    { p: [0, 2.1, 0], s: 0.6, c: '#1a0d2e' },
    { p: [0, 2.43, 0], s: [1.05, 0.06, 1.05], c: '#140a24' },
    { p: [0, 2.6, 0], s: [0.64, 0.3, 0.64], c: '#140a24' },
    ...eyes(2.13, 0.31, 0.14, [0.14, 0.06, 0.02]),
  ],
  // Lag Beast: a core with a loading-spinner ring that never stops.
  spinner: () => [
    { p: [0, 1.3, 0], s: 0.8, c: '#3b3460' },
    ...eyes(1.38, 0.41, 0.18),
    ...Array.from({ length: 10 }, (_, i) => ({
      p: [0, 1.3, 0],
      s: 0.3,
      c: new THREE.Color('#5b5f6e').lerp(new THREE.Color('#ffffff'), i / 9).getStyle(),
      ring: { r: 1.25, a0: (i / 10) * Math.PI * 2, w: 5 },
    })),
  ],
  // Rogue Root: a hooded intruder holding a glowing root key.
  hood: () => [
    { p: [0, 0.25, 0], s: [1.2, 0.5, 1.0], c: '#1b1d2b' },
    { p: [0, 0.75, 0], s: [1.0, 0.5, 0.85], c: '#20233a' },
    { p: [0, 1.25, 0], s: [0.85, 0.5, 0.75], c: '#1b1d2b' },
    { p: [0, 1.85, 0], s: [0.8, 0.7, 0.8], c: '#20233a' },
    { p: [0, 1.8, 0.41], s: [0.5, 0.4, 0.04], c: '#05040a' },
    ...eyes(1.83, 0.44, 0.12, [0.1, 0.05, 0.02]),
    { p: [0.65, 1.1, 0.3], s: [0.08, 0.6, 0.08], c: EYE, glow: true },
    { p: [0.65, 1.45, 0.3], s: [0.26, 0.26, 0.08], c: EYE, glow: true },
  ],
  // Spam Swarm: envelopes orbiting a furious @.
  swarm: (rand) => [
    { p: [0, 1.4, 0], s: 0.6, c: '#e94e5b' },
    ...eyes(1.48, 0.31, 0.13, [0.12, 0.06, 0.02], '#fff3a0'),
    ...Array.from({ length: 22 }, (_, i) => ({
      p: [0, 0.8 + rand() * 1.3, 0],
      s: [0.32, 0.22, 0.04],
      c: i % 4 ? '#f4efe6' : '#e94e5b',
      orbit: { r: 0.8 + rand() * 0.7, a0: rand() * Math.PI * 2, w: 1.5 + rand() * 2 },
    })),
  ],
  // Fog of Doubt: a drifting cloud of grey cubes with lamp eyes.
  fog: (rand) => [
    ...Array.from({ length: 14 }, () => ({
      p: [(rand() - 0.5) * 1.8, 0.7 + rand() * 1.4, (rand() - 0.5) * 1.0],
      s: 0.55 + rand() * 0.45,
      c: rand() > 0.5 ? '#9aa0b5' : '#b9bdd0',
      orbit: { r: 0.12, a0: rand() * 6, w: 0.8 },
    })),
    ...eyes(1.6, 0.75, 0.25, [0.18, 0.1, 0.04], '#ffd27a'),
  ],
  // p99 Spike: a latency histogram with one monstrous bar.
  spike: () => [
    ...[0.4, 0.5, 0.45, 0.6, 0.5, 2.6, 0.55].map((h, i) => ({
      p: [-0.9 + i * 0.3, h / 2, 0],
      s: [0.26, h, 0.3],
      c: i === 5 ? '#e23b3b' : '#47a2ff',
    })),
    { p: [0.6, 2.7, 0], s: 0.3, c: '#e23b3b', r: [0.6, 0.6, 0.6] },
    ...eyes(2.3, 0.17, 0.06, [0.08, 0.06, 0.02], '#fff3a0'),
  ],
  // Dependency Hell: a knot of mismatched packages.
  tangle: () => [
    { p: [0, 1.4, 0], s: 0.5, c: '#1b1830' },
    ...eyes(1.45, 0.26, 0.11, [0.1, 0.05, 0.02]),
    ...Array.from({ length: 30 }, (_, i) => {
      const t = (i / 30) * Math.PI * 2
      const k = 0.36
      return {
        p: [
          (Math.sin(t) + 2 * Math.sin(2 * t)) * k,
          1.4 + (Math.cos(t) - 2 * Math.cos(2 * t)) * k,
          -Math.sin(3 * t) * k,
        ],
        s: 0.24,
        c: ['#e94e5b', '#f2c230', '#3a6ea5', '#47a248', '#ff8a3d', '#d4ff3a'][i % 6],
      }
    }),
  ],
  // Burnout: a flickering voxel flame with hollow eyes.
  flame: () => [
    ...[
      [5, 0.2],
      [4, 0.55],
      [3, 0.9],
      [2, 1.25],
      [1, 1.6],
    ].flatMap(([n, y], row) =>
      Array.from({ length: n }, (_, i) => ({
        p: [(i - (n - 1) / 2) * 0.34, y, 0],
        s: 0.34,
        c: ['#ff3d1f', '#ff5a1f', '#ff8a1f', '#ffb21f', '#ffd23d'][row],
        glow: true,
        flicker: true,
      })),
    ),
    { p: [-0.17, 0.95, 0.18], s: [0.12, 0.12, 0.02], c: '#120a0c' },
    { p: [0.17, 0.95, 0.18], s: [0.12, 0.12, 0.02], c: '#120a0c' },
  ],
  // THE DEADLINE: the final boss, a horned clock-faced tyrant.
  clock: () => [
    { p: [-0.6, 0.3, 0], s: [0.5, 0.6, 0.5], c: '#1a1533' },
    { p: [0.6, 0.3, 0], s: [0.5, 0.6, 0.5], c: '#1a1533' },
    { p: [0, 1.7, 0], s: [2.2, 2.2, 1.0], c: '#1a1533' },
    { p: [0, 1.7, 0.51], s: [1.8, 1.8, 0.04], c: '#f4efe6' },
    ...Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2
      return {
        p: [Math.sin(a) * 0.75, 1.7 + Math.cos(a) * 0.75, 0.54],
        s: [0.08, 0.14, 0.02],
        c: '#1a1533',
        r: [0, 0, -a],
      }
    }),
    { p: [0, 1.7, 0.56], s: [0.07, 0.72, 0.03], c: '#1a1533', hand: { len: 0.72, w: 6 } },
    { p: [0, 1.7, 0.57], s: [0.1, 0.48, 0.03], c: '#c8102e', hand: { len: 0.48, w: 0.9 } },
    ...eyes(2.25, 0.55, 0.42, [0.26, 0.1, 0.03]),
    { p: [-1.45, 1.5, 0], s: [0.5, 1.4, 0.5], c: '#241d45' },
    { p: [1.45, 1.5, 0], s: [0.5, 1.4, 0.5], c: '#241d45' },
    { p: [-0.95, 3.05, 0], s: [0.3, 0.8, 0.3], c: '#e23b3b', r: [0, 0, 0.45] },
    { p: [0.95, 3.05, 0], s: [0.3, 0.8, 0.3], c: '#e23b3b', r: [0, 0, -0.45] },
  ],
}

const sizeOf = (s) => (Array.isArray(s) ? s : [s, s, s])
const GLOW_BOOST = 2.6
const o = new THREE.Object3D()

/** A villain built from cubes. `state` comes from villainState(t); `t` drives idle motion. */
export default function Villain({ variant, boss = false, stateRef, timeRef, opacity = 1 }) {
  const body = useRef()
  const glow = useRef()
  const group = useRef()
  const { solid, lit, seeds } = useMemo(() => {
    const parts = VARIANTS[variant](mulberry32(variant.length * 97))
    const rand = mulberry32(13)
    const c = new THREE.Vector3()
    parts.forEach((p) => c.add(new THREE.Vector3(...p.p)))
    c.divideScalar(parts.length)
    // Each cube flies outward from the centre (plus a bit of chaos) when the villain shatters.
    const seed = (p) => {
      const dir = new THREE.Vector3(...p.p)
        .sub(c)
        .add(new THREE.Vector3(rand() - 0.5, rand(), rand() - 0.5))
        .normalize()
      return { dir, speed: 3 + rand() * 4, spin: new THREE.Vector3(rand() * 9, rand() * 9, rand() * 9) }
    }
    return {
      solid: parts.filter((p) => !p.glow),
      lit: parts.filter((p) => p.glow),
      seeds: new Map(parts.map((p) => [p, seed(p)])),
    }
  }, [variant])

  useLayoutEffect(() => {
    const col = new THREE.Color()
    solid.forEach((p, i) => body.current.setColorAt(i, col.set(p.c)))
    lit.forEach((p, i) => glow.current.setColorAt(i, col.set(p.c).multiplyScalar(GLOW_BOOST)))
    for (const m of [body.current, glow.current]) if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [solid, lit])

  useFrame(() => {
    const s = stateRef.current
    const t = timeRef.current
    group.current.visible = s.visible
    if (!s.visible) return
    const scale = (boss ? 1.3 : 1) * (0.3 + 0.7 * s.appear)
    group.current.position.set(
      Math.sin(t * 90) * 0.14 * s.shake,
      -2.5 * (1 - s.appear) + 0.35 + Math.sin(t * 2) * 0.08,
      0,
    )
    group.current.scale.setScalar(scale)
    group.current.rotation.x = (s.lean ?? 0) * 0.28 // lunges at the hero as it fires

    const T = s.explode * 1.3 // seconds since the slash
    const place = (mesh, parts) =>
      parts.forEach((p, i) => {
        const [sx, sy, sz] = sizeOf(p.s)
        o.position.set(...p.p)
        o.rotation.set(...(p.r || [0, 0, 0]))
        o.scale.set(sx, sy, sz)
        if (p.ring) {
          const a = p.ring.a0 - t * p.ring.w
          o.position.x += Math.cos(a) * p.ring.r
          o.position.y += Math.sin(a) * p.ring.r
        }
        if (p.orbit) {
          const a = p.orbit.a0 + t * p.orbit.w
          o.position.x += Math.cos(a) * p.orbit.r
          o.position.z += Math.sin(a) * p.orbit.r * 0.7
          o.position.y += Math.sin(t * 1.7 + p.orbit.a0) * 0.2
        }
        if (p.hand) {
          const a = t * p.hand.w
          o.position.x += Math.sin(a) * p.hand.len * 0.5
          o.position.y += Math.cos(a) * p.hand.len * 0.5
          o.rotation.z = -a
        }
        if (p.flicker) o.scale.y *= 1 + Math.sin(t * 14 + i * 1.7) * 0.18
        if (T > 0) {
          const { dir, speed, spin } = seeds.get(p)
          o.position.addScaledVector(dir, speed * T)
          o.position.y += 2.5 * T - 4.9 * T * T
          o.rotation.x += spin.x * T
          o.rotation.y += spin.y * T
          o.rotation.z += spin.z * T
          o.scale.multiplyScalar(Math.max(0.001, 1 - s.explode))
        }
        o.updateMatrix()
        mesh.setMatrixAt(i, o.matrix)
      })
    place(body.current, solid)
    place(glow.current, lit)
    body.current.instanceMatrix.needsUpdate = true
    glow.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group ref={group} visible={false}>
      <instancedMesh ref={body} args={[null, null, Math.max(1, solid.length)]} castShadow frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial roughness={0.7} transparent={opacity < 1} opacity={opacity} />
      </instancedMesh>
      <instancedMesh ref={glow} args={[null, null, Math.max(1, lit.length)]} frustumCulled={false}>
        <boxGeometry />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  )
}
