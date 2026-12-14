// All the painting: moonlit soil, golden crops, fences and ponds, and eight
// hand-drawn silhouettes you can tell apart at thumbnail size.

import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, terrainAt, tileCenter } from './board.js';
import { DEFENDERS } from './units.js';
import { PESTS } from './enemies.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function label(ctx, text, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = weight + ' ' + size + 'px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

const STARS = Array.from({ length: 90 }, (_, i) => ({
  x: (i * 173) % 1280, y: (i * 97) % 720, r: 1 + (i % 3) * 0.7, tw: i * 0.7,
}));

export function drawBackdrop(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#101a3d');
  grad.addColorStop(0.6, '#0d1730');
  grad.addColorStop(1, '#0a1026');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
  for (const s of STARS) {
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(time * 0.001 + s.tw);
    ctx.fillStyle = '#cfe4ff';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // The moon, top right, with a soft halo.
  const halo = ctx.createRadialGradient(1212, 40, 6, 1212, 40, 90);
  halo.addColorStop(0, 'rgba(255,240,190,0.5)');
  halo.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(1110, 0, 170, 140);
  ctx.fillStyle = '#fdf3c9';
  ctx.beginPath(); ctx.arc(1212, 40, 24, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#efe0a8';
  ctx.beginPath(); ctx.arc(1202, 32, 5, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(1220, 50, 4, 0, 6.29); ctx.fill();
}

function drawCropTile(ctx, x, y, hurt) {
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  ctx.fillStyle = hurt ? '#8a6a2a' : '#a97e2f';
  ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = hurt ? '#77591f' : '#966f24';
  for (let i = 0; i < 3; i++) ctx.fillRect(px, py + 12 + i * 24, TILE, 5);
  // Wheat stalks: stem plus golden grain head.
  for (let i = 0; i < 4; i++) {
    const sx = px + 12 + i * 17, base = py + TILE - 8, top = py + 14 + (i % 2) * 6;
    ctx.strokeStyle = '#e8b93e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx, base); ctx.quadraticCurveTo(sx + 3, (base + top) / 2, sx, top); ctx.stroke();
    ctx.fillStyle = hurt ? '#c9a13f' : '#ffd94d';
    for (let g = 0; g < 3; g++) {
      ctx.beginPath(); ctx.ellipse(sx - 4, top + 4 + g * 7, 4, 6, -0.5, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.ellipse(sx + 4, top + 4 + g * 7, 4, 6, 0.5, 0, 6.29); ctx.fill();
    }
  }
}

function drawTerrainTile(ctx, x, y, time) {
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  const t = terrainAt(x, y);
  if (t === 'C') { drawCropTile(ctx, x, y, false); return; }
  ctx.fillStyle = (x + y) % 2 === 0 ? '#2e5d43' : '#285239';
  ctx.fillRect(px, py, TILE, TILE);
  // A few grass blades so the soil is not flat.
  ctx.strokeStyle = 'rgba(140,220,160,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const gx = px + 12 + ((x * 29 + y * 13 + i * 23) % 48);
    const gy = py + 18 + ((x * 17 + y * 31 + i * 19) % 40);
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(gx + 4, gy); ctx.lineTo(gx + 7, gy - 7); ctx.stroke();
  }
  if (t === 'M') {
    ctx.fillStyle = '#5b4632';
    ctx.beginPath(); ctx.ellipse(px + 36, py + 40, 27, 19, 0.2, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#6d563d';
    ctx.beginPath(); ctx.ellipse(px + 26, py + 32, 15, 10, -0.3, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(190,220,255,0.35)';
    ctx.beginPath(); ctx.ellipse(px + 44, py + 46, 10, 5, 0.2, 0, 6.29); ctx.fill();
  } else if (t === 'P') {
    ctx.fillStyle = '#1d4e89';
    ctx.beginPath(); ctx.ellipse(px + 36, py + 37, 30, 24, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(160,210,255,0.7)'; ctx.lineWidth = 2.5;
    const ripple = 8 + 3 * Math.sin(time * 0.003 + x + y);
    ctx.beginPath(); ctx.ellipse(px + 36, py + 37, ripple + 8, (ripple + 8) * 0.6, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = 'rgba(255,244,200,0.8)';
    ctx.beginPath(); ctx.ellipse(px + 26, py + 28, 7, 3.5, -0.4, 0, 6.29); ctx.fill();
  } else if (t === 'F') {
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(px + 4, py + 24, TILE - 8, 8);
    ctx.fillRect(px + 4, py + 44, TILE - 8, 8);
    for (const fx of [12, 32, 52]) {
      ctx.fillStyle = '#96683c';
      ctx.fillRect(px + fx, py + 12, 9, 50);
      ctx.beginPath();
      ctx.moveTo(px + fx, py + 12); ctx.lineTo(px + fx + 4.5, py + 4); ctx.lineTo(px + fx + 9, py + 12);
      ctx.closePath(); ctx.fill();
    }
  } else if (t === 'H') {
    ctx.fillStyle = '#d9a83c';
    ctx.beginPath(); ctx.ellipse(px + 36, py + 46, 28, 20, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#eec25a';
    ctx.beginPath(); ctx.ellipse(px + 36, py + 34, 20, 15, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(px + 36 + i * 9, py + 58); ctx.quadraticCurveTo(px + 36 + i * 13, py + 40, px + 36 + i * 7, py + 24); ctx.stroke();
    }
  }
}

export function drawBoard(ctx, state, time) {
  // Board frame with a wooden lip.
  ctx.fillStyle = '#4a3421';
  roundRect(ctx, BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16, 14); ctx.fill();
  ctx.fillStyle = '#5d422a';
  roundRect(ctx, BOARD_X - 4, BOARD_Y - 4, COLS * TILE + 8, ROWS * TILE + 8, 10); ctx.fill();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrainTile(ctx, x, y, time);
  // Crop damage tint as the harvest HP falls.
  const hurtFrac = 1 - state.gardenHp / state.gardenMaxHp;
  if (hurtFrac > 0.15) {
    ctx.fillStyle = 'rgba(60,30,10,' + (hurtFrac * 0.45) + ')';
    ctx.fillRect(BOARD_X, BOARD_Y, 2 * TILE, ROWS * TILE);
  }
  // Grid lines.
  ctx.strokeStyle = 'rgba(10,20,30,0.45)'; ctx.lineWidth = 1.5;
  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath(); ctx.moveTo(BOARD_X + x * TILE, BOARD_Y); ctx.lineTo(BOARD_X + x * TILE, BOARD_Y + ROWS * TILE); ctx.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath(); ctx.moveTo(BOARD_X, BOARD_Y + y * TILE); ctx.lineTo(BOARD_X + COLS * TILE, BOARD_Y + y * TILE); ctx.stroke();
  }
  label(ctx, 'HARVEST', BOARD_X + TILE, BOARD_Y - 22, 15, '#ffd94d', 'center', 800);
  label(ctx, 'PESTS ENTER →', BOARD_X + COLS * TILE - 4, BOARD_Y - 22, 13, '#ff9d9d', 'right', 700);
}

export function drawHighlights(ctx, state, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 0.006);
  // Attack band first (soft red), then move tiles (blue) on top.
  for (const t of state.attackBand) {
    ctx.fillStyle = 'rgba(255,70,60,' + (0.34 + 0.10 * pulse) + ')';
    ctx.fillRect(BOARD_X + t.x * TILE + 2, BOARD_Y + t.y * TILE + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = 'rgba(255,130,110,0.85)'; ctx.lineWidth = 2;
    ctx.strokeRect(BOARD_X + t.x * TILE + 3, BOARD_Y + t.y * TILE + 3, TILE - 6, TILE - 6);
  }
  for (const k of state.moveTiles.keys()) {
    const [x, y] = k.split(',').map(Number);
    ctx.fillStyle = 'rgba(64,156,255,' + (0.38 + 0.14 * pulse) + ')';
    ctx.fillRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = 'rgba(160,210,255,0.9)'; ctx.lineWidth = 2;
    ctx.strokeRect(BOARD_X + x * TILE + 3, BOARD_Y + y * TILE + 3, TILE - 6, TILE - 6);
    ctx.fillStyle = '#dff1ff';
    ctx.beginPath(); ctx.arc(BOARD_X + x * TILE + TILE / 2, BOARD_Y + y * TILE + TILE / 2, 5, 0, 6.29); ctx.fill();
  }
  // Red attack-band borders redrawn over the blue, so a tile that is both
  // reachable and in range still reads as dangerous.
  for (const t of state.attackBand) {
    ctx.strokeStyle = 'rgba(255,80,60,0.95)'; ctx.lineWidth = 3;
    ctx.strokeRect(BOARD_X + t.x * TILE + 4, BOARD_Y + t.y * TILE + 4, TILE - 8, TILE - 8);
  }
  // Attackable pests get a bold red frame and crosshair corners.
  for (const pest of state.attackable) {
    const px = BOARD_X + pest.x * TILE, py = BOARD_Y + pest.y * TILE;
    ctx.fillStyle = 'rgba(255,45,35,' + (0.30 + 0.15 * pulse) + ')';
    ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = '#ff5040'; ctx.lineWidth = 4;
    const c = 14;
    for (const [cx, cy, sx, sy] of [[px + 4, py + 4, 1, 1], [px + TILE - 4, py + 4, -1, 1], [px + 4, py + TILE - 4, 1, -1], [px + TILE - 4, py + TILE - 4, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(cx + sx * c, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * c); ctx.stroke();
    }
  }
  // Hovered tile outline.
  if (state.hover && state.phase === 'player') {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.strokeRect(BOARD_X + state.hover.x * TILE + 2, BOARD_Y + state.hover.y * TILE + 2, TILE - 4, TILE - 4);
  }
  // Selected unit ring.
  if (state.selected && state.selected.hp > 0) {
    const { px, py } = tileCenter(state.selected.x, state.selected.y);
    ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(px, py + 26, 26, 10, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffe14d';
    const bobY = py - 44 + Math.sin(time * 0.008) * 4;
    ctx.beginPath(); ctx.moveTo(px - 9, bobY); ctx.lineTo(px + 9, bobY); ctx.lineTo(px, bobY + 13); ctx.closePath(); ctx.fill();
  }
  // Active pest ring during the enemy phase, plus its planned path dots.
  if (state.activePest && state.activePest.hp > 0) {
    const { px, py } = tileCenter(state.activePest.x, state.activePest.y);
    ctx.strokeStyle = '#ff5040'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(px, py + 26, 26, 10, 0, 0, 6.29); ctx.stroke();
  }
  for (const t of state.pathDots) {
    const { px, py } = tileCenter(t.x, t.y);
    ctx.fillStyle = 'rgba(255,90,70,0.95)';
    ctx.beginPath(); ctx.arc(px, py, 7, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(px, py, 3, 0, 6.29); ctx.fill();
  }
}

function shadow(ctx, px, py, w) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(px, py + 27, w, 8, 0, 0, 6.29); ctx.fill();
}

function drawFarmer(ctx, px, py, c) {
  ctx.fillStyle = '#2456a6'; // overalls
  roundRect(ctx, px - 13, py - 2, 26, 30, 7); ctx.fill();
  ctx.fillStyle = c.color; // shirt arms
  roundRect(ctx, px - 21, py - 6, 9, 24, 4); ctx.fill();
  roundRect(ctx, px + 12, py - 6, 9, 24, 4); ctx.fill();
  ctx.fillStyle = '#f2c094'; // head
  ctx.beginPath(); ctx.arc(px, py - 16, 12, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e8b93e'; // straw hat
  ctx.beginPath(); ctx.ellipse(px, py - 24, 19, 6, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(px, py - 28, 11, 7, 0, Math.PI, 6.29); ctx.fill();
  ctx.fillStyle = '#333'; // eyes + beard
  ctx.beginPath(); ctx.arc(px - 4, py - 16, 1.8, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 4, py - 16, 1.8, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath(); ctx.ellipse(px, py - 7, 8, 5, 0, 0, Math.PI); ctx.fill();
  // Pitchfork held high on the right.
  ctx.strokeStyle = '#a9743f'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(px + 20, py + 22); ctx.lineTo(px + 24, py - 26); ctx.stroke();
  ctx.strokeStyle = '#cfd8e3'; ctx.lineWidth = 3;
  for (const off of [-6, 0, 6]) {
    ctx.beginPath(); ctx.moveTo(px + 24 + off, py - 26); ctx.lineTo(px + 24 + off, py - 40); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(px + 18, py - 26); ctx.lineTo(px + 30, py - 26); ctx.stroke();
}

function drawScarecrow(ctx, px, py, c) {
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 5; // post + crossbar
  ctx.beginPath(); ctx.moveTo(px, py - 14); ctx.lineTo(px, py + 28); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px - 26, py - 8); ctx.lineTo(px + 26, py - 14); ctx.stroke();
  ctx.fillStyle = '#b3543f'; // patched coat
  ctx.beginPath();
  ctx.moveTo(px - 15, py - 12); ctx.lineTo(px + 15, py - 12);
  ctx.lineTo(px + 19, py + 20); ctx.lineTo(px - 19, py + 20);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8f3f2d';
  ctx.fillRect(px - 12, py + 4, 10, 10);
  ctx.strokeStyle = '#e8b93e'; ctx.lineWidth = 3; // straw hands
  for (const sx of [-26, 26]) {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(px + sx, py - 11); ctx.lineTo(px + sx + Math.sign(sx) * 7, py - 11 + i * 6); ctx.stroke();
    }
  }
  ctx.fillStyle = '#f0d9a8'; // sack head
  ctx.beginPath(); ctx.arc(px, py - 24, 12, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#333'; // stitched face
  ctx.beginPath(); ctx.arc(px - 4, py - 26, 2, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 4, py - 26, 2, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(px - 5, py - 18); ctx.lineTo(px + 5, py - 18); ctx.stroke();
  ctx.fillStyle = c.color; // floppy hat
  ctx.beginPath(); ctx.ellipse(px, py - 33, 18, 5.5, -0.08, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.moveTo(px - 10, py - 33); ctx.quadraticCurveTo(px, py - 48, px + 12, py - 34); ctx.closePath(); ctx.fill();
  // A crow friend on the crossbar.
  ctx.fillStyle = '#22263a';
  ctx.beginPath(); ctx.ellipse(px + 21, py - 20, 7, 5, -0.3, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 27, py - 24, 3.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e8b93e';
  ctx.beginPath(); ctx.moveTo(px + 30, py - 24); ctx.lineTo(px + 35, py - 22); ctx.lineTo(px + 30, py - 21); ctx.closePath(); ctx.fill();
}

function drawLanternKeeper(ctx, px, py, c, time) {
  const glow = ctx.createRadialGradient(px + 20, py - 8, 2, px + 20, py - 8, 46);
  glow.addColorStop(0, 'rgba(255,190,80,0.55)');
  glow.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(px + 20, py - 8, 46, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5b3a8c'; // hooded robe
  ctx.beginPath();
  ctx.moveTo(px - 16, py + 28); ctx.quadraticCurveTo(px - 18, py - 16, px, py - 30);
  ctx.quadraticCurveTo(px + 18, py - 16, px + 16, py + 28);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c094'; // face in the hood
  ctx.beginPath(); ctx.arc(px, py - 16, 10, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#333';
  ctx.beginPath(); ctx.arc(px - 3.5, py - 16, 1.7, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 3.5, py - 16, 1.7, 0, 6.29); ctx.fill();
  ctx.strokeStyle = c.color; ctx.lineWidth = 4; // sash
  ctx.beginPath(); ctx.moveTo(px - 13, py + 8); ctx.lineTo(px + 13, py + 16); ctx.stroke();
  // The lantern itself, swinging gently.
  const swing = Math.sin(time * 0.004 + px) * 3;
  ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(px + 14, py - 2); ctx.lineTo(px + 20 + swing, py - 16); ctx.stroke();
  ctx.fillStyle = '#3a2c1c';
  roundRect(ctx, px + 12 + swing, py - 16, 16, 20, 3); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, px + 15 + swing, py - 13, 10, 14, 2); ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.ellipse(px + 20 + swing, py - 6, 3.5, 5.5, 0, 0, 6.29); ctx.fill();
}

function drawDog(ctx, px, py, c, time) {
  const wag = Math.sin(time * 0.02 + px) * 6;
  ctx.strokeStyle = c.dark; ctx.lineWidth = 5; // tail
  ctx.beginPath(); ctx.moveTo(px - 20, py + 8); ctx.quadraticCurveTo(px - 32, py - 2 + wag, px - 30, py - 14 + wag); ctx.stroke();
  ctx.fillStyle = c.color; // body
  ctx.beginPath(); ctx.ellipse(px - 2, py + 10, 23, 14, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff1e6'; // chest patch
  ctx.beginPath(); ctx.ellipse(px + 12, py + 14, 10, 9, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = c.dark; // legs
  for (const lx of [-16, -6, 8, 17]) ctx.fillRect(px + lx - 3, py + 18, 7, 12);
  ctx.fillStyle = c.color; // head
  ctx.beginPath(); ctx.arc(px + 20, py - 4, 13, 0, 6.29); ctx.fill();
  ctx.fillStyle = c.dark; // floppy ear
  ctx.beginPath(); ctx.ellipse(px + 13, py - 8, 6, 11, 0.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff1e6'; // muzzle
  ctx.beginPath(); ctx.ellipse(px + 30, py + 1, 8, 6, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(px + 36, py - 1, 3, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 23, py - 7, 2.2, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 5; // red collar
  ctx.beginPath(); ctx.moveTo(px + 10, py + 6); ctx.lineTo(px + 18, py + 12); ctx.stroke();
}

function drawCaterpillar(ctx, px, py, c) {
  for (let i = 4; i >= 0; i--) {
    const sx = px - 22 + i * 11, sy = py + 14 - Math.sin(i * 1.2) * 4;
    ctx.fillStyle = i % 2 ? c.color : '#93d96b';
    ctx.beginPath(); ctx.arc(sx, sy, 11 - (i === 0 ? 2 : 0), 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(sx - 3, sy - 4, 3.5, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#2d4a1e'; // feet
  for (let i = 0; i < 5; i++) ctx.fillRect(px - 26 + i * 11, py + 23, 6, 6);
  const hx = px + 24, hy = py + 6; // head
  ctx.fillStyle = '#a8e063';
  ctx.beginPath(); ctx.arc(hx, hy, 12, 0, 6.29); ctx.fill();
  ctx.strokeStyle = c.dark; ctx.lineWidth = 2.5; // antennae
  ctx.beginPath(); ctx.moveTo(hx - 4, hy - 10); ctx.quadraticCurveTo(hx - 8, hy - 22, hx - 13, hy - 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hx + 5, hy - 10); ctx.quadraticCurveTo(hx + 6, hy - 22, hx + 12, hy - 25); ctx.stroke();
  ctx.fillStyle = '#e74c3c';
  ctx.beginPath(); ctx.arc(hx - 13, hy - 24, 3.5, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(hx + 12, hy - 25, 3.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#222'; // hungry eyes + mouth
  ctx.beginPath(); ctx.arc(hx - 4, hy - 2, 2.2, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(hx + 5, hy - 2, 2.2, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx + 1, hy + 6, 5, 3.5, 0, 0, 6.29); ctx.fill();
}

function drawGrasshopper(ctx, px, py, c) {
  ctx.strokeStyle = c.dark; ctx.lineWidth = 5; // giant back leg
  ctx.beginPath(); ctx.moveTo(px - 6, py + 8); ctx.lineTo(px - 24, py - 12); ctx.lineTo(px - 26, py + 24); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(px + 12, py + 14); ctx.lineTo(px + 20, py + 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px - 2, py + 16); ctx.lineTo(px - 4, py + 27); ctx.stroke();
  ctx.fillStyle = c.color; // long body, nose up
  ctx.beginPath(); ctx.ellipse(px, py + 2, 26, 12, -0.35, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; // wing sheen
  ctx.beginPath(); ctx.ellipse(px - 6, py - 4, 18, 6, -0.35, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#c4e88a'; // head
  ctx.beginPath(); ctx.arc(px + 22, py - 10, 10, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(px + 25, py - 13, 3, 0, 6.29); ctx.fill();
  ctx.strokeStyle = c.dark; ctx.lineWidth = 2.5; // antennae sweeping back
  ctx.beginPath(); ctx.moveTo(px + 20, py - 19); ctx.quadraticCurveTo(px + 2, py - 34, px - 16, py - 32); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px + 26, py - 18); ctx.quadraticCurveTo(px + 14, py - 36, px - 2, py - 38); ctx.stroke();
}

function drawRat(ctx, px, py, c) {
  ctx.strokeStyle = '#d9a0a8'; ctx.lineWidth = 4; // long pink tail
  ctx.beginPath(); ctx.moveTo(px - 20, py + 16); ctx.quadraticCurveTo(px - 38, py + 22, px - 34, py + 4); ctx.stroke();
  ctx.fillStyle = c.color; // body
  ctx.beginPath(); ctx.ellipse(px - 2, py + 10, 24, 15, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#cfc4d8'; // belly
  ctx.beginPath(); ctx.ellipse(px + 2, py + 16, 16, 9, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = c.dark; // feet
  ctx.fillRect(px - 18, py + 22, 10, 6);
  ctx.fillRect(px + 8, py + 22, 10, 6);
  ctx.fillStyle = c.color; // pointy head
  ctx.beginPath();
  ctx.moveTo(px + 12, py - 6); ctx.lineTo(px + 36, py + 6); ctx.lineTo(px + 12, py + 16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b4bc'; // ears
  ctx.beginPath(); ctx.arc(px + 12, py - 10, 7, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 22, py - 8, 6, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f2d0d6';
  ctx.beginPath(); ctx.arc(px + 12, py - 10, 3.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#c0392b'; // red eye + nose
  ctx.beginPath(); ctx.arc(px + 22, py + 2, 2.6, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 35, py + 6, 3, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff'; // buck teeth
  ctx.fillRect(px + 30, py + 10, 5, 7);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5; // whiskers
  for (const dy of [-3, 0, 3]) {
    ctx.beginPath(); ctx.moveTo(px + 32, py + 6 + dy); ctx.lineTo(px + 44, py + 3 + dy * 2); ctx.stroke();
  }
}

function drawBat(ctx, px, py, c, time) {
  const flap = Math.sin(time * 0.02 + px * 0.1) * 10;
  ctx.fillStyle = c.dark; // scalloped wings
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + s * 22, py - 20 - flap, px + s * 36, py - 8 - flap);
    ctx.quadraticCurveTo(px + s * 28, py + 2, px + s * 24, py - 4);
    ctx.quadraticCurveTo(px + s * 18, py + 8, px + s * 12, py + 2);
    ctx.quadraticCurveTo(px + s * 6, py + 10, px, py + 6);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = c.color; // round body
  ctx.beginPath(); ctx.ellipse(px, py + 4, 13, 15, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#b8aef0';
  ctx.beginPath(); ctx.ellipse(px, py + 10, 8, 9, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = c.color; // ears
  ctx.beginPath(); ctx.moveTo(px - 10, py - 8); ctx.lineTo(px - 13, py - 22); ctx.lineTo(px - 3, py - 13); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(px + 10, py - 8); ctx.lineTo(px + 13, py - 22); ctx.lineTo(px + 3, py - 13); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd94d'; // glowing eyes
  ctx.beginPath(); ctx.arc(px - 4.5, py - 4, 2.6, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 4.5, py - 4, 2.6, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff'; // fangs
  ctx.beginPath(); ctx.moveTo(px - 5, py + 3); ctx.lineTo(px - 2, py + 3); ctx.lineTo(px - 3.5, py + 9); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(px + 2, py + 3); ctx.lineTo(px + 5, py + 3); ctx.lineTo(px + 3.5, py + 9); ctx.closePath(); ctx.fill();
}

function drawBoar(ctx, px, py, c) {
  ctx.fillStyle = c.dark; // legs
  for (const lx of [-20, -8, 12, 22]) ctx.fillRect(px + lx - 4, py + 16, 9, 14);
  ctx.fillStyle = c.color; // huge body
  ctx.beginPath(); ctx.ellipse(px, py + 2, 32, 22, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#6d4426'; // bristly ridge
  for (let i = 0; i < 7; i++) {
    const bx = px - 26 + i * 8;
    ctx.beginPath(); ctx.moveTo(bx, py - 16); ctx.lineTo(bx + 4, py - 28); ctx.lineTo(bx + 8, py - 15); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#a06a42'; // head + snout
  ctx.beginPath(); ctx.ellipse(px + 26, py + 4, 16, 14, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#d9a0a8';
  ctx.beginPath(); ctx.ellipse(px + 39, py + 8, 8, 7, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#8c5560';
  ctx.beginPath(); ctx.arc(px + 37, py + 6, 2, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 42, py + 6, 2, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff8e6'; // tusks curving up
  ctx.beginPath(); ctx.moveTo(px + 30, py + 14); ctx.quadraticCurveTo(px + 40, py + 12, px + 42, py - 2); ctx.quadraticCurveTo(px + 34, py + 6, px + 26, py + 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c0392b'; // furious eye
  ctx.beginPath(); ctx.arc(px + 24, py - 4, 3.2, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 3.5; // angry brow
  ctx.beginPath(); ctx.moveTo(px + 16, py - 12); ctx.lineTo(px + 30, py - 7); ctx.stroke();
  ctx.fillStyle = c.dark; // ear
  ctx.beginPath(); ctx.moveTo(px + 12, py - 12); ctx.lineTo(px + 8, py - 24); ctx.lineTo(px + 20, py - 16); ctx.closePath(); ctx.fill();
}

const PAINTERS = {
  farmer: drawFarmer, scarecrow: drawScarecrow, lantern: drawLanternKeeper, dog: drawDog,
  caterpillar: drawCaterpillar, grasshopper: drawGrasshopper, rat: drawRat, bat: drawBat, boar: drawBoar,
};

export function unitColors(unit) {
  return unit.side === 'ally' ? DEFENDERS[unit.kind] : PESTS[unit.kind];
}

// Draw one unit at pixel position (px,py = tile centre) with HP bar and
// status pips. `dimmed` greys out a defender who has finished acting.
export function drawUnit(ctx, unit, px, py, time, opts = {}) {
  const c = unitColors(unit);
  const bob = unit.flying ? Math.sin(time * 0.006 + unit.bobSeed) * 5 - 8 : Math.sin(time * 0.004 + unit.bobSeed) * 1.6;
  const scale = unit.boss ? 1.12 : 1;
  shadow(ctx, px, py, unit.boss ? 34 : 24);
  ctx.save();
  ctx.translate(px, py + bob);
  ctx.scale(scale, scale);
  if (opts.dimmed) ctx.globalAlpha = 0.55;
  PAINTERS[unit.kind](ctx, 0, 0, c, time);
  ctx.restore();
  if (unit.flash > 0) {
    ctx.globalAlpha = Math.min(0.75, unit.flash);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(px, py + bob, 30 * scale, 0, 6.29); ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (opts.noBar) return;
  // HP bar with numbers, readable at thumbnail size.
  const w = unit.boss ? 64 : 52, bx = px - w / 2, by = py - 52 + (unit.flying ? -8 : 0);
  ctx.fillStyle = 'rgba(8,12,24,0.85)';
  roundRect(ctx, bx - 2, by - 2, w + 4, 15, 5); ctx.fill();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = unit.side === 'ally' ? '#3ddc84' : '#ff5040';
  if (frac < 0.35) ctx.fillStyle = '#ffb020';
  if (frac > 0) { roundRect(ctx, bx, by, w * frac, 11, 4); ctx.fill(); }
  label(ctx, unit.hp + '/' + unit.maxHp, px, by + 6, 11, '#ffffff', 'center', 800);
  // Acted pips for defenders: boot = can still move, sword = can still hit.
  if (unit.side === 'ally' && opts.showPips) {
    label(ctx, unit.moved ? '·' : '➤', px - 14, by + 24, 13, unit.moved ? '#5a6a80' : '#6fc3ff', 'center', 800);
    label(ctx, unit.attacked ? '·' : '✦', px + 14, by + 24, 13, unit.attacked ? '#5a6a80' : '#ff9d5c', 'center', 800);
  }
  if (unit.level > 1) label(ctx, 'Lv' + unit.level, px + w / 2 + 4, by + 6, 11, '#ffd94d', 'left', 800);
}

export function drawEffects(ctx, state, time) {
  for (const fx of state.effects) {
    const t = fx.age / fx.life;
    if (fx.kind === 'ring') {
      const r = 14 + t * fx.radius;
      ctx.fillStyle = 'rgba(255,150,50,' + (0.30 * (1 - t)) + ')';
      ctx.beginPath(); ctx.arc(fx.px, fx.py, r, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(255,' + Math.round(200 - t * 80) + ',70,' + (1 - t * 0.7) + ')';
      ctx.lineWidth = 10 - t * 5;
      ctx.beginPath(); ctx.arc(fx.px, fx.py, r, 0, 6.29); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,190,' + (0.9 - t * 0.6) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(fx.px, fx.py, r * 0.72, 0, 6.29); ctx.stroke();
    } else if (fx.kind === 'slash') {
      ctx.strokeStyle = 'rgba(255,255,255,' + (1 - t) + ')';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(fx.px - 24 + t * 10, fx.py - 26);
      ctx.lineTo(fx.px + 20, fx.py + 22 - t * 8);
      ctx.stroke();
    } else if (fx.kind === 'burst') {
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * 6.28 + fx.seed;
        const dist = t * 44;
        ctx.fillStyle = 'rgba(255,' + (140 + (i % 3) * 40) + ',50,' + (1 - t) + ')';
        ctx.beginPath();
        ctx.arc(fx.px + Math.cos(ang) * dist, fx.py + Math.sin(ang) * dist - t * 14, 5 - t * 3, 0, 6.29);
        ctx.fill();
      }
    } else if (fx.kind === 'heal') {
      ctx.fillStyle = 'rgba(90,255,160,' + (1 - t) + ')';
      label(ctx, '+', fx.px - 14 + (fx.seed % 28), fx.py - t * 40, 22, ctx.fillStyle, 'center', 800);
    }
  }
  // Floating damage / coin numbers with a dark outline.
  for (const f of state.floaters) {
    const t = f.age / f.life;
    ctx.globalAlpha = 1 - t * t;
    ctx.font = '800 ' + f.size + 'px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,10,20,0.9)';
    const fy = f.py - t * 46;
    ctx.strokeText(f.text, f.px, fy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.px, fy);
    ctx.globalAlpha = 1;
  }
}
