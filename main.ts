// Entry point: copies the playable game + screenshots to the output
// directory and writes the make.fun dossier describing them.
// Run with Node 22 (native TypeScript):  node main.ts
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(here, {
  text_max_bytes: 1024 * 1024,
  screenshots: { max: 8, max_bytes: 240 * 1024 },
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`Paper Leviathan: game/, screenshots/ and dossier.json (${dossier.length} bytes) written to ${out}`);
