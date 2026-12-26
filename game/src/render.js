// Canvas renderer: painterly terrain, roads, landmarks, character, horse,
// day-night light, weather sparks, HUD, minimap, full map and title screens.
import { WORLD, PALETTE, ROADS } from './config.js';
import { terrainAt } from './world.js';

const TILE = 42;
const TERRAIN_COLORS = { grass: '#6fae5a', meadow: '#93c96e', forest: '#4c8a55', sand: '#e8cf94',
  water: '#3d9db8', rock: '#92939a', snow: '#eef3f2' };
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}
export function drawWorld(ctx, view, state) {
  const { cam, w, h, time } = view, world = state.world;
  const x0 = Math.floor(cam.x / TILE) * TILE, y0 = Math.floor(cam.y / TILE) * TILE;
  for (let y = y0; y < cam.y + h + TILE; y += TILE)
    for (let x = x0; x < cam.x + w + TILE; x += TILE) {
      const t = terrainAt(x + TILE / 2, y + TILE / 2);
      const v = 0.97 + 0.05 * Math.abs(Math.sin(x * 12.9898 + y * 78.233) % 1);
      ctx.fillStyle = shade(TERRAIN_COLORS[t], v);
      ctx.fillRect(x - cam.x - 1, y - cam.y - 1, TILE + 2, TILE + 2);
      if (t === 'water') { // moving light on the lake and river
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.beginPath();
        const wy = y - cam.y + 24 + Math.sin(time * 1.4 + x / 90) * 5;
        ctx.moveTo(x - cam.x + 12, wy); ctx.quadraticCurveTo(x - cam.x + 42, wy - 7, x - cam.x + 72, wy); ctx.stroke();
      }
    }
  drawRoads(ctx, cam);
  // y-sorted props so the character walks behind tree crowns and roofs
  const items = [];
  for (const f of world.flowers) items.push({ y: f.y, draw: () => dot(ctx, f, cam) });
  for (const r of world.rocks) items.push({ y: r.y, draw: () => rock(ctx, r, cam) });
  for (const t of world.trees) items.push({ y: t.y, draw: () => tree(ctx, t, cam, time) });
  for (const hs of world.houses) items.push({ y: hs.y + 30, draw: () => house(ctx, hs, cam) });
  for (const lm of world.landmarks) items.push({ y: lm.y + 40, draw: () => landmark(ctx, lm, cam, time, state.lit.has(lm.id)) });
  for (const s of world.shards) if (!s.taken) items.push({ y: s.y, draw: () => shard(ctx, s, cam, time) });
  for (const p of world.folk) items.push({ y: p.y, draw: () => person(ctx, p.x - cam.x, p.y - cam.y + Math.sin(time * 2 + p.phase) * 2, '#7a5aa0', time, false) });
  items.push({ y: state.player.y + 6, draw: () => hero(ctx, state, cam, time) });
  items.filter((i) => i.y > cam.y - 220 && i.y < cam.y + h + 220).sort((a, b) => a.y - b.y).forEach((i) => i.draw());
  drawRouteMarker(ctx, state, cam, time);
  drawAtmosphere(ctx, view, state);
}
function drawRoads(ctx, cam) {
  for (const [width, color] of [[34, '#c9a86a'], [24, '#dec084']]) {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const road of ROADS) { ctx.beginPath();
      road.forEach(([x, y], i) => i ? ctx.lineTo(x - cam.x, y - cam.y) : ctx.moveTo(x - cam.x, y - cam.y)); ctx.stroke(); }
  }
  ctx.strokeStyle = 'rgba(255,248,220,.8)'; ctx.lineWidth = 3; ctx.setLineDash([16, 22]);
  for (const road of ROADS) { ctx.beginPath();
    road.forEach(([x, y], i) => i ? ctx.lineTo(x - cam.x, y - cam.y) : ctx.moveTo(x - cam.x, y - cam.y)); ctx.stroke(); }
  ctx.setLineDash([]);
}
const dot = (ctx, f, cam) => { ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x - cam.x, f.y - cam.y, 3.4, 0, 7); ctx.fill(); };
function rock(ctx, r, cam) {
  const x = r.x - cam.x, y = r.y - cam.y, s = 16 * r.s;
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ellipse(ctx, x, y + s * .5, s, s * .35);
  ctx.fillStyle = '#7e8089'; poly(ctx, [[x - s, y + s * .5], [x - s * .4, y - s], [x + s * .5, y - s * .7], [x + s, y + s * .5]]);
  ctx.fillStyle = '#a9abb2'; poly(ctx, [[x - s * .4, y - s], [x + s * .5, y - s * .7], [x, y + s * .2]]);
}
function tree(ctx, t, cam, time) {
  const x = t.x - cam.x, y = t.y - cam.y, s = t.s, sway = Math.sin(time + t.x / 200) * 2;
  ctx.fillStyle = 'rgba(0,0,0,.2)'; ellipse(ctx, x + 8, y + 4, 26 * s, 9 * s);
  ctx.fillStyle = '#6b4630'; ctx.fillRect(x - 4 * s, y - 26 * s, 8 * s, 28 * s);
  if (t.pine) for (let i = 0; i < 3; i++) { ctx.fillStyle = ['#2e6b45', '#357a4e', '#3f8a57'][i];
    poly(ctx, [[x - (30 - i * 7) * s + sway, y - (18 + i * 24) * s], [x + sway, y - (66 + i * 24) * s], [x + (30 - i * 7) * s + sway, y - (18 + i * 24) * s]]); }
  else for (const [dx, dy, r, c] of [[0,-58,34,'#3f7d4e'],[-24,-42,24,'#4c8f57'],[24,-42,24,'#57a05e'],[0,-78,24,'#67b06a']]) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + dx * s + sway, y + dy * s, r * s, 0, 7); ctx.fill(); }
}
function house(ctx, hs, cam) {
  const x = hs.x - cam.x, y = hs.y - cam.y, w = hs.w;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ellipse(ctx, x + 6, y + 34, w * .62, 14);
  ctx.fillStyle = '#f0dfbd'; ctx.fillRect(x - w / 2, y - 28, w, 58);
  ctx.fillStyle = hs.roof; poly(ctx, [[x - w / 2 - 10, y - 26], [x, y - 72], [x + w / 2 + 10, y - 26]]);
  ctx.fillStyle = '#6b4630'; ctx.fillRect(x - 10, y + 2, 20, 28);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(x - w / 2 + 10, y - 12, 14, 14); ctx.fillRect(x + w / 2 - 24, y - 12, 14, 14);
}
function landmark(ctx, lm, cam, time, lit) {
  const x = lm.x - cam.x, y = lm.y - cam.y;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ellipse(ctx, x + 10, y + 8, 70, 18);
  if (lm.kind === 'windmill') {
    ctx.fillStyle = '#e9d8b4'; poly(ctx, [[x - 34, y], [x - 18, y - 130], [x + 18, y - 130], [x + 34, y]]);
    ctx.fillStyle = '#b5523c'; poly(ctx, [[x - 26, y - 128], [x, y - 162], [x + 26, y - 128]]);
    ctx.save(); ctx.translate(x, y - 118); ctx.rotate(time * 0.5); ctx.fillStyle = '#fff6dd';
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillRect(-5, -86, 10, 86); } ctx.restore();
  } else if (lm.kind === 'lighthouse') {
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#e4573d' : '#f7f0dc';
      ctx.fillRect(x - 24 + i * 2, y - 34 - i * 34, 48 - i * 4, 34); }
    ctx.fillStyle = '#17352e'; ctx.fillRect(x - 18, y - 216, 36, 24);
    const a = time * 0.7, grad = ctx.createLinearGradient(x, y - 204, x + Math.cos(a) * 330, y - 204 + Math.sin(a) * 90);
    grad.addColorStop(0, 'rgba(255,220,120,.55)'); grad.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = grad; poly(ctx, [[x, y - 204], [x + Math.cos(a) * 330, y - 250 + Math.sin(a) * 90], [x + Math.cos(a) * 330, y - 158 + Math.sin(a) * 90]]);
  } else if (lm.kind === 'castle') {
    ctx.fillStyle = '#8b8d94'; ctx.fillRect(x - 78, y - 110, 156, 110);
    for (const dx of [-78, 48]) { ctx.fillRect(x + dx, y - 168, 42, 168);
      ctx.fillStyle = '#5d7d8c'; poly(ctx, [[x + dx - 6, y - 166], [x + dx + 21, y - 214], [x + dx + 48, y - 166]]); ctx.fillStyle = '#8b8d94'; }
    ctx.fillStyle = '#17352e'; ctx.beginPath(); ctx.arc(x, y, 26, Math.PI, 0); ctx.fill(); ctx.fillRect(x - 26, y - 26, 52, 26);
    ctx.fillStyle = '#e4573d'; poly(ctx, [[x, y - 150], [x + 44, y - 138], [x, y - 126]]);
  } else if (lm.kind === 'shrine') {
    ctx.fillStyle = '#d9d4c5'; for (const dx of [-52, 52]) ctx.fillRect(x + dx - 9, y - 104, 18, 104);
    ctx.fillStyle = '#b5523c'; ctx.fillRect(x - 82, y - 124, 164, 18); ctx.fillRect(x - 62, y - 92, 124, 12);
    ctx.fillStyle = '#f2b84b'; ctx.beginPath(); ctx.arc(x, y - 58, 17, 0, 7); ctx.fill();
  } else if (lm.kind === 'harbor') {
    ctx.fillStyle = '#8a5a3b'; ctx.fillRect(x - 110, y - 8, 220, 16);
    for (const dx of [-70, 30]) { ctx.fillStyle = '#6b4630'; poly(ctx, [[x + dx - 42, y + 34], [x + dx + 42, y + 34], [x + dx + 24, y + 56], [x + dx - 24, y + 56]]);
      ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 4; line(ctx, x + dx, y + 34, x + dx, y - 52);
      ctx.fillStyle = '#fff6dd'; poly(ctx, [[x + dx, y - 52], [x + dx, y + 26], [x + dx + 36, y + 26]]); }
  } else if (lm.kind === 'grove') {
    for (const dx of [-70, 0, 70]) tree(ctx, { x: lm.x + dx, y: lm.y, s: 1.7, pine: false }, cam, time);
  } else if (lm.kind === 'ruin') {
    ctx.fillStyle = '#b9b3a4'; ctx.fillRect(x - 62, y - 110, 24, 110); ctx.fillRect(x + 38, y - 82, 24, 82);
    ctx.save(); ctx.translate(x, y - 112); ctx.rotate(-0.06); ctx.fillRect(-74, -16, 148, 24); ctx.restore();
  } else { // village well and banner
    ctx.fillStyle = '#8b8d94'; ellipse(ctx, x, y, 34, 16); ctx.fillStyle = '#3d9db8'; ellipse(ctx, x, y - 3, 26, 11);
    ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 5; line(ctx, x, y, x, y - 92);
    ctx.fillStyle = '#f2b84b'; poly(ctx, [[x, y - 92], [x + 52, y - 80], [x, y - 66]]);
  }
  if (lm.beacon) { // beacon flame: grey when cold, a pillar of ember light when lit
    const by = y - (lm.kind === 'lighthouse' ? 228 : lm.kind === 'castle' ? 160 : 150);
    if (lit) { const g = ctx.createRadialGradient(x, by, 4, x, by, 90);
      g.addColorStop(0, 'rgba(255,190,80,.95)'); g.addColorStop(1, 'rgba(255,122,69,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, by, 90, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffdf8a'; flame(ctx, x, by, 1 + Math.sin(time * 9) * 0.15); }
    else { ctx.fillStyle = 'rgba(30,40,38,.75)'; flame(ctx, x, by, 0.8); }
  }
  label(ctx, lm.name, x, y + 34);
}
function flame(ctx, x, y, s) { ctx.beginPath(); ctx.moveTo(x, y - 26 * s);
  ctx.quadraticCurveTo(x + 13 * s, y - 4 * s, x, y + 12 * s);
  ctx.quadraticCurveTo(x - 13 * s, y - 4 * s, x, y - 26 * s); ctx.fill(); }
