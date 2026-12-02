// Abyssal Lantern — the wave director. Each wave throws a set number of
// eels at you, faster than the last, and unlocks new kinds; pearls trickle
// in between so there is always something worth risking your light for.

import { CFG, eelKindFor, wavePlan } from './config.js';
import { createEel, createPearl } from './entities.js';

export function createWaveDirector() {
  return {
    wave: 0,
    toSpawn: 0,
    spawnTimer: 0,
    spawnInterval: 1,
    pearlTimer: 0,
    intermission: 0,
    started: false,
  };
}

export function startWave(director, wave) {
  const plan = wavePlan(wave);
  director.wave = wave;
  director.toSpawn = plan.count;
  director.spawnInterval = plan.interval;
  director.spawnTimer = 0.6;
  director.intermission = 0;
  director.started = true;
}

function edgeSpawnPoint() {
  // Eels swim in from a random edge, never from inside the HUD strip.
  const side = Math.floor(Math.random() * 4);
  const m = 24;
  if (side === 0) return { x: -m, y: CFG.HUD_H + 40 + Math.random() * (CFG.H - CFG.HUD_H - 80) };
  if (side === 1) return { x: CFG.W + m, y: CFG.HUD_H + 40 + Math.random() * (CFG.H - CFG.HUD_H - 80) };
  if (side === 2) return { x: 40 + Math.random() * (CFG.W - 80), y: CFG.HUD_H - m };
  return { x: 40 + Math.random() * (CFG.W - 80), y: CFG.H + m };
}

function spawnEel(director, game) {
  const point = edgeSpawnPoint();
  const kind = eelKindFor(director.wave, Math.random());
  game.eels.push(createEel(kind, director.wave, point.x, point.y));
  director.toSpawn -= 1;
}

function tricklePearl(game) {
  if (game.pearls.length >= CFG.PEARL_MAX) return;
  // Risk pearls drift close to an eel on purpose: the greedy score is there.
  let x;
  let y;
  let risk = false;
  if (game.eels.length > 0 && Math.random() < 0.35) {
    const eel = game.eels[Math.floor(Math.random() * game.eels.length)];
    x = eel.x + (Math.random() * 140 - 70);
    y = eel.y + (Math.random() * 140 - 70);
    risk = true;
  } else {
    x = 60 + Math.random() * (CFG.W - 120);
    y = CFG.HUD_H + 60 + Math.random() * (CFG.H - CFG.HUD_H - 120);
  }
  x = Math.max(30, Math.min(CFG.W - 30, x));
  y = Math.max(CFG.HUD_H + 30, Math.min(CFG.H - 30, y));
  game.pearls.push(createPearl(x, y, risk));
}

export function updateWaves(director, game, dt, onWaveClear) {
  if (!director.started) return;

  if (director.intermission > 0) {
    director.intermission -= dt;
    if (director.intermission <= 0) startWave(director, director.wave + 1);
    return;
  }

  if (director.toSpawn > 0) {
    director.spawnTimer -= dt;
    if (director.spawnTimer <= 0) {
      spawnEel(director, game);
      director.spawnTimer = director.spawnInterval;
    }
  }

  director.pearlTimer -= dt;
  if (director.pearlTimer <= 0) {
    tricklePearl(game);
    director.pearlTimer = CFG.PEARL_TRICKLE;
  }

  // The wave is clear when nothing is left to spawn and nothing swims.
  if (director.toSpawn === 0 && game.eels.length === 0) {
    const bonus = CFG.WAVE_CLEAR_BONUS * director.wave;
    if (onWaveClear) onWaveClear(bonus, `WAVE ${director.wave} CLEAR  +${bonus}`);
    director.intermission = CFG.INTERMISSION;
  }
}
