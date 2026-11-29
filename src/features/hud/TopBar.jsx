import { useStore } from '../../lib/store.js'
import { setSound } from '../../lib/audio.js'
import { LINKS } from '../story/chapters.js'

const QUALITIES = ['auto', 'low', 'medium', 'high']

export default function TopBar({ webgl }) {
  const quality = useStore((s) => s.quality)
  const autoTier = useStore((s) => s.autoTier)
  const sound = useStore((s) => s.sound)
  const highway = useStore((s) => s.phase === 'highway')
  const { toggleList, setQuality, toggleSound, startHighway, exitHighway } = useStore.getState()

  const onSound = () => {
    setSound(!sound)
    toggleSound()
  }

  return (
    <header className="topbar">
      <a className="brand card" href={LINKS.classic} aria-label="Vedant Walunj, classic portfolio">
        <span className="brand__mark">VW©2026</span>
        <span className="brand__sub">Night Drive</span>
      </a>
      <nav className="nav card" aria-label="Site">
        <button type="button" onClick={() => toggleList()}>
          Chapters
        </button>
        <a href={`mailto:${LINKS.email}`}>Contact</a>
        {webgl && (
          <button
            type="button"
            onClick={() => {
              setSound(sound) // audio may only start inside a click
              ;(highway ? exitHighway : startHighway)()
            }}
          >
            {highway ? 'Night Drive' : 'Highway Rush'}
          </button>
        )}
        {webgl && (
          <label className="nav__select">
            <span>Display</span>
            <select value={quality} onChange={(e) => setQuality(e.target.value)}>
              {QUALITIES.map((q) => (
                <option key={q} value={q}>
                  {q === 'auto' ? `Auto (${autoTier})` : q[0].toUpperCase() + q.slice(1)}
                </option>
              ))}
            </select>
          </label>
        )}
        {webgl && (
          <button type="button" onClick={onSound} aria-pressed={sound}>
            Sound {sound ? 'on' : 'off'}
          </button>
        )}
      </nav>
    </header>
  )
}
