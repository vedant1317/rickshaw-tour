// The JoJo freeze frame: the moment a fight reaches CUT.freeze, grabs the frame that was just drawn (after
// postprocessing), grades it to high-contrast monochrome and hands it to the cutscene overlay, which shows it
// as a still over the live world. Runs after the composer (priority 2); when postprocessing is off nothing else
// renders the scene, so this does the plain render itself.
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { runtime } from '../../lib/runtime.js'
import { useStore } from '../../lib/store.js'
import { CUT } from '../story/cutscenes.js'

const CONTRAST = 1.3

/** Copies the WebGL canvas into a 2D canvas and turns it grey (Rec. 601 luma, contrast boost). */
function monochrome(src) {
  const c = document.createElement('canvas')
  c.width = src.width
  c.height = src.height
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(src, 0, 0)
  const img = ctx.getImageData(0, 0, c.width, c.height)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
    const v = (y - 118) * CONTRAST + 128
    d[i] = d[i + 1] = d[i + 2] = v < 0 ? 0 : v > 255 ? 255 : v
  }
  ctx.putImageData(img, 0, 0)
  return c
}

export default function FreezeFrame({ post }) {
  const taken = useRef(null)
  useFrame(({ gl, scene, camera }) => {
    if (!post) gl.render(scene, camera)
    const cut = useStore.getState().cutscene
    if (!cut || runtime.cutT < CUT.freeze || taken.current === cut.key) return
    taken.current = cut.key
    try {
      runtime.onFreezeShot?.(monochrome(gl.domElement))
    } catch {
      /* canvas unreadable: the overlay keeps its own fallback */
    }
  }, 2)
  return null
}
