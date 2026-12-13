// main.js — Dawnwater Angler: one lake, three spots, a clock that changes what
// bites, a cast you aim and charge, a bite you must read (nibbles lie, the
// plunge doesn't), and a fight where holding on through a lunge snaps the line.

import { SPOTS, SPECIES, SHOP, pickSpecies, rollFish } from "./species.js";
import { VIEW, drawSkyAndLand, drawWater, drawPierAndAngler, drawFish, drawBobberAndLine } from "./render.js";
import { drawHud, drawBanner, drawFloaters, drawFightMeter, drawPowerMeter, drawShop, drawLog, drawCatchCard, drawTitle, drawDayEnd, drawHelp } from "./ui.js";
import { ensureAudio, toggleMute, sfx } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");

let seed = Number(params.get("seed") || (Math.random() * 1e9) | 0);
function rand() {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

const state = {
  phase: "title", overlay: null,
  hour: 6.4, day: 1, coins: 40, catchesToday: 0, dayEarned: 0,
  streak: 0, combo: 1, quota: 250, bestDay: 0, bestCatchToday: null,
  spot: "pier", gear: { rod: 0, line: 0, bait: 0, charm: 0 }, log: {},
  aimX: 820, power: 0, powerDir: 1, powerTarget: 0.5,
  bobber: null, castAnim: null, waitStage: null, waitTimer: 0, nibblesLeft: 0,
  biteAt: -9, biteWindow: 0.8, targetSwimmer: null, bullseye: false,
  fight: null, lastCatch: null, swimmers: [], particles: [], ripples: [],
  floaters: [], banner: null, hint: "", buttons: [],
  rodBend: 0, rodSwing: 0, lean: 0, muted: false, holding: false,
  shotMode: Boolean(SHOT),
};
try { state.bestDay = Number(localStorage.getItem("dawnwater-best-day") || 0); } catch { /* private mode */ }

const rodRange = () => 880 + state.gear.rod * 115;
const biteWindowSecs = () => 0.78 + state.gear.rod * 0.17;
const charmMult = () => [1, 1.15, 1.35][state.gear.charm];

function announce(msg) { statusEl.textContent = msg; }
function banner(text, sub = "", color = "#fff", secs = 2.2, size = 46) {
  state.banner = { text, sub, color, size, until: performance.now() / 1000 + secs };
}
function floater(x, y, text, color = "#ffd166", size = 26) {
  state.floaters.push({ x, y, text, color, size, t: 0 });
}
function splash(x, y, n = 16, power = 1) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x, y, vx: (rand() - 0.5) * 190 * power, vy: -(60 + rand() * 190) * power,
      r: 2 + rand() * 3.4, t: 0, life: 0.55 + rand() * 0.4, color: "rgba(220,245,255,0.9)",
    });
  }
  state.ripples.push({ x, y: VIEW.WATER_Y + 4, r: 8, t: 0 });
}
function sparkle(x, y, n = 22) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x: x + (rand() - 0.5) * 90, y: y + (rand() - 0.5) * 60,
      vx: (rand() - 0.5) * 60, vy: -30 - rand() * 70,
      r: 2 + rand() * 3, t: 0, life: 0.9 + rand() * 0.6, color: "rgba(255,214,102,0.95)",
    });
  }
}

// --- the living lake: fish that swim the cutaway, species by spot and hour ---
function spawnSwimmer(anywhere = false) {
  const species = pickSpecies(state.spot, state.hour, state.gear.bait + (state.bullseye ? 1 : 0), rand);
  const dir = rand() < 0.5 ? 1 : -1;
  return {
    species, size: lerp(species.size[0], species.size[1], rand()),
    x: anywhere ? 380 + rand() * 860 : dir > 0 ? 340 : 1260,
    y: VIEW.WATER_Y + 56 + rand() * 190,
    dir, speed: 22 + rand() * 42, phase: rand() * 9, curious: false, flee: 0,
  };
}
function refreshSwimmers() {
  state.swimmers = Array.from({ length: 9 }, () => spawnSwimmer(true));
}
refreshSwimmers();

