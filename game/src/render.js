// All canvas drawing for The Gilded Vault. One job: turn game state into the
// picture — room, vision cones, cameras, loot, thief, guards, HUD alarm meter
// and the title / caught / getaway overlays. Safe cover, danger and loot each
// read at a glance: cover is brown-green, danger is yellow/red cones, loot glows cyan.
import { COLORS, FLOOR_TOP, HUD_H, VIEW_H, VIEW_W, clamp } from './config.js';
import { coneRayEnd } from './vision.js';

export function drawGame(ctx, state) {
  drawRoom(ctx, state);
  drawLoot(ctx, state);
  drawExit(ctx, state);
  drawCones(ctx, state);
  drawSmokes(ctx, state);
  drawGuards(ctx, state);
  drawCameras(ctx, state);
  drawPlayer(ctx, state);
  drawNoisePing(ctx, state);
  drawHud(ctx, state);
  drawOverlay(ctx, state);
}

function drawRoom(ctx, state) {
  ctx.fillStyle = '#0a0a12';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Checkerboard marble floor.
  const tile = 64;
  for (let y = FLOOR_TOP; y < VIEW_H; y += tile) {
    for (let x = 0; x < VIEW_W; x += tile) {
      const even = ((x / tile + y / tile) % 2 + 2) % 2 === 0;
      ctx.fillStyle = even ? COLORS.floorA : COLORS.floorB;
      ctx.fillRect(x, y, tile, tile);
    }
  }
  // A thin gold inlay line down the middle of the floor, for style.
  ctx.fillStyle = 'rgba(201, 162, 39, 0.25)';
  ctx.fillRect(VIEW_W / 2 - 1, FLOOR_TOP, 2, VIEW_H - FLOOR_TOP);
  for (const w of state.level.walls) {
    ctx.fillStyle = COLORS.wall;
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle = COLORS.wallTrim;
    ctx.fillRect(w.x, w.y, w.w, 3);
  }
  for (const c of state.level.cover) {
    if (c.kind === 'crate') {
      ctx.fillStyle = COLORS.coverCrate;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.strokeStyle = '#3d2716';
      ctx.lineWidth = 2;
      ctx.strokeRect(c.x + 2, c.y + 2, c.w - 4, c.h - 4);
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(c.x + c.w, c.y + c.h);
      ctx.moveTo(c.x + c.w, c.y);
      ctx.lineTo(c.x, c.y + c.h);
      ctx.stroke();
    } else if (c.kind === 'plinth') {
      ctx.fillStyle = COLORS.coverPlinth;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.fillStyle = '#b8b0a2';
      ctx.fillRect(c.x, c.y, c.w, 6);
    } else {
      ctx.fillStyle = COLORS.coverPlant;
      ctx.beginPath();
      ctx.arc(c.x + c.w / 2, c.y + c.h / 2, c.w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3f7d4e';
      ctx.beginPath();
      ctx.arc(c.x + c.w / 2 - 8, c.y + c.h / 2 - 8, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('COVER', c.x + c.w / 2, c.y + c.h / 2 + 4);
  }
  // Coins on the floor.
  for (const coin of state.level.coins) {
    if (coin.taken) continue;
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.arc(coin.x, coin.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6d00';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText('¢', coin.x, coin.y + 3);
  }
  // Side loot: paintings and gold.
  for (const item of state.level.sideLoot) {
    if (item.taken) continue;
    if (item.kind === 'painting') {
      ctx.fillStyle = '#7a5c2e';
      ctx.fillRect(item.x - 16, item.y - 12, 32, 24);
      ctx.fillStyle = '#4d8fd1';
      ctx.fillRect(item.x - 12, item.y - 8, 24, 16);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText('$', item.x, item.y + 3);
    } else {
      ctx.fillStyle = '#ffd94a';
      ctx.fillRect(item.x - 12, item.y - 6, 24, 12);
      ctx.fillStyle = '#b8860b';
      ctx.fillRect(item.x - 12, item.y + 2, 24, 4);
    }
  }
}

function drawLoot(ctx, state) {
  const loot = state.level.loot;
  if (state.hasDiamond) return;
  const cx = loot.x;
  const cy = loot.y;
  const pulse = 1 + Math.sin(state.time * 4) * 0.12;
  // Display case.
  ctx.strokeStyle = 'rgba(95, 242, 255, 0.8)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 34, cy - 26, 68, 52);
  ctx.fillStyle = 'rgba(95, 242, 255, 0.08)';
  ctx.fillRect(cx - 34, cy - 26, 68, 52);
  // The diamond itself.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = COLORS.loot;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(14, 0);
  ctx.lineTo(0, 18);
  ctx.lineTo(-14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(7, 0);
  ctx.lineTo(0, 6);
  ctx.lineTo(-7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#bff6ff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('◆ ' + loot.label, cx, cy - 36);
}

function drawExit(ctx, state) {
  const e = state.level.exit;
  const open = state.hasDiamond;
  ctx.fillStyle = open ? '#1d7a2e' : '#234d2a';
  ctx.fillRect(e.x, e.y, e.w, e.h);
  ctx.strokeStyle = open ? COLORS.exit : '#2f6b3a';
  ctx.lineWidth = 3;
  ctx.strokeRect(e.x, e.y, e.w, e.h);
  ctx.fillStyle = open ? '#a9f5b5' : '#7fc98d';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(open ? 'EXIT OPEN' : 'EXIT LOCKED', e.x + e.w / 2, e.y + e.h / 2 + 5);
  if (open) {
    ctx.fillStyle = 'rgba(57, 211, 83, 0.25)';
    ctx.fillRect(e.x - 8, e.y - 8, e.w + 16, e.h + 16);
  }
}

function drawCone(ctx, x, y, facing, range, halfAngle, blockers, fill, edge) {
  const steps = 24;
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let i = 0; i <= steps; i++) {
    const a = facing - halfAngle + (2 * halfAngle * i) / steps;
    const end = coneRayEnd(x, y, a, range, blockers);
    ctx.lineTo(end.x, end.y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawCones(ctx, state) {
  const blockers = [...state.level.walls, ...state.level.cover];
  for (const c of state.cameras) {
    if (c.disabledLeft > 0) continue;
    drawCone(ctx, c.x, c.y, c.angle, c.range, c.halfAngle, blockers, COLORS.camCone, COLORS.camConeEdge);
  }
  for (const g of state.guards) {
    const hot = g.suspicion > 0.35;
    drawCone(
      ctx, g.x, g.y, g.facing, 185, 0.62, blockers,
      hot ? 'rgba(255, 120, 40, 0.28)' : COLORS.guardCone,
      hot ? 'rgba(255, 120, 40, 0.7)' : COLORS.guardConeEdge,
    );
  }
}

function drawSmokes(ctx, state) {
  for (const s of state.smokes) {
    ctx.fillStyle = `rgba(200, 200, 210, ${0.45 * Math.min(1, s.left)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,120,135,0.6)';
    ctx.beginPath();
    ctx.arc(s.x - 20, s.y + 10, s.radius * 0.5, 0, Math.PI * 2);
    ctx.arc(s.x + 22, s.y - 12, s.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGuards(ctx, state) {
  for (const g of state.guards) {
    // Body.
    ctx.fillStyle = COLORS.guard;
    ctx.beginPath();
    ctx.arc(g.x, g.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f1f6e';
    ctx.beginPath();
    ctx.arc(g.x, g.y, 7, 0, Math.PI * 2);
    ctx.fill();
    // Facing tick.
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x + Math.cos(g.facing) * 18, g.y + Math.sin(g.facing) * 18);
    ctx.stroke();
    // Suspicion / state mark.
    if (g.suspicion > 0.7) {
      drawMark(ctx, g.x, g.y - 26, '!', '#ff4040');
    } else if (g.suspicion > 0.35) {
      drawMark(ctx, g.x, g.y - 26, '?', '#ffb020');
    }
    // Suspicion bar.
    if (g.suspicion > 0.05) {
      ctx.fillStyle = '#111';
      ctx.fillRect(g.x - 14, g.y - 40, 28, 5);
      ctx.fillStyle = g.suspicion > 0.7 ? '#ff4040' : '#ffb020';
      ctx.fillRect(g.x - 14, g.y - 40, 28 * clamp(g.suspicion, 0, 1), 5);
    }
  }
}

function drawMark(ctx, x, y, text, color) {
  ctx.fillStyle = color;
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}

function drawCameras(ctx, state) {
  for (const c of state.cameras) {
    const disabled = c.disabledLeft > 0;
    ctx.fillStyle = disabled ? '#555' : '#c0392b';
    ctx.fillRect(c.x - 12, c.y - 8, 24, 12);
    ctx.fillStyle = disabled ? '#888' : '#ff5040';
    ctx.beginPath();
    ctx.arc(c.x, c.y + 8, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ddd';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(disabled ? 'CAM OFF' : 'CAM', c.x, c.y - 12);
  }
}

function drawPlayer(ctx, state) {
  const p = state.player;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 10, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hooded thief: cloak + hood.
  ctx.fillStyle = '#3b2d5e';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 14);
  ctx.lineTo(p.x + 12, p.y + 10);
  ctx.lineTo(p.x - 12, p.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 4, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.fillRect(p.x - 5, p.y - 6, 10, 3);
  if (state.hasDiamond) {
    ctx.fillStyle = COLORS.loot;
    ctx.beginPath();
    ctx.moveTo(p.x + 14, p.y + 12);
    ctx.lineTo(p.x + 20, p.y + 18);
    ctx.lineTo(p.x + 14, p.y + 24);
    ctx.lineTo(p.x + 8, p.y + 18);
    ctx.closePath();
    ctx.fill();
  }
}

function drawNoisePing(ctx, state) {
  const n = state.noisePing;
  if (!n) return;
  ctx.strokeStyle = `rgba(255, 217, 74, ${Math.min(1, n.left)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(n.x, n.y, 10 + (1.2 - n.left) * 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CLINK!', n.x, n.y - 16);
}

function drawHud(ctx, state) {
  ctx.fillStyle = '#101018';
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.fillStyle = COLORS.wallTrim;
  ctx.fillRect(0, HUD_H - 3, VIEW_W, 3);
  ctx.fillStyle = '#f5d76e';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('◆ THE GILDED VAULT', 16, 28);
  ctx.fillStyle = '#aaa';
  ctx.font = '13px sans-serif';
  ctx.fillText(state.level.name + '  •  ' + state.timeText, 16, 50);

  // Alarm meter — the big one, centre of the HUD.
  const ax = 470;
  const aw = 340;
  ctx.fillStyle = '#eee';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ALARM', ax, 24);
  ctx.fillStyle = '#222';
  ctx.fillRect(ax + 70, 12, aw, 18);
  const alarmColor = state.alarm < 40 ? COLORS.alarmLow : state.alarm < 75 ? COLORS.alarmMid : COLORS.alarmHigh;
  ctx.fillStyle = alarmColor;
  ctx.fillRect(ax + 70, 12, aw * clamp(state.alarm / 100, 0, 1), 18);
  ctx.strokeStyle = '#888';
  ctx.lineWidth = 1;
  ctx.strokeRect(ax + 70, 12, aw, 18);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(Math.round(state.alarm) + '%', ax + 70 + aw + 8, 26);
  ctx.fillStyle = state.hottest > 0.35 ? '#ff8080' : '#8a8a9a';
  ctx.font = '12px sans-serif';
  ctx.fillText(state.hottest > 0.7 ? 'SPOTTED — RUN!' : state.hottest > 0.35 ? 'Suspicious eyes on you…' : 'Unseen. Stay in the dark.', ax, 48);

  // Loot + tools, right side.
  ctx.fillStyle = '#bff6ff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('LOOT $' + state.score, 1264, 26);
  ctx.fillStyle = '#ddd';
  ctx.font = '13px sans-serif';
  ctx.fillText('1 Noise ×' + state.tools.noise + '   2 EMP ×' + state.tools.emp + '   3 Smoke ×' + state.tools.smoke, 1264, 48);

  // Toast message, pinned to the bottom so it never covers the action.
  if (state.toast && state.toastLeft > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    const w = ctx.measureText(state.toast).width + 24;
    ctx.fillRect(VIEW_W / 2 - w / 2, VIEW_H - 38, w, 28);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.toast, VIEW_W / 2, VIEW_H - 19);
  }
}

function overlayBox(ctx, title, lines, titleColor) {
  ctx.fillStyle = 'rgba(5, 5, 12, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(16, 16, 24, 0.95)';
  ctx.fillRect(290, 170, 700, 360);
  ctx.strokeStyle = COLORS.wallTrim;
  ctx.lineWidth = 2;
  ctx.strokeRect(290, 170, 700, 360);
  ctx.fillStyle = titleColor;
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW_W / 2, 240);
  ctx.fillStyle = '#ddd';
  ctx.font = '17px sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 290 + i * 32));
}

function drawOverlay(ctx, state) {
  if (state.screen === 'title') {
    overlayBox(ctx, '◆ THE GILDED VAULT ◆', [
      'A midnight heist in three rooms. Steal the Sunspire Diamond,',
      'then slip out the exit before the alarm hits 100%.',
      '',
      'Move: WASD / arrows, or click where to walk.',
      'Tools: 1 Noise-maker (lure guards) • 2 EMP (blind cameras) • 3 Smoke.',
      'Hide behind crates, plinths and plants — they block every eye.',
      'Grab paintings and gold for extra loot. Coins restock noise-makers.',
      '',
      'Press ENTER or click to begin the heist.',
    ], '#f5d76e');
  } else if (state.screen === 'busted') {
    overlayBox(ctx, 'BUSTED!', [
      state.caughtBy === 'alarm' ? 'The alarm hit 100% — the vault sealed itself.' : 'A guard caught you in the open.',
      'Loot kept: $' + state.score + '   •   Room reached: ' + state.level.name,
      '',
      'Press ENTER to try the room again.',
    ], '#ff4040');
  } else if (state.screen === 'levelclear') {
    overlayBox(ctx, 'ROOM CLEARED!', [
      'Diamond secured. Loot this room: $' + state.roomScore,
      'Total loot so far: $' + state.score,
      '',
      'Press ENTER for the next room.',
    ], '#39d353');
  } else if (state.screen === 'win') {
    overlayBox(ctx, 'CLEAN GETAWAY!', [
      'Every diamond stolen, every room crossed, alarm never beaten you.',
      'Final loot: $' + state.score + '   •   Time: ' + state.timeText,
      '',
      'Press ENTER to run the heist again.',
    ], '#39d353');
  } else if (state.screen === 'paused') {
    overlayBox(ctx, 'PAUSED', ['Press P to keep sneaking.'], '#f5d76e');
  }
}
