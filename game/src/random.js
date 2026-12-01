// A tiny seeded random source (mulberry32) so a ?seed=N game replays the same storm.
// The world takes one of these at boot and never touches Math.random.

/** Make a random function seeded by a 32-bit integer. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A value in [min, max) from the seeded source. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one entry of `list` from the seeded source. */
export function pick(random, list) {
  return list[Math.floor(random() * list.length)];
}
