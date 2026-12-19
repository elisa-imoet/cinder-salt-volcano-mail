// world.js — the Cinder & Salt archipelago: islands, runways, terrain height, sky palettes.
// World units are metres; x east, z north, altitude in feet on the HUD.
export const ISLANDS = [
  { name: 'Saltwick Home', x: 0, z: 0, r: 2100, h: 120, kind: 'home', runway: { x: 0, z: 0, hdg: 0, len: 1500, wid: 90 } },
  { name: 'Mount Cinder', x: 3400, z: 7600, r: 2600, h: 1500, kind: 'volcano' },
  { name: 'Harbour Town', x: -5200, z: 9800, r: 2400, h: 260, kind: 'harbour', runway: { x: -5200, z: 9200, hdg: 0.5, len: 1200, wid: 80 } },
  { name: 'Beacon Rock', x: 6800, z: 14200, r: 1700, h: 520, kind: 'lighthouse' },
  { name: 'Terrace Isle', x: -1800, z: 17200, r: 2800, h: 700, kind: 'terraces', runway: { x: -1800, z: 16400, hdg: -0.35, len: 1400, wid: 85 } },
  { name: 'Palm Cay', x: 5200, z: -4200, r: 1500, h: 140, kind: 'palm' },
  { name: 'Ember Shoal', x: -6800, z: 2600, r: 1600, h: 300, kind: 'palm' },
  { name: 'Far Lantern', x: 1400, z: 23800, r: 2000, h: 420, kind: 'lighthouse', runway: { x: 1400, z: 23200, hdg: 0.15, len: 1300, wid: 80 } },
];
export const HOME_RUNWAY = ISLANDS[0].runway;

// Deterministic pseudo-random from a seed so houses/palms sit still between frames.
export function seeded(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// Terrain height in feet at a world point (sea = 0). Volcano cone is steep, others are domes.
export function terrainHeightFt(x, z) {
  let best = 0;
  for (const isl of ISLANDS) {
    const d = Math.hypot(x - isl.x, z - isl.z);
    if (d >= isl.r) continue;
    const t = 1 - d / isl.r;
    const h = isl.kind === 'volcano' ? isl.h * Math.pow(t, 1.35) : isl.h * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.5);
    if (h > best) best = h;
  }
  return best;
}

// Is a point over a runway strip? Returns {runway, along, across} or null.
export function runwayAt(x, z) {
  for (const isl of ISLANDS) {
    const rw = isl.runway; if (!rw) continue;
    const dx = x - rw.x, dz = z - rw.z;
    const along = dx * Math.sin(rw.hdg) + dz * Math.cos(rw.hdg);
    const across = dx * Math.cos(rw.hdg) - dz * Math.sin(rw.hdg);
    if (Math.abs(along) < rw.len / 2 && Math.abs(across) < rw.wid / 2 + 40) return { runway: rw, island: isl, along, across };
  }
  return null;
}

export const SKIES = {
  dawn:  { top: '#27406e', mid: '#d96a3f', low: '#ffd9a0', sun: '#fff3c4', sea1: '#1d5f7a', sea2: '#e8905a', fog: 'rgba(255,190,130,', dark: 0.12 },
  noon:  { top: '#2f7fd0', mid: '#7ec8ee', low: '#eaf7ff', sun: '#ffffff', sea1: '#14708f', sea2: '#5fc4d8', fog: 'rgba(220,242,255,', dark: 0 },
  dusk:  { top: '#1c1e4a', mid: '#8a3a6e', low: '#ff8a4a', sun: '#ffb35c', sea1: '#14304e', sea2: '#c65a4a', fog: 'rgba(255,150,110,', dark: 0.45 },
  night: { top: '#060a24', mid: '#14204e', low: '#3a3a6e', sun: '#f4f0ff', sea1: '#0a1e38', sea2: '#2a4a72', fog: 'rgba(90,110,180,', dark: 0.78 },
};

// Clouds and birds live at fixed world anchors and drift slowly.
export const CLOUDS = [];
{ const rnd = seeded(77); for (let i = 0; i < 46; i++) CLOUDS.push({ x: (rnd() - 0.5) * 26000, z: rnd() * 28000 - 6000, alt: 2500 + rnd() * 2100, s: 500 + rnd() * 900, seed: i * 13 + 5 }); }
export const BIRDS = [];
{ const rnd = seeded(31); for (let i = 0; i < 7; i++) BIRDS.push({ x: (rnd() - 0.5) * 12000, z: rnd() * 18000, alt: 700 + rnd() * 900, ph: rnd() * 9 }); }
