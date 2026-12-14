import './hangman.css';
import { CATEGORIES, type Word } from './words';
import { load, save } from '../../core/storage';
import { sfx } from '../../core/sound';

type Mode = 'solo' | 'friend';
type Difficulty = 'any' | 'easy' | 'medium' | 'hard';

interface Config {
  mode: Mode;
  category: string; // 'all' or a category id
  difficulty: Difficulty;
}

interface Stats {
  won: number;
  lost: number;
  streak: number;
  best: number;
}

interface Round {
  word: string; // uppercase A–Z
  ca: string | null;
  label: string; // category title or the friend's hint
  icon: string;
  guessed: Set<string>;
  wrong: number;
  hintUsed: boolean;
  gaveUp: boolean;
  over: 'won' | 'lost' | null;
}

const MAX_WRONG = 6;
const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

const DIFFICULTIES: { id: Difficulty; title: string; text: string; test: (n: number) => boolean }[] = [
  { id: 'any', title: 'Any', text: 'All lengths', test: () => true },
  { id: 'easy', title: 'Easy', text: 'Up to 5 letters', test: (n) => n <= 5 },
  { id: 'medium', title: 'Medium', text: '6–7 letters', test: (n) => n >= 6 && n <= 7 },
  { id: 'hard', title: 'Hard', text: '8+ letters', test: (n) => n >= 8 },
];

const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

interface Entry {
  word: Word;
  category: (typeof CATEGORIES)[number];
}

function pool(config: Config, difficulty = config.difficulty): Entry[] {
  const test = DIFFICULTIES.find((d) => d.id === difficulty)!.test;
  return CATEGORIES.filter((c) => config.category === 'all' || c.id === config.category).flatMap((category) =>
    category.words.filter(([en]) => test(en.length)).map((word) => ({ word, category })),
  );
}

/* ---------------- Drawing ---------------- */
const PARTS = [
  '<circle class="hm-part" cx="140" cy="62" r="16" />',
  '<line class="hm-part" x1="140" y1="78" x2="140" y2="130" />',
  '<line class="hm-part" x1="140" y1="92" x2="118" y2="114" />',
  '<line class="hm-part" x1="140" y1="92" x2="162" y2="114" />',
  '<line class="hm-part" x1="140" y1="130" x2="122" y2="160" />',
  '<line class="hm-part" x1="140" y1="130" x2="158" y2="160" />',
];

function drawing(round: Round, animateLast: boolean): string {
  const face =
    round.over === 'lost'
      ? `<g class="hm-face"><path d="M132 56 l5 5 M137 56 l-5 5 M143 56 l5 5 M148 56 l-5 5" /><path d="M133 71 q7 -6 14 0" /></g>`
      : round.over === 'won' && round.wrong > 0
        ? `<g class="hm-face"><circle cx="134.5" cy="58.5" r="1.6" /><circle cx="145.5" cy="58.5" r="1.6" /><path d="M133 66 q7 7 14 0" /></g>`
        : '';
  return `
    <svg class="hm-drawing ${round.over ?? ''}" viewBox="0 0 200 200" role="img"
      aria-label="Hangman: ${round.wrong} of ${MAX_WRONG} wrong guesses">
      <g class="hm-gallows">
        <line x1="20" y1="188" x2="110" y2="188" />
        <line x1="50" y1="188" x2="50" y2="18" />
        <line x1="50" y1="18" x2="140" y2="18" />
        <line x1="50" y1="48" x2="80" y2="18" />
        <line class="hm-rope" x1="140" y1="18" x2="140" y2="46" />
      </g>
      ${PARTS.slice(0, round.wrong)
        .map((p, i) => (animateLast && i === round.wrong - 1 ? p.replace('hm-part', 'hm-part new') : p))
        .join('')}
      ${face}
    </svg>`;
}

