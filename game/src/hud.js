// The frame around the board: title bar with wave + harvest HP + coins, the
// turn-order ribbon, the selected-unit card with damage forecast, the big
// End Turn button, and the between-wave shop / victory overlays.

import { WAVES, TERRAIN_INFO, terrainAt, coverBonus } from './board.js';
import { DEFENDERS, RECRUIT_ORDER } from './units.js';
import { PESTS } from './enemies.js';
import { turnOrder } from './turns.js';
import { roundRect, label, drawUnit, unitColors } from './render.js';

export const PANEL_X = 836;
export const PANEL_W = 420;

function panel(ctx, x, y, w, h, fill = 'rgba(16,24,48,0.92)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(130,170,255,0.35)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}

export function drawButton(ctx, state, btn, time) {
  const hovered = state.mouse.x >= btn.x && state.mouse.x <= btn.x + btn.w &&
    state.mouse.y >= btn.y && state.mouse.y <= btn.y + btn.h;
  const enabled = btn.enabled !== false;
  ctx.fillStyle = !enabled ? '#2a3350' : hovered ? btn.hover : btn.color;
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12); ctx.fill();
  ctx.strokeStyle = enabled ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 2;
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12); ctx.stroke();
  label(ctx, btn.text, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1, btn.size || 20,
    enabled ? '#ffffff' : '#7c8aa5', 'center', 800);
  state.buttons.push(btn);
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(10,16,36,0.94)';
  ctx.fillRect(0, 0, 1280, 66);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(0, 66, 1280, 3);
  label(ctx, '🌙 NIGHTFALL HARVEST GUARD', 24, 32, 23, '#ffe9a8', 'left', 800);
  label(ctx, 'turn-based tactics', 24, 55, 12, '#8fb4e8', 'left', 600);
  const wave = WAVES[state.waveIndex];
  label(ctx, wave ? wave.label : 'Dawn!', 408, 26, 20, '#ffffff', 'left', 800);
  label(ctx, 'Turn ' + state.turn + ' · pests left: ' + state.units.filter((u) => u.side === 'enemy' && u.hp > 0).length,
    408, 52, 14, '#a9c4ee', 'left', 600);
  // Harvest HP bar.
  label(ctx, '🌾 HARVEST', 756, 20, 14, '#ffd94d', 'left', 800);
  ctx.fillStyle = '#2a3350';
  roundRect(ctx, 756, 32, 210, 20, 6); ctx.fill();
  const frac = Math.max(0, state.gardenHp / state.gardenMaxHp);
  ctx.fillStyle = frac > 0.4 ? '#f4c542' : '#ff5040';
  if (frac > 0) { roundRect(ctx, 758, 34, 206 * frac, 16, 5); ctx.fill(); }
  label(ctx, state.gardenHp + ' / ' + state.gardenMaxHp + ' HP', 861, 43, 14, '#1a1405', 'center', 800);
  // Coins.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(1000, 34, 13, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(1000, 34, 13, 0, 6.29); ctx.stroke();
  label(ctx, '¢', 1000, 35, 15, '#8a6208', 'center', 800);
  label(ctx, String(state.coins), 1022, 34, 24, '#ffe9a8', 'left', 800);
  label(ctx, 'coins', 1022, 56, 11, '#8fb4e8', 'left', 600);
  // Phase pill.
  const phaseText = { player: '▶ YOUR TURN', enemy: '☠ ENEMY PHASE', shop: '🛒 NIGHT MARKET', over: state.won ? '☀ DAWN!' : '☠ OVERRUN' }[state.phase];
  const phaseColor = { player: '#1d7a4f', enemy: '#a02c22', shop: '#7a5a1d', over: state.won ? '#b8860b' : '#a02c22' }[state.phase];
  ctx.fillStyle = phaseColor;
  roundRect(ctx, 1096, 12, 164, 42, 21); ctx.fill();
  label(ctx, phaseText, 1178, 34, 17, '#ffffff', 'center', 800);
}

