// input.js — mouse and keyboard for the one canvas. Clicks are matched against the hot-zones
// the renderer registered while drawing this frame (checked last-drawn first, so a panel
// button wins over the star behind it); keys are held in a set the physics step reads for
// manual thruster burns. This file decides nothing about the game — it only reports.

import { hot } from './render.js';

// The held-key state physics.js reads: arrows/WASD thrust, Space brakes.
export const keys = { up: false, down: false, left: false, right: false, brake: false };

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'brake',
};

export function attachInput(canvas, dispatch) {
  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (canvas.width / rect.width);
    const y = (ev.clientY - rect.top) * (canvas.height / rect.height);
    for (let i = hot.length - 1; i >= 0; i--) {
      const h = hot[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
        dispatch(h.action);
        return;
      }
    }
  });
  window.addEventListener('keydown', (ev) => {
    const k = KEYMAP[ev.code];
    if (k) { keys[k] = true; ev.preventDefault(); }
    if (ev.code === 'Enter') dispatch({ kind: 'confirm' });
  });
  window.addEventListener('keyup', (ev) => {
    const k = KEYMAP[ev.code];
    if (k) { keys[k] = false; ev.preventDefault(); }
  });
}