export function mount(root: HTMLElement): () => void {
  const config = load<Config>('hangman-config', { mode: 'solo', category: 'all', difficulty: 'any' });
  const used = new Set<string>(); // words already played in this visit
  let round: Round | null = null;
  let hintJustUsed = false;
  let keyHandler: ((e: KeyboardEvent) => void) | null = null;

  const setKeys = (fn: ((e: KeyboardEvent) => void) | null): void => {
    if (keyHandler) document.removeEventListener('keydown', keyHandler);
    keyHandler = fn;
    if (fn) document.addEventListener('keydown', fn);
  };
  const stats = (): Stats => load<Stats>('hangman-stats', { won: 0, lost: 0, streak: 0, best: 0 });

  /* ---------------- Setup ---------------- */
  function renderSetup(): void {
    setKeys(null);
    const s = stats();
    const played = s.won + s.lost;
    const solo = config.mode === 'solo';
    if (solo && pool(config).length === 0) config.difficulty = 'any';

    root.innerHTML = `
      <a href="#/" class="back-link">← All games</a>
      <section class="hm-setup">
        <h1>🪢 Hangman</h1>
        <p class="hm-sub">Guess the word one letter at a time before the drawing is finished. Everyday English vocabulary, with the Catalan translation at the end of each word.</p>

        <h2>Mode</h2>
        <div class="hm-modes">
          <button type="button" class="hm-choice ${solo ? 'selected' : ''}" data-mode="solo" aria-pressed="${solo}">
            <span class="hm-choice-icon">🎲</span><strong>Solo</strong><small>A random word from the list.</small>
          </button>
          <button type="button" class="hm-choice ${solo ? '' : 'selected'}" data-mode="friend" aria-pressed="${!solo}">
            <span class="hm-choice-icon">🧑‍🤝‍🧑</span><strong>Two players</strong><small>One player types a secret word, the other guesses it.</small>
          </button>
        </div>

        ${
          solo
            ? `
        <h2>Category</h2>
        <div class="hm-chips">
          ${[{ id: 'all', title: 'Everything', icon: '✨' }, ...CATEGORIES]
            .map(
              (c) => `<button type="button" class="hm-chip ${c.id === config.category ? 'selected' : ''}" data-cat="${c.id}" aria-pressed="${c.id === config.category}">${c.icon} ${c.title}</button>`,
            )
            .join('')}
        </div>

        <h2>Difficulty</h2>
        <div class="hm-chips">
          ${DIFFICULTIES.map((d) => {
            const n = pool(config, d.id).length;
            return `<button type="button" class="hm-chip ${d.id === config.difficulty ? 'selected' : ''}" data-diff="${d.id}" aria-pressed="${d.id === config.difficulty}" ${n ? '' : 'disabled'}>
              <strong>${d.title}</strong> <small>${d.text} · ${n} words</small></button>`;
          }).join('')}
        </div>

        <div class="hm-stats">
          <div><strong>${s.won}</strong><span>Won</span></div>
          <div><strong>${s.lost}</strong><span>Lost</span></div>
          <div><strong>${played ? Math.round((s.won / played) * 100) : 0}%</strong><span>Win rate</span></div>
          <div><strong>${s.streak}</strong><span>Streak</span></div>
          <div><strong>${s.best}</strong><span>Best streak</span></div>
        </div>`
            : `
        <h2>Secret word</h2>
        <form class="hm-friend" autocomplete="off">
          <p class="hm-hint-text">Player 1: type a word while Player 2 looks away. Letters A–Z only, 3 to 16 letters.</p>
          <div class="hm-secret">
            <input id="hm-secret" type="password" maxlength="16" placeholder="Secret word" aria-label="Secret word" spellcheck="false" autocapitalize="off" />
            <button type="button" class="btn" id="hm-peek" aria-label="Show or hide the word">👁️</button>
          </div>
          <input id="hm-clue" type="text" maxlength="40" placeholder="Clue for Player 2 (optional), e.g. an animal" aria-label="Clue" />
          <p class="hm-error" id="hm-error" role="alert"></p>
        </form>`
        }

        <div class="hm-actions">
          <button type="button" class="btn primary" id="hm-start">${solo ? 'Start' : 'Start guessing'}</button>
        </div>
      </section>`;

    root.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((b) =>
      b.addEventListener('click', () => {
        config.mode = b.dataset.mode as Mode;
        save('hangman-config', config);
        renderSetup();
      }),
    );
    root.querySelectorAll<HTMLButtonElement>('[data-cat]').forEach((b) =>
      b.addEventListener('click', () => {
        config.category = b.dataset.cat!;
        save('hangman-config', config);
        renderSetup();
      }),
    );
    root.querySelectorAll<HTMLButtonElement>('[data-diff]').forEach((b) =>
      b.addEventListener('click', () => {
        config.difficulty = b.dataset.diff as Difficulty;
        save('hangman-config', config);
        renderSetup();
      }),
    );

    const start = root.querySelector<HTMLButtonElement>('#hm-start')!;
    if (solo) {
      start.addEventListener('click', nextSoloWord);
      return;
    }
    const secret = root.querySelector<HTMLInputElement>('#hm-secret')!;
    const clue = root.querySelector<HTMLInputElement>('#hm-clue')!;
    const error = root.querySelector<HTMLElement>('#hm-error')!;
    root.querySelector('#hm-peek')!.addEventListener('click', () => {
      secret.type = secret.type === 'password' ? 'text' : 'password';
      secret.focus();
    });
    const go = (): void => {
      const word = secret.value.trim().toUpperCase();
      if (!/^[A-Z]{3,16}$/.test(word)) {
        error.textContent = 'Use 3 to 16 letters from A to Z, with no spaces or accents.';
        secret.focus();
        return;
      }
      startRound({ word, ca: null, label: clue.value.trim() || 'Secret word', icon: '🤫' });
    };
    start.addEventListener('click', go);
    [secret, clue].forEach((input) =>
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          go();
        }
      }),
    );
    secret.focus();
  }

  /* ---------------- Rounds ---------------- */
  function nextSoloWord(): void {
    let entries = pool(config);
    if (entries.length === 0) {
      config.difficulty = 'any';
      entries = pool(config);
    }
    let fresh = entries.filter((e) => !used.has(e.word[0]));
    if (fresh.length === 0) {
      entries.forEach((e) => used.delete(e.word[0]));
      fresh = entries;
    }
    const pick = fresh[Math.floor(Math.random() * fresh.length)];
    used.add(pick.word[0]);
    startRound({ word: pick.word[0].toUpperCase(), ca: pick.word[1], label: pick.category.title, icon: pick.category.icon });
  }

  function startRound(r: Pick<Round, 'word' | 'ca' | 'label' | 'icon'>): void {
    round = { ...r, guessed: new Set(), wrong: 0, hintUsed: false, gaveUp: false, over: null };
    renderGame();
    setKeys((e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (!round) return;
      if (round.over) {
        if (e.key === 'Enter') {
          e.preventDefault();
          playAgain();
        }
        return;
      }
      if (/^[a-zA-Z]$/.test(e.key)) guess(e.key.toUpperCase());
    });
  }

  const playAgain = (): void => (config.mode === 'solo' ? nextSoloWord() : renderSetup());

  function guess(letter: string): void {
    if (!round || round.over || round.guessed.has(letter)) return;
    round.guessed.add(letter);
    if (round.word.includes(letter)) {
      sfx.flip();
    } else {
      round.wrong++;
      sfx.miss();
    }
    checkEnd();
    renderGame(letter);
  }

  function useHint(): void {
    if (!round || round.over || round.hintUsed || round.wrong >= MAX_WRONG - 1) return;
    const hidden = [...new Set(round.word)].filter((l) => !round!.guessed.has(l));
    if (hidden.length <= 1) return;
    const letter = hidden[Math.floor(Math.random() * hidden.length)];
    round.hintUsed = true;
    round.wrong++;
    round.guessed.add(letter);
    sfx.flip();
    checkEnd();
    hintJustUsed = true;
    renderGame(letter);
    hintJustUsed = false;
  }

  function checkEnd(): void {
    if (!round) return;
    const solved = [...round.word].every((l) => round!.guessed.has(l));
    if (!solved && round.wrong < MAX_WRONG) return;
    round.over = solved ? 'won' : 'lost';
    if (solved) sfx.win();
    else sfx.lose();
    if (config.mode === 'solo') {
      const s = stats();
      if (solved) {
        s.won++;
        s.streak++;
        s.best = Math.max(s.best, s.streak);
      } else {
        s.lost++;
        s.streak = 0;
      }
      save('hangman-stats', s);
    }
  }

  function giveUp(): void {
    if (!round || round.over) return;
    round.wrong = MAX_WRONG;
    round.gaveUp = true;
    checkEnd();
    renderGame();
  }

  /* ---------------- Game screen ---------------- */
  function renderGame(lastLetter?: string): void {
    if (!round) return;
    const r = round;
    const solo = config.mode === 'solo';
    const livesLeft = MAX_WRONG - r.wrong;
    const hintable =
      !r.over && !r.hintUsed && livesLeft > 1 && [...new Set(r.word)].filter((l) => !r.guessed.has(l)).length > 1;
    const s = stats();

    const slots = [...r.word]
      .map((l) => {
        const shown = r.guessed.has(l);
        const cls = shown ? (l === lastLetter ? 'shown pop' : 'shown') : r.over === 'lost' ? 'missed' : '';
        return `<span class="hm-slot ${cls}">${shown || r.over ? l : ''}</span>`;
      })
      .join('');

    const keyboard = ROWS.map(
      (row) =>
        `<div class="hm-row">${[...row]
          .map((l) => {
            const used = r.guessed.has(l);
            const state = used ? (r.word.includes(l) ? 'hit' : 'miss') : '';
            return `<button type="button" class="hm-key ${state}" data-key="${l}" ${used || r.over ? 'disabled' : ''} aria-label="${l}${state ? (state === 'hit' ? ', in the word' : ', not in the word') : ''}">${l}</button>`;
          })
          .join('')}</div>`,
    ).join('');

    const result = r.over
      ? `
        <div class="hm-result ${r.over}" role="status">
          <h2>${r.over === 'won' ? (r.wrong === 0 ? '🌟 Perfect!' : '🎉 You got it!') : r.gaveUp ? '🏳️ You gave up' : '💀 Out of lives'}</h2>
          <p class="hm-answer">The word was <strong>${r.word.toLowerCase()}</strong>${
            r.ca ? ` <span class="hm-ca" lang="ca"><span>CA ·</span> ${escapeHtml(r.ca)}</span>` : ''
          }</p>
          <div class="hm-actions">
            <button type="button" class="btn primary" id="hm-next">${solo ? 'Next word' : 'New secret word'} ↵</button>
            <button type="button" class="btn" id="hm-settings">Change settings</button>
          </div>
        </div>`
      : '';

    root.innerHTML = `
      <a href="#/" class="back-link">← All games</a>
      <section class="hm-game">
        <div class="hm-top">
          <span class="hm-cat">${r.icon} ${escapeHtml(r.label)}</span>
          <span class="hm-lives" aria-label="${livesLeft} lives left">${'❤️'.repeat(livesLeft)}${'🤍'.repeat(r.wrong)}</span>
          ${solo ? `<span class="hm-streak" title="Current streak">🔥 ${s.streak}</span>` : ''}
        </div>
        <div class="hm-board">
          ${drawing(r, !!lastLetter && !r.word.includes(lastLetter) || hintJustUsed)}
          <div class="hm-main">
            <div class="hm-word ${r.word.length > 10 ? 'long' : ''}" aria-label="Word: ${[...r.word].map((l) => (r.guessed.has(l) ? l : 'blank')).join(' ')}">${slots}</div>
            ${result || `<div class="hm-keyboard">${keyboard}</div>`}
          </div>
        </div>
        ${
          r.over
            ? ''
            : `<div class="hm-actions small">
                <button type="button" class="btn" id="hm-hint" ${hintable ? '' : 'disabled'} title="Reveals one letter and costs a life">💡 Hint <small>(−1 ❤️)</small></button>
                <button type="button" class="btn" id="hm-giveup">🏳️ Give up</button>
              </div>`
        }
      </section>`;

    root.querySelectorAll<HTMLButtonElement>('[data-key]').forEach((b) =>
      b.addEventListener('click', () => guess(b.dataset.key!)),
    );
    root.querySelector('#hm-hint')?.addEventListener('click', useHint);
    root.querySelector('#hm-giveup')?.addEventListener('click', giveUp);
    root.querySelector('#hm-next')?.addEventListener('click', playAgain);
    root.querySelector('#hm-settings')?.addEventListener('click', renderSetup);
    if (r.over) root.querySelector<HTMLButtonElement>('#hm-next')?.focus();
  }

  renderSetup();
  return () => setKeys(null);
}
