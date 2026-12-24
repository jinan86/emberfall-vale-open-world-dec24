// Painting the vale itself: ground, water, roads, the bridge, buildings,
// trees and landmark signs. Actors live in render-actors.js; this module
// only knows about the land and what stands on it.

import {
  WORLD, ROADS, BRIDGE, LAKE, RIVER, SEA_Y, MOUNTAINS, BUILDINGS, LAMPS,
  RUIN_PILLARS, LANDMARKS, seededRandom,
} from "./world-data.js";

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function labelText(ctx, text, x, y, size, fill) {
  ctx.font = `700 ${size}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = Math.min(8, Math.max(3, size / 5));
  ctx.strokeStyle = "rgba(43,28,16,0.85)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill || "#fff3d6";
  ctx.fillText(text, x, y);
}

// --- ground ---------------------------------------------------------------

function paintGround(ctx, cam, view) {
  ctx.fillStyle = "#77a653";
  ctx.fillRect(cam.x, cam.y, view.w, view.h);

  // Deterministic meadow patches on a coarse grid, so the grass has texture
  // without storing a texture.
  const cell = 160;
  const x0 = Math.floor(cam.x / cell), x1 = Math.floor((cam.x + view.w) / cell);
  const y0 = Math.floor(cam.y / cell), y1 = Math.floor((cam.y + view.h) / cell);
  for (let gy = y0; gy <= y1; gy++) {
    for (let gx = x0; gx <= x1; gx++) {
      const rnd = seededRandom(gx * 73856093 ^ gy * 19349663);
      const tone = rnd();
      if (tone < 0.45) continue;
      ctx.fillStyle = tone < 0.72 ? "rgba(255,240,170,0.10)" : "rgba(38,80,34,0.12)";
      ctx.beginPath();
      ctx.ellipse(gx * cell + rnd() * cell, gy * cell + rnd() * cell,
        50 + rnd() * 80, 30 + rnd() * 46, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Snow country in the north-west, with a soft melt line of pale patches.
  ctx.fillStyle = "#e8eff2";
  ctx.beginPath();
  ctx.moveTo(-100, -100); ctx.lineTo(1500, -100); ctx.lineTo(300, 1350); ctx.lineTo(-100, 1350);
  ctx.closePath(); ctx.fill();

  // The Sunspire desert in the south-east.
  ctx.fillStyle = "#e8c483";
  ctx.beginPath();
  ctx.moveTo(3150, 1750); ctx.lineTo(WORLD.w + 100, 1750);
  ctx.lineTo(WORLD.w + 100, WORLD.h + 100); ctx.lineTo(3400, WORLD.h + 100);
  ctx.lineTo(3250, 2600); ctx.closePath(); ctx.fill();
  // Dune ripples
  ctx.strokeStyle = "rgba(190,140,70,0.35)";
  ctx.lineWidth = 5;
  for (let i = 0; i < 26; i++) {
    const rnd = seededRandom(9000 + i * 37);
    const dx = 3450 + rnd() * 1250, dy = 2050 + rnd() * 1350;
    if (dx < cam.x - 200 || dx > cam.x + view.w + 200 || dy < cam.y - 200 || dy > cam.y + view.h + 200) continue;
    ctx.beginPath();
    ctx.arc(dx, dy, 60 + rnd() * 90, Math.PI * 1.08, Math.PI * 1.72);
    ctx.stroke();
  }

  // Amber Fields: striped crop rows west of the north road.
  const fieldCols = ["#d9a84e", "#c98f3a", "#e4bc62", "#b9a44a"];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = fieldCols[i];
    ctx.fillRect(330 + i * 8, 1330 + i * 150, 560 - i * 30, 132);
    ctx.strokeStyle = "rgba(120,80,30,0.35)";
    ctx.lineWidth = 3;
    for (let r = 0; r < 6; r++) {
      ctx.beginPath();
      ctx.moveTo(340 + i * 8, 1352 + i * 150 + r * 21);
      ctx.lineTo(880 - i * 22, 1352 + i * 150 + r * 21);
      ctx.stroke();
    }
  }

  // Town plaza: a ring of warm stone around the fountain.
  ctx.fillStyle = "#cbb489";
  ctx.beginPath(); ctx.arc(1080, 2380, 215, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#a98f5f"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(1080, 2380, 215, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(169,143,95,0.55)"; ctx.lineWidth = 3;
  for (const r of [150, 90]) { ctx.beginPath(); ctx.arc(1080, 2380, r, 0, Math.PI * 2); ctx.stroke(); }
  // Village green and harbour quay
  ctx.fillStyle = "#8ab45e";
  ctx.beginPath(); ctx.arc(1560, 880, 170, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#b7a37e";
  ctx.fillRect(2050, 3140, 760, 190);
  ctx.strokeStyle = "rgba(110,88,55,0.5)"; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.moveTo(2050, 3162 + i * 21); ctx.lineTo(2810, 3162 + i * 21); ctx.stroke();
  }
}

// --- water ----------------------------------------------------------------

function paintWater(ctx, cam, view, t) {
  const waterGrad = "#3f92b0";
  ctx.fillStyle = waterGrad;

  // Lake Miren with a sandy shore
  ctx.fillStyle = "#e6d29a";
  ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx + 26, LAKE.ry + 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = waterGrad;
  ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2); ctx.fill();

  // The river south to the sea
  ctx.strokeStyle = "#e6d29a"; ctx.lineWidth = 205; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath();
  RIVER.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
  ctx.strokeStyle = "#3d8fae"; ctx.lineWidth = 176;
  ctx.beginPath();
  RIVER.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();

  // The sea along the south coast
  ctx.fillStyle = "#e6d29a";
  ctx.fillRect(1900, SEA_Y - 26, WORLD.w - 1900, 40);
  ctx.fillStyle = waterGrad;
  ctx.fillRect(1900, SEA_Y, WORLD.w - 1900, WORLD.h - SEA_Y + 60);

  // Animated sparkle strokes, placed by a fixed hash so they shimmer in
  // place rather than crawl.
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 3; ctx.lineCap = "round";
  for (let i = 0; i < 90; i++) {
    const rnd = seededRandom(4242 + i * 131);
    let x, y;
    if (i < 45) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.88;
      x = LAKE.x + Math.cos(a) * LAKE.rx * r; y = LAKE.y + Math.sin(a) * LAKE.ry * r; }
    else if (i < 75) { const seg = Math.floor(rnd() * (RIVER.length - 1)), f = rnd();
      x = RIVER[seg][0] + (RIVER[seg+1][0] - RIVER[seg][0]) * f + (rnd() - 0.5) * 90;
      y = RIVER[seg][1] + (RIVER[seg+1][1] - RIVER[seg][1]) * f; }
    else { x = 2050 + rnd() * 2600; y = SEA_Y + 30 + rnd() * 150; }
    if (x < cam.x - 60 || x > cam.x + view.w + 60 || y < cam.y - 60 || y > cam.y + view.h + 60) continue;
    const w = 16 + 10 * Math.sin(t * 1.7 + i * 1.3);
    ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x + w, y); ctx.stroke();
  }
}

// --- roads and bridge -----------------------------------------------------

function traceRoad(ctx, road) {
  ctx.beginPath();
  road.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
}

function paintRoads(ctx) {
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const road of ROADS) {
    ctx.strokeStyle = "#a98a5e"; ctx.lineWidth = 86; traceRoad(ctx, road);
    ctx.strokeStyle = "#d9bd8a"; ctx.lineWidth = 70; traceRoad(ctx, road);
    ctx.strokeStyle = "rgba(255,244,214,0.75)"; ctx.lineWidth = 5;
    ctx.setLineDash([26, 30]); traceRoad(ctx, road); ctx.setLineDash([]);
  }
}

function paintBridge(ctx) {
  const { x, y, w, h } = BRIDGE;
  // Stone piers in the water
  ctx.fillStyle = "#8d8578";
  for (const px of [x + 130, x + w / 2, x + w - 130]) {
    ctx.beginPath(); ctx.ellipse(px, y + h + 26, 58, 30, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(x + 8, y + h - 4, w, 26);
  // Deck
  ctx.fillStyle = "#c9b088";
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(120,90,55,0.45)"; ctx.lineWidth = 3;
  for (let i = 1; i < 12; i++) {
    ctx.beginPath(); ctx.moveTo(x + (w / 12) * i, y + 8); ctx.lineTo(x + (w / 12) * i, y + h - 8); ctx.stroke();
  }
  // The cart road runs straight across the deck, with worn wheel lines
  ctx.fillStyle = "#d9bd8a";
  ctx.fillRect(x, y + 34, w, h - 68);
  ctx.strokeStyle = "rgba(255,244,214,0.8)"; ctx.lineWidth = 5;
  ctx.setLineDash([26, 30]);
  ctx.beginPath(); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = "rgba(140,105,60,0.4)"; ctx.lineWidth = 7;
  for (const off of [-26, 26]) {
    ctx.beginPath(); ctx.moveTo(x, y + h / 2 + off); ctx.lineTo(x + w, y + h / 2 + off); ctx.stroke();
  }
  // Stone kerbs along both edges of the deck
  ctx.fillStyle = "#a99c86";
  ctx.fillRect(x, y, w, 14);
  ctx.fillRect(x, y + h - 14, w, 14);
  ctx.strokeStyle = "rgba(90,78,60,0.55)"; ctx.lineWidth = 2.5;
  for (let i = 1; i < 14; i++) {
    ctx.beginPath(); ctx.moveTo(x + (w / 14) * i, y); ctx.lineTo(x + (w / 14) * i, y + 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + (w / 14) * i, y + h - 14); ctx.lineTo(x + (w / 14) * i, y + h); ctx.stroke();
  }
  // Rails with posts
  for (const ry of [y + 10, y + h - 10]) {
    ctx.strokeStyle = "#7a5636"; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(x, ry); ctx.lineTo(x + w, ry); ctx.stroke();
    ctx.fillStyle = "#5f4028";
    for (let i = 0; i <= 10; i++) ctx.fillRect(x + (w / 10) * i - 6, ry - 13, 12, 26);
  }
  labelText(ctx, "Stonebridge", x + w / 2, y - 34, 30);
}

// --- buildings and landmarks ----------------------------------------------

function paintBuilding(ctx, b, night) {
  const x = b.x - b.w / 2, y = b.y - b.h / 2;
  ctx.fillStyle = "rgba(40,26,14,0.28)";
  roundRect(ctx, x + 10, y + 16, b.w, b.h, 12); ctx.fill();
  ctx.fillStyle = b.wall;
  roundRect(ctx, x, y, b.w, b.h, 10); ctx.fill();
  ctx.strokeStyle = "rgba(90,60,35,0.55)"; ctx.lineWidth = 3;
  roundRect(ctx, x, y, b.w, b.h, 10); ctx.stroke();
  // Roof: two slabs meeting at a ridge, with a warm highlight
  ctx.fillStyle = b.roof;
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 26); ctx.lineTo(b.x, y - b.h * 0.42); ctx.lineTo(x + b.w + 14, y + 26);
  ctx.lineTo(x + b.w + 4, y + 44); ctx.lineTo(x - 4, y + 44); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.22)"; ctx.lineWidth = 3;
  for (let i = 1; i < 5; i++) {
    const f = i / 5;
    ctx.beginPath();
    ctx.moveTo(x - 14 + (b.w + 28) * f, y + 26 - Math.sin(f * Math.PI) * b.h * 0.34);
    ctx.lineTo(x - 4 + (b.w + 8) * f, y + 44);
    ctx.stroke();
  }
  // Chimney with a lazy smoke curl
  ctx.fillStyle = "#9a8a7a";
  ctx.fillRect(x + b.w - 42, y - b.h * 0.34, 22, 40);
  // Door and windows (lit after dark)
  ctx.fillStyle = "#6b4527";
  roundRect(ctx, b.x - 17, y + b.h - 56, 34, 56, 14); ctx.fill();
  ctx.fillStyle = "#ffd977";
  ctx.beginPath(); ctx.arc(b.x + 9, y + b.h - 28, 3.5, 0, Math.PI * 2); ctx.fill();
  for (const wx of [x + 26, x + b.w - 52]) {
    ctx.fillStyle = night > 0.25 ? "#ffca66" : "#bfe0ea";
    roundRect(ctx, wx, y + 58, 26, 30, 4); ctx.fill();
    ctx.strokeStyle = "#7a5636"; ctx.lineWidth = 3;
    roundRect(ctx, wx, y + 58, 26, 30, 4); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx + 13, y + 58); ctx.lineTo(wx + 13, y + 88);
    ctx.moveTo(wx, y + 73); ctx.lineTo(wx + 26, y + 73); ctx.stroke();
  }
  if (b.label) {
    ctx.fillStyle = "#5f4028";
    roundRect(ctx, b.x - 52, y + b.h + 6, 104, 26, 7); ctx.fill();
    labelText(ctx, b.label, b.x, y + b.h + 20, 17, "#ffe9b8");
  }
}

function paintLighthouse(ctx, t, night, lit) {
  const x = 3380, baseY = 3260;
  // Rocky point
  ctx.fillStyle = "#8d8578";
  ctx.beginPath(); ctx.ellipse(x, baseY + 30, 150, 62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#a49a89";
  ctx.beginPath(); ctx.ellipse(x - 30, baseY + 14, 105, 44, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(40,26,14,0.3)";
  ctx.beginPath(); ctx.ellipse(x + 26, baseY + 34, 92, 30, 0, 0, Math.PI * 2); ctx.fill();
  // Tapered tower with red bands
  const topY = baseY - 300;
  const bands = ["#f6efe0", "#c0453a", "#f6efe0", "#c0453a", "#f6efe0"];
  for (let i = 0; i < bands.length; i++) {
    const f0 = i / bands.length, f1 = (i + 1) / bands.length;
    const w0 = 62 - f0 * 26, w1 = 62 - f1 * 26;
    const y0 = baseY - f0 * 270, y1 = baseY - f1 * 270;
    ctx.fillStyle = bands[i];
    ctx.beginPath();
    ctx.moveTo(x - w0, y0); ctx.lineTo(x + w0, y0); ctx.lineTo(x + w1, y1); ctx.lineTo(x - w1, y1);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = "rgba(90,50,40,0.5)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 62, baseY); ctx.lineTo(x - 36, topY + 30);
  ctx.moveTo(x + 62, baseY); ctx.lineTo(x + 36, topY + 30); ctx.stroke();
  // Door and two small windows
  ctx.fillStyle = "#5f4028";
  roundRect(ctx, x - 16, baseY - 54, 32, 54, 13); ctx.fill();
  ctx.fillStyle = night > 0.25 ? "#ffca66" : "#bfe0ea";
  roundRect(ctx, x - 10, baseY - 150, 20, 26, 4); ctx.fill();
  roundRect(ctx, x - 10, baseY - 232, 20, 26, 4); ctx.fill();
  // Lamp room
  ctx.fillStyle = "#3d3a44";
  ctx.fillRect(x - 46, topY + 18, 92, 14);
  const lampGlow = lit ? 1 : Math.max(0, night - 0.35);
  ctx.fillStyle = lampGlow > 0.05 ? "#ffd977" : "#9fb6c4";
  roundRect(ctx, x - 30, topY - 34, 60, 54, 6); ctx.fill();
  ctx.strokeStyle = "#3d3a44"; ctx.lineWidth = 5;
  roundRect(ctx, x - 30, topY - 34, 60, 54, 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, topY - 34); ctx.lineTo(x, topY + 20); ctx.stroke();
  ctx.fillStyle = "#c0453a";
  ctx.beginPath();
  ctx.moveTo(x - 44, topY - 32); ctx.lineTo(x, topY - 86); ctx.lineTo(x + 44, topY - 32);
  ctx.closePath(); ctx.fill();
  // Rotating beam after dusk (or once the traveller lights the lamp)
  if (lampGlow > 0.05) {
    const ang = 2.75 + Math.sin(t * 0.45) * 0.55;
    for (const dir of [ang, ang + Math.PI]) {
      ctx.fillStyle = `rgba(255,224,150,${0.30 * lampGlow})`;
      ctx.beginPath();
      ctx.moveTo(x, topY - 7);
      ctx.arc(x, topY - 7, 640, dir - 0.15, dir + 0.15);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(255,236,180,${0.30 * lampGlow})`;
      ctx.beginPath();
      ctx.moveTo(x, topY - 7);
      ctx.arc(x, topY - 7, 430, dir - 0.085, dir + 0.085);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = `rgba(255,230,160,${0.35 * lampGlow})`;
    ctx.beginPath(); ctx.arc(x, topY - 7, 92, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,240,190,${0.45 * lampGlow})`;
    ctx.beginPath(); ctx.arc(x, topY - 7, 46, 0, Math.PI * 2); ctx.fill();
  }
  labelText(ctx, "Ember Lighthouse", x, baseY + 92, 30);
}

function paintMountains(ctx) {
  const sorted = [...MOUNTAINS].sort((a, b) => a.y - b.y);
  for (const m of sorted) {
    ctx.fillStyle = "rgba(70,90,110,0.35)";
    ctx.beginPath(); ctx.ellipse(m.x + 26, m.y + m.r * 0.52, m.r * 0.95, m.r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    const peakY = m.y - m.r * (0.9 + m.h * 0.7);
    ctx.fillStyle = "#7e93a6";
    ctx.beginPath();
    ctx.moveTo(m.x - m.r, m.y + m.r * 0.55);
    ctx.lineTo(m.x - m.r * 0.34, m.y - m.r * 0.28);
    ctx.lineTo(m.x, peakY);
    ctx.lineTo(m.x + m.r * 0.4, m.y - m.r * 0.18);
    ctx.lineTo(m.x + m.r, m.y + m.r * 0.55);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#93a9bc";
    ctx.beginPath();
    ctx.moveTo(m.x, peakY);
    ctx.lineTo(m.x + m.r * 0.4, m.y - m.r * 0.18);
    ctx.lineTo(m.x + m.r, m.y + m.r * 0.55);
    ctx.lineTo(m.x + m.r * 0.12, m.y + m.r * 0.55);
    ctx.closePath(); ctx.fill();
    // Snow cap
    ctx.fillStyle = "#f4f8fa";
    ctx.beginPath();
    ctx.moveTo(m.x - m.r * 0.3, peakY + m.r * 0.52);
    ctx.lineTo(m.x, peakY);
    ctx.lineTo(m.x + m.r * 0.32, peakY + m.r * 0.5);
    ctx.lineTo(m.x + m.r * 0.14, peakY + m.r * 0.4);
    ctx.lineTo(m.x, peakY + m.r * 0.56);
    ctx.lineTo(m.x - m.r * 0.15, peakY + m.r * 0.42);
    ctx.closePath(); ctx.fill();
  }
  labelText(ctx, "Frostpeak", 680, 150, 34);
}

function paintRuins(ctx) {
  // Cracked plaza slab
  ctx.fillStyle = "#d8c096";
  ctx.beginPath(); ctx.ellipse(3980, 2520, 330, 250, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(150,115,70,0.5)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(3980, 2520, 330, 250, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(3980, 2520, 210, 155, 0, 0, Math.PI * 2); ctx.stroke();
  // The sun spire at the centre
  ctx.fillStyle = "rgba(40,26,14,0.28)";
  ctx.beginPath(); ctx.ellipse(4006, 2562, 74, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#cbb083";
  ctx.beginPath();
  ctx.moveTo(3946, 2552); ctx.lineTo(3980, 2260); ctx.lineTo(4014, 2552);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e6cd9c";
  ctx.beginPath();
  ctx.moveTo(3980, 2260); ctx.lineTo(4014, 2552); ctx.lineTo(3980, 2552);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e08a3c";
  ctx.beginPath(); ctx.arc(3980, 2332, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#a85f22"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(3980, 2332, 17, 0, Math.PI * 2); ctx.stroke();
  // Broken pillars, some fallen
  RUIN_PILLARS.forEach(([px, py], i) => {
    const tall = i % 3 !== 2;
    ctx.fillStyle = "rgba(40,26,14,0.25)";
    ctx.beginPath(); ctx.ellipse(px + 12, py + 16, 36, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#dcc49a";
    if (tall) {
      ctx.fillRect(px - 20, py - 118, 40, 128);
      ctx.fillStyle = "#c9ad7c";
      ctx.fillRect(px - 27, py - 132, 54, 18);
      ctx.fillRect(px - 27, py - 4, 54, 16);
      ctx.strokeStyle = "rgba(140,105,60,0.55)"; ctx.lineWidth = 3;
      for (const fx of [-9, 9]) {
        ctx.beginPath(); ctx.moveTo(px + fx, py - 112); ctx.lineTo(px + fx, py - 8); ctx.stroke();
      }
    } else {
      ctx.save(); ctx.translate(px, py); ctx.rotate(0.5);
      roundRect(ctx, -58, -19, 116, 38, 10); ctx.fill();
      ctx.strokeStyle = "rgba(140,105,60,0.55)"; ctx.lineWidth = 3;
      for (const fx of [-30, 0, 30]) {
        ctx.beginPath(); ctx.moveTo(fx, -18); ctx.lineTo(fx, 18); ctx.stroke();
      }
      ctx.restore();
    }
  });
  labelText(ctx, "Sunspire Ruins", 3980, 2196, 32);
}

function paintHarbor(ctx, t) {
  // Wooden piers reaching into the sea, boats bobbing alongside
  ctx.fillStyle = "#8a6844";
  for (const px of [2220, 2480]) {
    ctx.fillRect(px - 34, 3300, 68, 190);
    ctx.strokeStyle = "rgba(70,45,25,0.6)"; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath(); ctx.moveTo(px - 34, 3322 + i * 23); ctx.lineTo(px + 34, 3322 + i * 23); ctx.stroke();
    }
  }
  const boats = [[2140, 3420, "#c0453a"], [2590, 3450, "#3f7d8f"], [2360, 3500, "#e0a83c"]];
  boats.forEach(([bx, by, hull], i) => {
    const bob = Math.sin(t * 1.4 + i * 2.1) * 4;
    ctx.fillStyle = "rgba(20,50,70,0.3)";
    ctx.beginPath(); ctx.ellipse(bx, by + 30 + bob, 66, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.moveTo(bx - 62, by + bob); ctx.lineTo(bx + 62, by + bob);
    ctx.lineTo(bx + 40, by + 30 + bob); ctx.lineTo(bx - 40, by + 30 + bob);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#6b4527"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(bx, by + bob); ctx.lineTo(bx, by - 74 + bob); ctx.stroke();
    ctx.fillStyle = "#f8f0da";
    ctx.beginPath();
    ctx.moveTo(bx + 4, by - 70 + bob); ctx.lineTo(bx + 4, by - 6 + bob); ctx.lineTo(bx + 46, by - 6 + bob);
    ctx.closePath(); ctx.fill();
  });
  // Crates and barrels on the quay
  for (const [cx, cy] of [[2160, 3190], [2215, 3210], [2620, 3180]]) {
    ctx.fillStyle = "#a97c4c"; ctx.fillRect(cx, cy, 44, 44);
    ctx.strokeStyle = "#7a5636"; ctx.lineWidth = 3; ctx.strokeRect(cx, cy, 44, 44);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 44, cy + 44);
    ctx.moveTo(cx + 44, cy); ctx.lineTo(cx, cy + 44); ctx.stroke();
  }
  labelText(ctx, "Gull Harbor", 2380, 2968, 32);
}

function paintFountain(ctx, t) {
  ctx.fillStyle = "#9db3bd";
  ctx.beginPath(); ctx.arc(1080, 2380, 74, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#4d9db8";
  ctx.beginPath(); ctx.arc(1080, 2380, 62, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(1080, 2380, 18 + ((t * 22 + i * 17) % 40), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#8d9aa2";
  ctx.beginPath(); ctx.arc(1080, 2380, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(230,248,255,0.9)"; ctx.lineWidth = 4; ctx.lineCap = "round";
  for (const a of [-0.7, 0, 0.7]) {
    ctx.beginPath();
    ctx.moveTo(1080, 2352);
    ctx.quadraticCurveTo(1080 + Math.sin(a) * 42, 2326, 1080 + Math.sin(a) * 56, 2372);
    ctx.stroke();
  }
}

function paintTree(ctx, tree, pine) {
  const { x, y, s, tone } = tree;
  ctx.fillStyle = "rgba(35,60,30,0.3)";
  ctx.beginPath(); ctx.ellipse(x + 12 * s, y + 8 * s, 30 * s, 11 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#6b4527";
  ctx.fillRect(x - 4 * s, y - 16 * s, 8 * s, 22 * s);
  if (pine) {
    const greens = ["#2f5d46", "#38684e", "#2a5340"];
    for (let i = 0; i < 3; i++) {
      const w = (46 - i * 11) * s, top = y - (34 + i * 30) * s;
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.moveTo(x - w, top + 34 * s); ctx.lineTo(x, top - 22 * s); ctx.lineTo(x + w, top + 34 * s);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "rgba(244,248,250,0.85)";
    ctx.beginPath();
    ctx.moveTo(x - 11 * s, y - 108 * s); ctx.lineTo(x, y - 128 * s); ctx.lineTo(x + 11 * s, y - 108 * s);
    ctx.closePath(); ctx.fill();
    return;
  }
  const greens = tone < 0.33 ? ["#3e7d3a", "#4c9142", "#5da34e"]
    : tone < 0.66 ? ["#35703f", "#43854a", "#54a05a"]
    : ["#5d8a34", "#6f9c3e", "#86b04c"];
  const blobs = [[0, -52, 36], [-26, -36, 26], [26, -36, 26], [0, -30, 30]];
  blobs.forEach(([bx, by, br], i) => {
    ctx.fillStyle = greens[Math.min(i, 2)];
    ctx.beginPath(); ctx.arc(x + bx * s, y + by * s, br * s, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = "rgba(255,255,210,0.20)";
  ctx.beginPath(); ctx.arc(x - 12 * s, y - 62 * s, 15 * s, 0, Math.PI * 2); ctx.fill();
}

function paintLamp(ctx, x, y, night) {
  ctx.strokeStyle = "#3d3a44"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 62); ctx.stroke();
  if (night > 0.15) {
    ctx.fillStyle = `rgba(255,205,110,${0.20 * night})`;
    ctx.beginPath(); ctx.arc(x, y - 70, 92, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,220,140,${0.28 * night})`;
    ctx.beginPath(); ctx.arc(x, y - 70, 46, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = night > 0.15 ? "#ffca66" : "#e8e2cc";
  roundRect(ctx, x - 10, y - 82, 20, 24, 5); ctx.fill();
  ctx.strokeStyle = "#3d3a44"; ctx.lineWidth = 3;
  roundRect(ctx, x - 10, y - 82, 20, 24, 5); ctx.stroke();
  ctx.fillStyle = "#3d3a44";
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 82); ctx.lineTo(x, y - 96); ctx.lineTo(x + 14, y - 82);
  ctx.closePath(); ctx.fill();
}

