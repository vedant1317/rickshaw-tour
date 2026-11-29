// The 2D layer of an arrival fight: iris in/out, 2.39:1 letterbox, grain and grade, the title card, the
// villain's name card, taunt and attack callout, the special-move callout, the slow-motion ultimate
// close-up (focus lines and the ultimate's name; the colour drain is in the postprocessing), the villain going down,
// and the JoJo-style ending: the last frame held in monochrome, the TO BE CONTINUED arrow and the outro song. Every sound cue is scheduled
// here per stop's move set. Camera: Player.jsx; hero, villain and effects: hero/Protagonist.jsx.
import { useEffect, useRef } from 'react'
import { useStore } from '../../lib/store.js'
import { impact, sfx, sting, whoosh } from '../../lib/audio.js'
import { BARRAGE, BEAM, DROPS, FLIGHT, HOP, RUSH, SLAM_AT, THOUSAND } from '../../lib/choreography.js'
import { playOutro, preloadOutro, stopOutro } from '../../lib/outro.js'
import { runtime } from '../../lib/runtime.js'
import { CHAPTERS, chapterIndex } from './chapters.js'
import { CUT, SCENES } from './cutscenes.js'

/** CSS animation shorthand for a beat that runs from `from` to `to` seconds. */
const beat = (name, [from, to]) => ({ animation: `${name} ${to - from}s ${from}s both` })
const at = (name, t, len) => ({ animation: `${name} ${len}s ${t}s both` })

/** The sound cues for one fight: [time, fn] pairs matching its attack, special and ultimate. */
function cuesFor({ attack, special, ultimate }, shake) {
  const S = CUT.special[0]
  const [U, E] = CUT.strike
  const attacks = {
    barrage: BARRAGE.flatMap((f) => [
      [f - 0.2, sfx.charge],
      [f, sfx.zap],
      [f + FLIGHT, () => (sfx.clang(), shake())],
    ]),
    beam: [
      [BEAM[0] - 0.4, sfx.charge],
      [BEAM[0], () => (sfx.beam(BEAM[1] - BEAM[0]), sfx.clang(), shake())],
    ],
    rain: DROPS.flatMap(([land]) => [
      [land - 0.33, sfx.whistle],
      [land, sfx.land],
    ]),
    charge: [
      [RUSH[0], sfx.stomp],
      [RUSH[1], () => (sfx.clang(), impact(), shake())],
    ],
    shockwave: [
      [SLAM_AT, () => (sfx.boom(), shake())],
      [HOP[0], whoosh],
      [HOP[1], sfx.land],
    ],
  }
  const specials = {
    kick: [
      [S, () => (whoosh(), sfx.steps())],
      [S + 0.5, sfx.kick],
    ],
    volley: [
      [S, whoosh],
      [S + 0.3, whoosh],
      [S + 0.55, sfx.kick],
    ],
    zigzag: [
      [S, sfx.steps],
      [S + 0.3, sfx.steps],
      [S + 0.55, sfx.kick],
    ],
  }
  const step = (E - U - 0.15) / THOUSAND.length
  const ultimates = {
    slam: [
      [U, whoosh],
      [U + 0.4, sfx.swing],
      [U + 0.45, sfx.shing],
    ],
    spin: [0, 0.15, 0.3, 0.45].map((d) => [U + d, sfx.swing]).concat([[U + 0.6, sfx.shing]]),
    blink: [
      [U + 0.08, sfx.zip],
      [U + 0.22, sfx.shing],
    ],
    rising: [
      [U, sfx.steps],
      [U + 0.18, sfx.swing],
      [U + 0.3, sfx.shing],
    ],
    thousand: THOUSAND.flatMap((_, j) => [
      [U + j * step + step * 0.3, sfx.zip],
      [U + j * step + step * 0.4, sfx.shing],
    ]),
  }
  return [
    ...attacks[attack],
    ...specials[special],
    [CUT.specialHit, () => (impact(), shake())],
    // the slow-motion power-up
    [CUT.charge[0], sfx.timeStop],
    [CUT.charge[0] + 0.35, sfx.heartbeat],
    [CUT.charge[0] + 1.0, sfx.heartbeat],
    [CUT.charge[0] + 1.5, sfx.powerUp],
    ...ultimates[ultimate],
    [CUT.explode, () => (impact(true), shake(), sfx.debris())],
    [CUT.land[0] + 0.05, sfx.land],
    [CUT.defeated[0], () => impact()],
  ]
}

