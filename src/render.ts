import type { Cell, FloorPattern, Puzzle, PuzzleObject, Side } from './model.ts';
import type { Marks } from './marks.ts';

/** Taille d'une case et marge autour de la grille, en unités SVG. */
export const S = 100;
const PAD = 24;
const WALL = 9;
const INK = '#2b2530';

/** Éclaircit (amt > 0) ou assombrit (amt < 0) une couleur #rrggbb. */
export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt));
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(ch);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

// ---------- Sols ----------

function floorPattern(id: string, pattern: FloorPattern, color: string): string {
  const dark = shade(color, -0.1);
  const line = shade(color, -0.16);
  const light = shade(color, 0.35);
  const open = `<pattern id="${id}" width="${S}" height="${S}" patternUnits="userSpaceOnUse"><rect width="${S}" height="${S}" fill="${color}"/>`;
  const close = '</pattern>';
  switch (pattern) {
    case 'planks': {
      // Lames de parquet horizontales, joints décalés.
      let d = '';
      for (let i = 0; i < 4; i++) {
        const y = i * 25;
        d += `M0 ${y}H${S}`;
        const x = [20, 70, 45, 90][i];
        d += `M${x} ${y}V${y + 25}`;
      }
      return `${open}<path d="${d}" stroke="${line}" stroke-width="1.5" fill="none"/>${close}`;
    }
    case 'tiles':
      return `${open}<path d="M50 0V${S}M0 50H${S}M0 0H${S}M0 0V${S}" stroke="${light}" stroke-width="3" fill="none"/>${close}`;
    case 'bigtiles':
      return `${open}<rect x="4" y="4" width="92" height="92" fill="none" stroke="${light}" stroke-width="3"/>${close}`;
    case 'checker':
      return `${open}<rect width="50" height="50" fill="${dark}"/><rect x="50" y="50" width="50" height="50" fill="${dark}"/>${close}`;
    case 'diamonds':
      return `${open}<path d="M50 4L96 50L50 96L4 50Z" fill="${dark}"/>${close}`;
    case 'bricks': {
      let d = '';
      for (let i = 0; i < 5; i++) {
        const y = i * 20;
        d += `M0 ${y}H${S}`;
        for (let x = i % 2 ? 0 : 25; x < S; x += 50) d += `M${x} ${y}V${y + 20}`;
      }
      return `${open}<path d="${d}" stroke="${light}" stroke-width="2.5" fill="none"/>${close}`;
    }
  }
}

// ---------- Objets ----------

const key = ([r, c]: Cell) => `${r},${c}`;

/** Forme d'un objet multi-cases : rectangles fusionnés, contour seulement à l'extérieur. */
function mergedShape(cells: Cell[], fill: string, stroke: string, inset = 8): string {
  const set = new Set(cells.map(key));
  const sw = 3;
  const rects = cells.map(([r, c]) => {
    const has = (dr: number, dc: number) => set.has(key([r + dr, c + dc]));
    const x0 = c * S + (has(0, -1) ? 0 : inset);
    const y0 = r * S + (has(-1, 0) ? 0 : inset);
    const x1 = (c + 1) * S - (has(0, 1) ? 0 : inset);
    const y1 = (r + 1) * S - (has(1, 0) ? 0 : inset);
    // Version « couvrante » qui déborde sur les côtés partagés pour masquer les traits intérieurs.
    const e = sw;
    const cover = [x0 - (has(0, -1) ? e : 0), y0 - (has(-1, 0) ? e : 0), x1 + (has(0, 1) ? e : 0), y1 + (has(1, 0) ? e : 0)];
    return { box: [x0, y0, x1, y1], cover };
  });
  const r = (b: number[], extra: string) => `<rect x="${b[0]}" y="${b[1]}" width="${b[2] - b[0]}" height="${b[3] - b[1]}" ${extra}/>`;
  return (
    rects.map((x) => r(x.box, `fill="${fill}" stroke="${stroke}" stroke-width="${sw}"`)).join('') +
    rects.map((x) => r(x.cover, `fill="${fill}"`)).join('')
  );
}

function bbox(cells: Cell[]) {
  const rs = cells.map((c) => c[0]);
  const cs = cells.map((c) => c[1]);
  const r0 = Math.min(...rs), c0 = Math.min(...cs);
  return { r0, c0, rows: Math.max(...rs) - r0 + 1, cols: Math.max(...cs) - c0 + 1 };
}

