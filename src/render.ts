import { ICONS, INK, SHAPE_COLORS } from './assets.ts';
import { VOID, type Cell, type FloorPattern, type Puzzle, type PuzzleObject, type Side } from './model.ts';
import { currentTheme } from './theme.ts';
import type { Marks } from './marks.ts';

/** Taille d'une case et marge autour de la grille, en unités SVG. */
export const S = 100;
const PAD = 24;
const WALL = 9;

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
  const theme = currentTheme();
  const tex = theme.floors[pattern];
  if (tex) {
    return `<pattern id="${id}" width="${S}" height="${S}" patternUnits="userSpaceOnUse"><rect width="${S}" height="${S}" fill="${color}"/>
      <image href="${theme.base}${tex}" width="${S}" height="${S}" preserveAspectRatio="none" style="mix-blend-mode:multiply"/></pattern>`;
  }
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
    case 'forest': {
      // Sol de forêt : petites brindilles éparses.
      const twigs = [[14, 18, 20], [62, 12, -30], [36, 44, 60], [80, 48, 10], [18, 74, -50], [58, 80, 35], [88, 86, -15]];
      const d = twigs.map(([x, y, a]) => `M${x} ${y}l${(6 * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(6 * Math.sin((a * Math.PI) / 180)).toFixed(1)}l4 -5`).join('');
      return `${open}<path d="${d}" stroke="${shade(color, -0.35)}" stroke-width="2.5" stroke-linecap="round" fill="none"/>${close}`;
    }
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

function drawObject(o: PuzzleObject): string {
  const b = bbox(o.cells);
  const theme = currentTheme();
  const img = theme.objects[o.type];
  const colors = { ...SHAPE_COLORS[o.type], ...(o.color ? { fill: o.color } : {}) };
  const rectangular = b.rows * b.cols === o.cells.length;

  // Image fournie par le thème : étirée sur la boîte de l'objet (ou case par case s'il n'est pas rectangulaire).
  if (img) {
    const href = `${theme.base}${img}`;
    const boxes = rectangular ? [[b.r0, b.c0, b.rows, b.cols]] : o.cells.map(([r, c]) => [r, c, 1, 1]);
    // Un lit est dessiné à la verticale, tête en haut : on le tourne selon son orientation.
    const rot = o.type === 'bed' ? bedRotation(o) : 0;
    return `<g class="obj obj-${o.type}">${boxes
      .map(([r, c, h, w]) => {
        const x = c * S, y = r * S, W = w * S, H = h * S;
        if (rot % 180 === 0) {
          return `<image href="${href}" x="${x}" y="${y}" width="${W}" height="${H}" preserveAspectRatio="none" transform="rotate(${rot} ${x + W / 2} ${y + H / 2})"/>`;
        }
        // Rotation de 90° : on dessine dans une boîte transposée, centrée au même endroit.
        return `<image href="${href}" x="${x + (W - H) / 2}" y="${y + (H - W) / 2}" width="${H}" height="${W}" preserveAspectRatio="none" transform="rotate(${rot} ${x + W / 2} ${y + H / 2})"/>`;
      })
      .join('')}</g>`;
  }

  switch (o.type) {
    case 'table':
      return `<g class="obj obj-table">${mergedShape(o.cells, colors.fill!, colors.stroke!, 10)}${legs(o.cells, colors.stroke!)}</g>`;
    case 'counter':
      return `<g class="obj obj-counter">${mergedShape(o.cells, colors.fill!, colors.stroke!, 6)}</g>`;
    case 'rug': {
      const x = b.c0 * S + 12, y = b.r0 * S + 12, w = b.cols * S - 24, h = b.rows * S - 24;
      if (!rectangular) return `<g class="obj obj-rug">${mergedShape(o.cells, colors.fill!, colors.stroke!, 12)}</g>`;
      return `<g class="obj obj-rug"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${colors.fill}" stroke="${colors.stroke}" stroke-width="3"/>
        <rect x="${x + 8}" y="${y + 8}" width="${w - 16}" height="${h - 16}" fill="none" stroke="${shade(colors.fill!, -0.3)}" stroke-width="3"/></g>`;
    }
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
      return `<g class="obj obj-bed" stroke="${colors.stroke}" stroke-width="3">
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${colors.fill}"/>
        <rect x="${pil.x}" y="${pil.y}" width="${pil.w}" height="${pil.h}" rx="6" fill="#fffdf6"/>
        <rect x="${blanket.x}" y="${blanket.y}" width="${blanket.w}" height="${blanket.h}" rx="6" fill="${colors.accent}"/></g>`;
    }
    default: {
      const icon = ICONS[o.type] ?? '';
      return `<g class="obj obj-${o.type}">${o.cells.map(([r, c]) => `<g transform="translate(${c * S} ${r * S})">${icon}</g>`).join('')}</g>`;
    }
  }
}

