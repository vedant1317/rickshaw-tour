// The WebGL canvas: quality tiers, adaptive performance, postprocessing, and the world itself.
import { Suspense, useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { Bloom, EffectComposer, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import Environment from './Environment.jsx'
import Island from './Island.jsx'
import Decor from './Decor.jsx'
import Player from './Player.jsx'
import Stations from './stations/Stations.jsx'
import Hobbies from './hobbies/Hobbies.jsx'
import Protagonist from './hero/Protagonist.jsx'
import { selectTier, useStore } from '../../lib/store.js'

const TIERS = {
  low: { dpr: [1, 1], shadows: false, shadowSize: 512, post: false },
  medium: { dpr: [1, 1.5], shadows: true, shadowSize: 1024, post: true },
  high: { dpr: [1, 2], shadows: true, shadowSize: 2048, post: true },
}

function Effects({ tier }) {
  const gl = useThree((s) => s.gl)
  const post = TIERS[tier].post
  // With the composer on, tone mapping happens in its final pass; otherwise the renderer does it.
  useEffect(() => {
    gl.toneMapping = post ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping
  }, [gl, post])
  if (!post) return null
  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur intensity={0.85} luminanceThreshold={1} luminanceSmoothing={0.15} />
      <Vignette offset={0.3} darkness={0.6} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
    </EffectComposer>
  )
}

function ReadySignal() {
  useEffect(() => useStore.getState().setReady(), [])
  return null
}

export default function WorldCanvas() {
  const tier = useStore(selectTier)
  const setAutoTier = useStore((s) => s.setAutoTier)
  const cfg = TIERS[tier]
  return (
    <Canvas
      className="world"
      shadows="percentage"
      dpr={cfg.dpr}
      camera={{ fov: 36, near: 0.5, far: 2000, position: [0, 88, 125] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      aria-hidden="true"
    >
      <PerformanceMonitor
        onIncline={() => setAutoTier('high')}
        onDecline={() => setAutoTier('low')}
        flipflops={3}
        onFallback={() => setAutoTier('low')}
      />
      <Suspense fallback={null}>
        <Environment shadows={cfg.shadows} shadowSize={cfg.shadowSize} />
        <Island />
        <Decor />
        <Stations />
        <Hobbies />
        <Protagonist />
        <Player />
        <ReadySignal />
      </Suspense>
      <Effects tier={tier} />
    </Canvas>
  )
}
