// Highway Rush art: every vehicle is a handful of boxes merged into one vertex-coloured geometry, so each
// vehicle type draws as a single InstancedMesh. Plus canvas-painted textures (truck art, hoardings, windows,
// gantry signs) so nothing is downloaded. All models face +z (their tail lights are at -z).
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const c = new THREE.Color()
/** Merges boxes [w, h, d, x, y, z, colour] into one geometry with per-vertex colours. */
export function boxes(list) {
  const parts = list.map(([w, h, d, x, y, z, color]) => {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed()
    g.translate(x, y, z)
    c.set(color)
    const n = g.attributes.position.count
    const col = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    g.deleteAttribute('uv')
    return g
  })
  return mergeGeometries(parts)
}

const GLASS = '#1b2238'
const TYRE = '#101014'
const wheels = (w, l, r = 0.36, y = 0.36) => {
  const x = w / 2 - 0.12
  const z = l / 2 - 0.85
  return [
    [0.26, r * 2, r * 2, x, y, z, TYRE],
    [0.26, r * 2, r * 2, -x, y, z, TYRE],
    [0.26, r * 2, r * 2, x, y, -z, TYRE],
    [0.26, r * 2, r * 2, -x, y, -z, TYRE],
  ]
}

/** Body colours are white where the instance colour should tint them (cars, rickshaws, bikes). */
export const MODELS = {
  // Kaali-peeli: black body, yellow roof.
  taxi: () =>
    boxes([
      [1.7, 0.62, 4.0, 0, 0.62, 0, '#16161a'],
      [1.5, 0.5, 2.0, 0, 1.18, -0.2, GLASS],
      [1.52, 0.1, 2.05, 0, 1.47, -0.2, '#f4c20d'],
      [0.5, 0.18, 0.25, 0, 1.6, -0.1, '#f4c20d'],
      [1.72, 0.1, 4.02, 0, 0.7, 0, '#f4c20d'],
      ...wheels(1.7, 4.0),
    ]),
  car: () =>
    boxes([
      [1.8, 0.66, 4.3, 0, 0.64, 0, '#ffffff'],
      [1.62, 0.55, 2.2, 0, 1.22, -0.25, GLASS],
      [1.64, 0.08, 2.1, 0, 1.52, -0.25, '#ffffff'],
      ...wheels(1.8, 4.3),
    ]),
  // A red city bus: windows band, white stripe, destination board.
  bus: () =>
    boxes([
      [2.5, 2.5, 10, 0, 1.75, 0, '#c62828'],
      [2.52, 0.8, 9.2, 0, 2.3, 0.2, GLASS],
      [2.53, 0.18, 10.02, 0, 1.35, 0, '#f5f0e6'],
      [1.8, 0.35, 0.06, 0, 2.75, 5.02, '#ffb300'],
      [2.0, 0.9, 0.06, 0, 2.2, -5.02, GLASS],
      ...wheels(2.5, 10, 0.5, 0.5),
    ]),
  // A painted goods truck: cab up front, high cargo box behind (its rear art is a separate textured quad).
  truck: () =>
    boxes([
      [2.4, 1.9, 2.1, 0, 1.55, 2.9, '#f57c00'],
      [2.2, 0.7, 0.1, 0, 2.05, 3.96, GLASS],
      [2.5, 2.7, 5.8, 0, 2.05, -0.9, '#2e7d32'],
      [2.52, 0.35, 5.82, 0, 3.25, -0.9, '#fdd835'],
      [2.55, 0.25, 7.9, 0, 0.62, 0.1, '#3e2723'],
      ...wheels(2.4, 7.9, 0.5, 0.5),
    ]),
  // A Mumbai auto-rickshaw: green tub, yellow canopy, three wheels.
  rickshaw: () =>
    boxes([
      [1.35, 0.6, 2.0, 0, 0.75, -0.2, '#ffffff'],
      [1.35, 0.75, 1.75, 0, 1.55, -0.3, '#f4c20d'],
      [1.2, 0.5, 0.06, 0, 1.45, 0.58, GLASS],
      [0.5, 0.5, 0.7, 0, 0.75, 1.0, '#ffffff'],
      [0.22, 0.6, 0.6, 0, 0.3, 1.1, TYRE],
      [0.22, 0.6, 0.6, 0.6, 0.3, -0.75, TYRE],
      [0.22, 0.6, 0.6, -0.6, 0.3, -0.75, TYRE],
    ]),
  // Motorbike with a rider; the instance paint tints the whole thing.
  bike: () =>
    boxes([
      [0.32, 0.45, 1.6, 0, 0.62, 0, '#ffffff'],
      [0.14, 0.62, 0.62, 0, 0.31, 0.72, TYRE],
      [0.14, 0.62, 0.62, 0, 0.31, -0.72, TYRE],
      [0.46, 0.7, 0.4, 0, 1.25, -0.15, '#37474f'],
      [0.34, 0.32, 0.36, 0, 1.78, -0.1, '#eeeeee'],
      [0.5, 0.18, 0.35, 0, 0.95, -0.35, '#263238'],
    ]),
  // A cow standing in the lane, entirely unbothered.
  cow: () =>
    boxes([
      [0.9, 0.85, 1.8, 0, 1.15, 0, '#f2ede3'],
      [0.5, 0.25, 0.5, 0, 1.65, 0.5, '#f2ede3'],
      [0.5, 0.55, 0.6, 0, 1.35, 1.15, '#ece5d8'],
      [0.7, 0.08, 0.08, 0, 1.75, 1.2, '#cfc3a8'],
      [0.18, 0.75, 0.18, 0.3, 0.38, 0.65, '#e5dccb'],
      [0.18, 0.75, 0.18, -0.3, 0.38, 0.65, '#e5dccb'],
      [0.18, 0.75, 0.18, 0.3, 0.38, -0.65, '#e5dccb'],
      [0.18, 0.75, 0.18, -0.3, 0.38, -0.65, '#e5dccb'],
      [0.32, 0.26, 0.12, 0, 1.28, 1.48, '#d98c8c'],
      [0.06, 0.55, 0.06, 0, 1.0, -0.93, '#cfc3a8'],
    ]),
  // Road works: striped barrier boards and cones across a lane.
  works: () =>
    boxes([
      [3.0, 0.32, 0.12, 0, 0.95, 0, '#ff6d00'],
      [3.0, 0.32, 0.12, 0, 0.55, 0, '#fafafa'],
      [0.1, 1.1, 0.1, 1.4, 0.55, 0, '#424242'],
      [0.1, 1.1, 0.1, -1.4, 0.55, 0, '#424242'],
      [0.38, 0.6, 0.38, 0.9, 0.3, -1.0, '#ff6d00'],
      [0.38, 0.6, 0.38, -0.9, 0.3, -1.0, '#ff6d00'],
      [0.38, 0.6, 0.38, 0, 0.3, 1.0, '#ff6d00'],
      [0.9, 1.0, 0.08, 0, 1.6, 0.1, '#fdd835'],
    ]),
}

