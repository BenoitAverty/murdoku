import type { Marks } from './marks.ts';

export interface Progress {
  marks: Marks;
  /** Ids des cartes suspects marquées comme « utilisées ». */
  usedClues: string[];
  /** Réponse validée, si le joueur a trouvé. */
  solved?: string;
}

const key = (id: string) => `murdoku.progress.${id}`;

export function loadProgress(id: string): Progress {
  try {
    const p = JSON.parse(localStorage.getItem(key(id)) ?? 'null') as Progress | null;
    if (p) return { marks: p.marks ?? {}, usedClues: p.usedClues ?? [], solved: p.solved };
  } catch {
    /* progression illisible : on repart de zéro */
  }
  return { marks: {}, usedClues: [] };
}

export function saveProgress(id: string, p: Progress) {
  localStorage.setItem(key(id), JSON.stringify(p));
}

export function clearProgress(id: string) {
  localStorage.removeItem(key(id));
}

export function hasProgress(id: string): boolean {
  return localStorage.getItem(key(id)) !== null;
}
