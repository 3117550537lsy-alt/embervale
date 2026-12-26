// Embervale game loop: movement, riding, quests, beacons, dialogue and screens.
import { WORLD, PLAYER } from './config.js';
import { buildWorld, isBlocked, roadDistance } from './world.js';
import { createInput } from './input.js';
import { drawWorld, drawHud, drawFullMap, drawTitle, drawWin } from './render.js';
import { unlockAudio, beaconChime, shardChime, chime } from './audio.js';

const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
let W = 0, H = 0, dpr = 1;
function resize() {
  dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
}
addEventListener('resize', resize); resize();

export function newGame() {
  return {
    world: buildWorld(7), screen: 'title', mapOpen: false, riding: false,
    player: { x: 620, y: 1750, face: 1 }, cam: { x: 0, y: 0 },
    lit: new Set(), shards: 0, stamina: 1, elapsed: 0, daylight: 1,
    objective: 'Nearest beacon: Grainwind Mill, north-west road',
    toast: '', toastUntil: 0, dialogue: null, marker: null, startedAt: 0,
  };
}
let state = newGame();
// Screenshot scenes (?shot=cover|map|quest|win) pose the real game for its maker.
const shot = params.get('shot');
if (shot === 'cover') { state.screen = 'play'; state.player = { x: 1050, y: 1420, face: 1 }; state.riding = true;
  state.lit = new Set(['windmill']); state.shards = 6; state.toast = '✦ Grainwind Mill beacon lit — 1 of 5'; state.toastUntil = 1e15; }
if (shot === 'map') { state.screen = 'play'; state.mapOpen = true; state.lit = new Set(['windmill', 'harbor']); state.shards = 9; }
if (shot === 'quest') { state.screen = 'play'; state.player = { x: 2760, y: 2005, face: 1 }; state.riding = true;
  state.lit = new Set(['windmill', 'harbor', 'shrine']); state.shards = 14;
  state.objective = 'Nearest beacon: Lantern Point, east shore road';
  state.toast = 'Lantern Point ahead — press E at the beacon to relight it'; state.toastUntil = 1e15; }
if (shot === 'win') { state.screen = 'win'; state.player = { x: 1650, y: 560, face: 1 };
  state.lit = new Set(['windmill', 'lighthouse', 'castle', 'shrine', 'harbor']); state.shards = 19; state.elapsed = 486; state.daylight = 0.35; }

function toast(msg) { state.toast = msg; state.toastUntil = performance.now() + 4200; status.textContent = msg; }
function nearestBeacon() {
  let best = null, bd = 1e9;
  for (const lm of state.world.landmarks) if (lm.beacon && !state.lit.has(lm.id)) {
    const d = Math.hypot(lm.x - state.player.x, lm.y - state.player.y);
    if (d < bd) { bd = d; best = lm; }
  }
  return { lm: best, d: bd };
}
function updateObjective() {
  const { lm, d } = nearestBeacon();
  state.objective = lm ? `Nearest beacon: ${lm.name} · ${Math.round(d)} paces` : 'All beacons lit ✦';
}
function interact() {
  const p = state.player;
  for (const lm of state.world.landmarks)
    if (lm.beacon && !state.lit.has(lm.id) && Math.hypot(lm.x - p.x, lm.y - p.y) < 150) {
      state.lit.add(lm.id); beaconChime();
      toast(`✦ ${lm.name} beacon lit — ${state.lit.size} of 5`);
      if (state.lit.size >= 5) { state.screen = 'win'; state.elapsed = (performance.now() - state.startedAt) / 1000; }
      updateObjective(); return;
    }
  for (const f of state.world.folk)
    if (Math.hypot(f.x - p.x, f.y - p.y) < 90) { state.dialogue = f; chime(520, 0.3); return; }
  const { lm, d } = nearestBeacon();
  if (lm) toast(`${lm.name} is ${Math.round(d)} paces away — follow a road or the minimap ✦`);
}
const input = createInput(canvas, (key) => {
  unlockAudio();
  if (state.screen === 'title' && (key === 'enter' || key === 'click' || key === ' ')) {
    state.screen = 'play'; state.startedAt = performance.now();
    toast('Relight five beacons. F rides your horse, M opens the map.'); return;
  }
  if (key === 'r' && state.screen === 'win') { state = newGame(); state.screen = 'play'; state.startedAt = performance.now(); return; }
  if (state.screen !== 'play') return;
  if (key === 'm') state.mapOpen = !state.mapOpen;
  if (key === 'f') { state.riding = !state.riding; toast(state.riding ? 'You mount your horse — roads are fastest' : 'You dismount and walk'); chime(state.riding ? 440 : 330, 0.3); }
  if (key === 'e') interact();
  if (key === 'click' && !state.mapOpen) {
    state.marker = { x: state.cam.x + input.mouse.x, y: state.cam.y + input.mouse.y };
    toast('Route marker set — the gold ring is your chosen route');
  }
});
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const time = now / 1000;
  if (state.screen === 'play' && !state.mapOpen && !shot) {
    const a = input.axis(), p = state.player;
    let speed = state.riding ? PLAYER.ride : a.run && state.stamina > 0.05 ? PLAYER.run : PLAYER.walk;
    if (state.riding && roadDistance(p.x, p.y) < 30) speed *= 1.25; // route choice matters
    if (a.moving) {
      p.face = a.x < 0 ? -1 : a.x > 0 ? 1 : p.face;
      const nx = p.x + a.x * speed * dt, ny = p.y + a.y * speed * dt;
      if (!isBlocked(state.world, nx, p.y, state.riding)) p.x = nx;
      if (!isBlocked(state.world, p.x, ny, state.riding)) p.y = ny;
      state.dialogue = null;
    }
    state.stamina = Math.max(0, Math.min(1, state.stamina + (a.run && a.moving && !state.riding ? -dt * 0.22 : dt * 0.16)));
    for (const s of state.world.shards)
      if (!s.taken && Math.hypot(s.x - p.x, s.y - p.y) < 42) { s.taken = true; state.shards++; shardChime(); toast(`Ember shard found (${state.shards}) — exploring off-road pays`); }
    state.daylight = 0.55 + 0.45 * Math.cos(((now - state.startedAt) / 1000 / 240) * Math.PI * 2);
    if (state.marker && Math.hypot(state.marker.x - p.x, state.marker.y - p.y) < 46) { state.marker = null; toast('You reached your route marker ✦'); }
    updateObjective();
  }
  const zoom = shot === 'cover' ? 0.82 : 1;
  state.cam.x = Math.max(0, Math.min(WORLD.w - W / zoom, state.player.x - W / zoom / 2));
  state.cam.y = Math.max(0, Math.min(WORLD.h - H / zoom, state.player.y - H / zoom / 2));
  ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, 0, 0);
  const view = { cam: state.cam, w: W / zoom, h: H / zoom, time };
  if (state.screen === 'title') drawTitle(ctx, view, state);
  else if (state.screen === 'win') drawWin(ctx, view, state);
  else { drawWorld(ctx, view, state); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawHud(ctx, { w: W, h: H, time }, state);
    if (state.mapOpen) drawFullMap(ctx, { w: W, h: H, time }, state); }
  requestAnimationFrame(frame);
}
updateObjective();
requestAnimationFrame(frame);