function drawTurnOrder(ctx, state, time) {
  panel(ctx, PANEL_X, 88, PANEL_W, 118);
  label(ctx, 'TURN ORDER', PANEL_X + 16, 108, 16, '#8fb4e8', 'left', 800);
  label(ctx, 'fastest acts first', PANEL_X + PANEL_W - 16, 108, 12, '#5f7bab', 'right', 600);
  const order = turnOrder(state.units).slice(0, 12);
  order.forEach((u, i) => {
    const cx = PANEL_X + 40 + (i % 6) * 66;
    const cy = 140 + Math.floor(i / 6) * 40;
    const isActive = state.activePest === u || (state.phase === 'player' && state.selected === u);
    const done = u.side === 'ally' ? (u.moved && u.attacked) : u.acted;
    ctx.fillStyle = isActive ? '#ffe14d' : u.side === 'ally' ? 'rgba(46,196,182,0.25)' : 'rgba(255,80,64,0.25)';
    roundRect(ctx, cx - 30, cy - 18, 60, 36, 9); ctx.fill();
    ctx.strokeStyle = isActive ? '#fff' : unitColors(u).color;
    ctx.lineWidth = isActive ? 3 : 2;
    roundRect(ctx, cx - 30, cy - 18, 60, 36, 9); ctx.stroke();
    ctx.save();
    ctx.beginPath(); roundRect(ctx, cx - 30, cy - 18, 60, 36, 9); ctx.clip();
    if (done) ctx.globalAlpha = 0.4;
    ctx.translate(cx - 13, cy + 13);
    ctx.scale(0.52, 0.52);
    drawUnit(ctx, u, 0, 0, time, { noBar: true, dimmed: done });
    ctx.restore();
    label(ctx, String(u.speed), cx + 17, cy - 6, 15, isActive ? '#5a4400' : '#ffffff', 'center', 800);
    label(ctx, done ? 'done' : u.side === 'ally' ? 'ready' : 'pest', cx + 17, cy + 9, 10,
      isActive ? '#5a4400' : '#a9c4ee', 'center', 700);
    label(ctx, String(i + 1), cx - 24, cy - 11, 11, isActive ? '#5a4400' : '#8fb4e8', 'center', 800);
  });
}

function unitCard(ctx, state, unit, y, title) {
  panel(ctx, PANEL_X, y, PANEL_W, 128);
  label(ctx, title, PANEL_X + 16, y + 18, 13, '#8fb4e8', 'left', 800);
  const c = unitColors(unit);
  ctx.fillStyle = unit.side === 'ally' ? 'rgba(46,196,182,0.18)' : 'rgba(255,80,64,0.18)';
  roundRect(ctx, PANEL_X + 14, y + 30, 84, 84, 12); ctx.fill();
  ctx.save();
  ctx.beginPath(); roundRect(ctx, PANEL_X + 14, y + 30, 84, 84, 12); ctx.clip();
  ctx.translate(PANEL_X + 56, y + 76);
  ctx.scale(0.88, 0.88);
  drawUnit(ctx, unit, 0, 0, state.time, { noBar: true });
  ctx.restore();
  label(ctx, unit.name, PANEL_X + 112, y + 44, 22, '#ffffff', 'left', 800);
  const def = unit.side === 'ally' ? DEFENDERS[unit.kind] : PESTS[unit.kind];
  const stats = unit.side === 'ally'
    ? 'HP ' + unit.hp + '/' + unit.maxHp + ' · Move ' + unit.move + ' · Range ' + (unit.minRange === unit.maxRange ? unit.maxRange : unit.minRange + '-' + unit.maxRange) + ' · DMG ' + unit.damage
    : 'HP ' + unit.hp + '/' + unit.maxHp + ' · Move ' + unit.move + ' · Bite ' + unit.damage + ' · Bounty ' + unit.bounty + '¢';
  label(ctx, stats, PANEL_X + 112, y + 70, 15, c.color, 'left', 700);
  // Wrap the blurb to two lines.
  const words = (def.blurb + ' ' + (def.ability || '')).split(' ');
  let line = '', ly = y + 90;
  for (const w of words) {
    if ((line + ' ' + w).length > 46 && line) { label(ctx, line, PANEL_X + 112, ly, 13, '#c8d8f4', 'left', 500); ly += 15; line = w; if (ly > y + 120) break; }
    else line = line ? line + ' ' + w : w;
  }
  if (line && ly <= y + 120) label(ctx, line, PANEL_X + 112, ly, 13, '#c8d8f4', 'left', 500);
}

