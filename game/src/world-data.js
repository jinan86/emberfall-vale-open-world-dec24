// Emberfall Vale — the shape of the world: landmarks, roads, water, buildings
// and deterministic decoration. Everything here is data plus small geometry
// helpers shared by rendering, collision and the map.

export const WORLD = { w: 4800, h: 3600 };

export const LANDMARKS = [
  { id: "town",       name: "Emberfall Town",  x: 1080, y: 2380, kind: "town" },
  { id: "pinehollow", name: "Pinehollow",      x: 1560, y: 860,  kind: "village" },
  { id: "lake",       name: "Lake Miren",      x: 2920, y: 980,  kind: "lake" },
  { id: "bridge",     name: "Stonebridge",     x: 2660, y: 2055, kind: "bridge" },
  { id: "frostpeak",  name: "Frostpeak",       x: 680,  y: 520,  kind: "mountain" },
  { id: "ruins",      name: "Sunspire Ruins",  x: 3980, y: 2520, kind: "ruins" },
  { id: "harbor",     name: "Gull Harbor",     x: 2380, y: 3220, kind: "harbor" },
  { id: "lighthouse", name: "Ember Lighthouse",x: 3380, y: 3240, kind: "lighthouse" },
  { id: "fields",     name: "Amber Fields",    x: 760,  y: 1620, kind: "fields" },
];

export function landmark(id) { return LANDMARKS.find((l) => l.id === id); }

// Roads are polylines in world units. They are drawn wide, walked on, driven
// on, and traced again on the full map, so one definition serves all three.
export const ROADS = [
  // Emberfall Town north to Pinehollow, skirting the fields
  [[1080,2380],[1120,1980],[980,1640],[1180,1240],[1420,980],[1560,860]],
  // Pinehollow east along the lake's north shore, then south to the bridge
  [[1560,860],[1980,760],[2320,820],[2380,1240],[2480,1660],[2520,2055]],
  // Town east to Stonebridge
  [[1080,2380],[1560,2320],[1980,2200],[2320,2080],[2660,2055]],
  // Stonebridge east and south-east to the desert ruins
  [[2660,2055],[3080,2080],[3440,2260],[3740,2440],[3980,2520]],
  // Town south to Gull Harbor
  [[1080,2380],[1240,2760],[1640,3040],[2040,3180],[2380,3220]],
  // Harbor east along the coast to the lighthouse
  [[2380,3220],[2720,3300],[3060,3300],[3380,3240]],
  // A rough trail from Pinehollow up to Frostpeak
  [[1560,860],[1220,700],[940,600],[700,560]],
  // Ruins south to the coast road
  [[3980,2520],[3920,2900],[3620,3180],[3380,3240]],
];

export const BRIDGE = { x: 2300, y: 1975, w: 740, h: 165 };
export const LAKE = { x: 2920, y: 980, rx: 660, ry: 430 };
export const RIVER = [[2820,1330],[2680,1680],[2620,2055],[2720,2440],[2620,2840],[2700,3300],[2720,3620]];
export const SEA_Y = 3400;

export const MOUNTAINS = [
  { x: 520, y: 430, r: 300, h: 1.0 }, { x: 860, y: 360, r: 240, h: 0.8 },
  { x: 300, y: 760, r: 230, h: 0.7 }, { x: 1080, y: 300, r: 190, h: 0.6 },
  { x: 640, y: 820, r: 170, h: 0.55 }, { x: 180, y: 380, r: 200, h: 0.75 },
];

