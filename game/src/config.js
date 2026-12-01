// Every tuning number and colour for EMBER DRIFT, in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SKIFF = {
  radius: 16,
  /** Pixels per second the skiff accelerates toward its steering target. */
  accel: 2600,
  maxSpeed: 560,
  /** Keyboard steering speed, pixels per second. */
  keySpeed: 520,
  /** How fast the skiff eases toward the mouse pointer (1/s). */
  mouseEase: 14,
  invulnerable: 2.0,
  /** Dash: burst speed, how long it lasts, cooldown, and invulnerability it grants. */
  dashSpeed: 1150,
  dashTime: 0.16,
  dashCooldown: 1.6,
  dashInvulnerable: 0.45,
};

export const LIVES = 3;

/** Meteors: rocky hazards that drift down and tumble. */
export const METEOR = {
  minRadius: 14,
  maxRadius: 42,
  baseSpeed: 150,
  speedPerWave: 22,
  speedJitter: 70,
  /** Seconds between spawns at wave 1; multiplied down each wave. */
  interval: 0.62,
  intervalScale: 0.9,
  minInterval: 0.16,
  /** Points for a clean dodge (meteor leaves the field without touching the skiff). */
  dodgePoints: 5,
  /** A meteor that passes this close without hitting counts as a graze. */
  grazeMargin: 26,
};

/** Ember shards: the pickups. Chain them quickly to grow the multiplier. */
export const EMBER = {
  radius: 11,
  baseSpeed: 120,
  speedPerWave: 8,
  interval: 0.85,
  intervalJitter: 0.5,
  basePoints: 25,
  /** Seconds a pickup has to follow the previous one to keep the chain alive. */
  chainWindow: 2.2,
  /** Multiplier cap: each chained ember adds one, up to this. */
  maxChain: 8,
};

/** One wave lasts this long; each wave raises meteor speed, spawn rate and ember value. */
export const WAVE = { seconds: 18, max: 15 };

/** A graze pays this many points times the current chain multiplier. */
export const GRAZE_POINTS = 15;

/** How many meteors, embers and particles can exist at once; pools are allocated once. */
export const POOL = { meteors: 72, embers: 40, particles: 320, stars: 130 };

export const PALETTE = {
  backdrop: '#070a18',
  nebulaA: '#1a1440',
  nebulaB: '#3d1150',
  skiff: '#7fe7ff',
  skiffGlow: '#2fb8ff',
  sail: '#ffd166',
  meteor: '#c96a4a',
  meteorHot: '#ff9a3c',
  ember: '#ffb347',
  emberCore: '#fff3c4',
  particle: '#ffcf6e',
  text: '#f4f7ff',
  muted: '#9aa7c7',
  danger: '#ff5d6c',
  panel: 'rgba(10, 14, 32, 0.78)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'ember-drift.best';
