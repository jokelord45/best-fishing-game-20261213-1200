// ui.js — everything the player reads: the HUD (clock, spots, coins, streak),
// the tackle shop, the catch log that shows what the day was worth, catch cards,
// title and day-end screens. Buttons register themselves in state.buttons.

import { SPOTS, SPECIES, SHOP, RARITY_NAMES, RARITY_COLORS } from "./species.js";
import { VIEW, drawFish, roundRect } from "./render.js";

const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';
export const font = (size, weight = 700) => `${weight} ${size}px ${FONT}`;

function pill(ctx, x, y, w, h, fill = "rgba(13,42,61,0.72)") {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, str, x, y, size, color = "#fff", align = "left", weight = 700) {
  ctx.font = font(size, weight); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}
function shadowText(ctx, str, x, y, size, color, align = "center") {
  ctx.font = font(size, 800); ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(8,32,48,0.55)"; ctx.fillText(str, x + 3, y + 4);
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
export function clockLabel(hour) {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function drawHud(ctx, state, t) {
  const { W } = VIEW;
  state.buttons = state.buttons.filter((b) => b.keep);
  // Clock + day, top left.
  pill(ctx, 16, 14, 196, 46);
  const dayT = Math.min(1, Math.max(0, (state.hour - 6) / 14));
  ctx.strokeStyle = "rgba(255,209,102,0.8)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(46, 44, 20, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(46 - Math.cos(dayT * Math.PI) * 20, 44 - Math.sin(dayT * Math.PI) * 20, 6, 0, Math.PI * 2); ctx.fill();
  text(ctx, clockLabel(state.hour), 76, 30, 24);
  text(ctx, `Day ${state.day} · goal ${state.quota}¢`, 76, 50, 13, "#bfe0f2", "left", 600);

  // Spot tabs, top centre.
  const tabW = 168, startX = W / 2 - (tabW * 3 + 16) / 2;
  SPOTS.forEach((spot, i) => {
    const x = startX + i * (tabW + 8);
    const active = state.spot === spot.id;
    pill(ctx, x, 14, tabW, 46, active ? "rgba(255,183,71,0.92)" : "rgba(13,42,61,0.72)");
    text(ctx, `${spot.key}  ${spot.name}`, x + tabW / 2, 37, 17, active ? "#4a2f10" : "#eaf6ff", "center");
    state.buttons.push({ id: `spot:${spot.id}`, x, y: 14, w: tabW, h: 46 });
  });

  // Coins, catches, streak, top right.
  pill(ctx, W - 356, 14, 340, 46);
  text(ctx, `🪙 ${state.coins}`, W - 338, 37, 21, "#ffd166");
  text(ctx, `🐟 ${state.catchesToday}`, W - 238, 37, 21);
  const streakColor = state.streak >= 3 ? "#ffb347" : "#9fc6da";
  text(ctx, state.streak > 1 ? `🔥 ×${state.combo.toFixed(2)}` : "— streak —", W - 158, 37, 17, streakColor);
  const icons = [["shop", "🛒"], ["log", "📖"], ["help", "?"], ["sound", state.muted ? "🔇" : "🔊"]];
  icons.forEach(([id, label], i) => {
    const x = W - 356 + i * 0; // buttons sit under the pill row instead
    void x;
    const bx = W - 232 + i * 56;
    pill(ctx, bx, 68, 48, 40, "rgba(13,42,61,0.62)");
    text(ctx, label, bx + 24, 89, 19, "#fff", "center");
    state.buttons.push({ id, x: bx, y: 68, w: 48, h: 40 });
  });

  // Contextual hint bar along the bottom.
  if (state.hint) {
    ctx.font = font(18, 700);
    const w = ctx.measureText(state.hint).width + 44;
    pill(ctx, W / 2 - w / 2, VIEW.H - 52, w, 40, "rgba(13,42,61,0.78)");
    text(ctx, state.hint, W / 2, VIEW.H - 31, 18, "#eaf6ff", "center");
  }
  void t;
}

export function drawBanner(ctx, state, now) {
  const b = state.banner;
  if (!b || now > b.until) return;
  const fade = Math.min(1, (b.until - now) / 0.45);
  ctx.save(); ctx.globalAlpha = fade;
  shadowText(ctx, b.text, VIEW.W / 2, 148, b.size || 46, b.color || "#fff");
  if (b.sub) shadowText(ctx, b.sub, VIEW.W / 2, 192, 22, "#dff2ff");
  ctx.restore();
}

export function drawFloaters(ctx, state, dt) {
  for (const f of state.floaters) {
    f.y -= 42 * dt; f.t += dt;
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - f.t / 1.6);
    shadowText(ctx, f.text, f.x, f.y, f.size || 24, f.color || "#ffd166");
    ctx.restore();
  }
  state.floaters = state.floaters.filter((f) => f.t < 1.6);
}

// The fight read-out: tension bar with the danger zone, fish stamina, distance.
export function drawFightMeter(ctx, state, t) {
  const fight = state.fight;
  if (!fight) return;
  const x = VIEW.W / 2 - 300, y = VIEW.H - 118, w = 600;
  pill(ctx, x - 18, y - 34, w + 36, 96, "rgba(10,34,52,0.82)");
  text(ctx, fight.surging ? "⚠ IT'S LUNGING — EASE OFF!" : "HOLD to reel · release when it lunges",
    VIEW.W / 2, y - 16, 17, fight.surging ? "#ff9a7a" : "#bfe0f2", "center");
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#57c96b"); grad.addColorStop(0.55, "#ffd166"); grad.addColorStop(0.82, "#ff8a5c"); grad.addColorStop(1, "#e23b3b");
  ctx.fillStyle = "rgba(255,255,255,0.16)"; roundRect(ctx, x, y, w, 20, 10); ctx.fill();
  ctx.save(); roundRect(ctx, x, y, w, 20, 10); ctx.clip();
  ctx.fillStyle = grad; ctx.fillRect(x, y, (w * fight.tension) / 100, 20);
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, 20, 10); ctx.stroke();
  // Snap-warning ticks.
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillRect(x + w * 0.92, y - 4, 3, 28);
  text(ctx, "LINE", x, y + 36, 13, "#9fc6da");
  text(ctx, `${Math.round(fight.tension)}%`, x + 52, y + 36, 15, fight.tension > 82 ? "#ff9a7a" : "#fff");
  // Stamina + distance.
  ctx.fillStyle = "rgba(255,255,255,0.16)"; roundRect(ctx, x + 150, y + 28, 260, 13, 7); ctx.fill();
  ctx.fillStyle = "#5ab0f2"; roundRect(ctx, x + 150, y + 28, 260 * Math.max(0, fight.stamina), 13, 7); ctx.fill();
  text(ctx, "FISH", x + 150, y + 36 - 22, 1, "rgba(0,0,0,0)"); // spacer keeps layout honest
  text(ctx, `stamina`, x + 150, y + 52, 12, "#9fc6da");
  text(ctx, `${Math.max(0, (fight.dist / 46)).toFixed(1)} m to the pier`, x + w, y + 36, 16, "#eaf6ff", "right");
  if (fight.tension > 88 && Math.sin(t * 18) > 0) {
    shadowText(ctx, "LINE ABOUT TO SNAP!", VIEW.W / 2, y - 66, 30, "#ff6b57");
  }
}

