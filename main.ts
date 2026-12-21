// THE LONG MIRROR v9 — entrypoint for the make.fun horror bounty grader.
// Your torch can't show her. It shows the hole she leaves.
//
// The grader runs this program with MAKEFUN_OUTPUT_DIR pointing at a fresh
// output directory. Our job is to mirror the playable game and its four
// screenshots into that directory, then write the canonical dossier.json
// exactly the way the scorer rebuilds it, using the vendored builder.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the horror gate scores with. Only text_max_bytes shapes the
// dossier bytes; the rest make this program refuse exactly where the
// scorer would, so a local pass means a grader pass.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function mirrorTree(name: string): void {
  const src = join(here, name);
  const dst = join(outDir, name);
  if (!existsSync(src)) {
    throw new Error(`missing ${name}/ beside main.ts — the entry is incomplete`);
  }
  mkdirSync(dst, { recursive: true });
  cpSync(src, dst, { recursive: true });
}

function clearOutput(): void {
  // /output itself is a mount point in the grader, so never remove the
  // directory — only what a previous run left inside it.
  mkdirSync(outDir, { recursive: true });
  for (const entry of readdirSync(outDir)) {
    rmSync(join(outDir, entry), { recursive: true, force: true });
  }
}

function main(): void {
  clearOutput();
  mirrorTree('game');
  mirrorTree('screenshots');

  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);

  const shots = readdirSync(join(outDir, 'screenshots')).sort();
  console.log(`THE LONG MIRROR v9: game mirrored, ${shots.length} screenshots (${shots.join(', ')})`);
  console.log(`dossier.json written: ${Buffer.byteLength(dossier)} bytes`);
}

main();
