import type { Puzzle, PuzzleFile } from './model.ts';
import { validateFile } from './validate.ts';
import demo from './puzzles/demo.json';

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

/** Ajoute (ou remplace, à nom égal) un fichier de puzzles. Renvoie les erreurs éventuelles. */
export function addFile(name: string, text: string): string[] {
  let file: PuzzleFile;
  try {
    file = JSON.parse(text) as PuzzleFile;
  } catch {
    return ['Ce fichier n\'est pas du JSON valide.'];
  }
  const errors = validateFile(file);
  if (errors.length) return errors;
  save([...loadedFiles().filter((f) => f.name !== name), { name, file }]);
  return [];
}

export function removeFile(name: string) {
  save(loadedFiles().filter((f) => f.name !== name));
}

export const demoFile = demo as unknown as PuzzleFile;

export function allPuzzles(): Puzzle[] {
  return [...demoFile.puzzles, ...loadedFiles().flatMap((f) => f.file.puzzles)];
}
