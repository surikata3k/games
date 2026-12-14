import './memory.css';
import { themes, type CardItem, type MemoryTheme } from './themes';
import { load, save } from '../../core/storage';
import { sfx } from '../../core/sound';

type Mode = 'solo' | 'duo';

interface Config {
  themeId: string;
  pairs: number;
  mode: Mode;
  players: [string, string];
  /** Sub-group of a theme that has groups (e.g. a continent for World Flags). */
  group: string;
}

interface Best {
  moves: number;
  time: number;
}

interface Card {
  pairId: number;
  item: CardItem;
  matched: boolean;
  owner: number | null;
}

const MIN_PAIRS = 2;
const FLIP_BACK_MS = 900;

const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const ALL = 'All';
const getTheme = (id: string): MemoryTheme => themes.find((t) => t.id === id) ?? themes[0];
const itemsOf = (theme: MemoryTheme, group: string): CardItem[] =>
  theme.groups && group !== ALL ? theme.items.filter((i) => i.group === group) : theme.items;
const bestKey = (c: Config): string => {
  const g = getTheme(c.themeId).groups && c.group !== ALL ? `:${c.group}` : '';
  return `memory-best:${c.themeId}${g}:${c.pairs}`;
};

function loadConfig(): Config {
  const c = load<Config>('memory-config', {
    themeId: themes[0].id,
    pairs: 8,
    mode: 'solo',
    players: ['Player 1', 'Player 2'],
    group: 'All',
  });
  const theme = getTheme(c.themeId);
  c.themeId = theme.id;
  if (!c.group || !theme.groups?.includes(c.group)) c.group = ALL;
  c.pairs = Math.min(Math.max(c.pairs, MIN_PAIRS), itemsOf(theme, c.group).length);
  return c;
}

/** Pick a column count that keeps the board close to the screen's shape. */
function columnsFor(cards: number, root: HTMLElement): number {
  const width = root.clientWidth || window.innerWidth;
  const height = Math.max(window.innerHeight - 220, 300);
  let best = 2;
  let bestSize = 0;
  for (let cols = 2; cols <= Math.min(cards, 12); cols++) {
    const rows = Math.ceil(cards / cols);
    const size = Math.min(width / cols, (height / rows) * 0.8);
    if (size > bestSize) {
      bestSize = size;
      best = cols;
    }
  }
  return best;
}

