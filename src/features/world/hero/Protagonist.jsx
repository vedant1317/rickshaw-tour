// The protagonist, built voxel-style with Minecraft/Roblox proportions: straw hat, web-lined red mask, football jersey, grey sweatpants, white wired
// earphones, a football in one hand and a big cleaver sword in the other. He steps out at a stop for its
// cutscene (and stays while its panel is open), facing the landmark. Poses step at 12 fps like anime.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import fontBold from '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff?url'
import { useStore } from '../../../lib/store.js'
import { runtime } from '../../../lib/runtime.js'
import { STATIONS } from '../../../lib/layout.js'
import { localToWorld } from '../../../lib/cutsceneCamera.js'
import { CUT, HERO_SPOT, SCENES, VILLAIN_GAP } from '../../story/cutscenes.js'
import { chapterIndex } from '../../story/chapters.js'
import { WiredEarphones } from '../props/Gadgets.jsx'
import { Cleaver, Football, StrawHat, useMaskMaterials } from './gear.jsx'
import Villain from './Villain.jsx'
import { fight } from '../../../lib/choreography.js'

const JERSEY = '#1d3fbf'
const PANTS = '#8d8f96'
const SKIN = '#b9805a'
// Sword direction in the hand's frame: resting, the tip drags on the ground ahead; raised, it points up at the landmark.
const BLADE_REST = new THREE.Quaternion()
  .setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -0.22, 0.97).normalize())
  // Quarter-turn about the blade so its broad face, not its edge, shows in the side two-shot.
  .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2))

// Minecraft-style proportions in "pixels" (P): head 8×8×8, torso 8×12×4, arms and legs 4×12×4.
const P = 0.075
const LIMB = 4 * P // 0.3
const LIMB_H = 12 * P // 0.9
const HEAD = 8 * P // 0.6
const HIP = LIMB_H // 0.9: top of the legs
const SHOULDER = HIP + LIMB_H // 1.8: top of the torso

function Block({ args, color, ...props }) {
  return (
    <mesh castShadow {...props}>
      <boxGeometry args={args} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  )
}

/** A 4×12×4 arm pivoting near the shoulder: jersey sleeve on top, skin below. Children sit in the hand. */
function Arm({ side, armRef, children }) {
  return (
    <group ref={armRef} position={[side * (LIMB + LIMB / 2), SHOULDER - 0.1, 0]} rotation-z={side * 0.05}>
      <Block args={[LIMB + 0.02, 0.3, LIMB + 0.02]} position-y={-0.05} color={JERSEY} />
      <Block args={[LIMB, 0.6, LIMB]} position-y={-0.5} color={SKIN} />
      <group position-y={-0.75}>{children}</group>
    </group>
  )
}

/** A 4×12×4 leg pivoting at the hip: grey sweatpants, darker cuff, white sneaker. */
function Leg({ x, legRef }) {
  return (
    <group ref={legRef} position={[x, HIP, 0]}>
      <Block args={[LIMB, LIMB_H - 0.12, LIMB]} position-y={-(LIMB_H - 0.12) / 2} color={PANTS} />
      <Block args={[LIMB + 0.01, 0.04, LIMB + 0.01]} position-y={0.15 - HIP} color="#6f7178" />
      <Block args={[LIMB + 0.01, 0.14, LIMB + 0.05]} position={[0, 0.07 - HIP, 0.025]} color="#f4f4f0" />
    </group>
  )
}

