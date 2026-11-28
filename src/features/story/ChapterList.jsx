// Everything on one scrollable page: the accessible reading mode and the fallback when WebGL is unavailable.
import { useEffect, useRef } from 'react'
import { useStore } from '../../lib/store.js'
import { CHAPTERS } from './chapters.js'
import ChapterBody from './ChapterBody.jsx'

export default function ChapterList({ forced = false }) {
  const show = useStore((s) => s.showList) || forced
  const title = useRef()
  useEffect(() => {
    if (show && !forced) title.current?.focus()
  }, [show, forced])
  if (!show) return null
  const { toggleList, goTo } = useStore.getState()

  return (
    <div
      className="list"
      role={forced ? undefined : 'dialog'}
      aria-modal={forced ? undefined : true}
      aria-labelledby="list-title"
    >
      <div className="list__inner">
        <header className="list__head">
          <h1 id="list-title" ref={title} tabIndex={-1}>
            Vedant Walunj<span className="accent">.</span>{' '}
            <span className="list__sub">All {CHAPTERS.length} stops</span>
          </h1>
          {forced ? (
            <p className="hint">Your browser couldn't start WebGL, so here is the whole story as a page.</p>
          ) : (
            <button type="button" className="btn btn--sm" onClick={() => toggleList(false)}>
              Back to the drive (Esc)
            </button>
          )}
        </header>
        <ol className="list__chapters">
          {CHAPTERS.map((c, i) => (
            <li key={c.id} className="list__chapter">
              <p className="panel__stop">
                Stop {String(i + 1).padStart(2, '0')} · {c.landmark}
              </p>
              <ChapterBody chapter={c} headingId={`list-${c.id}`} />
              {!forced && (
                <button type="button" className="btn btn--sm" onClick={() => goTo(i)}>
                  Drive here
                </button>
              )}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
