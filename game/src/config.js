// HIVEHOLD tuning: every number that shapes how the game feels lives here.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  speed: 340,
  fireInterval: 0.16,
  bulletSpeed: 720,
  dashSpeed: 980,
  dashTime: 0.16,
  dashCooldown: 2.0,
  invulnTime: 2.0,
  maxLives: 3,
};

export const WASP_KINDS = {
  drone: { radius: 15, speed: 95, hp: 1, score: 100, color: '#ff3b30' },
  darter: { radius: 12, speed: 185, hp: 1, score: 150, color: '#ff7a1a' },
  tank: { radius: 24, speed: 55, hp: 3, score: 250, color: '#c81e5b' },
};

export const BOSS = { radius: 58, speed: 42, hp: 60, score: 2000, stingInterval: 1.4 };

export const SCORING = {
  pollen: 25,
  grazePerHit: 1,
  comboPerTier: 5,
  comboMax: 8,
  comboWindow: 3.0,
  grazeRadius: 30,
};

export const COLORS = {
  background: '#120d05',
  comb: '#241a08',
  honey: '#ffc233',
  honeyDeep: '#e89b0c',
  ink: '#0d0a06',
  threat: '#ff3b30',
  pollen: '#ffe066',
  player: '#ffd23f',
  text: '#fff3c4',
  muted: '#b99c5e',
};

/** Deterministic seeded random: the same seed always plays the same game. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}
