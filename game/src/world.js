// The rules and state of Pardon Dash, with no drawing and no browser in it. Wobbles the
// turkey runs to the right at a fixed screen x while the farm scrolls past; Farmer Silas
// runs behind, measured by the gap: clean running opens it, crashes, mud and stumbles close
// it, and at zero he makes the catch. step() advances one fixed step with the player's
// controls and returns what happened as bit flags, so the caller can answer with sound and
// feathers without the world knowing about either.
import {
  FARMER, FIELD, GOAL_METRES, LIVES, PIXELS_PER_METRE, POOL, RUN, SCORES, SPAWN, STAGES, TURKEY,
} from './config.js';
import { between, betweenInt } from './random.js';

export const KIND_FENCE = 0;
export const KIND_HAY = 1;
export const KIND_OVEN = 2;
export const KIND_KNIFE = 3; // a carving knife hanging at head height: duck!
export const KIND_MUD = 4;

export const TREAT_CORN = 0;
export const TREAT_GOLDEN = 1;

export const EVENT_JUMP = 1;
export const EVENT_DOUBLE_JUMP = 2;
export const EVENT_CORN = 4;
export const EVENT_GOLDEN = 8;
export const EVENT_HIT = 16;
export const EVENT_CAUGHT = 32;
export const EVENT_ESCAPED = 64;
export const EVENT_STAGE = 128;
export const EVENT_CLOSE_CALL = 256;
export const EVENT_MUD_ENTER = 512;

const OBSTACLE_SHAPES = {
  [KIND_FENCE]: { width: 74, height: 66 },
  [KIND_HAY]: { width: 82, height: 62 },
  [KIND_OVEN]: { width: 128, height: 138 },
  [KIND_KNIFE]: { width: 62, height: 84, hangTop: 168 }, // blade spans hangTop..hangTop-height above ground
  [KIND_MUD]: { width: 158, height: 12 },
};

function stageIndexFor(metres) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) if (metres >= STAGES[i].from) index = i;
  return index;
}

