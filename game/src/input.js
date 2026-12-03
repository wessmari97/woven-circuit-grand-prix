// Keyboard and mouse state: the rest of the game polls this, nothing here knows the game.

export const input = {
  left: false,
  right: false,
  up: false,
  down: false,
  boost: false,
  /** Mouse position over the canvas, in canvas pixels; -1 when the pointer has not moved. */
  mouseX: -1,
  mouseY: -1,
  /** Clicks waiting to be consumed, as canvas-pixel points. */
  clicks: [],
  /** One-shot key presses waiting to be consumed (KeyboardEvent.code values). */
  pressed: [],
};

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ShiftLeft: 'boost', ShiftRight: 'boost',
};

export function bindInput(canvas) {
  window.addEventListener('keydown', (event) => {
    const field = KEYMAP[event.code];
    if (field) {
      input[field] = true;
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.push(event.code);
    if (['ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    const field = KEYMAP[event.code];
    if (field) input[field] = false;
  });
  window.addEventListener('blur', () => {
    input.left = input.right = input.up = input.down = input.boost = false;
  });
  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  canvas.addEventListener('mousemove', (event) => {
    const point = toCanvas(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    input.clicks.push(toCanvas(event));
  });
}

/** Take one queued press of `code`, true when it was there. */
export function takePress(code) {
  const index = input.pressed.indexOf(code);
  if (index === -1) return false;
  input.pressed.splice(index, 1);
  return true;
}

/** Take every queued click. */
export function takeClicks() {
  const clicks = input.clicks.slice();
  input.clicks.length = 0;
  return clicks;
}