// Buildings: x,y is the centre, w/h the footprint. roof/wall are paint names
// resolved by the renderer; label is painted on a hanging sign.
export const BUILDINGS = [
  // Emberfall Town around the plaza
  { x: 860,  y: 2220, w: 190, h: 140, roof: "#b4552d", wall: "#f2ddba", label: "INN" },
  { x: 1320, y: 2220, w: 180, h: 140, roof: "#7d4a8f", wall: "#f6e8cf", label: "SHOP" },
  { x: 830,  y: 2560, w: 170, h: 130, roof: "#3f7d6b", wall: "#efe0c2", label: "BAKERY" },
  { x: 1340, y: 2570, w: 190, h: 140, roof: "#a03d3d", wall: "#f4e3c4", label: "SMITHY" },
  { x: 1080, y: 2070, w: 220, h: 150, roof: "#8a5a2b", wall: "#f8ecd2", label: "TOWN HALL" },
  { x: 620,  y: 2380, w: 150, h: 120, roof: "#c97b3f", wall: "#f2ddba", label: "" },
  { x: 1560, y: 2380, w: 150, h: 120, roof: "#5d7fa3", wall: "#eef0da", label: "" },
  // Pinehollow village
  { x: 1400, y: 760,  w: 150, h: 115, roof: "#6b4a2f", wall: "#e8d3ac", label: "ELDER" },
  { x: 1720, y: 760,  w: 140, h: 110, roof: "#7d5a35", wall: "#f0dcb8", label: "" },
  { x: 1560, y: 1030, w: 160, h: 115, roof: "#4f6e52", wall: "#ead9b4", label: "LODGE" },
  { x: 1280, y: 980,  w: 130, h: 105, roof: "#96613a", wall: "#f2ddba", label: "" },
  // Gull Harbor
  { x: 2240, y: 3080, w: 170, h: 125, roof: "#3f6d8f", wall: "#f4e8ce", label: "TAVERN" },
  { x: 2540, y: 3060, w: 150, h: 115, roof: "#8f4a3a", wall: "#efe0c2", label: "FISHERY" },
  { x: 2380, y: 3000, w: 140, h: 105, roof: "#5d7fa3", wall: "#f6e8cf", label: "" },
  // A lone farmhouse in the fields
  { x: 760,  y: 1480, w: 160, h: 120, roof: "#b4552d", wall: "#f8ecd2", label: "FARM" },
];

export const LAMPS = [
  [960,2320],[1200,2320],[960,2460],[1200,2460],[1080,2200],[1560,880],
  [2380,3200],[2360,1992],[2960,1992],[3380,3160],[3980,2440],[760,1580],
];

export const RUIN_PILLARS = [
  [3840,2380],[3980,2340],[4120,2380],[3840,2620],[4120,2620],[3980,2700],[3760,2500],[4200,2500],
];

export const CRYSTAL_SPOTS = [
  [2050,1080],[2280,1420],[3520,900],[3680,1320],[1960,620],[3300,560],[4200,1080],
];

export const COIN_SPOTS = [
  [1180,1900],[980,1500],[1700,700],[2200,900],[2450,1800],[1800,2280],
  [3200,2150],[3600,2380],[1500,2900],[2100,3150],[2900,3320],[900,700],
  [2600,1250],[4000,2850],[620,1850],[1350,1150],
];

