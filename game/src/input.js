// Keyboard and mouse input. The game reads two things from here: held state (is duck held?)
// and one-shot actions delivered as bit flags (jump pressed, confirm, pause), so a press is
// never lost between frames and never fires twice. Clicking or tapping jumps in play and
// confirms on the menus; the lower half of the screen ducks while pressed.

export const ACTION_JUMP = 1;
export const ACTION_CONFIRM = 2;
export const ACTION_PAUSE = 4;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK_KEYS = new Set(['ArrowDown', 'KeyS']);
const CONFIRM_KEYS = new Set(['Enter', 'Space', 'ArrowUp']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);

export function createInput(canvas) {
  let pending = 0;
  let duckHeld = false;
  let pointerDuck = false;

  function press(code) {
    if (JUMP_KEYS.has(code)) pending |= ACTION_JUMP;
    if (CONFIRM_KEYS.has(code)) pending |= ACTION_CONFIRM;
    if (PAUSE_KEYS.has(code)) pending |= ACTION_PAUSE;
    if (DUCK_KEYS.has(code)) duckHeld = true;
  }

  function release(code) {
    if (DUCK_KEYS.has(code)) duckHeld = false;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (JUMP_KEYS.has(event.code) || DUCK_KEYS.has(event.code)) event.preventDefault();
    press(event.code);
  });
  window.addEventListener('keyup', (event) => release(event.code));
  window.addEventListener('blur', () => {
    duckHeld = false;
    pointerDuck = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const lowerHalf = event.clientY - rect.top > rect.height * 0.62;
    if (lowerHalf) {
      pointerDuck = true;
    } else {
      pending |= ACTION_JUMP | ACTION_CONFIRM;
    }
  });
  window.addEventListener('pointerup', () => {
    pointerDuck = false;
  });

  return {
    /** One-shot actions since the last call; reading them clears them. */
    takeActions() {
      const actions = pending;
      pending = 0;
      return actions;
    },
    /** True while the player holds duck (key or lower-screen press). */
    ducking() {
      return duckHeld || pointerDuck;
    },
  };
}
