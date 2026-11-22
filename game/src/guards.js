// Guards: patrols, suspicion, chase and the fair "caught" moment.
// One job: move each guard along its patrol, watch for the thief, and decide
// when a guard gets suspicious, gives chase, or catches the player.
import {
  ALARM_RATE,
  CALM_RATE,
  CAM_SPOT_RATE,
  GUARD_CHASE_SPEED,
  GUARD_HALF_ANGLE,
  GUARD_RANGE,
  GUARD_SPEED,
  SPOT_RATE,
  angleTo,
  clamp,
  dist,
} from './config.js';
import { canSee } from './vision.js';

export function makeGuard(def, index) {
  const start = def.waypoints[0];
  return {
    x: start.x,
    y: start.y,
    facing: 0,
    waypointIndex: 1 % def.waypoints.length,
    pauseLeft: 0,
    pause: def.pause ?? 1,
    suspicion: 0,
    mode: 'patrol', // patrol | curious | chase
    lastSeen: null,
    investigate: null,
    index,
  };
}

export function updateGuards(state, dt) {
  const level = state.level;
  const blockers = [...level.walls, ...level.cover];
  const p = state.player;
  let anyWatcherSees = false;
  let anyCameraSees = false;

  for (const g of state.guards) {
    const seen = canSee(g.x, g.y, g.facing, GUARD_RANGE, GUARD_HALF_ANGLE, p.x, p.y, blockers, state.smokes);
    if (seen) {
      g.suspicion = clamp(g.suspicion + SPOT_RATE * dt, 0, 1);
      g.lastSeen = { x: p.x, y: p.y };
      anyWatcherSees = true;
      if (g.suspicion > 0.7) g.mode = 'chase';
      else if (g.suspicion > 0.35) g.mode = 'curious';
    } else {
      g.suspicion = clamp(g.suspicion - CALM_RATE * dt, 0, 1);
      if (g.suspicion < 0.3 && g.mode === 'curious') g.mode = 'patrol';
      if (g.suspicion < 0.15) g.mode = 'patrol';
    }

    if (g.mode === 'chase' && g.lastSeen) {
      const d = dist(g.x, g.y, g.lastSeen.x, g.lastSeen.y);
      if (d > 6) {
        const a = angleTo(g.x, g.y, g.lastSeen.x, g.lastSeen.y);
        g.facing = a;
        moveGuard(g, a, GUARD_CHASE_SPEED * dt, blockers);
      }
      // Caught: the guard reaches the thief.
      if (dist(g.x, g.y, p.x, p.y) < 24) state.caughtBy = 'guard';
    } else if (g.mode === 'curious' && g.lastSeen) {
      const d = dist(g.x, g.y, g.lastSeen.x, g.lastSeen.y);
      if (d > 30) {
        const a = angleTo(g.x, g.y, g.lastSeen.x, g.lastSeen.y);
        g.facing = a;
        moveGuard(g, a, GUARD_SPEED * 0.55 * dt, blockers);
      } else {
        g.facing += dt * 1.6; // look around, unsure
      }
    } else if (g.investigate) {
      const target = g.investigate;
      const d = dist(g.x, g.y, target.x, target.y);
      if (d > 14) {
        const a = angleTo(g.x, g.y, target.x, target.y);
        g.facing = a;
        moveGuard(g, a, GUARD_SPEED * 1.05 * dt, blockers);
      } else {
        g.investigate = null;
        g.pauseLeft = 1.6;
      }
    } else {
      patrolStep(g, level.guards[g.index], dt, blockers);
    }
  }

  // Cameras feed the same alarm: being seen by one raises suspicion fast.
  for (const c of state.cameras) {
    if (c.disabledLeft > 0) continue;
    const seen = canSee(c.x, c.y, c.angle, c.range, c.halfAngle, p.x, p.y, blockers, state.smokes);
    if (seen) {
      anyWatcherSees = true;
      anyCameraSees = true;
      state.cameraSuspicion = clamp((state.cameraSuspicion ?? 0) + CAM_SPOT_RATE * dt, 0, 1);
    }
  }
  if (!anyCameraSees) state.cameraSuspicion = clamp((state.cameraSuspicion ?? 0) - CALM_RATE * dt, 0, 1);

  // Alarm climbs while anyone is on to you, and slowly falls when you are hidden.
  const hottest = Math.max(...state.guards.map((g) => g.suspicion), state.cameraSuspicion ?? 0);
  if (hottest > 0.35) {
    state.alarm = clamp(state.alarm + (anyCameraSees ? 13 : ALARM_RATE) * (0.4 + hottest) * dt, 0, 100);
  } else {
    state.alarm = clamp(state.alarm - 2.2 * dt, 0, 100);
  }
  state.hottest = hottest;
  if (state.alarm >= 100) state.caughtBy = 'alarm';
}

function patrolStep(g, def, dt, blockers) {
  if (g.pauseLeft > 0) {
    g.pauseLeft -= dt;
    g.facing += dt * 0.9; // scan the room while paused
    return;
  }
  const target = def.waypoints[g.waypointIndex];
  const d = dist(g.x, g.y, target.x, target.y);
  if (d < 8) {
    g.waypointIndex = (g.waypointIndex + 1) % def.waypoints.length;
    g.pauseLeft = g.pause;
    return;
  }
  const a = angleTo(g.x, g.y, target.x, target.y);
  g.facing = a;
  moveGuard(g, a, GUARD_SPEED * dt, blockers);
}

function moveGuard(g, angle, step, blockers) {
  const nx = g.x + Math.cos(angle) * step;
  const ny = g.y + Math.sin(angle) * step;
  if (!hitsBlockers(nx, g.y, 12, blockers)) g.x = nx;
  if (!hitsBlockers(g.x, ny, 12, blockers)) g.y = ny;
}

export function hitsBlockers(x, y, r, blockers) {
  return blockers.some((b) => x + r > b.x && x - r < b.x + b.w && y + r > b.y && y - r < b.y + b.h);
}
