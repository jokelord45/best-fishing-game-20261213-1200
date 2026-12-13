// species.js — the lake's fish, its three spots, and the tackle shop catalogue.
// Every species names where it lives, when it feeds, how hard it fights and what
// the day's log pays for it, so spot + time + bait choices actually matter.

export const SPOTS = [
  { id: "pier", name: "Sunlit Pier", key: "1", blurb: "Easy water. Small fish, honest bites.",
    sky: ["#8fd0f2", "#dff4ff"], deep: ["#2e7fa8", "#14486b"], accent: "#ffd166" },
  { id: "cove", name: "Reed Cove", key: "2", blurb: "Weeds and shade. Ambush fish hide here.",
    sky: ["#a8dcb8", "#eef9e2"], deep: ["#2f8f6e", "#14503c"], accent: "#b7e26b" },
  { id: "deep", name: "Deep Channel", key: "3", blurb: "Cold and dark. Big mouths, long fights.",
    sky: ["#7d9fd6", "#d9e6fb"], deep: ["#24507e", "#0c2748"], accent: "#8fd0ff" },
];

// rarity: 1 common .. 5 legendary. hours: [from, to] feeding window (24h clock).
// fight: pull strength. surge: how often it lunges. pattern drives the drawing.
export const SPECIES = [
  { id: "minnow", name: "Silver Minnow", rarity: 1, spots: ["pier", "cove"], hours: [6, 20],
    size: [0.7, 1.0], kg: [0.05, 0.2], coins: 4, fight: 0.35, surge: 0.4,
    body: "#c9d6dd", belly: "#f2f7f8", fin: "#9fb6c0", pattern: "plain" },
  { id: "bluegill", name: "Bluegill", rarity: 1, spots: ["pier", "cove"], hours: [7, 19],
    size: [0.9, 1.25], kg: [0.2, 0.6], coins: 8, fight: 0.55, surge: 0.7,
    body: "#4a86b8", belly: "#f2c14e", fin: "#2c5d8a", pattern: "gill" },
  { id: "perch", name: "Striped Perch", rarity: 2, spots: ["pier", "deep"], hours: [6, 12],
    size: [1.0, 1.4], kg: [0.4, 1.1], coins: 14, fight: 0.8, surge: 0.9,
    body: "#d9a441", belly: "#f6e3b4", fin: "#b3542e", pattern: "stripes" },
  { id: "trout", name: "Rainbow Trout", rarity: 2, spots: ["pier", "deep"], hours: [6, 11],
    size: [1.1, 1.55], kg: [0.6, 1.8], coins: 20, fight: 1.0, surge: 1.2,
    body: "#7fae9b", belly: "#f3e9d2", fin: "#c96f5a", pattern: "rainbow" },
  { id: "bass", name: "Largemouth Bass", rarity: 3, spots: ["cove", "pier"], hours: [15, 20],
    size: [1.3, 1.8], kg: [1.2, 3.4], coins: 32, fight: 1.35, surge: 1.3,
    body: "#5d7d3c", belly: "#e8ecc8", fin: "#425c2a", pattern: "lateral" },
  { id: "pike", name: "Reed Pike", rarity: 3, spots: ["cove"], hours: [6, 10],
    size: [1.5, 2.1], kg: [1.5, 4.2], coins: 40, fight: 1.5, surge: 1.6,
    body: "#6b7f4a", belly: "#dfe3b8", fin: "#4c5c33", pattern: "spots" },
  { id: "catfish", name: "Whisker Catfish", rarity: 3, spots: ["deep", "cove"], hours: [17, 20],
    size: [1.4, 2.0], kg: [2.0, 5.5], coins: 44, fight: 1.45, surge: 0.8,
    body: "#5a5f7a", belly: "#c9cbd8", fin: "#3f435c", pattern: "whiskers" },
  { id: "koi", name: "Ember Koi", rarity: 4, spots: ["cove"], hours: [8, 18],
    size: [1.2, 1.7], kg: [1.0, 2.6], coins: 85, fight: 1.25, surge: 1.1,
    body: "#f4f0e6", belly: "#ffffff", fin: "#e4572e", pattern: "koi" },
  { id: "sturgeon", name: "Old Sturgeon", rarity: 4, spots: ["deep"], hours: [6, 20],
    size: [1.9, 2.6], kg: [6, 14], coins: 110, fight: 2.0, surge: 0.9,
    body: "#7a7f85", belly: "#d5d8da", fin: "#565b61", pattern: "plates" },
  { id: "eel", name: "Moon Eel", rarity: 4, spots: ["deep"], hours: [18, 20],
    size: [1.6, 2.2], kg: [0.8, 2.2], coins: 95, fight: 1.6, surge: 1.9,
    body: "#3d4a8a", belly: "#aebcf0", fin: "#2a3566", pattern: "eel" },
  { id: "carp", name: "Golden Carp", rarity: 5, spots: ["pier", "cove", "deep"], hours: [6, 9],
    size: [1.5, 2.1], kg: [2.5, 6.0], coins: 220, fight: 1.9, surge: 1.5,
    body: "#f2b33d", belly: "#ffe9a8", fin: "#d9822b", pattern: "scales" },
  { id: "levi", name: "Dawnwater Leviathan", rarity: 5, spots: ["deep"], hours: [6, 8],
    size: [2.4, 3.1], kg: [12, 24], coins: 420, fight: 2.6, surge: 1.4,
    body: "#2e6f73", belly: "#bfe6dd", fin: "#1d4a4e", pattern: "plates" },
];

