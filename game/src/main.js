// Nightfall Harvest Guard — a turn-based tactics defense of one golden
// harvest. Select a defender, spend its move (blue) and its attack (red),
// then end the turn and watch the pests march. Survive all five waves.

import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, WAVES, STARTING_GARDEN_HP, STARTING_COINS, tileCenter, key } from './board.js';
import { DEFENDERS, makeDefender, startingSquad } from './units.js';
import { makePest } from './enemies.js';
import { reachableTiles, attackTiles, canAttack, forecastDamage, splashTiles, planPestTurn, unitAt } from './turns.js';
import { drawBackdrop, drawBoard, drawHighlights, drawUnit, drawEffects } from './render.js';
import { drawTopBar, drawSidePanel, drawBottomBar, drawBanner, drawShop, drawGameOver } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  units: [], selected: null, hover: null, hoverUnit: null, forecast: null,
  moveTiles: new Map(), attackBand: [], attackable: [], pathDots: [],
  effects: [], floaters: [], buttons: [], banner: null, activePest: null,
  phase: 'player', waveIndex: 0, wavesCleared: 0, turn: 1, totalTurns: 0,
  gardenHp: STARTING_GARDEN_HP, gardenMaxHp: STARTING_GARDEN_HP,
  coins: STARTING_COINS, kills: 0, won: false, time: 0,
  mouse: { x: -99, y: -99 }, message: 'Hold the line until dawn.',
  hint: '', shopMessage: '', frozenFx: false, busy: false,
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const allies = () => state.units.filter((u) => u.side === 'ally' && u.hp > 0);
const pests = () => state.units.filter((u) => u.side === 'enemy' && u.hp > 0);

function syncDraw(unit) { unit.drawX = unit.x; unit.drawY = unit.y; return unit; }
function addUnit(unit) { state.units.push(syncDraw(unit)); return unit; }

function showBanner(text, sub, color = '#ffd94d', life = 1500) {
  state.banner = { text, sub, color, age: 0, life };
}

function addFloater(x, y, text, color, size = 26) {
  const { px, py } = tileCenter(x, y);
  state.floaters.push({ px, py: py - 46, text, color, size, age: 0, life: 1300 });
}
function addEffect(kind, x, y, radius = 60) {
  const { px, py } = tileCenter(x, y);
  state.effects.push({ kind, px, py, radius, age: 0, life: 650, seed: Math.random() * 6.28 });
}

// ---- selection -----------------------------------------------------------

function refreshHighlights() {
  const u = state.selected;
  state.moveTiles = new Map();
  state.attackBand = [];
  state.attackable = [];
  state.forecast = null;
  if (!u || u.hp <= 0 || state.phase !== 'player') return;
  if (!u.moved) state.moveTiles = reachableTiles(u, state.units);
  if (!u.attacked) {
    state.attackBand = attackTiles(u);
    state.attackable = pests().filter((p) => canAttack(u, p));
  }
  updateHint();
}

function updateHint() {
  const u = state.selected;
  if (state.phase === 'enemy') state.hint = '☠ Enemy phase — the pests march on the harvest…';
  else if (state.phase === 'shop') state.hint = '🛒 Wave cleared! Recruit, heal or upgrade, then start the next wave.';
  else if (state.phase === 'over') state.hint = state.won ? '☀ Dawn breaks. The harvest is safe.' : '☠ The harvest is lost.';
  else if (u) {
    const canMove = !u.moved, canHit = !u.attacked && state.attackable.length > 0;
    state.hint = u.name + ' selected — ' +
      (canMove ? 'click a BLUE tile to move' : 'move spent') + ' · ' +
      (u.attacked ? 'attack spent' : canHit ? 'click a RED pest to attack' : 'no pest in range') +
      ' · Space = End Turn';
  } else {
    const ready = allies().filter((a) => !(a.moved && a.attacked)).length;
    state.hint = ready > 0
      ? '▶ Your turn: click a defender (' + ready + ' still ready), move on blue, attack on red.'
      : '▶ All defenders done — press END TURN (Space) and brace for the pests.';
  }
}

function select(unit) {
  state.selected = unit;
  refreshHighlights();
}

function deselect() {
  state.selected = null;
  refreshHighlights();
  updateHint();
}

function advanceSelection() {
  const next = allies().find((a) => a !== state.selected && !(a.moved && a.attacked));
  if (next) select(next); else deselect();
}

// ---- combat --------------------------------------------------------------