export function drawSidePanel(ctx, state, time) {
  drawTurnOrder(ctx, state, time);
  const focus = state.hoverUnit || state.selected;
  if (focus) {
    unitCard(ctx, state, focus, 216, state.hoverUnit && state.hoverUnit !== state.selected ? 'INSPECTING' : 'SELECTED DEFENDER');
  } else {
    panel(ctx, PANEL_X, 216, PANEL_W, 128);
    if (state.phase === 'enemy') {
      label(ctx, '☠ PESTS ACTING', PANEL_X + 16, 234, 13, '#ff9d9d', 'left', 800);
      label(ctx, 'Fastest pest first — watch the ribbon above.', PANEL_X + 16, 266, 16.5, '#ffffff', 'left', 700);
      label(ctx, 'They bite defenders, then eat the harvest.', PANEL_X + 16, 294, 15, '#c8d8f4', 'left', 500);
      label(ctx, 'Cover and positioning decide who survives.', PANEL_X + 16, 320, 15, '#ffd94d', 'left', 600);
    } else {
      label(ctx, 'YOUR SQUAD', PANEL_X + 16, 234, 13, '#8fb4e8', 'left', 800);
      label(ctx, 'Click a defender (or press 1-4).', PANEL_X + 16, 266, 17, '#ffffff', 'left', 700);
      label(ctx, 'Blue tiles = move · Red tiles = attack range.', PANEL_X + 16, 294, 15, '#c8d8f4', 'left', 500);
      label(ctx, 'Stop every pest before it eats the harvest!', PANEL_X + 16, 320, 15, '#ffd94d', 'left', 600);
    }
  }
  // Forecast / terrain / message box.
  panel(ctx, PANEL_X, 354, PANEL_W, 104);
  if (state.forecast) {
    const f = state.forecast;
    label(ctx, '⚔ DAMAGE FORECAST', PANEL_X + 16, 374, 15, '#ffb020', 'left', 800);
    label(ctx, f.attacker.short + ' hits ' + f.target.short + ' for ' + f.damage + (f.splash ? ' + splash' : ''),
      PANEL_X + 16, 402, 19, '#ffffff', 'left', 800);
    label(ctx, f.target.short + ' HP ' + f.target.hp + ' → ' + Math.max(0, f.target.hp - f.damage) +
      (f.target.hp - f.damage <= 0 ? '  ☠ KO! +' + f.target.bounty + '¢' : ''),
      PANEL_X + 16, 428, 16, f.target.hp - f.damage <= 0 ? '#3ddc84' : '#c8d8f4', 'left', 700);
    if (f.notes.length) label(ctx, f.notes.join(' · '), PANEL_X + 16, 448, 13, '#8fb4e8', 'left', 600);
  } else if (state.hover) {
    const t = terrainAt(state.hover.x, state.hover.y);
    const info = TERRAIN_INFO[t];
    label(ctx, 'TERRAIN · ' + info.name.toUpperCase(), PANEL_X + 16, 374, 15, '#8fb4e8', 'left', 800);
    label(ctx, info.note, PANEL_X + 16, 402, 15.5, '#ffffff', 'left', 600);
    const cover = coverBonus(state.hover.x, state.hover.y);
    label(ctx, cover > 0 ? 'Cover here: -3 damage taken.' : 'No cover on this tile.',
      PANEL_X + 16, 430, 14, cover > 0 ? '#3ddc84' : '#7c8aa5', 'left', 600);
  } else {
    label(ctx, 'FIELD NOTES', PANEL_X + 16, 374, 15, '#8fb4e8', 'left', 800);
    label(ctx, state.message, PANEL_X + 16, 402, 15.5, '#ffffff', 'left', 600);
    label(ctx, 'Fences & hay give cover. Mud slows. Bats fly.', PANEL_X + 16, 430, 14, '#7c8aa5', 'left', 500);
  }
  // End Turn + legend.
  const allDone = state.units.filter((u) => u.side === 'ally' && u.hp > 0)
    .every((u) => u.moved && u.attacked);
  drawButton(ctx, state, {
    id: 'endTurn', x: PANEL_X, y: 468, w: PANEL_W, h: 62,
    text: state.phase === 'player' ? (allDone ? 'END TURN ▸  (all defenders done)' : 'END TURN ▸') : 'ENEMY PHASE…',
    color: allDone && state.phase === 'player' ? '#1d9e5f' : '#2456a6', hover: '#2f6fd0',
    enabled: state.phase === 'player', size: 24,
  }, time);
  panel(ctx, PANEL_X, 540, PANEL_W, 52, 'rgba(16,24,48,0.75)');
  label(ctx, '➤ move ready    ✦ attack ready    Space = End Turn', PANEL_X + PANEL_W / 2, 558, 14, '#c8d8f4', 'center', 600);
  label(ctx, 'Esc = deselect · 1-4 = pick defender · R = restart', PANEL_X + PANEL_W / 2, 579, 13, '#7c8aa5', 'center', 500);
}

