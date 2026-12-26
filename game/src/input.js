// Keyboard and mouse input: WASD/arrows move, Shift runs, F rides, E talks,
// M opens the map, mouse aims the lantern and click sets a route marker.
export function createInput(canvas, onAction) {
  const keys = new Set(), mouse = { x: 0, y: 0, down: false };
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) onAction(k);
    keys.add(k);
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  canvas.addEventListener('pointerdown', (e) => { mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY; onAction('click'); });
  addEventListener('pointerup', () => mouse.down = false);
  return {
    mouse,
    axis() {
      let x = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
      let y = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
      const m = Math.hypot(x, y) || 1;
      return { x: x / m, y: y / m, moving: x !== 0 || y !== 0, run: keys.has('shift') };
    },
  };
}
