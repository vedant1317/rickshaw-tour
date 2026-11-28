// A Mumbai auto-rickshaw built from primitives. Faces +z. Exposes wheel/body refs for the controller to animate.
import { forwardRef, useImperativeHandle, useRef } from 'react'
import * as THREE from 'three'

const YELLOW = '#f2c230'
const BLACK = '#18181d'
const HEADLIGHT = new THREE.Color(4, 3.8, 3)
const TAIL = new THREE.Color(4, 0.3, 0.3)

function Wheel({ position, wheelRef }) {
  return (
    <group position={position} ref={wheelRef}>
      <mesh rotation-z={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.38, 0.38, 0.24, 14]} />
        <meshStandardMaterial color="#0d0d10" roughness={0.9} />
      </mesh>
      <mesh rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.16, 0.16, 0.26, 8]} />
        <meshStandardMaterial color="#9a9aa5" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  )
}

const Rickshaw = forwardRef(function Rickshaw(props, ref) {
  const body = useRef()
  const wheels = [useRef(), useRef(), useRef()]
  useImperativeHandle(ref, () => ({ body: body.current, wheels: wheels.map((w) => w.current) }))

  return (
    <group {...props}>
      <group ref={body}>
        {/* lower tub */}
        <mesh position={[0, 0.85, -0.3]} castShadow>
          <boxGeometry args={[1.55, 0.75, 2.1]} />
          <meshStandardMaterial color={BLACK} roughness={0.5} />
        </mesh>
        {/* lime pinstripe, the portfolio accent */}
        <mesh position={[0, 1.0, -0.3]}>
          <boxGeometry args={[1.58, 0.08, 2.12]} />
          <meshBasicMaterial color={[1.4, 2, 0.35]} toneMapped={false} />
        </mesh>
        {/* front cowl */}
        <mesh position={[0, 0.95, 0.95]} rotation-x={-0.25} castShadow>
          <boxGeometry args={[0.95, 1.1, 0.55]} />
          <meshStandardMaterial color={BLACK} roughness={0.5} />
        </mesh>
        {/* yellow canopy */}
        <mesh position={[0, 2.0, -0.2]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.55]} castShadow>
          <cylinderGeometry args={[0.85, 0.85, 2.3, 14, 1, false, Math.PI / 2, Math.PI]} />
          <meshStandardMaterial color={YELLOW} roughness={0.55} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 1.55, -1.32]} castShadow>
          <boxGeometry args={[1.65, 0.9, 0.08]} />
          <meshStandardMaterial color={YELLOW} roughness={0.55} />
        </mesh>
        {[-0.78, 0.78].map((x) => (
          <mesh key={x} position={[x, 1.6, 0.8]}>
            <cylinderGeometry args={[0.035, 0.035, 0.95, 5]} />
            <meshStandardMaterial color={BLACK} />
          </mesh>
        ))}
        {/* windscreen */}
        <mesh position={[0, 1.75, 0.86]} rotation-x={-0.12}>
          <boxGeometry args={[1.3, 0.7, 0.04]} />
          <meshStandardMaterial color="#b9d3ee" transparent opacity={0.45} roughness={0.1} />
        </mesh>
        {/* seat */}
        <mesh position={[0, 1.35, -0.75]}>
          <boxGeometry args={[1.35, 0.25, 0.7]} />
          <meshStandardMaterial color="#6b3d2a" />
        </mesh>
        {/* lights */}
        <mesh position={[0, 1.35, 1.26]}>
          <sphereGeometry args={[0.13, 10, 8]} />
          <meshBasicMaterial color={HEADLIGHT} toneMapped={false} />
        </mesh>
        {[-0.62, 0.62].map((x) => (
          <mesh key={x} position={[x, 0.95, -1.37]}>
            <boxGeometry args={[0.18, 0.12, 0.04]} />
            <meshBasicMaterial color={TAIL} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <Wheel position={[0, 0.38, 1.2]} wheelRef={wheels[0]} />
      <Wheel position={[-0.8, 0.38, -0.8]} wheelRef={wheels[1]} />
      <Wheel position={[0.8, 0.38, -0.8]} wheelRef={wheels[2]} />
    </group>
  )
})

export default Rickshaw
