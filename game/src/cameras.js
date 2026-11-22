// Security cameras: wall-mounted, sweeping cones, EMP-disabled.
// One job: sweep each camera's cone and track its disabled timer.
import { CAMERA_HALF_ANGLE, CAMERA_RANGE } from './config.js';

export function makeCamera(def) {
  return {
    x: def.x,
    y: def.y,
    baseAngle: def.baseAngle,
    sweep: def.sweep,
    speed: def.speed,
    range: CAMERA_RANGE,
    halfAngle: CAMERA_HALF_ANGLE,
    angle: def.baseAngle,
    phase: Math.random() * Math.PI * 2,
    disabledLeft: 0,
  };
}

export function updateCameras(state, dt) {
  for (const c of state.cameras) {
    if (c.disabledLeft > 0) c.disabledLeft -= dt;
    c.phase += dt * c.speed;
    c.angle = c.baseAngle + Math.sin(c.phase) * c.sweep;
  }
}
