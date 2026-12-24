// Emberfall Vale — game loop, input, quests in motion, HUD, map and title.
// The world is 4800x3600 units; the camera shows a 1280x800 window of it.

import {
  WORLD, LANDMARKS, ROADS, LAKE, RIVER, BRIDGE, CRYSTAL_SPOTS, COIN_SPOTS,
  scatterDecoration, blockedAt, landmark, seededRandom,
} from "./world-data.js";
import { drawWorld, labelText, roundRect } from "./render-world.js";
import { drawPlayer, drawNpc, drawSlime, drawCart, drawCoin, drawCrystal } from "./render-actors.js";
import { QUESTS, DIALOGS, questProgressText } from "./quests.js";
import { ensureAudio, sfx, setEngine, tickAmbient } from "./audio.js";

const VIEW = { w: 1280, h: 800 };
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const state = {
  mode: "title", // title | play | pause | win
  elapsed: 0,
  dayTime: 0.32, // 0 dawn, 0.25 noon, 0.5 dusk, 0.75 midnight
  night: 0,
  deco: scatterDecoration(),
  player: {
    x: 1080, y: 2520, hp: 100, maxHp: 100, stamina: 100,
    facing: -Math.PI / 2, aimAngle: -Math.PI / 2, moving: false,
    walkPhase: 0, swingT: 0, swingCd: 0, hurtT: 0, stepT: 0, inCart: false,
  },
  cart: { x: 1245, y: 2470, angle: -0.5, vx: 0, vy: 0, wheelSpin: 0, occupied: false },
  coins: COIN_SPOTS.map(([x, y], i) => ({ x, y, seed: i * 1.7, taken: false })),
  crystals: CRYSTAL_SPOTS.map(([x, y], i) => ({ x, y, seed: i * 2.3, taken: false })),
  coinCount: 12,
  crystalsHeld: 0,
  slimesDefeated: 0,
  questIndex: 0,
  passengerAboard: false,
  lighthouseLit: false,
  dialog: null, // { lines, index, onDone }
  toast: null, // { text, t }
  mapOpen: false,
  particles: [],
  rain: 0, rainTimer: 55,
  startedAt: 0, playSeconds: 0,
  shotMode: false,
  score: 0,
};

const npcs = [
  { id: "bram", name: "Postmaster Bram", home: [1080, 2260], x: 1010, y: 2300, palette: 1 },
  { id: "mara", name: "Elder Mara", home: [1560, 900], x: 1500, y: 905, palette: 3 },
  { id: "wren", name: "Ferrywoman Wren", home: [1210, 2380], x: 1195, y: 2425, palette: 5 },
  { id: "keeper", name: "Keeper Ansel", home: [3310, 3240], x: 3305, y: 3252, palette: 6 },
  { id: "mira", name: "Mira the baker", home: [900, 2480], x: 905, y: 2475, palette: 0 },
  { id: "fen", name: "Old Fen", home: [1560, 880], x: 1630, y: 930, palette: 2 },
  { id: "tomas", name: "Tomas the smith", home: [1300, 2480], x: 1295, y: 2465, palette: 4 },
  { id: "pip", name: "Pip", home: [2380, 3180], x: 2330, y: 3165, palette: 7 },
  { id: "june", name: "Sailor June", home: [2460, 3200], x: 2470, y: 3195, palette: 1 },
].map((n, i) => ({ ...n, facing: 0.6, moving: false, walkPhase: i, seed: i * 1.31,
  wanderT: 1 + i, tx: n.x, ty: n.y, questMark: false }));

const slimes = [
  [3900, 2420], [4060, 2460], [3980, 2620], [3820, 2560], [4140, 2580],
  [2150, 1000], [3450, 1150],
].map(([x, y], i) => ({ x, y, homeX: x, homeY: y, hp: 3, maxHp: 3, seed: i * 1.9,
  flash: 0, attackCd: 0, ruin: i < 5 }));

const keys = new Set();
const mouse = { x: VIEW.w / 2, y: VIEW.h / 3, down: false };
const cam = { x: 440, y: 1980 };

function toast(text) { state.toast = { text, t: 4.2 }; }

function burst(x, y, color, n, speed, life, size) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = (0.3 + Math.random() * 0.7) * speed;
    state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30,
      t: life * (0.6 + Math.random() * 0.7), maxT: life, color, size: size * (0.6 + Math.random()) });
  }
}

function currentQuest() { return QUESTS[state.questIndex] || null; }
function waypoint() {
  const q = currentQuest();
  return q ? q.waypoint(state) : null;
}

function refreshQuestMarks() {
  for (const n of npcs) n.questMark = false;
  const q = currentQuest();
  if (!q) return;
  const mark = { parcel: "mara", passenger: state.passengerAboard ? null : "wren",
    lighthouse: "keeper" }[q.id];
  const npc = npcs.find((n) => n.id === mark);
  if (npc) npc.questMark = true;
}

function completeQuest() {
  const q = currentQuest();
  if (!q) return;
  state.coinCount += q.reward;
  state.score += q.reward * 10;
  sfx.questDone();
  toast(`Quest complete: ${q.title}  (+${q.reward} coins)`);
  burst(state.player.x, state.player.y - 40, "#ffcf4d", 42, 190, 1.1, 4);
  state.questIndex++;
  refreshQuestMarks();
  if (state.questIndex >= QUESTS.length) {
    state.mode = "win";
    sfx.win();
  } else {
    const next = currentQuest();
    setTimeout(() => { if (state.mode === "play") toast(`New quest: ${next.title}`); }, 2600);
  }
}

function openDialog(lines, onDone) {
  state.dialog = { lines, index: 0, onDone: onDone || null };
  sfx.talk();
}
function advanceDialog() {
  if (!state.dialog) return;
  state.dialog.index++;
  sfx.talk();
  if (state.dialog.index >= state.dialog.lines.length) {
    const done = state.dialog.onDone;
    state.dialog = null;
    if (done) done();
  }
}

// --- interaction ------------------------------------------------------------