function updateSwimmers(dt, t) {
  for (const s of state.swimmers) {
    if (s.curious && state.bobber) {
      const tx = state.bobber.x + Math.sin(t * 1.6 + s.phase) * 46;
      const ty = VIEW.WATER_Y + 44 + Math.sin(t * 2.3 + s.phase) * 12;
      s.dir = tx >= s.x ? 1 : -1;
      s.x += clamp(tx - s.x, -1, 1) * Math.min(Math.abs(tx - s.x), dt * 130);
      s.y += clamp(ty - s.y, -1, 1) * Math.min(Math.abs(ty - s.y), dt * 90);
    } else {
      const sp = s.speed * (s.flee > 0 ? 4.2 : 1);
      s.x += s.dir * sp * dt;
      s.y += Math.sin(t * 1.4 + s.phase) * 9 * dt;
      s.y = clamp(s.y, VIEW.WATER_Y + 40, VIEW.H - 70);
      if (s.flee > 0) s.flee -= dt;
      if (s.x < 330 || s.x > 1270) Object.assign(s, spawnSwimmer(false));
    }
    if (rand() < dt * 0.25) {
      state.particles.push({ x: s.x + s.dir * 30 * s.size, y: s.y - 6, vx: 0, vy: -26 - rand() * 20, r: 2 + rand() * 2.4, t: 0, life: 1.4, color: "rgba(200,240,255,0.55)", bubble: true });
    }
  }
}

// --- casting ---
function startCharge() {
  state.phase = "charging";
  state.power = 0; state.powerDir = 1;
  state.powerTarget = clamp((state.aimX - 400) / (rodRange() - 400), 0.04, 1);
}
function releaseCast() {
  const landingX = 400 + state.power * (rodRange() - 400);
  state.bullseye = Math.abs(state.power - state.powerTarget) < 0.055;
  state.phase = "casting";
  state.castAnim = { t: 0, dur: 0.78, fromX: 470, fromY: 210, toX: landingX };
  state.rodSwing = -0.55;
  sfx.cast();
  if (state.bullseye) floater(landingX, VIEW.WATER_Y - 90, "🎯 Bullseye cast!", "#ffd166", 28);
}
function landBobber(x) {
  state.bobber = { x, y: VIEW.WATER_Y + 2, dip: 0 };
  state.phase = "waiting";
  state.waitStage = "approach";
  state.waitTimer = (1.1 + rand() * 2.4) / (1 + state.gear.bait * 0.35);
  splash(x, VIEW.WATER_Y, 14, 0.8);
  sfx.splash(false);
  refreshSwimmers(); // fresh water, bait and bullseye bend who shows up
}
function reelIn(message) {
  state.bobber = null; state.targetSwimmer = null; state.waitStage = null;
  state.phase = "idle";
  if (message) banner(message, "", "#dff2ff", 1.4, 34);
}
function breakStreak() {
  if (state.gear.charm >= 2 && state.streak > 0) state.streak = Math.max(0, state.streak - 1);
  else state.streak = 0;
  state.combo = 1 + Math.min(state.streak, 6) * 0.25;
}

