// Dusk over the Arabian Sea: gradient sky dome, animated sea, horizon-matched fog and a low setting sun.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Stars } from '@react-three/drei'
import * as THREE from 'three'
import { ISLAND_R } from '../../lib/layout.js'

export const PALETTE = {
  skyTop: '#0f0c29',
  skyMid: '#3a2a6e',
  horizon: '#e9876a',
  sun: '#ffb08a',
  seaDeep: '#1b2556',
  seaShallow: '#2b7f8e',
  foam: '#f7e8d6',
}
export const SUN_DIR = new THREE.Vector3(-1, 0.16, -0.42).normalize() // where the sun sits in the sky
// The light comes from higher up than the visible sun so the ground isn't lit at a grazing angle.
const LIGHT_DIR = new THREE.Vector3(-1, 0.75, -0.45).normalize()

const skyVert = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`
const skyFrag = /* glsl */ `
uniform vec3 uTop, uMid, uHorizon, uSun, uSunDir;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 c = mix(uHorizon, uMid, smoothstep(-0.02, 0.22, h));
  c = mix(c, uTop, smoothstep(0.22, 0.75, h));
  float s = max(dot(d, normalize(uSunDir)), 0.0);
  c += uSun * (pow(s, 10.0) * 0.45 + pow(s, 400.0) * 3.0);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`

const seaVert = /* glsl */ `
#include <fog_pars_vertex>
uniform float uTime;
varying float vH;
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  float h = sin(w.x * 0.08 + uTime * 0.9) * 0.35
          + sin(w.z * 0.11 + uTime * 1.3) * 0.25
          + sin((w.x + w.z) * 0.21 + uTime * 1.7) * 0.12;
  w.y += h;
  vH = h;
  vW = w.xyz;
  vec4 mvPosition = viewMatrix * w;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`
const seaFrag = /* glsl */ `
#include <fog_pars_fragment>
uniform vec3 uDeep, uShallow, uFoam, uSun;
uniform float uIsland, uTime;
varying float vH;
varying vec3 vW;
void main() {
  float d = length(vW.xz);
  float shore = smoothstep(uIsland + 18.0, uIsland + 2.0, d);
  vec3 c = mix(uDeep, uShallow, shore * 0.9);
  c += uFoam * smoothstep(0.38, 0.65, vH) * 0.18;
  float ring = sin(d * 1.4 - uTime * 2.0) * 0.5 + 0.5;
  float foam = smoothstep(uIsland + 4.0 + ring * 1.2, uIsland + 1.5, d + vH * 2.0);
  c = mix(c, uFoam, foam * 0.85);
  // Sun glitter towards the west.
  vec2 dir = normalize(vW.xz + 0.0001);
  float glint = pow(max(-dir.x, 0.0), 8.0) * smoothstep(80.0, 260.0, d);
  c += uSun * glint * (0.25 + 0.35 * step(0.82, fract(sin(dot(floor(vW.xz * 0.6), vec2(12.9898, 78.233))) * 43758.5453 + uTime * 0.6)));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`

function Sky() {
  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color(PALETTE.skyTop) },
      uMid: { value: new THREE.Color(PALETTE.skyMid) },
      uHorizon: { value: new THREE.Color(PALETTE.horizon) },
      uSun: { value: new THREE.Color(PALETTE.sun) },
      uSunDir: { value: SUN_DIR },
    }),
    [],
  )
  return (
    <mesh renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[900, 32, 16]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={skyVert}
        fragmentShader={skyFrag}
      />
    </mesh>
  )
}

function Sea() {
  const mat = useRef()
  const uniforms = useMemo(
    () =>
      THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          uTime: { value: 0 },
          uDeep: { value: new THREE.Color(PALETTE.seaDeep) },
          uShallow: { value: new THREE.Color(PALETTE.seaShallow) },
          uFoam: { value: new THREE.Color(PALETTE.foam) },
          uSun: { value: new THREE.Color(PALETTE.sun) },
          uIsland: { value: ISLAND_R + 4 },
        },
      ]),
    [],
  )
  useFrame((_, dt) => {
    mat.current.uniforms.uTime.value += dt
  })
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-0.7}>
      <planeGeometry args={[1400, 1400, 220, 220]} />
      <shaderMaterial ref={mat} fog uniforms={uniforms} vertexShader={seaVert} fragmentShader={seaFrag} />
    </mesh>
  )
}

export default function Environment({ shadows, shadowSize }) {
  const sun = useRef()
  return (
    <>
      <fog attach="fog" args={[PALETTE.horizon, 140, 620]} />
      <Sky />
      <Stars radius={500} depth={60} count={1800} factor={8} saturation={0} fade speed={0.4} />
      <hemisphereLight args={['#b3a4f0', '#5a4660', 1.7]} />
      <directionalLight
        key={shadowSize /* a new map size needs a fresh shadow render target */}
        ref={sun}
        position={LIGHT_DIR.clone().multiplyScalar(120).toArray()}
        intensity={2.4}
        color="#ffbf94"
        castShadow={shadows}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-left={-85}
        shadow-camera-right={85}
        shadow-camera-top={85}
        shadow-camera-bottom={-85}
        shadow-camera-near={1}
        shadow-camera-far={300}
      />
      <directionalLight position={[60, 40, 80]} intensity={0.35} color="#7aa7ff" />
      <Sea />
    </>
  )
}
