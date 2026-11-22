// The Gilded Vault — entry point. One job: own the game state, run the loop,
// move the thief, pick up loot, and switch screens (title / playing / busted /
// level clear / win). Guards, cameras, tools and drawing live in their own files.
import { createAudio } from './audio.js';
import { makeCamera, updateCameras } from './cameras.js';
import {
  FLOOR_TOP,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  VIEW_H,
  VIEW_W,
  clamp,
  dist,
} from './config.js';
import { updateGuards, hitsBlockers, makeGuard } from './guards.js';
import { createInput } from './input.js';
import { LEVELS, freshLevel } from './levels.js';
import { drawGame } from './render.js';
import { applyShot } from './shots.js';
import { freshTools, updateTools, useEmp, useNoiseMaker, useSmoke } from './tools.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const state = {
  levelIndex: 0,
  level: null,
  guards: [],
  cameras: [],
  player: { x: 0, y: 0 },
  tools: freshTools(),
  smokes: [],
  noisePing: null,
  empFlash: 0,
  alarm: 0,
  score: 0,
  roomScore: 0,
  hasDiamond: false,
  caughtBy: null,
  screen: 'title',
  time: 0,
  timeText: '0:00',
  hottest: 0,
  cameraSuspicion: 0,
  toast: null,
  toastLeft: 0,
  alarmTicked: false,
  frozen: false, // screenshot staging freezes the simulation; the render stays live
};

function loadLevel(index) {
  state.levelIndex = index;
  state.level = freshLevel(index);
  state.guards = state.level.guards.map((d, i) => makeGuard(d, i));
  state.cameras = state.level.cameras.map(makeCamera);
  state.player.x = state.level.playerStart.x;
  state.player.y = state.level.playerStart.y;
  state.smokes = [];
  state.noisePing = null;
  state.alarm = 0;
  state.hasDiamond = false;
  state.caughtBy = null;
  state.roomScore = 0;
  state.tools = freshTools();
  state.time = 0;
  state.hottest = 0;
  state.cameraSuspicion = 0;
  state.toast = state.level.briefing;
  state.toastLeft = 5;
  state.screen = 'playing';
}

function formatTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return m + ':' + String(s).padStart(2, '0');
}

function setToast(text, seconds = 4) {
  state.toast = text;
  state.toastLeft = seconds;
}

function movePlayer(dt) {
  const vec = input.moveVector();
  let dx = 0;
  let dy = 0;
  if (vec) {
    dx = vec.x;
    dy = vec.y;
    input.moveTarget = null;
  } else if (input.moveTarget) {
    const d = dist(state.player.x, state.player.y, input.moveTarget.x, input.moveTarget.y);
    if (d < 6) {
      input.moveTarget = null;
    } else {
      dx = (input.moveTarget.x - state.player.x) / d;
      dy = (input.moveTarget.y - state.player.y) / d;
    }
  }
  if (dx === 0 && dy === 0) return;
  const blockers = [...state.level.walls, ...state.level.cover];
  const step = PLAYER_SPEED * dt;
  const nx = state.player.x + dx * step;
  const ny = state.player.y + dy * step;
  const room = { x: 24, y: FLOOR_TOP, w: VIEW_W - 48, h: VIEW_H - FLOOR_TOP - 24 };
  const px = clamp(nx, room.x + PLAYER_RADIUS, room.x + room.w - PLAYER_RADIUS);
  const py = clamp(ny, room.y + PLAYER_RADIUS, room.y + room.h - PLAYER_RADIUS);
  if (!hitsBlockers(px, state.player.y, PLAYER_RADIUS, blockers)) state.player.x = px;
  if (!hitsBlockers(state.player.x, py, PLAYER_RADIUS, blockers)) state.player.y = py;
}