function nearestNpc(range) {
  let best = null, bestD = range;
  for (const n of npcs) {
    if (state.passengerAboard && n.id === "wren") continue;
    const d = Math.hypot(n.x - state.player.x, n.y - state.player.y);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

function interactPrompt() {
  if (state.dialog) return "E / Click — continue";
  const p = state.player, q = currentQuest();
  if (p.inCart) {
    if (q && q.id === "passenger" && state.passengerAboard &&
        Math.hypot(p.x - 2380, p.y - 3220) < 300) return "E — let Wren off at Gull Harbor";
    return "F — step out of the ember cart";
  }
  if (Math.hypot(p.x - state.cart.x, p.y - state.cart.y) < 95) return "F — drive the ember cart";
  if (q && q.id === "lighthouse" && Math.hypot(p.x - 3380, p.y - 3240) < 150)
    return "E — light the Ember Lighthouse";
  const npc = nearestNpc(95);
  if (npc) return `E — talk to ${npc.name}`;
  return "";
}

function doInteract() {
  if (state.dialog) { advanceDialog(); return; }
  const p = state.player, q = currentQuest();
  if (p.inCart) {
    if (q && q.id === "passenger" && state.passengerAboard &&
        Math.hypot(p.x - 2380, p.y - 3220) < 300) {
      state.passengerAboard = false;
      const wren = npcs.find((n) => n.id === "wren");
      wren.x = p.x + 80; wren.y = p.y + 30; wren.home = [2380, 3180];
      exitCart();
      openDialog(DIALOGS.wrenHarbor, completeQuest);
    }
    return;
  }
  if (q && q.id === "lighthouse" && Math.hypot(p.x - 3380, p.y - 3240) < 150) {
    state.lighthouseLit = true;
    burst(3380, 2960, "#ffd977", 70, 260, 1.6, 5);
    completeQuest();
    return;
  }
  const npc = nearestNpc(95);
  if (!npc) return;
  npc.facing = Math.atan2(p.y - npc.y, p.x - npc.x);
  if (npc.id === "mara" && q && q.id === "parcel") {
    openDialog(DIALOGS.mara, completeQuest);
  } else if (npc.id === "mara" && q && q.id === "crystals" && state.crystalsHeld >= 5) {
    openDialog(DIALOGS.mara2, completeQuest);
  } else if (npc.id === "wren" && q && q.id === "passenger" && !state.passengerAboard) {
    if (Math.hypot(state.cart.x - p.x, state.cart.y - p.y) < 260) {
      openDialog(DIALOGS.wren, () => {
        state.passengerAboard = true;
        toast("Wren climbed in. Drive her to Gull Harbor, south on the coast road.");
        refreshQuestMarks();
      });
    } else {
      openDialog([["Ferrywoman Wren", "Bring the ember cart here first, traveller — it is parked by the plaza fountain."]]);
    }
  } else if (npc.id === "keeper") {
    openDialog(DIALOGS.keeper);
  } else if (npc.id === "bram") {
    openDialog(DIALOGS.bram);
  } else if (npc.id === "mara") {
    openDialog([["Elder Mara", "The vale keeps its embers for those who walk it kindly. Follow your gold marker."]]);
  } else if (npc.id === "wren") {
    openDialog([["Ferrywoman Wren", "Tide waits for no one, but a good cart beats a slow ferry."]]);
  } else {
    const line = DIALOGS.townsfolk[Math.floor(Math.random() * DIALOGS.townsfolk.length)];
    openDialog([line]);
  }
}

function enterCart() {
  state.player.inCart = true;
  state.cart.occupied = true;
  sfx.door();
  toast("Driving the ember cart — WASD to drive, F to step out.");
}
function exitCart() {
  const p = state.player, c = state.cart;
  p.inCart = false;
  c.occupied = false;
  c.vx = 0; c.vy = 0;
  p.x = c.x + Math.cos(c.angle + Math.PI / 2) * 62;
  p.y = c.y + Math.sin(c.angle + Math.PI / 2) * 62;
  if (blockedAt(p.x, p.y, 16, false)) { p.x = c.x - 62; p.y = c.y; }
  sfx.door();
  setEngine(false, 0);
}

// --- update -----------------------------------------------------------------

function tryMove(entity, dx, dy, radius, vehicle) {
  if (!blockedAt(entity.x + dx, entity.y, radius, vehicle)) entity.x += dx;
  if (!blockedAt(entity.x, entity.y + dy, radius, vehicle)) entity.y += dy;
}

function updatePlayer(dt) {
  const p = state.player;
  p.swingCd = Math.max(0, p.swingCd - dt);
  p.swingT = Math.max(0, p.swingT - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);

  let ix = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
  let iy = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
  const len = Math.hypot(ix, iy) || 1;
  ix /= len; iy /= len;
  const wantsMove = ix !== 0 || iy !== 0;

  if (p.inCart) {
    const c = state.cart;
    const accel = 620, maxSpeed = 470;
    c.vx += ix * accel * dt;
    c.vy += iy * accel * dt;
    const damp = Math.exp(-2.1 * dt);
    c.vx *= damp; c.vy *= damp;
    const speed = Math.hypot(c.vx, c.vy);
    if (speed > maxSpeed) { c.vx *= maxSpeed / speed; c.vy *= maxSpeed / speed; }
    const beforeX = c.x, beforeY = c.y;
    tryMove(c, c.vx * dt, c.vy * dt, 42, true);
    if (Math.abs(c.x - beforeX) < Math.abs(c.vx * dt) * 0.3) c.vx *= 0.4;
    if (Math.abs(c.y - beforeY) < Math.abs(c.vy * dt) * 0.3) c.vy *= 0.4;
    if (speed > 24) {
      const target = Math.atan2(c.vy, c.vx);
      let diff = target - c.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      c.angle += diff * Math.min(1, dt * 7);
      c.wheelSpin += speed * dt / 15;
      if (Math.random() < dt * 14)
        state.particles.push({ x: c.x - Math.cos(c.angle) * 58, y: c.y - Math.sin(c.angle) * 58 - 6,
          vx: -c.vx * 0.12, vy: -46, t: 0.9, maxT: 0.9, color: "rgba(240,235,225,0.75)", size: 7 });
    }
    p.x = c.x; p.y = c.y;
    p.moving = speed > 24;
    p.facing = c.angle;
    setEngine(true, Math.min(1, speed / maxSpeed));
    return;
  }
  setEngine(false, 0);

  const sprinting = (keys.has("shift")) && wantsMove && p.stamina > 1;
  if (sprinting) p.stamina = Math.max(0, p.stamina - 26 * dt);
  else p.stamina = Math.min(100, p.stamina + 17 * dt);
  const speed = sprinting ? 345 : 215;
  p.moving = wantsMove;
  if (wantsMove) {
    tryMove(p, ix * speed * dt, iy * speed * dt, 16, false);
    p.facing = Math.atan2(iy, ix);
    p.walkPhase += dt * (sprinting ? 13 : 9.5);
    p.stepT -= dt;
    if (p.stepT <= 0) { p.stepT = sprinting ? 0.24 : 0.34; sfx.step(); }
    if (sprinting && Math.random() < dt * 10)
      state.particles.push({ x: p.x, y: p.y + 14, vx: -ix * 40, vy: -18,
        t: 0.5, maxT: 0.5, color: "rgba(220,200,160,0.7)", size: 4 });
  }
  // Aim follows the mouse in world space
  p.aimAngle = Math.atan2(cam.y + mouse.y - (p.y - 16), cam.x + mouse.x - p.x);
  if (!wantsMove) p.facing = p.aimAngle;

  // Pickups
  for (const coin of state.coins) {
    if (!coin.taken && Math.hypot(coin.x - p.x, coin.y - p.y) < 42) {
      coin.taken = true; state.coinCount += 5; state.score += 50;
      sfx.coin(); burst(coin.x, coin.y - 12, "#f2c14e", 12, 110, 0.6, 3.5);
    }
  }
  const q = currentQuest();
  for (const crystal of state.crystals) {
    if (!crystal.taken && Math.hypot(crystal.x - p.x, crystal.y - p.y) < 48) {
      crystal.taken = true;
      if (q && q.id === "crystals") {
        state.crystalsHeld++;
        toast(`Ember crystal gathered (${state.crystalsHeld} / 5)`);
        if (state.crystalsHeld >= 5) toast("Five crystals! Return to Elder Mara in Pinehollow.");
      } else {
        state.coinCount += 15; toast("An ember crystal — sold to a collector for 15 coins.");
      }
      sfx.crystal(); burst(crystal.x, crystal.y - 20, "#ff9a4d", 26, 160, 0.9, 4);
    }
  }
  // Heal by the town fountain
  if (Math.hypot(p.x - 1080, p.y - 2380) < 190 && p.hp < p.maxHp) {
    p.hp = Math.min(p.maxHp, p.hp + 14 * dt);
  }
}

function swingSword() {
  const p = state.player;
  if (p.inCart || p.swingCd > 0 || state.dialog) return;
  p.swingT = 0.22;
  p.swingCd = 0.38;
  sfx.swing();
  for (const s of slimes) {
    if (s.hp <= 0) continue;
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d > 105) continue;
    let diff = Math.atan2(s.y - p.y, s.x - p.x) - p.aimAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > 1.25) continue;
    s.hp--; s.flash = 0.18;
    s.x += Math.cos(p.aimAngle) * 34;
    s.y += Math.sin(p.aimAngle) * 34;
    sfx.hit();
    burst(s.x, s.y - 18, "#9fe08a", 16, 150, 0.6, 4);
    if (s.hp <= 0) {
      burst(s.x, s.y - 16, "#7ddc6a", 34, 210, 0.9, 5);
      state.coinCount += 8;
      const q = currentQuest();
      if (s.ruin && q && q.id === "ruins") {
        state.slimesDefeated++;
        toast(`Ruin slime defeated (${state.slimesDefeated} / 3)`);
        if (state.slimesDefeated >= 3) completeQuest();
      } else {
        toast("Slime splatted! +8 coins");
      }
    }
  }
}

