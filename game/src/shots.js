// The screenshot scenes behind ?shot=start|play|escaped|caught. Each one plays the real
// rules forward from a fresh world, steered by an autopilot, so every frame is a genuine
// moment of the game and the same seed always gives the same frame. The play scene's pilot
// dodges properly; the escaped scene's pilot is careful and brave; the caught scene's pilot
// never looks up from the ground, as a distracted player does not.
import { FIELD, STEP, TURKEY } from './config.js';
import { SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { EVENT_CAUGHT, EVENT_ESCAPED, KIND_KNIFE, KIND_MUD, KIND_OVEN } from './world.js';

/** The next obstacle whose left edge is at or ahead of `fromX`, or null. */
function nextObstacle(state, fromX) {
  let best = null;
  for (const obstacle of state.obstacles) {
    if (!obstacle.active || obstacle.x + obstacle.width < fromX) continue;
    if (best === null || obstacle.x < best.x) best = obstacle;
  }
  return best;
}

/**
 * One step of autopilot. `skill` is 'careful' (dodge everything, double jump the oven),
 * 'steady' (careful, and shrugs off crashes: the pardon scene must arrive) or 'doomed'
 * (run blind and be caught). Returns the controls for world.step.
 */
function autopilot(state, skill) {
  const controls = { jump: false, duck: false };
  if (skill === 'doomed') return controls;
  const turkey = state.turkey;
  const boxRight = turkey.x + 42;
  const obstacle = nextObstacle(state, boxRight - 14);
  if (obstacle === null) return controls;
  const distance = obstacle.x - boxRight;
  if (obstacle.kind === KIND_KNIFE) {
    // Duck under the blade, and fast-fall to land first if a jump carried the turkey
    // toward it, unless a ground obstacle is still passing underneath.
    const groundUnder = state.obstacles.some((o) => o.active
      && o.kind !== KIND_KNIFE && o.kind !== KIND_MUD
      && o.x < boxRight && o.x + o.width > turkey.x - 36);
    if (distance < state.speed * 0.55 && turkey.jumpY === 0) controls.duck = true;
    if (distance < state.speed * 0.3 && turkey.jumpY > 0 && !groundUnder) controls.duck = true;
    return controls;
  }
  if (obstacle.kind === KIND_MUD) {
    if (distance < 70 && turkey.jumpY === 0) controls.jump = true;
    return controls;
  }
  // Ground obstacles: jump late enough to land past the tail, and spend the double jump
  // on the wide oven, on a close second obstacle, or as a rescue when a landing would
  // come down on the obstacle itself.
  if (turkey.jumpY === 0) {
    if (distance < state.speed * 0.22 + 12) controls.jump = true;
  } else if (turkey.jumpsUsed === 1 && turkey.vy < 160) {
    const second = nextObstacle(state, obstacle.x + obstacle.width + 6);
    const wide = obstacle.kind === KIND_OVEN && distance > -40;
    const crowded = second !== null && second.kind !== KIND_KNIFE && second.kind !== KIND_MUD
      && second.x - (obstacle.x + obstacle.width) < 190;
    const landingOnIt = turkey.vy < 40 && distance > -obstacle.width - 60 && distance < 30
      && turkey.jumpY < obstacle.height + 44;
    if (wide || crowded || landingOnIt) controls.jump = true;
  }
  return controls;
}

function simulate(world, skill, seconds, stopWhen) {
  const steps = Math.floor(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    if (skill === 'steady') world.state.turkey.invulnerable = Math.max(world.state.turkey.invulnerable, 0.4);
    const events = world.step(STEP, autopilot(world.state, skill));
    if (stopWhen(events, world.state)) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the score to
 * show as best. Unknown names stage the title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    // Into the Pumpkin Patch with the chase on: the turkey on the ground mid-stride, a
    // real obstacle ahead, and Silas framed in shot distance behind (the staged gap is a
    // moment the chase really reaches whenever a run goes badly).
    simulate(world, 'careful', 150, (events, state) => (
      state.metres > 330 && state.turkey.jumpY === 0
      && state.obstacles.some((o) => o.active && o.kind !== KIND_MUD && o.x > 520 && o.x < 1180)
    ));
    world.state.gap = 44;
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'escaped') {
    const arrived = simulate(world, 'steady', 420, (events) => (events & EVENT_ESCAPED) !== 0);
    if (!arrived) return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
    return { screen: SCREEN_ESCAPED, best: Math.floor(world.state.score) };
  }
  if (name === 'caught') {
    const caught = simulate(world, 'doomed', 240, (events) => (events & EVENT_CAUGHT) !== 0);
    if (!caught) {
      // Still standing after four blind minutes? One heart and a closing farmer end it.
      world.state.lives = 1;
      world.state.gap = 12;
      simulate(world, 'doomed', 120, (events) => (events & EVENT_CAUGHT) !== 0);
    }
    return { screen: SCREEN_CAUGHT, best: Math.floor(world.state.score) };
  }
  void FIELD;
  void TURKEY;
  return { screen: SCREEN_TITLE, best: 0 };
}
