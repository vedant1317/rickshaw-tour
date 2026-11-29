// What the rickshaw does while the radio plays: a whip antenna with a blinking tip, an LED underglow that
// cycles colour, and little music notes floating up and away. Lives inside the rickshaw's group.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore } from '../../lib/store.js'

const NOTES = 5

function Note({ noteRef }) {
  return (
    <group ref={noteRef}>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.22, 0.16, 0.05]} />
        <meshBasicMaterial toneMapped={false} />
      </mesh>
      <mesh position={[0.09, 0.22, 0]}>
        <boxGeometry args={[0.04, 0.42, 0.04]} />
        <meshBasicMaterial toneMapped={false} />
      </mesh>
      <mesh position={[0.17, 0.38, 0]} rotation-z={-0.6}>
        <boxGeometry args={[0.16, 0.05, 0.04]} />
        <meshBasicMaterial toneMapped={false} />
      </mesh>
    </group>
  )
}

export default function RadioFX() {
  const on = useStore((s) => s.radio.on)
  const tip = useRef()
  const glow = useRef()
  const notes = useRef([])
  const col = useMemo(() => new THREE.Color(), [])

  useFrame(({ clock, camera }) => {
    if (!on) return
    const t = clock.elapsedTime
    tip.current.visible = t % 0.8 < 0.4
    col.setHSL((t * 0.15) % 1, 1, 0.55)
    glow.current.material.color.copy(col).multiplyScalar(2.2)
    notes.current.forEach((n, i) => {
      if (!n) return
      const k = (t * 0.45 + i / NOTES) % 1
      n.position.set(Math.sin(t * 2 + i * 1.3) * 0.6, 2.6 + k * 2.6, -0.4 + Math.cos(t * 1.7 + i) * 0.3)
      n.quaternion.copy(camera.quaternion) // always face the camera
      n.scale.setScalar(Math.sin(Math.PI * k) * 1.1)
      n.children.forEach((m) => m.material.color.setHSL((i * 0.2 + t * 0.1) % 1, 0.9, 0.6).multiplyScalar(1.8))
    })
  })

  if (!on) return null
  return (
    <group>
      {/* whip antenna on the rear-left corner of the canopy */}
      <mesh position={[0.75, 2.75, -1.2]} rotation-z={-0.12}>
        <cylinderGeometry args={[0.015, 0.02, 1.6, 4]} />
        <meshStandardMaterial color="#c3c3cf" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh ref={tip} position={[0.85, 3.55, -1.2]}>
        <sphereGeometry args={[0.07, 8, 6]} />
        <meshBasicMaterial color={[4, 0.4, 0.3]} toneMapped={false} />
      </mesh>
      {/* LED underglow */}
      <mesh ref={glow} rotation-x={-Math.PI / 2} position-y={0.06}>
        <planeGeometry args={[2.2, 3.4]} />
        <meshBasicMaterial toneMapped={false} transparent opacity={0.55} depthWrite={false} />
      </mesh>
      {Array.from({ length: NOTES }, (_, i) => (
        <Note key={i} noteRef={(m) => (notes.current[i] = m)} />
      ))}
    </group>
  )
}
