// The touch version of the C key: one tap switches between Night Drive and Highway Rush.
import { useStore } from '../../lib/store.js'
import { setSound } from '../../lib/audio.js'
import { runtime } from '../../lib/runtime.js'

export default function ModePad({ className = '' }) {
  const highway = useStore((s) => s.phase === 'highway')
  const toggle = () => {
    const s = useStore.getState()
    setSound(s.sound) // a tap counts as a gesture, so audio may start here
    runtime.keys.clear()
    if (highway) s.exitHighway()
    else s.startHighway()
  }
  return (
    <button
      type="button"
      className={`mode-pad ${className}`}
      onClick={toggle}
      aria-label={highway ? 'Back to Night Drive' : 'Switch to Highway Rush'}
    >
      <kbd>C</kbd>
      <span>{highway ? 'Exit' : 'Highway'}</span>
    </button>
  )
}
