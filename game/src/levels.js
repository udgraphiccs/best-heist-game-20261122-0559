// Level layouts for The Gilded Vault. One job: the three rooms — walls, cover,
// guard patrols, cameras, loot and the exit — as plain data. Each room offers at
// least two routes to the loot: a guarded central hall and a quieter side passage.
import { FLOOR_TOP, VIEW_H, VIEW_W } from './config.js';

const WALL_T = 16;
const ROOM = { x: 24, y: FLOOR_TOP, w: VIEW_W - 48, h: VIEW_H - FLOOR_TOP - 24 };

function outerWalls() {
  return [
    { x: ROOM.x, y: ROOM.y, w: ROOM.w, h: WALL_T },
    { x: ROOM.x, y: ROOM.y + ROOM.h - WALL_T, w: ROOM.w, h: WALL_T },
    { x: ROOM.x, y: ROOM.y, w: WALL_T, h: ROOM.h },
    { x: ROOM.x + ROOM.w - WALL_T, y: ROOM.y, w: WALL_T, h: ROOM.h },
  ];
}

export const LEVELS = [
  {
    name: 'Room 1 — The Marble Gallery',
    briefing: 'Lift the Sunspire Diamond from its case. Two guards walk the hall; one camera watches the vault door.',
    playerStart: { x: 90, y: 620 },
    exit: { x: 1120, y: 620, w: 96, h: 56, label: 'EXIT — ROOF DOOR' },
    loot: { x: 640, y: 245, kind: 'diamond', label: 'SUNSPIRE DIAMOND' },
    sideLoot: [
      { x: 180, y: 170, kind: 'painting', taken: false },
      { x: 1090, y: 170, kind: 'gold', taken: false },
      { x: 640, y: 610, kind: 'gold', taken: false },
    ],
    coins: [
      { x: 330, y: 300, taken: false },
      { x: 950, y: 480, taken: false },
      { x: 640, y: 380, taken: false },
    ],
    walls: [
      ...outerWalls(),
      // Central plinth block: split the hall into a left and a right route.
      { x: 560, y: 300, w: 160, h: 120 },
      // Side alcove walls that make the quiet passages.
      { x: 300, y: 120, w: 16, h: 150 },
      { x: 964, y: 420, w: 16, h: 150 },
    ],
    cover: [
      { x: 200, y: 300, w: 70, h: 46, kind: 'crate' },
      { x: 1010, y: 300, w: 70, h: 46, kind: 'crate' },
      { x: 420, y: 480, w: 60, h: 60, kind: 'plant' },
      { x: 800, y: 480, w: 60, h: 60, kind: 'plant' },
      { x: 560, y: 150, w: 160, h: 40, kind: 'plinth' },
    ],
    guards: [
      { waypoints: [{ x: 300, y: 420 }, { x: 980, y: 420 }], pause: 1.2 },
      { waypoints: [{ x: 900, y: 200 }, { x: 380, y: 200 }], pause: 1.0 },
    ],
    cameras: [
      { x: 640, y: 96, baseAngle: Math.PI / 2, sweep: 0.9, speed: 0.55 },
    ],
  },
  {
    name: 'Room 2 — The Vault Hall',
    briefing: 'The vault door is double-watched. Slip the side corridor, mind the sweeping cameras, and take the diamond.',
    playerStart: { x: 90, y: 620 },
    exit: { x: 1120, y: 110, w: 96, h: 56, label: 'EXIT — SERVICE STAIR' },
    loot: { x: 640, y: 480, kind: 'diamond', label: 'SUNSPIRE DIAMOND' },
    sideLoot: [
      { x: 170, y: 150, kind: 'painting', taken: false },
      { x: 1100, y: 620, kind: 'gold', taken: false },
      { x: 900, y: 150, kind: 'painting', taken: false },
    ],
    coins: [
      { x: 300, y: 620, taken: false },
      { x: 980, y: 360, taken: false },
      { x: 640, y: 150, taken: false },
      { x: 180, y: 360, taken: false },
    ],
    walls: [
      ...outerWalls(),
      { x: 420, y: 120, w: 440, h: 16 },
      { x: 420, y: 560, w: 440, h: 16 },
      { x: 600, y: 280, w: 80, h: 180 },
    ],
    cover: [
      { x: 240, y: 260, w: 70, h: 46, kind: 'crate' },
      { x: 970, y: 460, w: 70, h: 46, kind: 'crate' },
      { x: 480, y: 480, w: 60, h: 60, kind: 'plant' },
      { x: 760, y: 180, w: 60, h: 60, kind: 'plant' },
      { x: 560, y: 340, w: 160, h: 40, kind: 'plinth' },
    ],
    guards: [
      { waypoints: [{ x: 250, y: 200 }, { x: 1030, y: 200 }, { x: 1030, y: 540 }, { x: 250, y: 540 }], pause: 0.8 },
      { waypoints: [{ x: 500, y: 620 }, { x: 780, y: 620 }], pause: 1.4 },
      { waypoints: [{ x: 1030, y: 360 }, { x: 760, y: 360 }], pause: 1.0 },
    ],
    cameras: [
      { x: 300, y: 96, baseAngle: Math.PI / 2, sweep: 1.0, speed: 0.7 },
      { x: 980, y: 96, baseAngle: Math.PI / 2, sweep: 1.0, speed: 0.7 },
    ],
  },
  {
    name: 'Room 3 — The Crown Vault',
    briefing: 'Last room, tightest watch. Three guards, three cameras. Grab the diamond and run for the roof.',
    playerStart: { x: 640, y: 620 },
    exit: { x: 90, y: 110, w: 96, h: 56, label: 'EXIT — ROOF DOOR' },
    loot: { x: 640, y: 320, kind: 'diamond', label: 'SUNSPIRE DIAMOND' },
    sideLoot: [
      { x: 170, y: 620, kind: 'gold', taken: false },
      { x: 1100, y: 620, kind: 'gold', taken: false },
      { x: 1100, y: 150, kind: 'painting', taken: false },
      { x: 170, y: 150, kind: 'painting', taken: false },
    ],
    coins: [
      { x: 380, y: 380, taken: false },
      { x: 900, y: 380, taken: false },
      { x: 640, y: 480, taken: false },
    ],
    walls: [
      ...outerWalls(),
      { x: 300, y: 240, w: 16, h: 220 },
      { x: 964, y: 240, w: 16, h: 220 },
      { x: 480, y: 420, w: 320, h: 16 },
    ],
    cover: [
      { x: 380, y: 300, w: 70, h: 46, kind: 'crate' },
      { x: 830, y: 300, w: 70, h: 46, kind: 'crate' },
      { x: 380, y: 520, w: 60, h: 60, kind: 'plant' },
      { x: 840, y: 520, w: 60, h: 60, kind: 'plant' },
      { x: 560, y: 230, w: 160, h: 40, kind: 'plinth' },
      { x: 640, y: 560, w: 60, h: 46, kind: 'crate' },
    ],
    guards: [
      { waypoints: [{ x: 200, y: 460 }, { x: 1080, y: 460 }], pause: 0.9 },
      { waypoints: [{ x: 1080, y: 200 }, { x: 200, y: 200 }], pause: 0.9 },
      { waypoints: [{ x: 640, y: 180 }, { x: 640, y: 560 }], pause: 1.2 },
      { waypoints: [{ x: 420, y: 620 }, { x: 860, y: 620 }], pause: 1.0 },
    ],
    cameras: [
      { x: 200, y: 96, baseAngle: Math.PI / 2, sweep: 0.9, speed: 0.8 },
      { x: 640, y: 96, baseAngle: Math.PI / 2, sweep: 1.1, speed: 0.6 },
      { x: 1080, y: 96, baseAngle: Math.PI / 2, sweep: 0.9, speed: 0.8 },
    ],
  },
];

// Deep-copy a level so play never mutates the shared definitions.
export function freshLevel(index) {
  return JSON.parse(JSON.stringify(LEVELS[index % LEVELS.length]));
}
