// Scenery for the things Vedant does off the clock (Valorant, the gym, anime, tech) and the dockyard
// where the next chapter's ship waits.
import { HOBBY_SPOTS } from '../../../lib/layout.js'
import BeachGym from './BeachGym.jsx'
import CyberCafe from './CyberCafe.jsx'
import RamenStall from './RamenStall.jsx'
import Drone from './Drone.jsx'
import Dockyard from './Dockyard.jsx'

const SCENES = { gym: BeachGym, cyberCafe: CyberCafe, ramen: RamenStall, dock: Dockyard }

export default function Hobbies() {
  return (
    <>
      {Object.entries(SCENES).map(([id, Scene]) => (
        <group key={id} position={HOBBY_SPOTS[id].position} rotation-y={HOBBY_SPOTS[id].rotationY}>
          <Scene />
        </group>
      ))}
      <Drone />
    </>
  )
}
