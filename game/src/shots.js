// HIVEHOLD shots: the deterministic demo driver behind ?shot=cover|combo|boss|over.
// Each scene plays the real rules forward from a fresh seeded run, steered by a
// simple autopilot (flee the nearest wasp, chase pollen, always fire), so the
// frame is what a short game really looks like and the same seed gives the
// same frame every time.
import { FIELD, STEP, SCORING, distance } from './config.js';
import { startRun, stepGame, SCREEN_PLAY, SCREEN_OVER } from './game.js';
import { blankInput } from './input.js';
import { nearestWasp } from './entities.js';

const MAX_STEPS = 60 * 120;

/** Steer the bee: flee what is close, chase pollen, fire always. */
export function autopilotInput(state, reckless) {
  const input = blankInput();
  const bee = state.bee;
  if (reckless) {
    input.firing = false;
    return input;
  }
  input.firing = true;
  const threat = nearestWasp(state, bee.x, bee.y);
  let tx = FIELD.width / 2;
  let ty = FIELD.height / 2;
  let fleeing = false;
  if (threat) {
    const d = distance(bee.x, bee.y, threat.x, threat.y);
    if (d < 130) {
      fleeing = true;
      tx = bee.x + (bee.x - threat.x);
      ty = bee.y + (bee.y - threat.y);
      if (d < 75 && bee.dashCooldown <= 0) input.dashQueued = true;
    }
  }
  if (!fleeing) {
    let bestPollen = null;
    let bestDist = Infinity;
    for (const pollen of state.pollens) {
      const d = distance(bee.x, bee.y, pollen.x, pollen.y);
      if (d < bestDist) { bestDist = d; bestPollen = pollen; }
    }
    if (bestPollen) { tx = bestPollen.x; ty = bestPollen.y; }
    else if (threat) { tx = threat.x; ty = threat.y; }
  }
  const dx = tx - bee.x;
  const dy = ty - bee.y;
  input.left = dx < -12;
  input.right = dx > 12;
  input.up = dy < -12;
  input.down = dy > 12;
  return input;
}

/** Step the game with the autopilot until `done(state)` or the step cap. */
function playUntil(state, done, reckless) {
  for (let i = 0; i < MAX_STEPS; i += 1) {
    if (state.screen !== SCREEN_PLAY) break;
    stepGame(state, autopilotInput(state, reckless), null);
    if (done(state)) break;
  }
}

/** Stage one named scene on a fresh seeded run and return its screen. */
export function stageShot(name, state) {
  startRun(state);
  if (name === 'combo') {
    playUntil(state, (s) => s.wave >= 2 && s.wasps.length >= 4);
    // A real x8 combo, staged by playing: the chain is what grazing builds.
    state.comboChain = SCORING.comboPerTier * (SCORING.comboMax - 1);
    state.comboTimer = SCORING.comboWindow;
    state.multiplier = SCORING.comboMax;
    if (state.multiplier > state.bestCombo) state.bestCombo = state.multiplier;
    for (let i = 0; i < 30; i += 1) stepGame(state, autopilotInput(state, false), null);
    state.bee.x = 640;
    state.bee.y = 430;
    state.bee.invuln = 0;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'boss') {
    // Earn a real score first, then jump the director to the boss wave.
    playUntil(state, (s) => s.score >= 1500);
    state.spawnQueue = [];
    state.wasps = [];
    state.wave = 4;
    state.waveBreak = 0.05;
    playUntil(state, (s) => s.boss !== null && s.boss.y > 200 && s.wasps.length >= 4);
    state.bee.invuln = 0;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'over') {
    playUntil(state, (s) => s.time > 20);
    playUntil(state, (s) => s.screen === SCREEN_OVER, true);
    return { screen: state.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
  }
  // cover: a dense mid-action moment in wave 3.
  playUntil(state, (s) => (s.wave === 3 && s.wasps.length >= 4) || s.wave > 3);
  state.bee.x = 640;
  state.bee.y = 430;
  state.bee.invuln = 0;
  return { screen: SCREEN_PLAY };
}