function hurtUnit(target, damage, color = '#ff6b5c') {
  target.hp -= damage;
  target.flash = 0.9;
  addFloater(target.x, target.y, '-' + damage, color, target.boss ? 34 : 27);
  if (target.hp <= 0 && target.side === 'enemy') {
    state.kills++;
    state.coins += target.bounty;
    addFloater(target.x, target.y - 0.7, 'KO +' + target.bounty + '¢', '#ffd94d', 22);
    addEffect('burst', target.x, target.y);
  }
}

function defenderAttack(attacker, target) {
  attacker.attacked = true;
  const victims = attacker.kind === 'lantern'
    ? pests().filter((p) => splashTiles(target.x, target.y).some((t) => t.x === p.x && t.y === p.y))
    : [target];
  if (attacker.kind === 'lantern') {
    addEffect('ring', target.x, target.y, 92);
    addEffect('burst', target.x, target.y);
    state.message = 'Ember Splash! Firelight scatters the cluster.';
  } else {
    addEffect('slash', target.x, target.y);
  }
  for (const victim of victims) {
    const direct = victim === target;
    const f = forecastDamage(attacker, victim);
    hurtUnit(victim, direct ? f.damage : Math.max(1, f.damage - 2));
  }
  state.units = state.units.filter((u) => u.hp > 0 || u.side === 'ally');
  refreshHighlights();
  if (!checkWaveEnd() && attacker.moved && attacker.attacked) advanceSelection();
  else updateHint();
}

function checkWaveEnd() {
  if (pests().length > 0 || state.phase === 'over') return false;
  state.wavesCleared = state.waveIndex + 1;
  const wave = WAVES[state.waveIndex];
  if (state.waveIndex >= WAVES.length - 1) {
    state.phase = 'over';
    state.won = true;
    showBanner('☀ DAWN BREAKS!', 'All five waves repelled — harvest saved!', '#ffd94d', 2600);
  } else {
    state.coins += wave.reward;
    state.phase = 'shop';
    state.shopMessage = 'Wave reward +' + wave.reward + '¢. Recruits join beside the crops.';
    showBanner('WAVE CLEARED!', '+' + wave.reward + '¢ reward — visit the Night Market', '#3ddc84', 1800);
  }
  deselect();
  updateHint();
  return true;
}

function checkDefeat() {
  if (state.gardenHp <= 0 || allies().length === 0) {
    state.gardenHp = Math.max(0, state.gardenHp);
    state.phase = 'over';
    state.won = false;
    showBanner('☠ OVERRUN', allies().length === 0 ? 'Every defender has fallen.' : 'The pests ate the whole harvest.', '#ff5040', 2600);
    updateHint();
    return true;
  }
  return false;
}

// ---- waves & turns -------------------------------------------------------

function spawnWave(index) {
  state.waveIndex = index;
  state.turn = 1;
  for (const [kind, row] of WAVES[index].pests) {
    let y = row, guard = 0;
    while (unitAt(state.units, COLS - 1, y) && guard++ < ROWS) y = (y + 1) % ROWS;
    addUnit(makePest(kind, COLS - 1, y, index));
  }
  for (const a of allies()) { a.moved = false; a.attacked = false; }
  state.phase = 'player';
  showBanner(WAVES[index].label.toUpperCase(), 'Defend the golden harvest on the left!', '#ffd94d', 1900);
  state.message = WAVES[index].label + ' — pests enter from the right.';
  const first = allies()[0];
  if (first) select(first); else updateHint();
}

function newGame() {
  state.units = [];
  state.effects = []; state.floaters = []; state.pathDots = [];
  state.activePest = null; state.selected = null; state.forecast = null;
  state.wavesCleared = 0; state.totalTurns = 0; state.kills = 0;
  state.gardenHp = STARTING_GARDEN_HP; state.coins = STARTING_COINS;
  state.won = false; state.busy = false; state.frozenFx = false;
  for (const u of startingSquad()) addUnit(u);
  spawnWave(0);
}

