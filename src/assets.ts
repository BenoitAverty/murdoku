/**
 * Dessins intégrés (thème « classique »). Chaque icône est dessinée dans une case de 100×100.
 * Un thème peut remplacer n'importe quel objet par une image : voir public/themes/README.md.
 */
import type { ObjectType, Person } from './model.ts';

export const INK = '#2b2530';

/** Icônes d'une case, en markup SVG (sans balise <svg>), dans un carré 0..100. */
export const ICONS: Partial<Record<ObjectType, string>> = {
  armchair: `<g stroke="#7c829a" stroke-width="3" stroke-linejoin="round">
    <rect x="16" y="80" width="68" height="10" rx="5" fill="#b9bfd2" stroke="none"/>
    <path d="M24 32Q24 12 50 12Q76 12 76 32V46H24Z" fill="#e7eaf3"/>
    <rect x="16" y="38" width="18" height="44" rx="8" fill="#e7eaf3"/>
    <rect x="66" y="38" width="18" height="44" rx="8" fill="#e7eaf3"/>
    <rect x="32" y="44" width="36" height="36" rx="5" fill="#f6f7fb"/></g>`,
  tv: `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round">
    <rect x="12" y="64" width="76" height="22" rx="3" fill="#6f7389"/>
    <rect x="16" y="18" width="68" height="48" rx="5" fill="#d3d7ea"/>
    <rect x="24" y="25" width="52" height="34" rx="2" fill="#f7f8ff"/>
    <path d="M47 51V37L58 34V48" fill="none" stroke-width="3"/>
    <circle cx="44" cy="51" r="3.5" fill="${INK}"/><circle cx="55" cy="48" r="3.5" fill="${INK}"/></g>`,
  plant: `<g stroke="#2e4a2a" stroke-width="2.5" stroke-linejoin="round">
    <ellipse cx="50" cy="84" rx="25" ry="7" fill="#2b2530" stroke="none" opacity=".18"/>
    ${[-72, -48, -24, 0, 24, 48, 72]
      .map((a) => `<path d="M50 64Q${44} ${40} 50 ${a === 0 ? 8 : 14}Q${56} ${40} 50 64Z" fill="${Math.abs(a) % 48 === 0 ? '#6fa84e' : '#86c060'}" transform="rotate(${a} 50 64)"/>`)
      .join('')}
    <path d="M31 60H69L64 86H36Z" fill="#a9bcd8" stroke="#3b4a66"/>
    <path d="M33 66H67" stroke="#3b4a66" stroke-width="2"/></g>`,
  shelf: `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round">
    <rect x="10" y="10" width="80" height="80" rx="3" fill="#8b6b55"/>
    <rect x="16" y="16" width="68" height="68" fill="#5d5149" stroke-width="2"/>
    <path d="M16 38H84M16 61H84" stroke-width="3"/>
    <rect x="20" y="20" width="7" height="16" fill="#efdca0" stroke-width="1.5"/><rect x="28" y="22" width="7" height="14" fill="#efdca0" stroke-width="1.5"/>
    <path d="M40 36L48 20" stroke="#efdca0" stroke-width="4"/>
    <rect x="44" y="43" width="7" height="16" fill="#efdca0" stroke-width="1.5"/><rect x="52" y="43" width="7" height="16" fill="#efdca0" stroke-width="1.5"/>
    <path d="M64 58L74 44" stroke="#efdca0" stroke-width="4"/>
    <rect x="22" y="66" width="12" height="16" fill="#efdca0" stroke-width="1.5"/><rect x="36" y="66" width="12" height="16" fill="#efdca0" stroke-width="1.5"/><rect x="50" y="66" width="12" height="16" fill="#efdca0" stroke-width="1.5"/></g>`,
  box: `<g stroke="#6b5338" stroke-width="3" stroke-linejoin="round">
    <rect x="14" y="14" width="72" height="72" rx="2" fill="#d9b88a"/>
    <path d="M50 14V86M14 50H36" fill="none"/><rect x="40" y="44" width="20" height="12" fill="#f1e4cf" stroke-width="2"/></g>`,
  register: `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round">
    <rect x="10" y="54" width="80" height="36" rx="2" fill="#4c4258"/>
    <rect x="16" y="20" width="68" height="38" rx="4" fill="#ebe6f0"/>
    <rect x="62" y="12" width="18" height="12" rx="3" fill="#ebe6f0"/>
    <rect x="23" y="28" width="28" height="22" fill="#fff" stroke-width="2"/>
    <path d="M23 35H51M23 42H51M32 28V50M42 28V50" stroke-width="1.5"/>
    <rect x="57" y="28" width="9" height="22" fill="#fff" stroke-width="2"/><rect x="69" y="28" width="9" height="22" fill="#fff" stroke-width="2"/></g>`,
  tree: `<g stroke="#5a2a14" stroke-width="3" stroke-linejoin="round">
    <ellipse cx="50" cy="86" rx="26" ry="7" fill="#2b2530" stroke="none" opacity=".2"/>
    <rect x="44" y="70" width="12" height="16" rx="2" fill="#8a4b2a"/>
    <path d="M22 66Q22 54 34 54H66Q78 54 78 66Q78 74 66 74H34Q22 74 22 66Z" fill="#c85a2e"/>
    <path d="M27 48Q27 36 38 36H62Q73 36 73 48Q73 56 62 56H38Q27 56 27 48Z" fill="#d4683a"/>
    <path d="M33 30Q33 14 50 12Q67 14 67 30Q67 38 58 38H42Q33 38 33 30Z" fill="#df7a48"/></g>`,
};