/** Where each type's tail lights sit (x offsets, height, rear z); cows have none. */
export const TAIL = {
  taxi: { xs: [0.65, -0.65], y: 0.75, z: -2.02 },
  car: { xs: [0.7, -0.7], y: 0.78, z: -2.17 },
  bus: { xs: [1.05, -1.05], y: 0.9, z: -5.03 },
  truck: { xs: [1.05, -1.05], y: 0.75, z: -3.92 },
  rickshaw: { xs: [0.5, -0.5], y: 0.65, z: -1.22 },
  bike: { xs: [0], y: 0.9, z: -0.82 },
  works: { xs: [1.4, -1.4], y: 1.2, z: 0 },
}

/** Instance colours: car paint, rickshaw tubs, bike paint. White leaves the model's own colours. */
export const PAINTS = {
  car: ['#e8e8ec', '#b0b6c0', '#3a3d46', '#9d1c24', '#1f4e8c', '#e0d6c2'],
  rickshaw: ['#2e7d32', '#1b5e20', '#388e3c'],
  bike: ['#c62828', '#1565c0', '#212121', '#f9a825'],
}

const canvasTexture = (w, h, draw, repeat) => {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  draw(cv.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(...repeat)
  }
  return t
}

/** The painted rear of a goods truck: flowers, a border, and the road's oldest instruction. */
export const truckArt = () =>
  canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#1565c0'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#fdd835'
    g.fillRect(8, 8, w - 16, h - 16)
    g.fillStyle = '#c62828'
    g.fillRect(18, 18, w - 36, h - 36)
    for (let i = 0; i < 6; i++) {
      g.fillStyle = ['#fdd835', '#ffffff', '#66bb6a'][i % 3]
      g.beginPath()
      g.arc(42 + i * 34, 54, 12, 0, Math.PI * 2)
      g.fill()
    }
    g.fillStyle = '#ffffff'
    g.textAlign = 'center'
    g.font = 'bold 44px Georgia, serif'
    g.fillText('HORN', w / 2, 118)
    g.font = 'bold 34px Georgia, serif'
    g.fillText('OK', w / 2, 158)
    g.font = 'bold 40px Georgia, serif'
    g.fillText('PLEASE', w / 2, 204)
    g.font = 'italic 16px Georgia, serif'
    g.fillStyle = '#fdd835'
    g.fillText('use dipper at night', w / 2, 232)
  })

