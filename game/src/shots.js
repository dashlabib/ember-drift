// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple autopilot (it scores each
// of the nine steering directions by the nearest danger ahead and the nearest ember, then takes
// the safest one that still drifts toward an ember), so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { EMBER, FIELD, SKIFF, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 600;
/**
 * How far ahead, in seconds, the autopilot checks each way it could move: the play scene's
 * pilot looks well ahead and keeps all its lives; the end scene's looks only a moment ahead,
 * so it is caught out once the meteors speed up, as a hurried player is.
 */
const HORIZON_PLAY = 0.9;
const HORIZON_END = 0.3;
const SAMPLE = 1 / 30;
/** The nine steering directions the autopilot scores (stay, and the eight compass points). */
const DIRECTIONS = [
  { x: 0, y: 0 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: -1 },
  { x: 1, y: -1 },
  { x: -1, y: 1 },
  { x: 1, y: 1 },
];

/** Seconds until steering in `direction` runs the skiff into a meteor; Infinity when it never does. */
function timeToHit(state, direction, horizon) {
  const player = state.player;
  const len = Math.hypot(direction.x, direction.y) || 1;
  const vx = (direction.x / len) * SKIFF.keySpeed;
  const vy = (direction.y / len) * SKIFF.keySpeed;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    let x = player.x + vx * t;
    let y = player.y + vy * t;
    x = Math.min(FIELD.width - SKIFF.radius, Math.max(SKIFF.radius, x));
    y = Math.min(FIELD.height - SKIFF.radius, Math.max(SKIFF.radius, y));
    for (const meteor of state.meteors) {
      const mx = meteor.x + meteor.vx * t;
      const my = meteor.y + meteor.vy * t;
      if (Math.hypot(mx - x, my - y) < meteor.radius + SKIFF.radius + 8) return t;
    }
  }
  return Infinity;
}

/** The nearest ember below the skiff, or null when none is falling yet. */
function nearestEmber(state) {
  let best = null;
  for (const ember of state.embers) {
    if (best === null || ember.y > best.y) best = ember;
  }
  return best;
}

/** Of the safe directions, the one drifting toward the lowest ember; else the one hit last. */
function autopilot(state, horizon) {
  const player = state.player;
  const ember = nearestEmber(state);
  const targetX = ember === null ? FIELD.width / 2 : ember.x;
  const targetY = ember === null ? FIELD.height * 0.6 : ember.y;
  let best = DIRECTIONS[0];
  let bestScore = -Infinity;
  for (const direction of DIRECTIONS) {
    const hit = timeToHit(state, direction, horizon);
    if (hit < 0.25) continue;
    const len = Math.hypot(direction.x, direction.y) || 1;
    const nx = player.x + (direction.x / len) * SKIFF.keySpeed * 0.5;
    const ny = player.y + (direction.y / len) * SKIFF.keySpeed * 0.5;
    const toward = -(Math.hypot(targetX - nx, targetY - ny) - Math.hypot(targetX - player.x, targetY - player.y));
    const score = Math.min(hit, horizon) * 100 + toward;
    if (score > bestScore) {
      bestScore = score;
      best = direction;
    }
  }
  return { steer: best, pointer: null, dash: false };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { steer: { x: 0, y: 0 }, pointer: null, dash: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let index = 0; index < limit / STEP; index += 1) {
    if (world.step(STEP, autopilot(world.state, horizon), false) & EVENT_OVER) break;
  }
  const over = world.state.player.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
