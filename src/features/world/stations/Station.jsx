// Places a landmark at its stop, makes it clickable (drives there) and floats its name tag above it.
import { Html } from '@react-three/drei'
import { useStore } from '../../../lib/store.js'
import { CHAPTERS } from '../../story/chapters.js'

export default function Station({ station, labelHeight = 9, children }) {
  const chapter = CHAPTERS[station.index]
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
      <group onClick={onClick} onPointerOver={hover(true)} onPointerOut={hover(false)}>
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
