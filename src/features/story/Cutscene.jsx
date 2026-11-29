// The 2D layer of an arrival fight: iris in/out, 2.39:1 letterbox, grain and grade, the title card, the
// villain's name card and taunt, the special-move callout, the ultimate splash, the DEFEATED stamp, the
// cliffhanger with a "to be continued" teaser for the next stop, screen shake and impact sounds.
// Camera shots live in Player.jsx; the hero and villain are animated in hero/Protagonist.jsx.
import { useEffect, useRef } from 'react'
import { useStore } from '../../lib/store.js'
import { impact, sting, whoosh } from '../../lib/audio.js'
import { CHAPTERS, chapterIndex } from './chapters.js'
import { CUT, SCENES } from './cutscenes.js'

/** CSS animation shorthand for a beat that runs from `from` to `to` seconds. */
const beat = (name, [from, to]) => ({ animation: `${name} ${to - from}s ${from}s both` })
const at = (name, t, len) => ({ animation: `${name} ${len}s ${t}s both` })

/** Sound cues and screen shakes, scheduled against the same timeline as everything else. */
function useCues(cutscene) {
  useEffect(() => {
    if (!cutscene) return
    const root = document.documentElement
    const shake = () => {
      root.dataset.shake = String(Date.now()) // a fresh value restarts the CSS animation
      setTimeout(() => delete root.dataset.shake, 380)
    }
    const cues = [
      [CUT.title[0], sting],
      [CUT.dash[0], whoosh],
      [CUT.hit, () => (impact(), shake())],
      [CUT.jump[0], whoosh],
      [CUT.explode, () => (impact(true), shake())],
    ]
    const timers = cues.map(([t, fn]) => setTimeout(fn, t * 1000))
    return () => {
      timers.forEach(clearTimeout)
      delete root.dataset.shake
    }
  }, [cutscene])
}

export default function Cutscene() {
  const cutscene = useStore((s) => s.cutscene)
  const skip = useRef()
  useCues(cutscene)

  useEffect(() => {
    if (!cutscene) return
    const root = document.documentElement
    root.dataset.cutscene = 'on'
    skip.current?.focus({ preventScroll: true })
    return () => delete root.dataset.cutscene
  }, [cutscene])

  if (!cutscene) return null
  const idx = chapterIndex(cutscene.id)
  const chapter = CHAPTERS[idx]
  const next = CHAPTERS[idx + 1]
  const scene = SCENES[cutscene.id]
  const { villain } = scene
  const endCutscene = useStore.getState().endCutscene

  return (
    <div
      className="cut"
      key={cutscene.key}
      style={{ '--tint': scene.tint, '--cut-d': `${CUT.duration}s` }}
      role="dialog"
      aria-modal="true"
      aria-label={`${chapter.landmark}: ${villain.name} fight`}
    >
      <div className="cut__grade" />
      <div className="cut__grain" />
      <div className="cut__speed" style={at('cut-speed', CUT.title[0], 0.6)} />
      <div className="cut__tension" style={beat('cut-tension', [CUT.shots[2], CUT.shots[3]])} />
      <div className="cut__wind" style={beat('cut-wind', [CUT.shots[2], CUT.slash[1]])} />
      <div className="cut__speed" style={at('cut-speed', CUT.ultimate[0], 0.7)} />
      {CUT.shots.slice(1).map((t) => (
        <div key={t} className="cut__flash" style={at('cut-flash', t, 0.22)} />
      ))}
      <div className="cut__flash cut__flash--big" style={at('cut-flash', CUT.explode, 0.5)} />

      <div className="cut__title" style={beat('cut-slam', CUT.title)}>
        <span className="cut__stop">Stop {String(idx + 1).padStart(2, '0')}</span>
        <strong className="cut__name">{chapter.landmark}</strong>
        <span className="cut__kicker">{chapter.kicker}</span>
      </div>

      <div className="cut__villain" style={beat('cut-villain', CUT.villainCard)}>
        <span className="cut__tag">{villain.boss ? 'Final boss' : 'Villain'}</span>
        <strong>{villain.name}</strong>
        <span>{villain.epithet}</span>
      </div>

      <div className="cut__move" style={beat('cut-move', CUT.special)}>
        <span className="cut__tag">Special move</span>
        <strong>{scene.special}</strong>
      </div>

      <div className="cut__ult" style={beat('cut-ult', CUT.ultimate)}>
        <span>Ultimate</span>
        <strong>{scene.ultimate}</strong>
      </div>

      <p className="cut__stamp" style={beat('cut-stamp', CUT.defeated)}>
        {villain.boss ? 'Boss defeated' : 'Defeated'}
      </p>

      <div className="cut__next" style={beat('cut-next', CUT.next)}>
        <span className="cut__tag">{next ? 'To be continued…' : 'The end?'}</span>
        <strong>
          {next ? `Next ▸ Stop ${String(idx + 2).padStart(2, '0')} · ${next.landmark}` : 'Your move ▸ say hi'}
        </strong>
      </div>

      <div className="cut__bar cut__bar--top">
        <button ref={skip} type="button" className="cut__skip" onClick={endCutscene}>
          Skip <kbd>Esc</kbd>
        </button>
      </div>
      <div className="cut__bar cut__bar--bottom">
        <p className="cut__line" style={beat('cut-line', CUT.heroLine)} aria-live="polite">
          {scene.lines.hero}
        </p>
        <p className="cut__line cut__line--villain" style={beat('cut-line', CUT.villainLine)} aria-live="polite">
          <span className="cut__speaker">{villain.name}:</span> {scene.lines.villain}
        </p>
        <p className="cut__line" style={beat('cut-line', CUT.cliffLine)} aria-live="polite">
          {scene.lines.cliff}
        </p>
      </div>
      <div className="cut__iris" />
    </div>
  )
}