/** Pieds de table en bas de la boîte englobante. */
function legs(cells: Cell[], color: string): string {
  const b = bbox(cells);
  const y = (b.r0 + b.rows) * S - 8;
  const xl = b.c0 * S + 16, xr = (b.c0 + b.cols) * S - 24;
  return `<rect x="${xl}" y="${y - 2}" width="8" height="10" fill="${color}"/><rect x="${xr}" y="${y - 2}" width="8" height="10" fill="${color}"/>`;
}

function icon(type: string, x: number, y: number): string {
  const t = `transform="translate(${x} ${y})"`;
  switch (type) {
    case 'armchair':
      return `<g ${t} stroke="#7c829a" stroke-width="3" stroke-linejoin="round">
        <rect x="16" y="78" width="68" height="10" rx="5" fill="#b9bfd2" stroke="none"/>
        <path d="M26 30Q26 14 50 14Q74 14 74 30V44H26Z" fill="#e7eaf3"/>
        <rect x="18" y="40" width="16" height="42" rx="7" fill="#e7eaf3"/>
        <rect x="66" y="40" width="16" height="42" rx="7" fill="#e7eaf3"/>
        <rect x="32" y="44" width="36" height="34" rx="4" fill="#f4f6fb"/></g>`;
    case 'rug':
      return `<g ${t}><rect x="14" y="14" width="72" height="72" fill="#f1dfae" stroke="#6b6352" stroke-width="3"/>
        <rect x="22" y="22" width="56" height="56" fill="none" stroke="#b79b5a" stroke-width="3"/></g>`;
    case 'tv':
      return `<g ${t} stroke="${INK}" stroke-width="3" stroke-linejoin="round">
        <rect x="14" y="62" width="72" height="22" rx="3" fill="#7a7f96"/>
        <rect x="18" y="20" width="64" height="44" rx="4" fill="#d8dcef"/>
        <rect x="26" y="27" width="48" height="30" rx="2" fill="#f7f8ff"/>
        <path d="M47 50V36L57 33V47" fill="none" stroke-width="3"/>
        <circle cx="44" cy="50" r="3.5" fill="${INK}"/><circle cx="54" cy="47" r="3.5" fill="${INK}"/></g>`;
    case 'plant':
      return `<g ${t} stroke="#2e4a2a" stroke-width="2.5" stroke-linejoin="round">
        <ellipse cx="50" cy="80" rx="24" ry="8" fill="#5d6d86" stroke="none" opacity=".35"/>
        ${[-70, -45, -20, 0, 20, 45, 70]
          .map((a) => `<ellipse cx="50" cy="${a === 0 ? 34 : 38}" rx="6.5" ry="${a === 0 ? 26 : 22}" fill="#7cb25a" transform="rotate(${a} 50 62)"/>`)
          .join('')}
        <path d="M32 60H68L64 84H36Z" fill="#9fb3d1" stroke="#3b4a66"/></g>`;
    case 'shelf':
      return `<g ${t} stroke="${INK}" stroke-width="3">
        <rect x="14" y="14" width="72" height="72" fill="#8a5a3c"/>
        <path d="M14 38H86M14 62H86" />
        ${[20, 28, 34, 44, 52, 60, 70].map((bx, i) => `<rect x="${bx}" y="${i % 2 ? 20 : 44}" width="6" height="16" fill="#e8d6b0" stroke-width="1.5"/>`).join('')}</g>`;
    case 'box':
      return `<g ${t} stroke="#6b5338" stroke-width="3"><rect x="16" y="16" width="68" height="68" fill="#d8b98a"/><path d="M50 16V84M16 50H38" fill="none"/></g>`;
    case 'register':
      return `<g ${t} stroke="${INK}" stroke-width="3" stroke-linejoin="round">
        <rect x="12" y="52" width="76" height="40" fill="#4c4258"/>
        <rect x="18" y="24" width="64" height="32" rx="3" fill="#e9e4ee"/>
        <rect x="24" y="30" width="26" height="20" fill="#fff" stroke-width="2"/>
        <path d="M24 37H50M24 43H50M33 30V50M41 30V50" stroke-width="1.5"/>
        <rect x="56" y="30" width="20" height="20" fill="#fff" stroke-width="2"/></g>`;
    default:
      return '';
  }
}