export function createWorld(random) {
  const turkey = {
    x: TURKEY.x, jumpY: 0, vy: 0, jumpsUsed: 0, ducking: false,
    invulnerable: 0, stumble: 0, runTime: 0,
  };
  const obstacles = [];
  for (let i = 0; i < POOL.obstacles; i += 1) {
    obstacles.push({ active: false, kind: 0, x: 0, width: 0, height: 0, counted: false });
  }
  const treats = [];
  for (let i = 0; i < POOL.treats; i += 1) {
    treats.push({ active: false, kind: 0, x: 0, heightAboveGround: 0, bob: 0 });
  }
  const state = {
    turkey, obstacles, treats,
    scrollPx: 0, metres: 0, score: 0, lives: LIVES,
    gap: FARMER.startGap, stageIndex: 0, speed: RUN.startSpeed,
    inMud: false, finished: 'none', shake: 0, stageFlash: 0, time: 0,
    spawnInPx: 0, started: false,
  };

  function reset() {
    turkey.jumpY = 0;
    turkey.vy = 0;
    turkey.jumpsUsed = 0;
    turkey.ducking = false;
    turkey.invulnerable = 0;
    turkey.stumble = 0;
    turkey.runTime = 0;
    for (const obstacle of obstacles) obstacle.active = false;
    for (const treat of treats) treat.active = false;
    state.scrollPx = 0;
    state.metres = 0;
    state.score = 0;
    state.lives = LIVES;
    state.gap = FARMER.startGap;
    state.stageIndex = 0;
    state.speed = RUN.startSpeed;
    state.inMud = false;
    state.finished = 'none';
    state.shake = 0;
    state.stageFlash = 0;
    state.time = 0;
    state.spawnInPx = SPAWN.firstDelay * RUN.startSpeed;
    state.started = true;
  }

  function freeObstacle() {
    for (const obstacle of obstacles) if (!obstacle.active) return obstacle;
    return null;
  }

  function freeTreat() {
    for (const treat of treats) if (!treat.active) return treat;
    return null;
  }

  function addObstacle(kind, x) {
    const obstacle = freeObstacle();
    if (obstacle === null) return null;
    const shape = OBSTACLE_SHAPES[kind];
    obstacle.active = true;
    obstacle.kind = kind;
    obstacle.x = x;
    obstacle.width = shape.width;
    obstacle.height = shape.height;
    obstacle.counted = false;
    return obstacle;
  }

  function addTreat(kind, x, heightAboveGround) {
    const treat = freeTreat();
    if (treat === null) return;
    treat.active = true;
    treat.kind = kind;
    treat.x = x;
    treat.heightAboveGround = heightAboveGround;
    treat.bob = random() * Math.PI * 2;
  }

  function cornLine(x, heightAboveGround, count, spacing = 44) {
    for (let i = 0; i < count; i += 1) addTreat(TREAT_CORN, x + i * spacing, heightAboveGround);
  }

  function cornArc(x, width) {
    // A rainbow of corn over an obstacle: low at the edges, high in the middle.
    const heights = [46, 108, 138, 108, 46];
    for (let i = 0; i < heights.length; i += 1) {
      addTreat(TREAT_CORN, x + (width * i) / (heights.length - 1), heights[i]);
    }
  }

  /** Lay one obstacle group at screen x, and return how much road it takes up. */
  function spawnGroup(x) {
    const stage = state.stageIndex;
    const roll = random();
    if (roll < 0.16) {
      // A mud puddle to wade or leap, corn arcing over it for the brave.
      addObstacle(KIND_MUD, x);
      if (random() < 0.75) cornArc(x - 6, OBSTACLE_SHAPES[KIND_MUD].width + 12);
      return OBSTACLE_SHAPES[KIND_MUD].width;
    }
    if (roll < 0.36) {
      // A hanging carving knife: duck under the blade.
      addObstacle(KIND_KNIFE, x);
      if (random() < 0.5) cornLine(x - 30, 34, 4);
      return OBSTACLE_SHAPES[KIND_KNIFE].width;
    }
    if (roll < 0.52 && stage >= 1) {
      // A pair: hop the fence, then duck the knife (or the other way round).
      if (random() < 0.5) {
        addObstacle(KIND_FENCE, x);
        addObstacle(KIND_KNIFE, x + 218);
        return 218 + OBSTACLE_SHAPES[KIND_KNIFE].width;
      }
      addObstacle(KIND_KNIFE, x);
      addObstacle(KIND_HAY, x + 218);
      return 218 + OBSTACLE_SHAPES[KIND_HAY].width;
    }
    if (roll < 0.64 && stage >= 2) {
      // The great oven itself, wide and glowing: a full double jump.
      addObstacle(KIND_OVEN, x);
      cornArc(x - 4, OBSTACLE_SHAPES[KIND_OVEN].width + 8);
      return OBSTACLE_SHAPES[KIND_OVEN].width;
    }
    // A single jumpable: fence or hay bale, sometimes doubled up late in the run.
    const kind = random() < 0.55 ? KIND_FENCE : KIND_HAY;
    addObstacle(kind, x);
    let used = OBSTACLE_SHAPES[kind].width;
    if (stage >= 1 && random() < 0.3) {
      addObstacle(random() < 0.5 ? KIND_FENCE : KIND_HAY, x + used + 128);
      used += 128 + OBSTACLE_SHAPES[KIND_HAY].width;
    }
    if (random() < 0.45) cornArc(x - 6, used + 12);
    return used;
  }

  /** The turkey's collision box right now: { left, right, top, bottom } in screen space. */
  function turkeyBox() {
    const height = turkey.ducking && turkey.jumpY === 0 ? TURKEY.duckHeight : TURKEY.standHeight;
    const bottom = FIELD.groundY - turkey.jumpY;
    return { left: turkey.x - 36, right: turkey.x + 42, top: bottom - height + 10, bottom: bottom - 4 };
  }

  function obstacleBox(obstacle) {
    if (obstacle.kind === KIND_KNIFE) {
      const shape = OBSTACLE_SHAPES[KIND_KNIFE];
      return {
        left: obstacle.x, right: obstacle.x + obstacle.width,
        top: FIELD.groundY - shape.hangTop, bottom: FIELD.groundY - (shape.hangTop - shape.height),
      };
    }
    return {
      left: obstacle.x, right: obstacle.x + obstacle.width,
      top: FIELD.groundY - obstacle.height, bottom: FIELD.groundY,
    };
  }

  function crash(events) {
    state.lives -= 1;
    state.gap = Math.max(0, state.gap - FARMER.hitLoss);
    turkey.invulnerable = TURKEY.invulnerableSeconds;
    turkey.stumble = RUN.stumbleSeconds;
    state.shake = 1;
    events |= EVENT_HIT;
    if (state.lives <= 0 || state.gap <= 0) {
      state.finished = 'caught';
      events |= EVENT_CAUGHT;
    }
    return events;
  }

  /**
   * One fixed step. `controls` is { jump: true while a fresh jump press should fire,
   * duck: true while duck is held }. Returns the EVENT_* flags that happened.
   */
  function step(dt, controls) {
    let events = 0;
    if (state.finished !== 'none') return events;
    state.time += dt;

    // Speed: faster the further the run has gone, slower in mud or reeling from a crash.
    const progress = Math.min(1, state.metres / GOAL_METRES);
    let speed = RUN.startSpeed + (RUN.maxSpeed - RUN.startSpeed) * progress * 1.12;
    speed = Math.min(RUN.maxSpeed, speed);
    if (state.inMud) speed *= RUN.mudSpeedScale;
    if (turkey.stumble > 0) speed *= RUN.stumbleSpeedScale;
    state.speed = speed;
    const dx = speed * dt;
    state.scrollPx += dx;
    state.metres = state.scrollPx / PIXELS_PER_METRE;
    state.score += (dx / PIXELS_PER_METRE) * SCORES.metre;

    // The stage underfoot, announced when it changes.
    const stage = stageIndexFor(state.metres);
    if (stage !== state.stageIndex) {
      state.stageIndex = stage;
      state.stageFlash = 2.4;
      events |= EVENT_STAGE;
    }
    if (state.stageFlash > 0) state.stageFlash = Math.max(0, state.stageFlash - dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.4);
    if (turkey.stumble > 0) turkey.stumble = Math.max(0, turkey.stumble - dt);
    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);

    // The turkey: duck, jump, double jump, fast fall, land.
    turkey.ducking = controls.duck;
    if (controls.jump) {
      if (turkey.jumpY === 0 && turkey.vy === 0) {
        turkey.vy = TURKEY.jumpVelocity;
        turkey.jumpsUsed = 1;
        events |= EVENT_JUMP;
      } else if (turkey.jumpsUsed === 1) {
        turkey.vy = TURKEY.doubleJumpVelocity;
        turkey.jumpsUsed = 2;
        events |= EVENT_DOUBLE_JUMP;
      }
    }
    if (turkey.jumpY > 0 || turkey.vy > 0) {
      if (controls.duck) turkey.vy = Math.min(turkey.vy, -TURKEY.fastFallVelocity);
      turkey.vy -= TURKEY.gravity * dt;
      turkey.jumpY += turkey.vy * dt;
      if (turkey.jumpY <= 0) {
        turkey.jumpY = 0;
        turkey.vy = 0;
        turkey.jumpsUsed = 0;
      }
    }
    turkey.runTime += dt * (turkey.jumpY === 0 ? speed / 42 : 2.2);

    // Spawning: groups laid ahead of the screen's right edge, none near the gate.
    state.spawnInPx -= dx;
    if (state.spawnInPx <= 0 && state.metres < GOAL_METRES - 26) {
      const used = spawnGroup(FIELD.width + 90);
      const interval = SPAWN.baseInterval + (SPAWN.minInterval - SPAWN.baseInterval) * progress;
      state.spawnInPx = used + interval * speed * between(random, 0.85, 1.2);
      if (random() < SPAWN.cornChance) {
        const trailX = FIELD.width + 90 + used + interval * speed * 0.42;
        if (random() < 0.24) addTreat(TREAT_GOLDEN, trailX, 96);
        else cornLine(trailX, random() < 0.5 ? 40 : 118, betweenInt(random, 3, 5));
      }
    }

    // Obstacles scroll, collide, and score their close calls as they pass.
    const box = turkeyBox();
    let inMudNow = false;
    for (const obstacle of obstacles) {
      if (!obstacle.active) continue;
      obstacle.x -= dx;
      if (obstacle.x + obstacle.width < -80) {
        obstacle.active = false;
        continue;
      }
      if (obstacle.kind === KIND_MUD) {
        if (turkey.jumpY === 0 && box.right > obstacle.x + 8 && box.left < obstacle.x + obstacle.width - 8) {
          inMudNow = true;
        }
        continue;
      }
      const oBox = obstacleBox(obstacle);
      const overlapsX = box.right > oBox.left + 5 && box.left < oBox.right - 5;
      if (overlapsX && box.bottom > oBox.top + 4 && box.top < oBox.bottom - 2) {
        if (turkey.invulnerable === 0) {
          obstacle.counted = true;
          events = crash(events);
          if (state.finished !== 'none') return events;
        }
        continue;
      }
      if (!obstacle.counted && oBox.right < box.left) {
        obstacle.counted = true;
        // A whisker counts: feet just above a jumped obstacle, or a head just under a blade.
        const clearance = obstacle.kind === KIND_KNIFE
          ? oBox.bottom - box.top
          : box.bottom - oBox.top;
        if (clearance >= 0 && clearance < 30) {
          state.score += SCORES.closeCall;
          events |= EVENT_CLOSE_CALL;
        }
      }
    }
    if (inMudNow && !state.inMud) events |= EVENT_MUD_ENTER;
    state.inMud = inMudNow;

    // Treats scroll and are gathered.
    for (const treat of treats) {
      if (!treat.active) continue;
      treat.x -= dx;
      if (treat.x < -60) {
        treat.active = false;
        continue;
      }
      const treatY = FIELD.groundY - treat.heightAboveGround;
      if (Math.abs(treat.x + 15 - turkey.x) < 58 && Math.abs(treatY - (FIELD.groundY - turkey.jumpY - 44)) < 62) {
        treat.active = false;
        if (treat.kind === TREAT_GOLDEN) {
          state.score += SCORES.goldenCorn;
          events |= EVENT_GOLDEN;
        } else {
          state.score += SCORES.corn;
          events |= EVENT_CORN;
        }
      }
    }

    // Farmer Silas: the gap breathes with the running.
    if (state.inMud) state.gap -= FARMER.mudLossPerSecond * dt;
    else if (turkey.stumble > 0) state.gap -= FARMER.stumbleLossPerSecond * dt;
    else state.gap = Math.min(FARMER.maxGap, state.gap + FARMER.cleanGainPerSecond * dt);
    if (state.gap <= 0) {
      state.gap = 0;
      state.finished = 'caught';
      events |= EVENT_CAUGHT;
      return events;
    }

    // The gate: cross it and the pardon is won.
    if (state.metres >= GOAL_METRES) {
      state.finished = 'escaped';
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  reset();
  return { state, reset, step, turkeyBox };
}
