import { portrait } from './assets.ts';
import { VOID, type Person, type Puzzle } from './model.ts';
import { applyValue, clearCells, SYMBOLS, type Marks, type Mode } from './marks.ts';
import { clearProgress, loadProgress, saveProgress, type Progress } from './progress.ts';
import { renderGrid, renderMarks, S } from './render.ts';
import { murderer } from './validate.ts';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Mots-clés mis en gras dans les indices, comme dans le livre. */
const KEYWORDS = /(?<!\p{L})(seule?s?|vide|coin|lignes?|colonnes?|au nord|au sud|à l'est|à l'ouest|à côté|devant|fenêtres?|fauteuils?|tapis|lits?|tables?|plantes?|étagères?|cartons?|TV|caisse enregistreuse|comptoirs?|homme|femme|lunettes|pas|victime|première|deuxième|troisième|quatrième|cinquième|sixième|septième|huitième|neuvième|dixième)(?!\p{L})/giu;

function clueHtml(text: string): string {
  return esc(text).replace(KEYWORDS, '<b>$&</b>');
}

const MODE_LABELS: Record<Mode, string> = { big: 'Gros', center: 'Centre', corner: 'Coin' };

/** Monte l'écran de jeu d'un puzzle dans `root`. Renvoie une fonction de nettoyage. */
export function mountPlay(root: HTMLElement, p: Puzzle): () => void {
  const grid = p.layout.map((row) => [...row]);
  const R = grid.length, C = grid[0].length;
  const isCell = (r: number, c: number) => grid[r]?.[c] !== undefined && grid[r][c] !== VOID;
  const people = [...p.suspects, p.victim];
  let progress: Progress = loadProgress(p.id);
  let undo: Marks[] = [];
  let redo: Marks[] = [];
  let mode: Mode = 'big';
  let multi = false; // sélection multiple au toucher
  let selection = new Set<string>();
  let anchor: [number, number] = firstCell();
  let resetArmed = false;

  root.innerHTML = `
    <header class="top"><a href="#/" class="back" aria-label="Retour">←</a><h1>${p.number !== undefined ? `${p.number}. ` : ''}${esc(p.title)}</h1></header>
    <main class="puzzle">
      <section class="board" style="--ar:${(grid[0].length / grid.length).toFixed(3)}">
        ${renderGrid(p)}
        <div class="controls">
          <div class="row modes" role="radiogroup" aria-label="Type de saisie">
            ${(Object.keys(MODE_LABELS) as Mode[]).map((m) => `<button data-mode="${m}" role="radio">${MODE_LABELS[m]}</button>`).join('')}
            <button data-multi class="toggle" aria-pressed="false" title="Sélection multiple au toucher">Multi</button>
          </div>
          <div class="row keys">
            ${people.map((x) => `<button data-key="${esc(x.id)}" style="--c:${x.color ?? '#5b2a86'}">${esc(x.id)}</button>`).join('')}
            ${SYMBOLS.map((s) => `<button data-key="${s}" class="sym">${s}</button>`).join('')}
            <button data-clear class="wide">Effacer</button>
          </div>
          <div class="row tools">
            <button data-undo>↶ Annuler</button>
            <button data-redo>↷ Refaire</button>
            <button data-reset class="danger">Recommencer</button>
          </div>
        </div>
      </section>
      <section class="side">
        ${p.intro ? `<p class="intro">${esc(p.intro)}</p>` : ''}
        <div class="cards">${people.map((x) => card(x, x === p.victim)).join('')}</div>
        ${(p.rules ?? []).map((t) => `<p class="rule"><span class="loupe" aria-hidden="true"></span><span>${clueHtml(t)}</span></p>`).join('')}
        <p class="hint">Touchez une carte pour la griser quand l'indice est exploité.</p>
        <div class="verdict">
          <label>Le meurtrier est…
            <select><option value="">—</option>${p.suspects.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select>
          </label>
          <button data-check>Vérifier</button>
          <p class="result" aria-live="polite"></p>
        </div>
      </section>
    </main>`;

  const svg = root.querySelector<SVGSVGElement>('svg.grid')!;
  const marksLayer = svg.querySelector<SVGGElement>('.marks')!;
  const hits = svg.querySelector<SVGGElement>('.hits')!;
  const $ = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
  const $$ = <T extends Element>(sel: string) => [...root.querySelectorAll<T>(sel)];

  function card(x: Person, victim: boolean) {
    const photo = x.photo ? `<img src="${esc(x.photo)}" alt="">` : portrait(x);
    return `<button class="card${victim ? ' victim' : ''}" data-card="${esc(x.id)}" aria-label="${esc(x.name)} : ${esc(x.clue)}">
      <span class="polaroid"><span class="photo">${photo}<span class="initial">${esc(x.id)}</span></span><span class="name">${esc(x.name)}</span></span>
      <span class="clue">${clueHtml(x.clue)}</span>
    </button>`;
  }

  function firstCell(): [number, number] {
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (isCell(r, c)) return [r, c];
    return [0, 0];
  }

  // ---------- Affichage ----------

  function draw() {
    marksLayer.innerHTML = renderMarks(progress.marks, selection);
    $$<HTMLButtonElement>('[data-mode]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === mode)));
    $<HTMLButtonElement>('[data-multi]').setAttribute('aria-pressed', String(multi));
    $<HTMLButtonElement>('[data-undo]').disabled = undo.length === 0;
    $<HTMLButtonElement>('[data-redo]').disabled = redo.length === 0;
    $<HTMLButtonElement>('[data-reset]').textContent = resetArmed ? 'Sûr ? Tout effacer' : 'Recommencer';
    $$<HTMLButtonElement>('[data-card]').forEach((b) => b.classList.toggle('used', progress.usedClues.includes(b.dataset.card!)));
    root.querySelector('.keys')!.classList.toggle('small', mode !== 'big');
  }

  function commit(next: Marks) {
    if (JSON.stringify(next) === JSON.stringify(progress.marks)) return;
    undo.push(progress.marks);
    if (undo.length > 500) undo.shift();
    redo = [];
    progress = { ...progress, marks: next };
    saveProgress(p.id, progress);
    draw();
  }

  const input = (value: string) => selection.size && commit(applyValue(progress.marks, [...selection], mode, value));
  const clear = () => selection.size && commit(clearCells(progress.marks, [...selection]));

  function doUndo() {
    const prev = undo.pop();
    if (!prev) return;
    redo.push(progress.marks);
    progress = { ...progress, marks: prev };
    saveProgress(p.id, progress);
    draw();
  }
  function doRedo() {
    const next = redo.pop();
    if (!next) return;
    undo.push(progress.marks);
    progress = { ...progress, marks: next };
    saveProgress(p.id, progress);
    draw();
  }

  // ---------- Sélection au doigt / à la souris ----------

  function cellAt(e: PointerEvent): [number, number] | null {
    const ctm = hits.getScreenCTM();
    if (!ctm) return null;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const r = Math.floor(pt.y / S), c = Math.floor(pt.x / S);
    return isCell(r, c) ? [r, c] : null;
  }

  let dragging = false;
  let dragAdds = true; // en mode ajout, le glisser ajoute ; sinon il retire
  svg.addEventListener('pointerdown', (e) => {
    const cell = cellAt(e);
    if (!cell) return;
    e.preventDefault();
    svg.setPointerCapture(e.pointerId);
    const k = cell.join(',');
    const additive = multi || e.ctrlKey || e.metaKey || e.shiftKey;
    if (additive) {
      dragAdds = !selection.has(k);
      if (dragAdds) selection.add(k);
      else selection.delete(k);
    } else {
      selection = new Set([k]);
      dragAdds = true;
    }
    anchor = cell;
    dragging = true;
    draw();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const cell = cellAt(e);
    if (!cell) return;
    const k = cell.join(',');
    if (dragAdds ? !selection.has(k) : selection.has(k)) {
      if (dragAdds) selection.add(k);
      else selection.delete(k);
      anchor = cell;
      draw();
    }
  });
  const stop = () => (dragging = false);
  svg.addEventListener('pointerup', stop);
  svg.addEventListener('pointercancel', stop);

  // ---------- Boutons ----------

  root.querySelector('.controls')!.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    if (!b.hasAttribute('data-reset')) resetArmed = false;
    if (b.dataset.mode) mode = b.dataset.mode as Mode;
    else if (b.hasAttribute('data-multi')) multi = !multi;
    else if (b.dataset.key) input(b.dataset.key);
    else if (b.hasAttribute('data-clear')) clear();
    else if (b.hasAttribute('data-undo')) doUndo();
    else if (b.hasAttribute('data-redo')) doRedo();
    else if (b.hasAttribute('data-reset')) {
      if (resetArmed) {
        clearProgress(p.id);
        progress = { marks: {}, usedClues: [] };
        undo = [];
        redo = [];
        selection.clear();
        resetArmed = false;
        $('.result').textContent = '';
      } else resetArmed = true;
    }
    draw();
  });

  root.querySelector('.cards')!.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-card]');
    if (!b) return;
    const id = b.dataset.card!;
    const used = progress.usedClues.includes(id);
    progress = { ...progress, usedClues: used ? progress.usedClues.filter((x) => x !== id) : [...progress.usedClues, id] };
    saveProgress(p.id, progress);
    draw();
  });

  $('[data-check]').addEventListener('click', () => {
    const choice = $<HTMLSelectElement>('.verdict select').value;
    const out = $('.result');
    const answer = murderer(p);
    if (!choice) out.textContent = 'Choisissez un suspect.';
    else if (!answer) out.textContent = 'Pas de solution enregistrée pour ce puzzle.';
    else if (choice === answer) {
      out.textContent = `Bravo, c'était bien ${p.suspects.find((s) => s.id === answer)!.name} !`;
      progress = { ...progress, solved: answer };
      saveProgress(p.id, progress);
    } else out.textContent = 'Non… reprenez l\'enquête.';
    out.className = `result ${choice && choice === answer ? 'ok' : 'ko'}`;
  });

  // ---------- Clavier physique ----------

  const ids = new Set(people.map((x) => x.id.toUpperCase()));
  function onKey(e: KeyboardEvent) {
    if ((e.target as HTMLElement).closest('select, input, textarea')) return;
    const k = e.key;
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); return; }
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'y') { e.preventDefault(); doRedo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const arrows: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (arrows[k]) {
      e.preventDefault();
      const [dr, dc] = arrows[k];
      // Avance jusqu'à la prochaine case du plan (en sautant les trous), en bouclant.
      let [r, c] = anchor;
      for (let i = 0; i < R * C; i++) {
        r = (r + dr + R) % R;
        c = (c + dc + C) % C;
        if (isCell(r, c)) break;
      }
      anchor = [r, c];
      const key = anchor.join(',');
      if (e.shiftKey) selection.add(key);
      else selection = new Set([key]);
      draw();
    } else if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); clear(); }
    else if (k === ' ' || k === 'Tab') {
      e.preventDefault();
      const order: Mode[] = ['big', 'center', 'corner'];
      mode = order[(order.indexOf(mode) + (e.shiftKey ? 2 : 1)) % 3];
      draw();
    } else if (k === 'x' && !ids.has('X')) input('✕');
    else if (k.length === 1 && ids.has(k.toUpperCase())) input(people.find((x) => x.id.toUpperCase() === k.toUpperCase())!.id);
    else if (k === 'Escape') { selection.clear(); draw(); }
  }
  window.addEventListener('keydown', onKey);

  draw();
  return () => window.removeEventListener('keydown', onKey);
}
