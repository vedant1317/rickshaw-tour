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
import { HERO_SPOT, SCENES, VILLAIN_GAP } from '../../story/cutscenes.js'
import { chapterIndex } from '../../story/chapters.js'
import { WiredEarphones } from '../props/Gadgets.jsx'
import { Cleaver, Football, StrawHat, useMaskMaterials } from './gear.jsx'
import Villain from './Villain.jsx'
import { DASH, LUNGE, heroPose, villainState as villainStateAt } from '../../../lib/choreography.js'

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
  const { torso, legL, legR, swordArm, ballArm, heldBall, edge } = refs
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
          opacity={0.18}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  )
}

/**
 * The fight at a stop: the hero, the stop's villain, the kicked football, the ultimate's slash and the
 * landing dust. Lives in the hero's frame (origin at his starting spot, +z towards the landmark), driven
 * by heroPose/villainState at the cutscene time stepped to 12 fps.
 */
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
    aura: useRef(),
    flyBall: useRef(),
    slash: useRef(),
    dust: useRef(),
  }
  const villainState = useRef(villainStateAt(-1))
  const villainTime = useRef(0)
  const stopId = useStore((s) => s.cutscene?.id ?? s.openId)
  const station = stopId ? STATIONS[chapterIndex(stopId)] : null
  const scene = stopId ? SCENES[stopId] : null
  const spot = useMemo(() => (station ? localToWorld(HERO_SPOT, station, new THREE.Vector3()) : null), [station])
  const tint = useMemo(() => new THREE.Color(scene?.tint ?? '#ffffff'), [scene])

  useFrame(({ clock }) => {
    if (!refs.hero.current) return
    const onTwos = (x) => Math.floor(x * 12) / 12
    const cutT = runtime.cutT >= 0 ? onTwos(runtime.cutT) : -1
    const idle = onTwos(clock.elapsedTime)
    const p = heroPose(cutT)

    refs.hero.current.position.set(0, p.y, p.z)
    refs.flip.current.rotation.x = p.flip
    const sq = refs.squash.current.scale
    sq.set(1 + (1 - p.squash) * 0.5, p.squash, 1 + (1 - p.squash) * 0.5)
    refs.torso.current.rotation.x = p.lean
    refs.torso.current.position.y = Math.sin(idle * 2.2) * 0.012
    refs.legL.current.rotation.x = p.legL
    refs.legR.current.rotation.x = p.legR
    refs.swordArm.current.rotation.x = p.armSword
    refs.ballArm.current.rotation.x = p.armBall
    refs.heldBall.current.visible = p.ballInHand
    refs.edge.current.emissive.copy(tint)
    refs.edge.current.emissiveIntensity = p.glow * 5

    const aura = refs.aura.current
    aura.visible = p.aura > 0.01
    aura.scale.set(0.6 + p.aura * 0.5, 0.4 + p.aura * 0.6, 0.6 + p.aura * 0.5)
    aura.rotation.y = idle * 3
    aura.children[0].material.opacity = p.aura

    // Special: the football flies from his boot to the villain in an arc.
    const ball = refs.flyBall.current
    ball.visible = p.ballFly >= 0
    if (ball.visible) {
      const k = p.ballFly
      ball.position.set(
        -0.15 * (1 - k),
        0.3 + (1.6 - 0.3) * k + Math.sin(Math.PI * k) * 0.6,
        DASH + 0.35 + (VILLAIN_GAP - DASH - 0.35) * k,
      )
      ball.rotation.x = -k * 14
    }

    // Ultimate: a glowing crescent slash across the villain, then dust where he lands.
    const slash = refs.slash.current
    slash.visible = p.slash >= 0
    if (slash.visible) {
      slash.scale.setScalar(0.6 + p.slash * 0.9)
      slash.material.opacity = 1 - p.slash
    }
    const dust = refs.dust.current
    dust.visible = p.dust >= 0
    if (dust.visible) {
      dust.scale.setScalar(0.3 + p.dust * 2.2)
      dust.material.opacity = 0.6 * (1 - p.dust)
    }

    villainState.current = villainStateAt(cutT)
    villainTime.current = idle
  })

  if (!station) return null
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

      <group ref={refs.flyBall} visible={false}>
        <Football />
      </group>

      <group position-z={VILLAIN_GAP} rotation-y={Math.PI}>
        <Villain
          key={stopId}
          variant={scene.villain.variant}
          boss={scene.villain.boss}
          opacity={scene.villain.variant === 'fog' ? 0.82 : 1}
          stateRef={villainState}
          timeRef={villainTime}
        />
      </group>

      <mesh ref={refs.slash} position={[0, 1.6, VILLAIN_GAP - 0.3]} rotation={[0, RAD(-25), RAD(-40)]} visible={false}>
        <ringGeometry args={[1.25, 1.7, 40, 1, 0.2, Math.PI * 0.85]} />
        <meshBasicMaterial
          color={tint.clone().multiplyScalar(3)}
          toneMapped={false}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={refs.dust} position={[0, 0.04, LUNGE]} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.6, 1, 32]} />
        <meshBasicMaterial color="#e6d6bd" transparent depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}
