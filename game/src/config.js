// Embervale tuning: world size, speeds, palette and the five beacon landmarks.
export const WORLD = { w: 3400, h: 2500 };
export const PLAYER = { walk: 215, run: 330, ride: 520, radius: 16 };
export const PALETTE = {
  ink: '#17352e', parchment: '#f3e5c3', gold: '#f2b84b', ember: '#ff7a45',
  grass: '#6fae5a', meadow: '#8fc46a', forest: '#3f7d4e', sand: '#e8cf94',
  water: '#3d9db8', deep: '#24718e', rock: '#8b8d94', snow: '#eef3f2',
};
export const LANDMARKS = [
  { id: 'village', name: 'Hearthwick Village', x: 620, y: 1750, kind: 'village', beacon: false,
    blurb: 'Warm roofs, a well, and folk who remember the old road.' },
  { id: 'windmill', name: 'Grainwind Mill', x: 1120, y: 1320, kind: 'windmill', beacon: true,
    blurb: 'Its sails turn even when the vale is still.' },
  { id: 'lighthouse', name: 'Lantern Point', x: 2920, y: 2050, kind: 'lighthouse', beacon: true,
    blurb: 'A striped tower watching the southern water.' },
  { id: 'castle', name: 'Thornkeep', x: 2550, y: 620, kind: 'castle', beacon: true,
    blurb: 'Grey towers above the pine dark.' },
  { id: 'shrine', name: 'Summit Shrine', x: 1650, y: 430, kind: 'shrine', beacon: true,
    blurb: 'Stone bells ring where the wind is born.' },
  { id: 'harbor', name: 'Moth Harbor', x: 2380, y: 1900, kind: 'harbor', beacon: true,
    blurb: 'Boats, crates and gulls at the lake mouth.' },
  { id: 'grove', name: 'Firefly Grove', x: 900, y: 760, kind: 'grove', beacon: false,
    blurb: 'Ancient trees lit by drifting sparks.' },
  { id: 'ruin', name: 'Sunken Arch', x: 1980, y: 1180, kind: 'ruin', beacon: false,
    blurb: 'A broken gate older than every road.' },
];
// Roads are routes the player can choose between: village to mill to arch to keep,
// and a southern shore road to harbor and lighthouse.
export const ROADS = [
  [[620,1750],[880,1520],[1120,1320],[1420,1240],[1980,1180],[2280,920],[2550,620]],
  [[620,1750],[1050,1900],[1600,1980],[2380,1900],[2920,2050]],
  [[1120,1320],[1300,900],[1650,430]],
  [[900,760],[1120,1320]],
  [[1980,1180],[2200,1550],[2380,1900]],
];
export const QUESTS = [
  'Relight the five beacons of Embervale',
  'Follow a road, or cut across country',
  'Press F to ride your horse, M for the map',
];
