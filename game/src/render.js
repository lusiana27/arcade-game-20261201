// HIVEHOLD render: every pixel the judge sees. Neon honey on dark comb.
import { FIELD, COLORS, PLAYER, SCORING } from './config.js';

function drawHexBackground(ctx, time) {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.strokeStyle = 'rgba(255, 194, 51, 0.05)';
  ctx.lineWidth = 1;
  const size = 46;
  const h = size * 0.866;
  for (let row = -1; row < FIELD.height / h + 2; row += 1) {
    for (let col = -1; col < FIELD.width / (size * 1.5) + 2; col += 1) {
      const cx = col * size * 1.5 + (row % 2 ? size * 0.75 : 0);
      const cy = row * h;
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = (Math.PI / 3) * i + Math.PI / 6;
        const px = cx + Math.cos(a) * size * 0.5;
        const py = cy + Math.sin(a) * size * 0.5;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }
  const glow = ctx.createRadialGradient(640, 360, 60, 640, 360, 620);
  glow.addColorStop(0, 'rgba(255, 194, 51, 0.06)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function drawBeeShape(ctx, x, y, angle, radius, body, stripe) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius, radius * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = stripe;
  ctx.beginPath();
  ctx.ellipse(-radius * 0.25, 0, radius * 0.16, radius * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(radius * 0.3, 0, radius * 0.14, radius * 0.66, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-radius * 0.1, -radius * 0.85, radius * 0.45, radius * 0.28, -0.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(radius * 0.2, -radius * 0.8, radius * 0.4, radius * 0.26, 0.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawWaspShape(ctx, wasp) {
  ctx.save();
  ctx.translate(wasp.x, wasp.y);
  ctx.rotate(wasp.angle);
  const flash = wasp.flash > 0;
  ctx.fillStyle = flash ? '#ffffff' : wasp.color;
  ctx.beginPath();
  ctx.ellipse(0, 0, wasp.radius, wasp.radius * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : '#1a0d0d';
  ctx.beginPath();
  ctx.ellipse(-wasp.radius * 0.2, 0, wasp.radius * 0.15, wasp.radius * 0.64, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(wasp.radius * 0.3, 0, wasp.radius * 0.13, wasp.radius * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = flash ? '#ffffff' : wasp.color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-wasp.radius * 0.7, 0);
  ctx.lineTo(-wasp.radius * 1.5, -wasp.radius * 0.5);
  ctx.moveTo(-wasp.radius * 0.7, 0);
  ctx.lineTo(-wasp.radius * 1.5, wasp.radius * 0.5);
  ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(wasp.radius * 0.55, -wasp.radius * 0.25, 2.5, 0, Math.PI * 2);
  ctx.arc(wasp.radius * 0.55, wasp.radius * 0.25, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (wasp.kind === 'tank' && wasp.hp < 3) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(wasp.x - 22, wasp.y - wasp.radius - 12, 44, 5);
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(wasp.x - 22, wasp.y - wasp.radius - 12, 44 * (wasp.hp / 3), 5);
  }
}

function drawBossShape(ctx, boss, time) {
  const pulse = 1 + 0.05 * Math.sin(time * 5);
  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.scale(pulse, pulse);
  ctx.rotate(Math.sin(time * 1.3) * 0.15);
  ctx.fillStyle = '#ff2d78';
  ctx.beginPath();
  ctx.ellipse(0, 0, boss.radius, boss.radius * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b0213';
  ctx.beginPath();
  ctx.ellipse(-boss.radius * 0.25, 0, boss.radius * 0.16, boss.radius * 0.66, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(boss.radius * 0.28, 0, boss.radius * 0.14, boss.radius * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(boss.radius * 0.55, -boss.radius * 0.28, 5, 0, Math.PI * 2);
  ctx.arc(boss.radius * 0.55, boss.radius * 0.28, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ff2d78';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-boss.radius * 0.8, 0);
  ctx.lineTo(-boss.radius * 1.6, -boss.radius * 0.6);
  ctx.moveTo(-boss.radius * 0.8, 0);
  ctx.lineTo(-boss.radius * 1.6, boss.radius * 0.6);
  ctx.stroke();
  ctx.restore();
}

/** The HUD: big score top centre, lives top left, wave top right. */
function drawHud(ctx, state) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.text;
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 62);
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.fillText('S C O R E', FIELD.width / 2, 84);

  ctx.textAlign = 'left';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.fillText('LIVES', 28, 30);
  for (let i = 0; i < PLAYER.maxLives; i += 1) {
    const x = 44 + i * 40;
    const y = 52;
    if (i < state.lives) drawBeeShape(ctx, x, y, 0, 13, COLORS.player, '#1a1206');
    else {
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.textAlign = 'right';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.fillText('WAVE', FIELD.width - 28, 30);
  ctx.fillStyle = COLORS.text;
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(String(state.wave), FIELD.width - 28, 66);

  if (state.boss && !state.boss.dead) {
    const w = 420;
    const x = (FIELD.width - w) / 2;
    const y = 118;
    ctx.textAlign = 'center';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillStyle = '#ff5c8a';
    ctx.fillText('QUEEN HORNET', FIELD.width / 2, y - 8);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(x, y, w, 10);
    ctx.fillStyle = '#ff2d78';
    ctx.fillRect(x, y, w * Math.max(0, state.boss.hp / state.boss.maxHp), 10);
  }

  const mult = state.multiplier;
  ctx.textAlign = 'left';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillStyle = mult >= 4 ? '#ffe066' : COLORS.text;
  ctx.fillText(`COMBO x${mult}`, 28, FIELD.height - 52);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(28, FIELD.height - 42, 180, 8);
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(28, FIELD.height - 42, 180 * (state.comboTimer / SCORING.comboWindow), 8);
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.fillText('GRAZE WASPS TO RAISE COMBO', 28, FIELD.height - 18);

  ctx.textAlign = 'right';
  const dashReady = state.bee.dashCooldown <= 0;
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillStyle = dashReady ? '#7dff9e' : COLORS.muted;
  ctx.fillText(dashReady ? 'DASH READY  [SHIFT]' : 'DASH ...', FIELD.width - 28, FIELD.height - 52);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(FIELD.width - 208, FIELD.height - 42, 180, 8);
  ctx.fillStyle = '#7dff9e';
  const dashFrac = dashReady ? 1 : 1 - state.bee.dashCooldown / PLAYER.dashCooldown;
  ctx.fillRect(FIELD.width - 208, FIELD.height - 42, 180 * dashFrac, 8);
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.fillText('WASD MOVE  •  MOUSE AIM  •  CLICK / SPACE FIRE', FIELD.width - 28, FIELD.height - 18);

  if (state.waveBanner > 0 && state.screen === 'play') {
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, state.waveBanner);
    ctx.fillStyle = COLORS.honey;
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.fillText(state.boss && state.wave % 5 === 0 ? 'QUEEN HORNET' : `WAVE ${state.wave}`, FIELD.width / 2, 300);
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10, 7, 2, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.honey;
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.fillText('HIVEHOLD', FIELD.width / 2, 250);
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText('Hold the hive. Sting the wasps. Graze them for combo.', FIELD.width / 2, 300);
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.fillText('WASD / ARROWS move   •   MOUSE aims   •   CLICK or SPACE fires', FIELD.width / 2, 360);
  ctx.fillText('SHIFT dashes through danger   •   Collect pollen   •   Every 5th wave: the Queen Hornet', FIELD.width / 2, 392);
  ctx.fillStyle = COLORS.honey;
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS SPACE TO PLAY', FIELD.width / 2, 470);
  drawBeeShape(ctx, FIELD.width / 2, 540, 0, 34, COLORS.player, '#1a1206');
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(20, 4, 4, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5c5c';
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.fillText('GAME OVER', FIELD.width / 2, 200);
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(state.deathReason, FIELD.width / 2, 248);
  ctx.fillStyle = COLORS.honey;
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 350);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 378);
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(`WAVE ${state.wave}   •   BEST COMBO x${state.bestCombo}   •   ${state.kills} WASPS STUNG`, FIELD.width / 2, 440);
  ctx.fillStyle = COLORS.honey;
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText('PRESS R TO RESTART', FIELD.width / 2, 520);
}

/** Draw one frame of the game, whatever screen it is on. */
export function drawGame(ctx, state) {
  drawHexBackground(ctx, state.time);
  for (const pollen of state.pollens) {
    const bobY = Math.sin(pollen.bob) * 2;
    ctx.fillStyle = COLORS.pollen;
    ctx.beginPath();
    ctx.arc(pollen.x, pollen.y + bobY, pollen.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8d0';
    ctx.beginPath();
    ctx.arc(pollen.x - 2, pollen.y + bobY - 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const sting of state.stings) {
    ctx.fillStyle = '#ff2d78';
    ctx.beginPath();
    ctx.arc(sting.x, sting.y, sting.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,45,120,0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sting.x, sting.y);
    ctx.lineTo(sting.x - sting.vx * 0.05, sting.y - sting.vy * 0.05);
    ctx.stroke();
  }
  for (const bullet of state.bullets) {
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,63,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bullet.x, bullet.y);
    ctx.lineTo(bullet.x - bullet.vx * 0.03, bullet.y - bullet.vy * 0.03);
    ctx.stroke();
  }
  for (const wasp of state.wasps) {
    if (wasp.kind === 'boss') drawBossShape(ctx, wasp, state.time);
    else drawWaspShape(ctx, wasp);
  }
  for (const spark of state.sparks) {
    ctx.globalAlpha = Math.max(0, spark.life * 2);
    ctx.fillStyle = spark.color;
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, spark.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  const bee = state.bee;
  if (state.screen === 'play' && !(bee.invuln > 0 && Math.floor(state.time * 12) % 2 === 0)) {
    drawBeeShape(ctx, bee.x, bee.y, bee.facing, bee.radius, COLORS.player, '#1a1206');
  }
  for (const floater of state.floaters) {
    ctx.globalAlpha = Math.max(0, floater.life);
    ctx.fillStyle = floater.color;
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(floater.text, floater.x, floater.y);
    ctx.globalAlpha = 1;
  }
  if (state.screen === 'play' || state.screen === 'over') drawHud(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'over') drawGameOver(ctx, state);
}