async function runEnemyPhase() {
  if (state.phase !== 'player' || state.busy) return;
  state.busy = true;
  state.phase = 'enemy';
  deselect();
  updateHint();
  showBanner('☠ ENEMY PHASE', 'The pests march on the harvest!', '#ff5040', 1300);
  await sleep(950);
  const order = pests().slice().sort((a, b) => b.speed - a.speed || a.id - b.id);
  for (const pest of order) {
    if (pest.hp <= 0 || state.phase === 'over') continue;
    state.activePest = pest;
    const plan = planPestTurn(pest, state.units);
    state.pathDots = plan.path.slice();
    await sleep(340);
    for (const tile of plan.path) {
      pest.x = tile.x; pest.y = tile.y;
      state.pathDots = state.pathDots.filter((t) => t !== tile);
      await sleep(300);
    }
    state.pathDots = [];
    if (plan.bite === 'crop') {
      state.gardenHp -= pest.damage;
      addEffect('burst', 1, pest.y);
      addFloater(1, pest.y, '🌾 -' + pest.damage, '#ffb020', 28);
      state.message = pest.name + ' is eating the harvest! (-' + pest.damage + ' HP)';
      await sleep(480);
    } else if (plan.bite && plan.bite.hp > 0) {
      const f = forecastDamage(pest, plan.bite);
      addEffect('slash', plan.bite.x, plan.bite.y);
      hurtUnit(plan.bite, f.damage);
      state.message = pest.name + ' bites ' + plan.bite.short + ' for ' + f.damage + (f.notes.length ? ' (' + f.notes.join(', ') + ')' : '') + '.';
      await sleep(480);
    }
    pest.acted = true;
    if (checkDefeat()) break;
  }
  state.activePest = null;
  state.busy = false;
  if (state.phase === 'over') return;
  state.units = state.units.filter((u) => u.hp > 0);
  if (checkDefeat()) return;
  state.turn++;
  state.totalTurns++;
  for (const a of allies()) { a.moved = false; a.attacked = false; }
  for (const p of pests()) p.acted = false;
  state.phase = 'player';
  showBanner('▶ YOUR TURN', 'Turn ' + state.turn + ' — blue to move, red to attack.', '#3ddc84', 1100);
  const first = allies()[0];
  if (first) select(first); else updateHint();
}

// ---- shop ----------------------------------------------------------------

function freeRecruitTile() {
  for (const x of [2, 3, 4]) {
    for (let y = 0; y < ROWS; y++) {
      if (!unitAt(state.units, x, y)) return { x, y };
    }
  }
  return null;
}

function shopAction(id) {
  if (id.startsWith('recruit:')) {
    const kind = id.slice(8);
    const cost = DEFENDERS[kind].cost;
    const tile = freeRecruitTile();
    if (state.coins < cost || !tile) { state.shopMessage = 'No room beside the crops, or not enough coins.'; return; }
    state.coins -= cost;
    const recruit = addUnit(makeDefender(kind, tile.x, tile.y));
    recruit.moved = true; recruit.attacked = true;
    addEffect('heal', tile.x, tile.y);
    state.shopMessage = recruit.name + ' joins the guard! (' + allies().length + ' defenders now)';
  } else if (id === 'healAll' && state.coins >= 25) {
    state.coins -= 25;
    for (const a of allies()) { a.hp = Math.min(a.maxHp, a.hp + 14); addEffect('heal', a.x, a.y); }
    state.shopMessage = 'Warm soup for everyone: squad +14 HP.';
  } else if (id === 'sharpen' && state.coins >= 40) {
    state.coins -= 40;
    for (const a of allies()) { a.damage += 2; a.level++; }
    state.shopMessage = 'Tools sharpened: every defender +2 damage, all night.';
  } else if (id === 'mend' && state.coins >= 30) {
    state.coins -= 30;
    state.gardenHp = Math.min(state.gardenMaxHp, state.gardenHp + 10);
    state.shopMessage = 'Harvest mended: +10 HP.';
  } else if (id === 'startWave') {
    spawnWave(state.waveIndex + 1);
  }
}

// ---- input ---------------------------------------------------------------

function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) * (1280 / rect.width),
    y: (evt.clientY - rect.top) * (720 / rect.height),
  };
}

function tileAtPos(pos) {
  const x = Math.floor((pos.x - BOARD_X) / TILE);
  const y = Math.floor((pos.y - BOARD_Y) / TILE);
  return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
}

canvas.addEventListener('mousemove', (evt) => {
  state.mouse = canvasPos(evt);
  state.hover = tileAtPos(state.mouse);
  state.hoverUnit = state.hover ? unitAt(state.units, state.hover.x, state.hover.y) : null;
  state.forecast = null;
  const u = state.selected;
  if (u && state.phase === 'player' && !u.attacked && state.hoverUnit &&
      state.hoverUnit.side === 'enemy' && canAttack(u, state.hoverUnit)) {
    const f = forecastDamage(u, state.hoverUnit);
    state.forecast = {
      attacker: u, target: state.hoverUnit, damage: f.damage, notes: f.notes,
      splash: u.kind === 'lantern',
    };
  }
});