/** Lit and dark windows for the buildings either side. */
export const windows = () =>
  canvasTexture(
    64,
    128,
    (g, w, h) => {
      g.fillStyle = '#16122a'
      g.fillRect(0, 0, w, h)
      for (let y = 4; y < h; y += 10)
        for (let x = 4; x < w; x += 10) {
          const r = Math.random()
          g.fillStyle = r < 0.35 ? '#ffcf7a' : r < 0.45 ? '#9fd3ff' : '#241d3d'
          g.fillRect(x, y, 6, 6)
        }
    },
    [1, 1],
  )

const HOARDINGS = [
  ['VADA PAV', '24 × 7 · ₹20', '#fdd835', '#c62828'],
  ['CUTTING CHAI', 'half glass, full heart', '#ffffff', '#6d4c41'],
  ['WALUNJ.DEV', 'backend · AI · cloud', '#d4ff3a', '#16122a'],
  ['MONSOON SALE', 'umbrellas 50% off', '#ffffff', '#1565c0'],
  ['LOCAL FAST', 'Churchgate ⇄ Virar', '#16122a', '#ffb300'],
  ['DABBA EXPRESS', 'lunch, on time, always', '#ffffff', '#2e7d32'],
]
/** A roadside hoarding; `i` picks the ad. */
export const hoarding = (i) => {
  const [title, sub, fg, bg] = HOARDINGS[i % HOARDINGS.length]
  return canvasTexture(512, 192, (g, w, h) => {
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
    g.strokeStyle = fg
    g.lineWidth = 6
    g.strokeRect(10, 10, w - 20, h - 20)
    g.fillStyle = fg
    g.textAlign = 'center'
    g.font = 'bold 70px "Space Grotesk", Arial, sans-serif'
    g.fillText(title, w / 2, 100)
    g.font = '32px "Space Grotesk", Arial, sans-serif'
    g.fillText(sub, w / 2, 152)
  })
}
export const HOARDING_COUNT = HOARDINGS.length

/** Green overhead direction sign. */
export const gantrySign = (left, right) =>
  canvasTexture(512, 128, (g, w, h) => {
    g.fillStyle = '#0b6b3a'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#ffffff'
    g.lineWidth = 4
    g.strokeRect(6, 6, w - 12, h - 12)
    g.fillStyle = '#ffffff'
    g.font = 'bold 40px Arial, sans-serif'
    g.textAlign = 'left'
    g.fillText(`↑ ${left}`, 28, 80)
    g.textAlign = 'right'
    g.fillText(`${right} ↗`, w - 28, 80)
  })

/** Yellow-and-black divider stripes. */
export const dividerStripes = () =>
  canvasTexture(
    128,
    32,
    (g, w, h) => {
      g.fillStyle = '#f2c230'
      g.fillRect(0, 0, w, h)
      g.fillStyle = '#141414'
      for (let x = -h; x < w; x += 32) {
        g.beginPath()
        g.moveTo(x, h)
        g.lineTo(x + 16, h)
        g.lineTo(x + 16 + h, 0)
        g.lineTo(x + h, 0)
        g.fill()
      }
    },
    [60, 1],
  )

/** Asphalt with a little grain, repeated down the road. */
export const asphalt = () =>
  canvasTexture(
    128,
    128,
    (g, w, h) => {
      g.fillStyle = '#26232e'
      g.fillRect(0, 0, w, h)
      for (let i = 0; i < 900; i++) {
        g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.18)'
        g.fillRect(Math.random() * w, Math.random() * h, 2, 2)
      }
    },
    [4, 60],
  )

/** A soft round pool of street-light glow for the road surface. */
export const glowPool = () =>
  canvasTexture(128, 128, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    r.addColorStop(0, 'rgba(255,170,80,0.55)')
    r.addColorStop(0.5, 'rgba(255,150,60,0.2)')
    r.addColorStop(1, 'rgba(255,140,50,0)')
    g.fillStyle = r
    g.fillRect(0, 0, w, h)
  })
