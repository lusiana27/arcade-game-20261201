// HIVEHOLD input: keyboard + mouse, read by the game loop each frame.
const MOVE_KEYS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};

/** Fresh input state; `canvas` is only needed to track the mouse aim. */
export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    firing: false, dashQueued: false, restartQueued: false,
    mouseX: 640, mouseY: 200, mouseSeen: false,
    keys: new Set(),
  };

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') event.preventDefault();
    if (event.code.startsWith('Arrow')) event.preventDefault();
    if (MOVE_KEYS[event.code]) input[MOVE_KEYS[event.code]] = true;
    if (event.code === 'Space') input.firing = true;
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.dashQueued = true;
    if (event.code === 'KeyR') input.restartQueued = true;
    input.keys.add(event.code);
  });

  window.addEventListener('keyup', (event) => {
    if (MOVE_KEYS[event.code]) input[MOVE_KEYS[event.code]] = false;
    if (event.code === 'Space') input.firing = false;
    input.keys.delete(event.code);
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
    input.mouseSeen = true;
  });

  canvas.addEventListener('mousedown', () => { input.firing = true; });
  window.addEventListener('mouseup', () => { input.firing = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return input;
}

/** A blank input object for the deterministic screenshot driver (no real keys). */
export function blankInput() {
  return {
    up: false, down: false, left: false, right: false,
    firing: false, dashQueued: false, restartQueued: false,
    mouseX: 640, mouseY: 200, mouseSeen: false,
  };
}