function updateNpcs(dt) {
  for (const n of npcs) {
    if (state.passengerAboard && n.id === "wren") continue;
    n.wanderT -= dt;
    if (n.wanderT <= 0) {
      n.wanderT = 2.4 + Math.random() * 3.4;
      n.tx = n.home[0] + (Math.random() - 0.5) * 240;
      n.ty = n.home[1] + (Math.random() - 0.5) * 180;
    }
    const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy);
    n.moving = d > 12;
    if (n.moving) {
      const vx = dx / d * 62 * dt, vy = dy / d * 62 * dt;
      tryMove(n, vx, vy, 15, false);
      n.facing = Math.atan2(dy, dx);
      n.walkPhase += dt * 7.5;
    }
  }
}

function updateSlimes(dt) {
  const p = state.player;
  for (const s of slimes) {
    if (s.hp <= 0) continue;
    s.flash = Math.max(0, s.flash - dt);
    s.attackCd = Math.max(0, s.attackCd - dt);
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    if (d < 330 && !p.inCart) {
      const vx = (p.x - s.x) / (d || 1) * 108 * dt;
      const vy = (p.y - s.y) / (d || 1) * 108 * dt;
      tryMove(s, vx, vy, 22, false);
    } else {
      const hx = s.homeX + Math.sin(state.elapsed * 0.4 + s.seed) * 70;
      const hy = s.homeY + Math.cos(state.elapsed * 0.33 + s.seed) * 50;
      const hd = Math.hypot(hx - s.x, hy - s.y);
      if (hd > 8) tryMove(s, (hx - s.x) / hd * 44 * dt, (hy - s.y) / hd * 44 * dt, 22, false);
    }
    if (d < 52 && s.attackCd <= 0 && !p.inCart) {
      s.attackCd = 1.05;
      p.hp -= 9;
      p.hurtT = 0.35;
      sfx.hurt();
      burst(p.x, p.y - 24, "#ff7a5c", 12, 130, 0.5, 4);
      if (p.hp <= 0) {
        p.hp = p.maxHp;
        p.x = 1080; p.y = 2520;
        toast("You wake by the Emberfall fountain, patched up and wiser.");
      }
    }
  }
}

