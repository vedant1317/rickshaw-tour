import { Suspense, lazy, useState } from 'react'
import TopBar from './features/hud/TopBar.jsx'
import Hud from './features/hud/Hud.jsx'
import Intro from './features/intro/Intro.jsx'
import ChapterPanel from './features/story/ChapterPanel.jsx'
import ChapterList from './features/story/ChapterList.jsx'
import Cutscene from './features/story/Cutscene.jsx'
import { useKeyboard } from './features/hud/useKeyboard.js'

// three.js is most of the bundle; load it after the first paint so the intro card appears immediately.
const WorldCanvas = lazy(() => import('./features/world/WorldCanvas.jsx'))

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

export default function App() {
  const [webgl] = useState(hasWebGL)
  useKeyboard()
  return (
    <>
      {webgl && (
        <Suspense fallback={null}>
          <WorldCanvas />
        </Suspense>
      )}
      <TopBar webgl={webgl} />
      {webgl && (
        <main>
          <Intro />
          <Hud />
          <ChapterPanel />
          <Cutscene />
        </main>
      )}
      <ChapterList forced={!webgl} />
    </>
  )
}
