// Hand-in program for Nightfall Harvest Guard (Node 22, standard library
// only). It copies this repository's game/ and screenshots/ folders into the
// output directory the grader provides (MAKEFUN_OUTPUT_DIR locally, /output
// in the sandbox) and writes dossier.json there using the kit's vendored
// buildDossier, so the judge reads exactly the game that ships here.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

// Resolve everything from this file's own location: the sandbox may run us
// from any working directory, and the repository layout never changes.
const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces; passing them here means a local run refuses
// the same oversized entry the gate would refuse, before anything is sent.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
console.log('Nightfall Harvest Guard ready: game/, screenshots/ and dossier.json written to ' + outputDir);
