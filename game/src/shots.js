// Abyssal Lantern — staged scenes for the screenshots (?shot=start|play|over).
// Each scene is built from the game's own state and rendered by the game's
// own renderer, so every screenshot is a real render of the game's code —
// the seed only fixes where the eels and pearls drift, so the shot is
// reproducible.

import { CFG } from './config.js';
import { createEel, createPearl, createPopup } from './entities.js';
import { startWave } from './waves.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function scatterPearls(game, rng, count, riskEvery) {
  for (let i = 0; i < count; i++) {
    const x = 80 + rng() * (CFG.W - 160);
    const y = CFG.HUD_H + 70 + rng() * (CFG.H - CFG.HUD_H - 140);
    game.pearls.push(createPearl(x, y, riskEvery > 0 && i % riskEvery === 0));
  }
}

function scatterEels(game, rng, kinds) {
  for (const kind of kinds) {
    const x = 120 + rng() * (CFG.W - 240);
    const y = CFG.HUD_H + 90 + rng() * (CFG.H - CFG.HUD_H - 180);
    game.eels.push(createEel(kind, game.wave, x, y));
  }
}

export function buildShot(game, kind, seed) {
  const rng = mulberry32(seed || 1);

  if (kind === 'start') {
    // Title over a living reef: a few pearls and eels drift behind the panel.
    game.state = 'title';
    scatterPearls(game, rng, 7, 0);
    scatterEels(game, rng, ['wisp', 'wisp', 'darter']);
    game.player.x = CFG.W / 2 - 260;
    game.player.y = CFG.H - 160;
    return;
  }

  if (kind === 'play') {
    // Mid-dive, wave 4: score on top, two lanterns left, combo hot, the
    // light meter half full, eels closing in and a gold risk pearl glowing.
    game.state = 'playing';
    game.score = 1240;
    game.best = 2480;
    game.lives = 2;
    game.light = 62;
    game.combo = 4;
    game.comboTimer = 2.0;
    game.wave = 4;
    startWave(game.waves, 4);
    game.waves.toSpawn = 0; // the frame's eels are the staged ones
    game.player.x = CFG.W / 2;
    game.player.y = CFG.H / 2 + 80;
    game.player.aim = -Math.PI / 2.4;
    game.bolts.push(
      { x: game.player.x + 60, y: game.player.y - 90, vx: 300, vy: -470, radius: 5, life: 1 },
      { x: game.player.x + 30, y: game.player.y - 40, vx: 300, vy: -470, radius: 5, life: 1 },
    );
    scatterEels(game, rng, ['wisp', 'wisp', 'wisp', 'darter', 'darter', 'brute']);
    scatterPearls(game, rng, 7, 3);
    game.popups.push(createPopup(game.player.x + 120, game.player.y - 120, '+100', CFG.COLORS.riskPearl));
    return;
  }

  if (kind === 'over') {
    // The game-over screen with a final score worth showing.
    game.state = 'over';
    game.score = 2480;
    game.best = 2480;
    game.lives = 0;
    game.light = 0;
    game.wave = 6;
    game.deathReason = 'AN EEL GOT YOU';
    scatterPearls(game, rng, 5, 0);
    scatterEels(game, rng, ['wisp', 'wisp']);
    return;
  }

  // Unknown ?shot=: plain title.
  game.state = 'title';
}