export function drawPowerMeter(ctx, state) {
  if (state.phase !== "charging") return;
  const x = VIEW.W / 2 - 220, y = VIEW.H - 108, w = 440;
  pill(ctx, x - 16, y - 30, w + 32, 74, "rgba(10,34,52,0.82)");
  text(ctx, "CAST POWER — release to throw", VIEW.W / 2, y - 13, 16, "#bfe0f2", "center");
  ctx.fillStyle = "rgba(255,255,255,0.16)"; roundRect(ctx, x, y, w, 18, 9); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#57c96b"); grad.addColorStop(0.7, "#ffd166"); grad.addColorStop(1, "#ff8a5c");
  ctx.save(); roundRect(ctx, x, y, w, 18, 9); ctx.clip();
  ctx.fillStyle = grad; ctx.fillRect(x, y, w * state.power, 18);
  ctx.restore();
  // The green bullseye zone for the aimed distance.
  const zx = x + w * Math.max(0, state.powerTarget - 0.055);
  ctx.fillStyle = "rgba(87,255,140,0.85)";
  ctx.fillRect(zx, y - 5, w * 0.11, 28);
  ctx.strokeStyle = "#eaffea"; ctx.lineWidth = 2; ctx.strokeRect(zx, y - 5, w * 0.11, 28);
  text(ctx, "🎯", zx + w * 0.055, y - 18, 17, "#fff", "center");
}