// --- waiting for the bite: nibbles lie, the plunge doesn't ---
function updateWaiting(dt, now) {
  if (!state.bobber) return;
  state.bobber.y = VIEW.WATER_Y + 2 + Math.sin(now * 2.4) * 2.4 + state.bobber.dip * 17;
  state.bobber.dip = Math.max(0, state.bobber.dip - dt * 2.6);
  state.waitTimer -= dt;
  if (state.waitStage === "approach" && state.waitTimer <= 0) {
    // The boldest swimmer comes to look; better bait draws rarer mouths.
    const sorted = [...state.swimmers].sort((a, b) => b.species.rarity - a.species.rarity);
    const pickFrom = sorted.slice(0, Math.max(2, 7 - state.gear.bait * 2));
    state.targetSwimmer = pickFrom[(rand() * pickFrom.length) | 0];
    state.targetSwimmer.curious = true;
    state.waitStage = "nibble";
    state.nibblesLeft = 1 + ((rand() * 3) | 0);
    state.waitTimer = 0.9 + rand() * 1.3;
  } else if (state.waitStage === "nibble" && state.waitTimer <= 0) {
    if (state.nibblesLeft > 0) {
      state.nibblesLeft--;
      state.bobber.dip = 0.45;
      floater(state.bobber.x, VIEW.WATER_Y - 54, "…", "#dff2ff", 30);
      sfx.nibble();
      state.waitTimer = 0.65 + rand() * 0.95;
    } else {
      state.waitStage = "bite";
      state.biteAt = now;
      state.biteWindow = biteWindowSecs();
      state.bobber.dip = 1.25;
      splash(state.bobber.x, VIEW.WATER_Y, 20, 1.05);
      floater(state.bobber.x, VIEW.WATER_Y - 86, "❗", "#ffd166", 52);
      sfx.bite();
      announce("Bite! Strike now!");
    }
  } else if (state.waitStage === "bite" && now - state.biteAt > state.biteWindow) {
    const stolen = rand() < 0.62;
    if (state.targetSwimmer) { state.targetSwimmer.curious = false; state.targetSwimmer.flee = 1.6; state.targetSwimmer.dir = 1; }
    state.targetSwimmer = null;
    breakStreak();
    sfx.escape();
    if (stolen) reelIn("It stole the bait! 🪱");
    else {
      banner("Too slow — it slipped away", "", "#dff2ff", 1.6, 34);
      state.waitStage = "approach";
      state.waitTimer = 1.4 + rand() * 2;
    }
  }
}

function strike(now) {
  if (state.waitStage === "bite") {
    const perfect = now - state.biteAt < 0.26;
    const swimmer = state.targetSwimmer;
    const rolled = rollFish(swimmer.species, rand);
    rolled.size = swimmer.size;
    state.swimmers = state.swimmers.filter((s) => s !== swimmer);
    state.swimmers.push(spawnSwimmer(false));
    state.targetSwimmer = null;
    const dist = Math.max(120, state.bobber.x - 345);
    state.fight = {
      fish: rolled, perfect, dist, tension: 26, stamina: 1,
      x: state.bobber.x, y: VIEW.WATER_Y + 66, surging: false, telegraph: 0,
      nextSurge: 1.5 + rand() * 1.6, surgeLeft: 0, overTime: 0, clickTimer: 0, leap: 0,
    };
    state.phase = "fight";
    state.bobber = null;
    banner(perfect ? "🎯 PERFECT HOOK!" : "🎣 HOOKED!", `${rolled.species.name} · ${"★".repeat(rolled.species.rarity)}`, perfect ? "#ffd166" : "#fff", 1.7, 44);
    sfx.hook(); sfx.splash(true);
    splash(state.fight.x, VIEW.WATER_Y, 26, 1.25);
    announce(`Hooked a ${rolled.species.name}. Hold to reel, release when it lunges.`);
  } else if (state.waitStage === "nibble") {
    if (state.targetSwimmer) { state.targetSwimmer.curious = false; state.targetSwimmer.flee = 1.8; state.targetSwimmer.dir = 1; }
    state.targetSwimmer = null;
    banner("Too soon! You spooked it", "Wait for the big plunge ❗", "#ffb59a", 1.7, 36);
    sfx.escape();
    state.waitStage = "approach";
    state.waitTimer = 1.8 + rand() * 2.2;
  } else {
    reelIn();
  }
}

