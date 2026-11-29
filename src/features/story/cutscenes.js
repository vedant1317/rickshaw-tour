// Arrival cutscenes: a ~18 s anime fight per stop, chained into one storyline.
//
// The story: THE DEADLINE, a clock-faced tyrant, has kept Mumbai awake. Each chapter of Vedant's story is
// guarded by one of its henchmen. At every stop the protagonist steps out of the rickshaw, the villain
// rises, taunts him and attacks (he blocks every shot), he answers with a special move (a football strike) and an ultimate (a flip into a
// glowing sword slam), the villain shatters into voxels, and the camera pans to the next stop on a
// cliffhanger, freeze-framed JoJo-style with a TO BE CONTINUED arrow. The last stop is the boss fight
// with The Deadline itself.

/** Shared timeline in seconds. Camera shots, the hero's and villain's poses and the overlay all key off these. */
export const CUT = {
  duration: 18.4,
  irisIn: [0, 0.6],
  title: [0.3, 1.9],
  heroLine: [0.6, 2.05],
  // camera shots start at: wide, villain reveal, eyes, villain attack, special, ULTIMATE slow-mo close-up,
  // ultimate strike, cliffhanger pan
  shots: [0, 1.9, 3.4, 4.0, 5.6, 7.2, 9.0, 10.6],
  villainIn: [1.9, 2.6],
  villainCard: [2.0, 3.4],
  villainLine: [2.15, 3.95],
  attack: [4.0, 5.55], // the villain's pattern plays out in here (see choreography.js)
  attackCard: [4.05, 5.45],
  special: [5.6, 7.2],
  specialCard: [5.65, 7.1],
  specialHit: 6.6, // every special lands here
  charge: [7.2, 9.0], // the slow-motion close-up: he powers up
  ultimate: [7.35, 8.95], // the ultimate's name splash
  strike: [9.0, 9.7], // the ultimate itself, at full speed
  explode: 9.7,
  land: [9.7, 10.1],
  defeated: [10.1, 11.0], // the villain is down (a hit sound; the JoJo ending carries the rest)
  cliffLine: [10.5, 17.5],
  // The JoJo outro's hook starts just before the freeze (outro.js: OUTRO_LEAD = freeze - outro), so it lands
  // as the frame freezes in monochrome and TO BE CONTINUED slides in; the still holds for ~5 s of it.
  outro: 11.9,
  freeze: 12.4,
  next: [12.6, 17.5],
  irisOut: [17.6, 18.4],
}

/** Where the protagonist stands, in landmark-local coords (+z faces the road), facing the landmark. */
export const HERO_SPOT = [0, 0, 8]
export const HERO_EYES = 2.15 // eye height on the cube head
/** The villain hovers this far in front of the hero (towards the landmark). */
export const VILLAIN_GAP = 3.5

/**
 * Per stop: `h` is the landmark's height (frames the wide shots), `tint` grades the frame and colours the
 * hero's aura and slash, `moves` picks the fight (villain attack pattern, special move, ultimate; see
 * choreography.js), `villain.variant` picks the voxel model (see Villain.jsx), and `lines` are the hero's
 * opener, the villain's taunt and the cliffhanger.
 */
