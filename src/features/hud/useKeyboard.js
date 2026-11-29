// Global keyboard controls. Held keys go to runtime.keys (read every frame); one-shot keys dispatch store actions.
import { useEffect } from 'react'
import { runtime } from '../../lib/runtime.js'
import { useStore } from '../../lib/store.js'
import { horn } from '../../lib/audio.js'

const DRIVE = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'shift'])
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
      if (k === 'escape') {
        if (s.showList) s.toggleList(false)
        else if (s.openId) s.close()
        return
      }
      if (s.phase !== 'play' || s.showList) return
      // Let Enter/Space activate whatever button has focus.
      const onButton = e.target instanceof HTMLElement && e.target.closest('button, a')

      if (k === 'e' || (k === 'enter' && !onButton)) {
        if (s.nearId && !s.openId) s.playOrOpen(s.nearId)
        return
      }
      if (k === 'h') return horn()
      if (k === 'r') return s.toggleRadio()
      if (k === 'q' && !e.repeat) return s.openWheel(true) // hold Q, release to tune
      if (s.mode === 'tour' && (k === 'arrowright' || (k === ' ' && !onButton))) {
        e.preventDefault()
        return s.step(1)
      }
      if (s.mode === 'tour' && k === 'arrowleft') return s.step(-1)

      if (DRIVE.has(k) || ((k === 'arrowleft' || k === 'arrowright') && s.mode === 'roam')) {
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
