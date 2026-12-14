// The night pests. Every kind marches on the crops with its own tempo:
// caterpillars tank, grasshoppers leap, bats ignore the ground entirely,
// and the Boar King ends the argument by walking through it.

export const PESTS = {
  caterpillar: {
    kind: 'caterpillar', name: 'Caterpillar', short: 'Caterpillar', side: 'enemy',
    hp: 32, move: 1, damage: 6, speed: 2, bounty: 8, color: '#7bc950', dark: '#4a7c2f',
    blurb: 'Slow armored tank. Eats 6 crop per turn.',
  },
  grasshopper: {
    kind: 'grasshopper', name: 'Grasshopper', short: 'Hopper', side: 'enemy',
    hp: 16, move: 3, damage: 5, speed: 8, bounty: 8, color: '#a3d653', dark: '#5f8f2e',
    blurb: 'Fast leaper. Hard to corner.',
  },
  rat: {
    kind: 'rat', name: 'Field Rat', short: 'Rat', side: 'enemy',
    hp: 18, move: 2, damage: 7, speed: 7, bounty: 7, color: '#9b8ea6', dark: '#5f5468',
    blurb: 'Balanced biter. Pepper the dog loves them.',
  },
  bat: {
    kind: 'bat', name: 'Night Bat', short: 'Bat', side: 'enemy',
    hp: 14, move: 3, damage: 6, speed: 10, bounty: 9, color: '#7b6fd6', dark: '#463a8f',
    flying: true, blurb: 'Flies over fences, mud and ponds.',
  },
  boar: {
    kind: 'boar', name: 'The Boar King', short: 'BOAR KING', side: 'enemy',
    hp: 92, move: 2, damage: 14, speed: 3, bounty: 60, color: '#8d5a3b', dark: '#5c3a22',
    boss: true, blurb: 'Boss. Tramples crops for 14 and shrugs off small hits.',
  },
};

let nextPestId = 1000;

export function makePest(kind, x, y, waveIndex) {
  const p = PESTS[kind];
  const bonusHp = waveIndex * 2; // later waves arrive a little hardier
  return {
    id: nextPestId++, kind, name: p.name, short: p.short, side: 'enemy',
    x, y, hp: p.hp + bonusHp, maxHp: p.hp + bonusHp, move: p.move,
    damage: p.damage, speed: p.speed, bounty: p.bounty,
    flying: !!p.flying, boss: !!p.boss, acted: false, flash: 0,
    bobSeed: Math.random() * 6.28,
  };
}
