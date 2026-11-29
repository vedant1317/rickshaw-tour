// Slide-in panel for the stop the rickshaw has arrived at. Right drawer on desktop, bottom sheet on phones.
import { useEffect, useRef } from 'react'
import { useStore } from '../../lib/store.js'
import { chime } from '../../lib/audio.js'
import { CHAPTERS, chapterIndex } from './chapters.js'
import ChapterBody from './ChapterBody.jsx'

export default function ChapterPanel() {
  const openId = useStore((s) => s.openId)
  const heading = useRef()
  const idx = chapterIndex(openId)

  useEffect(() => {
    if (idx < 0) return
    chime()
    // Move focus to the new content so keyboard and screen-reader users land on it.
    heading.current?.focus({ preventScroll: true })
  }, [idx])

  if (idx < 0) return null
  const chapter = CHAPTERS[idx]
  const { close, goTo, startRoam, replayCutscene } = useStore.getState()
  const last = idx === CHAPTERS.length - 1

  return (
    <aside className="panel card" aria-labelledby={`panel-${chapter.id}`} key={chapter.id}>
      <button type="button" className="panel__close" onClick={close} aria-label="Close chapter (Esc)">
        ×
      </button>
      <p className="panel__stop">
        Stop {String(idx + 1).padStart(2, '0')} · {chapter.landmark}
      </p>
      <button type="button" className="panel__replay" onClick={() => replayCutscene(chapter.id)}>
        ▶ Replay cutscene
      </button>
      <ChapterBody chapter={chapter} headingId={`panel-${chapter.id}`} headingRef={heading} />
      <div className="panel__nav">
        {idx > 0 && (
          <button type="button" className="btn btn--sm" onClick={() => goTo(idx - 1)}>
            ← {CHAPTERS[idx - 1].landmark}
          </button>
        )}
        <button type="button" className="btn btn--ghost btn--sm" onClick={startRoam}>
          Free drive
        </button>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => goTo(last ? 0 : idx + 1)}>
          {last ? 'Another lap ↺' : `${CHAPTERS[idx + 1].landmark} →`}
        </button>
      </div>
    </aside>
  )
}
