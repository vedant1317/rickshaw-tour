// YouTube-backed radio stations, done the way truckdrivermusic.in and deluxesalon.in do it: YouTube's
// IFrame Player API drives a player parked in an invisible 1×1 box, and our own UI (the radio wheel and
// now-playing line) controls it. Nothing is hosted here; the audio streams from YouTube.
// Note: YouTube's embed terms ask for the player to stay visible, so YouTube may refuse playback on a
// public deployment. That trade-off was chosen knowingly for this hobby project.

let apiReady = null
let player = null
let host = null
let onTrack = null
let pollTimer = null
let lastVideo = null

export function loadApi() {
  if (apiReady) return apiReady
  apiReady = new Promise((resolve) => {
    if (window.YT?.Player) return resolve(window.YT)
    const prev = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      prev?.()
      resolve(window.YT)
    }
    const s = document.createElement('script')
    s.src = 'https://www.youtube.com/iframe_api'
    s.async = true
    document.head.appendChild(s)
  })
  return apiReady
}

/** The current song's title and channel, straight from the player (like both reference sites). */
function readTrack() {
  try {
    const d = player?.getVideoData?.()
    if (!d?.video_id || !d.title || d.video_id === lastVideo) return
    lastVideo = d.video_id
    onTrack?.({ title: d.title.trim(), artist: d.author?.trim() || 'YouTube', videoId: d.video_id })
  } catch {
    /* player not ready yet */
  }
}

let playerReady = null
/** Creates the hidden player once; concurrent callers share the same ready promise. */
function ensurePlayer() {
  playerReady = playerReady || createPlayer()
  return playerReady
}

async function createPlayer() {
  const YT = await loadApi()
  host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  host.style.cssText =
    'position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden'
  const mount = document.createElement('div')
  host.appendChild(mount)
  document.body.appendChild(host)
  await new Promise((resolve) => {
    player = new YT.Player(mount, {
      width: 1,
      height: 1,
      playerVars: { autoplay: 0, controls: 0, disablekb: 1, fs: 0, playsinline: 1, rel: 0 },
      events: {
        onReady: resolve,
        onStateChange: (e) => {
          if (e.data === 1 || e.data === 3 || e.data === 5) readTrack() // playing / buffering / cued
        },
        // Unembeddable or removed video: skip it instead of stalling the station.
        onError: () => player?.nextVideo?.(),
      },
    })
  })
  return player
}

/**
 * Plays a station: `playlist` is a YouTube playlist id, or `videos` a list of video ids. Shuffled, looped.
 * `track` is called with { title, artist } whenever the song changes.
 */
export async function playYouTube({ playlist, videos }, track, volume = 70) {
  onTrack = track
  lastVideo = null
  const p = await ensurePlayer()
  p.setVolume(volume)
  p.setLoop(true)
  if (playlist) p.loadPlaylist({ listType: 'playlist', list: playlist, index: 0 })
  else p.loadPlaylist(videos, Math.floor(Math.random() * videos.length))
  // Shuffle once the list is known, then jump to a random song so every tune-in sounds different.
  setTimeout(() => {
    try {
      p.setShuffle(true)
      const n = p.getPlaylist()?.length ?? 0
      if (playlist && n > 1) p.playVideoAt(Math.floor(Math.random() * n))
    } catch {
      /* ignore */
    }
  }, 1200)
  clearInterval(pollTimer)
  pollTimer = setInterval(readTrack, 1500)
}

export function stopYouTube() {
  clearInterval(pollTimer)
  onTrack = null
  try {
    player?.stopVideo?.()
  } catch {
    /* ignore */
  }
}

export function skipYouTube(dir = 1) {
  try {
    if (dir > 0) player?.nextVideo?.()
    else player?.previousVideo?.()
  } catch {
    /* ignore */
  }
}

let resumeVideo = false
/** Pauses a playing YouTube station while a cutscene plays, and resumes it afterwards. */
export function pauseYouTube(on) {
  try {
    if (on) {
      const state = player?.getPlayerState?.()
      resumeVideo = state === 1 || state === 3 // playing or buffering
      if (resumeVideo) player.pauseVideo()
    } else if (resumeVideo) {
      resumeVideo = false
      player?.playVideo?.()
    }
  } catch {
    /* player not ready */
  }
}
