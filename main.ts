// MOONFERRY hand-in entry point.
//
// The playable game lives in game/ as static files and its renders in
// screenshots/. Running this file assembles the submission directory the
// make.fun gate scores: it copies those two trees into the output directory
// and writes dossier.json beside them, built by the vendored library from
// exactly the copied files so the dossier always describes what was handed
// in. The output directory comes from MAKEFUN_OUTPUT_DIR when set (local
// runs, e.g. `MAKEFUN_OUTPUT_DIR=out node main.ts`) and defaults to /output,
// where the scorer mounts its collection directory.
//
// The caps below are the bounty's gate caps. Only text_max_bytes shapes the
// dossier bytes; the screenshot and game-tree caps only refuse an entry that
// is past them, which is what we want locally too: fail here, not at scoring.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

mkdirSync(outputDir, { recursive: true });

// Refresh the two handed-in trees from scratch so a re-run never leaves stale
// files from an earlier build in the submission. When the output directory is
// the repository itself there is nothing to copy: the trees are already home.
if (outputDir !== repoRoot) {
  for (const tree of ['game', 'screenshots']) {
    const destination = join(outputDir, tree);
    rmSync(destination, { recursive: true, force: true });
    cpSync(join(repoRoot, tree), destination, { recursive: true });
  }
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});

writeFileSync(join(outputDir, 'dossier.json'), dossier);
