// HIVEHOLD waves: the director that feeds wasps into the arena.
// Wave N sends 4 + 2N wasps, mixed by kind; every 5th wave is a boss wave.
import { FIELD } from './config.js';
import { makeWasp, makeBoss } from './entities.js';

const WAVE_BREAK = 2.5;
const SPAWN_INTERVAL = 0.55;

/** The spawn list for wave `n`: kinds in the order they enter. */
export function buildWaveList(n, rng) {
  const count = 4 + 2 * n;
  const list = [];
  for (let i = 0; i < count; i += 1) {
    const roll = rng();
    if (n >= 4 && roll < 0.14) list.push('tank');
    else if (n >= 2 && roll < 0.45) list.push('darter');
    else list.push('drone');
  }
  return list;
}

/** A point just outside one edge of the arena, away from the bee. */
export function edgeSpawnPoint(state, rng) {
  const side = Math.floor(rng() * 4);
  const margin = 30;
  let x = 0;
  let y = 0;
  if (side === 0) { x = -margin; y = rng() * FIELD.height; }
  else if (side === 1) { x = FIELD.width + margin; y = rng() * FIELD.height; }
  else if (side === 2) { x = rng() * FIELD.width; y = -margin; }
  else { x = rng() * FIELD.width; y = FIELD.height + margin; }
  return { x, y };
}

/** Step the wave director: drip-feed the queue, then rest between waves. */
export function updateWaves(state, dt, sounds) {
  if (state.screen !== 'play') return;
  if (state.waveBreak > 0) {
    state.waveBreak -= dt;
    if (state.waveBreak <= 0) startWave(state, state.wave + 1, sounds);
    return;
  }
  if (state.spawnQueue.length > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      state.spawnTimer = SPAWN_INTERVAL;
      const kind = state.spawnQueue.shift();
      const point = edgeSpawnPoint(state, state.rng);
      state.wasps.push(makeWasp(kind, point.x, point.y, state.rng));
    }
    return;
  }
  if (state.wasps.length === 0 && state.boss === null) {
    state.waveBreak = WAVE_BREAK;
    state.waveBanner = WAVE_BREAK;
  }
}

/** Begin wave `n`: boss waves bring the Queen Hornet plus a small escort. */
export function startWave(state, n, sounds) {
  state.wave = n;
  state.spawnQueue = buildWaveList(n, state.rng);
  state.spawnTimer = 0.3;
  state.waveBanner = 2.0;
  if (n % 5 === 0) {
    state.boss = makeBoss(FIELD.width / 2, -70);
    state.wasps.push(state.boss);
    if (sounds) sounds.bossRoar();
  } else if (sounds) {
    sounds.waveStart();
  }
}

/** The boss fires a fan of stingers at the bee on a timer. */
export function bossAttack(state, sounds) {
  const boss = state.boss;
  if (!boss || boss.dead || boss.stingTimer > 0) return;
  boss.stingTimer = 1.4;
  const base = Math.atan2(state.bee.y - boss.y, state.bee.x - boss.x);
  for (const offset of [-0.35, 0, 0.35]) {
    const angle = base + offset;
    state.stings.push({
      x: boss.x + Math.cos(angle) * (boss.radius + 8),
      y: boss.y + Math.sin(angle) * (boss.radius + 8),
      vx: Math.cos(angle) * 260, vy: Math.sin(angle) * 260,
      radius: 6, dead: false,
    });
  }
  if (sounds) sounds.stingHit();
}
