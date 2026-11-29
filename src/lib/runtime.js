// Mutable per-frame state. Written by the 3D loop and input handlers, read by the minimap; never rendered by React.
import * as THREE from 'three'
import { START } from './layout.js'

export const runtime = {
  player: {
    position: START.position.clone(),
    heading: START.heading, // yaw in radians, 0 = facing +z
    speed: 0,
    u: START.u, // position along the road loop (0..1), used by the story tour
  },
  keys: new Set(),
  target: null, // THREE.Vector3 for click/tap-to-drive
  cutT: -1, // seconds into the current cutscene, -1 when none is playing
  heroFocus: new THREE.Vector3(), // the hero's chest in world space during a fight (for occlusion)
  timeScale: 1, // < 1 while the radio wheel is open (GTA-style slow motion)
}

export const setDriveTarget = (point) => {
  runtime.target = new THREE.Vector3(point.x, 0, point.z)
}
