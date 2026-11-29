// The opening card shown over the slowly orbiting city.
import { useStore } from '../../lib/store.js'
import { CHAPTERS } from '../story/chapters.js'
import { setSound } from '../../lib/audio.js'

const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches

export default function Intro() {
  const phase = useStore((s) => s.phase)
  const ready = useStore((s) => s.ready)
  const sound = useStore((s) => s.sound)
  if (phase !== 'intro') return null
  const hello = CHAPTERS[0]

  // Audio contexts may only start inside a user gesture, so (re)arm sound on the start click.
  const begin = (action) => () => {
    setSound(sound)
    action()
  }
  const { startTour, startRoam, startHighway, toggleList } = useStore.getState()

  return (
    <section className="intro card" aria-labelledby="intro-title">
      <p className="eyebrow">
        <span className="dot" aria-hidden="true" /> {hello.kicker}
      </p>
      <h1 id="intro-title">
        Vedant Walunj<span className="accent">.</span>
      </h1>
      <p className="lede">
        Backend systems, AI agents and cloud security. Hop in the auto-rickshaw for a night drive through everything
        I've built: <strong>{CHAPTERS.length} stops</strong>, one lap of a tiny Mumbai.
      </p>
      <div className="intro__actions">
        <button type="button" className="btn btn--primary" disabled={!ready} onClick={begin(startTour)}>
          {ready ? 'Start the story tour' : 'Brewing the filter coffee…'}
        </button>
        <button type="button" className="btn" disabled={!ready} onClick={begin(startRoam)}>
          Free drive
        </button>
        <button type="button" className="btn" disabled={!ready} onClick={begin(startHighway)}>
          Highway Rush
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => toggleList(true)}>
          Read it as a list
        </button>
      </div>
      {coarse ? (
        <p className="hint">Tap the ground to drive there, or tap a numbered stop on the map.</p>
      ) : (
        <p className="hint">
          <kbd>W</kbd>
          <kbd>A</kbd>
          <kbd>S</kbd>
          <kbd>D</kbd> drive · <kbd>Shift</kbd> boost · <kbd>E</kbd> open a stop · <kbd>Space</kbd> horn · <kbd>C</kbd>{' '}
          Highway Rush · or click the ground to drive there.
        </p>
      )}
    </section>
  )
}
