// Line of sight and vision cones. One job: answer "can this watcher see that point?"
// Walls and cover block sight; smoke clouds block it too.
import { angleDiff, dist } from './config.js';

// Does the segment (ax,ay)-(bx,by) cross rectangle r?
export function segmentHitsRect(ax, ay, bx, by, r) {
  const dx = bx - ax;
  const dy = by - ay;
  let tmin = 0;
  let tmax = 1;
  for (const [p, q, lo, hi] of [
    [dx, ax, r.x, r.x + r.w],
    [dy, ay, r.y, r.y + r.h],
  ]) {
    if (Math.abs(p) < 1e-9) {
      if (q < lo || q > hi) return false;
    } else {
      let t1 = (lo - q) / p;
      let t2 = (hi - q) / p;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return false;
    }
  }
  return true;
}

export function blockedByRects(ax, ay, bx, by, rects) {
  return rects.some((r) => segmentHitsRect(ax, ay, bx, by, r));
}

export function insideSmoke(x, y, smokes) {
  return smokes.some((s) => dist(x, y, s.x, s.y) < s.radius);
}

// Full vision test: in range, inside the cone, line of sight clear, and neither
// end hidden inside a smoke cloud.
export function canSee(wx, wy, facing, range, halfAngle, tx, ty, blockers, smokes) {
  if (dist(wx, wy, tx, ty) > range) return false;
  const toTarget = Math.atan2(ty - wy, tx - wx);
  if (angleDiff(toTarget, facing) > halfAngle) return false;
  if (blockedByRects(wx, wy, tx, ty, blockers)) return false;
  if (insideSmoke(wx, wy, smokes) || insideSmoke(tx, ty, smokes)) return false;
  return true;
}

// Where a cone's edge ray first hits a wall (for drawing a clipped cone).
export function coneRayEnd(wx, wy, angle, range, blockers) {
  let best = range;
  const ex = wx + Math.cos(angle) * range;
  const ey = wy + Math.sin(angle) * range;
  for (const r of blockers) {
    // Sample along the ray; cheap and good enough for a clipped cone edge.
    for (let t = 0.08; t < 1; t += 0.04) {
      const px = wx + (ex - wx) * t;
      const py = wy + (ey - wy) * t;
      if (px > r.x && px < r.x + r.w && py > r.y && py < r.y + r.h) {
        best = Math.min(best, range * t);
        break;
      }
    }
  }
  return { x: wx + Math.cos(angle) * best, y: wy + Math.sin(angle) * best };
}