function panel(ctx, x, y, w, h, title, subtitle) {
  ctx.fillStyle = "rgba(6,24,38,0.45)"; ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  ctx.fillStyle = "rgba(255,250,235,0.97)";
  roundRect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = "#8a6a45"; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = "#7c5433"; roundRect(ctx, x, y, w, 62, 22); ctx.fill();
  ctx.fillRect(x, y + 40, w, 22);
  text(ctx, title, x + 28, y + 32, 27, "#fff7e0");
  if (subtitle) text(ctx, subtitle, x + w - 84, y + 32, 18, "#ffe2ae", "right", 600);
}

export function drawShop(ctx, state) {
  const w = 860, h = 500, x = VIEW.W / 2 - w / 2, y = 108;
  panel(ctx, x, y, w, h, "🛒  Tackle Shop", `🪙 ${state.coins} coins`);
  SHOP.forEach((item, i) => {
    const ry = y + 88 + i * 94;
    const tier = state.gear[item.id];
    const next = item.tiers[tier + 1];
    ctx.fillStyle = i % 2 ? "rgba(138,106,69,0.10)" : "rgba(138,106,69,0.05)";
    roundRect(ctx, x + 24, ry, w - 48, 82, 14); ctx.fill();
    text(ctx, item.icon, x + 62, ry + 42, 34, "#333", "center");
    text(ctx, `${item.name}: ${item.tiers[tier].name}`, x + 104, ry + 28, 21, "#3d2c17");
    // Tier pips.
    for (let p = 0; p < item.tiers.length; p++) {
      ctx.fillStyle = p <= tier ? "#e8a33d" : "rgba(0,0,0,0.16)";
      ctx.beginPath(); ctx.arc(x + 112 + p * 22, ry + 58, 7, 0, Math.PI * 2); ctx.fill();
    }
    if (next) {
      text(ctx, `→ ${next.name} · ${next.note}`, x + 230, ry + 58, 16, "#6b5636", "left", 600);
      const afford = state.coins >= next.price;
      const bx = x + w - 196, by = ry + 16;
      ctx.fillStyle = afford ? "#2e9e5b" : "rgba(0,0,0,0.22)";
      roundRect(ctx, bx, by, 148, 50, 12); ctx.fill();
      text(ctx, `BUY  🪙${next.price}`, bx + 74, by + 26, 19, "#fff", "center");
      state.buttons.push({ id: `buy:${item.id}`, x: bx, y: by, w: 148, h: 50 });
    } else {
      text(ctx, "★ BEST IN THE LAKE ★", x + w - 122, ry + 42, 18, "#c07f1a", "center");
    }
  });
  text(ctx, "B / Esc / click ✕ to close — gear is kept between days", VIEW.W / 2, y + h - 24, 15, "#8a7350", "center", 600);
  closeButton(ctx, state, x + w - 52, y + 8);
}

export function drawLog(ctx, state, t) {
  const w = 920, h = 540, x = VIEW.W / 2 - w / 2, y = 88;
  const found = SPECIES.filter((s) => state.log[s.id]?.count > 0).length;
  panel(ctx, x, y, w, h, "📖  Catch Log", `Day ${state.day}: ${state.catchesToday} fish · ${state.dayEarned}¢ · ${found}/${SPECIES.length} species`);
  SPECIES.forEach((s, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const cx = x + 28 + col * 296, cy = y + 84 + row * 104;
    const entry = state.log[s.id];
    ctx.fillStyle = entry ? "rgba(255,255,255,0.75)" : "rgba(0,0,0,0.06)";
    roundRect(ctx, cx, cy, 282, 92, 14); ctx.fill();
    ctx.strokeStyle = RARITY_COLORS[s.rarity]; ctx.lineWidth = 2.5; ctx.stroke();
    if (entry) {
      drawFish(ctx, cx + 72, cy + 40, 0.95, 1, s, t, { phase: i });
      text(ctx, s.name, cx + 132, cy + 24, 17, "#3d2c17");
      text(ctx, `×${entry.count} · best ${entry.best.toFixed(2)} kg`, cx + 132, cy + 48, 15, "#6b5636", "left", 600);
      text(ctx, "★".repeat(s.rarity), cx + 132, cy + 70, 15, RARITY_COLORS[s.rarity]);
    } else {
      drawFish(ctx, cx + 72, cy + 40, 0.95, 1, { ...s, body: "#9aa7ad", belly: "#c3ccd0", fin: "#7d8a90", pattern: "plain" }, t, { phase: i, alpha: 0.55 });
      text(ctx, "???", cx + 132, cy + 24, 18, "#8a7350");
      const spotNames = s.spots.map((id) => SPOTS.find((p) => p.id === id).name).join(" / ");
      text(ctx, `${spotNames}`, cx + 132, cy + 48, 14, "#8a7350", "left", 600);
      text(ctx, `feeds ${s.hours[0]}:00–${s.hours[1]}:00`, cx + 132, cy + 70, 14, "#8a7350", "left", 600);
    }
  });
  text(ctx, "L / Esc / click ✕ to close", VIEW.W / 2, y + h - 22, 15, "#8a7350", "center", 600);
  closeButton(ctx, state, x + w - 52, y + 8);
}