canvas.addEventListener('click', (evt) => {
  const pos = canvasPos(evt);
  state.frozenFx = false;
  for (const btn of state.buttons) {
    if (pos.x >= btn.x && pos.x <= btn.x + btn.w && pos.y >= btn.y && pos.y <= btn.y + btn.h) {
      if (btn.enabled === false) return;
      if (btn.id === 'endTurn') runEnemyPhase();
      else if (btn.id === 'restart') newGame();
      else if (btn.id.startsWith('pick:')) {
        const u = state.units.find((a) => a.id === Number(btn.id.slice(5)));
        if (u && state.phase === 'player') select(u);
      } else if (state.phase === 'shop') shopAction(btn.id);
      return;
    }
  }
  if (state.phase !== 'player' || state.busy) return;
  const tile = tileAtPos(pos);
  if (!tile) return;
  const clicked = unitAt(state.units, tile.x, tile.y);
  const u = state.selected;
  if (u && clicked && clicked.side === 'enemy' && !u.attacked && canAttack(u, clicked)) {
    defenderAttack(u, clicked);
    return;
  }
  if (clicked && clicked.side === 'ally') { select(clicked); return; }
  if (u && !u.moved && state.moveTiles.has(key(tile.x, tile.y))) {
    u.x = tile.x; u.y = tile.y; u.moved = true;
    state.message = u.short + ' moves to (' + (tile.x + 1) + ',' + (tile.y + 1) + ').';
    refreshHighlights();
    if (u.attacked) advanceSelection(); else updateHint();
    return;
  }
  if (clicked) { state.hoverUnit = clicked; return; }
  deselect();
});

window.addEventListener('keydown', (evt) => {
  if (evt.code === 'Space') {
    evt.preventDefault();
    if (state.phase === 'player') runEnemyPhase();
    else if (state.phase === 'shop') shopAction('startWave');
  } else if (evt.key === 'Escape') deselect();
  else if (evt.key === 'Enter' && state.phase === 'shop') shopAction('startWave');
  else if (evt.key === 'r' || evt.key === 'R') newGame();
  else if (['1', '2', '3', '4', '5', '6'].includes(evt.key) && state.phase === 'player') {
    const u = allies()[Number(evt.key) - 1];
    if (u) select(u);
  }
});

// ---- deterministic screenshot scenes --------------------------------------
// ?scene=cover|enemy|attack|shop stages a rich mid-game board so the game's
// own screenshots show movement ranges, attack bands and the market.

function sceneSquad(positions) {
  state.units = [];
  for (const [kind, x, y, hp] of positions) {
    const u = addUnit(makeDefender(kind, x, y));
    if (hp) u.hp = hp;
  }
}
function scenePests(list) {
  for (const [kind, x, y, hp] of list) {
    const p = addUnit(makePest(kind, x, y, state.waveIndex));
    if (hp) p.hp = hp;
  }
}

