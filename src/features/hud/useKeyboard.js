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

      if (k === 'escape') {
        if (s.showList) s.toggleList(false)
        else if (s.openId) s.close()
        return
      }
      if (s.phase !== 'play' || s.showList) return
      // Let Enter/Space activate whatever button has focus.
      const onButton = e.target instanceof HTMLElement && e.target.closest('button, a')

      if (k === 'e' || (k === 'enter' && !onButton)) {
        if (s.nearId && !s.openId) s.open(s.nearId)
        return
      }
      if (k === 'h') return horn()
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
    const up = (e) => runtime.keys.delete(e.key.toLowerCase())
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