/** Schedules the fight's sounds, screen shakes, the freeze and the outro song. */
function useCues(cutscene) {
  useEffect(() => {
    if (!cutscene) return
    const root = document.documentElement
    const shake = () => {
      root.dataset.shake = String(Date.now()) // a fresh value restarts the CSS animation
      setTimeout(() => delete root.dataset.shake, 380)
    }
    const soundOn = () => useStore.getState().sound
    preloadOutro()
    const cues = [
      [CUT.title[0], sting],
      [CUT.villainIn[0], sfx.rumble],
      ...cuesFor(SCENES[cutscene.id].moves, shake),
      [CUT.outro, () => soundOn() && playOutro(CUT.freeze - CUT.outro)],
      [CUT.freeze, () => (root.dataset.freeze = 'on')],
    ]
    const timers = cues.map(([t, fn]) => setTimeout(fn, t * 1000))
    return () => {
      timers.forEach(clearTimeout)
      stopOutro()
      delete root.dataset.shake
      delete root.dataset.freeze
    }
  }, [cutscene])
}

/** The JoJo TO BE CONTINUED arrow: black body, chalky white outline, hand lettering, two triangles. */
function ToBeContinued() {
  return (
    <svg className="tbc" viewBox="0 0 420 64" role="img" aria-label="To Be Continued">
      <g fill="#0b0b0b" stroke="#f2f2ec" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M6 32 L52 4 L52 18 L318 17 L319 47 L52 46 L52 60 Z" />
        <path d="M328 15 L354 15 L330 50 Z" />
        <path d="M366 15 L396 15 L372 50 L344 50 Z" />
      </g>
      <text x="188" y="41" textAnchor="middle" className="tbc__text">
        To Be Continued
      </text>
    </svg>
  )
}

export default function Cutscene() {
  const cutscene = useStore((s) => s.cutscene)
  const skip = useRef()
  const still = useRef()
  useCues(cutscene)

  // FreezeFrame.jsx hands over the monochrome copy of the last frame when the fight freezes.
  useEffect(() => {
    if (!cutscene) return
    runtime.onFreezeShot = (canvas) => still.current?.replaceChildren(canvas)
    return () => (runtime.onFreezeShot = null)
  }, [cutscene])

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
      <div className="cut__still" ref={still} />
      <div className="cut__grade" />
      <div className="cut__grain" />
      <div className="cut__speed" style={at('cut-speed', CUT.title[0], 0.6)} />
      <div className="cut__tension" style={beat('cut-tension', [CUT.shots[2], CUT.shots[3]])} />
      <div className="cut__wind" style={beat('cut-wind', [CUT.shots[2], CUT.strike[1]])} />
      {/* Shots blend into each other (see cutsceneCamera); only the big hits get a flash. */}
      <div className="cut__flash" style={at('cut-flash', CUT.specialHit, 0.22)} />
      <div className="cut__flash cut__flash--big" style={at('cut-flash', CUT.explode, 0.5)} />

      {/* Slow-motion ultimate close-up: drained colour, closing focus lines, glow at the edges. */}
      <div className="cut__slowmo" style={beat('cut-slowmo', CUT.charge)}>
        <div className="cut__focus" />
      </div>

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

      <div className="cut__move cut__move--enemy" style={beat('cut-move', CUT.attackCard)}>
        <span className="cut__tag">{villain.name} attacks</span>
        <strong>{villain.attack}</strong>
      </div>

      <div className="cut__move" style={beat('cut-move', CUT.specialCard)}>
        <span className="cut__tag">Special move</span>
        <strong>{scene.special}</strong>
      </div>

      <div className="cut__ult" style={beat('cut-ult', CUT.ultimate)}>
        <span>Ultimate</span>
        <strong>{scene.ultimate}</strong>
      </div>

      {/* JoJo-style ending: the last frame holds in monochrome (cut__still) and the arrow slides in. */}
      <div className="cut__mono" style={beat('cut-mono', [CUT.freeze, CUT.irisOut[1]])} />
      <div className="cut__tbc" style={beat('cut-tbc', [CUT.freeze, CUT.irisOut[1]])}>
        <ToBeContinued />
      </div>
      <p className="cut__next" style={beat('cut-next', CUT.next)}>
        {next
          ? `Next ▸ Stop ${String(idx + 2).padStart(2, '0')} · ${next.landmark}`
          : 'Next ▸ Chapter 12 · coming soon'}
      </p>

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
