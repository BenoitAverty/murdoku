// Vérifie un ou plusieurs fichiers de puzzles : node scripts/validate.ts fichier.json [...]
import { readFileSync } from 'node:fs';
import { validateFile, murderer } from '../src/validate.ts';
import type { PuzzleFile } from '../src/model.ts';

let failed = false;
for (const path of process.argv.slice(2)) {
  const file = JSON.parse(readFileSync(path, 'utf8')) as PuzzleFile;
  const errors = validateFile(file);
  if (errors.length) {
    failed = true;
    console.error(`✗ ${path}`);
    for (const e of errors) console.error(`  - ${e}`);
  } else {
    console.log(`✓ ${path} (${file.puzzles.length} puzzles)`);
    for (const p of file.puzzles) {
      const m = murderer(p);
      if (m) console.log(`  ${p.id} : meurtrier ${p.suspects.find((s) => s.id === m)?.name}`);
    }
  }
}
process.exit(failed ? 1 : 0);
