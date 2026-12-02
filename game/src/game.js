// Abyssal Lantern — the game itself: states, scoring, lives, light, and
// every collision. One rule learned in ten seconds: shoot the gloom,
// gather the pearls, keep your lantern lit. The score pays for risk:
// pearls near eels are worth triple, dash-kills pay double, and kills
// chained quickly multiply.

import { CFG } from './config.js';
import { input, moveVector, firing, dashing, wasPressed, endFrame } from './input.js';
import {
  createPlayer,
  createBolt,
  startDash,
  updatePlayer,
  updateBolts,
  updateEels,
  updatePearls,
  updateParticles,
  updatePopups,
  burst,
  createPopup,
} from './entities.js';
import { createWaveDirector, startWave, updateWaves } from './waves.js';
import {
  drawBackground,
  drawPearl,
  drawEel,
  drawPlayer,
  drawBolt,
  drawParticles,
  drawPopups,
  drawHUD,
  drawTitle,
  drawPaused,
  drawGameOver,
  drawWaveBanner,
} from './render.js';
import {
  unlockAudio,
  toggleMute,
  sfxShoot,
  sfxPickup,
  sfxRiskPickup,
  sfxKill,
  sfxDash,
  sfxHurt,
  sfxWaveHorn,
  sfxGameOver,
} from './audio.js';

export function createGame() {
  return {
    state: 'title', // title | playing | paused | over
    score: 0,
    best: 0,
    lives: CFG.LIVES_START,
    light: CFG.LIGHT_MAX,
    darkTimer: 0,
    combo: 0,
    comboTimer: 0,
    wave: 0,
    player: createPlayer(),
    bolts: [],
    eels: [],
    pearls: [],
    particles: [],
    popups: [],
    waves: createWaveDirector(),
    shake: 0,
    bannerTimer: 0,
    time: 0,
    deathReason: '',
    muted: false,
  };
}

export function startGame(game) {
  const best = game.best;
  Object.assign(game, createGame());
  game.best = best;
  game.state = 'playing';
  game.wave = 1;
  startWave(game.waves, 1);
  game.bannerTimer = 2;
  sfxWaveHorn();
}

function endGame(game, reason) {
  game.state = 'over';
  game.deathReason = reason;
  game.best = Math.max(game.best, game.score);
  sfxGameOver();
}

export function addScore(game, amount, x, y, label) {
  const mult = Math.max(1, game.combo);
  const total = amount * mult;
  game.score += total;
  game.popups.push(createPopup(x, y, label || `+${total}`, mult > 1 ? CFG.COLORS.riskPearl : CFG.COLORS.text));
}

function chainCombo(game) {
  game.combo = Math.min(CFG.COMBO_MAX, game.combo + 1);
  game.comboTimer = CFG.COMBO_WINDOW;
}

function hurtPlayer(game, reason) {
  const player = game.player;
  if (player.invuln > 0 || game.state !== 'playing') return;
  game.lives -= 1;
  game.combo = 0;
  game.shake = 14;
  burst(game.particles, player.x, player.y, CFG.COLORS.player, 26, 260);
  sfxHurt();
  if (game.lives <= 0) {
    endGame(game, reason);
  } else {
    player.invuln = CFG.INVULN_TIME;
    // A knockback away from the nearest eel, so the death has a clear cause
    // and the player gets a breath to recover.
    let nearest = null;
    let nearestDist = Infinity;
    for (const eel of game.eels) {
      const d = Math.hypot(eel.x - player.x, eel.y - player.y);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = eel;
      }
    }
    if (nearest) {
      const dx = (player.x - nearest.x) / (nearestDist || 1);
      const dy = (player.y - nearest.y) / (nearestDist || 1);
      player.x = Math.max(24, Math.min(CFG.W - 24, player.x + dx * 60));
      player.y = Math.max(CFG.HUD_H + 24, Math.min(CFG.H - 24, player.y + dy * 60));
    }
  }
}

function collectPearl(game, pearl) {
  game.light = Math.min(CFG.LIGHT_MAX, game.light + (pearl.risk ? CFG.LIGHT_PER_RISK_PEARL : CFG.LIGHT_PER_PEARL));
  chainCombo(game);
  addScore(game, pearl.risk ? CFG.RISK_PEARL_SCORE : CFG.PEARL_SCORE, pearl.x, pearl.y);
  burst(game.particles, pearl.x, pearl.y, pearl.risk ? CFG.COLORS.riskPearl : CFG.COLORS.pearl, 10, 140);
  if (pearl.risk) sfxRiskPickup();
  else sfxPickup(game.combo);
}

