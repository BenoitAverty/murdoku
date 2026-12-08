# Murdoku

Version numérique, pour jouer chacun sur son appareil, du jeu de logique Murdoku : placer chaque personne sur une
grille découpée en pièces (une par ligne, une par colonne) puis trouver le meurtrier.

Site 100 % statique (Vite + TypeScript, rendu SVG), hébergé sur Cloudflare Workers derrière un mot de passe
(voir « Hébergement » plus bas).

## Jouer

- Toucher une case la sélectionne ; glisser sélectionne plusieurs cases (« Multi » pour ajouter case par case).
- **Gros** : la lettre est sûre. **Centre** : suspects possibles sur la case. **Coin** : la case est une
  position possible du suspect. Retaper une lettre l'efface ; « Effacer » retire la grande lettre, puis les petites.
- Symboles : ✕ et ●. Annuler / refaire, progression sauvegardée dans le navigateur.
- Clavier : flèches (Maj pour étendre), initiales, `x` pour la croix, Espace pour changer de mode,
  Retour arrière pour effacer, Ctrl+Z / Ctrl+Y.
- Toucher une carte suspect la grise ; « Le meurtrier est… » vérifie la réponse si le puzzle a une solution.

## Puzzles

Les recueils de `src/puzzles/*.json` sont intégrés à l'appli et apparaissent à l'accueil : `demo.json` (puzzle
original) et `livre-volume1.json` (puzzles transcrits du livre *Murdoku* vol. 1, Albin Michel, pour un usage familial).
Pour en ajouter, créer ou compléter un fichier dans ce dossier. On peut aussi charger un fichier dans l'appli sans
le versionner (choisir le fichier, ou coller son contenu) ; il reste dans le navigateur de l'appareil.

### Format (`murdoku/1`)

```jsonc
{
  "format": "murdoku/1",
  "title": "Nom du recueil",
  "puzzles": [{
    "id": "v1-01",                // unique
    "number": 1,
    "title": "Votre première affaire",
    "intro": "Texte d'ambiance",
    "layout": ["SSSCCC", "..."],  // une chaîne par ligne, une lettre par case = clé de pièce
    "rooms": {
      "S": { "name": "Salon", "floor": { "pattern": "bigtiles", "color": "#cfe9dc" }, "label": [2, 1] }
    },
    "objects": [
      { "type": "bed", "cells": [[1, 4], [2, 4]] }   // [ligne, colonne] depuis 0 ; pour un lit, la tête d'abord
    ],
    "windows": [{ "cell": [0, 1], "side": "top" }],
    "suspects": [{ "id": "A", "name": "Axel", "clue": "Il était devant une fenêtre.", "color": "#b5533c" }],
    "victim": { "id": "V", "name": "Vincent", "clue": "La victime…" },
    "solution": { "A": [0, 1], "V": [3, 3] }       // optionnel
  }]
}
```

- `layout` : « . » marque une case hors du plan, pour les grilles non rectangulaires (puzzles 41, 42…).
- Personnes : `tags` optionnels (`femme`, `homme`, `lunettes`…) pour le portrait ; `photo` pour une image.
- `rules` : indices généraux affichés sous les cartes (« Il n'y avait pas de pièce vide »).
- Objets : `color` optionnelle (tapis, tables…).
- Sols : `planks`, `tiles`, `bigtiles`, `checker`, `diamonds`, `bricks`, `forest`.
- Objets occupables : `armchair`, `rug`, `bed`. Inoccupables : `table`, `tv`, `plant`, `shelf`, `box`,
  `register`, `counter`, `tree`.
- `label` (optionnel) : case sous laquelle poser l'étiquette de la pièce.

Vérifier un fichier : `node scripts/validate.ts mon-fichier.json` (Node 22.18+).

## Assets et thèmes

- Dessins intégrés (objets, portraits) : `src/assets.ts` ; sols et formes multi-cases : `src/render.ts`.
- Thèmes remplaçables par simples fichiers : `public/themes/` (voir [son README](public/themes/README.md)).

## Développement

```sh
npm install
npm run dev       # serveur local
npm run validate  # vérifie tous les puzzles de src/puzzles/
npm run build     # site statique dans dist/
```

## Hébergement

L'appli est servie par un Worker Cloudflare (`wrangler.jsonc`, `worker/index.js`) qui demande un mot de passe
(authentification HTTP Basic : identifiant libre, seul le mot de passe compte) avant de renvoyer les fichiers de
`dist`. Chaque push sur `main` la redéploie (`.github/workflows/deploy.yml`), à partir de trois secrets GitHub :

- `CLOUDFLARE_API_TOKEN` : jeton d'API Cloudflare avec le droit « Workers Scripts : Edit » ;
- `CLOUDFLARE_ACCOUNT_ID` : identifiant du compte Cloudflare ;
- `APP_PASSWORD` : le mot de passe de l'appli. Pour le changer, modifier le secret puis relancer le workflow.

Sans `APP_PASSWORD`, le Worker refuse toutes les requêtes.
