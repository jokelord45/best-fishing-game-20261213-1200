// render.js — the lake itself: sky that follows the clock, cutaway water so the
// fish read as silhouettes with species markings, the pier, the angler and a rod
// that bends with the line's tension. All art is drawn, no image assets.

export const VIEW = { W: 1280, H: 720, WATER_Y: 428, PIER_END: 308, DECK_Y: 398, ANGLER_X: 238 };

const SKY_KEYS = [
  { h: 6, top: "#5b6fb8", mid: "#e8907c", low: "#ffd9a0", sun: "#ffb36b", water: ["#3d7ea6", "#173f5e"] },
  { h: 8.5, top: "#6db9e8", mid: "#a8dcf5", low: "#e8f7ff", sun: "#fff3b0", water: ["#2e8fb8", "#14506e"] },
  { h: 13, top: "#4aa8e0", mid: "#8fd0f2", low: "#dff4ff", sun: "#fffbe0", water: ["#2793b8", "#0f4a6e"] },
  { h: 17, top: "#5f9fd8", mid: "#a8cfee", low: "#ffe9c4", sun: "#ffe29a", water: ["#2b7fa8", "#14486b"] },
  { h: 19, top: "#6a5fa8", mid: "#e8876b", low: "#ffc98a", sun: "#ff9e57", water: ["#35648e", "#16294d"] },
  { h: 20, top: "#3c3f74", mid: "#9a5f86", low: "#e89a7c", sun: "#ff8a5c", water: ["#274a72", "#101f3d"] },
];

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`;
}
export function skyAt(hour) {
  const keys = SKY_KEYS;
  let a = keys[0], b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (hour >= keys[i].h && hour <= keys[i + 1].h) { a = keys[i]; b = keys[i + 1]; break; }
  }
  const t = b.h === a.h ? 0 : Math.min(1, Math.max(0, (hour - a.h) / (b.h - a.h)));
  return {
    top: mix(a.top, b.top, t), mid: mix(a.mid, b.mid, t), low: mix(a.low, b.low, t),
    sun: mix(a.sun, b.sun, t), waterTop: mix(a.water[0], b.water[0], t), waterBot: mix(a.water[1], b.water[1], t),
  };
}

function seeded(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

export function drawSkyAndLand(ctx, state, t) {
  const { W, WATER_Y } = VIEW;
  const sky = skyAt(state.hour);
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, sky.top); g.addColorStop(0.55, sky.mid); g.addColorStop(1, sky.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y + 2);

  // Sun travels an arc from dawn (left) to dusk (right).
  const dayT = Math.min(1, Math.max(0, (state.hour - 6) / 14));
  const sunX = 140 + dayT * (W - 280);
  const sunY = WATER_Y - 60 - Math.sin(dayT * Math.PI) * 265;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, "rgba(255,220,150,0.85)"); glow.addColorStop(1, "rgba(255,220,150,0)");
  ctx.fillStyle = glow; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = sky.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, Math.PI * 2); ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  for (let i = 0; i < 7; i++) {
    const cx = ((seeded(i + 3) * 1500 + t * (4 + i)) % 1500) - 120;
    const cy = 42 + seeded(i + 20) * 150;
    const s = 0.7 + seeded(i + 40) * 0.9;
    cloud(ctx, cx, cy, s);
  }
  // Birds at dawn and dusk.
  if (state.hour < 9 || state.hour > 17.5) {
    ctx.strokeStyle = "rgba(40,50,80,0.7)"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
    for (let i = 0; i < 5; i++) {
      const bx = ((seeded(i + 60) * 1400 + t * 26) % 1400) - 60;
      const by = 90 + seeded(i + 70) * 110 + Math.sin(t * 2 + i) * 6;
      const flap = Math.sin(t * 7 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
      ctx.stroke();
    }
  }

  // Two mountain ridges and a pine treeline on the far shore.
  ridge(ctx, 0.62, "rgba(90,120,160,0.55)", 11);
  ridge(ctx, 0.8, "rgba(60,100,110,0.75)", 23);
  ctx.fillStyle = "rgba(34,84,74,0.95)";
  ctx.fillRect(0, WATER_Y - 26, W, 28);
  for (let x = 6; x < W; x += 17) {
    const h = 26 + seeded(x) * 34;
    pine(ctx, x, WATER_Y - 18, h);
  }
  return sky;
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 52 * s, 17 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 34 * s, y + 5 * s, 34 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 36 * s, y + 4 * s, 38 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 4 * s, y - 11 * s, 34 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}
function ridge(ctx, scale, color, seed) {
  const { W, WATER_Y } = VIEW;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 64) {
    const peak = WATER_Y - (60 + seeded(seed + x / 64) * 190) * scale;
    ctx.lineTo(x + 32, peak); ctx.lineTo(x + 64, WATER_Y - 40 * scale);
  }
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
}
function pine(ctx, x, baseY, h) {
  ctx.beginPath();
  ctx.moveTo(x, baseY - h); ctx.lineTo(x - h * 0.24, baseY); ctx.lineTo(x + h * 0.24, baseY);
  ctx.closePath(); ctx.fill();
}

export function drawWater(ctx, state, t, sky) {
  const { W, H, WATER_Y } = VIEW;
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, sky.waterTop); g.addColorStop(1, sky.waterBot);
  ctx.fillStyle = g; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Sun glitter path on the surface.
  const dayT = Math.min(1, Math.max(0, (state.hour - 6) / 14));
  const sunX = 140 + dayT * (W - 280);
  ctx.fillStyle = "rgba(255,230,160,0.20)";
  ctx.beginPath();
  ctx.moveTo(sunX - 26, WATER_Y); ctx.lineTo(sunX + 26, WATER_Y);
  ctx.lineTo(sunX + 110, H); ctx.lineTo(sunX - 110, H);
  ctx.closePath(); ctx.fill();

  // Light rays slanting down.
  ctx.fillStyle = "rgba(190,235,255,0.07)";
  for (let i = 0; i < 6; i++) {
    const x = 360 + i * 165 + Math.sin(t * 0.3 + i) * 22;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 46, WATER_Y);
    ctx.lineTo(x + 130, H); ctx.lineTo(x + 30, H);
    ctx.closePath(); ctx.fill();
  }

  // Sandy bottom with rocks and weed beds.
  ctx.fillStyle = state.spot === "deep" ? "#3d4a55" : "#c9b183";
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, H - 26 - seeded(x / 80 + 5) * 26);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(90,100,105,0.85)";
  for (let i = 0; i < 12; i++) {
    const x = 340 + seeded(i + 90) * 900, y = H - 18 - seeded(i + 110) * 22, r = 12 + seeded(i + 130) * 26;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.55, 0, Math.PI, Math.PI * 2); ctx.fill();
  }
  drawWeeds(ctx, state, t);

  // Surface wave line + sparkles.
  ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = WATER_Y + Math.sin(x * 0.02 + t * 2.2) * 2.6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  for (let i = 0; i < 26; i++) {
    const x = seeded(i + 200) * W, y = WATER_Y + 6 + seeded(i + 230) * 46;
    const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 2.4);
    ctx.fillRect(x, y, 10 + tw * 16, 2);
  }
}

function drawWeeds(ctx, state, t) {
  const { H, WATER_Y } = VIEW;
  const beds = state.spot === "cove" ? [420, 640, 880, 1120] : state.spot === "deep" ? [560, 980] : [700, 1040];
  ctx.lineCap = "round";
  for (const bx of beds) {
    for (let i = 0; i < 7; i++) {
      const x = bx + (i - 3) * 13;
      const hgt = 90 + seeded(bx + i) * 110;
      const sway = Math.sin(t * 1.3 + i + bx) * 13;
      ctx.strokeStyle = i % 2 ? "rgba(46,140,90,0.85)" : "rgba(32,110,72,0.85)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, H - 24);
      ctx.quadraticCurveTo(x + sway * 0.4, H - 24 - hgt * 0.6, x + sway, H - 24 - hgt);
      ctx.stroke();
    }
  }
  if (state.spot === "cove") {
    // Lily pads and reeds breaking the surface.
    for (let i = 0; i < 6; i++) {
      const x = 480 + seeded(i + 300) * 720, y = WATER_Y + 8 + seeded(i + 320) * 16;
      ctx.fillStyle = "#3e9e5f";
      ctx.beginPath(); ctx.ellipse(x, y, 30, 8, 0, 0.25, Math.PI * 2 - 0.25); ctx.lineTo(x, y); ctx.fill();
      if (i % 2 === 0) { ctx.fillStyle = "#ffb7d5"; ctx.beginPath(); ctx.arc(x + 8, y - 5, 6, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.strokeStyle = "#4c8a4a"; ctx.lineWidth = 4;
    for (let i = 0; i < 16; i++) {
      const x = 1180 + (i % 8) * 12, hgt = 90 + seeded(i + 340) * 80;
      ctx.beginPath(); ctx.moveTo(x, WATER_Y + 26);
      ctx.quadraticCurveTo(x + Math.sin(t + i) * 6, WATER_Y - hgt * 0.6, x + Math.sin(t * 1.2 + i) * 10, WATER_Y - hgt);
      ctx.stroke();
      ctx.fillStyle = "#8a5a33"; ctx.fillRect(x - 3, WATER_Y - hgt - 16, 6, 22);
    }
  }
  if (state.spot === "deep") {
    // Channel buoy bobbing far out.
    const bx = 1050, by = WATER_Y + Math.sin(t * 1.8) * 4;
    ctx.fillStyle = "#e4572e";
    ctx.beginPath(); ctx.moveTo(bx - 20, by + 8); ctx.lineTo(bx, by - 34); ctx.lineTo(bx + 20, by + 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillRect(bx - 12, by - 16, 24, 7);
    ctx.fillStyle = Math.sin(t * 4) > 0 ? "#ffe66b" : "#c9a13b";
    ctx.beginPath(); ctx.arc(bx, by - 40, 6, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawPierAndAngler(ctx, state, t) {
  const { PIER_END, DECK_Y, ANGLER_X, WATER_Y } = VIEW;
  // Pilings.
  ctx.fillStyle = "#6e4a2f";
  for (const x of [30, 130, 230, PIER_END - 26]) ctx.fillRect(x, DECK_Y, 20, WATER_Y - DECK_Y + 120);
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  for (const x of [30, 130, 230, PIER_END - 26]) ctx.fillRect(x, WATER_Y + 6, 20, 114);
  // Deck planks.
  for (let x = 0; x < PIER_END; x += 44) {
    ctx.fillStyle = (x / 44) % 2 ? "#9a6b40" : "#a87647";
    ctx.fillRect(x, DECK_Y, 42, 16);
  }
  ctx.fillStyle = "#7c5433"; ctx.fillRect(0, DECK_Y + 16, PIER_END, 8);
  // Crate, bucket and lantern on the deck.
  ctx.fillStyle = "#b0824f"; ctx.fillRect(36, DECK_Y - 44, 46, 44);
  ctx.strokeStyle = "#7c5433"; ctx.lineWidth = 3; ctx.strokeRect(36, DECK_Y - 44, 46, 44);
  ctx.beginPath(); ctx.moveTo(36, DECK_Y - 44); ctx.lineTo(82, DECK_Y); ctx.moveTo(82, DECK_Y - 44); ctx.lineTo(36, DECK_Y); ctx.stroke();
  ctx.fillStyle = "#4a86b8";
  ctx.beginPath(); ctx.moveTo(112, DECK_Y - 30); ctx.lineTo(146, DECK_Y - 30); ctx.lineTo(141, DECK_Y); ctx.lineTo(117, DECK_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#bfe6f5"; ctx.fillRect(114, DECK_Y - 33, 30, 5);
  const lampGlow = state.hour > 17.5 || state.hour < 7 ? 0.55 : 0.12;
  const lg = ctx.createRadialGradient(PIER_END - 18, DECK_Y - 58, 2, PIER_END - 18, DECK_Y - 58, 74);
  lg.addColorStop(0, `rgba(255,205,110,${lampGlow})`); lg.addColorStop(1, "rgba(255,205,110,0)");
  ctx.fillStyle = lg; ctx.fillRect(PIER_END - 96, DECK_Y - 136, 156, 156);
  ctx.fillStyle = "#5a4230"; ctx.fillRect(PIER_END - 22, DECK_Y - 52, 7, 52);
  ctx.fillStyle = "#ffd166"; ctx.fillRect(PIER_END - 28, DECK_Y - 72, 19, 22);
  ctx.strokeStyle = "#5a4230"; ctx.lineWidth = 2.5; ctx.strokeRect(PIER_END - 28, DECK_Y - 72, 19, 22);

  // The angler: boots, overalls, sweater, straw hat; arms hold the rod.
  const ax = ANGLER_X, feet = DECK_Y;
  const lean = state.lean || 0;
  const bob = Math.sin(t * 1.8) * 1.6;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#3d4a63"; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(ax - 4, feet - 52 + bob); ctx.lineTo(ax - 10, feet - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 8, feet - 52 + bob); ctx.lineTo(ax + 16, feet - 4); ctx.stroke();
  ctx.fillStyle = "#33302c";
  ctx.fillRect(ax - 20, feet - 8, 22, 8); ctx.fillRect(ax + 8, feet - 8, 22, 8);
  ctx.fillStyle = "#2e7d6b";
  roundRect(ctx, ax - 17 + lean * 6, feet - 104 + bob, 38, 58, 13); ctx.fill();
  ctx.fillStyle = "#f2c14e"; ctx.fillRect(ax - 17 + lean * 6, feet - 66 + bob, 38, 8);
  const headX = ax + 4 + lean * 10, headY = feet - 122 + bob;
  ctx.fillStyle = "#f2b98a";
  ctx.beginPath(); ctx.arc(headX, headY, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e8c96a";
  ctx.beginPath(); ctx.ellipse(headX, headY - 10, 30, 8, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(headX, headY - 12, 16, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2e7d6b"; ctx.fillRect(headX - 16, headY - 16, 32, 6);
  ctx.fillStyle = "#33302c";
  ctx.beginPath(); ctx.arc(headX + 8, headY + 1, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#b56545"; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(headX + 7, headY + 6, 6, 0.15 * Math.PI, 0.75 * Math.PI); ctx.stroke();

  // Rod: base at the hands, tip bends with charge / tension. Returns the tip.
  const handX = ax + 26 + lean * 8, handY = feet - 82 + bob;
  const bend = state.rodBend || 0; // -1 cast back .. 1 full fight bend
  const rodLen = 215;
  const ang = -0.62 + bend * 0.34 + (state.rodSwing || 0);
  const tipX = handX + Math.cos(ang) * rodLen - Math.max(0, bend) * 46;
  const tipY = handY + Math.sin(ang) * rodLen + Math.max(0, bend) * 58;
  const midX = handX + Math.cos(ang) * rodLen * 0.55;
  const midY = handY + Math.sin(ang) * rodLen * 0.55 + Math.max(0, bend) * 14;
  ctx.strokeStyle = "#2e7d6b"; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(ax + 12 + lean * 6, feet - 92 + bob); ctx.lineTo(handX, handY); ctx.stroke();
  ctx.fillStyle = "#f2b98a"; ctx.beginPath(); ctx.arc(handX, handY, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#5a4230"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(handX - 26, handY + 20); ctx.quadraticCurveTo(midX, midY, tipX, tipY); ctx.stroke();
  ctx.strokeStyle = "#8a6a45"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(handX, handY); ctx.quadraticCurveTo(midX, midY, tipX, tipY); ctx.stroke();
  // Reel.
  ctx.fillStyle = "#c0c8ce"; ctx.beginPath(); ctx.arc(handX + 4, handY + 14, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#5a6a72"; ctx.lineWidth = 2; ctx.stroke();
  return { tipX, tipY, handX, handY };
}

// One fish, drawn facing `dir` (+1 right, -1 left), markings per species pattern.
export function drawFish(ctx, x, y, scale, dir, species, t, opts = {}) {
  const L = 54 * scale, Hh = 21 * scale;
  const wag = Math.sin(t * (opts.thrash ? 22 : 6) + (opts.phase || 0)) * (opts.thrash ? 0.5 : 0.22);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(opts.tilt || 0);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  const eel = species.pattern === "eel";
  // Tail.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.lineTo(-L * 0.72, -Hh * (0.75 + wag * 0.5));
  ctx.lineTo(-L * 0.62, 0);
  ctx.lineTo(-L * 0.72, Hh * (0.75 - wag * 0.5));
  ctx.closePath(); ctx.fill();
  // Body.
  const bodyGrad = ctx.createLinearGradient(0, -Hh, 0, Hh);
  bodyGrad.addColorStop(0, species.body); bodyGrad.addColorStop(0.62, species.body); bodyGrad.addColorStop(1, species.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  if (eel) {
    ctx.moveTo(-L * 0.55, Math.sin(t * 8 + (opts.phase || 0)) * 6);
    ctx.quadraticCurveTo(-L * 0.1, -Hh * 0.55, L * 0.42, -Hh * 0.3);
    ctx.quadraticCurveTo(L * 0.58, 0, L * 0.42, Hh * 0.34);
    ctx.quadraticCurveTo(-L * 0.1, Hh * 0.6, -L * 0.55, Math.sin(t * 8 + 2 + (opts.phase || 0)) * 6);
  } else {
    ctx.moveTo(-L * 0.48, 0);
    ctx.quadraticCurveTo(-L * 0.1, -Hh * 1.05, L * 0.34, -Hh * 0.72);
    ctx.quadraticCurveTo(L * 0.58, -Hh * 0.2, L * 0.52, Hh * 0.18);
    ctx.quadraticCurveTo(L * 0.3, Hh * 0.85, -L * 0.12, Hh * 0.8);
    ctx.quadraticCurveTo(-L * 0.42, Hh * 0.5, -L * 0.48, 0);
  }
  ctx.closePath(); ctx.fill();
  // Dorsal + pectoral fins.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -Hh * 0.82); ctx.quadraticCurveTo(L * 0.05, -Hh * 1.5, L * 0.24, -Hh * 0.66);
  ctx.quadraticCurveTo(L * 0.02, -Hh * 0.6, -L * 0.18, -Hh * 0.82); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(L * 0.12, Hh * 0.35); ctx.quadraticCurveTo(-L * 0.05, Hh * 1.05, -L * 0.16, Hh * 0.95);
  ctx.quadraticCurveTo(-L * 0.02, Hh * 0.3, L * 0.12, Hh * 0.35); ctx.fill();

  // Markings, clipped to the body silhouette roughly by staying inside it.
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, L * 0.5, Hh * 0.92, 0, 0, Math.PI * 2); ctx.clip();
  if (species.pattern === "stripes") {
    ctx.fillStyle = "rgba(60,50,30,0.55)";
    for (let i = 0; i < 5; i++) ctx.fillRect(-L * 0.34 + i * L * 0.16, -Hh, L * 0.07, Hh * 2);
  } else if (species.pattern === "spots" || species.pattern === "rainbow") {
    ctx.fillStyle = species.pattern === "rainbow" ? "rgba(230,110,130,0.65)" : "rgba(240,240,200,0.6)";
    if (species.pattern === "rainbow") ctx.fillRect(-L * 0.5, -Hh * 0.22, L, Hh * 0.42);
    ctx.fillStyle = "rgba(40,50,45,0.5)";
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.arc(-L * 0.42 + seeded(i * 3 + scale * 10) * L * 0.85, -Hh * 0.7 + seeded(i * 7) * Hh * 1.2, 2.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "koi") {
    ctx.fillStyle = "#e4572e";
    for (const [px, py, r] of [[-0.25, -0.3, 0.34], [0.12, 0.25, 0.4], [0.34, -0.35, 0.26]]) {
      ctx.beginPath(); ctx.ellipse(px * L, py * Hh, r * L * 0.5, r * Hh, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === "gill") {
    ctx.fillStyle = "#22384f";
    ctx.beginPath(); ctx.ellipse(L * 0.3, -Hh * 0.25, L * 0.09, Hh * 0.5, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(90,170,230,0.7)";
    for (let i = 0; i < 4; i++) ctx.fillRect(-L * 0.3 + i * L * 0.17, -Hh * 0.8, L * 0.05, Hh * 1.3);
  } else if (species.pattern === "lateral") {
    ctx.strokeStyle = "rgba(30,45,25,0.7)"; ctx.lineWidth = 4 * scale;
    ctx.beginPath(); ctx.moveTo(-L * 0.46, 0);
    for (let i = 1; i <= 6; i++) ctx.lineTo(-L * 0.46 + (L * 0.92 * i) / 6, Math.sin(i * 1.9) * Hh * 0.28);
    ctx.stroke();
  } else if (species.pattern === "plates") {
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(-L * 0.4 + i * L * 0.15, -Hh * 0.55);
      ctx.lineTo(-L * 0.33 + i * L * 0.15, -Hh * 0.95);
      ctx.lineTo(-L * 0.26 + i * L * 0.15, -Hh * 0.55);
      ctx.closePath(); ctx.fill();
    }
  } else if (species.pattern === "scales") {
    ctx.strokeStyle = "rgba(160,90,20,0.55)"; ctx.lineWidth = 1.6 * scale;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(-L * 0.4 + i * L * 0.13 + (r % 2) * 5, -Hh * 0.5 + r * Hh * 0.45, L * 0.075, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }
  ctx.restore();

  if (species.pattern === "whiskers") {
    ctx.strokeStyle = species.body; ctx.lineWidth = 2.4 * scale; ctx.lineCap = "round";
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(L * 0.48, Hh * 0.18 * s);
      ctx.quadraticCurveTo(L * 0.72, Hh * 0.5 * s, L * 0.86, Hh * 0.28 * s + Math.sin(t * 5) * 3);
      ctx.stroke();
    }
  }
  // Gill curve, eye, mouth.
  ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 2 * scale;
  ctx.beginPath(); ctx.arc(L * 0.26, 0, Hh * 0.62, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(L * 0.38, -Hh * 0.28, 4.6 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#1c2733";
  ctx.beginPath(); ctx.arc(L * 0.4, -Hh * 0.28, 2.6 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = 2 * scale;
  ctx.beginPath();
  if (opts.hooked) { ctx.arc(L * 0.5, Hh * 0.12, 5 * scale, 0, Math.PI * 2); }
  else { ctx.moveTo(L * 0.44, Hh * 0.22); ctx.quadraticCurveTo(L * 0.54, Hh * 0.1, L * 0.52, -Hh * 0.05); }
  ctx.stroke();
  ctx.restore();
}

export function drawBobberAndLine(ctx, tip, bobber, tension, t, showBobber = true) {
  // Line sags when slack, pulls straight and reddens under tension.
  const sag = Math.max(0, 90 - tension * 1.1);
  const midX = (tip.x + bobber.x) / 2, midY = (tip.y + bobber.y) / 2 + sag;
  ctx.strokeStyle = tension > 78 ? "rgba(255,90,70,0.95)" : tension > 45 ? "rgba(255,200,110,0.9)" : "rgba(255,255,255,0.85)";
  ctx.lineWidth = tension > 45 ? 2.2 : 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo(midX, midY, bobber.x, bobber.y); ctx.stroke();
  if (!showBobber) return;
  // Bobber: red top, white bottom, little antenna.
  ctx.save(); ctx.translate(bobber.x, bobber.y); ctx.rotate(Math.sin(t * 3) * 0.14 + (bobber.dip || 0) * 0.4);
  ctx.fillStyle = "#f4f6f7";
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI); ctx.fill();
  ctx.fillStyle = "#e23b3b";
  ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-1.6, -22, 3.2, 13);
  ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(0, -23, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
