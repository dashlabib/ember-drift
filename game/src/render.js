// Everything the eye sees: the parallax starfield, the nebula glow, the skiff, the meteors
// and embers, the particles, and every screen — title, play HUD, pause and game over. The
// renderer scales the fixed 1280x720 field to the canvas and never mutates the world.

import { EMBER, FIELD, FONT, LIVES, METEOR, PALETTE, SKIFF } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Build the renderer for `canvas`; `draw(state, screen, best)` paints one frame. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const ratio = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const offsetX = (canvas.width - FIELD.width * scale) / 2;
    const offsetY = (canvas.height - FIELD.height * scale) / 2;
    return { scale, offsetX, offsetY };
  }

  function drawBackground(state) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.backdrop);
    gradient.addColorStop(0.55, PALETTE.nebulaA);
    gradient.addColorStop(1, PALETTE.nebulaB);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    for (const star of state.stars) {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(star.twinkle));
      ctx.globalAlpha = alpha * star.depth;
      ctx.fillStyle = '#dfe9ff';
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawEmber(ember) {
    const glow = 1 + Math.sin(ember.pulse) * 0.25;
    const radius = ember.radius * glow;
    const gradient = ctx.createRadialGradient(ember.x, ember.y, 1, ember.x, ember.y, radius * 2.4);
    gradient.addColorStop(0, PALETTE.emberCore);
    gradient.addColorStop(0.35, PALETTE.ember);
    gradient.addColorStop(1, 'rgba(255, 179, 71, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(ember.x, ember.y, radius * 2.4, 0, Math.PI * 2);
    ctx.fill();
    // A four-point shard.
    ctx.fillStyle = PALETTE.emberCore;
    ctx.beginPath();
    ctx.moveTo(ember.x, ember.y - radius);
    ctx.lineTo(ember.x + radius * 0.55, ember.y);
    ctx.lineTo(ember.x, ember.y + radius);
    ctx.lineTo(ember.x - radius * 0.55, ember.y);
    ctx.closePath();
    ctx.fill();
  }

  function drawMeteor(meteor) {
    const gradient = ctx.createRadialGradient(
      meteor.x - meteor.radius * 0.3, meteor.y - meteor.radius * 0.3, 2,
      meteor.x, meteor.y, meteor.radius * 1.5,
    );
    gradient.addColorStop(0, meteor.hot ? PALETTE.meteorHot : '#e08a5f');
    gradient.addColorStop(0.6, PALETTE.meteor);
    gradient.addColorStop(1, '#5c2f22');
    ctx.fillStyle = gradient;
    ctx.save();
    ctx.translate(meteor.x, meteor.y);
    ctx.rotate(meteor.angle);
    // A craggy rock: a seven-point polygon, wider than it is tall.
    ctx.beginPath();
    const points = 7;
    for (let index = 0; index < points; index += 1) {
      const angle = (index / points) * Math.PI * 2;
      const bump = index % 2 === 0 ? 1 : 0.78;
      const px = Math.cos(angle) * meteor.radius * bump;
      const py = Math.sin(angle) * meteor.radius * bump * 0.9;
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Hot meteors glow; every meteor wears a dark rim so it reads against the nebula.
    if (meteor.hot) {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = PALETTE.meteorHot;
      ctx.beginPath();
      ctx.arc(meteor.x, meteor.y, meteor.radius * 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function drawSkiff(state) {
    const player = state.player;
    const blink = player.invulnerable > 0 && player.dashTime <= 0 && Math.floor(state.elapsed * 12) % 2 === 0;
    if (blink) return;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    // Engine glow and sail: a bright dart with a golden solar sail.
    const flame = ctx.createLinearGradient(-SKIFF.radius, 0, -SKIFF.radius - 26, 0);
    flame.addColorStop(0, 'rgba(127, 231, 255, 0.9)');
    flame.addColorStop(1, 'rgba(127, 231, 255, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-SKIFF.radius, -5);
    ctx.lineTo(-SKIFF.radius - 26, 0);
    ctx.lineTo(-SKIFF.radius, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.sail;
    ctx.beginPath();
    ctx.moveTo(-2, -SKIFF.radius - 8);
    ctx.lineTo(-2, SKIFF.radius + 8);
    ctx.lineTo(-SKIFF.radius + 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.skiff;
    ctx.beginPath();
    ctx.moveTo(SKIFF.radius + 8, 0);
    ctx.lineTo(-SKIFF.radius, -SKIFF.radius * 0.62);
    ctx.lineTo(-SKIFF.radius * 0.45, 0);
    ctx.lineTo(-SKIFF.radius, SKIFF.radius * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0b1030';
    ctx.beginPath();
    ctx.arc(4, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Dash cooldown ring: a shrinking arc around the skiff while the dash recharges.
    if (player.dashCooldown > 0) {
      const frac = 1 - player.dashCooldown / 1.6;
      ctx.strokeStyle = 'rgba(127, 231, 255, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, SKIFF.radius + 12, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.colour;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawLives(x, y, lives) {
    for (let index = 0; index < LIVES; index += 1) {
      ctx.save();
      ctx.translate(x + index * 30, y);
      ctx.fillStyle = index < lives ? PALETTE.skiff : 'rgba(127, 231, 255, 0.18)';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-9, -7);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-9, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawHud(state) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 30px ${FONT}`;
    ctx.fillText(`SCORE ${state.score.toLocaleString('en-US')}`, FIELD.width / 2, 14);

    ctx.textAlign = 'left';
    drawLives(24, 34, state.player.lives);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('LIVES', 24, 12);

    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 24, 14);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText(`GRAZE ${state.grazes}  ·  EMBERS ${state.collected}`, FIELD.width - 24, 46);

    if (state.chain > 1) {
      const pulse = 1 + Math.sin(state.elapsed * 8) * 0.08;
      ctx.save();
      ctx.translate(FIELD.width / 2, 56);
      ctx.scale(pulse, pulse);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.ember;
      ctx.font = `800 26px ${FONT}`;
      ctx.fillText(`CHAIN x${state.chain}`, 0, 0);
      ctx.restore();
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 13px ${FONT}`;
      ctx.textAlign = 'center';
      const barWidth = 120;
      ctx.fillStyle = 'rgba(255, 179, 71, 0.25)';
      ctx.fillRect(FIELD.width / 2 - barWidth / 2, 88, barWidth, 5);
      ctx.fillStyle = PALETTE.ember;
      ctx.fillRect(FIELD.width / 2 - barWidth / 2, 88, barWidth * Math.max(0, state.chainTimer / 2.2), 5);
    }

    if (state.player.dashCooldown > 0.2) {
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 14px ${FONT}`;
      ctx.fillText('DASH RECHARGING', FIELD.width / 2, FIELD.height - 28);
    }
  }

  function panel(x, y, width, height) {
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(127, 231, 255, 0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawTitle(state, best) {
    panel(FIELD.width / 2 - 360, 130, 720, 330);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.ember;
    ctx.font = `900 72px ${FONT}`;
    ctx.fillText('EMBER DRIFT', FIELD.width / 2, 158);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 24px ${FONT}`;
    ctx.fillText('Ride the solar wind. Harvest the embers. Dodge the storm.', FIELD.width / 2, 248);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `500 20px ${FONT}`;
    ctx.fillText('Mouse steers · Arrows / WASD fly · SPACE dashes through danger', FIELD.width / 2, 292);
    ctx.fillText('Chain embers for a multiplier · Graze meteors for risk bonus', FIELD.width / 2, 324);
    ctx.fillStyle = PALETTE.skiff;
    ctx.font = `700 26px ${FONT}`;
    const blink = Math.floor(state.elapsed * 2) % 2 === 0;
    if (blink) ctx.fillText('CLICK OR PRESS SPACE TO LAUNCH', FIELD.width / 2, 380);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 18px ${FONT}`;
      ctx.fillText(`BEST ${best.toLocaleString('en-US')}`, FIELD.width / 2, 424);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(7, 10, 24, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 200, FIELD.height / 2 - 80, 400, 160);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `900 44px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 52);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `500 20px ${FONT}`;
    ctx.fillText('Press P or click to keep flying', FIELD.width / 2, FIELD.height / 2 + 12);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(7, 10, 24, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 330, 150, 660, 340);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `900 58px ${FONT}`;
    ctx.fillText('LOST TO THE STORM', FIELD.width / 2, 178);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 30px ${FONT}`;
    ctx.fillText(`FINAL SCORE  ${state.score.toLocaleString('en-US')}`, FIELD.width / 2, 262);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}  ·  EMBERS ${state.collected}  ·  GRAZES ${state.grazes}  ·  DODGES ${state.dodges}`, FIELD.width / 2, 312);
    ctx.fillStyle = state.score >= best && state.score > 0 ? PALETTE.ember : PALETTE.muted;
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(state.score >= best && state.score > 0 ? `NEW BEST!  ${best.toLocaleString('en-US')}` : `BEST  ${best.toLocaleString('en-US')}`, FIELD.width / 2, 352);
    ctx.fillStyle = PALETTE.skiff;
    ctx.font = `700 24px ${FONT}`;
    const blink = Math.floor(state.elapsed * 2) % 2 === 0;
    if (blink) ctx.fillText('CLICK OR PRESS SPACE TO FLY AGAIN', FIELD.width / 2, 420);
  }

  function draw(state, screen, best) {
    const { scale, offsetX, offsetY } = fit();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    ctx.setTransform(scale, 0, 0, scale, offsetX + shakeX * scale, offsetY + shakeY * scale);
    drawBackground(state);
    for (const ember of state.embers) drawEmber(ember);
    for (const meteor of state.meteors) drawMeteor(meteor);
    drawParticles(state);
    drawSkiff(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