function Body({ refs }) {
  const mask = useMaskMaterials()
  const { torso, legL, legR, swordArm, ballArm, heldBall, edge, eyes } = refs
  return (
    <group>
      {/* his right is -x (he faces +z) */}
      <Leg x={-LIMB / 2} legRef={legR} />
      <Leg x={LIMB / 2} legRef={legL} />

      <group ref={torso}>
        {/* football jersey: number front and back, name across the shoulders */}
        <Block args={[2 * LIMB, LIMB_H, LIMB]} position-y={HIP + LIMB_H / 2} color={JERSEY} />
        <Block args={[0.24, 0.05, 0.02]} position={[0, SHOULDER - 0.03, LIMB / 2 + 0.005]} color="#f4f4f0" />
        {[-LIMB - 0.001, LIMB + 0.001].map((x) => (
          <Block
            key={x}
            args={[0.012, LIMB_H - 0.1, LIMB - 0.04]}
            position={[x, HIP + LIMB_H / 2, 0]}
            color="#d4ff3a"
          />
        ))}
        <Text font={fontBold} fontSize={0.2} position={[0.13, 1.5, LIMB / 2 + 0.003]} anchorX="center" anchorY="middle">
          17
          <meshStandardMaterial color="#f4f4f0" />
        </Text>
        <group rotation-y={Math.PI}>
          <Text
            font={fontBold}
            fontSize={0.085}
            letterSpacing={0.08}
            position={[0, 1.66, LIMB / 2 + 0.003]}
            anchorX="center"
          >
            WALUNJ
            <meshStandardMaterial color="#f4f4f0" />
          </Text>
          <Text font={fontBold} fontSize={0.3} position={[0, 1.36, LIMB / 2 + 0.003]} anchorX="center" anchorY="middle">
            17
            <meshStandardMaterial color="#f4f4f0" />
          </Text>
        </group>

        {/* cube head in the web mask, under a square-brimmed straw hat tipped over the eyes */}
        <mesh position-y={SHOULDER + HEAD / 2} material={mask} castShadow>
          <boxGeometry args={[HEAD, HEAD, HEAD]} />
        </mesh>
        <StrawHat position={[0, SHOULDER + HEAD + 0.03, 0]} rotation-x={0.12} />
        <group ref={eyes} visible={false}>
          {[-0.115, 0.115].map((x) => (
            <mesh key={x} position={[x, SHOULDER + HEAD * 0.55, HEAD / 2 + 0.004]}>
              <planeGeometry args={[0.15, 0.08]} />
              <meshBasicMaterial color={[4, 4, 4.4]} toneMapped={false} transparent />
            </mesh>
          ))}
        </group>

        {/* white wired earphones: buds in, cable down the jersey into the right pocket */}
        <WiredEarphones
          left={[HEAD / 2 + 0.01, 2.06, 0.08]}
          right={[-HEAD / 2 - 0.01, 2.06, 0.08]}
          split={[0, 1.66, 0.2]}
          cable={[
            [-0.1, 1.4, 0.19],
            [-0.2, 1.1, 0.18],
            [-0.22, 0.92, 0.17],
          ]}
          budSize={0.05}
          thickness={0.012}
        />

        <Arm side={-1} armRef={swordArm}>
          <Cleaver quaternion={BLADE_REST} edgeRef={edge} />
        </Arm>
        <Arm side={1} armRef={ballArm}>
          <Football ref={heldBall} position={[0, -0.12, 0.16]} />
        </Arm>
      </group>
    </group>
  )
}

const RAD = (deg) => (deg * Math.PI) / 180
const DROPS = 5

/** Aura at his feet during the ultimate: a glowing ring and a translucent column. */
function Aura({ auraRef, tint }) {
  const color = useMemo(() => new THREE.Color(tint).multiplyScalar(2.4), [tint])
  return (
    <group ref={auraRef} visible={false}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.03}>
        <ringGeometry args={[0.55, 0.85, 32]} />
        <meshBasicMaterial color={color} toneMapped={false} transparent side={THREE.DoubleSide} />
      </mesh>
      <mesh position-y={1.3}>
        <cylinderGeometry args={[0.6, 0.75, 2.6, 16, 1, true]} />
        <meshBasicMaterial
          color={color}
          toneMapped={false}
          transparent
          opacity={0.07}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  )
}