export const SCENES = {
  hello: {
    moves: { attack: 'barrage', special: 'kick', ultimate: 'slam' },
    h: 5,
    tint: '#ffb08a',
    villain: {
      name: 'Snooze',
      epithet: 'Herald of The Deadline',
      variant: 'alarm',
      attack: 'Alarm Barrage',
      color: '#e9e3d2',
    },
    special: 'Cold Filter Coffee',
    ultimate: 'All-Nighter',
    lines: {
      hero: "The city has awoken. I haven't slept yet.",
      villain: 'Five more minutes… forever.',
      cliff: 'Snooze falls. But someone set that alarm. Someone called THE DEADLINE.',
    },
  },
  foundations: {
    moves: { attack: 'rain', special: 'volley', ultimate: 'spin' },
    h: 12,
    tint: '#f2c230',
    villain: {
      name: 'The Backlog',
      epithet: 'Keeper of unread PDFs',
      variant: 'stack',
      attack: 'Syllabus Avalanche',
      color: '#f4efe6',
    },
    special: 'Night-Before Revision',
    ultimate: '9.5 CGPA Burst',
    lines: {
      hero: 'KJ Somaiya, 2023. Every story starts with a syllabus.',
      villain: 'Four hundred chapters. Exams at dawn.',
      cliff: "The Backlog crumbles. A note in the rubble: 'See you on stage.'",
    },
  },
  community: {
    moves: { attack: 'charge', special: 'zigzag', ultimate: 'blink' },
    h: 7,
    tint: '#9d8bff',
    villain: {
      name: 'Imposter',
      epithet: 'Your own shadow',
      variant: 'shadow',
      attack: 'Doubt Mirror',
      color: '#24123d',
    },
    special: "Treasurer's Ledger",
    ultimate: 'Second-Place Comeback',
    lines: {
      hero: 'Hackathon night. 1,150 registrations and one unwanted guest.',
      villain: "You don't belong on that stage.",
      cliff: "The shadow fades, laughing: 'The factory floor is slower. Much slower.'",
    },
  },
  mahindra: {
    moves: { attack: 'beam', special: 'kick', ultimate: 'rising' },
    h: 7,
    tint: '#ff6b6b',
    villain: {
      name: 'Lag Beast',
      epithet: 'Eater of load times',
      variant: 'spinner',
      attack: 'Infinite Buffer',
      color: '#3b3460',
    },
    special: 'Query Optimizer',
    ultimate: '−18% Time Skip',
    lines: {
      hero: 'Mahindra, summer 2025. Everything is loading.',
      villain: 'Please wait… please wait… please wait…',
      cliff: 'The spinner stops. Somewhere in the cloud, a root key turns.',
    },
  },
  arcon: {
    moves: { attack: 'shockwave', special: 'volley', ultimate: 'spin' },
    h: 11,
    tint: '#5fd4ff',
    villain: {
      name: 'Rogue Root',
      epithet: 'Intruder in the audit log',
      variant: 'hood',
      attack: 'Privilege Escalation',
      color: '#1b1d2b',
    },
    special: 'CloudTrail Lock-On',
    ultimate: 'Audit Field: 20 Regions',
    lines: {
      hero: 'ARCON. Two AWS accounts, twenty regions, one intruder.',
      villain: 'Nobody watches the root account.',
      cliff: 'Root revoked. But its logs point to an army of bots.',
    },
  },
  nerve: {
    moves: { attack: 'rain', special: 'zigzag', ultimate: 'thousand' },
    h: 10,
    tint: '#d4ff3a',
    villain: {
      name: 'Spam Swarm',
      epithet: 'A million emails, zero replies',
      variant: 'swarm',
      attack: 'Inbox Flood',
      color: '#f4efe6',
    },
    special: 'Lead Enrichment',
    ultimate: 'Ten-Agent Formation',
    lines: {
      hero: 'They send a million emails. I send ten agents.',
      villain: 'Unsubscribe? There is no unsubscribe.',
      cliff: 'The swarm scatters into a fog rolling in off the sea.',
    },
  },
  pathfinder: {
    moves: { attack: 'beam', special: 'volley', ultimate: 'slam' },
    h: 11,
    tint: '#ffd27a',
    villain: {
      name: 'Fog of Doubt',
      epithet: 'Hides every career path',
      variant: 'fog',
      attack: 'Whiteout',
      color: '#9aa0b5',
    },
    special: 'Assessment Scan',
    ultimate: 'Beacon Beam',
    lines: {
      hero: 'A lighthouse for anyone who does not know where to go.',
      villain: 'Nobody knows where they are going.',
      cliff: 'The fog lifts. Down at the pit lane, the latency lights flash red.',
    },
  },
  pitlane: {
    moves: { attack: 'charge', special: 'kick', ultimate: 'rising' },
    h: 5,
    tint: '#47a2ff',
    villain: {
      name: 'p99 Spike',
      epithet: 'Lives in the long tail',
      variant: 'spike',
      attack: 'Tail Latency Lance',
      color: '#47a2ff',
    },
    special: 'p95 Gatekeeper',
    ultimate: '48-Worker Rush',
    lines: {
      hero: 'Three databases. One spike that ruins everything.',
      villain: 'Your average looks fine. Your tail is mine.',
      cliff: 'Spike flattened. At the bazaar, the dependencies start to tangle.',
    },
  },
  toolbox: {
    moves: { attack: 'barrage', special: 'zigzag', ultimate: 'blink' },
    h: 5,
    tint: '#ff8a3d',
    villain: {
      name: 'Dependency Hell',
      epithet: 'Breaks forty to fix one',
      variant: 'tangle',
      attack: 'Breaking Change',
      color: '#1b1830',
    },
    special: 'Version Pin',
    ultimate: 'Full-Stack Arsenal',
    lines: {
      hero: 'Every stall sells a tool. One stall sells chaos.',
      villain: 'Update one package. Break forty.',
      cliff: "Untangled. But the hero's hands are shaking. Burnout is close.",
    },
  },
  afterhours: {
    moves: { attack: 'shockwave', special: 'kick', ultimate: 'spin' },
    h: 8,
    tint: '#ff7ad9',
    villain: {
      name: 'Burnout',
      epithet: 'One more commit, forever',
      variant: 'flame',
      attack: 'Overtime Inferno',
      color: '#ff3d1f',
    },
    special: 'Film Break',
    ultimate: '102-WPM Barrage',
    lines: {
      hero: 'After hours. The fight nobody sees.',
      villain: 'Just one more commit. Then another.',
      cliff: 'Rested. Ready. At the post box, something is ticking. THE DEADLINE has arrived.',
    },
  },
  contact: {
    moves: { attack: 'beam', special: 'zigzag', ultimate: 'thousand' },
    h: 6,
    tint: '#d4ff3a',
    villain: {
      name: 'THE DEADLINE',
      epithet: 'Final boss',
      variant: 'clock',
      attack: 'Zero Hour',
      color: '#1a1533',
      boss: true,
    },
    special: 'Scope Cut',
    ultimate: 'SHIP IT',
    lines: {
      hero: 'Last stop. Final boss. Still no sleep.',
      villain: 'Every project ends when I say so.',
      cliff: "The Deadline shatters into a thousand minutes. Your move: let's build something real.",
    },
  },
}
