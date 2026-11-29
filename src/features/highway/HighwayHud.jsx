// Highway Rush HUD: speedo, score, dents, boost meter and combo while you drive; the start card, pause card,
// and the GTA-style WASTED screen with your results at the end. Touch controls on phones.
import { useStore } from '../../lib/store.js'
import { setSound } from '../../lib/audio.js'
import { runtime } from '../../lib/runtime.js'
import RadioHud from '../radio/RadioHud.jsx'
import ModePad from '../hud/ModePad.jsx'
import { HEALTH } from './sim.js'
import { game, useHighway } from './state.js'

const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches

/** A seven-segment LED readout with the unlit "8"s ghosted behind it, like a real meter display. */
function Led({ value, digits, className = '' }) {
  const text = String(value).padStart(digits, '!') // "!" is a blank cell in DSEG7
  const ghost = text.replace(/[^.:]/g, '8')
  return (
    <span className={`led ${className}`}>
      <span className="led__ghost" aria-hidden="true">
        {ghost}
      </span>
      <span className="led__lit">{text}</span>
    </span>
  )
}

/** The stats, built as a Mumbai auto-rickshaw fare meter: tin FOR HIRE flag, red fare LEDs, small readouts. */
function Stats() {
  const hud = useHighway((s) => s.hud)
  const segs = 10
  const lit = Math.round(hud.boost * segs)
  return (
    <div className="meter" aria-label={`Fare ₹${hud.fare}, ${hud.speed} km/h, score ${hud.score}`}>
      <span className="meter__flag" aria-hidden="true">
        <span>FOR</span>
        <span>HIRE</span>
      </span>
      <p className="meter__brand" aria-hidden="true">
        <span>AUTO·METER</span>
        <span>MH-02</span>
      </p>
      <p className="meter__fare">
        <span className="meter__rupee" aria-hidden="true">
          ₹
        </span>
        <Led value={`${hud.fare}.00`} digits={6} />
      </p>
      <dl className="meter__rows">
        <div>
          <dt>KM</dt>
          <dd>
            <Led value={hud.km.toFixed(2)} digits={5} className="led--amber" />
          </dd>
        </div>
        <div>
          <dt>KM/H</dt>
          <dd>
            <Led value={hud.speed} digits={3} className="led--amber" />
          </dd>
        </div>
        <div className="meter__wide">
          <dt>SCORE</dt>
          <dd>
            <Led value={hud.score} digits={6} className="led--green" />
          </dd>
        </div>
      </dl>
      <div className="meter__foot">
        <div className="meter__lives" aria-label={`${hud.health} of ${HEALTH} lives left`}>
          <span className="meter__tag">LIFE</span>
          {Array.from({ length: HEALTH }, (_, i) => (
            <i key={i} className={i < hud.health ? 'is-on' : ''} />
          ))}
        </div>
        <div
          className={`meter__boost${hud.boosting ? ' is-on' : ''}`}
          aria-label={`Boost ${Math.round(hud.boost * 100)}%`}
        >
          <span className="meter__tag">BOOST</span>
          {Array.from({ length: segs }, (_, i) => (
            <i key={i} className={i < lit ? 'is-on' : ''} />
          ))}
        </div>
      </div>
      {hud.combo > 1 && <p className="meter__combo">COMBO ×{hud.combo}</p>}
      <div className="meter__keys" aria-hidden="true">
        <span>HIRE</span>
        <span>STOP</span>
        <span>PAY</span>
      </div>
    </div>
  )
}

function Toasts() {
  const toasts = useHighway((s) => s.toasts)
  return (
    <div className="hw-toasts" aria-live="polite">
      {toasts.map((t) => (
        <p key={t.id} className={`hw-toast hw-toast--${t.kind}`}>
          {t.text}
        </p>
      ))}
    </div>
  )
}

/** Hold-to-press button for touch controls. */
function Pad({ label, k, className = '', children }) {
  const set = (on) => (e) => {
    e.preventDefault()
    game.touch[k] = on
  }
  return (
    <button
      type="button"
      className={`hw-pad ${className}`}
      aria-label={label}
      onPointerDown={set(true)}
      onPointerUp={set(false)}
      onPointerLeave={set(false)}
      onPointerCancel={set(false)}
    >
      {children}
    </button>
  )
}

function TouchControls() {
  return (
    <div className="hw-touch">
      <div className="hw-touch__side">
        <Pad label="Steer left" k="left">
          ◀
        </Pad>
        <Pad label="Steer right" k="right">
          ▶
        </Pad>
      </div>
      <div className="hw-touch__side">
        <button
          type="button"
          className="hw-pad hw-pad--small"
          aria-label="Horn"
          onPointerDown={() => runtime.keys.add('h')}
        >
          📯
        </button>
        <Pad label="Boost" k="boost" className="hw-pad--small">
          ⚡
        </Pad>
        <Pad label="Brake" k="brake">
          ■
        </Pad>
      </div>
    </div>
  )
}

