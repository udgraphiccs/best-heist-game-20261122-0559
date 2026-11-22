// Screenshot staging. One job: put the game into a fixed, readable scene for
// each ?shot= value so the screenshots are real renders of the game's own code.
//   ?shot=cover — mid-heist: thief behind cover, cones sweeping, cameras live,
//                 diamond glowing, alarm part-way up, HUD complete.
//   ?shot=tools — smoke on the floor, a camera EMP-dark, a noise ping pulling a guard.
//   ?shot=win   — diamond secured, thief at the open exit, getaway banner.
import { makeCamera } from './cameras.js';
import { makeGuard } from './guards.js';
import { freshLevel } from './levels.js';

function formatShotTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return m + ':' + String(s).padStart(2, '0');
}

export function applyShot(state, shot) {
  if (!shot) return false;
  state.frozen = true; // staged scene: render the real game state, hold the simulation
  if (shot === 'cover') {
    state.screen = 'playing';
    state.player.x = 520;
    state.player.y = 460;
    state.alarm = 34;
    state.score = 245;
    state.level.sideLoot[0].taken = true;
    // Freeze the guards mid-patrol with cones sweeping across the room.
    const g0 = state.guards[0];
    g0.x = 620; g0.y = 420; g0.facing = Math.atan2(460 - 420, 520 - 620); g0.suspicion = 0.55; g0.mode = 'curious';
    g0.lastSeen = { x: 520, y: 460 };
    const g1 = state.guards[1];
    g1.x = 820; g1.y = 200; g1.facing = Math.PI; g1.suspicion = 0.1;
    state.cameras[0].angle = Math.PI / 2 + 0.5;
    state.hottest = 0.55;
    state.toast = 'The guard is getting suspicious — stay behind cover!';
    state.toastLeft = 99;
    state.time = 74;
    state.timeText = formatShotTime(state.time);
    return true;
  }
  if (shot === 'tools') {
    state.screen = 'playing';
    state.player.x = 560;
    state.player.y = 520;
    state.alarm = 58;
    state.score = 390;
    state.tools = { noise: 2, emp: 1, smoke: 1 };
    state.smokes.push({ x: 560, y: 520, radius: 95, left: 4 });
    state.cameras[0].disabledLeft = 5;
    state.noisePing = { x: 950, y: 300, left: 1.0 };
    const g0 = state.guards[0];
    g0.x = 780; g0.y = 360; g0.facing = 0.4; g0.investigate = { x: 950, y: 300 };
    state.toast = 'Smoke up, cameras dark, guard chasing the noise — now move!';
    state.toastLeft = 99;
    state.time = 132;
    state.timeText = formatShotTime(state.time);
    state.hottest = 0.4;
    return true;
  }
  if (shot === 'win') {
    state.screen = 'playing';
    state.hasDiamond = true;
    state.player.x = 1168;
    state.player.y = 596;
    state.alarm = 12;
    state.score = 1110;
    state.level.sideLoot.forEach((s) => { s.taken = true; });
    state.time = 268;
    state.timeText = formatShotTime(state.time);
    state.toast = 'Diamond secured — clean getaway through the roof door!';
    state.toastLeft = 99;
    state.hottest = 0;
    return true;
  }
  return false;
}

// Build a fresh level-1 state and stage it, without touching the live game.
export function stageShotState(shot) {
  const level = freshLevel(0);
  const state = {
    level,
    guards: level.guards.map((d, i) => makeGuard(d, i)),
    cameras: level.cameras.map(makeCamera),
    player: { x: level.playerStart.x, y: level.playerStart.y },
    tools: { noise: 3, emp: 2, smoke: 2 },
    smokes: [],
    noisePing: null,
    empFlash: 0,
    alarm: 0,
    score: 0,
    roomScore: 0,
    hasDiamond: false,
    caughtBy: null,
    screen: 'playing',
    time: 0,
    timeText: '0:00',
    hottest: 0,
    cameraSuspicion: 0,
    toast: null,
    toastLeft: 0,
  };
  applyShot(state, shot);
  return state;
}
