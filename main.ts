// STARLIGHT TACK — hand-in program (Node 22, standard library only).
//
// The game itself is the static site in game/ (index.html plus its ES modules, no build step,
// no network). This program copies game/ and screenshots/ from beside this file into the
// output directory and writes dossier.json there with the vendored make.fun library, so the
// judge reads exactly the files the repository holds. Run it locally the same way the grader
// does:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The voyage constant below is printed on every run: it names the chart this entry sails.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const VOYAGE_CHART = 'the Pale Reach — 24 systems, 58 worlds, 12 lost shards';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

console.log(`main.ts: handing in STARLIGHT TACK, a survey of ${VOYAGE_CHART}.`);

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's own caps: the dossier text is capped, screenshots are at most 4 files of at most
// 256 KiB, and game/ holds at most 993 entries, 48 MiB in all, no path over 1,000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