function closeButton(ctx, state, x, y) {
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath(); ctx.arc(x + 22, y + 22, 20, 0, Math.PI * 2); ctx.fill();
  text(ctx, "✕", x + 22, y + 23, 20, "#fff", "center");
  state.buttons.push({ id: "close", x, y, w: 44, h: 44 });
}

export function drawCatchCard(ctx, state, t) {
  const c = state.lastCatch;
  if (!c) return;
  const w = 640, h = 330, x = VIEW.W / 2 - w / 2, y = 150;
  ctx.fillStyle = "rgba(6,24,38,0.35)"; ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  ctx.fillStyle = "rgba(255,250,235,0.98)";
  roundRect(ctx, x, y, w, h, 24); ctx.fill();
  ctx.strokeStyle = RARITY_COLORS[c.species.rarity]; ctx.lineWidth = 6; ctx.stroke();
  text(ctx, c.perfect ? "🎯 PERFECT HOOK!" : "🎉 CAUGHT!", VIEW.W / 2, y + 40, 30, "#3d2c17", "center");
  if (c.isNew) {
    ctx.fillStyle = "#e4572e"; roundRect(ctx, x + w - 128, y + 18, 104, 36, 18); ctx.fill();
    text(ctx, "NEW! 📖", x + w - 76, y + 37, 18, "#fff", "center");
  }
  if (c.trophy) {
    ctx.fillStyle = "#ffc93d"; roundRect(ctx, x + 24, y + 18, 128, 36, 18); ctx.fill();
    text(ctx, "🏆 TROPHY", x + 88, y + 37, 18, "#6b4a00", "center");
  }
  // Water tank strip behind the fish.
  const tank = ctx.createLinearGradient(0, y + 66, 0, y + 196);
  tank.addColorStop(0, "#7fcbe8"); tank.addColorStop(1, "#2e7fa8");
  ctx.fillStyle = tank; roundRect(ctx, x + 30, y + 66, w - 60, 128, 16); ctx.fill();
  drawFish(ctx, VIEW.W / 2, y + 132 + Math.sin(t * 3) * 5, Math.min(2.5, c.size * 1.35), 1, c.species, t, { thrash: true });
  text(ctx, c.species.name, VIEW.W / 2, y + 222, 32, "#3d2c17", "center");
  text(ctx, `${"★".repeat(c.species.rarity)} ${RARITY_NAMES[c.species.rarity]} · ${c.kg.toFixed(2)} kg`,
    VIEW.W / 2, y + 254, 19, RARITY_COLORS[c.species.rarity], "center");
  text(ctx, `+🪙 ${c.paid} coins${c.combo > 1 ? `  (streak ×${c.combo.toFixed(2)})` : ""}   ·   ${state.catchesToday} caught today`,
    VIEW.W / 2, y + 286, 19, "#6b5636", "center");
  text(ctx, "Space / click to keep fishing", VIEW.W / 2, y + h + 30, 18, "#eaf6ff", "center");
}

