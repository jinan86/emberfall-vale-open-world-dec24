// Painting everyone who moves: the traveller, villagers, slimes and the
// ember cart, plus the glinting things worth picking up.

import { labelText, roundRect } from "./render-world.js";

function softShadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = "rgba(35,45,25,0.32)";
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}

// A little hooded traveller: teal cloak, amber scarf that streams behind,
// satchel, boots, and a sword that rests at the hip until swung.
export function drawPlayer(ctx, p, t) {
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 4 : Math.sin(t * 2) * 1.2;
  const x = p.x, y = p.y - bob;
  softShadow(ctx, p.x, p.y + 16, 22, 8);
  const flip = Math.cos(p.facing) < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  // Scarf streaming opposite the facing
  ctx.strokeStyle = "#e08a3c"; ctx.lineWidth = 8; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4, -26);
  ctx.quadraticCurveTo(-24, -22 + Math.sin(t * 6) * 3, -38, -14 + Math.sin(t * 6 + 1) * 5);
  ctx.stroke();
  // Boots stepping
  const step = p.moving ? Math.sin(p.walkPhase) * 9 : 0;
  ctx.fillStyle = "#5f4028";
  roundRect(ctx, -11 + step, 4, 10, 13, 4); ctx.fill();
  roundRect(ctx, 2 - step, 4, 10, 13, 4); ctx.fill();
  // Cloak body
  ctx.fillStyle = "#276e66";
  ctx.beginPath();
  ctx.moveTo(-15, 12);
  ctx.quadraticCurveTo(-19, -18, -9, -32);
  ctx.lineTo(11, -32);
  ctx.quadraticCurveTo(19, -16, 15, 12);
  ctx.quadraticCurveTo(0, 18, -15, 12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(10,40,38,0.6)"; ctx.lineWidth = 2.5; ctx.stroke();
  // Belt and satchel
  ctx.fillStyle = "#6b4527"; ctx.fillRect(-14, -6, 28, 6);
  ctx.fillStyle = "#a97c4c"; roundRect(ctx, -20, -4, 13, 15, 4); ctx.fill();
  ctx.fillStyle = "#ffd977"; ctx.fillRect(-3, -5, 7, 5);
  // Head with hood and hair
  ctx.fillStyle = "#f2c49b";
  ctx.beginPath(); ctx.arc(2, -42, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#256a63";
  ctx.beginPath();
  ctx.arc(0, -44, 15.5, Math.PI * 0.95, Math.PI * 2.05);
  ctx.quadraticCurveTo(14, -34, 6, -31);
  ctx.quadraticCurveTo(-8, -34, -15, -38);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#7a4a2b";
  ctx.beginPath(); ctx.arc(6, -50, 8, Math.PI, Math.PI * 2); ctx.fill();
  // Eyes look toward the aim
  ctx.fillStyle = "#2b1c10";
  ctx.beginPath(); ctx.arc(7, -42, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(13, -42, 2, 0, Math.PI * 2); ctx.fill();
  // Scarf wrap
  ctx.fillStyle = "#e08a3c";
  roundRect(ctx, -9, -33, 24, 9, 4); ctx.fill();
  ctx.fillStyle = "#c96f2a";
  roundRect(ctx, -9, -27, 24, 3, 2); ctx.fill();
  ctx.restore();

  // Sword: at rest angled down, sweeping an arc while attacking
  const swing = p.swingT > 0 ? 1 - p.swingT / 0.22 : 0;
  const baseAng = p.aimAngle;
  const swordAng = p.swingT > 0
    ? baseAng - 1.15 + swing * 2.3
    : baseAng + 0.85;
  const hx = x + Math.cos(baseAng) * 16, hy = y - 14 + Math.sin(baseAng) * 10;
  if (p.swingT > 0) {
    ctx.fillStyle = "rgba(255,240,200,0.35)";
    ctx.beginPath();
    ctx.moveTo(x, y - 16);
    ctx.arc(x, y - 16, 78, baseAng - 1.15, baseAng - 1.15 + swing * 2.3);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = "#e8eef2"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx + Math.cos(swordAng) * 44, hy + Math.sin(swordAng) * 44);
  ctx.stroke();
  ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(hx - Math.cos(swordAng) * 4, hy - Math.sin(swordAng) * 4);
  ctx.lineTo(hx + Math.cos(swordAng) * 7, hy + Math.sin(swordAng) * 7);
  ctx.stroke();
  if (p.hurtT > 0) {
    ctx.strokeStyle = "rgba(255,90,70,0.8)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y - 18, 30, 0, Math.PI * 2); ctx.stroke();
  }
}

const NPC_PALETTES = [
  { coat: "#a03d5a", hat: "#e8d3ac" }, { coat: "#3f6d8f", hat: "#5f4028" },
  { coat: "#6b8a3a", hat: "#e0a83c" }, { coat: "#7d4a8f", hat: "#f2ddba" },
  { coat: "#b4692d", hat: "#3f5a4a" }, { coat: "#4a7d8f", hat: "#c0453a" },
  { coat: "#8f6d3a", hat: "#2e4a5a" }, { coat: "#5a7d3f", hat: "#e86a8a" },
];

export function drawNpc(ctx, npc, t) {
  const pal = NPC_PALETTES[npc.palette % NPC_PALETTES.length];
  const bob = npc.moving ? Math.abs(Math.sin(npc.walkPhase)) * 3.4 : Math.sin(t * 1.8 + npc.seed) * 1.1;
  const x = npc.x, y = npc.y - bob;
  softShadow(ctx, npc.x, npc.y + 15, 19, 7);
  const flip = Math.cos(npc.facing) < 0 ? -1 : 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1);
  const step = npc.moving ? Math.sin(npc.walkPhase) * 8 : 0;
  ctx.fillStyle = "#4a3626";
  roundRect(ctx, -10 + step, 4, 9, 12, 4); ctx.fill();
  roundRect(ctx, 2 - step, 4, 9, 12, 4); ctx.fill();
  ctx.fillStyle = pal.coat;
  ctx.beginPath();
  ctx.moveTo(-14, 12);
  ctx.quadraticCurveTo(-17, -16, -8, -30);
  ctx.lineTo(10, -30);
  ctx.quadraticCurveTo(17, -14, 14, 12);
  ctx.quadraticCurveTo(0, 17, -14, 12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(30,20,12,0.45)"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillRect(-2, -28, 5, 34);
  ctx.fillStyle = "#f2c49b";
  ctx.beginPath(); ctx.arc(1, -40, 12.5, 0, Math.PI * 2); ctx.fill();
  // Brimmed hat
  ctx.fillStyle = pal.hat;
  ctx.beginPath(); ctx.ellipse(1, -48, 17, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  roundRect(ctx, -9, -62, 20, 15, 6); ctx.fill();
  ctx.fillStyle = "#2b1c10";
  ctx.beginPath(); ctx.arc(6, -40, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(12, -40, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  labelText(ctx, npc.name, npc.x, npc.y - 82, 17, "#ffffff");
  if (npc.questMark) {
    const bounce = Math.sin(t * 4) * 4;
    ctx.fillStyle = "#ffcf4d";
    ctx.beginPath(); ctx.arc(npc.x, npc.y - 112 + bounce, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 3; ctx.stroke();
    labelText(ctx, "!", npc.x, npc.y - 111 + bounce, 19, "#5f4028");
  }
}

export function drawSlime(ctx, s, t) {
  const squash = 1 + Math.sin(t * 7 + s.seed) * 0.12;
  const hop = Math.abs(Math.sin(t * 3.6 + s.seed)) * 9;
  const x = s.x, y = s.y - hop;
  softShadow(ctx, s.x, s.y + 13, 24, 8);
  ctx.fillStyle = s.flash > 0 ? "#f0b25e" : "#6cb85e";
  ctx.beginPath();
  ctx.ellipse(x, y - 12, 27 * squash, 24 / squash, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(28,80,32,0.55)"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.beginPath(); ctx.ellipse(x - 11, y - 27, 8, 5, -0.5, 0, Math.PI * 2); ctx.fill();
  // Grumpy eyes aimed at the traveller
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(x - 9, y - 16, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 10, y - 16, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#21301c";
  ctx.beginPath(); ctx.arc(x - 8, y - 15, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 11, y - 15, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#21301c"; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x - 15, y - 25); ctx.lineTo(x - 4, y - 21); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 16, y - 25); ctx.lineTo(x + 5, y - 21); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 1, y - 2, 6, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  // Health pips
  for (let i = 0; i < s.maxHp; i++) {
    ctx.fillStyle = i < s.hp ? "#7ddc6a" : "rgba(40,40,40,0.45)";
    ctx.beginPath(); ctx.arc(x - 14 + i * 14, y - 48, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(20,40,20,0.7)"; ctx.lineWidth = 2; ctx.stroke();
  }
}

// The ember cart: a cheerful little red carriage with a canvas canopy,
// brass lanterns and a smokestack that puffs while driving.
export function drawCart(ctx, cart, t, passenger) {
  const { x, y, angle } = cart;
  softShadow(ctx, x + 4, y + 24, 58, 16);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Wheels
  for (const [wx, wy] of [[-34, -30], [34, -30], [-34, 30], [34, 30]]) {
    ctx.fillStyle = "#2e2a26";
    ctx.beginPath(); ctx.arc(wx, wy, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c9b088";
    ctx.beginPath(); ctx.arc(wx, wy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#8a6844"; ctx.lineWidth = 3;
    const spin = cart.wheelSpin;
    for (let i = 0; i < 3; i++) {
      const a = spin + i * Math.PI / 3;
      ctx.beginPath();
      ctx.moveTo(wx - Math.cos(a) * 13, wy - Math.sin(a) * 13);
      ctx.lineTo(wx + Math.cos(a) * 13, wy + Math.sin(a) * 13);
      ctx.stroke();
    }
  }
  // Body
  ctx.fillStyle = "#b54436";
  roundRect(ctx, -56, -33, 112, 66, 16); ctx.fill();
  ctx.strokeStyle = "rgba(70,25,18,0.7)"; ctx.lineWidth = 3;
  roundRect(ctx, -56, -33, 112, 66, 16); ctx.stroke();
  // Brass trim and running boards
  ctx.fillStyle = "#e0a83c";
  ctx.fillRect(-56, -4, 112, 7);
  ctx.fillStyle = "#6b4527";
  ctx.fillRect(-48, -40, 96, 8);
  ctx.fillRect(-48, 32, 96, 8);
  // Canopy over the rear bench
  ctx.fillStyle = "#f2ddba";
  roundRect(ctx, -52, -28, 58, 56, 12); ctx.fill();
  ctx.strokeStyle = "#c9a86a"; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(-52 + i * 16, -28); ctx.lineTo(-52 + i * 16, 28); ctx.stroke();
  }
  // Windscreen and driver bench
  ctx.fillStyle = "rgba(190,225,240,0.75)";
  roundRect(ctx, 34, -26, 12, 52, 5); ctx.fill();
  ctx.strokeStyle = "#5f4028"; ctx.lineWidth = 3;
  roundRect(ctx, 34, -26, 12, 52, 5); ctx.stroke();
  ctx.fillStyle = "#7a4a2b";
  roundRect(ctx, 2, -24, 26, 48, 7); ctx.fill();
  // Steering wheel
  ctx.strokeStyle = "#3d2c1c"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(30, 0, 10, 0, Math.PI * 2); ctx.stroke();
  // Driver (and passenger) heads above the bench, only while riding
  if (cart.occupied) {
    ctx.fillStyle = "#f2c49b";
    ctx.beginPath(); ctx.arc(14, -11, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#256a63";
    ctx.beginPath(); ctx.arc(12, -15, 12, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.fillStyle = "#e08a3c";
    ctx.beginPath(); ctx.ellipse(4, -4, 8, 5, 0.4, 0, Math.PI * 2); ctx.fill();
  }
  if (passenger) {
    ctx.fillStyle = "#f2c49b";
    ctx.beginPath(); ctx.arc(-18, 12, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#3f6d8f";
    ctx.beginPath(); ctx.ellipse(-18, 4, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
    roundRect(ctx, -27, -8, 18, 13, 5); ctx.fill();
  }
  // Smokestack and lanterns
  ctx.fillStyle = "#3d3a44";
  ctx.fillRect(-58, -8, 12, 16);
  for (const ly of [-26, 26]) {
    ctx.fillStyle = "#ffd977";
    ctx.beginPath(); ctx.arc(58, ly, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.restore();
  if (cart.occupied) labelText(ctx, "Ember Cart", x, y - 66, 17, "#ffe9b8");
}

export function drawCoin(ctx, coin, t) {
  const bob = Math.sin(t * 3 + coin.seed) * 4;
  const squash = Math.abs(Math.cos(t * 2.6 + coin.seed)) * 0.7 + 0.3;
  softShadow(ctx, coin.x, coin.y + 12, 11, 4);
  ctx.fillStyle = "#f2c14e";
  ctx.beginPath(); ctx.ellipse(coin.x, coin.y - 10 + bob, 11 * squash, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#b8862b"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath(); ctx.ellipse(coin.x, coin.y - 10 + bob, 5.5 * squash, 8, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawCrystal(ctx, crystal, t) {
  const bob = Math.sin(t * 2.2 + crystal.seed) * 5;
  const x = crystal.x, y = crystal.y - 16 + bob;
  ctx.fillStyle = "rgba(255,160,70,0.28)";
  ctx.beginPath(); ctx.arc(x, y, 50, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,190,100,0.32)";
  ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill();
  softShadow(ctx, crystal.x, crystal.y + 12, 15, 5);
  const shards = [[0, -30, 13], [-15, -16, 9], [15, -18, 10]];
  for (const [ox, top, w] of shards) {
    ctx.fillStyle = "#e87f35";
    ctx.beginPath();
    ctx.moveTo(x + ox - w, y + 14); ctx.lineTo(x + ox, y + top); ctx.lineTo(x + ox + w, y + 14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffb066";
    ctx.beginPath();
    ctx.moveTo(x + ox, y + top); ctx.lineTo(x + ox + w, y + 14); ctx.lineTo(x + ox, y + 14);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  const tw = 4 + Math.sin(t * 5 + crystal.seed) * 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 40 - tw); ctx.lineTo(x + 3, y - 33); ctx.lineTo(x + 10 + tw, y - 30);
  ctx.lineTo(x + 3, y - 27); ctx.lineTo(x, y - 20 + tw); ctx.lineTo(x - 3, y - 27);
  ctx.lineTo(x - 10 - tw, y - 30); ctx.lineTo(x - 3, y - 33);
  ctx.closePath(); ctx.fill();
}