function collectPickups() {
  const p = state.player;
  for (const coin of state.level.coins) {
    if (!coin.taken && dist(p.x, p.y, coin.x, coin.y) < 24) {
      coin.taken = true;
      state.score += 25;
      state.roomScore += 25;
      if (state.tools.noise < 5) state.tools.noise += 1;
      audio.coin();
      setToast('Coin pocketed (+$25, +1 noise-maker).', 2.5);
    }
  }
  for (const item of state.level.sideLoot) {
    if (!item.taken && dist(p.x, p.y, item.x, item.y) < 28) {
      item.taken = true;
      state.score += 120;
      state.roomScore += 120;
      audio.pickup();
      setToast('Side loot grabbed (+$120).', 2.5);
    }
  }
  const loot = state.level.loot;
  if (!state.hasDiamond && dist(p.x, p.y, loot.x, loot.y) < 40) {
    state.hasDiamond = true;
    state.score += 500;
    state.roomScore += 500;
    audio.diamond();
    setToast('◆ SUNSPIRE DIAMOND SECURED — get to the exit!', 5);
    statusEl.textContent = 'Diamond secured. Head for the exit.';
  }
  const e = state.level.exit;
  if (
    state.hasDiamond &&
    p.x > e.x && p.x < e.x + e.w && p.y > e.y && p.y < e.y + e.h
  ) {
    if (state.levelIndex + 1 >= LEVELS.length) {
      state.screen = 'win';
      audio.win();
      statusEl.textContent = 'Clean getaway! You won the heist.';
    } else {
      state.screen = 'levelclear';
      audio.win();
      statusEl.textContent = 'Room cleared. Next room.';
    }
  }
}

function handlePressed(pressed) {
  for (const key of pressed) {
    audio.ensure();
    if (key === 'enter' || key === ' ') {
      if (state.screen === 'title') loadLevel(0);
      else if (state.screen === 'busted') loadLevel(state.levelIndex);
      else if (state.screen === 'levelclear') loadLevel(state.levelIndex + 1);
      else if (state.screen === 'win') { state.score = 0; loadLevel(0); }
    } else if (key === 'p' && (state.screen === 'playing' || state.screen === 'paused')) {
      state.screen = state.screen === 'playing' ? 'paused' : 'playing';
    } else if (key === 'm') {
      setToast(audio.toggleMute() ? 'Sound muted.' : 'Sound on.', 2);
    } else if (state.screen === 'playing') {
      if (key === '1') {
        const target = input.click ?? { x: state.player.x + 120, y: state.player.y };
        setToast(useNoiseMaker(state, target.x, target.y), 3);
        audio.tool();
        input.click = null;
      } else if (key === '2') {
        setToast(useEmp(state), 3);
        audio.tool();
      } else if (key === '3') {
        setToast(useSmoke(state), 3);
        audio.tool();
      }
    }
  }
  // A click on the title / end screens starts the game; in play it is a move target.
  if (input.click) {
    audio.ensure();
    if (state.screen === 'title') loadLevel(0);
    else if (state.screen === 'busted') loadLevel(state.levelIndex);
    else if (state.screen === 'levelclear') loadLevel(state.levelIndex + 1);
    else if (state.screen === 'win') { state.score = 0; loadLevel(0); }
    else if (state.screen === 'playing' && input.pressed.has('1')) {
      // Click while holding 1 already handled above via the key path.
    }
    input.click = null;
  }
}

function update(dt) {
  const pressed = input.consumePressed();
  handlePressed(pressed);
  if (state.screen !== 'playing') return;
  state.time += dt;
  state.timeText = formatTime(state.time);
  if (state.toastLeft > 0) state.toastLeft -= dt;
  movePlayer(dt);
  updateCameras(state, dt);
  updateGuards(state, dt);
  updateTools(state, dt);
  collectPickups();
  if (state.hottest > 0.7 && !state.alarmTicked) {
    audio.spotted();
    state.alarmTicked = true;
    statusEl.textContent = 'Spotted! Break line of sight!';
  } else if (state.hottest <= 0.35) {
    state.alarmTicked = false;
  }
  if (state.alarm >= 75 && Math.floor(state.time * 2) !== Math.floor((state.time - dt) * 2)) {
    audio.alarmTick();
  }
  if (state.caughtBy) {
    state.screen = 'busted';
    audio.caught();
    statusEl.textContent = state.caughtBy === 'alarm' ? 'Busted: the alarm maxed out.' : 'Busted: caught by a guard.';
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.frozen) update(dt);
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}

// Boot: fresh level 0 behind the title screen, or a staged screenshot scene.
loadLevel(0);
state.screen = 'title';
if (shot) {
  applyShot(state, shot);
  state.screen = 'playing';
}
window.__heist = { state, loadLevel };
requestAnimationFrame(frame);
