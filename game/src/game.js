// HIVEHOLD game: the game object, its fixed-step rules, and scoring.
// Scoring pays for risk: kills and pollen scale with the graze combo (x2-x8),
// and every death names its cause on the game-over screen.
import { FIELD, STEP, PLAYER, SCORING, mulberry32, distance } from './config.js';
import {
  makeBee, makePollen, makeSpark,
  moveBee, tryDash, moveWasps, moveProjectiles, sweepDead, nearestWasp,
} from './entities.js';
import { updateWaves, startWave, bossAttack } from './waves.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function createGame(seed) {
  return {
    seed: seed ?? 1337,
    rng: mulberry32(seed ?? 1337),
    screen: SCREEN_TITLE,
    time: 0,
    score: 0,
    lives: PLAYER.maxLives,
    wave: 0,
    comboChain: 0,
    comboTimer: 0,
    multiplier: 1,
    bestCombo: 1,
    kills: 0,
    pollenCollected: 0,
    deathReason: '',
    waveBreak: 0,
    waveBanner: 0,
    bee: makeBee(),
    bullets: [],
    wasps: [],
    stings: [],
    pollens: [],
    sparks: [],
    floaters: [],
    spawnQueue: [],
    spawnTimer: 0,
    boss: null,
  };
}

/** Start a fresh run from the title screen. */
export function startRun(state) {
  const fresh = createGame(state.seed);
  Object.assign(state, fresh);
  state.screen = SCREEN_PLAY;
  startWave(state, 1, null);
}

/** Add a floating score label that rises and fades. */
function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color: color || '#fff3c4', life: 1, dead: false });
}

/** Recompute the combo multiplier from the current chain. */
function refreshMultiplier(state) {
  state.multiplier = Math.min(
    SCORING.comboMax,
    1 + Math.floor(state.comboChain / SCORING.comboPerTier),
  );
  if (state.multiplier > state.bestCombo) state.bestCombo = state.multiplier;
}

/** A graze or a kill feeds the combo and resets its window. */
function feedCombo(state, amount) {
  state.comboChain += amount;
  state.comboTimer = SCORING.comboWindow;
  refreshMultiplier(state);
}

/** Award points, already scaled by the combo multiplier. */
function awardPoints(state, base, x, y) {
  const gained = base * state.multiplier;
  state.score += gained;
  addFloater(state, x, y, `+${gained}`, '#ffe066');
}

function fireStinger(state, sounds) {
  const bee = state.bee;
  if (bee.fireCooldown > 0) return;
  bee.fireCooldown = PLAYER.fireInterval;
  const angle = bee.facing;
  state.bullets.push({
    x: bee.x + Math.cos(angle) * (bee.radius + 8),
    y: bee.y + Math.sin(angle) * (bee.radius + 8),
    vx: Math.cos(angle) * PLAYER.bulletSpeed,
    vy: Math.sin(angle) * PLAYER.bulletSpeed,
    radius: 5, dead: false,
  });
  if (sounds) sounds.shoot();
}

function killWasp(state, wasp, sounds) {
  wasp.dead = true;
  state.kills += 1;
  feedCombo(state, 1);
  awardPoints(state, wasp.score, wasp.x, wasp.y);
  state.sparks.push(...makeSpark(wasp.x, wasp.y, wasp.color, wasp.kind === 'boss' ? 40 : 14, state.rng));
  for (let i = 0; i < (wasp.kind === 'tank' ? 3 : wasp.kind === 'boss' ? 8 : 2); i += 1) {
    state.pollens.push(makePollen(wasp.x, wasp.y, state.rng));
  }
  if (wasp.kind === 'boss') {
    state.boss = null;
    addFloater(state, wasp.x, wasp.y - 40, 'QUEEN DOWN!', '#ff5c8a');
  }
  if (sounds) sounds.stingHit();
}