function updateAmbient(dt) {
  // Day cycle: a full turn every four minutes
  if (!state.shotMode) state.dayTime = (state.dayTime + dt / 240) % 1;
  const sun = Math.sin(state.dayTime * Math.PI * 2); // 1 noon, -1 midnight
  state.night = Math.max(0, Math.min(1, (0.18 - sun) / 0.75));
  tickAmbient(dt, state.night > 0.5);

  // Occasional light rain
  state.rainTimer -= dt;
  if (state.rainTimer <= 0) {
    state.rain = state.rain > 0 ? 0 : 1;
    state.rainTimer = state.rain ? 26 : 70 + Math.random() * 70;
    if (state.rain) toast("A soft rain drifts over the vale.");
  }
  // Fireflies and drifting leaves
  if (Math.random() < dt * (state.night > 0.4 ? 7 : 2.4)) {
    const a = Math.random() * Math.PI * 2, r = 180 + Math.random() * 520;
    state.particles.push({
      x: state.player.x + Math.cos(a) * r, y: state.player.y + Math.sin(a) * r * 0.7,
      vx: (Math.random() - 0.5) * 26, vy: -8 - Math.random() * 16,
      t: 2.6, maxT: 2.6,
      color: state.night > 0.4 ? "rgba(255,230,140,0.95)" : "rgba(150,190,90,0.8)",
      size: state.night > 0.4 ? 3 : 4.5,
    });
  }
  for (const pt of state.particles) {
    pt.t -= dt;
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += (pt.color.includes("240") ? -22 : 26) * dt;
  }
  state.particles = state.particles.filter((pt) => pt.t > 0);
  if (state.toast) { state.toast.t -= dt; if (state.toast.t <= 0) state.toast = null; }
}

function update(dt) {
  state.elapsed += dt;
  if (state.mode !== "play") return;
  state.playSeconds += dt;
  if (!state.dialog && !state.mapOpen && !state.shotMode) {
    updatePlayer(dt);
    updateSlimes(dt);
    updateNpcs(dt);
  }
  updateAmbient(dt);
  // Camera follows, clamped to the world
  const p = state.player;
  cam.x += (p.x - VIEW.w / 2 - cam.x) * Math.min(1, dt * 5);
  cam.y += (p.y - VIEW.h / 2 - cam.y) * Math.min(1, dt * 5);
  cam.x = Math.max(0, Math.min(WORLD.w - VIEW.w, cam.x));
  cam.y = Math.max(0, Math.min(WORLD.h - VIEW.h, cam.y));
}

// --- HUD --------------------------------------------------------------------

function panel(x, y, w, h, alpha) {
  ctx.fillStyle = `rgba(28,20,13,${alpha == null ? 0.78 : alpha})`;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,217,150,0.55)"; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}

function bar(x, y, w, h, frac, color, label) {
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.01) { roundRect(ctx, x + 2, y + 2, (w - 4) * Math.max(0, Math.min(1, frac)), h - 4, (h - 4) / 2); ctx.fill(); }
  ctx.font = "700 13px Georgia, serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff3d6";
  ctx.fillText(label, x + 10, y + h / 2 + 1);
}

function wrapText(text, x, y, maxWidth, lineHeight, font, color) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = "left"; ctx.textBaseline = "top";
  const words = text.split(" ");
  let line = "", lines = 0;
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight); lines++; line = word;
    } else line = test;
  }
  if (line) { ctx.fillText(line, x, y + lines * lineHeight); lines++; }
  return lines;
}

function drawMinimap() {
  const mw = 232, mh = 174, x = VIEW.w - mw - 18, y = 18;
  panel(x - 8, y - 8, mw + 16, mh + 40, 0.82);
  const sx = mw / WORLD.w, sy = mh / WORLD.h;
  // Land and water in miniature
  ctx.fillStyle = "#7fae56"; ctx.fillRect(x, y, mw, mh);
  ctx.fillStyle = "#eef3f6"; ctx.fillRect(x, y, 62, 52);
  ctx.fillStyle = "#ecca8d"; ctx.fillRect(x + mw * 0.7, y + mh * 0.56, mw * 0.3, mh * 0.44);
  ctx.fillStyle = "#4d9db8";
  ctx.beginPath(); ctx.ellipse(x + LAKE.x * sx, y + LAKE.y * sy, LAKE.rx * sx, LAKE.ry * sy, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#4d9db8"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath();
  RIVER.forEach(([rx, ry], i) => i ? ctx.lineTo(x + rx * sx, y + ry * sy) : ctx.moveTo(x + rx * sx, y + ry * sy));
  ctx.stroke();
  ctx.fillRect(x + 1900 * sx, y + 3400 * sy, mw - 1900 * sx, mh - 3400 * sy);
  // Roads
  ctx.strokeStyle = "#e8d3a0"; ctx.lineWidth = 3;
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([rx, ry], i) => i ? ctx.lineTo(x + rx * sx, y + ry * sy) : ctx.moveTo(x + rx * sx, y + ry * sy));
    ctx.stroke();
  }
  // Landmarks
  for (const lm of LANDMARKS) {
    ctx.fillStyle = "#fff3d6";
    ctx.beginPath(); ctx.arc(x + lm.x * sx, y + lm.y * sy, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#5f4028"; ctx.lineWidth = 1.4; ctx.stroke();
  }
  // Waypoint star
  const wp = waypoint();
  if (wp) {
    const pulse = 7 + Math.sin(state.elapsed * 5) * 2;
    ctx.fillStyle = "#ffcf4d";
    ctx.beginPath(); ctx.arc(x + wp.x * sx, y + wp.y * sy, pulse, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 2.4; ctx.stroke();
    labelText(ctx, "★", x + wp.x * sx, y + wp.y * sy + 1, 13, "#5f4028");
  }
  // Player arrow
  const px = x + state.player.x * sx, py = y + state.player.y * sy;
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.player.facing);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, -6); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#2e7d74"; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  ctx.font = "700 14px Georgia, serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffe9b8";
  ctx.fillText("EMBERFALL VALE", x + 2, y + mh + 17);
  ctx.textAlign = "right";
  ctx.fillText("M — map", x + mw - 2, y + mh + 17);
}

