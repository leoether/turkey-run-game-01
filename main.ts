// Pardon Dash: the hand-in program for the make.fun turkey-run-game-01 bounty (Node 22,
// standard library only). The game itself is the game/ folder beside this file: plain static
// files a desktop browser plays offline. This program copies game/ and screenshots/ into the
// output directory and writes dossier.json there with buildDossier from the vendored make.fun
// library, byte for byte the way the bounty gate rebuilds it.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play the game locally with: node serve.ts  (then open http://localhost:8080)

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's own caps, passed to the dossier builder so the bytes written here are the bytes
// the gate expects: at most 4 screenshots of 256 KiB each, at most 993 files and 48 MiB in
// game/, no game/ path over 1000 bytes, and the source text capped at 160 KiB.
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);

// A one-line hand-in summary on stdout: what a run produced, so a bare run in a log shows
// the entry is whole (game files, screenshots, dossier bytes) without opening it.
function countFiles(dir) {
  let count = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    count += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return count;
}
const gameFiles = countFiles(join(out, 'game'));
const shotFiles = readdirSync(join(out, 'screenshots')).length;
const dossierBytes = statSync(join(out, 'dossier.json')).size;
console.log(`Pardon Dash handed in: ${gameFiles} game files, ${shotFiles} screenshots, dossier.json ${dossierBytes} bytes.`);
