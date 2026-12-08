import type { Puzzle, PuzzleFile } from './model.ts';
import { validateFile } from './validate.ts';

const STORAGE_KEY = 'murdoku.files';

export interface LoadedFile {
  name: string;
  file: PuzzleFile;
}

/** Fichiers chargés par le joueur, gardés dans ce navigateur uniquement. */
export function loadedFiles(): LoadedFile[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as LoadedFile[];
  } catch {
    return [];
  }
}

function save(files: LoadedFile[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
}

/**
 * Ajoute (ou remplace, à nom égal) un fichier de puzzles. Sans nom (contenu collé), le titre du
 * fichier sert de nom.
 */
export function addFile(name: string | undefined, text: string): { errors: string[]; count: number } {
  let file: PuzzleFile;
  try {
    file = JSON.parse(text) as PuzzleFile;
  } catch {
    return { errors: ['Ce n\'est pas du JSON valide.'], count: 0 };
  }
  if (!file || !Array.isArray(file.puzzles)) return { errors: ['Il manque la liste « puzzles ».'], count: 0 };
  let errors: string[];
  try {
    errors = validateFile(file);
  } catch (e) {
    errors = [`Fichier mal formé : ${(e as Error).message}`];
  }
  if (errors.length) return { errors, count: 0 };
  const key = name ?? file.title ?? 'Puzzles collés';
  save([...loadedFiles().filter((f) => f.name !== key), { name: key, file }]);
  return { errors: [], count: file.puzzles.length };
}

export function removeFile(name: string) {
  save(loadedFiles().filter((f) => f.name !== name));
}

/** Recueils intégrés à l'appli : tous les fichiers de src/puzzles/, démo en premier. */
export const builtinFiles: PuzzleFile[] = Object.entries(
  import.meta.glob<PuzzleFile>('./puzzles/*.json', { eager: true, import: 'default' }),
)
  .sort(([a], [b]) => (a.includes('demo') ? -1 : b.includes('demo') ? 1 : a.localeCompare(b)))
  .map(([, f]) => f);

const builtinIds = new Set(builtinFiles.flatMap((f) => f.puzzles.map((p) => p.id)));

/** Puzzles d'un fichier chargé, sans ceux déjà intégrés à l'appli. */
export const extraPuzzles = (f: PuzzleFile) => f.puzzles.filter((p) => !builtinIds.has(p.id));

export function allPuzzles(): Puzzle[] {
  return [...builtinFiles.flatMap((f) => f.puzzles), ...loadedFiles().flatMap((f) => extraPuzzles(f.file))];
}