function drawHud() {
  const p = state.player, q = currentQuest();
  // Quest panel
  panel(18, 18, 392, q ? 132 : 84);
  ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillStyle = "#ffcf4d";
  ctx.font = "700 14px Georgia, serif";
  ctx.fillText(q ? `QUEST ${state.questIndex + 1} OF 5` : "QUESTS COMPLETE", 36, 32);
  ctx.fillStyle = "#fff6e0";
  ctx.font = "700 23px Georgia, serif";
  ctx.fillText(q ? q.title : "The Vale at Peace", 36, 50);
  if (q) {
    wrapText(q.objective, 36, 82, 356, 19, "16px Georgia, serif", "#f0dfbc");
    ctx.fillStyle = "#ffd977";
    ctx.font = "700 15px Georgia, serif";
    ctx.fillText(questProgressText(state), 36, 122);
  }
  // Waypoint distance under the panel
  const wp = waypoint();
  if (wp) {
    const d = Math.round(Math.hypot(wp.x - p.x, wp.y - p.y) / 10);
    const ang = Math.atan2(wp.y - p.y, wp.x - p.x);
    panel(18, 160, 212, 40, 0.7);
    ctx.save(); ctx.translate(42, 180); ctx.rotate(ang);
    ctx.fillStyle = "#ffcf4d";
    ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-7, -7); ctx.lineTo(-7, 7); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#fff3d6"; ctx.font = "700 16px Georgia, serif";
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(`Marker: ${d} paces`, 64, 181);
  }
  // Vitals bottom-left
  panel(18, VIEW.h - 118, 318, 100, 0.78);
  bar(36, VIEW.h - 102, 282, 22, p.hp / p.maxHp, "#d9534a", `HP  ${Math.ceil(p.hp)} / ${p.maxHp}`);
  bar(36, VIEW.h - 72, 282, 18, p.stamina / 100, "#7ddc6a", "Stamina (Shift to sprint)");
  ctx.fillStyle = "#ffd977"; ctx.font = "700 19px Georgia, serif";
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText(`● ${state.coinCount} coins`, 36, VIEW.h - 36);
  ctx.fillStyle = "#ffb066";
  ctx.fillText(`◆ ${state.crystalsHeld} crystals`, 176, VIEW.h - 36);
  // Clock bottom-right
  const hours = (6 + state.dayTime * 24) % 24;
  const hh = Math.floor(hours), mm = Math.floor((hours - hh) * 60);
  const phase = state.night > 0.65 ? "Night" : state.night > 0.25 ? "Dusk" : hours < 11 ? "Morning" : hours < 16 ? "Midday" : "Afternoon";
  panel(VIEW.w - 218, VIEW.h - 66, 200, 48, 0.78);
  ctx.fillStyle = state.night > 0.5 ? "#cfe0ff" : "#ffd977";
  ctx.font = "700 20px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText(`${state.night > 0.5 ? "☾" : "☀"} ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}  ${phase}`, VIEW.w - 118, VIEW.h - 41);
  drawMinimap();
  // Context prompt
  const prompt = interactPrompt();
  if (prompt && !state.dialog) {
    ctx.font = "700 20px Georgia, serif";
    const w = ctx.measureText(prompt).width + 44;
    panel(VIEW.w / 2 - w / 2, VIEW.h - 92, w, 44, 0.85);
    ctx.fillStyle = "#fff6e0"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(prompt, VIEW.w / 2, VIEW.h - 69);
  }
  if (state.toast) {
    ctx.font = "700 21px Georgia, serif";
    const w = Math.min(900, ctx.measureText(state.toast.text).width + 52);
    const alpha = Math.min(1, state.toast.t / 0.6);
    panel(VIEW.w / 2 - w / 2, 24, w, 48, 0.88 * alpha);
    ctx.fillStyle = `rgba(255,246,224,${alpha})`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(state.toast.text, VIEW.w / 2, 49);
  }
}

function drawDialog() {
  if (!state.dialog) return;
  const [speaker, text] = state.dialog.lines[state.dialog.index];
  panel(258, VIEW.h - 196, VIEW.w - 516, 148, 0.94);
  ctx.fillStyle = "#ffcf4d";
  ctx.font = "700 15px Georgia, serif"; ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillText(speaker.toUpperCase(), 290, VIEW.h - 178);
  wrapText(text, 290, VIEW.h - 150, VIEW.w - 580, 27, "22px Georgia, serif", "#fff6e0");
  ctx.fillStyle = "#cbb489";
  ctx.font = "700 15px Georgia, serif"; ctx.textAlign = "right";
  const more = state.dialog.index + 1 < state.dialog.lines.length;
  ctx.fillText(more ? "E / Click — next ▸" : "E / Click — close ▸", VIEW.w - 290, VIEW.h - 78);
}

// --- full map ---------------------------------------------------------------

