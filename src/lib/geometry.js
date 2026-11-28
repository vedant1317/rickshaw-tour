// Helpers for building merged, vertex-coloured low-poly geometry (one draw call per prop type).
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** Give a geometry a flat vertex colour so it can be merged with differently coloured parts. */
export function paint(geometry, color) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry
  const c = new THREE.Color(color)
  const count = g.attributes.position.count
  const colors = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) c.toArray(colors, i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  g.deleteAttribute('uv')
  return g
}

export const merge = (parts) => mergeGeometries(parts, false)

/**
 * A flat strip that follows `points` (closed loop) between two lateral offsets.
 * `keep(i)` can drop segments, which is how the dashed centre line is made.
 */
export function ribbon(points, normals, from, to, y, keep = () => true) {
  const pos = []
  const n = points.length
  for (let i = 0; i < n; i++) {
    if (!keep(i)) continue
    const j = (i + 1) % n
    const a0 = points[i].clone().addScaledVector(normals[i], from)
    const a1 = points[i].clone().addScaledVector(normals[i], to)
    const b0 = points[j].clone().addScaledVector(normals[j], from)
    const b1 = points[j].clone().addScaledVector(normals[j], to)
    // Counter-clockwise when seen from above (+y) so the face isn't back-face culled.
    const upFacing = (b0.z - a0.z) * (a1.x - a0.x) - (b0.x - a0.x) * (a1.z - a0.z) > 0
    const tris = upFacing ? [a0, b0, a1, a1, b0, b1] : [a0, a1, b0, a1, b1, b0]
    for (const p of tris) pos.push(p.x, y, p.z)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  const up = new Float32Array(pos.length)
  for (let i = 1; i < up.length; i += 3) up[i] = 1
  g.setAttribute('normal', new THREE.BufferAttribute(up, 3))
  return g
}