/** Angle pour orienter une image de lit dessinée verticale, tête en haut. */
function bedRotation(o: PuzzleObject): number {
  const b = bbox(o.cells);
  const [hr, hc] = o.cells[0];
  if (b.rows >= b.cols) return hr === b.r0 ? 0 : 180;
  return hc === b.c0 ? -90 : 90;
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
  const w = text.length * 12.5 + 28;
  return `<g class="room-label"><rect x="${x - w / 2}" y="${y - 34}" width="${w}" height="28" rx="14" fill="#fff" stroke="${INK}" stroke-width="3"/>
    <text x="${x}" y="${y - 14}" text-anchor="middle">${esc(text.toUpperCase())}</text></g>`;
}

// ---------- Grille complète ----------

export function renderGrid(p: Puzzle): string {
  const rows = p.layout.map((row) => [...row]);
  const R = rows.length, C = rows[0].length;
  const roomAt = (r: number, c: number) => (r >= 0 && c >= 0 && r < R && c < C ? rows[r][c] : VOID);
  const isCell = (r: number, c: number) => roomAt(r, c) !== VOID;

  const defs = Object.entries(p.rooms)
    .map(([k, room]) => floorPattern(`floor-${p.id}-${k}`, room.floor.pattern, room.floor.color))
    .join('');

  let floors = '', thin = '', hits = '', walls = '', border = '';
  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      if (!isCell(r, c)) continue;
      floors += `<rect x="${c * S}" y="${r * S}" width="${S}" height="${S}" fill="url(#floor-${p.id}-${roomAt(r, c)})"/>`;
      hits += `<rect class="cell" data-r="${r}" data-c="${c}" x="${c * S}" y="${r * S}" width="${S}" height="${S}"/>`;
      // Côtés droit et bas : trait fin dans une pièce, mur entre deux pièces, bord extérieur vers le vide.
      for (const [dr, dc] of [[0, 1], [1, 0]]) {
        const seg = dc ? `M${(c + 1) * S} ${r * S}V${(r + 1) * S}` : `M${c * S} ${(r + 1) * S}H${(c + 1) * S}`;
        if (!isCell(r + dr, c + dc)) border += seg;
        else if (roomAt(r + dr, c + dc) !== roomAt(r, c)) walls += seg;
        else thin += seg;
      }
      // Côtés gauche et haut vers le vide.
      if (!isCell(r, c - 1)) border += `M${c * S} ${r * S}V${(r + 1) * S}`;
      if (!isCell(r - 1, c)) border += `M${c * S} ${r * S}H${(c + 1) * S}`;
    }
  }

  const labels = Object.entries(p.rooms)
    .map(([k, room]) => {
      const { x, y } = labelPosition(p, k);
      return drawLabel(room.name, x, y);
    })
    .join('');

  const W = C * S + 2 * PAD, H = R * S + 2 * PAD;
  return `<svg class="grid" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Grille : ${esc(p.title)}" style="aspect-ratio:${W}/${H};--ar:${(W / H).toFixed(3)}">
  <defs>${defs}</defs>
  <g transform="translate(${PAD} ${PAD})">
    <g class="floors">${floors}</g>
    <path class="thin" d="${thin}" stroke="${INK}" stroke-opacity=".4" stroke-width="1.5" fill="none"/>
    <g class="objects">${p.objects.map(drawObject).join('')}</g>
    <path class="walls" d="${walls}" stroke="${INK}" stroke-width="${WALL}" stroke-linecap="square" fill="none"/>
    <path class="border" d="${border}" stroke="${INK}" stroke-width="${WALL + 3}" stroke-linecap="square" fill="none"/>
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
