// The protagonist's gear, voxel style: pixel-art mask textures, a blocky straw hat, a cube football and a
// cleaver-style sword. Homages built from boxes (no logos or emblems).
import { forwardRef, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const RED = '#c8102e'
const WEB = '#3a0a12'

/** A tiny canvas texture drawn pixel by pixel and sampled without smoothing (crisp voxel look). */
function pixelTexture(size, draw) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const g = c.getContext('2d')
  const px = (x, y, color) => {
    g.fillStyle = color
    g.fillRect(x, y, 1, 1)
  }
  draw(g, px)
  const tex = new THREE.CanvasTexture(c)
  tex.magFilter = THREE.NearestFilter
  tex.minFilter = THREE.NearestFilter
  tex.generateMipmaps = false
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const MASK_PX = 32
const RED_DARK = '#9e0c24'

// Viewer's-left eye lens on the 32×32 face: big and angled, pointed toward the nose, rising to the
// outer top corner. The right eye mirrors it.
const EYE_POLY = [
  [13.8, 17.6],
  [12, 13.2],
  [9.5, 10.8],
  [6, 9.3],
  [3.6, 10.2],
  [3, 13],
  [4.4, 16.4],
  [7.8, 18.8],
  [11.6, 19.4],
]

function inPolygon(x, y, poly) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/** Spider-web on a square face: spokes from (cx, cy) and rings that sag toward the centre between them. */
function drawWeb(px, cx, cy, spokes = 12) {
  const plot = (x, y) => {
    const ix = Math.round(x)
    const iy = Math.round(y)
    if (ix >= 0 && iy >= 0 && ix < MASK_PX && iy < MASK_PX) px(ix, iy, WEB)
  }
  const reach = MASK_PX * 1.2
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2 + 0.11
    for (let r = 0; r < reach; r += 0.35) plot(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
  }
  for (const ring of [5, 10.5, 16.5, 23]) {
    for (let i = 0; i < spokes; i++) {
      const a0 = (i / spokes) * Math.PI * 2 + 0.11
      const a1 = ((i + 1) / spokes) * Math.PI * 2 + 0.11
      const dt = 0.35 / (ring * (a1 - a0)) // about a third of a pixel per step: no gaps
      for (let t = 0; t <= 1; t += dt) {
        const a = a0 + (a1 - a0) * t
        const r = ring - ring * 0.16 * Math.sin(Math.PI * t) // droop toward the centre
        plot(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
      }
    }
  }
}

/** Red base with a darker rim so the cube reads as a rounded mask rather than a flat box. */
function fillMask(g) {
  const grad = g.createRadialGradient(16, 15, 6, 16, 16, 24)
  grad.addColorStop(0, RED)
  grad.addColorStop(1, RED_DARK)
  g.fillStyle = grad
  g.fillRect(0, 0, MASK_PX, MASK_PX)
}

/** Six materials for the cube head: radial web on every side, big angled eye lenses on the front (+z). */
export function useMaskMaterials() {
  return useMemo(() => {
    const face = pixelTexture(MASK_PX, (g, px) => {
      fillMask(g)
      drawWeb(px, 16, 15.5)
      const inEye = (x, y) => inPolygon(x, y, EYE_POLY) || inPolygon(MASK_PX - 1 - x, y, EYE_POLY)
      const near = (x, y, d) => {
        for (let dx = -d; dx <= d; dx++) for (let dy = -d; dy <= d; dy++) if (inEye(x + dx, y + dy)) return true
        return false
      }
      for (let y = 0; y < MASK_PX; y++)
        for (let x = 0; x < MASK_PX; x++) {
          const cx = x + 0.5
          const cy = y + 0.5
          if (inEye(cx, cy)) px(x, y, '#f7f7f2')
          else if (near(cx, cy, 1)) px(x, y, '#0d0709') // black rim around each lens
        }
    })
    const back = pixelTexture(MASK_PX, (g, px) => {
      fillMask(g)
      drawWeb(px, 16, 16)
    })
    const side = pixelTexture(MASK_PX, (g, px) => {
      fillMask(g)
      drawWeb(px, 16, 14, 10)
    })
    const make = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.6 })
    const sideMat = make(side)
    // BoxGeometry face order: +x, -x, +y (top), -y, +z (front), -z (back)
    return [sideMat, sideMat, make(back), sideMat, make(face), make(back)]
  }, [])
}

