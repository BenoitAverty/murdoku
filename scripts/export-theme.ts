// Exporte les dessins intégrés en fichiers SVG, pour servir de base à un thème :
//   node scripts/export-theme.ts [dossier]   (par défaut public/themes/classique)
import { mkdirSync, writeFileSync } from 'node:fs';
import { ICONS } from '../src/assets.ts';

const dir = process.argv[2] ?? 'public/themes/classique';
mkdirSync(dir, { recursive: true });
const objects: Record<string, string> = {};
for (const [type, markup] of Object.entries(ICONS)) {
  const file = `${type}.svg`;
  writeFileSync(`${dir}/${file}`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">\n${markup}\n</svg>\n`);
  objects[type] = file;
}
writeFileSync(`${dir}/theme.json`, JSON.stringify({ name: 'Classique', objects, floors: {} }, null, 2) + '\n');
console.log(`Thème exporté dans ${dir} (${Object.keys(objects).length} objets)`);