function drawObject(o: PuzzleObject): string {
  const b = bbox(o.cells);
  switch (o.type) {
    case 'table':
      return `<g class="obj obj-table">${mergedShape(o.cells, '#e3d3b4', '#5e4b3a', 10)}${legs(o.cells, '#5e4b3a')}</g>`;
    case 'counter':
      return `<g class="obj obj-counter">${mergedShape(o.cells, '#c4b2c9', '#3c3043', 6)}</g>`;
    case 'bed': {
      const vertical = b.rows >= b.cols;
      const x = b.c0 * S + 10, y = b.r0 * S + 8;
      const w = b.cols * S - 20, h = b.rows * S - 16;
      const [hr, hc] = o.cells[0];
      const headFirst = vertical ? hr === b.r0 : hc === b.c0;
      // Oreiller du côté de la tête, couverture sur le reste.
      const pil = vertical
        ? { x: x + 10, y: headFirst ? y + 8 : y + h - 38, w: w - 20, h: 30 }
        : { x: headFirst ? x + 8 : x + w - 38, y: y + 10, w: 30, h: h - 20 };
      const blanket = vertical
        ? { x, y: headFirst ? y + 46 : y, w, h: h - 46 }
        : { x: headFirst ? x + 46 : x, y, w: w - 46, h };
      return `<g class="obj obj-bed" stroke="#6e6a5c" stroke-width="3">
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#fbf8ee"/>
        <rect x="${pil.x}" y="${pil.y}" width="${pil.w}" height="${pil.h}" rx="6" fill="#fffdf6"/>
        <rect x="${blanket.x}" y="${blanket.y}" width="${blanket.w}" height="${blanket.h}" rx="6" fill="#d9d1e8"/></g>`;
    }
    default:
      return `<g class="obj obj-${o.type}">${o.cells.map(([r, c]) => icon(o.type, c * S, r * S)).join('')}</g>`;
  }
}

// ---------- Fenêtres, murs, étiquettes ----------

function drawWindow(cell: Cell, side: Side): string {
  const [r, c] = cell;
  const len = S * 0.62, th = 16;
  const horiz = side === 'top' || side === 'bottom';
  const cx = c * S + (side === 'left' ? 0 : side === 'right' ? S : S / 2);
  const cy = r * S + (side === 'top' ? 0 : side === 'bottom' ? S : S / 2);
  const w = horiz ? len : th, h = horiz ? th : len;
  const iw = horiz ? len - 20 : 5, ih = horiz ? 5 : len - 20;
  return `<g class="window"><rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="7" fill="#fff" stroke="${INK}" stroke-width="3"/>
    <rect x="${cx - iw / 2}" y="${cy - ih / 2}" width="${iw}" height="${ih}" rx="2.5" fill="none" stroke="${INK}" stroke-width="2.5"/></g>`;
}

function labelPosition(p: Puzzle, roomKey: string): { x: number; y: number } {
  const room = p.rooms[roomKey];
  const rows = p.layout.map((row) => [...row]);
  if (room.label) return { x: room.label[1] * S + S / 2, y: (room.label[0] + 1) * S };
  let bottom = -1;
  rows.forEach((row, r) => row.includes(roomKey) && (bottom = r));
  const cols = rows[bottom].map((ch, c) => (ch === roomKey ? c : -1)).filter((c) => c >= 0);
  return { x: ((Math.min(...cols) + Math.max(...cols) + 1) / 2) * S, y: (bottom + 1) * S };
}

function drawLabel(text: string, x: number, y: number): string {
  const w = text.length * 13 + 30;
  return `<g class="room-label"><rect x="${x - w / 2}" y="${y - 34}" width="${w}" height="28" rx="14" fill="#fff" stroke="${INK}" stroke-width="3"/>
    <text x="${x}" y="${y - 14}" text-anchor="middle">${esc(text.toUpperCase())}</text></g>`;
}

// ---------- Grille complète ----------