export function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(10,16,36,0.94)';
  ctx.fillRect(0, 604, 1280, 116);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(0, 604, 1280, 3);
  label(ctx, state.hint, 24, 632, 19, '#ffffff', 'left', 700);
  // Squad quick chips.
  const allies = state.units.filter((u) => u.side === 'ally' && u.hp > 0);
  allies.slice(0, 6).forEach((u, i) => {
    const x = 24 + i * 208, y = 652;
    const done = u.moved && u.attacked;
    ctx.fillStyle = state.selected === u ? 'rgba(255,225,77,0.28)' : 'rgba(46,80,140,0.35)';
    roundRect(ctx, x, y, 196, 52, 10); ctx.fill();
    ctx.strokeStyle = state.selected === u ? '#ffe14d' : 'rgba(130,170,255,0.4)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, 196, 52, 10); ctx.stroke();
    ctx.save();
    ctx.beginPath(); roundRect(ctx, x, y, 196, 52, 10); ctx.clip();
    ctx.translate(x + 28, y + 32);
    ctx.scale(0.72, 0.72);
    drawUnit(ctx, u, 0, 0, state.time, { noBar: true, dimmed: done });
    ctx.restore();
    label(ctx, (i + 1) + ' ' + u.short, x + 58, y + 17, 15.5, done ? '#7c8aa5' : '#ffffff', 'left', 800);
    label(ctx, 'HP ' + u.hp + '/' + u.maxHp + (done ? ' · done' : u.attacked ? ' · can move' : u.moved ? ' · can attack' : ' · ready'),
      x + 58, y + 38, 13, done ? '#5f7bab' : '#a9c4ee', 'left', 600);
    state.buttons.push({ id: 'pick:' + u.id, x, y, w: 196, h: 52 });
  });
}

export function drawBanner(ctx, state) {
  if (!state.banner || state.banner.age > state.banner.life) return;
  const t = state.banner.age / state.banner.life;
  const alpha = t < 0.15 ? t / 0.15 : t > 0.8 ? (1 - t) / 0.2 : 1;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(8,12,28,0.85)';
  ctx.fillRect(0, 112, 1280, 96);
  ctx.fillStyle = state.banner.color;
  ctx.fillRect(0, 112, 1280, 4);
  ctx.fillRect(0, 204, 1280, 4);
  label(ctx, state.banner.text, 640, 150, 44, '#ffffff', 'center', 800);
  if (state.banner.sub) label(ctx, state.banner.sub, 640, 186, 19, '#c8d8f4', 'center', 600);
  ctx.globalAlpha = 1;
}