/** A pool of glowing boxes for projectiles and cut lines (shown/hidden per frame). */
function Pool({ count, poolRef, args, color, ...props }) {
  return Array.from({ length: count }, (_, i) => (
    <mesh key={i} ref={(m) => (poolRef.current[i] = m)} visible={false} {...props}>
      <boxGeometry args={args} />
      <meshBasicMaterial color={color} toneMapped={false} transparent depthWrite={false} />
    </mesh>
  ))
}

/**
 * The fight at a stop: the hero, the stop's villain, and every effect (shots, beam, meteors, shockwave,
 * sparks, the football, slashes, cut lines, dust). Lives in the hero's frame (origin at his starting spot,
 * +z towards the landmark) and is driven by fight(t, moves) at the cutscene time stepped to 12 fps.
 */
const seg = new THREE.Vector3()
const mid = new THREE.Vector3()
/** True when the villain's body (a ~1.3 m sphere around its middle) sits between the camera and the hero. */
function blocksView(villain, camera, focus) {
  villain.getWorldPosition(mid).y += 1.5
  seg.copy(focus).sub(camera.position)
  const len = seg.length()
  const along = mid.clone().sub(camera.position).dot(seg.normalize())
  if (along < 0 || along > len) return false
  return camera.position.clone().addScaledVector(seg, along).distanceTo(mid) < 1.3
}

