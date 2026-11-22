// Game-wide constants for The Gilded Vault: canvas size, speeds, vision and alarm tuning.
// One job: every number the other modules agree on lives here.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const HUD_H = 64;
export const FLOOR_TOP = HUD_H + 8;

export const PLAYER_SPEED = 175;
export const PLAYER_RADIUS = 13;
export const GUARD_SPEED = 82;
export const GUARD_CHASE_SPEED = 138;
export const GUARD_RADIUS = 14;

export const GUARD_RANGE = 185;
export const GUARD_HALF_ANGLE = 0.62; // ~35 degrees each side
export const CAMERA_RANGE = 215;
export const CAMERA_HALF_ANGLE = 0.5;

export const SPOT_RATE = 1.5; // suspicion per second while seen by a guard
export const CAM_SPOT_RATE = 1.9; // suspicion per second while seen by a camera
export const CALM_RATE = 0.45; // suspicion decay per second while unseen
export const ALARM_RATE = 9; // alarm points per second while any watcher is suspicious
export const ALARM_CAM_RATE = 13; // alarm points per second while a camera sees you
export const ALARM_DECAY = 2.2; // alarm points per second while nobody sees you

export const DIAMOND_VALUE = 500;
export const SIDE_LOOT_VALUE = 120;
export const COIN_VALUE = 25;

export const COLORS = {
  floorA: '#2b2839',
  floorB: '#211e2e',
  wall: '#3a3550',
  wallTrim: '#c9a227',
  coverCrate: '#6b4a2b',
  coverPlinth: '#8d8578',
  coverPlant: '#2e5d3a',
  guardCone: 'rgba(255, 214, 64, 0.20)',
  guardConeEdge: 'rgba(255, 214, 64, 0.55)',
  camCone: 'rgba(255, 64, 64, 0.16)',
  camConeEdge: 'rgba(255, 64, 64, 0.5)',
  loot: '#5ff2ff',
  exit: '#39d353',
  player: '#e8e4ff',
  guard: '#2f4bff',
  alarmLow: '#39d353',
  alarmMid: '#ffb020',
  alarmHigh: '#ff4040',
};

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

// Angle from (ax,ay) to (bx,by), in radians.
export function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

// Smallest absolute difference between two angles.
export function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

// Deterministic PRNG (mulberry32) so screenshot staging is repeatable.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
