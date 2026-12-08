/**
 * Thèmes d'assets : un dossier public/themes/<id>/ avec un theme.json qui associe des images
 * aux types d'objets et aux motifs de sol. Ce qui n'est pas fourni retombe sur les dessins intégrés.
 */
import type { FloorPattern, ObjectType } from './model.ts';

export interface Theme {
  id: string;
  name: string;
  /** Préfixe des fichiers du thème (« themes/<id>/ »), vide pour le thème intégré. */
  base: string;
  /** Image par type d'objet. Une image d'objet multi-cases est étirée sur toute sa surface. */
  objects: Partial<Record<ObjectType, string>>;
  /** Texture par motif de sol, en niveaux de gris : elle est multipliée par la couleur de la pièce. */
  floors: Partial<Record<FloorPattern, string>>;
}

export const BUILTIN: Theme = { id: 'integre', name: 'Dessins intégrés', base: '', objects: {}, floors: {} };

const KEY = 'murdoku.theme';
let themes: Theme[] = [BUILTIN];
let current: Theme = BUILTIN;

/** Charge la liste des thèmes publiés avec le site (public/themes/index.json). */
export async function loadThemes(): Promise<void> {
  try {
    const ids = (await (await fetch('themes/index.json')).json()) as string[];
    const loaded = await Promise.all(
      ids.map(async (id) => {
        const base = `themes/${id}/`;
        const t = (await (await fetch(`${base}theme.json`)).json()) as Partial<Theme>;
        return { id, name: t.name ?? id, base, objects: t.objects ?? {}, floors: t.floors ?? {} } satisfies Theme;
      }),
    );
    themes = [...loaded, BUILTIN];
  } catch {
    themes = [BUILTIN];
  }
  current = themes.find((t) => t.id === localStorage.getItem(KEY)) ?? themes[0];
}

export const allThemes = () => themes;
export const currentTheme = () => current;

export function setTheme(id: string) {
  current = themes.find((t) => t.id === id) ?? current;
  localStorage.setItem(KEY, current.id);
}
