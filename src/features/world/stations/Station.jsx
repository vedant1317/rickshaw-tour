// Places a landmark at its stop, makes it clickable (drives there) and floats its name tag above it. During
// this stop's fight, any part of the landmark that would sit on the camera or block the hero steps out of shot.
import { useRef } from 'react'
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { runtime } from '../../../lib/runtime.js'
import { useStore } from '../../../lib/store.js'
import { CHAPTERS } from '../../story/chapters.js'

const rays = [new THREE.Ray(), new THREE.Ray()]
const aims = [new THREE.Vector3(), new THREE.Vector3()]
const hit = new THREE.Vector3()

/** Hides the landmark's meshes that would block the cutscene camera's view of the hero. */
function useClearShot(group, stationId) {
  const parts = useRef(null) // [{ mesh, box }] in world space, measured on the first fight frame
  useFrame(({ camera }) => {
    const fighting = useStore.getState().cutscene?.id === stationId && runtime.cutT >= 0
    if (!fighting) {
      if (parts.current) for (const p of parts.current) p.mesh.visible = p.was
      parts.current = null
      return
    }
    if (!parts.current) {
      parts.current = []
      group.current.updateWorldMatrix(true, true)
      group.current.traverse((o) => {
        if (!o.isMesh || !o.geometry) return
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
        const box = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).expandByScalar(0.55)
        parts.current.push({ mesh: o, box, was: o.visible })
      })
    }
    // Two sight lines, to his chest and to his aims, so props in front of his legs clear out too.
    const len = []
    for (const [j, dy] of [0, -1.3].entries()) {
      aims[j].copy(runtime.heroFocus).setY(Math.max(0.2, runtime.heroFocus.y + dy))
      len[j] = camera.position.distanceTo(aims[j])
      rays[j].origin.copy(camera.position)
      rays[j].direction.copy(aims[j]).sub(camera.position).normalize()
    }
    for (const p of parts.current) {
      // ...and anything he's standing in (some ultimates carry him past the villain, into the landmark's props).
      const inside = p.box.containsPoint(camera.position) || p.box.distanceToPoint(aims[1]) < 0.35
      const blocks = rays.some((r, j) => r.intersectBox(p.box, hit) && hit.distanceTo(camera.position) < len[j] - 0.6)
      p.mesh.visible = p.was && !inside && !blocks
    }
  })
}

export default function Station({ station, labelHeight = 9, children }) {
  const chapter = CHAPTERS[station.index]
  const landmark = useRef()
  useClearShot(landmark, station.id)
  const active = useStore((s) => s.nearId === station.id || s.openId === station.id)
  const hover = (on) => (e) => {
    e.stopPropagation()
    document.body.style.cursor = on ? 'pointer' : ''
  }
  const onClick = (e) => {
    e.stopPropagation()
    useStore.getState().goTo(station.index)
  }
  return (
    <group position={station.position} rotation-y={station.rotationY}>
      <group ref={landmark} onClick={onClick} onPointerOver={hover(true)} onPointerOut={hover(false)}>
        {children}
      </group>
      <Html position={[0, labelHeight, 0]} center zIndexRange={[20, 0]} className="tag-anchor">
        <button
          type="button"
          tabIndex={-1}
          className={`tag${active ? ' tag--active' : ''}`}
          onClick={() => useStore.getState().goTo(station.index)}
        >
          <span className="tag__num">{String(station.index + 1).padStart(2, '0')}</span>
          {chapter.landmark}
        </button>
      </Html>
    </group>
  )
}