function killEel(game, eel, byDash) {
  game.light = Math.min(CFG.LIGHT_MAX, game.light + CFG.LIGHT_PER_KILL);
  chainCombo(game);
  const color = eel.kind === 'brute' ? CFG.COLORS.brute : eel.kind === 'darter' ? CFG.COLORS.darter : CFG.COLORS.wisp;
  burst(game.particles, eel.x, eel.y, color, eel.kind === 'brute' ? 30 : 16, 240);
  addScore(game, byDash ? CFG.DASH_KILL_SCORE : eel.score, eel.x, eel.y);
  sfxKill();
  if (eel.kind === 'brute') {
    // Brutes burst into pearls: a little reward for the hard kill.
    for (let i = 0; i < 3; i++) {
      game.pearls.push({
        x: eel.x + (Math.random() * 60 - 30),
        y: eel.y + (Math.random() * 60 - 30),
        radius: CFG.PEARL_RADIUS,
        risk: false,
        bob: Math.random() * Math.PI * 2,
        life: 10,
      });
    }
  }
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function updatePlaying(game, dt) {
  const player = game.player;

  // Light drains; the dark is a second enemy with its own clock.
  game.light = Math.max(0, game.light - CFG.LIGHT_DRAIN * dt);
  if (game.light <= 0) {
    game.darkTimer += dt;
    if (game.darkTimer >= CFG.DARK_GRACE) {
      endGame(game, 'THE DARK TOOK YOU');
      return;
    }
  } else {
    game.darkTimer = 0;
  }

  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) game.combo = 0;
  }
  if (game.bannerTimer > 0) game.bannerTimer -= dt;
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 30);

  const move = moveVector();
  updatePlayer(player, dt, move, input.mouse.x, input.mouse.y);

  if (dashing() && player.dashCooldown <= 0 && game.light > CFG.DASH_LIGHT_COST) {
    game.light -= CFG.DASH_LIGHT_COST;
    startDash(player, move);
    burst(game.particles, player.x, player.y, CFG.COLORS.player, 12, 200);
    sfxDash();
  }

  if (firing() && player.fireTimer <= 0 && player.dashTimer <= 0) {
    const gx = player.x + Math.cos(player.aim) * 20;
    const gy = player.y + Math.sin(player.aim) * 20;
    game.bolts.push(createBolt(gx, gy, player.aim));
    player.fireTimer = 1 / CFG.PLAYER_FIRE_RATE;
    sfxShoot();
  }

  updateBolts(game.bolts, dt);
  const darkBoost = game.light <= 0 ? CFG.DARK_EEL_SPEED : 1;
  updateEels(game.eels, player, dt, darkBoost);
  updatePearls(game.pearls, dt);
  updateParticles(game.particles, dt);
  updatePopups(game.popups, dt);
  updateWaves(game.waves, game, dt, (bonus, label) => {
    addScore(game, bonus, CFG.W / 2, CFG.H / 2 - 40, label);
    game.bannerTimer = 2;
    sfxWaveHorn();
  });
  game.wave = game.waves.wave;

  // Bolts vs eels.
  for (let i = game.bolts.length - 1; i >= 0; i--) {
    const bolt = game.bolts[i];
    let hit = false;
    for (let j = game.eels.length - 1; j >= 0; j--) {
      const eel = game.eels[j];
      if (dist(bolt, eel) < bolt.radius + eel.radius) {
        hit = true;
        eel.hp -= CFG.BOLT_DAMAGE;
        eel.flash = 0.12;
        burst(game.particles, bolt.x, bolt.y, CFG.COLORS.bolt, 4, 120);
        if (eel.hp <= 0) {
          killEel(game, eel, false);
          game.eels.splice(j, 1);
        }
        break;
      }
    }
    if (hit) game.bolts.splice(i, 1);
  }

  // Dashing through an eel destroys it: the risky, stylish kill.
  if (player.dashTimer > 0) {
    for (let j = game.eels.length - 1; j >= 0; j--) {
      const eel = game.eels[j];
      if (dist(player, eel) < player.radius + eel.radius + 4) {
        killEel(game, eel, true);
        game.eels.splice(j, 1);
      }
    }
  }

  // Pearls.
  for (let i = game.pearls.length - 1; i >= 0; i--) {
    const pearl = game.pearls[i];
    if (dist(player, pearl) < player.radius + pearl.radius + 4) {
      collectPearl(game, pearl);
      game.pearls.splice(i, 1);
    }
  }

  // Eels vs player: a touch costs a lantern, with a clear reason.
  if (player.invuln <= 0) {
    for (const eel of game.eels) {
      if (dist(player, eel) < player.radius + eel.radius * 0.85) {
        hurtPlayer(game, 'AN EEL GOT YOU');
        break;
      }
    }
  }
}

export function update(game, dt) {
  game.time += dt;

  if (wasPressed('KeyM')) game.muted = toggleMute();
  if (wasPressed('KeyR') && game.state !== 'title') {
    unlockAudio();
    startGame(game);
    endFrame();
    return;
  }

  if (game.state === 'title') {
    if (wasPressed('Enter') || input.mouse.down) {
      unlockAudio();
      startGame(game);
    }
    // Ambient drift behind the title so the first screen already lives.
    updatePearls(game.pearls, dt);
    updateParticles(game.particles, dt);
  } else if (game.state === 'playing') {
    if (wasPressed('KeyP') || wasPressed('Escape')) {
      game.state = 'paused';
    } else {
      updatePlaying(game, dt);
    }
  } else if (game.state === 'paused') {
    if (wasPressed('KeyP') || wasPressed('Escape')) game.state = 'playing';
  } else if (game.state === 'over') {
    if (wasPressed('Enter') || wasPressed('Space')) {
      unlockAudio();
      startGame(game);
    }
    updateParticles(game.particles, dt);
    updatePopups(game.popups, dt);
  }
  endFrame();
}

export function render(game, ctx) {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawBackground(ctx, game.time);
  for (const pearl of game.pearls) drawPearl(ctx, pearl, game.time);
  for (const eel of game.eels) drawEel(ctx, eel, game.time);
  if (game.state === 'playing' || game.state === 'paused') drawPlayer(ctx, game.player, game.time);
  for (const bolt of game.bolts) drawBolt(ctx, bolt);
  drawParticles(ctx, game.particles);
  drawPopups(ctx, game.popups);
  if (game.state === 'playing' || game.state === 'paused') drawHUD(ctx, game);
  drawWaveBanner(ctx, game, game.time);
  if (game.state === 'title') drawTitle(ctx, game);
  if (game.state === 'paused') drawPaused(ctx);
  if (game.state === 'over') drawGameOver(ctx, game);
  ctx.restore();
}
