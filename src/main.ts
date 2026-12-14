import './styles.css';
import { initSettings } from './core/settings';
import { games, comingSoon } from './games/registry';

const app = document.querySelector<HTMLElement>('#app')!;
let cleanup: (() => void) | void;

function renderHub(): void {
  document.title = 'Surikata3k Games';
  app.innerHTML = `
    <section class="hero">
      <h1>Pick a game and play!</h1>
      <p>Free games that run right in your browser. No sign-up, no downloads.</p>
    </section>
    <section class="game-grid">
      ${games
        .map(
          (g) => `
        <a class="game-card" href="#/${g.id}" style="--accent:${g.color}">
          <span class="game-icon">${g.icon}</span>
          <h2>${g.title}</h2>
          <p>${g.description}</p>
          <span class="play-btn">Play ▸</span>
        </a>`,
        )
        .join('')}
      ${comingSoon
        .map(
          (c) => `
        <div class="game-card soon">
          <span class="game-icon">${c.icon}</span>
          <h2>${c.title}</h2>
          <p>${c.description}</p>
        </div>`,
        )
        .join('')}
    </section>`;
}

function renderNotFound(): void {
  app.innerHTML = `
    <section class="hero">
      <h1>Game not found</h1>
      <p><a href="#/">Back to all games</a></p>
    </section>`;
}

async function route(): Promise<void> {
  if (cleanup) cleanup();
  cleanup = undefined;
  const id = location.hash.replace(/^#\/?/, '').split('/')[0];
  window.scrollTo(0, 0);
  if (!id) return renderHub();
  const game = games.find((g) => g.id === id);
  if (!game) return renderNotFound();
  app.innerHTML = '<p class="loading">Loading…</p>';
  const mod = await game.load();
  document.title = `${game.title} · Surikata3k Games`;
  app.innerHTML = '';
  cleanup = mod.mount(app);
}

initSettings();
window.addEventListener('hashchange', () => void route());
void route();