function Back({ className = 'btn btn--ghost' }) {
  return (
    <button type="button" className={className} onClick={() => useStore.getState().exitHighway()}>
      ← Back to Night Drive
    </button>
  )
}

function StartCard() {
  const best = useHighway((s) => s.best)
  const sound = useStore((s) => s.sound)
  const go = () => {
    setSound(sound) // audio may only start inside a click
    useHighway.getState().start()
  }
  return (
    <section className="hw-card card" aria-labelledby="hw-title">
      <p className="eyebrow">
        <span className="dot" aria-hidden="true" /> Endless mode
      </p>
      <h2 id="hw-title">Highway Rush</h2>
      <p className="lede">
        Rush hour on the expressway, forever. The meter's running, so the rickshaw drives itself: you weave. Shave past
        taxis, buses and painted trucks for <strong>close calls</strong>, chain them for combos, and spend the boost
        they earn. Honk and traffic moves over (cows don't). Three dents and you're done.
      </p>
      <ul className="hw-keys">
        {coarse ? (
          <li>◀ ▶ steer · ■ brake · ⚡ boost · 📯 horn · C back to Night Drive</li>
        ) : (
          <>
            <li>
              <kbd>A</kbd>
              <kbd>D</kbd> or <kbd>←</kbd>
              <kbd>→</kbd> steer · <kbd>S</kbd>/<kbd>↓</kbd> brake
            </li>
            <li>
              <kbd>Shift</kbd> boost · <kbd>Space</kbd> horn · <kbd>Q</kbd> radio · <kbd>Esc</kbd> pause · <kbd>C</kbd>{' '}
              exit
            </li>
          </>
        )}
      </ul>
      {best > 0 && <p className="hw-best">Best: {best.toLocaleString('en-IN')}</p>}
      <div className="intro__actions">
        <button type="button" className="btn btn--primary" onClick={go} autoFocus>
          Start driving
        </button>
        <Back />
      </div>
    </section>
  )
}

function PauseCard() {
  const { resume, start } = useHighway.getState()
  return (
    <section className="hw-card card" aria-labelledby="hw-pause">
      <h2 id="hw-pause">Paused</h2>
      <div className="intro__actions">
        <button type="button" className="btn btn--primary" onClick={resume} autoFocus>
          Resume
        </button>
        <button type="button" className="btn" onClick={start}>
          Restart
        </button>
        <Back />
      </div>
    </section>
  )
}

function Wasted() {
  const result = useHighway((s) => s.result)
  const best = useHighway((s) => s.best)
  return (
    <div className="hw-over">
      <div className="wasted wasted--hold" style={{ '--wd': '0.55s' }}>
        <p className="wasted__word">wasted</p>
      </div>
      {result && (
        <section className="hw-card hw-card--result card" aria-labelledby="hw-result">
          <h2 id="hw-result" className="visually-hidden">
            Run results
          </h2>
          <dl className="hw-results">
            <div>
              <dt>Score</dt>
              <dd>{result.score.toLocaleString('en-IN')}</dd>
            </div>
            <div>
              <dt>Distance</dt>
              <dd>{result.km.toFixed(2)} km</dd>
            </div>
            <div>
              <dt>Fare</dt>
              <dd>₹{result.fare}</dd>
            </div>
            <div>
              <dt>Close calls</dt>
              <dd>{result.closeCalls}</dd>
            </div>
            <div>
              <dt>Best combo</dt>
              <dd>×{result.bestCombo}</dd>
            </div>
          </dl>
          <p className="hw-best">{result.record ? 'New best!' : `Best: ${best.toLocaleString('en-IN')}`}</p>
          <div className="intro__actions">
            <button type="button" className="btn btn--primary" onClick={useHighway.getState().start} autoFocus>
              Drive again <kbd>Enter</kbd>
            </button>
            <Back />
          </div>
        </section>
      )}
    </div>
  )
}

export default function HighwayHud() {
  const status = useHighway((s) => s.status)
  return (
    <div className={`hw${status === 'over' ? ' is-over' : ''}`}>
      {(status === 'running' || status === 'paused') && <Stats />}
      {status === 'running' && (
        <button type="button" className="hw-pause card" onClick={useHighway.getState().pause} aria-label="Pause">
          Ⅱ
        </button>
      )}
      <Toasts />
      <RadioHud />
      {status === 'running' && coarse && <TouchControls />}
      {/* the touch C key stays up while paused, so you can leave from the pause screen too */}
      {(status === 'running' || status === 'paused') && coarse && <ModePad className="mode-pad--highway" />}
      {status === 'ready' && <StartCard />}
      {status === 'paused' && <PauseCard />}
      {status === 'over' && <Wasted />}
    </div>
  )
}
