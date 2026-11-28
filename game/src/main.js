// Boot and the one loop of Pardon Dash. Input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves between five
// screens: title, play, paused, caught and pardoned. Sound and particles answer the world's
// events here, so the world itself stays free of both.
//
// ?seed=N fixes the run's layout. ?shot=start|play|escaped|caught (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, EVENT_CAUGHT, EVENT_CLOSE_CALL, EVENT_CORN, EVENT_DOUBLE_JUMP, EVENT_ESCAPED,
  EVENT_GOLDEN, EVENT_HIT, EVENT_JUMP, EVENT_MUD_ENTER, EVENT_STAGE,
} from './world.js';
import { ACTION_CONFIRM, ACTION_JUMP, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  createParticles, PARTICLE_DUST, PARTICLE_FEATHER, PARTICLE_LEAF, PARTICLE_SPARKLE,
} from './particles.js';
import {
  createRenderer, SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const renderer = createRenderer(canvas);
const audio = createAudio();
const particles = createParticles(random);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function scatterLeaves(count, spread = FIELD.width) {
  for (let index = 0; index < count; index += 1) {
    particles.spawn(PARTICLE_LEAF, Math.random() * spread, Math.random() * 300 - 40, {
      vx: -60 - Math.random() * 60, vy: 20 + Math.random() * 30,
      life: 2.4 + Math.random() * 2, size: 5 + Math.random() * 5, spin: (Math.random() - 0.5) * 6,
    });
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  scatterLeaves(16);
  particles.update(0.5, -80);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, { particles, now: performance.now() / 1000 });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let jumpQueued = false;
  let leafTimer = 0;
  let dustTimer = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startRun() {
    world.reset();
    jumpQueued = false;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.startMusic();
    audio.gobble();
    announce('Running! Farmer Silas is right behind you.');
  }

  function finishRun(escaped) {
    screen = escaped ? SCREEN_ESCAPED : SCREEN_CAUGHT;
    const score = Math.floor(world.state.score);
    if (score > best) {
      best = score;
      saveBest(best);
    }
    if (escaped) {
      audio.escaped();
      particles.burst(PARTICLE_LEAF, world.state.turkey.x + 120, 300, 42, { speed: 260, life: 1.6, size: 7 });
      announce(`Pardoned! You reached the Wild Woods. Score ${score}.`);
    } else {
      audio.caught();
      announce(`Caught at ${Math.floor(world.state.metres)} metres. Score ${score}.`);
    }
  }

  function react(events) {
    const turkey = world.state.turkey;
    const feetY = FIELD.groundY - turkey.jumpY;
    if (events & EVENT_JUMP) {
      audio.jump();
      particles.burst(PARTICLE_DUST, turkey.x - 20, FIELD.groundY, 5, { speed: 60, life: 0.45, size: 4 });
    }
    if (events & EVENT_DOUBLE_JUMP) audio.doubleJump();
    if (events & EVENT_CORN) {
      audio.corn();
      particles.burst(PARTICLE_SPARKLE, turkey.x + 26, feetY - 52, 6, { speed: 90, life: 0.5, size: 4 });
    }
    if (events & EVENT_GOLDEN) {
      audio.goldenCorn();
      particles.burst(PARTICLE_SPARKLE, turkey.x + 26, feetY - 52, 14, { speed: 150, life: 0.8, size: 5 });
    }
    if (events & EVENT_CLOSE_CALL) audio.closeCall();
    if (events & EVENT_MUD_ENTER) audio.splash();
    if (events & EVENT_STAGE) audio.stage();
    if (events & EVENT_HIT) {
      audio.hit();
      particles.burst(PARTICLE_FEATHER, turkey.x, feetY - 50, 12, {
        speed: 190, life: 1.1, size: 5, colour: '#e8dcc8',
      });
      announce(world.state.lives === 1 ? 'Hit! One heart left!' : `Hit! ${world.state.lives} hearts left.`);
    }
    if (events & EVENT_CAUGHT) finishRun(false);
    else if (events & EVENT_ESCAPED) finishRun(true);
  }

  function stepOnce() {
    const events = world.step(STEP, { jump: jumpQueued, duck: input.ducking() });
    jumpQueued = false;
    react(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += dt;

    const actions = input.takeActions();
    if (actions & ACTION_JUMP) {
      audio.unlock();
      if (screen === SCREEN_PLAY) jumpQueued = true;
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED) startRun();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Running again.');
      }
    }

    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        stepOnce();
        accumulator -= STEP;
      }
      // Ambient life: leaves on the wind, dust at running feet, mud splashes.
      leafTimer -= dt;
      if (leafTimer <= 0) {
        scatterLeaves(1);
        leafTimer = 0.28;
      }
      dustTimer -= dt;
      if (dustTimer <= 0 && world.state.turkey.jumpY === 0) {
        particles.spawn(PARTICLE_DUST, world.state.turkey.x - 34, FIELD.groundY - 2, {
          vx: -world.state.speed * 0.3, vy: -22, life: 0.5, size: 4 + Math.random() * 3,
        });
        if (world.state.inMud) {
          particles.spawn(PARTICLE_DUST, world.state.turkey.x + 10, FIELD.groundY + 2, {
            vx: -40, vy: -60, life: 0.4, size: 3.4, colour: '#5d4230',
          });
        }
        dustTimer = 0.07;
      }
    } else {
      accumulator = 0;
      if (screen === SCREEN_TITLE) {
        leafTimer -= dt;
        if (leafTimer <= 0) {
          scatterLeaves(1);
          leafTimer = 0.4;
        }
      }
    }
    particles.update(dt, screen === SCREEN_PLAY ? -world.state.speed * 0.32 : -50);
    renderer.draw(world.state, screen, best, { particles, now: now / 1000 });
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM') audio.toggleMute();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // A handle for automated playtests (and curious players) to read the run's state.
  window.__pardonDash = { world, screen: () => screen };

  announce('Pardon Dash. Press Space or click to run.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
