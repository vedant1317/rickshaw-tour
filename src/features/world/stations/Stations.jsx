import { STATIONS } from '../../../lib/layout.js'
import Station from './Station.jsx'
import { Arena, BusStop, Campus, Workshop } from './CityStops.jsx'
import { Citadel, Lighthouse, NeuralTower } from './TechStops.jsx'
import { Bazaar, DriveIn, PitLane, PostBox } from './LeisureStops.jsx'

const LANDMARKS = {
  hello: { Component: BusStop, label: 6 },
  foundations: { Component: Campus, label: 13.5 },
  community: { Component: Arena, label: 8.5 },
  mahindra: { Component: Workshop, label: 8 },
  arcon: { Component: Citadel, label: 12 },
  nerve: { Component: NeuralTower, label: 11.5 },
  pathfinder: { Component: Lighthouse, label: 12.5 },
  pitlane: { Component: PitLane, label: 6.5 },
  toolbox: { Component: Bazaar, label: 6 },
  afterhours: { Component: DriveIn, label: 9 },
  contact: { Component: PostBox, label: 7.5 },
}

export default function Stations() {
  return STATIONS.map((s) => {
    const { Component, label } = LANDMARKS[s.id]
    return (
      <Station key={s.id} station={s} labelHeight={label}>
        <Component />
      </Station>
    )
  })
}