export function drawTitle(ctx, state, t) {
  ctx.fillStyle = "rgba(6,24,38,0.30)"; ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  shadowText(ctx, "🌅 DAWNWATER ANGLER 🎣", VIEW.W / 2, 128, 64, "#fff7e0");
  shadowText(ctx, "One lake, three spots, a whole day of fish that fight back.", VIEW.W / 2, 182, 23, "#dff2ff");
  const lines = [
    "🖱  Aim with the mouse · HOLD Space / click to charge · release to cast",
    "👀  Watch the bobber: little dips are nibbles — strike only on the big plunge!",
    "🎣  HOLD to reel, but ease off when the fish lunges or the line snaps",
    "🪙  Sell the day's catch, upgrade rod, line and bait, fill the log (L)",
    "🌄  Spots (1·2·3) and the clock change what bites — legends feed at dawn",
  ];
  const w = 880, x = VIEW.W / 2 - w / 2, y = 222;
  ctx.fillStyle = "rgba(10,34,52,0.78)";
  roundRect(ctx, x, y, w, lines.length * 42 + 34, 20); ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,0.6)"; ctx.lineWidth = 2; ctx.stroke();
  lines.forEach((line, i) => text(ctx, line, VIEW.W / 2, y + 40 + i * 42, 20, "#eaf6ff", "center", 600));
  if (Math.sin(t * 3.2) > -0.35) shadowText(ctx, "▶  Click or press Space to start Day 1", VIEW.W / 2, y + lines.length * 42 + 86, 30, "#ffd166");
  if (state.bestDay > 0) shadowText(ctx, `Best day so far: ${state.bestDay}¢`, VIEW.W / 2, y + lines.length * 42 + 128, 18, "#bfe0f2");
}

export function drawDayEnd(ctx, state, t) {
  const w = 640, h = 440, x = VIEW.W / 2 - w / 2, y = 128;
  const rank = state.dayEarned >= 600 ? "👑 Legend of Dawnwater"
    : state.dayEarned >= state.quota * 1.6 ? "🏆 Master Angler"
    : state.dayEarned >= state.quota ? "🎣 Lake Regular"
    : state.dayEarned >= state.quota * 0.5 ? "🐟 Promising Fisher" : "🪱 Bait Thief's Friend";
  panel(ctx, x, y, w, h, `🌇  Day ${state.day} — the sun sets`, clockLabel(20));
  const rows = [
    ["Fish caught", `${state.catchesToday}`],
    ["Coins earned", `🪙 ${state.dayEarned}`],
    ["Day goal", `${state.quota}¢  ${state.dayEarned >= state.quota ? "✓ beaten!" : ""}`],
    ["Best catch", state.bestCatchToday ? `${state.bestCatchToday.species.name} · ${state.bestCatchToday.kg.toFixed(2)} kg` : "—"],
    ["Species in log", `${SPECIES.filter((s) => state.log[s.id]?.count > 0).length} / ${SPECIES.length}`],
    ["Coins in purse", `🪙 ${state.coins}  (spend them in the shop, B)`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 108 + i * 42;
    text(ctx, label, x + 52, ry, 20, "#6b5636", "left", 600);
    text(ctx, value, x + w - 52, ry, 20, "#3d2c17", "right");
  });
  text(ctx, rank, VIEW.W / 2, y + h - 66, 30, "#c07f1a", "center");
  if (Math.sin(t * 3.2) > -0.35) text(ctx, `Space / click — start Day ${state.day + 1} at dawn`, VIEW.W / 2, y + h - 28, 18, "#6b5636", "center", 600);
}

export function drawHelp(ctx, state) {
  const w = 820, h = 470, x = VIEW.W / 2 - w / 2, y = 118;
  panel(ctx, x, y, w, h, "❓  How to fish", "H / Esc to close");
  const lines = [
    ["Aim", "Mouse moves the cast target. Farther water, bigger fish."],
    ["Cast", "HOLD Space / mouse to charge power, release to throw."],
    ["Bite", "Nibbles dip the bobber a little. The real bite PLUNGES it with a ! — strike then."],
    ["Perfect", "Strike within a blink of the plunge for +50% coins."],
    ["Fight", "HOLD to reel. Fish lunge in bursts — releasing then saves the line."],
    ["Spots", "1 Sunlit Pier · 2 Reed Cove · 3 Deep Channel. Each holds different fish."],
    ["Clock", "Dawn and dusk feed the rare ones. The day ends at 20:00."],
    ["Shop / Log", "B opens the tackle shop, L the catch log. M mutes."],
  ];
  lines.forEach(([k, v], i) => {
    const ry = y + 104 + i * 44;
    text(ctx, k, x + 44, ry, 19, "#c07f1a");
    text(ctx, v, x + 170, ry, 18, "#3d2c17", "left", 600);
  });
  closeButton(ctx, state, x + w - 52, y + 8);
}
