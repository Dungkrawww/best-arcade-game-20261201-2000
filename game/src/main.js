// Abyssal Lantern — boot and frame loop. The canvas is fixed to the logical
// playfield and scaled by CSS, so the game looks the same at any window
// size. `?shot=start|play|over` jumps straight to a staged scene so the
// screenshots are real renders of the game's own code.

import { CFG } from './config.js';
import { input, attachInput } from './input.js';
import { createGame, update, render } from './game.js';
import { buildShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CFG.W;
canvas.height = CFG.H;
input.viewW = CFG.W;
input.viewH = CFG.H;

attachInput(canvas);

const game = createGame();

// A staged scene (?shot=...) renders one frame immediately, so a screenshot
// taken right after load already shows the scene, before the loop even runs.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  buildShot(game, shot, Number(params.get('seed') || 1));
  render(game, ctx);
} else {
  render(game, ctx);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(game, dt);
  render(game, ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
