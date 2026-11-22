// Thief tools: each costs stock, each buys a way past a watcher.
//  1 — Noise-maker: toss a coin to a point; nearby guards walk over to look.
//  2 — EMP pulse: every camera goes dark for 6 seconds.
//  3 — Smoke bomb: a cloud at your feet that blocks all vision for 5 seconds.
// One job: spend stock, apply the effect, and say what happened.
import { dist } from './config.js';

export const TOOL_DEFS = [
  { key: '1', id: 'noise', name: 'Noise-maker', start: 3, max: 5 },
  { key: '2', id: 'emp', name: 'EMP pulse', start: 2, max: 3 },
  { key: '3', id: 'smoke', name: 'Smoke bomb', start: 2, max: 3 },
];

export function freshTools() {
  const tools = {};
  for (const t of TOOL_DEFS) tools[t.id] = t.start;
  return tools;
}

export function useNoiseMaker(state, x, y) {
  if (state.tools.noise <= 0) return 'No noise-makers left — grab coins to restock.';
  state.tools.noise -= 1;
  state.noisePing = { x, y, left: 1.2 };
  for (const g of state.guards) {
    if (g.mode === 'chase') continue;
    if (dist(g.x, g.y, x, y) < 300) {
      g.investigate = { x, y };
      g.mode = 'patrol';
      g.suspicion = Math.max(0, g.suspicion - 0.2);
    }
  }
  return 'Clink! The guards heard something over there…';
}

export function useEmp(state) {
  if (state.tools.emp <= 0) return 'No EMP charges left.';
  state.tools.emp -= 1;
  for (const c of state.cameras) c.disabledLeft = 6;
  state.empFlash = 0.5;
  return 'EMP pulse — every camera is dark for 6 seconds!';
}

export function useSmoke(state) {
  if (state.tools.smoke <= 0) return 'No smoke bombs left.';
  state.tools.smoke -= 1;
  state.smokes.push({ x: state.player.x, y: state.player.y, radius: 95, left: 5 });
  return 'Smoke! Nobody can see through it — move!';
}

export function updateTools(state, dt) {
  if (state.noisePing) {
    state.noisePing.left -= dt;
    if (state.noisePing.left <= 0) state.noisePing = null;
  }
  if (state.empFlash > 0) state.empFlash -= dt;
  for (const s of state.smokes) s.left -= dt;
  state.smokes = state.smokes.filter((s) => s.left > 0);
}
