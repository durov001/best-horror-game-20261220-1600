// HOLELIGHT — grader entrypoint.
// Thesis: you can't see it; you see the hole it leaves in your light.
//
// The scorer runs this file with MAKEFUN_OUTPUT_DIR set to a fresh
// directory. We copy the playable game and the four screenshots into
// that directory, then emit the canonical dossier.json through the
// vendored builder so the judge receives exactly what we verified.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Gate caps for this bounty. text_max_bytes shapes the dossier; the
// screenshot cap is why every frame is kept under 262144 bytes.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function copyInto(name: string): void {
  const from = join(root, name);
  if (!existsSync(from)) {
    throw new Error(`HOLELIGHT entry is missing ${name}/ beside main.ts`);
  }
  const to = join(out, name);
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

function emptyOutput(): void {
  // /output is a mount point under the grader: clear its contents,
  // never the directory itself.
  mkdirSync(out, { recursive: true });
  for (const name of readdirSync(out)) {
    rmSync(join(out, name), { recursive: true, force: true });
  }
}

function run(): void {
  emptyOutput();
  copyInto('game');
  copyInto('screenshots');
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = readdirSync(join(out, 'screenshots')).sort();
  console.log(`HOLELIGHT: mirrored game + ${shots.length} screenshots (${shots.join(', ')})`);
  console.log(`dossier.json: ${Buffer.byteLength(dossier)} bytes`);
}

run();
