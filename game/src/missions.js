// missions.js — four mail sorties with different goals, plus free flight.
// Objective kinds: ring (fly through), drop (Space over target), beacon (buzz the tower), land (runway).
export const MISSIONS = [
  {
    id: 1, title: 'Mission 1 · Ring Run', sky: 'dawn', fuel: 100, wind: 4, cargo: 1,
    brief: 'Morning mail: thread three glowing rings past Mount Cinder, then land home at Saltwick.',
    start: { x: -600, z: -5200, alt: 1250, hdg: 0.42, spd: 96 },
    objectives: [
      { kind: 'ring', x: 900, z: 1800, alt: 1250, r: 190, label: 'Ring 1 — over the salt flats' },
      { kind: 'ring', x: 2300, z: 5200, alt: 1500, r: 170, label: 'Ring 2 — volcano shoulder' },
      { kind: 'ring', x: 3600, z: 10200, alt: 1350, r: 160, label: 'Ring 3 — past the cinder plume' },
      { kind: 'land', x: 0, z: 0, label: 'Land home at Saltwick runway' },
    ],
  },
  {
    id: 2, title: 'Mission 2 · Harbour Rescue', sky: 'noon', fuel: 92, wind: 7, cargo: 3,
    brief: 'A ferry is stranded off Harbour Town. Drop three supply crates (Space) onto the marked boats, then land at the harbour strip.',
    start: { x: -2600, z: 4200, alt: 1100, hdg: -0.45, spd: 92 },
    objectives: [
      { kind: 'drop', x: -4300, z: 11200, alt: 0, r: 420, label: 'Drop crate 1 — ferry boat' },
      { kind: 'drop', x: -6100, z: 12400, alt: 0, r: 380, label: 'Drop crate 2 — life raft' },
      { kind: 'drop', x: -5000, z: 13800, alt: 0, r: 340, label: 'Drop crate 3 — lighthouse tender' },
      { kind: 'land', x: -5200, z: 9200, label: 'Land at Harbour Town strip' },
    ],
  },
  {
    id: 3, title: 'Mission 3 · Storm Beacon', sky: 'dusk', fuel: 84, wind: 13, cargo: 1,
    brief: 'Dusk storm rising. Buzz Beacon Rock and Far Lantern to light their lamps, thread the storm ring, then get home.',
    start: { x: 2600, z: 7600, alt: 1500, hdg: 0.55, spd: 98 },
    objectives: [
      { kind: 'beacon', x: 6800, z: 14200, alt: 1050, r: 520, label: 'Light Beacon Rock lamp' },
      { kind: 'ring', x: 4300, z: 19600, alt: 1600, r: 140, label: 'Storm ring — gusts!' },
      { kind: 'beacon', x: 1400, z: 23800, alt: 950, r: 520, label: 'Light Far Lantern lamp' },
      { kind: 'land', x: 0, z: 0, label: 'Land home at Saltwick runway' },
    ],
  },
  {
    id: 4, title: 'Mission 4 · Precision Landing', sky: 'dawn', fuel: 70, wind: 9, cargo: 0,
    brief: 'Final exam: one ring on the approach, then a butter landing on the Saltwick numbers. Vertical speed and alignment decide your grade.',
    start: { x: -300, z: -7600, alt: 1150, hdg: 0.04, spd: 88 },
    objectives: [
      { kind: 'ring', x: 0, z: -3400, alt: 900, r: 150, label: 'Approach ring — line up early' },
      { kind: 'land', x: 0, z: 0, label: 'Precision landing — Saltwick 36' },
    ],
  },
  {
    id: 0, title: 'Free Flight', sky: 'noon', fuel: 100, wind: 5, cargo: 6,
    brief: 'No orders, pilot. Explore the archipelago, drop crates, land anywhere with a strip. R restarts.',
    start: { x: -900, z: -4600, alt: 1400, hdg: 0.3, spd: 95 },
    objectives: [],
  },
];

export function gradeLanding(vsiFpm, alignDeg, centreM) {
  const score = 100 - Math.max(0, (Math.abs(vsiFpm) - 120) / 9) - alignDeg * 2.2 - Math.abs(centreM) * 0.55;
  if (score >= 88) return { grade: 'BUTTER', stars: 3, points: 600 };
  if (score >= 68) return { grade: 'SMOOTH', stars: 2, points: 400 };
  if (score >= 42) return { grade: 'FIRM', stars: 1, points: 200 };
  return { grade: 'HARD', stars: 0, points: 80 };
}
