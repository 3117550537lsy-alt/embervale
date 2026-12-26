// Procedural world generation: terrain, water, roads, flora, houses and folk.
import { WORLD, LANDMARKS, ROADS } from './config.js';

export function makeRng(seed = 7) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const distSeg = (x, y, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - (a[0] + dx * t), y - (a[1] + dy * t));
};
export function roadDistance(x, y) {
  let d = 1e9;
  for (const road of ROADS) for (let i = 0; i < road.length - 1; i++)
    d = Math.min(d, distSeg(x, y, road[i], road[i + 1]));
  return d;
}
// The lake and river carve the south-east; mountains rise in the north.
export function terrainAt(x, y) {
  const lake = ((x - 2700) / 560) ** 2 + ((y - 2280) / 300) ** 2;
  const river = Math.abs(y - (1500 + Math.sin(x / 420) * 180 + x * 0.08));
  if (lake < 1 || (river < 46 && x > 1500)) return 'water';
  if (lake < 1.12 || river < 62) return 'sand';
  const mtn = Math.hypot(x - 1650, y - 380) / 620 + Math.hypot(x - 2650, y - 520) / 700;
  if (y < 620 && mtn < 1.15) return y < 380 ? 'snow' : 'rock';
  const n = Math.sin(x / 310) * Math.cos(y / 270) + Math.sin((x + y) / 520);
  if (n > 0.75) return 'forest';
  if (n < -0.9) return 'meadow';
  return 'grass';
}
export function buildWorld(seed = 7) {
  const rnd = makeRng(seed), trees = [], rocks = [], flowers = [], houses = [], folk = [], shards = [];
  for (let i = 0; i < 1500; i++) {
    const x = rnd() * WORLD.w, y = rnd() * WORLD.h, t = terrainAt(x, y);
    if (roadDistance(x, y) < 42) continue;
    if (t === 'forest' || (t === 'grass' && rnd() < 0.35)) trees.push({ x, y, s: 0.7 + rnd() * 0.9, pine: y < 1000 || rnd() < 0.4, hue: rnd() });
    else if (t === 'rock' || t === 'snow') rocks.push({ x, y, s: 0.6 + rnd() * 1.4 });
    else if (t === 'meadow' || t === 'grass') flowers.push({ x, y, c: ['#ffd166', '#ef7aa0', '#ffffff', '#b388eb'][i % 4] });
  }
  const houseSpots = [[540,1680],[700,1680],[560,1830],[720,1840],[620,1600],[2300,1830],[2470,1830],[2380,1750]];
  for (const [x, y] of houseSpots) houses.push({ x, y, w: 74 + rnd() * 30, roof: ['#b5523c', '#8a5a3b', '#5d7d8c'][Math.floor(rnd() * 3)] });
  const names = [['Mira the baker', 660, 1720, 'Follow the mill road north. The beacons miss their fire.'],
    ['Old Fen', 1120, 1400, 'Horse runs faster on roads. F to ride, friend.'],
    ['Captain Ilo', 2380, 1860, 'Lantern Point is east along the shore. Mind the gulls.'],
    ['Sister Wren', 1650, 520, 'The summit bells ring when a beacon wakes.']];
  for (const [name, x, y, line] of names) folk.push({ name, x, y, line, phase: rnd() * 6 });
  for (let i = 0; i < 24; i++) { // collectible ember shards reward leaving the road
    const x = 200 + rnd() * 3000, y = 200 + rnd() * 2100;
    if (terrainAt(x, y) !== 'water') shards.push({ x, y, taken: false });
  }
  return { trees, rocks, flowers, houses, folk, shards, landmarks: LANDMARKS };
}
export function isBlocked(world, x, y, riding) {
  if (x < 40 || y < 40 || x > WORLD.w - 40 || y > WORLD.h - 40) return true;
  if (terrainAt(x, y) === 'water') return true; // swim is out; bridges/roads cross
  for (const h of world.houses) if (Math.abs(x - h.x) < h.w / 2 && Math.abs(y - h.y) < 34) return true;
  return false;
}
