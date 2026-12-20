// THE LONG MIRROR — night porter E. Vane carries a full-length brass
// mirror down a hotel corridor that is, by every honest look, empty.
// She is only in the glass: her face at his shoulder in the fogged
// reflection, her breath condensing on the inside of the pane. Keep
// watching and she holds at 21 m while the crack climbs 6% a room
// toward the night the glass gives and she steps out. Turn and run
// and 1.5 blind seconds let her close 18 m, her handprint fogging
// onto your side of the mirror. This hand-in is the register desk:
// it checks the four approved frames, mirrors the game and the
// screenshots into the grader output, and seals them into the
// canonical dossier so the judge sees the corridor exactly as
// Vane saw it — empty, except in the glass.

import { buildDossier } from './vendor/makefun-game.ts';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const SHOTS = ['1-cover.jpg', '2-held.jpg', '3-register.jpg', '4-grade.jpg'];
const SHOT_LIMIT = 262144;
const DOSSIER_MINIMUM = 250000; // four fogged frames seal well past this

function refuse(reason: string): never {
  throw new Error('longmirror hand-in refused: ' + reason);
}

const indexPage = path.join(root, 'game', 'index.html');
if (!fs.existsSync(indexPage)) refuse('game/index.html is not in the repo');
const indexBytes = fs.statSync(indexPage).size;
if (indexBytes < 30000) refuse('game/index.html is only ' + indexBytes + ' bytes');
if (!fs.existsSync(path.join(root, 'game', 'vendor', 'three.min.js'))) {
  refuse('vendored three.min.js is missing, the corridor would stay black');
}

const shotDir = path.join(root, 'screenshots');
const present = fs.readdirSync(shotDir).filter((n) => n.endsWith('.jpg')).sort();
if (present.join('|') !== SHOTS.join('|')) {
  refuse('expected shots ' + SHOTS.join(', ') + ' but found ' + present.join(', '));
}
const shotSizes = SHOTS.map((name) => {
  const bytes = fs.statSync(path.join(shotDir, name)).size;
  if (bytes <= 0 || bytes > SHOT_LIMIT) refuse(name + ' weighs ' + bytes + ' bytes');
  return bytes;
});

// The grader output may be a mount: clear its contents one entry at a
// time and never remove the directory itself.
fs.mkdirSync(destination, { recursive: true });
for (const entry of fs.readdirSync(destination)) {
  fs.rmSync(path.join(destination, entry), { recursive: true, force: true });
}
fs.cpSync(path.join(root, 'game'), path.join(destination, 'game'), { recursive: true });
fs.cpSync(shotDir, path.join(destination, 'screenshots'), { recursive: true });

const sealed = buildDossier(destination, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: SHOT_LIMIT },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
if (sealed.byteLength < DOSSIER_MINIMUM) {
  refuse('dossier sealed at only ' + sealed.byteLength + ' bytes; frames missing');
}
const dossierText = new TextDecoder().decode(sealed);
if (!dossierText.includes('makefun/dossier/v1')) refuse('dossier schema marker absent');
const parsedDossier = JSON.parse(dossierText) as {
  images?: Array<{ base64?: string }>;
};
const embeddedCount = (parsedDossier.images ?? []).filter(
  (img) => (img.base64 ?? '').length > 1000,
).length;
if (embeddedCount !== SHOTS.length) {
  refuse('dossier embeds ' + embeddedCount + ' frames, expected ' + SHOTS.length);
}

fs.writeFileSync(path.join(destination, 'dossier.json'), sealed);
console.log(
  'longmirror: dossier ' + sealed.byteLength + ' bytes, ' + embeddedCount +
    ' frames embedded, shots ' + shotSizes.join('+') + ', game ' +
    indexBytes + ' bytes, written to ' + destination,
);