function hurtBee(state, reason, sounds) {
  const bee = state.bee;
  if (bee.invuln > 0 || state.screen !== SCREEN_PLAY) return;
  state.lives -= 1;
  state.comboChain = 0;
  state.comboTimer = 0;
  refreshMultiplier(state);
  state.sparks.push(...makeSpark(bee.x, bee.y, '#ffd23f', 26, state.rng));
  if (sounds) sounds.hurt();
  if (state.lives <= 0) {
    state.deathReason = reason;
    state.screen = SCREEN_OVER;
    if (sounds) sounds.gameOver();
    return;
  }
  bee.invuln = PLAYER.invulnTime;
  bee.x = FIELD.width / 2;
  bee.y = FIELD.height / 2;
  for (const wasp of state.wasps) {
    if (wasp.kind !== 'boss' && distance(wasp.x, wasp.y, bee.x, bee.y) < 180) {
      wasp.dead = true;
      state.sparks.push(...makeSpark(wasp.x, wasp.y, wasp.color, 8, state.rng));
    }
  }
}

/** Every collision this frame: bullets, grazes, pollen, stings, contact. */
function checkCollisions(state, sounds) {
  const bee = state.bee;
  for (const bullet of state.bullets) {
    if (bullet.dead) continue;
    for (const wasp of state.wasps) {
      if (wasp.dead) continue;
      if (distance(bullet.x, bullet.y, wasp.x, wasp.y) < bullet.radius + wasp.radius) {
        bullet.dead = true;
        wasp.hp -= 1;
        wasp.flash = 0.12;
        if (wasp.hp <= 0) killWasp(state, wasp, sounds);
        break;
      }
    }
  }
  for (const wasp of state.wasps) {
    if (wasp.dead) continue;
    const d = distance(bee.x, bee.y, wasp.x, wasp.y);
    if (d < bee.radius + wasp.radius) {
      if (bee.invuln <= 0 && bee.dashTime <= 0) {
        hurtBee(state, wasp.kind === 'boss' ? 'CRUSHED BY THE QUEEN HORNET' : 'STUNG BY A WASP', sounds);
      }
      continue;
    }
    if (!wasp.grazed && d < bee.radius + wasp.radius + SCORING.grazeRadius) {
      wasp.grazed = true;
      feedCombo(state, SCORING.grazePerHit);
      if (sounds) sounds.graze();
    }
  }
  for (const sting of state.stings) {
    if (sting.dead) continue;
    if (distance(sting.x, sting.y, bee.x, bee.y) < sting.radius + bee.radius) {
      sting.dead = true;
      if (bee.invuln <= 0 && bee.dashTime <= 0) {
        hurtBee(state, 'HIT BY A HORNET STING', sounds);
      }
    }
  }
  for (const pollen of state.pollens) {
    if (pollen.dead) continue;
    if (distance(pollen.x, pollen.y, bee.x, bee.y) < pollen.radius + bee.radius + 6) {
      pollen.dead = true;
      state.pollenCollected += 1;
      feedCombo(state, 1);
      awardPoints(state, SCORING.pollen, pollen.x, pollen.y);
      if (sounds) sounds.pollen();
    }
  }
}

/** One fixed step of the run. `input` is live input or a synthetic driver. */
export function stepGame(state, input, sounds) {
  if (state.screen !== SCREEN_PLAY) return;
  state.time += STEP;
  if (state.waveBanner > 0) state.waveBanner -= STEP;
  if (state.comboTimer > 0) {
    state.comboTimer -= STEP;
    if (state.comboTimer <= 0) {
      state.comboChain = 0;
      refreshMultiplier(state);
    }
  }
  moveBee(state.bee, input, STEP);
  if (tryDash(state.bee, input) && sounds) sounds.dash();
  if (input.mouseSeen === false) {
    const target = nearestWasp(state, state.bee.x, state.bee.y);
    if (target) {
      state.bee.aimX = target.x;
      state.bee.aimY = target.y;
      state.bee.facing = Math.atan2(target.y - state.bee.y, target.x - state.bee.x);
    }
  }
  if (input.firing) fireStinger(state, sounds);
  updateWaves(state, STEP, sounds);
  bossAttack(state, sounds);
  moveWasps(state, STEP);
  moveProjectiles(state, STEP);
  checkCollisions(state, sounds);
  for (const floater of state.floaters) {
    floater.y -= 30 * STEP;
    floater.life -= STEP * 0.9;
    if (floater.life <= 0) floater.dead = true;
  }
  sweepDead(state);
}