export function renderGrid(p: Puzzle): string {
  const rows = p.layout.map((row) => [...row]);
  const n = rows.length;
  const size = n * S;
  const roomAt = (r: number, c: number) => rows[r][c];

  const defs = Object.entries(p.rooms)
    .map(([k, room]) => floorPattern(`floor-${p.id}-${k}`, room.floor.pattern, room.floor.color))
    .join('');

  let floors = '', thin = '', hits = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      floors += `<rect x="${c * S}" y="${r * S}" width="${S}" height="${S}" fill="url(#floor-${p.id}-${roomAt(r, c)})"/>`;
      hits += `<rect class="cell" data-r="${r}" data-c="${c}" x="${c * S}" y="${r * S}" width="${S}" height="${S}"/>`;
    }
  }
  for (let i = 1; i < n; i++) thin += `M${i * S} 0V${size}M0 ${i * S}H${size}`;

  let walls = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (c < n - 1 && roomAt(r, c) !== roomAt(r, c + 1)) walls += `M${(c + 1) * S} ${r * S}V${(r + 1) * S}`;
      if (r < n - 1 && roomAt(r, c) !== roomAt(r + 1, c)) walls += `M${c * S} ${(r + 1) * S}H${(c + 1) * S}`;
    }
  }

  const labels = Object.entries(p.rooms)
    .map(([k, room]) => {
      const { x, y } = labelPosition(p, k);
      return drawLabel(room.name, x, y);
    })
    .join('');

  const total = size + 2 * PAD;
  return `<svg class="grid" viewBox="0 0 ${total} ${total}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Grille : ${esc(p.title)}">
  <defs>${defs}</defs>
  <g transform="translate(${PAD} ${PAD})">
    <g class="floors">${floors}</g>
    <path class="thin" d="${thin}" stroke="${INK}" stroke-opacity=".45" stroke-width="1.5" fill="none"/>
    <g class="objects">${p.objects.map(drawObject).join('')}</g>
    <path class="walls" d="${walls}" stroke="${INK}" stroke-width="${WALL}" stroke-linecap="square" fill="none"/>
    <rect class="border" x="0" y="0" width="${size}" height="${size}" stroke="${INK}" stroke-width="${WALL + 3}" fill="none"/>
    <g class="windows">${p.windows.map((w) => drawWindow(w.cell, w.side)).join('')}</g>
    <g class="labels">${labels}</g>
    <g class="marks"></g>
    <g class="hits">${hits}</g>
  </g>
</svg>`;
}

// ---------- Marques du joueur ----------

const CORNER_SLOTS: [number, number][] = [
  [16, 22], [84, 22], [16, 90], [84, 90], [50, 22], [50, 90], [16, 56], [84, 56],
];

const MARK_INK = '#1d4f9c';
const text = (x: number, y: number, size: number, value: string, cls: string) =>
  `<text class="${cls}" x="${x}" y="${y}" font-size="${size}" text-anchor="middle">${esc(value)}</text>`;

/** Contenu SVG du calque des marques (sélection comprise). */
export function renderMarks(marks: Marks, selection: Set<string>): string {
  let sel = '';
  for (const k of selection) {
    const [r, c] = k.split(',').map(Number);
    sel += `<rect x="${c * S + 3}" y="${r * S + 3}" width="${S - 6}" height="${S - 6}" rx="6"/>`;
  }
  let out = '';
  for (const [k, m] of Object.entries(marks)) {
    const [r, c] = k.split(',').map(Number);
    const x0 = c * S, y0 = r * S;
    if (m.big) {
      const symbol = m.big === '✕' || m.big === '●';
      out += text(x0 + S / 2, y0 + S / 2 + (symbol ? 22 : 24), symbol ? 64 : 66, m.big, symbol ? 'mk-big mk-sym' : 'mk-big');
      continue; // une certitude masque les petites marques
    }
    m.corner.slice(0, CORNER_SLOTS.length).forEach((v, i) => {
      const [dx, dy] = CORNER_SLOTS[i];
      out += text(x0 + dx, y0 + dy + 2, 23, v, 'mk-small');
    });
    if (m.center.length) {
      const s = m.center.join('');
      const size = s.length <= 3 ? 30 : s.length <= 5 ? 22 : 16;
      out += text(x0 + S / 2, y0 + S / 2 + size * 0.35, size, s, 'mk-small');
    }
  }
  return `<g class="selection" fill="#ffd54a" fill-opacity=".38" stroke="#e0a800" stroke-width="4">${sel}</g>
    <g class="mk" fill="${MARK_INK}" stroke="#fff" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${out}</g>`;
}