export const RARITY_NAMES = ["", "Common", "Uncommon", "Rare", "Epic", "Legendary"];
export const RARITY_COLORS = ["", "#c9d6dd", "#7fd08a", "#5ab0f2", "#c07ff2", "#ffc93d"];

// Gear tiers are bought once, in order, and change the cast, the fight and the bite.
export const SHOP = [
  { id: "rod", name: "Rod", icon: "🎣", tiers: [
    { name: "Willow Rod", price: 0, note: "the starter" },
    { name: "Cedar Rod", price: 70, note: "+cast range, wider bite window" },
    { name: "Carbon Rod", price: 190, note: "long casts, forgiving hook" },
    { name: "Dawnwater Rod", price: 420, note: "reach the far water, huge window" } ] },
  { id: "line", name: "Line", icon: "🧵", tiers: [
    { name: "Cotton Line", price: 0, note: "snaps if you bully it" },
    { name: "Braided Line", price: 60, note: "tension rises slower" },
    { name: "Steel Leader", price: 170, note: "hold through most surges" },
    { name: "Moonwire", price: 380, note: "nearly unbreakable" } ] },
  { id: "bait", name: "Bait", icon: "🪱", tiers: [
    { name: "Garden Worms", price: 0, note: "fish take their time" },
    { name: "River Shrimp", price: 55, note: "faster bites, better fish" },
    { name: "Glow Lure", price: 150, note: "rare fish come looking" },
    { name: "Dawn Moth", price: 340, note: "legends notice you" } ] },
  { id: "charm", name: "Charm", icon: "🍀", tiers: [
    { name: "No Charm", price: 0, note: "plain luck" },
    { name: "Lucky Bobber", price: 80, note: "+15% coins per catch" },
    { name: "Tide Charm", price: 210, note: "+35% coins, streaks forgive" } ] },
];

export function speciesAt(spotId, hour) {
  return SPECIES.filter((s) => s.spots.includes(spotId) && hour >= s.hours[0] && hour <= s.hours[1]);
}

// Weighted pick: rarity is rare, bait tier bends the odds toward the good stuff.
export function pickSpecies(spotId, hour, baitTier, rand) {
  const pool = speciesAt(spotId, hour);
  const list = pool.length ? pool : SPECIES.filter((s) => s.spots.includes(spotId));
  let total = 0;
  const weights = list.map((s) => {
    const base = [0, 34, 22, 11, 3.2, 0.9][s.rarity];
    const w = base * Math.pow(1 + baitTier * 0.38, s.rarity - 1);
    total += w;
    return w;
  });
  let roll = rand() * total;
  for (let i = 0; i < list.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return list[i];
  }
  return list[list.length - 1];
}

export function rollFish(species, rand) {
  const t = rand();
  const size = species.size[0] + (species.size[1] - species.size[0]) * t;
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * Math.pow(t, 1.4);
  const trophy = t > 0.92;
  const coins = Math.round(species.coins * (0.75 + t * 0.9) * (trophy ? 1.6 : 1));
  return { species, size, kg, coins, trophy };
}
