// Abyssal Lantern — everything the eye sees: the reef, the glow sprites,
// the HUD (score on top, lantern lives in a corner, wave number, light
// meter) and the title, pause and game-over screens. All art is drawn in
// code; the game ships no image files.

import { CFG } from './config.js';

const C = CFG.COLORS;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glowCircle(ctx, x, y, radius, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawLanternIcon(ctx, x, y, size, lit) {
  // A little lamp: the lives counter is a row of these.
  ctx.save();
  ctx.translate(x, y);
  if (lit) {
    glowCircle(ctx, 0, 0, size * 1.6, C.player, 0.55);
    ctx.fillStyle = C.playerCore;
  } else {
    ctx.fillStyle = '#274b57';
  }
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = lit ? C.player : '#274b57';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.85, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.restore();
}

export function drawBackground(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, CFG.H);
  g.addColorStop(0, C.abyssTop);
  g.addColorStop(1, C.abyssBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CFG.W, CFG.H);

  // Slow-drifting reef silhouettes and rising bubbles for depth.
  ctx.fillStyle = C.reef;
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 317 + time * 6) % (CFG.W + 240)) - 120;
    const by = CFG.H - 40 - i * 12;
    ctx.beginPath();
    ctx.moveTo(bx - 90, CFG.H);
    ctx.quadraticCurveTo(bx, by - 120 - (i % 3) * 30, bx + 90, CFG.H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(155, 232, 255, 0.10)';
  for (let i = 0; i < 14; i++) {
    const bx = (i * 173 + 60) % CFG.W;
    const by = CFG.H - ((time * (12 + (i % 4) * 6) + i * 97) % (CFG.H + 40));
    ctx.beginPath();
    ctx.arc(bx, by, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawPearl(ctx, pearl, time) {
  const bob = Math.sin(pearl.bob) * 3;
  const color = pearl.risk ? C.riskPearl : C.pearl;
  glowCircle(ctx, pearl.x, pearl.y + bob, pearl.radius * 3.2, color, pearl.risk ? 0.7 : 0.45);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(pearl.x, pearl.y + bob, pearl.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(pearl.x - 3, pearl.y + bob - 3, pearl.radius * 0.35, 0, Math.PI * 2);
  ctx.fill();
  if (pearl.risk) {
    // The gold ring says "worth more, closer to teeth".
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 6);
    ctx.beginPath();
    ctx.arc(pearl.x, pearl.y + bob, pearl.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

export function drawEel(ctx, eel, time) {
  const color = eel.kind === 'brute' ? C.brute : eel.kind === 'darter' ? C.darter : C.wisp;
  const flashing = eel.flash > 0 && Math.floor(time * 14) % 2 === 0;
  const body = flashing ? '#ffffff' : color;
  glowCircle(ctx, eel.x, eel.y, eel.radius * 2.6, color, 0.5);

  // Serpent body: three trailing segments behind the head.
  ctx.strokeStyle = body;
  ctx.lineWidth = eel.radius * 0.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const tail = 26;
  ctx.moveTo(eel.x, eel.y);
  const wob = Math.sin(eel.wobble) * 8;
  ctx.quadraticCurveTo(eel.x - wob, eel.y + tail * 0.5, eel.x + wob * 0.5, eel.y + tail);
  ctx.stroke();

  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(eel.x, eel.y, eel.radius * 0.8, 0, Math.PI * 2);
  ctx.fill();

  // Eyes: white with a dark pupil, always facing the player.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(eel.x - eel.radius * 0.3, eel.y - eel.radius * 0.25, 3.4, 0, Math.PI * 2);
  ctx.arc(eel.x + eel.radius * 0.3, eel.y - eel.radius * 0.25, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#08131a';
  ctx.beginPath();
  ctx.arc(eel.x - eel.radius * 0.3, eel.y - eel.radius * 0.25, 1.7, 0, Math.PI * 2);
  ctx.arc(eel.x + eel.radius * 0.3, eel.y - eel.radius * 0.25, 1.7, 0, Math.PI * 2);
  ctx.fill();

  if (eel.maxHp > 1) {
    // Brutes show their remaining armour as a bar.
    const w = eel.radius * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(eel.x - w / 2, eel.y - eel.radius - 12, w, 5);
    ctx.fillStyle = color;
    ctx.fillRect(eel.x - w / 2, eel.y - eel.radius - 12, (w * eel.hp) / eel.maxHp, 5);
  }
}

export function drawPlayer(ctx, player, time) {
  const bob = Math.sin(player.bobPhase) * 2;
  const blink = player.invuln > 0 && Math.floor(time * 16) % 2 === 0;
  ctx.save();
  ctx.translate(player.x, player.y + bob);
  if (!blink) {
    glowCircle(ctx, 0, 0, 64, C.player, 0.5);
    // Lantern-fish body, nose pointing at the aim.
    ctx.rotate(player.aim);
    ctx.fillStyle = C.player;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.playerCore;
    ctx.beginPath();
    ctx.ellipse(4, 0, 10, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tail fin.
    ctx.fillStyle = C.player;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-24, -8);
    ctx.lineTo(-24, 8);
    ctx.closePath();
    ctx.fill();
    // The lamp on its stalk: the light you are protecting.
    ctx.strokeStyle = C.player;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(2, -8);
    ctx.quadraticCurveTo(8, -18, 14, -16);
    ctx.stroke();
    glowCircle(ctx, 15, -16, 12, C.pearl, 0.9);
    ctx.fillStyle = C.pearl;
    ctx.beginPath();
    ctx.arc(15, -16, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#08131a';
    ctx.beginPath();
    ctx.arc(8, -3, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawBolt(ctx, bolt) {
  glowCircle(ctx, bolt.x, bolt.y, 16, C.bolt, 0.6);
  ctx.strokeStyle = C.bolt;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bolt.x - bolt.vx * 0.02, bolt.y - bolt.vy * 0.02);
  ctx.lineTo(bolt.x, bolt.y);
  ctx.stroke();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawPopups(ctx, popups) {
  ctx.textAlign = 'center';
  for (const p of popups) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

// --- HUD: score on top, lives in a corner, wave number, light meter ---
export function drawHUD(ctx, game) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Lives: lantern icons, top-left.
  ctx.fillStyle = C.textDim;
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText('LANTERNS', 24, 30);
  for (let i = 0; i < CFG.LIVES_START; i++) {
    drawLanternIcon(ctx, 40 + i * 30, 48, 11, i < game.lives);
  }

  // Score: big, dead center on top.
  ctx.textAlign = 'center';
  ctx.fillStyle = C.textDim;
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText('SCORE', CFG.W / 2, 26);
  ctx.fillStyle = C.text;
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.fillText(String(game.score).padStart(6, '0'), CFG.W / 2, 58);

  // Combo, when the chain is hot.
  if (game.combo > 1) {
    ctx.fillStyle = C.riskPearl;
    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    ctx.fillText(`COMBO x${game.combo}`, CFG.W / 2, 82);
  }

  // Light meter under the score.
  const lw = 180;
  const lx = CFG.W / 2 - lw / 2;
  const ly = 90;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, lx, ly, lw, 8, 4);
  ctx.fill();
  const lightFrac = game.light / CFG.LIGHT_MAX;
  ctx.fillStyle = lightFrac > 0.35 ? C.pearl : C.danger;
  if (lightFrac > 0) {
    roundRect(ctx, lx, ly, lw * lightFrac, 8, 4);
    ctx.fill();
  }
  ctx.fillStyle = C.textDim;
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.fillText('LIGHT', CFG.W / 2, ly + 22);

  // Wave number, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = C.textDim;
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText('WAVE', CFG.W - 24, 30);
  ctx.fillStyle = C.text;
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.fillText(String(game.wave), CFG.W - 24, 58);

  // Controls hint, bottom-left, small and dim.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(127, 184, 196, 0.75)';
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillText('WASD move  ·  mouse aim  ·  hold click / Space to shoot  ·  Shift dash  ·  P pause  ·  M mute', 24, CFG.H - 16);

  // The dark closing in: a vignette that tightens as the light dies.
  if (game.light < 30) {
    const closing = 1 - game.light / 30;
    const g = ctx.createRadialGradient(CFG.W / 2, CFG.H / 2, 220, CFG.W / 2, CFG.H / 2, 620);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${0.55 * closing})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    if (game.light <= 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = C.danger;
      ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
      ctx.fillText('THE DARK IS HERE — GRAB A PEARL!', CFG.W / 2, 130);
    }
  }
}

function overlayPanel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(2, 12, 18, 0.72)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = 'bold 54px "Trebuchet MS", sans-serif';
  ctx.fillText(title, CFG.W / 2, 250);
  ctx.fillStyle = C.text;
  ctx.font = '20px "Trebuchet MS", sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, CFG.W / 2, 300 + i * 32);
  });
}

export function drawTitle(ctx, game) {
  overlayPanel(ctx, 'ABYSSAL LANTERN', [
    'You are Luma, a little lantern-fish in a hungry dark.',
    'Shoot the gloom-eels. Gather pearls. Keep your light alive.',
    'Gold pearls near eels pay triple — if you dare.',
    '',
    'WASD / arrows to swim  ·  mouse to aim  ·  hold click or Space to shoot',
    'Shift to dash through an eel (costs light)  ·  R to restart  ·  P to pause',
    '',
    'Click or press Enter to dive in',
  ], C.player);
}

export function drawPaused(ctx) {
  overlayPanel(ctx, 'PAUSED', ['Press P to keep swimming', 'R restarts the dive'], C.textDim);
}

export function drawGameOver(ctx, game) {
  const best = Math.max(game.best, game.score);
  overlayPanel(ctx, game.deathReason || 'THE DARK TOOK YOU', [
    `FINAL SCORE   ${game.score.toLocaleString('en-US')}`,
    `BEST THIS DIVE   ${best.toLocaleString('en-US')}`,
    `YOU REACHED WAVE ${game.wave}`,
    '',
    'Press R or Enter to dive again',
  ], C.danger);
}

export function drawWaveBanner(ctx, game, time) {
  if (game.bannerTimer <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, game.bannerTimer);
  ctx.textAlign = 'center';
  ctx.fillStyle = C.text;
  ctx.font = 'bold 44px "Trebuchet MS", sans-serif';
  ctx.fillText(`WAVE ${game.wave}`, CFG.W / 2, CFG.H / 2 - 60);
  ctx.restore();
}