// --- the fight: tension is the whole game ---
function updateFight(dt, t) {
  const f = state.fight;
  if (!f) return;
  const sp = f.fish.species;
  // Surge cycle: calm, a telegraphed thrash, then the lunge.
  if (!f.surging && f.telegraph <= 0) {
    f.nextSurge -= dt * (0.55 + sp.surge * 0.5) * (0.45 + f.stamina * 0.75);
    if (f.nextSurge <= 0) { f.telegraph = 0.48; sfx.surge(); floater(f.x, f.y - 66, "⚠", "#ff9a7a", 38); }
  } else if (f.telegraph > 0) {
    f.telegraph -= dt;
    if (f.telegraph <= 0) { f.surging = true; f.surgeLeft = (0.75 + rand() * 0.55) * (0.5 + f.stamina * 0.7); }
  } else if (f.surging) {
    f.surgeLeft -= dt;
    if (f.surgeLeft <= 0) { f.surging = false; f.nextSurge = 1.7 + rand() * 1.9; }
  }

  const holding = state.holding;
  if (holding) {
    f.tension += dt * (13 + sp.fight * 11) * (f.surging ? 2.5 : 1) / (1 + state.gear.line * 0.5);
    f.dist -= dt * (52 + state.gear.rod * 9) * (1.12 - f.stamina * 0.55) * (f.surging ? 0.12 : 1);
    f.clickTimer -= dt;
    if (f.clickTimer <= 0) { sfx.reelClick(); f.clickTimer = 0.09; }
  } else {
    f.tension -= dt * 48;
    if (f.surging) f.dist += dt * 40 * sp.fight * (0.45 + f.stamina * 0.75);
    else f.dist += dt * 5;
  }
  f.stamina = clamp(f.stamina - dt * (holding && !f.surging ? 0.062 : 0.014) * (1.55 - sp.fight * 0.22), 0, 1);
  f.tension = clamp(f.tension, 0, 100);
  f.dist = clamp(f.dist, 0, 980);

  if (f.tension >= 99.5) {
    f.overTime += dt;
    if (f.overTime > 0.55 && !state.shotMode) return snapLine();
  } else f.overTime = Math.max(0, f.overTime - dt * 2);

  // Fish position: dragged toward the pier, lunging away, leaping when close.
  f.x = 345 + f.dist;
  const depth = VIEW.WATER_Y + 58 + (sp.rarity * 9) + Math.sin(t * 2.1) * 16;
  if (f.surging && f.dist < 330 && f.leap <= 0 && rand() < dt * 1.6) f.leap = 0.85;
  if (f.leap > 0) {
    f.leap -= dt;
    const k = 1 - Math.abs(f.leap / 0.85 - 0.5) * 2;
    f.y = lerp(depth, VIEW.WATER_Y - 64, Math.max(0, k));
    if (rand() < dt * 22) splash(f.x, VIEW.WATER_Y, 3, 0.7);
  } else f.y = lerp(f.y, depth, Math.min(1, dt * 5));
  state.rodBend = 0.25 + (f.tension / 100) * 0.85;
  state.lean = f.tension / 160;

  if (f.dist <= 26 && !state.shotMode) landCatch();
}

function snapLine() {
  const name = state.fight.fish.species.name;
  state.fight = null; state.phase = "idle"; state.rodBend = 0; state.lean = 0;
  breakStreak();
  banner("💥 THE LINE SNAPPED!", `The ${name} is gone. Ease off during lunges!`, "#ff9a7a", 2.4, 42);
  sfx.snap();
  announce("The line snapped.");
}

function landCatch() {
  const f = state.fight;
  const c = f.fish;
  state.combo = 1 + Math.min(state.streak, 6) * 0.25;
  const paid = Math.round(c.coins * state.combo * (f.perfect ? 1.5 : 1) * charmMult());
  const isNew = !state.log[c.species.id];
  const entry = state.log[c.species.id] || { count: 0, best: 0 };
  entry.count++; entry.best = Math.max(entry.best, c.kg);
  state.log[c.species.id] = entry;
  state.coins += paid; state.dayEarned += paid; state.catchesToday++;
  if (!state.bestCatchToday || c.kg > state.bestCatchToday.kg) state.bestCatchToday = c;
  state.lastCatch = { ...c, paid, perfect: f.perfect, isNew, combo: state.combo };
  state.streak++;
  state.combo = 1 + Math.min(state.streak, 6) * 0.25;
  state.fight = null; state.phase = "catch"; state.rodBend = 0; state.lean = 0;
  sparkle(360, VIEW.WATER_Y - 60, 26);
  splash(355, VIEW.WATER_Y, 24, 1.2);
  sfx.catchFanfare(c.species.rarity); sfx.coin();
  announce(`Caught a ${c.species.name}, ${c.kg.toFixed(2)} kilograms, worth ${paid} coins.`);
}