/** Couleurs par défaut des objets dessinés en forme libre (multi-cases). */
export const SHAPE_COLORS: Partial<Record<ObjectType, { fill: string; stroke: string; accent?: string }>> = {
  table: { fill: '#e6d5b3', stroke: '#5e4b3a' },
  counter: { fill: '#c9b8cd', stroke: '#3c3043' },
  rug: { fill: '#f1dfae', stroke: '#6b6352', accent: '#b79b5a' },
  bed: { fill: '#fbf8ee', stroke: '#6e6a5c', accent: '#ddd5ea' },
};

// ---------- Portraits sans visage, façon livre ----------

const SKINS = ['#f3d2b3', '#e8b98f', '#d49a6a', '#b07548', '#8a5636', '#f6dcc7'];
const HAIRS = ['#2b1d16', '#5a3a22', '#8b5a2b', '#c9a15a', '#e2c46b', '#b4452b', '#d9d6d0', '#7a7a7a'];
const SHIRTS = ['#e35b4a', '#4f7fc9', '#5aa06b', '#e8b34a', '#8a62b8', '#3f9aa3', '#d8775a', '#556070'];

function hash(s: string): number {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** Portrait en buste (100×110), déterminé par le nom et les tags de la personne. */
export function portrait(p: Person): string {
  const tags = new Set((p.tags ?? []).map((t) => t.toLowerCase()));
  const h = hash(p.name);
  const pick = <T,>(a: T[], k: number) => a[(h >>> k) % a.length];
  const female = tags.has('femme') || (!tags.has('homme') && h % 2 === 0);
  const skin = pick(SKINS, 3);
  const hair = tags.has('cheveux blancs') || tags.has('âgé') ? '#e6e3de' : pick(HAIRS, 7);
  const shirt = pick(SHIRTS, 11);
  const bg = p.color ?? '#8a7f99';
  const style = female ? pick(['long', 'bun', 'long', 'bob'], 13) : pick(['short', 'short', 'bald', 'quiff'], 13);
  const beard = tags.has('barbe') || (!female && !tags.has('imberbe') && (h >>> 17) % 3 === 0);
  const glasses = tags.has('lunettes');

  const back =
    style === 'long' ? `<path d="M26 44Q24 20 50 18Q76 20 74 44V86H26Z" fill="${hair}"/>` :
    style === 'bob' ? `<path d="M27 44Q26 20 50 18Q74 20 73 44V66H27Z" fill="${hair}"/>` : '';
  const top =
    style === 'bald' ? `<path d="M31 40Q30 32 35 30V44ZM69 40Q70 32 65 30V44Z" fill="${hair}"/>` :
    style === 'bun' ? `<circle cx="50" cy="16" r="9" fill="${hair}"/><path d="M31 40Q31 22 50 22Q69 22 69 40Q60 30 50 30Q40 30 31 40Z" fill="${hair}"/>` :
    style === 'quiff' ? `<path d="M31 38Q30 18 52 18Q72 20 69 38Q64 28 46 30Q36 30 31 38Z" fill="${hair}"/>` :
    `<path d="M31 40Q31 20 50 20Q69 20 69 40Q63 30 50 30Q38 30 31 40Z" fill="${hair}"/>`;
  return `<svg viewBox="0 0 100 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="100" height="110" fill="${bg}"/>
    ${back}
    <path d="M10 110Q12 80 36 76H64Q88 80 90 110Z" fill="${shirt}"/>
    <path d="M42 62H58V80Q50 86 42 80Z" fill="${skin}" filter="brightness(.92)"/>
    <ellipse cx="50" cy="44" rx="18" ry="22" fill="${skin}"/>
    ${top}
    ${beard ? `<path d="M33 48Q34 70 50 70Q66 70 67 48Q62 58 50 58Q38 58 33 48Z" fill="${hair}"/>` : ''}
    ${glasses ? `<g fill="none" stroke="#1d1d1d" stroke-width="2.4"><rect x="35" y="40" width="12" height="9" rx="3"/><rect x="53" y="40" width="12" height="9" rx="3"/><path d="M47 44H53"/></g>` : ''}
  </svg>`;
}
