// A small seeded random generator (mulberry32). A run is dealt from one seed, so the same
// seed always lays out the same escape: screenshot scenes and replays stay honest, and a
// player who learns a route really has learned it.

export function createRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random float in [min, max) drawn from `random`. */
export function between(random, min, max) {
  return min + random() * (max - min);
}

/** A random integer in [min, max] drawn from `random`. */
export function betweenInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}
