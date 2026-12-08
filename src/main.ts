import './style.css';
import type { Person, Puzzle } from './model.ts';
import { renderGrid } from './render.ts';
import { addFile, allPuzzles, demoFile, loadedFiles, removeFile } from './store.ts';

const app = document.querySelector<HTMLDivElement>('#app')!;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function puzzleLink(p: Puzzle): string {
  const num = p.number !== undefined ? `<span class="num">${p.number}</span>` : '';
  return `<li><a href="#/p/${encodeURIComponent(p.id)}">${num}${esc(p.title)}</a></li>`;
}

function renderHome(errors: string[] = []) {
  const files = loadedFiles();
  app.innerHTML = `
    <header class="top"><h1>Murdoku</h1></header>
    <main class="home">
      <section>
        <h2>${esc(demoFile.title ?? 'Démonstration')}</h2>
        <ul class="list">${demoFile.puzzles.map(puzzleLink).join('')}</ul>
      </section>
      ${files
        .map(
          (f) => `<section>
            <h2>${esc(f.file.title ?? f.name)} <button class="link" data-remove="${esc(f.name)}">retirer</button></h2>
            <ul class="list">${f.file.puzzles.map(puzzleLink).join('')}</ul>
          </section>`,
        )
        .join('')}
      <section class="load">
        <label class="button">Charger un fichier de puzzles (.json)
          <input type="file" accept=".json,application/json" hidden>
        </label>
        <p class="hint">Le fichier reste dans ce navigateur, il n'est envoyé nulle part.</p>
        ${errors.length ? `<ul class="errors">${errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
      </section>
    </main>`;

  app.querySelector<HTMLInputElement>('input[type=file]')!.addEventListener('change', async (e) => {
    const input = e.target as HTMLInputElement;
    const f = input.files?.[0];
    if (!f) return;
    renderHome(addFile(f.name, await f.text()));
  });
  app.querySelectorAll<HTMLButtonElement>('[data-remove]').forEach((b) =>
    b.addEventListener('click', () => {
      removeFile(b.dataset.remove!);
      renderHome();
    }),
  );
}

function card(person: Person, victim = false): string {
  return `<figure class="card${victim ? ' victim' : ''}">
    <div class="photo" style="--bg:${person.color ?? '#8a7f99'}"><span>${esc(person.id)}</span></div>
    <figcaption>
      <div class="name">${esc(person.name)}</div>
      <p class="clue">${esc(person.clue)}</p>
    </figcaption>
  </figure>`;
}

function renderPuzzle(p: Puzzle) {
  app.innerHTML = `
    <header class="top"><a href="#/" class="back" aria-label="Retour">←</a><h1>${p.number !== undefined ? `${p.number}. ` : ''}${esc(p.title)}</h1></header>
    <main class="puzzle">
      <section class="board">${renderGrid(p)}</section>
      <section class="side">
        ${p.intro ? `<p class="intro">${esc(p.intro)}</p>` : ''}
        <div class="cards">${p.suspects.map((s) => card(s)).join('')}${card(p.victim, true)}</div>
      </section>
    </main>`;
}

function route() {
  const m = location.hash.match(/^#\/p\/(.+)$/);
  const p = m && allPuzzles().find((x) => x.id === decodeURIComponent(m[1]));
  if (p) renderPuzzle(p);
  else renderHome();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();
