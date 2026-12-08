/** Ce que le joueur a écrit dans une case. */
export interface CellMarks {
  /** Grande lettre (ou symbole) au centre : certitude. */
  big?: string;
  /** Petites lettres au centre : suspects possibles sur cette case. */
  center: string[];
  /** Lettres dans les coins : cette case est une position possible du suspect. */
  corner: string[];
}

export type Mode = 'big' | 'center' | 'corner';

/** Grille de marques, indexée « ligne,colonne ». */
export type Marks = Record<string, CellMarks>;

export const SYMBOLS = ['✕', '●'] as const;

const empty = (): CellMarks => ({ center: [], corner: [] });
const isEmpty = (m: CellMarks) => !m.big && m.center.length === 0 && m.corner.length === 0;
const sortMarks = (a: string[]) => [...a].sort((x, y) => x.localeCompare(y));

/**
 * Écrit `value` dans les cases sélectionnées, selon le mode.
 * Si toutes les cases l'ont déjà, la valeur est retirée (bascule), comme dans les applis de sudoku.
 */
export function applyValue(marks: Marks, cells: string[], mode: Mode, value: string): Marks {
  const next: Marks = structuredClone(marks);
  const get = (k: string) => (next[k] ??= empty());
  if (mode === 'big') {
    const all = cells.every((k) => next[k]?.big === value);
    for (const k of cells) get(k).big = all ? undefined : value;
  } else {
    const all = cells.every((k) => next[k]?.[mode].includes(value));
    for (const k of cells) {
      const m = get(k);
      m[mode] = all ? m[mode].filter((v) => v !== value) : sortMarks([...new Set([...m[mode], value])]);
    }
  }
  return prune(next);
}

/** Efface : la grande lettre d'abord ; s'il n'y en a pas, les petites marques. */
export function clearCells(marks: Marks, cells: string[]): Marks {
  const next: Marks = structuredClone(marks);
  const hasBig = cells.some((k) => next[k]?.big);
  for (const k of cells) {
    const m = next[k];
    if (!m) continue;
    if (hasBig) m.big = undefined;
    else next[k] = empty();
  }
  return prune(next);
}

function prune(marks: Marks): Marks {
  for (const k of Object.keys(marks)) if (isEmpty(marks[k])) delete marks[k];
  return marks;
}