function setupScene(name) {
  state.frozenFx = true;
  state.gardenHp = 34; state.coins = 64; state.waveIndex = 1; state.turn = 3;
  state.totalTurns = 5; state.kills = 4; state.wavesCleared = 1;
  sceneSquad([
    ['farmer', 3, 4], ['scarecrow', 2, 1], ['lantern', 5, 3], ['dog', 4, 6, 21],
  ]);
  if (name === 'cover') {
    scenePests([['rat', 7, 3], ['rat', 6, 2, 13], ['grasshopper', 8, 0], ['bat', 9, 3], ['caterpillar', 8, 5]]);
    state.phase = 'player';
    select(state.units.find((u) => u.kind === 'lantern'));
    const rat = state.units.find((u) => u.kind === 'rat' && u.x === 7);
    state.hover = { x: 7, y: 3 }; state.hoverUnit = null;
    const f = forecastDamage(state.selected, rat);
    state.forecast = { attacker: state.selected, target: rat, damage: f.damage, notes: f.notes, splash: true };
    state.hint = 'Lantern Keeper selected — BLUE tiles = move, RED tiles = attack range. Click a red pest to splash it!';
  } else if (name === 'enemy') {
    state.gardenHp = 28;
    scenePests([['bat', 4, 4], ['rat', 6, 5], ['caterpillar', 7, 2], ['grasshopper', 8, 4]]);
    const farmer = state.units.find((u) => u.kind === 'farmer');
    farmer.hp = 27; farmer.moved = true; farmer.attacked = true;
    for (const a of allies()) { a.moved = true; a.attacked = true; }
    state.phase = 'enemy';
    state.activePest = state.units.find((u) => u.kind === 'bat');
    state.pathDots = [{ x: 5, y: 5 }, { x: 4, y: 5 }];
    addFloater(3, 4, '-7', '#ff6b5c', 32);
    addEffect('slash', 3, 4);
    showBanner('☠ ENEMY PHASE', 'Bats fly over fences — the pests march on the harvest!', '#ff5040', 1600);
    state.banner.age = 600;
    state.message = 'Night Bat bites Farmer Bram for 7.';
    state.hint = '☠ Enemy phase — pests act fastest-first. The bat just bit the farmer; the rat is heading for the crops!';
    deselect();
    state.phase = 'enemy';
  } else if (name === 'attack') {
    scenePests([['rat', 7, 3, 12], ['rat', 6, 2, 10], ['caterpillar', 8, 5], ['bat', 9, 1]]);
    state.phase = 'player';
    const lantern = state.units.find((u) => u.kind === 'lantern');
    lantern.attacked = true;
    select(lantern);
    addEffect('ring', 7, 3, 118);
    addEffect('burst', 7, 3);
    state.effects.forEach((fx) => { fx.age = 300; });
    addFloater(7, 3, '-8', '#ffb020', 34);
    addFloater(6, 2, '-6 splash', '#ffb020', 24);
    const rat = state.units.find((u) => u.kind === 'rat' && u.x === 7);
    state.hover = { x: 7, y: 3 }; state.hoverUnit = null;
    state.forecast = { attacker: lantern, target: rat, damage: 8, notes: ['Ember Splash hits neighbours'], splash: true };
    state.hint = '✦ Ember Splash! The lantern hits its target and every pest beside it.';
    state.message = 'Ember Splash! Firelight scatters the cluster.';
  } else if (name === 'shop') {
    state.phase = 'shop';
    state.coins = 86; state.wavesCleared = 2; state.waveIndex = 1;
    state.shopMessage = 'Wave reward +40¢. Recruits join beside the crops.';
    deselect();
    state.phase = 'shop';
    updateHint();
  }
}

// ---- main loop -------------------------------------------------------------

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(50, now - lastTime);
  lastTime = now;
  state.time = now;
  // Glide units toward their tiles (movement animation).
  for (const u of state.units) {
    const speed = 0.012 * dt;
    u.drawX += Math.max(-speed, Math.min(speed, u.x - u.drawX));
    u.drawY += Math.max(-speed, Math.min(speed, u.y - u.drawY));
    if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 0.0022);
  }
  if (!state.frozenFx) {
    for (const fx of state.effects) fx.age += dt;
    for (const f of state.floaters) f.age += dt;
    if (state.banner) state.banner.age += dt;
    state.effects = state.effects.filter((fx) => fx.age < fx.life);
    state.floaters = state.floaters.filter((f) => f.age < f.life);
  }
  state.buttons = [];
  drawBackdrop(ctx, now);
  drawBoard(ctx, state, now);
  drawHighlights(ctx, state, now);
  const sorted = state.units.filter((u) => u.hp > 0).slice().sort((a, b) => a.drawY - b.drawY);
  for (const u of sorted) {
    const { px, py } = tileCenter(u.drawX, u.drawY);
    drawUnit(ctx, u, px, py, now, {
      showPips: state.phase === 'player',
      dimmed: u.side === 'ally' && state.phase === 'player' && u.moved && u.attacked,
    });
  }
  drawEffects(ctx, state, now);
  drawTopBar(ctx, state);
  drawSidePanel(ctx, state, now);
  drawBottomBar(ctx, state);
  drawBanner(ctx, state);
  if (state.phase === 'shop') drawShop(ctx, state, now);
  if (state.phase === 'over') drawGameOver(ctx, state, now);
  requestAnimationFrame(frame);
}

const scene = new URLSearchParams(location.search).get('scene');
if (scene && ['cover', 'enemy', 'attack', 'shop'].includes(scene)) setupScene(scene);
else newGame();
requestAnimationFrame(frame);
