// main.ts — entrypoint for the make.fun submission.
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json with buildDossier from vendor/makefun-game.ts.
// Node 22+ standard library only; no network, no dependencies.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Pre-flight: fail fast with a clear message instead of a cryptic
// buildDossier error when a deliverable is missing.
if (!existsSync(join(repoRoot, "game", "index.html"))) {
  throw new Error("main.ts: game/index.html is missing");
}
const shots = readdirSync(join(repoRoot, "screenshots")).filter((n) => !n.startsWith("."));
if (shots.length < 3 || shots.length > 4) {
  throw new Error(`main.ts: screenshots/ holds ${shots.length} files, need 3 or 4`);
}

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

rmSync(outputDir, { recursive: true, force: true });
mkdirSync(join(outputDir, "game"), { recursive: true });
mkdirSync(join(outputDir, "screenshots"), { recursive: true });

cpSync(join(repoRoot, "game"), join(outputDir, "game"), { recursive: true });
cpSync(join(repoRoot, "screenshots"), join(outputDir, "screenshots"), { recursive: true });

const dossier = buildDossier(repoRoot, caps);
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log(`wrote ${outputDir}/dossier.json (${dossier.length} bytes)`);
console.log(`game/: ${readdirSync(join(outputDir, "game", "src")).length} src files, screenshots/: ${shots.join(", ")}`);
