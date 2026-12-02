// HIVEHOLD entities: factories and per-frame motion for every thing in the arena.
// The game state is a plain object; these functions only read and write it.
import { FIELD, PLAYER, WASP_KINDS, BOSS, clamp, distance } from './config.js';

export function makeBee() {
  return {
    x: FIELD.width / 2, y: FIELD.height / 2,
    vx: 0, vy: 0, radius: PLAYER.radius,
    aimX: FIELD.width / 2, aimY: FIELD.height / 2 - 120,
    fireCooldown: 0, dashCooldown: 0, dashTime: 0, invuln: 0,
    facing: -Math.PI / 2,
  };
}

export function makeWasp(kind, x, y, rng) {
  const spec = WASP_KINDS[kind];
  return {
    kind, x, y, radius: spec.radius, hp: spec.hp, speed: spec.speed,
    score: spec.score, color: spec.color,
    angle: Math.atan2(FIELD.height / 2 - y, FIELD.width / 2 - x),
    wobble: rng() * Math.PI * 2, wobbleSpeed: 1.5 + rng() * 2,
    grazed: false, flash: 0, dead: false,
  };
}

export function makeBoss(x, y) {
  return {
    kind: 'boss', x, y, radius: BOSS.radius, hp: BOSS.hp, maxHp: BOSS.hp,
    speed: BOSS.speed, score: BOSS.score, color: '#ff2d78',
    angle: 0, stingTimer: 2.0, grazed: false, flash: 0, dead: false,
  };
}

export function makeStinger(x, y, vx, vy) {
  return { x, y, vx, vy, radius: 6, dead: false };
}

export function makePollen(x, y, rng) {
  const angle = rng() * Math.PI * 2;
  const speed = 40 + rng() * 60;
  return {
    x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    radius: 9, life: 9, dead: false, bob: rng() * Math.PI * 2,
  };
}

export function makeSpark(x, y, color, count, rng) {
  const sparks = [];
  for (let i = 0; i < count; i += 1) {
    const angle = rng() * Math.PI * 2;
    const speed = 60 + rng() * 220;
    sparks.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      radius: 2 + rng() * 3, life: 0.4 + rng() * 0.4, color, dead: false,
    });
  }
  return sparks;
}

/** Move the bee from held keys; dash is a short burst in the held direction. */
export function moveBee(bee, input, dt) {
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my);
  if (len > 0) { mx /= len; my /= len; }
  if (bee.dashTime > 0) {
    bee.dashTime -= dt;
    bee.x += bee.vx * dt;
    bee.y += bee.vy * dt;
  } else {
    bee.vx = mx * PLAYER.speed;
    bee.vy = my * PLAYER.speed;
    bee.x += bee.vx * dt;
    bee.y += bee.vy * dt;
  }
  bee.x = clamp(bee.x, bee.radius + 6, FIELD.width - bee.radius - 6);
  bee.y = clamp(bee.y, bee.radius + 6, FIELD.height - bee.radius - 6);
  if (input.mouseSeen) { bee.aimX = input.mouseX; bee.aimY = input.mouseY; }
  bee.facing = Math.atan2(bee.aimY - bee.y, bee.aimX - bee.x);
  if (bee.fireCooldown > 0) bee.fireCooldown -= dt;
  if (bee.dashCooldown > 0) bee.dashCooldown -= dt;
  if (bee.invuln > 0) bee.invuln -= dt;
}

/** Start a dash if one is ready; returns true when it fired. */
export function tryDash(bee, input) {
  if (!input.dashQueued || bee.dashCooldown > 0 || bee.dashTime > 0) return false;
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (mx === 0 && my === 0) { mx = Math.cos(bee.facing); my = Math.sin(bee.facing); }
  const len = Math.hypot(mx, my);
  bee.vx = (mx / len) * PLAYER.dashSpeed;
  bee.vy = (my / len) * PLAYER.dashSpeed;
  bee.dashTime = PLAYER.dashTime;
  bee.dashCooldown = PLAYER.dashCooldown;
  bee.invuln = Math.max(bee.invuln, 0.25);
  return true;
}

/** Wasps chase the bee; darters weave, tanks lumber straight in. */
export function moveWasps(state, dt) {
  const bee = state.bee;
  for (const wasp of state.wasps) {
    if (wasp.dead) continue;
    const target = Math.atan2(bee.y - wasp.y, bee.x - wasp.x);
    let turn = target - wasp.angle;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    wasp.angle += clamp(turn, -2.2 * dt, 2.2 * dt);
    let speed = wasp.speed;
    let angle = wasp.angle;
    if (wasp.kind === 'darter') {
      wasp.wobble += wasp.wobbleSpeed * dt;
      angle += Math.sin(wasp.wobble) * 0.7;
      speed *= 1 + 0.25 * Math.sin(wasp.wobble * 2);
    }
    if (wasp.kind === 'boss') {
      wasp.stingTimer -= dt;
      const orbit = Math.sin(state.time * 0.7) * 0.6;
      angle = target + orbit;
      speed = wasp.speed;
    }
    wasp.x += Math.cos(angle) * speed * dt;
    wasp.y += Math.sin(angle) * speed * dt;
    if (wasp.flash > 0) wasp.flash -= dt;
  }
}

/** Bullets fly straight; stingers drift; pollen slows and bobs; sparks fade. */
export function moveProjectiles(state, dt) {
  for (const bullet of state.bullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    if (bullet.x < -20 || bullet.x > FIELD.width + 20 || bullet.y < -20 || bullet.y > FIELD.height + 20) bullet.dead = true;
  }
  for (const sting of state.stings) {
    sting.x += sting.vx * dt;
    sting.y += sting.vy * dt;
    if (sting.x < -20 || sting.x > FIELD.width + 20 || sting.y < -20 || sting.y > FIELD.height + 20) sting.dead = true;
  }
  for (const pollen of state.pollens) {
    pollen.x += pollen.vx * dt;
    pollen.y += pollen.vy * dt;
    pollen.vx *= 0.98;
    pollen.vy *= 0.98;
    pollen.bob += dt * 4;
    pollen.life -= dt;
    if (pollen.life <= 0) pollen.dead = true;
  }
  for (const spark of state.sparks) {
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vx *= 0.96;
    spark.vy *= 0.96;
    spark.life -= dt;
    if (spark.life <= 0) spark.dead = true;
  }
}

/** Drop dead entries from every list, in place. */
export function sweepDead(state) {
  state.bullets = state.bullets.filter((b) => !b.dead);
  state.wasps = state.wasps.filter((w) => !w.dead);
  state.stings = state.stings.filter((s) => !s.dead);
  state.pollens = state.pollens.filter((p) => !p.dead);
  state.sparks = state.sparks.filter((s) => !s.dead);
  state.floaters = state.floaters.filter((f) => !f.dead);
}

export function nearestWasp(state, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const wasp of state.wasps) {
    if (wasp.dead) continue;
    const d = distance(x, y, wasp.x, wasp.y);
    if (d < bestDist) { bestDist = d; best = wasp; }
  }
  return best;
}
