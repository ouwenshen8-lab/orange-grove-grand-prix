// Orange Grove Grand Prix — hand-in program.
//
// Copies the static game and its screenshots to the output directory the
// grader provides (MAKEFUN_OUTPUT_DIR locally, /output when graded), then
// writes dossier.json with the vendored make.fun library. The checks below
// fail loudly with a readable message instead of handing in a broken entry:
// the game page must exist, and the screenshot set must be the 3-4 images
// the kart bounty asks for, cover first by name.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const gameDir = join(root, 'game');
const shotsDir = join(root, 'screenshots');

function requireFile(path: string, what: string): void {
  if (!existsSync(path) || !statSync(path).isFile()) {
    throw new Error(`missing ${what}: ${path}`);
  }
}

function screenshotNames(): string[] {
  if (!existsSync(shotsDir)) return [];
  return readdirSync(shotsDir)
    .filter((name) => ['.jpg', '.jpeg', '.png'].includes(extname(name).toLowerCase()))
    .sort();
}

requireFile(join(gameDir, 'index.html'), 'the game page game/index.html');
const shots = screenshotNames();
if (shots.length < 3 || shots.length > 4) {
  throw new Error(`expected 3-4 screenshots, found ${shots.length}: ${shots.join(', ')}`);
}
for (const name of shots) {
  const size = statSync(join(shotsDir, name)).size;
  if (size > 262_144) throw new Error(`screenshot ${name} is ${size} bytes, over the 256 KiB cap`);
}

mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log(`Orange Grove Grand Prix handed in: game/ + ${shots.length} screenshots (${shots.join(', ')})`);
console.log(`dossier.json written to ${out}`);
