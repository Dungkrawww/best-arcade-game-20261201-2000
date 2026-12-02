// Abyssal Lantern — the things that live in the reef: the player, bolts,
// eels, pearls, particles and floating score popups. Factories make them,
// updaters move them; collisions and scoring live in game.js.

import { CFG, eelStats } from './config.js';

export function createPlayer() {
  return {
    x: CFG.W / 2,
    y: CFG.H / 2 + 60,
    vx: 0,
    vy: 0,
    radius: CFG.PLAYER_RADIUS,
    aim: -Math.PI / 2,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashX: 0,
    dashY: 0,
    invuln: 0,
    bobPhase: 0,
  };
}

export function createBolt(x, y, angle) {
  return {
    x,
    y,
    vx: Math.cos(angle) * CFG.BOLT_SPEED,
    vy: Math.sin(angle) * CFG.BOLT_SPEED,
    radius: CFG.BOLT_RADIUS,
    life: 1.2,
  };
}

export function createEel(kind, wave, x, y) {
  const stats = eelStats(kind, wave);
  return {
    kind,
    x,
    y,
    radius: stats.radius,
    speed: stats.speed,
    hp: stats.hp,
    maxHp: stats.hp,
    score: stats.score,
    // Darters telegraph a lunge, then burst; wisps just drift in.
    lungeTimer: 1 + Math.random() * 1.5,
    lunging: 0,
    lx: 0,
    ly: 0,
    wobble: Math.random() * Math.PI * 2,
    flash: 0,
  };
}

export function createPearl(x, y, risk) {
  return {
    x,
    y,
    radius: risk ? CFG.RISK_PEARL_RADIUS : CFG.PEARL_RADIUS,
    risk: !!risk,
    bob: Math.random() * Math.PI * 2,
    life: 14, // pearls fade if nobody takes them
  };
}

export function createParticle(x, y, color, speed, life, size) {
  const angle = Math.random() * Math.PI * 2;
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    color,
    life,
    maxLife: life,
    size,
  };
}

export function burst(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    particles.push(createParticle(x, y, color, speed * (0.4 + Math.random() * 0.8), 0.4 + Math.random() * 0.4, 2 + Math.random() * 3));
  }
}

export function createPopup(x, y, text, color) {
  return { x, y, text, color, life: 0.9, maxLife: 0.9 };
}

// --- movement ---

export function updatePlayer(player, dt, move, aimX, aimY) {
  player.bobPhase += dt * 3;
  if (player.invuln > 0) player.invuln -= dt;
  if (player.dashCooldown > 0) player.dashCooldown -= dt;

  if (player.dashTimer > 0) {
    player.dashTimer -= dt;
    player.x += player.dashX * CFG.DASH_SPEED * dt;
    player.y += player.dashY * CFG.DASH_SPEED * dt;
  } else {
    player.x += move.x * CFG.PLAYER_SPEED * dt;
    player.y += move.y * CFG.PLAYER_SPEED * dt;
  }
  player.x = Math.max(CFG.PLAYER_RADIUS + 8, Math.min(CFG.W - CFG.PLAYER_RADIUS - 8, player.x));
  player.y = Math.max(CFG.HUD_H + CFG.PLAYER_RADIUS, Math.min(CFG.H - CFG.PLAYER_RADIUS - 8, player.y));
  player.aim = Math.atan2(aimY - player.y, aimX - player.x);
  if (player.fireTimer > 0) player.fireTimer -= dt;
}

export function startDash(player, move) {
  let dx = move.x;
  let dy = move.y;
  if (dx === 0 && dy === 0) {
    dx = Math.cos(player.aim);
    dy = Math.sin(player.aim);
  }
  const len = Math.hypot(dx, dy) || 1;
  player.dashX = dx / len;
  player.dashY = dy / len;
  player.dashTimer = CFG.DASH_TIME;
  player.dashCooldown = CFG.DASH_COOLDOWN;
  player.invuln = Math.max(player.invuln, CFG.DASH_TIME + 0.1);
}

export function updateBolts(bolts, dt) {
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > CFG.W + 20 || b.y < CFG.HUD_H - 20 || b.y > CFG.H + 20) {
      bolts.splice(i, 1);
    }
  }
}

export function updateEels(eels, player, dt, darkBoost) {
  for (const eel of eels) {
    eel.wobble += dt * 2;
    if (eel.flash > 0) eel.flash -= dt;
    const dx = player.x - eel.x;
    const dy = player.y - eel.y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = eel.speed * darkBoost;

    if (eel.kind === 'darter') {
      eel.lungeTimer -= dt;
      if (eel.lunging > 0) {
        eel.lunging -= dt;
        eel.x += eel.lx * speed * 2.6 * dt;
        eel.y += eel.ly * speed * 2.6 * dt;
      } else if (eel.lungeTimer <= 0 && dist < 320) {
        eel.lunging = 0.35;
        eel.lx = dx / dist;
        eel.ly = dy / dist;
        eel.lungeTimer = 1.4 + Math.random();
        eel.flash = 0.3; // the flash is the tell: dodge now
      } else {
        eel.x += (dx / dist) * speed * 0.55 * dt + Math.cos(eel.wobble) * 14 * dt;
        eel.y += (dy / dist) * speed * 0.55 * dt + Math.sin(eel.wobble) * 14 * dt;
      }
    } else {
      // Wisps and brutes swim at you with a slow serpentine wobble.
      const wob = Math.sin(eel.wobble) * 0.35;
      const px = -dy / dist;
      const py = dx / dist;
      eel.x += ((dx / dist) + px * wob) * speed * dt;
      eel.y += ((dy / dist) + py * wob) * speed * dt;
    }
    eel.x = Math.max(-40, Math.min(CFG.W + 40, eel.x));
    eel.y = Math.max(CFG.HUD_H - 20, Math.min(CFG.H + 40, eel.y));
  }
}

export function updatePearls(pearls, dt) {
  for (let i = pearls.length - 1; i >= 0; i--) {
    const p = pearls[i];
    p.bob += dt * 2;
    p.life -= dt;
    if (p.life <= 0) pearls.splice(i, 1);
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 2.2 * dt;
    p.vy *= 1 - 2.2 * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

export function updatePopups(popups, dt) {
  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i];
    p.y -= 42 * dt;
    p.life -= dt;
    if (p.life <= 0) popups.splice(i, 1);
  }
}
