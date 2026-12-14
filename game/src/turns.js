// Turn machinery: movement ranges (Dijkstra over terrain costs), attack
// bands, damage forecasts, and the pests' march toward the crops.

import { COLS, ROWS, inBoard, key, manhattan, terrainAt, TERRAIN_INFO, coverBonus } from './board.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function unitAt(units, x, y) {
  return units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
}

function enterCost(unit, x, y) {
  const t = terrainAt(x, y);
  if (t === 'C') return 99; // nobody stands in the harvest
  if (unit.flying) return 1;
  return TERRAIN_INFO[t].cost;
}

// Every tile a unit can end its move on, with the cheapest cost to get there.
// Occupied tiles block both passing and stopping (bats may pass over anyone).
export function reachableTiles(unit, units) {
  const dist = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > dist.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBoard(nx, ny)) continue;
      const step = enterCost(unit, nx, ny);
      if (step >= 99) continue;
      const blocker = unitAt(units, nx, ny);
      if (blocker && blocker !== unit && !unit.flying) continue;
      const total = cur.cost + step;
      if (total > unit.move) continue;
      if (total < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), total);
        queue.push({ x: nx, y: ny, cost: total });
      }
    }
  }
  dist.delete(key(unit.x, unit.y));
  for (const k of [...dist.keys()]) {
    const [x, y] = k.split(',').map(Number);
    if (unitAt(units, x, y)) dist.delete(k); // may pass over, never land on
  }
  return dist;
}

// Tiles inside a defender's attack band (a ring for the scarecrow).
export function attackTiles(unit) {
  const tiles = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const d = manhattan(unit, { x, y });
      if (d >= unit.minRange && d <= unit.maxRange) tiles.push({ x, y });
    }
  }
  return tiles;
}

export function canAttack(attacker, target) {
  const d = manhattan(attacker, target);
  return d >= attacker.minRange && d <= attacker.maxRange;
}

// One honest number, previewed before you commit: base damage, class
// matchups, then cover. Minimum 1, so nothing is ever fully shrugged off.
export function forecastDamage(attacker, target) {
  let dmg = attacker.damage;
  const notes = [];
  if (attacker.kind === 'scarecrow' && target.flying) { dmg += 4; notes.push('Deadeye +4 vs flying'); }
  if (attacker.kind === 'dog' && target.kind === 'rat') { dmg += 5; notes.push('Ratter +5 vs rats'); }
  const cover = coverBonus(target.x, target.y);
  if (cover > 0 && !target.flying) { dmg -= cover; notes.push('Cover -' + cover); }
  if (target.kind === 'farmer') { dmg -= 2; notes.push('Sturdy -2'); }
  if (target.boss) { dmg -= 3; notes.push('Boar hide -3'); }
  return { damage: Math.max(1, dmg), notes };
}

// The lantern's plus-shaped splash: target tile plus its four neighbours.
export function splashTiles(x, y) {
  return [{ x, y }, ...DIRS.map(([dx, dy]) => ({ x: x + dx, y: y + dy }))]
    .filter((t) => inBoard(t.x, t.y));
}

// Pest brain: bite a defender or the crop if adjacent, otherwise walk the
// cheapest path toward the nearest crop tile (column 1), detouring around
// fences, ponds and bodies. Returns { path: [...tiles], bite: unit|'crop'|null }.
export function planPestTurn(pest, units) {
  const adjacentAlly = units
    .filter((u) => u.side === 'ally' && u.hp > 0 && manhattan(pest, u) === 1)
    .sort((a, b) => a.hp - b.hp)[0];
  const besideCrop = pest.x === 2;
  if (adjacentAlly && (!besideCrop || pest.boss)) return { path: [], bite: adjacentAlly };
  if (besideCrop) return { path: [], bite: 'crop' };

  // Dijkstra from the pest to any tile in column 2 (beside the crops),
  // treating defenders as walls. Cost only decides the route; the pest
  // then walks up to `move` points along it.
  const start = key(pest.x, pest.y);
  const dist = new Map([[start, 0]]);
  const prev = new Map();
  const queue = [{ x: pest.x, y: pest.y, cost: 0 }];
  let goal = null;
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > dist.get(key(cur.x, cur.y))) continue;
    if (cur.x === 2) { goal = cur; break; }
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBoard(nx, ny) || nx < 2) continue;
      const step = enterCost(pest, nx, ny);
      if (step >= 99) continue;
      const blocker = unitAt(units, nx, ny);
      if (blocker && blocker !== pest && !pest.flying) continue;
      const total = cur.cost + step;
      if (total < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), total);
        prev.set(key(nx, ny), cur);
        queue.push({ x: nx, y: ny, cost: total });
      }
    }
  }
  if (!goal) {
    // Fully walled off: shuffle toward the nearest defender instead.
    if (adjacentAlly) return { path: [], bite: adjacentAlly };
    return { path: [], bite: null };
  }
  const route = [];
  let node = goal;
  while (node && key(node.x, node.y) !== start) {
    route.unshift({ x: node.x, y: node.y });
    node = prev.get(key(node.x, node.y));
  }
  const path = [];
  let budget = pest.move;
  for (const tile of route) {
    const step = enterCost(pest, tile.x, tile.y);
    if (step > budget) break;
    if (unitAt(units, tile.x, tile.y)) break;
    budget -= step;
    path.push(tile);
  }
  const end = path.length ? path[path.length - 1] : pest;
  const biteAlly = units
    .filter((u) => u.side === 'ally' && u.hp > 0 && manhattan(end, u) === 1)
    .sort((a, b) => a.hp - b.hp)[0];
  if (end.x === 2) return { path, bite: 'crop' };
  if (biteAlly && path.length < route.length) return { path, bite: biteAlly };
  if (biteAlly && pest.kind === 'rat') return { path, bite: biteAlly };
  return { path, bite: null };
}

// Initiative for the turn-order ribbon: fastest first, defenders win ties.
export function turnOrder(units) {
  return units
    .filter((u) => u.hp > 0)
    .slice()
    .sort((a, b) => b.speed - a.speed || (a.side === b.side ? a.id - b.id : a.side === 'ally' ? -1 : 1));
}