function endDay() {
  state.phase = "dayend"; state.bobber = null; state.fight = null; state.overlay = null;
  state.bestDay = Math.max(state.bestDay, state.dayEarned);
  try { localStorage.setItem("dawnwater-best-day", String(state.bestDay)); } catch { /* ignore */ }
  sfx.dayEnd();
  announce(`Day ${state.day} over. Earned ${state.dayEarned} coins.`);
}
function nextDay() {
  state.day++; state.hour = 6.05; state.catchesToday = 0; state.dayEarned = 0;
  state.bestCatchToday = null; state.quota = Math.min(520, 250 + (state.day - 1) * 45);
  state.phase = "idle"; state.lastCatch = null;
  refreshSwimmers();
  banner(`🌅 Day ${state.day}`, `Goal: earn ${state.quota}¢ before 20:00`, "#fff7e0", 2.4, 44);
}

// --- input ---
function setSpot(id) {
  if (state.spot === id) return;
  state.spot = id;
  if (state.phase === "waiting") reelIn();
  refreshSwimmers();
  const spot = SPOTS.find((s) => s.id === id);
  banner(spot.name, spot.blurb, "#fff7e0", 1.8, 38);
  sfx.ui();
}
function buy(itemId) {
  const item = SHOP.find((i) => i.id === itemId);
  const next = item.tiers[state.gear[itemId] + 1];
  if (!next) return;
  if (state.coins < next.price) { sfx.denied(); banner("Not enough coins", `The ${next.name} costs ${next.price}¢`, "#ffb59a", 1.6, 34); return; }
  state.coins -= next.price;
  state.gear[itemId]++;
  sfx.buy();
  banner(`${item.icon} ${next.name}!`, next.note, "#b7e26b", 1.8, 36);
  if (itemId === "bait") refreshSwimmers();
}
function press(now) {
  ensureAudio();
  if (state.overlay) return;
  switch (state.phase) {
    case "title": state.phase = "idle"; banner("🌅 Day 1 — Dawnwater Lake", `Earn ${state.quota}¢ before 20:00. Aim, hold, release!`, "#fff7e0", 2.6, 42); break;
    case "idle": startCharge(); break;
    case "waiting": strike(now); break;
    case "fight": state.holding = true; break;
    case "catch":
      state.lastCatch = null;
      if (state.hour >= 20) endDay(); else state.phase = "idle";
      break;
    case "dayend": nextDay(); break;
    default: break;
  }
}
function release() {
  if (state.phase === "charging") releaseCast();
  state.holding = false;
}
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * VIEW.W, y: ((e.clientY - r.top) / r.height) * VIEW.H };
}
canvas.addEventListener("pointermove", (e) => {
  const p = canvasPos(e);
  state.aimX = clamp(p.x, 410, rodRange());
});
canvas.addEventListener("pointerdown", (e) => {
  ensureAudio();
  const p = canvasPos(e);
  state.aimX = clamp(p.x, 410, rodRange());
  const btn = [...state.buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn) { handleButton(btn.id); return; }
  press(performance.now() / 1000);
});
window.addEventListener("pointerup", release);
function handleButton(id) {
  if (id.startsWith("spot:")) setSpot(id.slice(5));
  else if (id.startsWith("buy:")) buy(id.slice(4));
  else if (id === "close") state.overlay = null;
  else if (id === "shop") state.overlay = state.overlay === "shop" ? null : "shop";
  else if (id === "log") state.overlay = state.overlay === "log" ? null : "log";
  else if (id === "help") state.overlay = state.overlay === "help" ? null : "help";
  else if (id === "sound") state.muted = toggleMute();
  sfx.ui();
}
window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === " " || k === "enter") { e.preventDefault(); press(performance.now() / 1000); }
  else if (k === "1" || k === "2" || k === "3") setSpot(SPOTS[Number(k) - 1].id);
  else if (k === "b") handleButton("shop");
  else if (k === "l") handleButton("log");
  else if (k === "h") handleButton("help");
  else if (k === "m") handleButton("sound");
  else if (k === "escape") state.overlay = null;
});
window.addEventListener("keyup", (e) => {
  if (e.key === " " || e.key === "Enter") release();
});

