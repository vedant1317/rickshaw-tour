// Top-down map: the road loop, numbered stops (click to drive there) and a live marker for the rickshaw.
import { useEffect, useRef } from 'react'
import { HOBBY_SPOTS, ISLAND_R, ROAD_SAMPLES, STATIONS } from '../../lib/layout.js'
import { runtime } from '../../lib/runtime.js'
import { useStore } from '../../lib/store.js'
import { CHAPTERS } from '../story/chapters.js'

const R = ISLAND_R + 6
const ROAD_PATH = ROAD_SAMPLES.filter((_, i) => i % 6 === 0)
  .map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.z.toFixed(1)}`)
  .join(' ')
const pct = (v) => `${((v + R) / (2 * R)) * 100}%`

export default function Minimap() {
  const marker = useRef()
  const current = useStore((s) => s.openId || s.nearId)

  useEffect(() => {
    let raf
    const tick = () => {
      const { position, heading } = runtime.player
      marker.current?.setAttribute(
        'transform',
        `translate(${position.x.toFixed(2)} ${position.z.toFixed(2)}) rotate(${((-heading * 180) / Math.PI).toFixed(1)})`,
      )
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <nav className="minimap card" aria-label="Map of stops">
      <div className="minimap__inner">
        <svg viewBox={`${-R} ${-R} ${2 * R} ${2 * R}`} aria-hidden="true">
          <circle r={ISLAND_R} className="minimap__land" />
          <circle r={15} className="minimap__hill" />
          <path d={`${ROAD_PATH} Z`} className="minimap__road" />
          <g ref={marker}>
            <path d="M0 4 L-3 -3 L0 -1.5 L3 -3 Z" className="minimap__me" />
          </g>
        </svg>
        {STATIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`minimap__stop${current === s.id ? ' is-current' : ''}`}
            style={{ left: pct(s.position.x), top: pct(s.position.z) }}
            onClick={() => useStore.getState().goTo(s.index)}
            aria-label={`Drive to stop ${s.index + 1}: ${CHAPTERS[s.index].landmark}`}
            title={CHAPTERS[s.index].landmark}
          >
            {s.index + 1}
          </button>
        ))}
        <span
          className="minimap__soon"
          style={{ left: pct(HOBBY_SPOTS.dock.position.x), top: pct(HOBBY_SPOTS.dock.position.z) }}
          title="Chapter 12 · coming soon"
          aria-hidden="true"
        >
          ?
        </span>
      </div>
    </nav>
  )
}
