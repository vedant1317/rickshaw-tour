// GTA-style rickshaw radio: a station wheel (hold Q, or click the chip), a big station-name toast when you
// tune, a "now playing" line, and slow-motion while the wheel is open. Also keeps the audio engine and the
// master Sound switch in step with the store.
import { useEffect, useRef } from 'react'
import { useStore } from '../../lib/store.js'
import { runtime } from '../../lib/runtime.js'
import { setSound } from '../../lib/audio.js'
import { loadMixtape, pauseRadio, playFiles, playSynth, stopRadio, tuningStatic } from '../../lib/radio.js'
import { pauseYouTube, playYouTube, stopYouTube } from '../../lib/youtubeRadio.js'
import RadioWheel from './RadioWheel.jsx'

const stationById = (list, id) => list.find((s) => s.id === id) ?? list[0]

/** Drives the audio: plays/stops stations, tuning static, master mute, and loads an optional mixtape. */
function useRadioEngine() {
  const { on, id, wheel, tunedAt } = useStore((s) => s.radio)
  const sound = useStore((s) => s.sound)
  const stations = useStore((s) => s.radioStations)
  const fighting = useStore((s) => Boolean(s.cutscene))
  const first = useRef(true)

  useEffect(() => setSound(sound), [sound])

  useEffect(() => {
    const st = stationById(stations, id)
    stopYouTube()
    useStore.getState().setLiveTrack(null)
    if (!on || !sound) return stopRadio()
    if (!first.current) tuningStatic()
    first.current = false
    if (st.kind === 'files') playFiles(st.files)
    else if (st.kind === 'youtube') {
      stopRadio()
      playYouTube(st, useStore.getState().setLiveTrack)
    } else playSynth(st.id)
  }, [on, id, sound, tunedAt, stations])

  // The radio goes quiet for every cutscene (they have their own score) and resumes where it left off.
  useEffect(() => {
    pauseRadio(fighting)
    pauseYouTube(fighting)
  }, [fighting])

  useEffect(
    () => () => {
      stopRadio()
      stopYouTube()
    },
    [],
  )

  // Slow the world down while the wheel is open, like GTA.
  useEffect(() => {
    runtime.timeScale = wheel ? 0.25 : 1
    return () => (runtime.timeScale = 1)
  }, [wheel])

  useEffect(() => {
    const controller = new AbortController()
    loadMixtape(controller.signal).then((mix) => {
      if (mix) useStore.getState().setRadioStations([...useStore.getState().radioStations, mix])
    })
    return () => controller.abort()
  }, [])
}

/** The big station name that flashes top-centre on every tune, and the now-playing line. */
function Toasts() {
  const { on, id, tunedAt } = useStore((s) => s.radio)
  const stations = useStore((s) => s.radioStations)
  const live = useStore((s) => s.liveTrack)
  if (!tunedAt) return null
  const st = stationById(stations, id)
  const track = st.kind === 'youtube' ? live : st.track
  return (
    <>
      <div key={tunedAt} className="radio-hud__toasts" aria-live="polite">
        <p className="radio-hud__station">{on ? st.name : 'Radio off'}</p>
      </div>
      {on && (
        // Re-keys when a YouTube station moves to its next song, so the line slides in again.
        <div key={`${tunedAt}-${track?.at ?? 0}`} className="radio-hud__toasts">
          <p className="radio-hud__now">
            <span aria-hidden="true">♫ </span>
            {track ? `${track.title} — ${track.artist}` : st.kind === 'youtube' ? 'Tuning in…' : st.genre}
          </p>
        </div>
      )}
    </>
  )
}

export default function RadioHud() {
  useRadioEngine()
  const { on, id, wheel } = useStore((s) => s.radio)
  const stations = useStore((s) => s.radioStations)
  const st = stationById(stations, id)
  return (
    <>
      <button
        type="button"
        className={`radio-hud__chip card${on ? ' is-on' : ''}`}
        onClick={() => useStore.getState().openWheel(false)}
        aria-haspopup="dialog"
        style={on ? { '--a': st.colors[0], '--b': st.colors[1] } : undefined}
      >
        <span className="radio-hud__dot" aria-hidden="true" />
        {on ? st.name : 'Radio'} <kbd>Q</kbd>
      </button>
      <Toasts />
      {wheel && <RadioWheel />}
    </>
  )
}
