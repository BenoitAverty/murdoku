# Thèmes d'assets

Un thème remplace les dessins des objets et des sols par des images. Chaque thème est un dossier ici :

```
public/themes/
  index.json            ← liste des thèmes proposés dans l'appli, ex. ["classique", "mon-theme"]
  classique/            ← thème par défaut, généré depuis les dessins intégrés
    theme.json
    armchair.svg  plant.svg  tv.svg  shelf.svg  box.svg  register.svg
```

## theme.json

```json
{
  "name": "Mon thème",
  "objects": {
    "plant": "plante.png",
    "armchair": "fauteuil.svg",
    "bed": "lit.svg"
  },
  "floors": {
    "planks": "parquet.png"
  }
}
```

- **objects** : une image par type d'objet. Types : `armchair` (fauteuil), `rug` (tapis), `bed` (lit),
  `table`, `tv`, `plant` (plante), `shelf` (étagère), `box` (carton), `register` (caisse enregistreuse),
  `counter` (comptoir), `tree` (arbre).
  - Une image d'objet sur une case est dessinée dans un carré de 100×100.
  - Un objet sur plusieurs cases (table 1×3, tapis 2×2…) reçoit l'image étirée sur toute sa surface ; s'il n'est pas
    rectangulaire (comptoir en L), l'image est répétée case par case.
  - Un lit est à dessiner **vertical, tête en haut** (proportions 1×2) : l'appli le tourne selon son orientation.
- **floors** : une texture par motif de sol (`planks`, `tiles`, `bigtiles`, `checker`, `diamonds`, `bricks`, `forest`),
  idéalement en niveaux de gris et carrée (une case). Elle est multipliée par la couleur de la pièce.
- Tout ce qui n'est pas listé retombe sur les dessins intégrés.
- SVG ou PNG (fond transparent) conviennent.

## Créer un thème

1. Copier `classique/` vers `mon-theme/` (ou lancer `node scripts/export-theme.ts public/themes/mon-theme`).
2. Remplacer ou ajouter des images, et les déclarer dans `mon-theme/theme.json`.
3. Ajouter `"mon-theme"` dans `index.json`.
4. Choisir le thème à l'accueil de l'appli (section « Apparence »).

## Portraits

Les portraits sont dessinés à partir du nom et des `tags` de la personne (`femme`, `homme`, `lunettes`, `barbe`,
`cheveux blancs`…). Pour une vraie image, ajouter `"photo": "themes/mon-theme/portraits/axel.png"` à la personne dans
le fichier de puzzles.