export default function Protagonist() {
  const refs = {
    hero: useRef(),
    flip: useRef(),
    squash: useRef(),
    torso: useRef(),
    legL: useRef(),
    legR: useRef(),
    swordArm: useRef(),
    ballArm: useRef(),
    heldBall: useRef(),
    edge: useRef(),
    eyes: useRef(),
    aura: useRef(),
    villain: useRef(),
    shots: useRef([]),
    drops: useRef([]),
    puffs: useRef([]),
    lines: useRef([]),
    beam: useRef(),
    shock: useRef(),
    sparks: useRef(),
    ball: useRef(),
    slash: useRef(),
    ring: useRef(),
    dust: useRef(),
  }
  const villainState = useRef({ visible: false, appear: 0, shake: 0, explode: 0, lean: 0 })
  const villainTime = useRef(0)
  const stopId = useStore((s) => s.cutscene?.id ?? s.openId)
  const station = stopId ? STATIONS[chapterIndex(stopId)] : null
  const scene = stopId ? SCENES[stopId] : null
  const spot = useMemo(() => (station ? localToWorld(HERO_SPOT, station, new THREE.Vector3()) : null), [station])
  const tint = useMemo(() => new THREE.Color(scene?.tint ?? '#ffffff'), [scene])
  const glow = useMemo(() => tint.clone().multiplyScalar(3), [tint])

  useFrame(({ clock, camera }) => {
    if (!refs.hero.current || !scene) return
    const cutT = runtime.cutT >= 0 ? runtime.cutT : -1
    const idle = clock.elapsedTime
    const { hero: p, villain: v, fx } = fight(cutT, scene.moves)
    const show = (m, on) => m && (m.visible = on)

    // Hero
    const hero = refs.hero.current
    hero.visible = p.visible
    hero.position.set(p.x, p.y, p.z)
    hero.rotation.y = p.yaw
    // Where the hero's chest is, so the stop's landmark can step out of the way of the camera.
    hero.getWorldPosition(runtime.heroFocus).y += 1.4
    refs.flip.current.rotation.x = p.flip
    refs.squash.current.scale.set(1 + (1 - p.squash) * 0.5, p.squash, 1 + (1 - p.squash) * 0.5)
    refs.torso.current.rotation.x = p.lean
    refs.torso.current.position.y = Math.sin(idle * 2.2) * 0.012
    refs.legL.current.rotation.x = p.legL
    refs.legR.current.rotation.x = p.legR
    refs.swordArm.current.rotation.x = p.armSword
    refs.swordArm.current.rotation.z = -0.05 + p.armSide
    refs.ballArm.current.rotation.x = p.armBall
    refs.heldBall.current.visible = p.ballInHand
    refs.edge.current.emissive.copy(tint)
    refs.edge.current.emissiveIntensity = p.glow * 5
    show(refs.eyes.current, p.eyes > 0.02)
    refs.eyes.current.children.forEach((m) => (m.material.opacity = p.eyes))
    const aura = refs.aura.current
    aura.visible = p.aura > 0.01
    aura.scale.set(0.6 + p.aura * 0.5, 0.4 + p.aura * 0.6, 0.6 + p.aura * 0.5)
    aura.rotation.y = idle * 3
    aura.children[0].material.opacity = p.aura

    // Villain: rams in (charge), hops (shockwave), gets launched (rising)
    refs.villain.current.position.set(0, v.dy ?? 0, VILLAIN_GAP + (v.dz ?? 0))
    // In the slow-motion close-up the camera circles in front of him, so the villain can end up right in the
    // lens: it steps out of shot while it would block his face.
    const closeUp = cutT >= CUT.charge[0] && cutT < CUT.charge[1]
    villainState.current =
      closeUp && blocksView(refs.villain.current, camera, runtime.heroFocus) ? { ...v, visible: false } : v
    villainTime.current = idle

    // Villain attacks
    refs.shots.current.forEach((m, i) => {
      const s = fx.shots[i]
      show(m, Boolean(s))
      if (s) (m.position.set(s.x, s.y, s.z), m.rotation.set(idle * 9, idle * 7, 0))
    })
    refs.drops.current.forEach((m, i) => {
      const d = fx.drops[i]
      show(m, Boolean(d))
      if (d) (m.position.set(d.x, d.y, d.z), m.rotation.set(idle * 5, idle * 3, 0))
    })
    refs.puffs.current.forEach((m, i) => {
      const f = fx.puffs[i]
      show(m, Boolean(f))
      if (f)
        (m.position.set(f.x, 0.05, f.z), m.scale.setScalar(0.3 + f.k * 1.4), (m.material.opacity = 0.7 * (1 - f.k)))
    })
    const beam = refs.beam.current
    show(beam, Boolean(fx.beam))
    if (fx.beam) {
      const len = fx.beam.from - fx.beam.to
      beam.position.set(0, 1.5, (fx.beam.from + fx.beam.to) / 2)
      beam.scale.set(0.6 + fx.beam.power * 0.8 + Math.sin(idle * 40) * 0.08, len, 0.6 + fx.beam.power * 0.8)
    }
    const shock = refs.shock.current
    show(shock, fx.shock > 0)
    if (fx.shock > 0) (shock.scale.setScalar(fx.shock), (shock.material.opacity = 1 - fx.shock / 7))
    const sparks = refs.sparks.current
    show(sparks, fx.sparks >= 0)
    if (fx.sparks >= 0) {
      sparks.position.set(p.x, 1.45, p.z + 0.55)
      sparks.children.forEach((c, i) => {
        const a = (i / sparks.children.length) * Math.PI * 2
        const d = 0.15 + fx.sparks * 1.1
        c.position.set(Math.cos(a) * d, Math.sin(a) * d * 0.8 + fx.sparks * 0.2, Math.sin(a * 3) * 0.2)
        c.scale.setScalar(1 - fx.sparks)
      })
    }

    // Special: the football
    const ball = refs.ball.current
    show(ball, Boolean(fx.ball))
    if (fx.ball) (ball.position.set(fx.ball.x, fx.ball.y, fx.ball.z), (ball.rotation.x = -fx.ball.spin))

    // Ultimate: crescent slashes, the spin ring, cut lines, landing dust
    const slash = refs.slash.current
    show(slash, Boolean(fx.slash))
    if (fx.slash) {
      slash.scale.setScalar(0.6 + fx.slash.k * 0.9)
      slash.material.opacity = 1 - fx.slash.k
      slash.rotation.set(
        0,
        fx.slash.type === 'vcrescent' ? RAD(80) : RAD(-25),
        fx.slash.type === 'vcrescent' ? RAD(70) : RAD(-40),
      )
    }
    const ring = refs.ring.current
    show(ring, fx.ring >= 0)
    if (fx.ring >= 0) {
      ring.position.set(p.x, 1.3 + p.y, p.z)
      ring.scale.setScalar(0.8 + fx.ring * 1.8)
      ring.material.opacity = 1 - fx.ring
    }
    refs.lines.current.forEach((m, i) => {
      const l = fx.lines[i]
      show(m, Boolean(l))
      if (!l) return
      m.position.set(0, 1.5, VILLAIN_GAP)
      m.rotation.set(0, l.angle + Math.PI / 2, -0.35 + i * 0.2)
      m.scale.set(Math.min(1, l.k * 8), 1, 1) // snaps across, then lingers
      m.material.opacity = 1 - l.k * 0.8
    })
    const dust = refs.dust.current
    show(dust, Boolean(fx.dust))
    if (fx.dust)
      (dust.position.set(0, 0.04, fx.dust.z),
        dust.scale.setScalar(0.3 + fx.dust.k * 2.2),
        (dust.material.opacity = 0.6 * (1 - fx.dust.k)))
  })

  if (!station) return null
  const red = [4, 0.5, 0.6]
  return (
    <group position={spot} rotation-y={station.rotationY + Math.PI}>
      <group ref={refs.hero}>
        <group ref={refs.flip} position-y={1.2}>
          <group ref={refs.squash} position-y={-1.2}>
            <Body refs={refs} />
          </group>
        </group>
        <Aura auraRef={refs.aura} tint={scene.tint} />
      </group>

      <group ref={refs.villain} position-z={VILLAIN_GAP}>
        <group rotation-y={Math.PI}>
          <Villain
            key={stopId}
            variant={scene.villain.variant}
            boss={scene.villain.boss}
            opacity={scene.villain.variant === 'fog' ? 0.82 : 1}
            stateRef={villainState}
            timeRef={villainTime}
          />
        </group>
      </group>

      <Pool count={3} poolRef={refs.shots} args={[0.32, 0.32, 0.32]} color={red} />
      <Pool count={DROPS} poolRef={refs.drops} args={[0.45, 0.45, 0.45]} color={[4, 1.4, 0.4]} />
      {Array.from({ length: DROPS }, (_, i) => (
        <mesh key={i} ref={(m) => (refs.puffs.current[i] = m)} rotation-x={-Math.PI / 2} visible={false}>
          <ringGeometry args={[0.35, 0.6, 20]} />
          <meshBasicMaterial color="#e6d6bd" transparent depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh ref={refs.beam} rotation-x={Math.PI / 2} visible={false}>
        <cylinderGeometry args={[0.22, 0.22, 1, 12, 1, true]} />
        <meshBasicMaterial
          color={red}
          toneMapped={false}
          transparent
          opacity={0.85}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={refs.shock} position={[0, 0.06, VILLAIN_GAP]} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.9, 1, 48]} />
        <meshBasicMaterial color={red} toneMapped={false} transparent depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <group ref={refs.sparks} visible={false}>
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i}>
            <boxGeometry args={[0.08, 0.08, 0.08]} />
            <meshBasicMaterial color={i % 2 ? [4, 3.4, 1.2] : [4, 4, 4]} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <group ref={refs.ball} visible={false}>
        <Football />
      </group>

      <mesh ref={refs.slash} position={[0, 1.6, VILLAIN_GAP - 0.3]} visible={false}>
        <ringGeometry args={[1.25, 1.7, 40, 1, 0.2, Math.PI * 0.85]} />
        <meshBasicMaterial color={glow} toneMapped={false} transparent depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={refs.ring} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.9, 1.15, 48]} />
        <meshBasicMaterial color={glow} toneMapped={false} transparent depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <Pool count={5} poolRef={refs.lines} args={[4.2, 0.07, 0.07]} color={glow} />
      <mesh ref={refs.dust} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.6, 1, 32]} />
        <meshBasicMaterial color="#e6d6bd" transparent depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}
