// In-drive controls: the "open this stop" prompt, the story-tour bar and the control hints.
import { useStore } from '../../lib/store.js'
import { CHAPTERS, chapterIndex } from '../story/chapters.js'
import Minimap from './Minimap.jsx'
import RadioHud from '../radio/RadioHud.jsx'
import ModePad from './ModePad.jsx'
import { goHome } from './goHome.js'

const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches

function TourBar() {
  const mode = useStore((s) => s.mode)
  const tourIndex = useStore((s) => s.tourIndex)
  const panelOpen = useStore((s) => Boolean(s.openId))
  const { step, startTour, startRoam, goTo } = useStore.getState()
  if (panelOpen) return null // the panel carries its own prev/next

  if (mode !== 'tour')
    return (
      <div className="tourbar card">
        <span className="tourbar__label">Free drive</span>
        <button
          type="button"
          className="btn btn--primary btn--sm"
          onClick={() => goTo(Math.max(0, chapterIndex(useStore.getState().nearId)))}
        >
          Resume story tour
        </button>
      </div>
    )
  const ch = CHAPTERS[tourIndex]
  return (
    <div className="tourbar card" role="group" aria-label="Story tour">
      <button type="button" className="btn btn--sm" onClick={() => step(-1)} aria-label="Previous stop">
        ←
      </button>
      <p className="tourbar__label" aria-live="polite">
        <span className="tourbar__num">
          {String(tourIndex + 1).padStart(2, '0')} / {CHAPTERS.length}
        </span>
        {ch.landmark}
      </p>
      <button
        type="button"
        className="btn btn--primary btn--sm"
        onClick={() => (tourIndex === CHAPTERS.length - 1 ? startTour() : step(1))}
      >
        {tourIndex === CHAPTERS.length - 1 ? 'Start over' : 'Next stop →'}
      </button>
      <button type="button" className="btn btn--ghost btn--sm" onClick={startRoam}>
        Free drive
      </button>
    </div>
  )
}

function Prompt() {
  const nearId = useStore((s) => s.nearId)
  const openId = useStore((s) => s.openId)
  const mode = useStore((s) => s.mode)
  if (!nearId || openId || mode === 'tour') return null
  const ch = CHAPTERS[chapterIndex(nearId)]
  return (
    <button type="button" className="prompt card" onClick={() => useStore.getState().playOrOpen(nearId)}>
      <kbd>E</kbd> Open <strong>{ch.landmark}</strong>
    </button>
  )
}

export default function Hud() {
  const phase = useStore((s) => s.phase)
  if (phase !== 'play') return null
  return (
    <>
      <Prompt />
      <TourBar />
      <Minimap />
      <RadioHud />
      {coarse && <ModePad className="mode-pad--drive" />}
      {/* touch screens have no Esc: this takes you back to the landing card */}
      {coarse && (
        <button type="button" className="mode-pad mode-pad--menu" onClick={goHome} aria-label="Menu: back to the start">
          <kbd>≡</kbd>
          <span>Menu</span>
        </button>
      )}
      <p className="keys card" aria-hidden="true">
        {coarse ? (
          'Tap the ground to drive there · tap a stop on the map · C for Highway Rush'
        ) : (
          <>
            <kbd>WASD</kbd> drive · <kbd>Shift</kbd> boost · <kbd>E</kbd> open · <kbd>Space</kbd> horn · <kbd>Q</kbd>{' '}
            radio wheel · <kbd>C</kbd> Highway Rush · <kbd>Esc</kbd> menu
          </>
        )}
      </p>
    </>
  )
}
