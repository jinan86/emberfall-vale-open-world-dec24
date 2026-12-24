// Emberfall Vale — hand-in program. Copies the static game and its
// screenshots to the output directory and writes the dossier the judges
// read, using the kit's own buildDossier so the bytes match the scorer's.

import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(outputDir, { recursive: true });

// Start from a clean slate so repeated runs are byte-identical and no stale
// file from an earlier hand-in can linger in the output.
for (const name of ["game", "screenshots", "dossier.json"]) {
  rmSync(join(outputDir, name), { recursive: true, force: true });
}

cpSync(join(here, "game"), join(outputDir, "game"), { recursive: true });
cpSync(join(here, "screenshots"), join(outputDir, "screenshots"), { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log(`Emberfall Vale handed in: dossier.json is ${dossier.length} bytes.`);