function hintFor() {
  if (state.overlay) return "";
  switch (state.phase) {
    case "idle": return "Aim with the mouse · HOLD Space/click to charge · release in the green to hit your mark";
    case "charging": return "Release in the green zone for a bullseye cast 🎯";
    case "casting": return "";
    case "waiting": return state.waitStage === "bite" ? "❗ STRIKE! Space / click NOW!"
      : state.waitStage === "nibble" ? "Nibbles… wait for the plunge ❗ (strike early and you spook it)"
      : "Waiting… fish are checking the bait (Space reels in)";
    case "fight": return "";
    case "catch": return "";
    default: return "";
  }
}

// --- staged scenes for the entry screenshots (?shot=cover|cast|catch|shop) ---
function stageShot() {
  if (!SHOT) return;
  state.coins = 518; state.catchesToday = 9; state.dayEarned = 486;
  state.streak = 3; state.combo = 1.75;
  state.gear = { rod: 1, line: 1, bait: 2, charm: 0 };
  for (const id of ["minnow", "bluegill", "perch", "trout", "bass", "pike", "catfish"]) {
    state.log[id] = { count: 2 + ((rand() * 4) | 0), best: 0.4 + rand() * 2.6 };
  }
  if (SHOT === "cover") {
    state.hour = 18.55; state.phase = "fight";
    const carp = SPECIES.find((s) => s.id === "carp");
    state.fight = { fish: { species: carp, size: 2.0, kg: 5.4, coins: 220, trophy: true }, perfect: true,
      dist: 430, tension: 64, stamina: 0.46, x: 775, y: VIEW.WATER_Y - 58,
      surging: true, telegraph: 0, nextSurge: 9, surgeLeft: 9, overTime: 0, clickTimer: 0, leap: 0.42 };
    state.rodBend = 0.85; state.lean = 0.4;
    banner("🎣 HOOKED!", "Golden Carp · ★★★★★ Legendary — ease off, it's lunging!", "#ffd166", 999, 48);
  } else if (SHOT === "cast") {
    state.hour = 8.2; state.phase = "charging"; state.aimX = 985; state.power = 0.71;
    state.powerTarget = clamp((985 - 400) / (rodRange() - 400), 0, 1);
    state.rodBend = -0.35;
  } else if (SHOT === "catch") {
    state.hour = 17.35; state.phase = "catch"; state.overlay = "log";
    const koi = SPECIES.find((s) => s.id === "koi");
    state.log.koi = { count: 1, best: 2.31 };
    state.catchesToday = 10;
    state.lastCatch = { species: koi, size: 1.62, kg: 2.31, coins: 85, trophy: true, paid: 223, perfect: true, isNew: true, combo: 1.75 };
  } else if (SHOT === "shop") {
    state.hour = 12.4; state.phase = "idle"; state.overlay = "shop";
  }
  refreshSwimmers();
}
stageShot();

