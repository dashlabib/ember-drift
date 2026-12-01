// Keyboard and mouse, read fresh every frame. The skiff steers with the mouse (it chases the
// pointer) or with arrows / WASD; Space dashes; Enter or a click confirms on menus; P pauses.
// Every action is a bit, so the loop can take them all at once and answer in the same frame.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_DASH = 4;

/** Map a keyboard key to the action bit it raises (or 0 when it is only steering). */
const ACTION_KEYS = {
  ' ': ACTION_DASH,
  Enter: ACTION_CONFIRM,
  p: ACTION_PAUSE,
  P: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
};

const STEER_KEYS = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  a: [-1, 0],
  d: [1, 0],
  w: [0, -1],
  s: [0, 1],
  A: [-1, 0],
  D: [1, 0],
  W: [0, -1],
  S: [0, 1],
};

/**
 * Listen on `canvas` and return the live input. `pointer()` gives the pointer in logical
 * playfield coordinates (or null before the mouse has moved); `steer()` gives the keyboard
 * direction as {x, y}; `takeActions()` drains the action bits pressed since the last call.
 */
export function createInput(canvas, toLogical) {
  const held = new Set();
  let queued = 0;
  let pointer = null;
  let pointerDown = false;

  function onKeyDown(event) {
    if (event.key in STEER_KEYS || event.key in ACTION_KEYS) event.preventDefault();
    if (event.repeat) return;
    held.add(event.key);
    if (event.key in ACTION_KEYS) queued |= ACTION_KEYS[event.key];
  }
  function onKeyUp(event) {
    held.delete(event.key);
  }
  function onPointerMove(event) {
    pointer = toLogical(event.clientX, event.clientY);
  }
  function onPointerDown(event) {
    pointer = toLogical(event.clientX, event.clientY);
    pointerDown = true;
    queued |= ACTION_CONFIRM;
  }
  function onPointerUp() {
    pointerDown = false;
  }
  function onBlur() {
    held.clear();
    pointerDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  return {
    /** The keyboard steering direction, each component -1, 0 or 1. */
    steer() {
      let x = 0;
      let y = 0;
      for (const key of held) {
        const dir = STEER_KEYS[key];
        if (dir) {
          x += dir[0];
          y += dir[1];
        }
      }
      return { x, y };
    },
    /** The pointer's logical position, or null when the mouse has not moved yet. */
    pointer() {
      return pointer;
    },
    /** True while the pointer button is held down. */
    pointerHeld() {
      return pointerDown;
    },
    /** The action bits pressed since the last call, then cleared. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
  };
}
