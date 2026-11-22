// Keyboard + mouse input. One job: turn keys and clicks into game intents.
// WASD / arrows move; click sets a move target; 1/2/3 use tools; P pauses;
// Enter/Space starts or restarts; M mutes.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    moveTarget: null,
    click: null, // {x, y} in canvas coords, consumed by the game each frame
    pressed: new Set(), // keys pressed since last frame, consumed by the game
  };

  function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!e.repeat) input.pressed.add(k);
    input.keys.add(k);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));

  canvas.addEventListener('pointerdown', (e) => {
    const p = canvasPoint(e.clientX, e.clientY);
    input.click = p;
    input.moveTarget = p;
  });

  input.consumePressed = function consumePressed() {
    const out = input.pressed;
    input.pressed = new Set();
    return out;
  };

  input.moveVector = function moveVector() {
    let x = 0;
    let y = 0;
    if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
    if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
    if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
    if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
    if (x !== 0 || y !== 0) {
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    }
    return null;
  };

  return input;
}
