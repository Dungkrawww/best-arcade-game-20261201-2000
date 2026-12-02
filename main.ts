// Abyssal Lantern — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ into the output
// directory and writes /output/dossier.json with the vendored make.fun
// library, exactly the summary the judge reads.
//
// Local check, outside the grader's container:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

// The scorer's caps: text is capped at 160 KiB, at most 4 screenshots of
// 256 KiB each, game/ at most 993 files and 48 MiB with no path over
// 1000 bytes, and index.html at most 1 MiB.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function countTree(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) {
        files += 1;
        bytes += statSync(path).size;
      }
    }
  }
  return { files, bytes };
}

// A quick pre-flight in plain words, before buildDossier stops at its
// first refusal: missing index.html, too many screenshots, or a game/
// that is already over the file or byte caps.
function preflight(): string[] {
  const problems: string[] = [];
  const index = join(ROOT, 'game', 'index.html');
  if (!existsSync(index)) problems.push('game/index.html is missing');
  else if (statSync(index).size > INDEX_HTML_MAX_BYTES) problems.push('game/index.html is over 1 MiB');
  const game = countTree(join(ROOT, 'game'));
  if (game.files > 993) problems.push(`game/ holds ${game.files} files (max 993)`);
  if (game.bytes > 50331648) problems.push(`game/ is ${game.bytes} bytes (max 48 MiB)`);
  const shotsDir = join(ROOT, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.'));
    if (shots.length < 3) problems.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
    if (shots.length > DOSSIER_MAX_IMAGES) problems.push(`screenshots/ holds ${shots.length} images (max 4)`);
    for (const name of shots) {
      if (statSync(join(shotsDir, name)).size > DOSSIER_MAX_BYTES) {
        problems.push(`screenshots/${name} is over 256 KiB`);
      }
    }
  }
  return problems;
}

const problems = preflight();
if (problems.length > 0) {
  for (const problem of problems) console.error(`main.ts: ${problem}`);
  process.exitCode = 1;
} else {
  mkdirSync(OUT, { recursive: true });
  cpSync(join(ROOT, 'game'), join(OUT, 'game'), { recursive: true });
  mkdirSync(join(OUT, 'screenshots'), { recursive: true });
  if (existsSync(join(ROOT, 'screenshots'))) {
    cpSync(join(ROOT, 'screenshots'), join(OUT, 'screenshots'), { recursive: true });
  }
  try {
    writeFileSync(join(OUT, 'dossier.json'), buildDossier(OUT, CAPS));
    console.log(`main.ts: wrote ${join(OUT, 'dossier.json')}`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      console.error(`(game/ paths are capped at ${GAME_PATH_MAX_BYTES} bytes; see the kit's gate rules)`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}
