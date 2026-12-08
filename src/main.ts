import '@fontsource/zilla-slab/latin-400.css';
import '@fontsource/zilla-slab/latin-700.css';
import '@fontsource/dancing-script/latin-700.css';
import '@fontsource/poppins/latin-700.css';
import '@fontsource/oswald/latin-500.css';
import './style.css';
import type { Puzzle } from './model.ts';
import { mountPlay } from './play.ts';
import { hasProgress, loadProgress } from './progress.ts';
import { allThemes, currentTheme, loadThemes, setTheme } from './theme.ts';
import { addFile, allPuzzles, builtinFiles, extraPuzzles, loadedFiles, removeFile } from './store.ts';

const app = document.querySelector<HTMLDivElement>('#app')!;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function puzzleLink(p: Puzzle): string {
  const num = p.number !== undefined ? `<span class="num">${p.number}</span>` : '';
  const state = loadProgress(p.id).solved ? '<span class="state ok">résolu</span>' : hasProgress(p.id) ? '<span class="state">en cours</span>' : '';
  return `<li><a href="#/p/${encodeURIComponent(p.id)}">${num}<span class="t">${esc(p.title)}</span>${state}</a></li>`;
}

function renderHome(message: { errors?: string[]; ok?: string } = {}) {
  const files = loadedFiles();
  app.innerHTML = `
    <header class="top"><h1>Murdoku</h1></header>
    <main class="home">
      ${builtinFiles
        .map((f) => `<section><h2>${esc(f.title ?? 'Puzzles')}</h2><ul class="list">${f.puzzles.map(puzzleLink).join('')}</ul></section>`)
        .join('')}
      ${files
        .filter((f) => extraPuzzles(f.file).length > 0)
        .map(
          (f) => `<section>
            <h2>${esc(f.file.title ?? f.name)} <button class="link" data-remove="${esc(f.name)}">retirer</button></h2>
            <ul class="list">${extraPuzzles(f.file).map(puzzleLink).join('')}</ul>
          </section>`,
        )
        .join('')}
      <section class="settings">
        <h2>Apparence</h2>
        <label>Thème des objets et des sols
          <select data-theme>${allThemes().map((t) => `<option value="${esc(t.id)}"${t.id === currentTheme().id ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
        </label>
      </section>
      <section class="load">
        <h2>Ajouter des puzzles</h2>
        <label class="button">Choisir un fichier (.json)
          <input type="file" accept=".json,application/json" hidden>
        </label>
        <details>
          <summary>… ou coller le contenu JSON</summary>
          <textarea rows="8" spellcheck="false" placeholder='{ "format": "murdoku/1", "puzzles": [ … ] }'></textarea>
          <button class="button" data-paste>Charger</button>
        </details>
        <p class="hint">Les puzzles restent dans ce navigateur, ils ne sont envoyés nulle part.</p>
        ${message.ok ? `<p class="okmsg">${esc(message.ok)}</p>` : ''}
        ${message.errors?.length ? `<ul class="errors">${message.errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
      </section>
    </main>`;

  const load = (name: string | undefined, text: string) => {
    const res = addFile(name, text);
    renderHome(res.errors.length ? { errors: res.errors } : { ok: `${res.count} puzzle(s) ajouté(s).` });
  };
  app.querySelector<HTMLInputElement>('input[type=file]')!.addEventListener('change', async (e) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (f) load(f.name, await f.text());
  });
  app.querySelector('[data-paste]')!.addEventListener('click', () => {
    const text = app.querySelector<HTMLTextAreaElement>('textarea')!.value.trim();
    if (text) load(undefined, text);
  });
  app.querySelector<HTMLSelectElement>('[data-theme]')!.addEventListener('change', (e) => setTheme((e.target as HTMLSelectElement).value));
  app.querySelectorAll<HTMLButtonElement>('[data-remove]').forEach((b) =>
    b.addEventListener('click', () => {
      removeFile(b.dataset.remove!);
      renderHome();
    }),
  );
}

/** Teinte de page claire tirée de la première pièce, comme les pages colorées du livre. */
function pageColor(p: Puzzle): string {
  const first = Object.values(p.rooms)[0]?.floor.color ?? '#f6f3f7';
  return `color-mix(in srgb, ${first} 35%, #faf8fb)`;
}

let cleanup: (() => void) | undefined;
function route() {
  cleanup?.();
  cleanup = undefined;
  const m = location.hash.match(/^#\/p\/(.+)$/);
  const p = m && allPuzzles().find((x) => x.id === decodeURIComponent(m[1]));
  if (p) cleanup = mountPlay(app, p);
  else renderHome();
  document.body.style.setProperty('--page', p ? pageColor(p) : '');
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
loadThemes().then(route);