// Seeded RNG so the forest is the same forest on every visit and in every
// screenshot — decoration must never reshuffle between runs.
export function seededRandom(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx, cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

export function distToRoads(x, y) {
  let best = Infinity;
  for (const road of ROADS)
    for (let i = 0; i + 1 < road.length; i++)
      best = Math.min(best, distToSegment(x, y, road[i][0], road[i][1], road[i+1][0], road[i+1][1]));
  return best;
}

export function inLake(x, y) {
  const nx = (x - LAKE.x) / LAKE.rx, ny = (y - LAKE.y) / LAKE.ry;
  return nx * nx + ny * ny < 1;
}

export function inRiver(x, y) {
  for (let i = 0; i + 1 < RIVER.length; i++)
    if (distToSegment(x, y, RIVER[i][0], RIVER[i][1], RIVER[i+1][0], RIVER[i+1][1]) < 88) return true;
  return false;
}

export function onBridge(x, y) {
  return x >= BRIDGE.x && x <= BRIDGE.x + BRIDGE.w && y >= BRIDGE.y && y <= BRIDGE.y + BRIDGE.h;
}

export function inWater(x, y) {
  if (onBridge(x, y)) return false;
  if (y > SEA_Y && x > 1900) return true;
  return inLake(x, y) || inRiver(x, y);
}

export function inDesert(x, y) { return x > 3300 && y > 1950; }
export function inSnow(x, y) { return x < 1350 && y < 1150 && (x + y) < 1900; }
export function inForest(x, y) {
  return (x > 1750 && x < 4600 && y < 1750 && !inLake(x, y)) ||
         (x > 1200 && x < 2100 && y > 350 && y < 1500);
}

// Can a traveller stand here? Vehicles are fussier: no dense forest, no sand
// dunes away from the road, and they need a wider berth from walls.
export function blockedAt(x, y, radius, vehicle) {
  if (x < 40 + radius || y < 40 + radius || x > WORLD.w - 40 - radius || y > WORLD.h - 40 - radius) return true;
  if (inWater(x, y)) return true;
  for (const m of MOUNTAINS) if (Math.hypot(x - m.x, y - m.y) < m.r * 0.62 + radius) return true;
  for (const b of BUILDINGS)
    if (Math.abs(x - b.x) < b.w / 2 + radius && Math.abs(y - b.y) < b.h / 2 + radius) return true;
  // The lighthouse tower itself
  if (Math.hypot(x - 3380, y - 3180) < 62 + radius) return true;
  for (const [px, py] of RUIN_PILLARS) if (Math.hypot(x - px, y - py) < 30 + radius) return true;
  if (vehicle && inForest(x, y) && distToRoads(x, y) > 130) return true;
  if (vehicle && inDesert(x, y) && distToRoads(x, y) > 240) return true;
  return false;
}

// Forest, rocks and flowers, scattered once with a fixed seed and kept clear
// of roads, water, buildings and town plazas.
export function scatterDecoration() {
  const rnd = seededRandom(20261224);
  const trees = [], rocks = [], flowers = [], cacti = [], pines = [];
  let guard = 0;
  while (trees.length < 620 && guard++ < 9000) {
    const x = 80 + rnd() * (WORLD.w - 160), y = 80 + rnd() * (WORLD.h - 160);
    if (!inForest(x, y) && rnd() > 0.16) continue;
    if (inWater(x, y) || inDesert(x, y) || distToRoads(x, y) < 95) continue;
    if (BUILDINGS.some((b) => Math.abs(x - b.x) < b.w / 2 + 70 && Math.abs(y - b.y) < b.h / 2 + 70)) continue;
    if (Math.hypot(x - 1080, y - 2380) < 330 || Math.hypot(x - 1560, y - 880) < 260) continue;
    if (Math.hypot(x - 3380, y - 3240) < 220 || Math.hypot(x - 2380, y - 3220) < 280) continue;
    (inSnow(x, y) ? pines : trees).push({ x, y, s: 0.8 + rnd() * 0.55, tone: rnd() });
  }
  guard = 0;
  while (rocks.length < 130 && guard++ < 3000) {
    const x = 80 + rnd() * (WORLD.w - 160), y = 80 + rnd() * (WORLD.h - 160);
    if (inWater(x, y) || distToRoads(x, y) < 70) continue;
    rocks.push({ x, y, s: 0.6 + rnd() * 1.1, tone: rnd() });
  }
  guard = 0;
  while (flowers.length < 420 && guard++ < 5000) {
    const x = 80 + rnd() * (WORLD.w - 160), y = 80 + rnd() * (WORLD.h - 160);
    if (inWater(x, y) || inDesert(x, y) || inSnow(x, y) || distToRoads(x, y) < 55) continue;
    flowers.push({ x, y, tone: rnd() });
  }
  guard = 0;
  while (cacti.length < 70 && guard++ < 2000) {
    const x = 3350 + rnd() * 1350, y = 2000 + rnd() * 1450;
    if (inWater(x, y) || distToRoads(x, y) < 90 || Math.hypot(x - 3980, y - 2520) < 330) continue;
    cacti.push({ x, y, s: 0.8 + rnd() * 0.6 });
  }
  return { trees, rocks, flowers, cacti, pines };
}
