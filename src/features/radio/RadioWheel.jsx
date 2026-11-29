// The station wheel: station logos in a ring (Radio Off at the top), the highlighted one in the middle.
// Point at a logo (mouse direction from the centre works, like a thumbstick), use ←/→, then click, press
// Enter, or let go of Q. Esc closes without changing station.
import { useEffect, useRef } from 'react'
import { useStore } from '../../lib/store.js'

export default function RadioWheel() {
  const pick = useStore((s) => s.radio.pick)
  const stations = useStore((s) => s.radioStations)
  const { pickStation, tuneRadio, closeWheel } = useStore.getState()
  const dialog = useRef()
  const slots = [
    { id: 'off', name: 'Radio Off', short: 'OFF', genre: 'Silence', colors: ['#3b3460', '#1a1533'] },
    ...stations,
  ]
  const current = slots.find((s) => s.id === pick) ?? slots[0]

  useEffect(() => dialog.current?.focus({ preventScroll: true }), [])

  // Aim from the centre like a thumbstick: the slot nearest the pointer's angle gets highlighted.
  const onPointerMove = (e) => {
    const r = dialog.current.getBoundingClientRect()
    const dx = e.clientX - (r.left + r.width / 2)
    const dy = e.clientY - (r.top + r.height / 2)
    if (Math.hypot(dx, dy) < 60) return
    const a = (Math.atan2(dy, dx) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2) // 0 at the top, clockwise
    const i = Math.round((a / (Math.PI * 2)) * slots.length) % slots.length
    if (slots[i].id !== pick) pickStation(slots[i].id)
  }

  return (
    <div className="wheel-backdrop" onClick={closeWheel}>
      <div
        ref={dialog}
        className="wheel"
        role="dialog"
        aria-modal="true"
        aria-label="Radio stations"
        tabIndex={-1}
        onPointerMove={onPointerMove}
        onClick={(e) => e.stopPropagation()}
      >
        {slots.map((s, i) => {
          const a = (i / slots.length) * Math.PI * 2 - Math.PI / 2
          return (
            <button
              key={s.id}
              type="button"
              className={`wheel__slot${s.id === pick ? ' is-picked' : ''}`}
              style={{
                '--x': `${Math.cos(a) * 100}%`,
                '--y': `${Math.sin(a) * 100}%`,
                '--a': s.colors[0],
                '--b': s.colors[1],
              }}
              onPointerEnter={() => pickStation(s.id)}
              onFocus={() => pickStation(s.id)}
              onClick={() => tuneRadio(s.id)}
              aria-label={s.name}
            >
              {s.short}
            </button>
          )
        })}
        <div className="wheel__centre" aria-live="polite">
          <strong>{current.name}</strong>
          <span>{current.genre}</span>
          {current.track && (
            <em>
              {current.track.title} · {current.track.artist}
            </em>
          )}
        </div>
      </div>
      <p className="wheel__hint">
        Aim with the mouse or <kbd>←</kbd>
        <kbd>→</kbd> · release <kbd>Q</kbd>, click or <kbd>Enter</kbd> to tune · <kbd>Esc</kbd> cancel
      </p>
    </div>
  )
}
