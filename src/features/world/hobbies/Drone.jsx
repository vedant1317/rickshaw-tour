// A quadcopter flying a lazy figure-eight over the island.
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const GREEN = new THREE.Color(0.4, 3, 0.6)
const RED = new THREE.Color(3.5, 0.3, 0.3)
const ARMS = [
  [0.55, 0.55],
  [-0.55, 0.55],
  [0.55, -0.55],
  [-0.55, -0.55],
]
const path = (t, out) => out.set(Math.sin(t * 0.18) * 34, 21 + Math.sin(t * 0.9) * 1.2, Math.sin(t * 0.36) * 20)
const a = new THREE.Vector3()
const b = new THREE.Vector3()

export default function Drone() {
  const body = useRef()
  const tilt = useRef()
  const rotors = useRef([])
  const leds = useRef()
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    path(t, a)
    path(t + 0.1, b)
    body.current.position.copy(a)
    body.current.rotation.y = Math.atan2(b.x - a.x, b.z - a.z)
    tilt.current.rotation.x = 0.18
    rotors.current.forEach((r, i) => r && (r.rotation.y += dt * (i % 2 ? 40 : -40)))
    leds.current.visible = t % 1 < 0.5
  })
  return (
    <group ref={body} scale={1.6}>
      <group ref={tilt}>
        <mesh castShadow>
          <boxGeometry args={[0.55, 0.16, 0.7]} />
          <meshStandardMaterial color="#26252c" roughness={0.5} />
        </mesh>
        <mesh position={[0, -0.15, 0.25]}>
          <sphereGeometry args={[0.09, 10, 8]} />
          <meshStandardMaterial color="#111" metalness={0.5} roughness={0.2} />
        </mesh>
        {ARMS.map(([x, z], i) => (
          <group key={`${x}${z}`}>
            <mesh position={[x / 2, 0, z / 2]} rotation-y={Math.atan2(x, z)}>
              <boxGeometry args={[0.06, 0.05, 0.78]} />
              <meshStandardMaterial color="#26252c" />
            </mesh>
            <mesh position={[x, 0.06, z]}>
              <cylinderGeometry args={[0.06, 0.06, 0.1, 8]} />
              <meshStandardMaterial color="#cfd2da" />
            </mesh>
            <mesh ref={(m) => (rotors.current[i] = m)} position={[x, 0.12, z]}>
              <boxGeometry args={[0.6, 0.01, 0.06]} />
              <meshStandardMaterial color="#cfd2da" transparent opacity={0.7} />
            </mesh>
          </group>
        ))}
        <group ref={leds}>
          <mesh position={[0, 0.02, 0.36]}>
            <sphereGeometry args={[0.04, 6, 4]} />
            <meshBasicMaterial color={GREEN} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.02, -0.36]}>
            <sphereGeometry args={[0.04, 6, 4]} />
            <meshBasicMaterial color={RED} toneMapped={false} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