// --- main loop ---
let last = performance.now() / 1000;
function frame() {
  const now = performance.now() / 1000;
  const dt = Math.min(0.05, now - last);
  last = now;
  const t = now;

  if (!state.overlay && state.phase !== "title" && state.phase !== "dayend" && !state.shotMode) {
    state.hour += dt / 38; // a game hour every 38 seconds
    if (state.hour >= 20 && (state.phase === "idle" || state.phase === "waiting" || state.phase === "charging")) endDay();
    state.hour = Math.min(state.hour, 20.4);
  }
  if (state.phase === "charging" && !state.shotMode) {
    state.power += state.powerDir * dt * 1.05;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
    state.rodBend = -0.15 - state.power * 0.4;
  }
  if (state.phase === "casting" && state.castAnim) {
    const a = state.castAnim;
    a.t += dt;
    const k = Math.min(1, a.t / a.dur);
    state.bobber = {
      x: lerp(a.fromX, a.toX, k),
      y: lerp(a.fromY, VIEW.WATER_Y + 2, k) - Math.sin(k * Math.PI) * 150,
      dip: 0,
    };
    state.rodSwing = lerp(state.rodSwing, 0.25, dt * 7);
    if (k >= 1) { state.castAnim = null; landBobber(a.toX); }
  } else {
    state.rodSwing = lerp(state.rodSwing, 0, dt * 6);
    if (state.phase === "idle") state.rodBend = lerp(state.rodBend, 0.05, dt * 5);
  }
  if (state.phase === "waiting" && !state.overlay) updateWaiting(dt, now);
  if (state.phase === "fight" && !state.overlay) updateFight(state.shotMode ? dt * 0.12 : dt, t);
  updateSwimmers(state.overlay ? dt * 0.25 : dt, t);
  state.hint = hintFor();

  // Draw.
  const sky = drawSkyAndLand(ctx, state, t);
  drawWater(ctx, state, t, sky);
  for (const s of state.swimmers) {
    if (state.fight && s.curious) continue;
    drawFish(ctx, s.x, s.y, s.size, s.dir, s.species, t, { phase: s.phase, alpha: 0.92 });
  }
  // Ripples under the bobber and splashes.
  for (const r of state.ripples) {
    r.t += dt; r.r += dt * 46;
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.55 - r.t * 0.5)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
  }
  state.ripples = state.ripples.filter((r) => r.t < 1.1);
  if (state.bobber && state.phase === "waiting" && rand() < dt * 2.2) {
    state.ripples.push({ x: state.bobber.x, y: VIEW.WATER_Y + 5, r: 7, t: 0 });
  }

  const rod = drawPierAndAngler(ctx, state, t);
  const tip = { x: rod.tipX, y: rod.tipY };

  // Aim marker + dotted arc while idle/charging.
  if ((state.phase === "idle" || state.phase === "charging") && !state.overlay) {
    const ax = state.phase === "charging" ? 400 + state.powerTarget * (rodRange() - 400) : state.aimX;
    ctx.strokeStyle = "rgba(255,209,102,0.9)"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(ax, VIEW.WATER_Y + 4, 30 + Math.sin(t * 4) * 4, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "rgba(255,209,102,0.95)";
    ctx.beginPath(); ctx.arc(ax, VIEW.WATER_Y + 4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    for (let i = 1; i < 14; i++) {
      const k = i / 14;
      const x = lerp(tip.x, ax, k);
      const y = lerp(tip.y, VIEW.WATER_Y, k) - Math.sin(k * Math.PI) * 165;
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  if (state.phase === "fight" && state.fight) {
    const f = state.fight;
    const mouth = { x: f.x - f.fish.size * 26, y: f.y - 4 };
    drawBobberAndLine(ctx, tip, { ...mouth, dip: 0 }, f.tension, t, false);
    drawFish(ctx, f.x, f.y, f.fish.size, -1, f.fish.species, t,
      { thrash: f.surging || f.telegraph > 0, hooked: true, tilt: f.leap > 0 ? -0.5 : 0.08 });
  } else if (state.bobber) {
    drawBobberAndLine(ctx, tip, state.bobber, state.phase === "waiting" ? 8 : 0, t);
  }

  // Particles.
  for (const p of state.particles) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (!p.bubble) p.vy += 620 * dt;
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  state.particles = state.particles.filter((p) => p.t < p.life && p.y < VIEW.H + 10);

  drawHud(ctx, state, t);
  drawPowerMeter(ctx, state);
  drawFightMeter(ctx, state, t);
  drawBanner(ctx, state, now);
  drawFloaters(ctx, state, dt);
  if (state.overlay === "shop") drawShop(ctx, state);
  if (state.overlay === "log") drawLog(ctx, state, t);
  if (state.overlay === "help") drawHelp(ctx, state);
  if (state.phase === "catch") drawCatchCard(ctx, state, t);
  if (state.phase === "title") drawTitle(ctx, state, t);
  if (state.phase === "dayend") drawDayEnd(ctx, state, t);

  requestAnimationFrame(frame);
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.W * dpr;
  canvas.height = VIEW.H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resize);
resize();
requestAnimationFrame(frame);
