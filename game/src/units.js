// The four defenders of the harvest. Each class has a silhouette, a range
// band and a job: hold the line, snipe from afar, splash a cluster, or run.

export const DEFENDERS = {
  farmer: {
    kind: 'farmer', name: 'Farmer Bram', short: 'Farmer', side: 'ally',
    hp: 36, move: 3, minRange: 1, maxRange: 1, damage: 13, speed: 5, cost: 35,
    color: '#2ec4b6', dark: '#147d72', blurb: 'Melee wall. Pitchfork hits like a truck.',
    ability: 'Sturdy: takes -2 damage from every hit.',
  },
  scarecrow: {
    kind: 'scarecrow', name: 'Scarecrow Sage', short: 'Scarecrow', side: 'ally',
    hp: 22, move: 2, minRange: 2, maxRange: 3, damage: 10, speed: 4, cost: 35,
    color: '#f4c542', dark: '#b8860b', blurb: 'Straw sniper, range 2-3. Blind up close.',
    ability: 'Deadeye: +4 damage to flying pests.',
  },
  lantern: {
    kind: 'lantern', name: 'Lantern Keeper', short: 'Lantern', side: 'ally',
    hp: 24, move: 3, minRange: 1, maxRange: 2, damage: 8, speed: 6, cost: 40,
    color: '#ff8c42', dark: '#c25e1e', blurb: 'Fire splash: hits target + neighbours.',
    ability: 'Ember Splash: area damage in a plus shape.',
  },
  dog: {
    kind: 'dog', name: 'Guard Dog Pepper', short: 'Dog', side: 'ally',
    hp: 26, move: 5, minRange: 1, maxRange: 1, damage: 9, speed: 9, cost: 30,
    color: '#e07a5f', dark: '#a44a32', blurb: 'Fastest paws on the farm. Runs down stragglers.',
    ability: 'Ratter: +5 damage to rats.',
  },
};

export const RECRUIT_ORDER = ['farmer', 'scarecrow', 'lantern', 'dog'];

let nextId = 1;

export function makeDefender(kind, x, y) {
  const d = DEFENDERS[kind];
  return {
    id: nextId++, kind, name: d.name, short: d.short, side: 'ally',
    x, y, hp: d.hp, maxHp: d.hp, move: d.move, minRange: d.minRange,
    maxRange: d.maxRange, damage: d.damage, speed: d.speed,
    moved: false, attacked: false, level: 1, flash: 0, bobSeed: Math.random() * 6.28,
  };
}

export function startingSquad() {
  return [
    makeDefender('farmer', 3, 3),
    makeDefender('scarecrow', 2, 1),
    makeDefender('lantern', 3, 5),
    makeDefender('dog', 4, 3),
  ];
}
