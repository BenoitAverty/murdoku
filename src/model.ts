/** Coordonnées d'une case : [ligne, colonne], à partir de 0 en haut à gauche. */
export type Cell = [number, number];

export type ObjectType =
  | 'armchair' // fauteuil
  | 'rug' // tapis
  | 'bed' // lit
  | 'table'
  | 'tv'
  | 'plant' // plante
  | 'shelf' // étagère
  | 'box' // carton
  | 'register' // caisse enregistreuse
  | 'counter' // comptoir
  | 'tree'; // arbre

/** Objets sur lesquels une personne peut se trouver (règles du livre, p. 7). */
export const OCCUPIABLE: Record<ObjectType, boolean> = {
  armchair: true,
  rug: true,
  bed: true,
  table: false,
  tv: false,
  plant: false,
  shelf: false,
  box: false,
  register: false,
  counter: false,
  tree: false,
};

export const OBJECT_LABELS: Record<ObjectType, string> = {
  armchair: 'Fauteuil',
  rug: 'Tapis',
  bed: 'Lit',
  table: 'Table',
  tv: 'TV',
  plant: 'Plante',
  shelf: 'Étagère',
  box: 'Carton',
  register: 'Caisse enregistreuse',
  counter: 'Comptoir',
  tree: 'Arbre',
};

export type FloorPattern = 'planks' | 'tiles' | 'bigtiles' | 'checker' | 'diamonds' | 'bricks' | 'forest';

export interface Room {
  name: string;
  floor: { pattern: FloorPattern; color: string };
  /** Case sous laquelle poser l'étiquette ; par défaut, milieu de la ligne la plus basse. */
  label?: Cell;
}

export interface PuzzleObject {
  type: ObjectType;
  /** Cases couvertes. Pour un lit, la première case est la tête. */
  cells: Cell[];
  /** Couleur principale (tapis, table…), sinon celle du thème. */
  color?: string;
}

export type Side = 'top' | 'bottom' | 'left' | 'right';

/** Fenêtre posée sur un côté de case (bord de grille ou mur entre deux pièces). */
export interface WindowDef {
  cell: Cell;
  side: Side;
}

export interface Person {
  /** Initiale utilisée dans la grille (une lettre). */
  id: string;
  name: string;
  clue: string;
  /** Couleur de fond du portrait. */
  color?: string;
  /** Caractéristiques utiles aux indices et au portrait : « femme », « homme », « lunettes », « barbe »… */
  tags?: string[];
  /** Image de portrait (URL relative au site) qui remplace le portrait dessiné. */
  photo?: string;
}

export interface Puzzle {
  id: string;
  number?: number;
  title: string;
  intro?: string;
  /**
   * Une chaîne par ligne, un caractère par case = clé de la pièce dans `rooms`.
   * « . » marque une case hors du plan (grilles non rectangulaires). Toutes les lignes ont la même longueur.
   */
  layout: string[];
  rooms: Record<string, Room>;
  objects: PuzzleObject[];
  windows: WindowDef[];
  suspects: Person[];
  victim: Person;
  /** Indices généraux, hors cartes suspects (« Il n'y avait pas de pièce vide »). */
  rules?: string[];
  /** Position de chaque personne (suspects et victime), par id. Optionnel. */
  solution?: Record<string, Cell>;
}

/** Case hors du plan dans `layout`. */
export const VOID = '.';

export interface PuzzleFile {
  format: 'murdoku/1';
  title?: string;
  puzzles: Puzzle[];
}
