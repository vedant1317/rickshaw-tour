// Back to the landing card from the drive: park the rickshaw, quiet the engine, show the intro again.
// Shared by the Esc key and the touch Menu pad.
import { runtime } from '../../lib/runtime.js'
import { useStore } from '../../lib/store.js'
import { setEngineSpeed } from '../../lib/audio.js'

export function goHome() {
  runtime.keys.clear()
  runtime.target = null
  runtime.player.speed = 0
  setEngineSpeed(0)
  useStore.getState().goHome()
}
