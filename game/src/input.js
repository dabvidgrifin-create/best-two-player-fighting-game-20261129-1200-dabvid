// input.js — one clear job: keyboard state for two players on one keyboard.
// P1: A/D move, W jump, S block, F jab, G heavy, E bolt.
// P2: Arrows move/jump/block, K jab, L heavy, O bolt. Enter starts, R restarts.
export const KEYS_P1 = { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', heavy: 'KeyG', bolt: 'KeyE' };
export const KEYS_P2 = { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'KeyK', heavy: 'KeyL', bolt: 'KeyO' };

const BLOCKED = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);

export function createInput() {
  const held = new Set();
  const pressed = new Set(); // edge-triggered: consumed once per frame
  const onKeyDown = (e) => {
    if (BLOCKED.has(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
  };
  const onKeyUp = (e) => held.delete(e.code);
  const onBlur = () => { held.clear(); pressed.clear(); };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  return {
    held(code) { return held.has(code); },
    // True only on the frame the key went down (and clears after read).
    pressed(code) { return pressed.has(code); },
    startPressed() { return pressed.has('Enter') || pressed.has('Space'); },
    restartPressed() { return pressed.has('KeyR'); },
    pausePressed() { return pressed.has('KeyP') || pressed.has('Escape'); },
    endFrame() { pressed.clear(); },
    // Test / automation hook: pretend a key was pressed this frame.
    inject(code) { pressed.add(code); held.add(code); },
    release(code) { held.delete(code); },
  };
}

// Read one player's intent from the shared keyboard.
export function readPlayer(input, keys, facing) {
  const left = input.held(keys.left);
  const right = input.held(keys.right);
  let move = 0;
  if (left && !right) move = -1;
  if (right && !left) move = 1;
  return {
    move,
    jump: input.pressed(keys.jump),
    block: input.held(keys.block),
    jab: input.pressed(keys.jab),
    heavy: input.pressed(keys.heavy),
    bolt: input.pressed(keys.bolt),
    // Block is S / ↓ only: holding back walks away instead of blocking.
  };
}
