// The JoJo-style outro: "Roundabout" by Yes, the song the anime plays over TO BE CONTINUED, streamed from
// YouTube through its own hidden player (the same technique as the YouTube radio stations; nothing is
// hosted here). The source is the meme clip of the ending, whose hook comes in about 9 s in. It is buffered
// silently when a fight starts so it can begin exactly OUTRO_LEAD seconds before the freeze, letting the hook
// land on the frozen frame. If YouTube can't play it, the synthesized riff in audio.js plays instead. (The
// radio is paused for the whole cutscene, so nothing needs ducking.)
import { loadApi } from './youtubeRadio.js'
import { sfx } from './audio.js'

// "Roundabout - Jojo's Bizarre Adventure Ending Song - To Be Continued" (Meme Fountain). Add fallbacks here
// if it ever stops allowing embedded playback; each tries in turn, all from HOOK_START.
const ROUNDABOUT = ['bLGHyr4U11c']
/** Where the hook starts in that clip (seconds). Nudge this if it comes in early or late. */
export const HOOK_START = 9
/** Seconds of the clip that play before the freeze; the cutscene starts the song this long before it. */
export const OUTRO_LEAD = 0.5
const VOLUME = 90

let player = null
let ready = null
let tried = 0
let wanted = false // true while the outro should be audible (vs. silently buffering)
let primed = false
let fallbackTimer = null
let fadeTimer = null

const hold = (p) => {
  // Park the buffered song at the hook, silent and paused.
  p.pauseVideo()
  p.seekTo(HOOK_START, true)
  primed = true
}

function ensurePlayer() {
  if (ready) return ready
  ready = loadApi().then(
    (YT) =>
      new Promise((resolve) => {
        const host = document.createElement('div')
        host.setAttribute('aria-hidden', 'true')
        host.style.cssText =
          'position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden'
        const mount = document.createElement('div')
        host.appendChild(mount)
        document.body.appendChild(host)
        player = new YT.Player(mount, {
          width: 1,
          height: 1,
          playerVars: { autoplay: 0, controls: 0, disablekb: 1, fs: 0, playsinline: 1, rel: 0 },
          events: {
            onReady: () => resolve(player),
            onStateChange: (e) => {
              if (e.data !== 1) return // only "playing" matters
              if (wanted) clearTimeout(fallbackTimer)
              else hold(player) // the silent warm-up reached playback: buffered, park it
            },
            onError: () => {
              // Refused or missing: try the next upload.
              tried++
              primed = false
              if (tried < ROUNDABOUT.length)
                player.loadVideoById({ videoId: ROUNDABOUT[tried], startSeconds: HOOK_START })
            },
          },
        })
      }),
  )
  return ready
}

/** Buffers the hook silently (call when a fight starts) so the song can start on cue later. */
export function preloadOutro() {
  wanted = false
  ensurePlayer()
    .then((p) => {
      clearInterval(fadeTimer)
      if (primed) return hold(p)
      p.mute()
      p.loadVideoById({ videoId: ROUNDABOUT[tried] ?? ROUNDABOUT[0], startSeconds: HOOK_START })
    })
    .catch(() => {})
}

/** Starts the hook now; the freeze lands `freezeIn` seconds later (the fallback riff plays then if needed). */
export function playOutro(freezeIn) {
  wanted = true
  clearInterval(fadeTimer)
  clearTimeout(fallbackTimer)
  fallbackTimer = setTimeout(() => sfx.toBeContinued(), freezeIn * 1000)
  ensurePlayer()
    .then((p) => {
      if (!wanted) return
      p.unMute()
      p.setVolume(VOLUME)
      if (primed) p.seekTo(HOOK_START, true)
      else p.loadVideoById({ videoId: ROUNDABOUT[tried] ?? ROUNDABOUT[0], startSeconds: HOOK_START })
      p.playVideo()
    })
    .catch(() => {})
}

/** Fades the song out and parks it at the hook again for the next fight. */
export function stopOutro() {
  clearTimeout(fallbackTimer)
  const was = wanted
  wanted = false
  if (!player || !was) return
  let v = VOLUME
  clearInterval(fadeTimer)
  fadeTimer = setInterval(() => {
    v -= 10
    try {
      if (v > 0) return player.setVolume(v)
      clearInterval(fadeTimer)
      player.mute()
      hold(player)
    } catch {
      clearInterval(fadeTimer)
    }
  }, 50)
}
