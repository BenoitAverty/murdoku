import { OCCUPIABLE, VOID, type Cell, type Puzzle, type PuzzleFile } from './model.ts';

const key = ([r, c]: Cell) => `${r},${c}`;

/** Vérifie la cohérence d'un puzzle. Renvoie la liste des erreurs (vide si tout va bien). */
export function validatePuzzle(p: Puzzle): string[] {
  const errors: string[] = [];
  const err = (m: string) => errors.push(`${p.id} : ${m}`);
  const rows = p.layout.length;
  const cols = [...(p.layout[0] ?? '')].length;
  const n = Math.min(rows, cols);

  if (n < 3) err('grille trop petite');
  p.layout.forEach((row, r) => {
    if ([...row].length !== cols) err(`ligne ${r} : ${[...row].length} cases au lieu de ${cols}`);
    for (const ch of row) if (ch !== VOID && !p.rooms[ch]) err(`ligne ${r} : pièce « ${ch} » inconnue`);
  });
  const roomAt = ([r, c]: Cell) => [...p.layout[r]][c];
  const inGrid = ([r, c]: Cell) => r >= 0 && c >= 0 && r < rows && c < cols && roomAt([r, c]) !== VOID;

  // Chaque pièce doit être d'un seul tenant.
  for (const k of Object.keys(p.rooms)) {
    const cells: Cell[] = [];
    p.layout.forEach((row, r) => [...row].forEach((ch, c) => ch === k && cells.push([r, c])));
    if (cells.length === 0) { err(`pièce « ${k} » absente de la grille`); continue; }
    const seen = new Set([key(cells[0])]);
    const stack = [cells[0]];
    while (stack.length) {
      const [r, c] = stack.pop()!;
      for (const q of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]] as Cell[]) {
        if (inGrid(q) && roomAt(q) === k && !seen.has(key(q))) { seen.add(key(q)); stack.push(q); }
      }
    }
    if (seen.size !== cells.length) err(`pièce « ${k} » en plusieurs morceaux`);
  }

  // Objets : dans la grille, sans chevauchement, dans une seule pièce.
  const objAt = new Map<string, string>();
  p.objects.forEach((o, i) => {
    if (o.cells.length === 0) err(`objet ${i} sans case`);
    for (const cell of o.cells) {
      if (!inGrid(cell)) { err(`objet ${i} (${o.type}) hors grille`); continue; }
      if (objAt.has(key(cell))) err(`case ${key(cell)} : deux objets`);
      objAt.set(key(cell), o.type);
    }
    if (o.cells.some(inGrid) && new Set(o.cells.filter(inGrid).map(roomAt)).size > 1) {
      err(`objet ${i} (${o.type}) à cheval sur deux pièces`);
    }
  });

  // Fenêtres : sur un trait épais (bord de grille ou mur).
  for (const w of p.windows) {
    const [r, c] = w.cell;
    const d: Record<string, Cell> = { top: [r - 1, c], bottom: [r + 1, c], left: [r, c - 1], right: [r, c + 1] };
    const other = d[w.side];
    if (!inGrid(w.cell)) err(`fenêtre hors grille`);
    else if (inGrid(other) && roomAt(other) === roomAt(w.cell)) err(`fenêtre ${key(w.cell)} ${w.side} pas sur un mur`);
  }

  // Personnes.
  const people = [...p.suspects, p.victim];
  if (people.length !== n) err(`${people.length} personnes pour une grille de ${rows}×${cols} (attendu ${n})`);
  const ids = people.map((x) => x.id);
  if (new Set(ids).size !== ids.length) err('initiales en double');

  // Solution : une personne par ligne et par colonne, sur une case occupable, meurtrier unique.
  if (p.solution) {
    const pos = ids.map((id) => p.solution![id]);
    if (pos.some((x) => !x)) err('solution incomplète');
    else {
      if (new Set(pos.map((x) => x[0])).size !== n) err('solution : deux personnes sur une même ligne');
      if (new Set(pos.map((x) => x[1])).size !== n) err('solution : deux personnes sur une même colonne');
      pos.forEach((cell, i) => {
        if (!inGrid(cell)) err(`solution : ${ids[i]} hors du plan`);
        const t = objAt.get(key(cell));
        if (t && !OCCUPIABLE[t as keyof typeof OCCUPIABLE]) err(`solution : ${ids[i]} sur un objet inoccupable (${t})`);
      });
      if (murderer(p) === null) err('solution : la victime n\'est pas seule avec exactement une personne');
    }
  }
  return errors;
}

/** Id du meurtrier d'après la solution : la seule personne dans la pièce de la victime. */
export function murderer(p: Puzzle): string | null {
  if (!p.solution) return null;
  const room = (c: Cell) => [...p.layout[c[0]]][c[1]];
  const vRoom = room(p.solution[p.victim.id]);
  const with_ = p.suspects.filter((s) => room(p.solution![s.id]) === vRoom);
  return with_.length === 1 ? with_[0].id : null;
}

export function validateFile(f: PuzzleFile): string[] {
  if (f.format !== 'murdoku/1') return ['format inconnu (attendu « murdoku/1 »)'];
  const errors = f.puzzles.flatMap(validatePuzzle);
  const ids = f.puzzles.map((p) => p.id);
  if (new Set(ids).size !== ids.length) errors.push('identifiants de puzzle en double');
  return errors;
}
