// Highway Rush: the endless-driving mode. Its own canvas (the island unmounts while you play), its own
// postprocessing (bloom for the tail lights; the picture drains to grey when you're WASTED) and the HUD.
import { useEffect, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer, ColorAverage, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { selectTier, useStore } from '../../lib/store.js'
import { runtime } from '../../lib/runtime.js'
import { setEngineSpeed } from '../../lib/audio.js'
import HighwayScene from './HighwayScene.jsx'
import HighwayHud from './HighwayHud.jsx'
import { game, useHighway } from './state.js'

const DPR = { low: [1, 1], medium: [1, 1.5], high: [1, 2] }

function Post() {
  const sat = useRef()
  // ColorAverage starts fully grey; start in colour instead
  useEffect(() => void (sat.current && (sat.current.blendMode.opacity.value = 0)), [])
  useFrame((_, dt) => {
    if (!sat.current) return
    // 0 = full colour, 1 = fully grey (the WASTED screen)
    const o = sat.current.blendMode.opacity
    const want = useHighway.getState().status === 'over' ? 1 : 0
    o.value += (want - o.value) * Math.min(1, dt * 6)
  })
  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur intensity={0.9} luminanceThreshold={1} luminanceSmoothing={0.2} />
      <Vignette offset={0.3} darkness={0.55} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      {/* last, so the bloom goes grey too */}
      <ColorAverage ref={sat} />
    </EffectComposer>
  )
}

/** Esc pauses, Enter starts or restarts, Space/H honks (read by the scene). */
function useHighwayKeys() {
  useEffect(() => {
    const down = (e) => {
      const k = e.key.toLowerCase()
      const hw = useHighway.getState()
      if (useStore.getState().radio.wheel) return
      if (k === 'escape') {
        if (hw.status === 'running') hw.pause()
        else if (hw.status === 'paused') hw.resume()
        return
      }
      if (k === 'enter' && (hw.status === 'ready' || hw.status === 'over')) {
        e.preventDefault()
        return hw.start()
      }
      if ((k === ' ' || k === 'h') && hw.status === 'running') {
        e.preventDefault()
        runtime.keys.add(k)
      }
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [])
}

export default function HighwayGame() {
  const tier = useStore(selectTier)
  const post = tier !== 'low'
  useHighwayKeys()

  useEffect(() => {
    document.documentElement.dataset.highway = 'on'
    useHighway.setState({ status: 'ready' })
    return () => {
      delete document.documentElement.dataset.highway
      runtime.keys.clear()
      game.touch = { left: false, right: false, brake: false, boost: false }
      setEngineSpeed(0)
    }
  }, [])

  return (
    <>
      <Canvas
        className="world highway"
        dpr={DPR[tier]}
        camera={{ fov: 60, near: 0.3, far: 1200, position: [0, 3.7, -7.6] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => (gl.toneMapping = post ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping)}
        aria-hidden="true"
      >
        <HighwayScene />
        {post && <Post />}
      </Canvas>
      <HighwayHud />
    </>
  )
}
