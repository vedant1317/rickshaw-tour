// Global keyboard controls. Held keys go to runtime.keys (read every frame); one-shot keys dispatch store actions.
import { useEffect } from 'react'
import { runtime } from '../../lib/runtime.js'
import { useStore } from '../../lib/store.js'
import { horn, setEngineSpeed, setSound } from '../../lib/audio.js'
import { skipYouTube } from '../../lib/youtubeRadio.js'

const DRIVE = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'])
const isTyping = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)

export function useKeyboard() {
  useEffect(() => {
    const down = (e) => {
      if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.toLowerCase()
      const s = useStore.getState()

      // Radio wheel open: it owns the arrows, Enter and Esc; nothing else gets through.
      if (s.radio.wheel) {
        if (k === 'arrowright' || k === 'arrowdown') s.stepPick(1)
        else if (k === 'arrowleft' || k === 'arrowup') s.stepPick(-1)
        else if (k === 'enter') s.commitWheel()
        else if (k === 'escape') s.closeWheel()
        if (k.startsWith('arrow') || k === 'enter') e.preventDefault()
        return
      }
      if (s.cutscene) {
        if (k === 'escape' || k === 'enter' || k === ' ' || k === 'e') {
          e.preventDefault()
          s.endCutscene()
        }
        return
      }
      // Esc peels back one layer at a time: the list, then an open chapter, then the drive itself (back to the
      // landing card, which otherwise has no way back to it).
      if (k === 'escape') {
        if (s.showList) s.toggleList(false)
        else if (s.openId) s.close()
        else if (s.phase === 'play') {
          runtime.keys.clear()
          runtime.target = null
          runtime.player.speed = 0
          setEngineSpeed(0)
          s.goHome()
        }
        return
      }
      // C toggles Highway Rush (the endless mode) from anywhere once the world has loaded.
      if (k === 'c' && !e.repeat && s.ready) {
        setSound(s.sound) // a keypress counts as a gesture, so audio may start here
        runtime.keys.clear()
        return s.phase === 'highway' ? s.exitHighway() : s.startHighway()
      }
      // Highway Rush: the radio keys still work; driving keys are held in runtime.keys (the game reads them;
      // its own handler does pause, horn and restart).
      if (s.phase === 'highway') {
        if (k === 'r') return s.toggleRadio()
        if ((k === '.' || k === ',') && s.radio.on) return skipYouTube(k === '.' ? 1 : -1)
        if (k === 'q' && !e.repeat) return s.openWheel(true)
        if (DRIVE.has(k)) {
          if (k.startsWith('arrow')) e.preventDefault()
          runtime.keys.add(k)
        }
        return
      }
      if (s.phase !== 'play' || s.showList) return
      // Let Enter/Space activate whatever button has focus.
      const onButton = e.target instanceof HTMLElement && e.target.closest('button, a')

      if (k === 'e' || (k === 'enter' && !onButton)) {
        if (s.nearId && !s.openId) s.playOrOpen(s.nearId)
        return
      }
      // Horn: H or Space (Space still presses a focused button)
      if (k === 'h' || (k === ' ' && !onButton)) {
        e.preventDefault()
        return horn()
      }
      if (k === 'r') return s.toggleRadio()
      if ((k === '.' || k === ',') && s.radio.on) return skipYouTube(k === '.' ? 1 : -1) // next/previous song
      if (k === 'q' && !e.repeat) return s.openWheel(true) // hold Q, release to tune
      // Arrows drive just like WASD (the tour's own buttons step between stops).
      if (DRIVE.has(k)) {
        if (k.startsWith('arrow')) e.preventDefault()
        if (k !== 'shift') s.roam()
        runtime.keys.add(k)
      }
    }
    const up = (e) => {
      const k = e.key.toLowerCase()
      runtime.keys.delete(k)
      const s = useStore.getState()
      if (k === 'q' && s.radio.wheel && s.radio.viaKey) s.commitWheel()
    }
    const clear = () => runtime.keys.clear()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
    }
  }, [])
}
