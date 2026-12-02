// Abyssal Lantern — keyboard and mouse input.
// WASD / arrows move, mouse aims, hold click or Space to shoot, Shift dashes.
// R restarts instantly, P pauses, M mutes, Enter confirms. Every press is
// answered in the same frame the game reads it.

export const input = {
  keys: new Set(),
  // Keys pressed since the last frame; game.js drains them each update.
  pressed: new Set(),
  mouse: { x: 640, y: 360, down: false },
  // Logical playfield size, so mouse pixels map onto game coordinates.
  viewW: 1280,
  viewH: 720,
};

export function attachInput(canvas) {
  const toLogical = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * input.viewW,
      y: ((clientY - rect.top) / rect.height) * input.viewH,
    };
  };

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(code);
    input.keys.add(code);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouse.down = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event.clientX, event.clientY);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    const p = toLogical(event.clientX, event.clientY);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) input.mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

// True while the player holds a movement key; returns a unit-ish vector.
export function moveVector() {
  let x = 0;
  let y = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) x -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) x += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) y -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) y += 1;
  if (x !== 0 && y !== 0) {
    const len = Math.hypot(x, y);
    x /= len;
    y /= len;
  }
  return { x, y };
}

export function firing() {
  return input.mouse.down || input.keys.has('Space');
}

export function dashing() {
  return input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
}

// Did this key go down since the last frame? Drains the press.
export function wasPressed(code) {
  if (input.pressed.has(code)) {
    input.pressed.delete(code);
    return true;
  }
  return false;
}

export function endFrame() {
  input.pressed.clear();
}