/** Square-brimmed voxel straw hat with a red band. */
export function StrawHat(props) {
  return (
    <group {...props}>
      <mesh castShadow>
        <boxGeometry args={[1.05, 0.06, 1.05]} />
        <meshStandardMaterial color="#e6c066" roughness={0.9} />
      </mesh>
      <mesh position-y={0.17} castShadow>
        <boxGeometry args={[0.64, 0.3, 0.64]} />
        <meshStandardMaterial color="#e9c46a" roughness={0.9} />
      </mesh>
      <mesh position-y={0.08}>
        <boxGeometry args={[0.66, 0.09, 0.66]} />
        <meshStandardMaterial color="#c62828" roughness={0.6} />
      </mesh>
    </group>
  )
}

/** Cube football with a pixel pentagon pattern on every face. */
export const Football = forwardRef(function Football({ size = 0.32, ...props }, ref) {
  const map = useMemo(
    () =>
      pixelTexture(8, (g, px) => {
        g.fillStyle = '#f4f4f0'
        g.fillRect(0, 0, 8, 8)
        for (const [x, y] of [
          [3, 3],
          [4, 3],
          [3, 4],
          [4, 4],
          [2, 3],
          [5, 4],
          [0, 0],
          [7, 0],
          [0, 7],
          [7, 7],
        ])
          px(x, y, '#141418')
      }),
    [],
  )
  return (
    <mesh ref={ref} castShadow {...props}>
      <boxGeometry args={[size, size, size]} />
      <meshStandardMaterial map={map} roughness={0.6} />
    </mesh>
  )
})

/**
 * A huge guardless cleaver blade (black, steel edge) with a cloth-wrapped square hilt and a trailing cloth.
 * Origin is where the hand grips; the blade runs along +y.
 */
export function Cleaver({ edgeRef, ...props }) {
  const cloth = useRef()
  useFrame(({ clock }) => {
    const t = Math.floor(clock.elapsedTime * 12) / 12 // flutters on twos
    cloth.current.rotation.x = 0.5 + Math.sin(t * 5) * 0.25
    cloth.current.rotation.z = Math.sin(t * 3.3) * 0.2
  })
  return (
    <group {...props}>
      <mesh position-y={-0.12}>
        <boxGeometry args={[0.1, 0.42, 0.1]} />
        <meshStandardMaterial color="#efe6d2" roughness={1} />
      </mesh>
      <mesh position-y={1.06} castShadow>
        <boxGeometry args={[0.36, 2.06, 0.06]} />
        <meshStandardMaterial color="#17161c" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0.19, 1.06, 0]}>
        <boxGeometry args={[0.06, 2.06, 0.062]} />
        {/* edgeRef lets the ultimate light the edge up (emissive) */}
        <meshStandardMaterial ref={edgeRef} color="#d9dce6" metalness={0.6} roughness={0.2} />
      </mesh>
      <mesh position={[0.06, 2.12, 0]} rotation-z={0.6}>
        <boxGeometry args={[0.32, 0.16, 0.06]} />
        <meshStandardMaterial color="#17161c" metalness={0.5} roughness={0.35} />
      </mesh>
      <group ref={cloth} position-y={-0.33}>
        <mesh position-y={-0.42}>
          <planeGeometry args={[0.08, 0.85]} />
          <meshStandardMaterial color="#efe6d2" side={THREE.DoubleSide} roughness={1} />
        </mesh>
      </group>
    </group>
  )
}