export function mount(root: HTMLElement): () => void {
  const config = loadConfig();
  let timer: number | undefined;
  let flipTimeout: number | undefined;

  const stopTimers = (): void => {
    clearInterval(timer);
    clearTimeout(flipTimeout);
  };

  /* ---------------- Setup screen ---------------- */
  function renderSetup(): void {
    stopTimers();
    const theme = getTheme(config.themeId);
    const max = itemsOf(theme, config.group).length;
    const groupName = theme.groups && config.group !== ALL ? `${theme.name} (${config.group})` : theme.name;
    config.pairs = Math.min(config.pairs, max);

    root.innerHTML = `
      <a href="#/" class="back-link">← All games</a>
      <section class="mem-setup">
        <h1>🃏 Memory</h1>
        <p class="mem-sub">Flip two cards at a time and find all the pairs.</p>

        <h2>Theme</h2>
        <div class="mem-themes" role="radiogroup" aria-label="Theme">
          ${themes
            .map(
              (t) => `
            <button type="button" role="radio" class="mem-theme ${t.id === theme.id ? 'selected' : ''}"
              aria-checked="${t.id === theme.id}" data-theme="${t.id}">
              <span class="mem-theme-icon">${t.icon}</span>
              <span>${t.name}</span>
              <small>${t.items.length} pictures</small>
            </button>`,
            )
            .join('')}
        </div>
        ${
          theme.groups
            ? `<div class="mem-groups" role="radiogroup" aria-label="Region">
                ${[ALL, ...theme.groups]
                  .map(
                    (g) => `<button type="button" role="radio" class="mem-group ${g === config.group ? 'selected' : ''}"
                      aria-checked="${g === config.group}" data-group="${g}">${g === ALL ? 'Whole world' : g}</button>`,
                  )
                  .join('')}
               </div>`
            : ''
        }

        <h2>Number of pairs: <output id="pairs-out">${config.pairs}</output></h2>
        <div class="mem-slider">
          <span>${MIN_PAIRS}</span>
          <input id="pairs" type="range" min="${MIN_PAIRS}" max="${max}" value="${config.pairs}" aria-label="Number of pairs" />
          <span>${max}</span>
        </div>

        <h2>Players</h2>
        <div class="mem-modes" role="radiogroup" aria-label="Players">
          <button type="button" role="radio" class="mem-mode ${config.mode === 'solo' ? 'selected' : ''}" aria-checked="${config.mode === 'solo'}" data-mode="solo">👤 1 player</button>
          <button type="button" role="radio" class="mem-mode ${config.mode === 'duo' ? 'selected' : ''}" aria-checked="${config.mode === 'duo'}" data-mode="duo">👥 2 players</button>
        </div>
        <div class="mem-names" ${config.mode === 'duo' ? '' : 'hidden'}>
          <label>Player 1 <input id="p1" maxlength="16" value="${escapeHtml(config.players[0])}" /></label>
          <label>Player 2 <input id="p2" maxlength="16" value="${escapeHtml(config.players[1])}" /></label>
        </div>

        <p class="mem-best" id="best"></p>

        <button type="button" class="btn primary mem-start" id="start">Start game ▸</button>
      </section>`;

    const pairsInput = root.querySelector<HTMLInputElement>('#pairs')!;
    const pairsOut = root.querySelector<HTMLOutputElement>('#pairs-out')!;
    const bestEl = root.querySelector<HTMLElement>('#best')!;

    const showBest = (): void => {
      const best = load<Best | null>(bestKey(config), null);
      bestEl.textContent = best
        ? `🏆 Best for ${groupName}, ${config.pairs} pairs: ${best.moves} moves · ${formatTime(best.time)}`
        : `No record yet for ${groupName} with ${config.pairs} pairs.`;
    };
    showBest();

    pairsInput.addEventListener('input', () => {
      config.pairs = Number(pairsInput.value);
      pairsOut.textContent = String(config.pairs);
      showBest();
    });

    root.querySelectorAll<HTMLButtonElement>('.mem-theme').forEach((btn) =>
      btn.addEventListener('click', () => {
        config.themeId = btn.dataset.theme!;
        config.group = ALL;
        renderSetup();
      }),
    );

    root.querySelectorAll<HTMLButtonElement>('.mem-group').forEach((btn) =>
      btn.addEventListener('click', () => {
        config.group = btn.dataset.group!;
        renderSetup();
      }),
    );

    root.querySelectorAll<HTMLButtonElement>('.mem-mode').forEach((btn) =>
      btn.addEventListener('click', () => {
        config.mode = btn.dataset.mode as Mode;
        renderSetup();
      }),
    );

    root.querySelector('#start')!.addEventListener('click', () => {
      if (config.mode === 'duo') {
        const p1 = root.querySelector<HTMLInputElement>('#p1')!.value.trim() || 'Player 1';
        const p2 = root.querySelector<HTMLInputElement>('#p2')!.value.trim() || 'Player 2';
        config.players = [p1, p2];
      }
      save('memory-config', config);
      startGame();
    });
  }

  /* ---------------- Game ---------------- */
  function startGame(): void {
    stopTimers();
    const theme = getTheme(config.themeId);
    const picks = shuffle(itemsOf(theme, config.group)).slice(0, config.pairs);
    const cards: Card[] = shuffle(
      picks.flatMap((item, pairId) => [
        { pairId, item, matched: false, owner: null },
        { pairId, item, matched: false, owner: null },
      ]),
    );

    let open: number[] = [];
    let moves = 0;
    let matchedPairs = 0;
    let startTime = 0;
    let elapsed = 0;
    let current = 0;
    const scores = [0, 0];
    const duo = config.mode === 'duo';

    root.innerHTML = `
      <a href="#/" class="back-link">← All games</a>
      <div class="mem-bar">
        ${
          duo
            ? `<div class="mem-player" data-p="0"><span class="name">${escapeHtml(config.players[0])}</span><strong class="score">0</strong></div>
               <div class="mem-stat"><span>Moves</span><strong id="moves">0</strong></div>
               <div class="mem-player" data-p="1"><span class="name">${escapeHtml(config.players[1])}</span><strong class="score">0</strong></div>`
            : `<div class="mem-stat"><span>Moves</span><strong id="moves">0</strong></div>
               <div class="mem-stat"><span>Time</span><strong id="time">0:00</strong></div>
               <div class="mem-stat"><span>Pairs</span><strong id="pairs-left">0/${config.pairs}</strong></div>`
        }
      </div>
      <div class="mem-board">
        ${cards
          .map(
            (c, i) => `
          <button type="button" class="mem-card" data-i="${i}" aria-label="Hidden card">
            <span class="mem-inner">
              <span class="mem-face mem-back"></span>
              <span class="mem-face mem-front">${c.item.html}</span>
            </span>
          </button>`,
          )
          .join('')}
      </div>
      <div class="mem-actions">
        <button type="button" class="btn" id="restart">↻ Restart</button>
        <button type="button" class="btn" id="settings">⚙ Change settings</button>
      </div>`;

    const board = root.querySelector<HTMLElement>('.mem-board')!;
    layout(board);
    const cardEls = [...root.querySelectorAll<HTMLButtonElement>('.mem-card')];
    const movesEl = root.querySelector<HTMLElement>('#moves')!;
    const timeEl = root.querySelector<HTMLElement>('#time');
    const pairsEl = root.querySelector<HTMLElement>('#pairs-left');
    const playerEls = [...root.querySelectorAll<HTMLElement>('.mem-player')];

    root.querySelector('#restart')!.addEventListener('click', startGame);
    root.querySelector('#settings')!.addEventListener('click', renderSetup);

    const updateTurn = (): void => {
      playerEls.forEach((el, i) => {
        el.classList.toggle('active', i === current);
        el.querySelector('.score')!.textContent = String(scores[i]);
      });
    };
    updateTurn();

    const tick = (): void => {
      elapsed = Date.now() - startTime;
      if (timeEl) timeEl.textContent = formatTime(elapsed);
    };

    const reveal = (i: number, on: boolean): void => {
      cardEls[i].classList.toggle('flipped', on);
      cardEls[i].setAttribute('aria-label', on ? cards[i].item.label || 'Card' : 'Hidden card');
    };

    const resolve = (): void => {
      const [a, b] = open;
      moves++;
      movesEl.textContent = String(moves);
      if (cards[a].pairId === cards[b].pairId) {
        for (const i of open) {
          cards[i].matched = true;
          cards[i].owner = duo ? current : null;
          cardEls[i].classList.add('matched');
          if (duo) cardEls[i].dataset.owner = String(current);
          cardEls[i].disabled = true;
        }
        matchedPairs++;
        scores[current]++;
        if (pairsEl) pairsEl.textContent = `${matchedPairs}/${config.pairs}`;
        open = [];
        updateTurn();
        if (matchedPairs === config.pairs) {
          finish();
        } else {
          sfx.match();
        }
      } else {
        sfx.miss();
        board.classList.add('locked');
        flipTimeout = window.setTimeout(() => {
          open.forEach((i) => reveal(i, false));
          open = [];
          board.classList.remove('locked');
          if (duo) {
            current = 1 - current;
            updateTurn();
          }
        }, FLIP_BACK_MS);
      }
    };

    board.addEventListener('click', (e) => {
      const el = (e.target as HTMLElement).closest<HTMLButtonElement>('.mem-card');
      if (!el || board.classList.contains('locked')) return;
      const i = Number(el.dataset.i);
      if (cards[i].matched || open.includes(i) || open.length >= 2) return;
      if (!startTime) {
        startTime = Date.now();
        timer = window.setInterval(tick, 250);
      }
      sfx.flip();
      reveal(i, true);
      open.push(i);
      if (open.length === 2) resolve();
    });

    const finish = (): void => {
      clearInterval(timer);
      tick();
      sfx.win();
      let title: string;
      let detail: string;
      let record = '';
      if (duo) {
        const [s0, s1] = scores;
        title = s0 === s1 ? "🤝 It's a tie!" : `🎉 ${escapeHtml(config.players[s0 > s1 ? 0 : 1])} wins!`;
        const pl = (n: number): string => `${n} ${n === 1 ? 'pair' : 'pairs'}`;
        detail = `${escapeHtml(config.players[0])}: ${pl(s0)} · ${escapeHtml(config.players[1])}: ${pl(s1)}`;
      } else {
        title = '🎉 Well done!';
        detail = `You found all ${config.pairs} pairs in ${moves} moves and ${formatTime(elapsed)}.`;
        const best = load<Best | null>(bestKey(config), null);
        const newBest: Best = {
          moves: best ? Math.min(best.moves, moves) : moves,
          time: best ? Math.min(best.time, elapsed) : elapsed,
        };
        const beatMoves = !best || moves < best.moves;
        const beatTime = !best || elapsed < best.time;
        save(bestKey(config), newBest);
        if (!best) record = '🏆 First record for this theme and size!';
        else if (beatMoves && beatTime) record = '🏆 New record for moves and time!';
        else if (beatMoves) record = '🏆 New record for fewest moves!';
        else if (beatTime) record = '🏆 New record for fastest time!';
        else record = `Best: ${newBest.moves} moves · ${formatTime(newBest.time)}`;
      }
      const modal = document.createElement('div');
      modal.className = 'mem-modal';
      modal.innerHTML = `
        <div class="mem-modal-box" role="dialog" aria-modal="true" aria-labelledby="win-title">
          <h2 id="win-title">${title}</h2>
          <p>${detail}</p>
          ${record ? `<p class="mem-record">${record}</p>` : ''}
          <div class="mem-actions">
            <button type="button" class="btn primary" id="again">Play again</button>
            <button type="button" class="btn" id="change">Change settings</button>
          </div>
        </div>`;
      root.appendChild(modal);
      const again = modal.querySelector<HTMLButtonElement>('#again')!;
      again.addEventListener('click', startGame);
      modal.querySelector('#change')!.addEventListener('click', renderSetup);
      setTimeout(() => again.focus(), 50);
    };
  }

  const layout = (board: HTMLElement): void => {
    const cols = columnsFor(board.children.length, root);
    board.style.setProperty('--cols', String(cols));
    board.style.setProperty('--rows', String(Math.ceil(board.children.length / cols)));
  };
  const onResize = (): void => {
    const board = root.querySelector<HTMLElement>('.mem-board');
    if (board) layout(board);
  };
  window.addEventListener('resize', onResize);

  renderSetup();

  return () => {
    stopTimers();
    window.removeEventListener('resize', onResize);
  };
}
