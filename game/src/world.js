// The storm itself: the skiff, the meteors, the ember shards, the particles and the score.
// One fixed step advances everything; the renderer only reads `world.state`, never mutates it.
// All randomness comes from the seeded source the world was built with, so a seed replays.

import { EMBER, FIELD, GRAZE_POINTS, LIVES, METEOR, POOL, SKIFF, STEP, WAVE } from './config.js';
import { pick, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_PICKUP = 4;
export const EVENT_GRAZE = 8;
export const EVENT_WAVE = 16;
export const EVENT_DASH = 32;

const KIND_METEOR = 'meteor';
const KIND_EMBER = 'ember';

/** Build a fresh world around a seeded random source. */
export function createWorld(random) {
  const state = {
    player: {
      x: FIELD.width / 2,
      y: FIELD.height * 0.72,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      lives: LIVES,
      invulnerable: 0,
      dashTime: 0,
      dashCooldown: 0,
      dashX: 0,
      dashY: -1,
    },
    meteors: [],
    embers: [],
    particles: [],
    stars: [],
    score: 0,
    chain: 0,
    chainTimer: 0,
    wave: 1,
    waveTime: 0,
    grazes: 0,
    dodges: 0,
    collected: 0,
    shake: 0,
    elapsed: 0,
  };

  let meteorTimer = 0.4;
  let emberTimer = 0.5;
  let attractTime = 0;

  function makeStars() {
    state.stars = [];
    for (let index = 0; index < POOL.stars; index += 1) {
      state.stars.push({
        x: random() * FIELD.width,
        y: random() * FIELD.height,
        size: range(random, 1, 2.6),
        depth: range(random, 0.2, 1),
        twinkle: range(random, 0, Math.PI * 2),
      });
    }
  }

  function spawnMeteor() {
    if (state.meteors.length >= POOL.meteors) return;
    const radius = range(random, METEOR.minRadius, METEOR.maxRadius);
    const speed = METEOR.baseSpeed + METEOR.speedPerWave * (state.wave - 1) + range(random, -METEOR.speedJitter, METEOR.speedJitter);
    state.meteors.push({
      kind: KIND_METEOR,
      active: true,
      x: range(random, radius, FIELD.width - radius),
      y: -radius - 10,
      vx: range(random, -40, 40),
      vy: Math.max(90, speed),
      radius,
      angle: range(random, 0, Math.PI * 2),
      spin: range(random, -2.2, 2.2),
      grazed: false,
      hot: random() < 0.35,
    });
  }

  function spawnEmber() {
    if (state.embers.length >= POOL.embers) return;
    state.embers.push({
      kind: KIND_EMBER,
      active: true,
      x: range(random, 40, FIELD.width - 40),
      y: -EMBER.radius - 10,
      vx: range(random, -24, 24),
      vy: Math.max(70, EMBER.baseSpeed + EMBER.speedPerWave * (state.wave - 1)),
      radius: EMBER.radius,
      pulse: range(random, 0, Math.PI * 2),
    });
  }

  function burst(x, y, count, colour, speed) {
    for (let index = 0; index < count; index += 1) {
      if (state.particles.length >= POOL.particles) return;
      const angle = range(random, 0, Math.PI * 2);
      const power = range(random, speed * 0.3, speed);
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * power,
        vy: Math.sin(angle) * power,
        life: range(random, 0.35, 0.9),
        maxLife: 0.9,
        size: range(random, 2, 5),
        colour,
      });
    }
  }

  function reset() {
    state.player.x = FIELD.width / 2;
    state.player.y = FIELD.height * 0.72;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.angle = -Math.PI / 2;
    state.player.lives = LIVES;
    state.player.invulnerable = 0;
    state.player.dashTime = 0;
    state.player.dashCooldown = 0;
    state.meteors.length = 0;
    state.embers.length = 0;
    state.particles.length = 0;
    state.score = 0;
    state.chain = 0;
    state.chainTimer = 0;
    state.wave = 1;
    state.waveTime = 0;
    state.grazes = 0;
    state.dodges = 0;
    state.collected = 0;
    state.shake = 0;
    state.elapsed = 0;
    meteorTimer = 0.4;
    emberTimer = 0.5;
    attractTime = 0;
    makeStars();
  }

  function updatePlayer(dt, control) {
    const player = state.player;
    const steer = control.steer || { x: 0, y: 0 };
    const pointer = control.pointer || null;

    if (player.dashCooldown > 0) player.dashCooldown -= dt;
    if (player.invulnerable > 0) player.invulnerable -= dt;

    if (control.dash && player.dashCooldown <= 0 && player.dashTime <= 0) {
      let dx = steer.x;
      let dy = steer.y;
      if (dx === 0 && dy === 0 && pointer) {
        dx = pointer.x - player.x;
        dy = pointer.y - player.y;
      }
      if (dx === 0 && dy === 0) {
        dx = 0;
        dy = -1;
      }
      const len = Math.hypot(dx, dy) || 1;
      player.dashX = dx / len;
      player.dashY = dy / len;
      player.dashTime = SKIFF.dashTime;
      player.dashCooldown = SKIFF.dashCooldown;
      player.invulnerable = Math.max(player.invulnerable, SKIFF.dashInvulnerable);
      burst(player.x, player.y, 10, '#7fe7ff', 260);
      state.dashed = true;
    }

    if (player.dashTime > 0) {
      player.dashTime -= dt;
      player.vx = player.dashX * SKIFF.dashSpeed;
      player.vy = player.dashY * SKIFF.dashSpeed;
      if (random() < 0.7) {
        state.particles.push({
          x: player.x,
          y: player.y,
          vx: -player.dashX * 60,
          vy: -player.dashY * 60,
          life: 0.3,
          maxLife: 0.3,
          size: 3,
          colour: '#7fe7ff',
        });
      }
    } else if (steer.x !== 0 || steer.y !== 0) {
      const len = Math.hypot(steer.x, steer.y) || 1;
      player.vx += (steer.x / len) * SKIFF.accel * dt;
      player.vy += (steer.y / len) * SKIFF.accel * dt;
      const speed = Math.hypot(player.vx, player.vy);
      if (speed > SKIFF.maxSpeed) {
        player.vx = (player.vx / speed) * SKIFF.maxSpeed;
        player.vy = (player.vy / speed) * SKIFF.maxSpeed;
      }
    } else if (pointer) {
      const dx = pointer.x - player.x;
      const dy = pointer.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        const want = Math.min(SKIFF.maxSpeed, dist * SKIFF.mouseEase);
        player.vx += ((dx / dist) * want - player.vx) * Math.min(1, SKIFF.mouseEase * dt);
        player.vy += ((dy / dist) * want - player.vy) * Math.min(1, SKIFF.mouseEase * dt);
      } else {
        player.vx *= 0.8;
        player.vy *= 0.8;
      }
    } else {
      player.vx *= 0.86;
      player.vy *= 0.86;
    }

    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.x = Math.min(FIELD.width - SKIFF.radius, Math.max(SKIFF.radius, player.x));
    player.y = Math.min(FIELD.height - SKIFF.radius, Math.max(SKIFF.radius, player.y));
    if (Math.hypot(player.vx, player.vy) > 40) player.angle = Math.atan2(player.vy, player.vx);
  }

  function updateItems(dt, events, attract) {
    const player = state.player;

    for (let index = state.meteors.length - 1; index >= 0; index -= 1) {
      const meteor = state.meteors[index];
      meteor.x += meteor.vx * dt;
      meteor.y += meteor.vy * dt;
      meteor.angle += meteor.spin * dt;
      if (meteor.x < -meteor.radius - 20 || meteor.x > FIELD.width + meteor.radius + 20 || meteor.y > FIELD.height + meteor.radius + 20) {
        if (meteor.y > FIELD.height && !attract) {
          state.score += METEOR.dodgePoints;
          state.dodges += 1;
        }
        state.meteors.splice(index, 1);
        continue;
      }
      if (attract) continue;
      const dx = meteor.x - player.x;
      const dy = meteor.y - player.y;
      const dist = Math.hypot(dx, dy);
      const touch = meteor.radius + SKIFF.radius;
      if (dist < touch + METEOR.grazeMargin && dist >= touch && !meteor.grazed && player.invulnerable <= 0) {
        meteor.grazed = true;
        state.grazes += 1;
        const bonus = GRAZE_POINTS * Math.max(1, state.chain);
        state.score += bonus;
        events.value |= EVENT_GRAZE;
        burst(player.x + dx * 0.5, player.y + dy * 0.5, 6, '#ffb347', 180);
      }
      if (dist < touch && player.invulnerable <= 0) {
        state.meteors.splice(index, 1);
        player.lives -= 1;
        player.invulnerable = SKIFF.invulnerable;
        state.shake = 14;
        state.chain = 0;
        state.chainTimer = 0;
        burst(player.x, player.y, 42, '#ff5d6c', 420);
        burst(player.x, player.y, 24, '#ffb347', 300);
        events.value |= EVENT_HIT;
        if (player.lives <= 0) events.value |= EVENT_OVER;
      }
    }

    for (let index = state.embers.length - 1; index >= 0; index -= 1) {
      const ember = state.embers[index];
      ember.x += ember.vx * dt;
      ember.y += ember.vy * dt;
      ember.pulse += dt * 6;
      if (ember.y > FIELD.height + ember.radius + 20) {
        state.embers.splice(index, 1);
        continue;
      }
      if (attract) continue;
      const dx = ember.x - player.x;
      const dy = ember.y - player.y;
      if (Math.hypot(dx, dy) < ember.radius + SKIFF.radius + 6) {
        state.embers.splice(index, 1);
        state.chain = state.chainTimer > 0 ? Math.min(EMBER.maxChain, state.chain + 1) : 1;
        state.chainTimer = EMBER.chainWindow;
        state.score += EMBER.basePoints * state.chain;
        state.collected += 1;
        burst(ember.x, ember.y, 12, '#ffb347', 240);
        events.value |= EVENT_PICKUP;
      }
    }
  }

  function updateParticles(dt) {
    for (let index = state.particles.length - 1; index >= 0; index -= 1) {
      const particle = state.particles[index];
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 0.96;
      particle.vy *= 0.96;
      particle.life -= dt;
      if (particle.life <= 0) state.particles.splice(index, 1);
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
  }

  /**
   * Advance the world one fixed step. `control` is { steer: {x, y}, pointer, dash }.
   * In attract mode the skiff drifts on its own and nothing can hurt it: the title screen.
   * Returns an EVENT_* bitmask.
   */
  function step(dt, control, attract) {
    const events = { value: EVENT_NONE };
    state.elapsed += dt;

    for (const star of state.stars) {
      star.y += star.depth * 14 * dt;
      star.twinkle += dt * 2;
      if (star.y > FIELD.height + 2) {
        star.y = -2;
        star.x = random() * FIELD.width;
      }
    }

    if (attract) {
      attractTime += dt;
      const cx = FIELD.width / 2 + Math.cos(attractTime * 0.45) * 320;
      const cy = FIELD.height * 0.62 + Math.sin(attractTime * 0.8) * 130;
      state.player.x += (cx - state.player.x) * Math.min(1, 2 * dt);
      state.player.y += (cy - state.player.y) * Math.min(1, 2 * dt);
      state.player.angle = Math.atan2(Math.cos(attractTime * 0.8) * 130 * 0.8, -Math.sin(attractTime * 0.45) * 320 * 0.45);
    } else {
      state.waveTime += dt;
      const wave = Math.min(WAVE.max, 1 + Math.floor(state.waveTime / WAVE.seconds));
      if (wave !== state.wave) {
        state.wave = wave;
        events.value |= EVENT_WAVE;
      }
      if (state.chainTimer > 0) {
        state.chainTimer -= dt;
        if (state.chainTimer <= 0) state.chain = 0;
      }
      updatePlayer(dt, control);
    }

    meteorTimer -= dt;
    if (meteorTimer <= 0) {
      spawnMeteor();
      const interval = Math.max(METEOR.minInterval, METEOR.interval * Math.pow(METEOR.intervalScale, state.wave - 1));
      meteorTimer = interval * range(random, 0.7, 1.3);
    }
    emberTimer -= dt;
    if (emberTimer <= 0) {
      spawnEmber();
      emberTimer = EMBER.interval + range(random, -EMBER.intervalJitter, EMBER.intervalJitter);
    }

    updateItems(dt, events, attract);
    updateParticles(dt);

    if (state.dashed) {
      state.dashed = false;
      events.value |= EVENT_DASH;
    }
    return events.value;
  }

  reset();
  return { state, step, reset };
}
