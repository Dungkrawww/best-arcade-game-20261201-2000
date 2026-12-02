// Abyssal Lantern — tuning constants and palette.
// One rule, learned in ten seconds: shoot the gloom, gather the pearls,
// keep your lantern lit. Everything below tunes that loop.

export const CFG = {
  // Logical playfield (canvas is fixed to this size, CSS scales it).
  W: 1280,
  H: 720,
  HUD_H: 64,

  // Player (Luma, the little lantern-fish).
  PLAYER_RADIUS: 14,
  PLAYER_SPEED: 270,
  PLAYER_FIRE_RATE: 7, // bolts per second while firing
  BOLT_SPEED: 560,
  BOLT_RADIUS: 5,
  BOLT_DAMAGE: 1,
  DASH_SPEED: 950,
  DASH_TIME: 0.18,
  DASH_COOLDOWN: 1.2,
  DASH_LIGHT_COST: 12,
  INVULN_TIME: 1.6,

  // Light: the lantern drains, pearls refill it. At zero the dark hunts you.
  LIGHT_MAX: 100,
  LIGHT_DRAIN: 1.4, // per second
  LIGHT_PER_PEARL: 7,
  LIGHT_PER_RISK_PEARL: 12,
  LIGHT_PER_KILL: 3,
  DARK_GRACE: 5, // seconds at zero light before the dark takes you
  DARK_EEL_SPEED: 1.35, // eel speed multiplier while the light is out

  // Pearls.
  PEARL_RADIUS: 9,
  RISK_PEARL_RADIUS: 11,
  PEARL_SCORE: 10,
  RISK_PEARL_SCORE: 30,
  PEARL_TRICKLE: 1.1, // seconds between ambient pearl spawns
  PEARL_MAX: 9,

  // Scoring pays for risk.
  EEL_SCORE: 25,
  DASH_KILL_SCORE: 50,
  WAVE_CLEAR_BONUS: 100,
  COMBO_WINDOW: 2.5, // seconds to keep the chain alive
  COMBO_MAX: 8,

  // Lives.
  LIVES_START: 3,

  // Waves: each wave spawns more eels, faster, and unlocks new kinds.
  // count = base + perWave * (wave - 1); interval shrinks toward a floor.
  WAVE_BASE_COUNT: 6,
  WAVE_PER_WAVE: 2,
  WAVE_SPAWN_START: 1.5,
  WAVE_SPAWN_FLOOR: 0.45,
  DARTER_MIN_WAVE: 3,
  BRUTE_MIN_WAVE: 5,
  INTERMISSION: 2.5, // breather between waves, in seconds

  // Palette: deep teal abyss, cyan hero, magenta/gold threats and treasure.
  COLORS: {
    abyssTop: '#06222e',
    abyssBottom: '#02090f',
    reef: '#0a2e3d',
    player: '#7df9ff',
    playerCore: '#eaffff',
    bolt: '#b8fbff',
    pearl: '#ffd76a',
    riskPearl: '#ff9d2e',
    wisp: '#ff4d6d',
    darter: '#c86bff',
    brute: '#ff5c39',
    particle: '#9be8ff',
    text: '#eafcff',
    textDim: '#7fb8c4',
    danger: '#ff5c6c',
  },
};

// Eel kinds, unlocked as waves climb. Speeds grow a little every wave.
export function eelKindFor(wave, roll) {
  if (wave >= CFG.BRUTE_MIN_WAVE && roll < 0.16) return 'brute';
  if (wave >= CFG.DARTER_MIN_WAVE && roll < 0.42) return 'darter';
  return 'wisp';
}

export function eelStats(kind, wave) {
  const grow = 1 + (wave - 1) * 0.05;
  if (kind === 'brute') return { radius: 26, speed: 52 * grow, hp: 3, score: 60 };
  if (kind === 'darter') return { radius: 12, speed: 150 * grow, hp: 1, score: 40 };
  return { radius: 16, speed: 62 * grow, hp: 1, score: CFG.EEL_SCORE };
}

// How many eels a wave throws at you, and how fast they arrive.
export function wavePlan(wave) {
  const count = CFG.WAVE_BASE_COUNT + CFG.WAVE_PER_WAVE * (wave - 1);
  const interval = Math.max(
    CFG.WAVE_SPAWN_FLOOR,
    CFG.WAVE_SPAWN_START - (wave - 1) * 0.12,
  );
  return { count, interval };
}