function shard(ctx, s, cam, time) {
  const x = s.x - cam.x, y = s.y - cam.y + Math.sin(time * 3 + s.x) * 4;
  ctx.fillStyle = '#ffb347'; poly(ctx, [[x, y - 14], [x + 9, y], [x, y + 14], [x - 9, y]]);
  ctx.fillStyle = '#fff3c4'; poly(ctx, [[x, y - 14], [x + 9, y], [x, y]]);
}
function person(ctx, x, y, cloak, time, heroFlag) {
  const bob = Math.abs(Math.sin(time * 8)) * 3;
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ellipse(ctx, x, y + 16, 16, 6);
  ctx.fillStyle = cloak; poly(ctx, [[x - 13, y + 16 - bob], [x, y - 22 - bob], [x + 13, y + 16 - bob]]);
  ctx.fillStyle = '#f2c99a'; ctx.beginPath(); ctx.arc(x, y - 28 - bob, 10, 0, 7); ctx.fill();
  ctx.fillStyle = heroFlag ? '#e4573d' : '#4a3220';
  ctx.beginPath(); ctx.arc(x, y - 32 - bob, 11, Math.PI, 0); ctx.fill(); // hood / hair
  if (heroFlag) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; line(ctx, x + 12, y - 6 - bob, x + 20, y - 30 - bob); }
}
function hero(ctx, state, cam, time) {
  const p = state.player, x = p.x - cam.x, y = p.y - cam.y;
  if (state.riding) { // horse: body, neck, legs at a gallop, rider above
    const g = Math.sin(time * 11) * 7, dir = p.face >= 0 ? 1 : -1;
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ellipse(ctx, x, y + 24, 44, 11);
    ctx.strokeStyle = '#5a3a26'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    line(ctx, x - 26, y + 8, x - 34 - g, y + 26); line(ctx, x + 26, y + 8, x + 34 + g, y + 26);
    ctx.fillStyle = '#8a5a3b'; ellipse(ctx, x, y - 4, 42, 20);
    ctx.save(); ctx.translate(x + 36 * dir, y - 18); ctx.rotate(0.6 * dir);
    ctx.fillRect(-8, -26, 16, 34); ctx.restore();
    ctx.fillStyle = '#6b4630'; ellipse(ctx, x + 52 * dir, y - 34, 15, 9);
    ctx.fillStyle = '#3d2a1c'; poly(ctx, [[x - 42, y - 14], [x - 58, y + 16], [x - 34, y + 4]]);
    person(ctx, x, y - 30, '#2e7d6b', time, true);
  } else person(ctx, x, y, '#2e7d6b', time, true);
}
function drawRouteMarker(ctx, state, cam, time) {
  if (!state.marker) return;
  const x = state.marker.x - cam.x, y = state.marker.y - cam.y;
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, 16 + Math.sin(time * 5) * 4, 0, 7); ctx.stroke();
  label(ctx, 'route', x, y - 26);
}
function drawAtmosphere(ctx, view, state) {
  const { w, h, time } = view, day = state.daylight; // 1 noon, 0 night
  if (day < 0.85) { ctx.fillStyle = `rgba(16,24,64,${(0.85 - day) * 0.55})`; ctx.fillRect(0, 0, w, h); }
  const p = state.player, px = p.x - view.cam.x, py = p.y - view.cam.y;
  const glow = ctx.createRadialGradient(px, py, 30, px, py, 260);
  glow.addColorStop(0, 'rgba(255,205,110,.28)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,230,150,.9)';
  for (let i = 0; i < 36; i++) { const fx = (i * 173 + time * 22) % w, fy = (i * 97 + Math.sin(time + i) * 26 + h) % h;
    ctx.beginPath(); ctx.arc(fx, fy, 1.8, 0, 7); ctx.fill(); }
  const v = ctx.createRadialGradient(w / 2, h / 2, h * 0.45, w / 2, h / 2, h);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,25,20,.38)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
}
export function drawHud(ctx, view, state) {
  const { w, h } = view;
  panel(ctx, 18, 18, 330, 118);
  ctx.fillStyle = PALETTE.parchment; ctx.font = '700 21px Georgia,serif'; ctx.textAlign = 'left';
  ctx.fillText('✦ Relight the five beacons', 36, 50);
  ctx.font = '16px Georgia,serif'; ctx.fillStyle = '#ffe9b8';
  ctx.fillText(`Beacons lit  ${state.lit.size} / 5     Ember shards  ${state.shards}`, 36, 80);
  ctx.fillText(state.objective, 36, 106);
  bar(ctx, 36, 116, 200, 8, state.stamina, '#ffd166');
  drawMinimap(ctx, view, state);
  panel(ctx, 18, h - 58, 560, 42);
  ctx.fillStyle = '#f3e5c3'; ctx.font = '15px Georgia,serif';
  ctx.fillText('WASD move · Shift run · F ride horse · E talk / light · M map · Click set route', 34, h - 32);
  if (state.toast && state.toastUntil > performance.now()) {
    panel(ctx, w / 2 - 320, h - 190, 640, 54);
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff3c4'; ctx.font = '700 20px Georgia,serif';
    ctx.fillText(state.toast, w / 2, h - 156); ctx.textAlign = 'left';
  }
  if (state.dialogue) {
    panel(ctx, w / 2 - 380, h - 168, 760, 92);
    ctx.fillStyle = '#ffd166'; ctx.font = '700 18px Georgia,serif'; ctx.fillText(state.dialogue.name, w / 2 - 348, h - 132);
    ctx.fillStyle = '#f3e5c3'; ctx.font = '18px Georgia,serif'; ctx.fillText(state.dialogue.line, w / 2 - 348, h - 102);
  }
}
function drawMinimap(ctx, view, state) {
  const { w } = view, mw = 230, mh = 170, mx = w - mw - 18, my = 18, sx = mw / WORLD.w, sy = mh / WORLD.h;
  panel(ctx, mx - 8, my - 8, mw + 16, mh + 40);
  for (let gy = 0; gy < 25; gy++) for (let gx = 0; gx < 34; gx++) {
    ctx.fillStyle = TERRAIN_COLORS[terrainAt(gx * 100 + 50, gy * 100 + 50)];
    ctx.fillRect(mx + gx * mw / 34, my + gy * mh / 25, mw / 34 + 1, mh / 25 + 1);
  }
  ctx.strokeStyle = '#dec084'; ctx.lineWidth = 2;
  for (const road of ROADS) { ctx.beginPath();
    road.forEach(([x, y], i) => i ? ctx.lineTo(mx + x * sx, my + y * sy) : ctx.moveTo(mx + x * sx, my + y * sy)); ctx.stroke(); }
  for (const lm of state.world.landmarks) {
    ctx.fillStyle = state.lit.has(lm.id) ? '#ffd166' : lm.beacon ? '#ff7a45' : '#ffffff';
    ctx.beginPath(); ctx.arc(mx + lm.x * sx, my + lm.y * sy, lm.beacon ? 5 : 3.5, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#17352e'; ctx.beginPath();
  ctx.arc(mx + state.player.x * sx, my + state.player.y * sy, 6, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.parchment; ctx.font = '700 14px Georgia,serif'; ctx.fillText('EMBERVALE · M map', mx, my + mh + 24);
}
export function drawFullMap(ctx, view, state) {
  const { w, h } = view;
  ctx.fillStyle = 'rgba(12,28,24,.88)'; ctx.fillRect(0, 0, w, h);
  const mw = Math.min(w - 160, (h - 170) * WORLD.w / WORLD.h), mh = mw * WORLD.h / WORLD.w;
  const mx = (w - mw) / 2, my = 78, sx = mw / WORLD.w, sy = mh / WORLD.h;
  ctx.fillStyle = '#f3e5c3'; ctx.font = '700 34px Georgia,serif'; ctx.textAlign = 'center';
  ctx.fillText('Map of Embervale — choose your route', w / 2, 52); ctx.textAlign = 'left';
  for (let gy = 0; gy < 50; gy++) for (let gx = 0; gx < 68; gx++) {
    ctx.fillStyle = TERRAIN_COLORS[terrainAt(gx * 50 + 25, gy * 50 + 25)];
    ctx.fillRect(mx + gx * mw / 68, my + gy * mh / 50, mw / 68 + 1, mh / 50 + 1);
  }
  ctx.strokeStyle = '#f7e3ac'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const road of ROADS) { ctx.beginPath();
    road.forEach(([x, y], i) => i ? ctx.lineTo(mx + x * sx, my + y * sy) : ctx.moveTo(mx + x * sx, my + y * sy)); ctx.stroke(); }
  for (const lm of state.world.landmarks) {
    const x = mx + lm.x * sx, y = my + lm.y * sy;
    ctx.fillStyle = state.lit.has(lm.id) ? '#ffd166' : lm.beacon ? '#ff7a45' : '#ffffff';
    ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); ctx.strokeStyle = '#17352e'; ctx.lineWidth = 2; ctx.stroke();
    label(ctx, lm.name + (lm.beacon ? (state.lit.has(lm.id) ? ' ✓' : ' ✦') : ''), x, y - 16);
  }
  const px = mx + state.player.x * sx, py = my + state.player.y * sy;
  ctx.fillStyle = '#17352e'; ctx.beginPath(); ctx.arc(px, py, 10, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); label(ctx, 'You', px, py + 26);
  ctx.fillStyle = '#f3e5c3'; ctx.font = '17px Georgia,serif'; ctx.textAlign = 'center';
  ctx.fillText('Orange ✦ = beacon to relight · gold ✓ = lit · roads are fastest on horseback · M to close', w / 2, my + mh + 38);
  ctx.textAlign = 'left';
}
export function drawTitle(ctx, view, state) {
  drawWorld(ctx, view, state);
  const { w, h } = view;
  ctx.fillStyle = 'rgba(10,26,22,.42)'; ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = '700 24px Georgia,serif';
  ctx.fillText('A N   O P E N   W O R L D   T O   C R O S S', w / 2, h * 0.24);
  ctx.fillStyle = '#fff6dd'; ctx.font = '700 92px Georgia,serif';
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 18;
  ctx.fillText('EMBERVALE', w / 2, h * 0.38); ctx.shadowBlur = 0;
  ctx.font = '24px Georgia,serif'; ctx.fillStyle = '#f3e5c3';
  ctx.fillText('Ride the roads. Climb to the shrine. Relight five beacons.', w / 2, h * 0.46);
  panel(ctx, w / 2 - 250, h * 0.54, 500, 64);
  ctx.fillStyle = '#fff3c4'; ctx.font = '700 26px Georgia,serif';
  ctx.fillText('Press Enter or click to begin', w / 2, h * 0.54 + 41);
  ctx.font = '17px Georgia,serif'; ctx.fillStyle = '#e8dcc0';
  ctx.fillText('WASD move · Shift run · F horse · E talk / light · M map', w / 2, h * 0.54 + 102);
  ctx.textAlign = 'left';
}
export function drawWin(ctx, view, state) {
  drawWorld(ctx, view, state);
  const { w, h } = view;
  ctx.fillStyle = 'rgba(20,24,52,.45)'; ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd166'; ctx.font = '700 64px Georgia,serif';
  ctx.fillText('The vale is lit again ✦', w / 2, h * 0.36);
  ctx.fillStyle = '#fff6dd'; ctx.font = '24px Georgia,serif';
  ctx.fillText(`All five beacons burn · ${state.shards} ember shards found · ${Math.round(state.elapsed)} seconds on the road`, w / 2, h * 0.45);
  ctx.fillText('Keep exploring, or press R to walk Embervale anew.', w / 2, h * 0.52);
  ctx.textAlign = 'left';
}
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(18,42,36,.82)'; ctx.strokeStyle = 'rgba(242,184,75,.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke();
}
function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
}
function label(ctx, text, x, y) {
  ctx.font = '700 15px Georgia,serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = 'rgba(18,42,36,.78)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 17, w, 24, 8); ctx.fill();
  ctx.fillStyle = '#f7e9c8'; ctx.fillText(text, x, y); ctx.textAlign = 'left';
}
function ellipse(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); }
function poly(ctx, pts) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); }
function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
