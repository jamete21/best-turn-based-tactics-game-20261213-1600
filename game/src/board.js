// The moonlit farm board: an 11x7 grid, golden crop columns on the left that
// the pests are marching toward, and terrain that bends every plan.

export const COLS = 11;
export const ROWS = 7;
export const TILE = 70;
export const BOARD_X = 24;
export const BOARD_Y = 96;

export const tileCenter = (x, y) => ({
  px: BOARD_X + x * TILE + TILE / 2,
  py: BOARD_Y + y * TILE + TILE / 2,
});
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const key = (x, y) => x + ',' + y;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// Terrain legend: '.' soil, 'C' crop (the harvest), 'F' fence (blocked,
// grants cover to whoever stands beside it), 'M' mud (costs 2 to enter),
// 'P' pond (blocked for walkers, bats fly over), 'H' haystack (cover, cost 2).
const MAP = [
  'CC....F...P',
  'CC.M....M..',
  'CC..H...F..',
  'CC....M....',
  'CC..F...H..',
  'CC.M....M.P',
  'CC....F....',
];

export function terrainAt(x, y) {
  if (!inBoard(x, y)) return 'F';
  return MAP[y][x];
}

export const TERRAIN_INFO = {
  '.': { name: 'Soil', cost: 1, note: 'Open ground.' },
  C: { name: 'Crop', cost: 99, note: 'The harvest. Pests that reach it eat it!' },
  F: { name: 'Fence', cost: 99, note: 'Blocked. Units beside a fence take -3 damage.' },
  M: { name: 'Mud', cost: 2, note: 'Costs 2 movement to enter.' },
  P: { name: 'Pond', cost: 99, note: 'Blocked. Only bats cross the pond.' },
  H: { name: 'Haystack', cost: 2, note: 'Costs 2 to enter. Standing in hay: -3 damage taken.' },
};

// Cover: standing in a haystack or beside a fence softens every hit by 3.
export function coverBonus(x, y) {
  if (terrainAt(x, y) === 'H') return 3;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (terrainAt(x + dx, y + dy) === 'F') return 3;
  }
  return 0;
}

// Five waves, then the night is won. Each entry: [kind, row] spawning on the
// right edge; later entries in a wave also trickle in from column 10.
export const WAVES = [
  { label: 'Wave 1 · First Sniff', reward: 30, pests: [['rat', 2], ['rat', 4], ['caterpillar', 3]] },
  { label: 'Wave 2 · Wings in the Dark', reward: 40, pests: [['grasshopper', 1], ['bat', 3], ['rat', 5], ['caterpillar', 2]] },
  { label: 'Wave 3 · The Hungry Middle', reward: 50, pests: [['grasshopper', 0], ['rat', 3], ['bat', 5], ['caterpillar', 4], ['grasshopper', 6]] },
  { label: 'Wave 4 · Storm of Wings', reward: 65, pests: [['bat', 1], ['bat', 5], ['grasshopper', 3], ['caterpillar', 2], ['rat', 4], ['grasshopper', 6]] },
  { label: 'Wave 5 · The Boar King', reward: 0, pests: [['boar', 3], ['rat', 1], ['bat', 5], ['grasshopper', 2], ['caterpillar', 4]] },
];

export const STARTING_GARDEN_HP = 40;
export const STARTING_COINS = 40;