export function drawShop(ctx, state, time) {
  ctx.fillStyle = 'rgba(5,8,20,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  const x = 190, y = 96, w = 900, h = 528;
  panel(ctx, x, y, w, h, 'rgba(18,26,54,0.98)');
  label(ctx, '🛒 NIGHT MARKET — WAVE CLEARED!', x + w / 2, y + 42, 32, '#ffe9a8', 'center', 800);
  label(ctx, 'Spend coins before ' + (WAVES[state.waveIndex + 1] ? WAVES[state.waveIndex + 1].label : 'dawn') +
    '   ·   You have ' + state.coins + '¢', x + w / 2, y + 78, 18, '#c8d8f4', 'center', 600);
  RECRUIT_ORDER.forEach((kind, i) => {
    const d = DEFENDERS[kind];
    const cx = x + 28 + i * 216, cy = y + 100;
    ctx.fillStyle = 'rgba(46,80,140,0.30)';
    roundRect(ctx, cx, cy, 200, 232, 14); ctx.fill();
    ctx.strokeStyle = d.color; ctx.lineWidth = 2.5;
    roundRect(ctx, cx, cy, 200, 232, 14); ctx.stroke();
    const ghost = { kind, side: 'ally', hp: d.hp, maxHp: d.hp, level: 1, flash: 0, bobSeed: i, flying: false, boss: false };
    drawUnit(ctx, ghost, cx + 100, cy + 58, time, { noBar: true });
    label(ctx, d.short, cx + 100, cy + 108, 20, '#ffffff', 'center', 800);
    label(ctx, 'Move ' + d.move + ' · Range ' + (d.minRange === d.maxRange ? d.maxRange : d.minRange + '-' + d.maxRange) + ' · DMG ' + d.damage,
      cx + 100, cy + 132, 13.5, d.color, 'center', 700);
    const words = d.blurb.split(' ');
    let line = '', ly = cy + 154;
    for (const word of words) {
      if ((line + ' ' + word).length > 26 && line) { label(ctx, line, cx + 100, ly, 12.5, '#c8d8f4', 'center', 500); ly += 16; line = word; }
      else line = line ? line + ' ' + word : word;
    }
    if (line) label(ctx, line, cx + 100, ly, 12.5, '#c8d8f4', 'center', 500);
    drawButton(ctx, state, {
      id: 'recruit:' + kind, x: cx + 20, y: cy + 186, w: 160, h: 38,
      text: 'RECRUIT ' + d.cost + '¢', color: '#1d7a4f', hover: '#25a068',
      enabled: state.coins >= d.cost, size: 16,
    }, time);
  });
  // Services row.
  const services = [
    { id: 'healAll', text: '✚ Heal squad +14 HP · 25¢', cost: 25 },
    { id: 'sharpen', text: '⚒ Sharpen tools +2 DMG all · 40¢', cost: 40 },
    { id: 'mend', text: '🌾 Mend harvest +10 HP · 30¢', cost: 30 },
  ];
  services.forEach((s, i) => {
    drawButton(ctx, state, {
      id: s.id, x: x + 28 + i * 288, y: y + 344, w: 272, h: 52,
      text: s.text, color: '#2456a6', hover: '#2f6fd0',
      enabled: state.coins >= s.cost, size: 16,
    }, time);
  });
  label(ctx, state.shopMessage || 'Recruits join beside the crops. Upgrades last all night.',
    x + w / 2, y + 424, 15, '#8fb4e8', 'center', 500);
  drawButton(ctx, state, {
    id: 'startWave', x: x + w / 2 - 210, y: y + 448, w: 420, h: 60,
    text: '▶ START ' + (WAVES[state.waveIndex + 1] ? WAVES[state.waveIndex + 1].label.split('·')[0].trim().toUpperCase() : 'DAWN'),
    color: '#1d9e5f', hover: '#25c276', size: 23,
  }, time);
}

export function drawGameOver(ctx, state, time) {
  ctx.fillStyle = state.won ? 'rgba(60,45,5,0.55)' : 'rgba(40,5,5,0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  const x = 290, y = 150, w = 700, h = 420;
  panel(ctx, x, y, w, h, 'rgba(18,26,54,0.97)');
  label(ctx, state.won ? '☀ DAWN BREAKS — HARVEST SAVED!' : '☠ THE PESTS ATE THE HARVEST',
    x + w / 2, y + 66, 34, state.won ? '#ffe9a8' : '#ff9d9d', 'center', 800);
  label(ctx, state.won
    ? 'All 5 waves repelled. The Boar King fled into the hills.'
    : 'The crops are gone… but tomorrow night, you plan better.',
    x + w / 2, y + 112, 18, '#c8d8f4', 'center', 600);
  const stats = [
    ['Waves cleared', state.wavesCleared + ' / 5'],
    ['Pests defeated', String(state.kills)],
    ['Harvest HP left', state.gardenHp + ' / ' + state.gardenMaxHp],
    ['Coins banked', state.coins + '¢'],
    ['Turns taken', String(state.turn)],
  ];
  stats.forEach(([k, v], i) => {
    label(ctx, k, x + 170, y + 168 + i * 38, 18, '#8fb4e8', 'left', 600);
    label(ctx, v, x + w - 170, y + 168 + i * 38, 20, '#ffffff', 'right', 800);
  });
  drawButton(ctx, state, {
    id: 'restart', x: x + w / 2 - 170, y: y + 336, w: 340, h: 58,
    text: '↻ PLAY AGAIN', color: '#1d9e5f', hover: '#25c276', size: 23,
  }, time);
}