function drawFullMap() {
  ctx.fillStyle = "rgba(20,14,9,0.72)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const mx = 90, my = 56, mw = 880, mh = 660;
  const sx = mw / WORLD.w, sy = mh / WORLD.h;
  // Parchment
  ctx.fillStyle = "#ecd9ac";
  roundRect(ctx, mx - 14, my - 14, mw + 28, mh + 28, 18); ctx.fill();
  ctx.strokeStyle = "#8a6844"; ctx.lineWidth = 4;
  roundRect(ctx, mx - 14, my - 14, mw + 28, mh + 28, 18); ctx.stroke();
  ctx.save();
  roundRect(ctx, mx, my, mw, mh, 10); ctx.clip();
  ctx.fillStyle = "#9cc06e"; ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = "#eef3f6";
  ctx.beginPath();
  ctx.moveTo(mx, my); ctx.lineTo(mx + 275, my); ctx.lineTo(mx + 55, my + 248); ctx.lineTo(mx, my + 248);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ecca8d";
  ctx.beginPath();
  ctx.moveTo(mx + 3180 * sx, my + 1850 * sy);
  ctx.lineTo(mx + mw, my + 1850 * sy);
  ctx.lineTo(mx + mw, my + mh);
  ctx.lineTo(mx + 3420 * sx, my + mh);
  ctx.lineTo(mx + 3280 * sx, my + 2600 * sy);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#d9a84e";
  ctx.fillRect(mx + 330 * sx, my + 1330 * sy, 560 * sx, 600 * sy);
  // Forest stipple
  ctx.fillStyle = "rgba(46,100,52,0.55)";
  const rnd = seededRandom(777);
  for (let i = 0; i < 260; i++) {
    const fx = 1750 + rnd() * 2850, fy = 120 + rnd() * 1550;
    ctx.beginPath(); ctx.arc(mx + fx * sx, my + fy * sy, 5 + rnd() * 5, 0, Math.PI * 2); ctx.fill();
  }
  // Water
  ctx.fillStyle = "#5aa7c4";
  ctx.beginPath(); ctx.ellipse(mx + LAKE.x * sx, my + LAKE.y * sy, LAKE.rx * sx, LAKE.ry * sy, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#5aa7c4"; ctx.lineWidth = 30; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath();
  RIVER.forEach(([rx, ry], i) => i ? ctx.lineTo(mx + rx * sx, my + ry * sy) : ctx.moveTo(mx + rx * sx, my + ry * sy));
  ctx.stroke();
  ctx.fillRect(mx + 1900 * sx, my + 3400 * sy, mw - 1900 * sx, mh - 3400 * sy);
  // Roads with a route highlight to the waypoint
  ctx.strokeStyle = "#b98d54"; ctx.lineWidth = 9;
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([rx, ry], i) => i ? ctx.lineTo(mx + rx * sx, my + ry * sy) : ctx.moveTo(mx + rx * sx, my + ry * sy));
    ctx.stroke();
  }
  ctx.strokeStyle = "#f6e7c8"; ctx.lineWidth = 5;
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([rx, ry], i) => i ? ctx.lineTo(mx + rx * sx, my + ry * sy) : ctx.moveTo(mx + rx * sx, my + ry * sy));
    ctx.stroke();
  }
  // Bridge mark
  ctx.fillStyle = "#8a6844";
  ctx.fillRect(mx + BRIDGE.x * sx, my + BRIDGE.y * sy, BRIDGE.w * sx, Math.max(8, BRIDGE.h * sy));
  // Landmark pins and names
  for (const lm of LANDMARKS) {
    const lx = mx + lm.x * sx, ly = my + lm.y * sy;
    ctx.fillStyle = "#c0453a";
    ctx.beginPath(); ctx.arc(lx, ly, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff6e0"; ctx.lineWidth = 2.5; ctx.stroke();
    const above = lm.id === "lake" || lm.id === "harbor" || lm.id === "lighthouse";
    labelText(ctx, lm.name, lx, ly + (above ? -24 : 26), 21, "#fff6e0");
  }
  // Waypoint and player
  const wp = waypoint();
  if (wp) {
    const wx = mx + wp.x * sx, wy = my + wp.y * sy;
    ctx.strokeStyle = "rgba(255,180,40,0.85)"; ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(mx + state.player.x * sx, my + state.player.y * sy);
    ctx.lineTo(wx, wy);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#ffcf4d";
    ctx.beginPath(); ctx.arc(wx, wy, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 3; ctx.stroke();
    labelText(ctx, "★", wx, wy + 1, 20, "#5f4028");
  }
  const px = mx + state.player.x * sx, py = my + state.player.y * sy;
  ctx.fillStyle = "#2e7d74";
  ctx.beginPath(); ctx.arc(px, py, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3.5; ctx.stroke();
  labelText(ctx, "YOU", px, py - 26, 16, "#ffffff");
  ctx.restore();
  // Side legend
  const lx = mx + mw + 44;
  panel(lx - 14, my - 14, 232, mh + 28, 0.88);
  ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillStyle = "#ffcf4d"; ctx.font = "700 15px Georgia, serif";
  ctx.fillText("MAP OF THE VALE", lx, my + 6);
  ctx.fillStyle = "#fff6e0"; ctx.font = "700 25px Georgia, serif";
  ctx.fillText("Emberfall Vale", lx, my + 28);
  const q = currentQuest();
  let ly = my + 82;
  if (q) {
    ctx.fillStyle = "#ffcf4d"; ctx.font = "700 14px Georgia, serif";
    ctx.fillText("CURRENT QUEST", lx, ly); ly += 22;
    ctx.fillStyle = "#fff6e0"; ctx.font = "700 19px Georgia, serif";
    ly += wrapText(q.title, lx, ly, 196, 24, "700 19px Georgia, serif", "#fff6e0") * 24 + 6;
    ly += wrapText(q.objective, lx, ly, 196, 20, "15px Georgia, serif", "#f0dfbc") * 20 + 8;
    ctx.fillStyle = "#ffd977"; ctx.font = "700 14px Georgia, serif";
    ly += wrapText(questProgressText(state), lx, ly, 196, 19, "700 14px Georgia, serif", "#ffd977") * 19 + 16;
  }
  ctx.fillStyle = "#f0dfbc"; ctx.font = "16px Georgia, serif";
  const legend = ["★  quest marker", "●  you are here", "●  landmark", "—  road / cart route", "", "WASD — walk / drive", "Shift — sprint", "Click — sword swing", "E — talk / use", "F — ember cart", "M — close map", "P — pause"];
  for (const line of legend) { ctx.fillText(line, lx, ly); ly += 24; }
  ctx.fillStyle = "#cbb489"; ctx.font = "700 15px Georgia, serif";
  ctx.fillText("Press M or Esc to return", lx, my + mh - 24);
}

// --- title, pause, win ------------------------------------------------------

function drawTitle() {
  // The vale itself drifts behind the title
  const drift = state.shotMode ? 0 : (state.elapsed * 14) % 900;
  cam.x = 420 + drift;
  cam.y = 1900;
  drawScene();
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, "rgba(24,16,10,0.55)");
  grad.addColorStop(0.55, "rgba(24,16,10,0.34)");
  grad.addColorStop(1, "rgba(24,16,10,0.78)");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  labelText(ctx, "EMBERFALL VALE", VIEW.w / 2, 168, 92, "#ffe9b8");
  labelText(ctx, "An open-world adventure of parcels, crystals, slimes and one dark lighthouse", VIEW.w / 2, 232, 24, "#fff6e0");
  panel(VIEW.w / 2 - 360, 286, 720, 300, 0.92);
  ctx.textAlign = "left"; ctx.textBaseline = "top";
  const rows = [
    ["WASD / Arrows", "walk the vale (8 directions)"],
    ["Shift", "sprint — watch your stamina"],
    ["Mouse + Click", "aim and swing your sword"],
    ["E", "talk, deliver, light the lamp"],
    ["F", "climb into the ember cart and drive"],
    ["M", "full map with roads and quest marker"],
    ["P / Esc", "pause"],
  ];
  rows.forEach(([key, what], i) => {
    const y = 312 + i * 38;
    ctx.fillStyle = "#ffcf4d"; ctx.font = "700 20px Georgia, serif";
    ctx.fillText(key, VIEW.w / 2 - 320, y);
    ctx.fillStyle = "#fff6e0"; ctx.font = "20px Georgia, serif";
    ctx.fillText(what, VIEW.w / 2 - 80, y);
  });
  const pulse = 1 + Math.sin(state.elapsed * 3.4) * 0.03;
  ctx.save();
  ctx.translate(VIEW.w / 2, 660); ctx.scale(pulse, pulse);
  ctx.fillStyle = "#c4503f";
  roundRect(ctx, -210, -34, 420, 68, 16); ctx.fill();
  ctx.strokeStyle = "#ffd977"; ctx.lineWidth = 3;
  roundRect(ctx, -210, -34, 420, 68, 16); ctx.stroke();
  labelText(ctx, "Press ENTER to begin", 0, 2, 30, "#fff6e0");
  ctx.restore();
  labelText(ctx, "Five quests cross town, forest, lake, ruins, harbour and lighthouse. No downloads, no network — just the vale.", VIEW.w / 2, 742, 17, "#e8d3a0");
}

function drawPause() {
  ctx.fillStyle = "rgba(20,14,9,0.66)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(VIEW.w / 2 - 260, 240, 520, 320, 0.92);
  labelText(ctx, "Paused", VIEW.w / 2, 310, 52, "#ffe9b8");
  labelText(ctx, "The vale holds its breath.", VIEW.w / 2, 362, 21, "#f0dfbc");
  const rows = ["P / Esc — resume", "M — map of the vale", "WASD — walk · Shift — sprint", "Click — sword · E — talk · F — cart"];
  rows.forEach((row, i) => labelText(ctx, row, VIEW.w / 2, 420 + i * 36, 20, "#fff6e0"));
}

function drawWin() {
  drawScene();
  ctx.fillStyle = "rgba(24,16,10,0.62)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  labelText(ctx, "★ THE EMBER BURNS ★", VIEW.w / 2, 190, 64, "#ffe9b8");
  labelText(ctx, "The lighthouse shines over Gull Harbor, and every road home is lit.", VIEW.w / 2, 250, 24, "#fff6e0");
  panel(VIEW.w / 2 - 300, 300, 600, 252, 0.9);
  const mins = Math.floor(state.playSeconds / 60), secs = Math.floor(state.playSeconds % 60);
  const rows = [
    ["Quests completed", "5 of 5"],
    ["Coins gathered", String(state.coinCount)],
    ["Crystals returned", String(state.crystalsHeld)],
    ["Time in the vale", `${mins}m ${String(secs).padStart(2, "0")}s`],
    ["Final score", String(state.score + state.coinCount * 5)],
  ];
  rows.forEach(([k, v], i) => {
    const y = 336 + i * 42;
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#f0dfbc"; ctx.font = "21px Georgia, serif";
    ctx.fillText(k, VIEW.w / 2 - 240, y);
    ctx.textAlign = "right";
    ctx.fillStyle = "#ffd977"; ctx.font = "700 23px Georgia, serif";
    ctx.fillText(v, VIEW.w / 2 + 240, y);
  });
  labelText(ctx, "Press ENTER to keep wandering the vale", VIEW.w / 2, 640, 24, "#fff6e0");
}

// --- scene ------------------------------------------------------------------

function drawScene() {
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawWorld(ctx, state, cam, VIEW);
  const visible = (x, y, m) => x > cam.x - m && x < cam.x + VIEW.w + m && y > cam.y - m && y < cam.y + VIEW.h + m;
  for (const coin of state.coins) if (!coin.taken && visible(coin.x, coin.y, 60)) drawCoin(ctx, coin, state.elapsed);
  for (const crystal of state.crystals) if (!crystal.taken && visible(crystal.x, crystal.y, 80)) drawCrystal(ctx, crystal, state.elapsed);
  const actors = [];
  for (const n of npcs) {
    if (state.passengerAboard && n.id === "wren") continue;
    if (visible(n.x, n.y, 90)) actors.push({ y: n.y, draw: () => drawNpc(ctx, n, state.elapsed) });
  }
  for (const s of slimes) if (s.hp > 0 && visible(s.x, s.y, 90)) actors.push({ y: s.y, draw: () => drawSlime(ctx, s, state.elapsed) });
  if (visible(state.cart.x, state.cart.y, 130))
    actors.push({ y: state.cart.y + 18, draw: () => drawCart(ctx, state.cart, state.elapsed, state.passengerAboard) });
  if (!state.player.inCart && state.mode !== "title")
    actors.push({ y: state.player.y, draw: () => drawPlayer(ctx, state.player, state.elapsed) });
  actors.sort((a, b) => a.y - b.y);
  for (const a of actors) a.draw();
  // Particles
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.t / pt.maxT));
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Waypoint beacon in the world
  const wp = waypoint();
  if (wp && state.mode === "play" && visible(wp.x, wp.y, 200) &&
      Math.hypot(wp.x - state.player.x, wp.y - state.player.y) > 210) {
    const bob = Math.sin(state.elapsed * 3.6) * 7;
    ctx.fillStyle = "rgba(255,207,77,0.28)";
    ctx.beginPath(); ctx.ellipse(wp.x, wp.y + 8, 44, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffcf4d";
    ctx.beginPath();
    ctx.moveTo(wp.x, wp.y - 118 + bob);
    ctx.lineTo(wp.x - 19, wp.y - 152 + bob);
    ctx.lineTo(wp.x + 19, wp.y - 152 + bob);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.restore();

  // Night wash, then rain streaks
  if (state.night > 0.02) {
    ctx.fillStyle = `rgba(16,24,58,${state.night * 0.42})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  if (state.rain > 0 && state.mode === "play") {
    ctx.strokeStyle = "rgba(190,220,240,0.5)";
    ctx.lineWidth = 2; ctx.lineCap = "round";
    const rnd = seededRandom(99);
    for (let i = 0; i < 130; i++) {
      const rx = rnd() * VIEW.w;
      const ry = (rnd() * VIEW.h + state.elapsed * 620) % VIEW.h;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 17); ctx.stroke();
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  if (state.mode === "title") { drawTitle(); return; }
  drawScene();
  if (state.mapOpen) drawFullMap();
  else { drawHud(); drawDialog(); }
  if (state.mode === "pause") drawPause();
  if (state.mode === "win") drawWin();
}

// --- deterministic screenshot states -----------------------------------------
// #shot=town | map | bridge | lighthouse places the traveller, cart, quest
// and time of day exactly, so marketing renders are reproducible. These are
// ordinary game states reached through the same update/draw path.

function applyShot(name) {
  state.shotMode = true;
  state.mode = "play";
  state.rain = 0;
  state.rainTimer = 9999;
  const p = state.player;
  if (name === "town") {
    state.dayTime = 0.30; state.questIndex = 0;
    p.x = 1028; p.y = 2492; p.facing = 0.5; p.aimAngle = 0.5;
    state.cart.x = 1252; state.cart.y = 2446; state.cart.angle = -0.18;
    const wren = npcs.find((n) => n.id === "wren"); wren.x = 1152; wren.y = 2388; wren.facing = 2.4;
    const bram = npcs.find((n) => n.id === "bram"); bram.x = 938; bram.y = 2348; bram.facing = 0.7;
    const mira = npcs.find((n) => n.id === "mira"); mira.x = 908; mira.y = 2522; mira.facing = 0.2;
    const tomas = npcs.find((n) => n.id === "tomas"); tomas.x = 1408; tomas.y = 2408; tomas.facing = 3.0;
    cam.x = p.x - VIEW.w / 2; cam.y = p.y - VIEW.h / 2;
  } else if (name === "map") {
    state.dayTime = 0.30; state.questIndex = 1; state.crystalsHeld = 2;
    p.x = 1980; p.y = 1300;
    state.mapOpen = true;
    cam.x = p.x - VIEW.w / 2; cam.y = p.y - VIEW.h / 2;
  } else if (name === "bridge") {
    state.dayTime = 0.42; state.questIndex = 3; state.passengerAboard = true;
    state.cart.x = 2565; state.cart.y = 2058; state.cart.angle = 0.04;
    state.cart.occupied = true; state.cart.wheelSpin = 2.2;
    p.inCart = true; p.x = state.cart.x; p.y = state.cart.y; p.facing = 0.04;
    cam.x = p.x - VIEW.w / 2; cam.y = p.y - VIEW.h / 2;
  } else if (name === "lighthouse") {
    state.dayTime = 0.56; state.questIndex = 4; state.lighthouseLit = true;
    p.x = 3258; p.y = 3306; p.facing = -0.7; p.aimAngle = -0.7;
    state.cart.x = 3096; state.cart.y = 3346; state.cart.angle = 0.14;
    const keeper = npcs.find((n) => n.id === "keeper");
    keeper.x = 3332; keeper.y = 3298; keeper.facing = 2.8;
    cam.x = 2760; cam.y = 2736;
    state.dialog = { lines: DIALOGS.keeper, index: 0, onDone: null };
  }
  cam.x = Math.max(0, Math.min(WORLD.w - VIEW.w, cam.x));
  cam.y = Math.max(0, Math.min(WORLD.h - VIEW.h, cam.y));
  const sun = Math.sin(state.dayTime * Math.PI * 2);
  state.night = Math.max(0, Math.min(1, (0.18 - sun) / 0.75));
  refreshQuestMarks();
  // A few settled fireflies/embers so stills feel alive
  const rnd = seededRandom(2026);
  for (let i = 0; i < 26; i++) {
    state.particles.push({
      x: cam.x + rnd() * VIEW.w, y: cam.y + rnd() * VIEW.h,
      vx: 0, vy: -6, t: 3, maxT: 3,
      color: state.night > 0.35 ? "rgba(255,230,140,0.95)" : "rgba(255,220,150,0.8)",
      size: 3,
    });
  }
}

// --- input --------------------------------------------------------------------

function startGame() {
  ensureAudio();
  if (state.mode === "title") {
    state.mode = "play";
    state.startedAt = performance.now();
    cam.x = Math.max(0, Math.min(WORLD.w - VIEW.w, state.player.x - VIEW.w / 2));
    cam.y = Math.max(0, Math.min(WORLD.h - VIEW.h, state.player.y - VIEW.h / 2));
    toast("Quest: A Parcel for Pinehollow — follow the gold marker north.");
    refreshQuestMarks();
  } else if (state.mode === "win") {
    state.mode = "play";
    toast("The vale is yours to wander. The lamp keeps shining.");
  }
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  ensureAudio();
  keys.add(key);
  if (event.repeat) return;
  if (key === "enter") { startGame(); return; }
  if (state.mode === "title") return;
  if (key === "p" || (key === "escape" && !state.mapOpen)) {
    state.mode = state.mode === "pause" ? "play" : "pause";
    return;
  }
  if (state.mode !== "play") return;
  if (key === "m") { state.mapOpen = !state.mapOpen; return; }
  if (key === "escape" && state.mapOpen) { state.mapOpen = false; return; }
  if (state.mapOpen) return;
  if (key === "e") doInteract();
  if (key === "f") {
    if (state.player.inCart) exitCart();
    else if (!state.dialog && Math.hypot(state.player.x - state.cart.x, state.player.y - state.cart.y) < 95) enterCart();
  }
});
window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());

canvas.addEventListener("mousemove", (event) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (event.clientX - rect.left) / rect.width * VIEW.w;
  mouse.y = (event.clientY - rect.top) / rect.height * VIEW.h;
});
canvas.addEventListener("mousedown", (event) => {
  ensureAudio();
  mouse.down = true;
  if (state.mode === "title" || state.mode === "win") { startGame(); return; }
  if (state.mode !== "play" || state.mapOpen) return;
  if (state.dialog) { advanceDialog(); return; }
  swingSword();
});
window.addEventListener("mouseup", () => { mouse.down = false; });

// --- boot and loop --------------------------------------------------------------

const shotMatch = /shot=([a-z]+)/.exec(window.location.hash || "");
if (shotMatch) applyShot(shotMatch[1]);
else refreshQuestMarks();

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