// The full land pass. `state` carries time, night factor and decoration.
export function drawWorld(ctx, state, cam, view) {
  const t = state.elapsed;
  const night = state.night;
  paintGround(ctx, cam, view);
  paintWater(ctx, cam, view, t);
  paintRoads(ctx);
  paintBridge(ctx);
  paintMountains(ctx);
  paintRuins(ctx);
  paintHarbor(ctx, t);

  const deco = state.deco;
  const visible = (x, y, m) =>
    x > cam.x - m && x < cam.x + view.w + m && y > cam.y - m && y < cam.y + view.h + m;

  // Flowers and rocks lie flat under everything else
  const flowerCols = ["#e86a8a", "#f2c14e", "#f6f0e0", "#b07cc6"];
  for (const f of deco.flowers) {
    if (!visible(f.x, f.y, 30)) continue;
    ctx.fillStyle = flowerCols[Math.floor(f.tone * 4) % 4];
    for (const [ox, oy] of [[0, 0], [9, 5], [-8, 6]]) {
      ctx.beginPath(); ctx.arc(f.x + ox, f.y + oy, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (const r of deco.rocks) {
    if (!visible(r.x, r.y, 60)) continue;
    ctx.fillStyle = r.tone < 0.5 ? "#9a958a" : "#8a857a";
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 20 * r.s, 14 * r.s, r.tone, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.beginPath();
    ctx.ellipse(r.x - 6 * r.s, r.y - 5 * r.s, 9 * r.s, 5 * r.s, r.tone, 0, Math.PI * 2); ctx.fill();
  }
  for (const c of deco.cacti) {
    if (!visible(c.x, c.y, 70)) continue;
    ctx.fillStyle = "rgba(90,60,30,0.3)";
    ctx.beginPath(); ctx.ellipse(c.x + 8, c.y + 6, 20 * c.s, 8 * c.s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#4a7d4f";
    roundRect(ctx, c.x - 8 * c.s, c.y - 52 * c.s, 16 * c.s, 56 * c.s, 8 * c.s); ctx.fill();
    roundRect(ctx, c.x - 24 * c.s, c.y - 38 * c.s, 10 * c.s, 26 * c.s, 5 * c.s); ctx.fill();
    roundRect(ctx, c.x + 14 * c.s, c.y - 46 * c.s, 10 * c.s, 30 * c.s, 5 * c.s); ctx.fill();
    ctx.fillStyle = "#e86a8a";
    ctx.beginPath(); ctx.arc(c.x, c.y - 56 * c.s, 5 * c.s, 0, Math.PI * 2); ctx.fill();
  }

  // Buildings, trees and the lighthouse sort by their base line so nearer
  // things overlap farther ones.
  const standing = [];
  for (const b of BUILDINGS) if (visible(b.x, b.y, 260)) standing.push({ y: b.y + b.h / 2, draw: () => paintBuilding(ctx, b, night) });
  for (const tree of deco.trees) if (visible(tree.x, tree.y, 110)) standing.push({ y: tree.y, draw: () => paintTree(ctx, tree, false) });
  for (const tree of deco.pines) if (visible(tree.x, tree.y, 120)) standing.push({ y: tree.y, draw: () => paintTree(ctx, tree, true) });
  if (visible(3380, 3100, 420)) standing.push({ y: 3270, draw: () => paintLighthouse(ctx, t, night, state.lighthouseLit) });
  standing.sort((a, b) => a.y - b.y);
  for (const s of standing) s.draw();

  paintFountain(ctx, t);
  for (const [lx, ly] of LAMPS) if (visible(lx, ly, 140)) paintLamp(ctx, lx, ly, night);

  // Landmark name boards, big enough to read at a glance
  const boards = [
    ["Emberfall Town", 1080, 1968], ["Pinehollow", 1560, 640],
    ["Lake Miren", 2920, 980], ["Amber Fields", 610, 1268],
  ];
  for (const [name, x, y] of boards) if (visible(x, y, 320)) labelText(ctx, name, x, y, 32);
}

export { LANDMARKS };
