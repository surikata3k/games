import './flags.css';
import { countries, CONTINENTS } from './data';
import type { Continent, Country } from './data/types';
import { flagUrl } from '../../core/flagUrl';
import { mountMaps } from './map';
import { load, save } from '../../core/storage';
import { sfx } from '../../core/sound';

type Mode = 'learn' | 'flag-to-country' | 'country-to-flag' | 'capital';
type Region = 'World' | Continent;
type Length = 10 | 20 | 0; // 0 = all

interface Config {
  mode: Mode;
  region: Region;
  length: Length;
}

interface Question {
  answer: Country;
  options: Country[];
}

const MODES: { id: Mode; icon: string; title: string; text: string }[] = [
  { id: 'learn', icon: '📖', title: 'Learn', text: 'Browse every flag with its capital and population.' },
  { id: 'flag-to-country', icon: '🏳️', title: 'Flag → Country', text: 'See a flag, pick the right country.' },
  { id: 'country-to-flag', icon: '🗺️', title: 'Country → Flag', text: 'See a country, pick its flag.' },
  { id: 'capital', icon: '🏛️', title: 'Capitals', text: 'Pick the capital city of each country.' },
];

const MASTERED_AT = 2; // correct answers in a row to count a flag as mastered

const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** English name with the Catalan name underneath (shown once if both are the same). */
const bi = (en: string, ca: string): string =>
  en === ca
    ? escapeHtml(en)
    : `<span class="bi"><span class="bi-en">${escapeHtml(en)}</span><span class="bi-ca" lang="ca">${escapeHtml(ca)}</span></span>`;

/** Same, on one line: "United Kingdom / Regne Unit". */
const biInline = (en: string, ca: string): string => (en === ca ? en : `${en} / ${ca}`);

function formatPop(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2).replace(/\.?0+$/, '')} billion`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '')} million`;
  return n.toLocaleString('en-US');
}

const flagImg = (c: Country, cls = 'fl-flag'): string =>
  `<img class="${cls}" src="${flagUrl(c.code)}" alt="Flag of ${escapeHtml(c.name)}" loading="lazy" />`;

/** Lowercase without accents, so "Bogota" finds "Bogotá". */
const normalize = (s: string): string => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const searchText = (c: Country): string => normalize(`${c.name} ${c.nameCa} ${c.capital} ${c.capitalCa}`);

const inRegion = (region: Region): Country[] =>
  region === 'World' ? countries : countries.filter((c) => c.continent === region);

/* ---------------- Progress (mastered flags) ---------------- */
type Streaks = Record<string, number>;
const getStreaks = (): Streaks => load<Streaks>('flags-streaks', {});
function record(code: string, correct: boolean): void {
  const s = getStreaks();
  s[code] = correct ? (s[code] ?? 0) + 1 : 0;
  save('flags-streaks', s);
}
const isMastered = (s: Streaks, code: string): boolean => (s[code] ?? 0) >= MASTERED_AT;

/* ---------------- Fact card (shared by Learn and Quiz) ---------------- */
function factHtml(c: Country): string {
  return `
    <div class="fl-fact">
      ${flagImg(c, 'fl-fact-flag')}
      <div class="fl-fact-body">
        <h3>${bi(c.name, c.nameCa)}</h3>
        <dl class="fl-facts">
          <dt>🏛️ Capital</dt><dd>${escapeHtml(biInline(c.capital, c.capitalCa))}</dd>
          <dt>👥 Population</dt><dd>${formatPop(c.population)}</dd>
          <dt>🏙️ Capital population</dt><dd>${formatPop(c.capitalPopulation)}</dd>
          <dt>🌍 Continent</dt><dd>${c.continent}</dd>
        </dl>
        ${c.capitalNote ? `<p class="fl-note">${escapeHtml(c.capitalNote)}</p>` : ''}
      </div>
      <div class="fl-maps" data-code="${c.code}" data-capital="${escapeHtml(c.capital)}" data-name="${escapeHtml(c.name)}"></div>
    </div>`;
}

export function mount(root: HTMLElement): () => void {
  const config = load<Config>('flags-config', { mode: 'flag-to-country', region: 'World', length: 10 });
  let keyHandler: ((e: KeyboardEvent) => void) | null = null;

  const setKeys = (fn: ((e: KeyboardEvent) => void) | null): void => {
    if (keyHandler) document.removeEventListener('keydown', keyHandler);
    keyHandler = fn;
    if (fn) document.addEventListener('keydown', fn);
  };

  /* ---------------- Setup ---------------- */
  function renderSetup(): void {
    setKeys(null);
    const streaks = getStreaks();
    const pool = inRegion(config.region);
    const mastered = pool.filter((c) => isMastered(streaks, c.code)).length;
    const pct = Math.round((mastered / pool.length) * 100);
    const quiz = config.mode !== 'learn';
    const best = quiz ? load<number | null>(bestKey(), null) : null;

    root.innerHTML = `
      <a href="#/" class="back-link">← All games</a>
      <section class="fl-setup">
        <h1>🌍 Flags of the World</h1>
        <p class="fl-sub">Learn the flags, capitals and populations of all ${countries.length} UN member states, with names in English and Catalan.</p>

        <h2>Mode</h2>
        <div class="fl-modes">
          ${MODES.map(
            (m) => `
            <button type="button" class="fl-choice ${m.id === config.mode ? 'selected' : ''}" data-mode="${m.id}" aria-pressed="${m.id === config.mode}">
              <span class="fl-choice-icon">${m.icon}</span>
              <strong>${m.title}</strong>
              <small>${m.text}</small>
            </button>`,
          ).join('')}
        </div>

        <h2>Region</h2>
        <div class="fl-chips">
          ${(['World', ...CONTINENTS] as Region[])
            .map(
              (r) => `<button type="button" class="fl-chip ${r === config.region ? 'selected' : ''}" data-region="${r}" aria-pressed="${r === config.region}">
                ${r} <small>${inRegion(r).length}</small></button>`,
            )
            .join('')}
        </div>

        ${
          quiz
            ? `<h2>Questions</h2>
               <div class="fl-chips">
                 ${([10, 20, 0] as Length[])
                   .map(
                     (l) => `<button type="button" class="fl-chip ${l === config.length ? 'selected' : ''}" data-length="${l}" aria-pressed="${l === config.length}">
                       ${l === 0 ? `All (${pool.length})` : l}</button>`,
                   )
                   .join('')}
               </div>`
            : ''
        }

        <div class="fl-progress">
          <div class="fl-progress-label">Flags mastered in ${config.region === 'World' ? 'the world' : config.region}: <strong>${mastered}/${pool.length}</strong></div>
          <div class="fl-progress-bar"><span style="width:${pct}%"></span></div>
          <small>A flag counts as mastered after ${MASTERED_AT} correct answers in a row.</small>
        </div>
        ${best !== null ? `<p class="fl-best">🏆 Best score for this quiz: ${best}%</p>` : ''}

        <button type="button" class="btn primary fl-start" id="start">${quiz ? 'Start quiz ▸' : 'Start learning ▸'}</button>
      </section>`;

    root.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((b) =>
      b.addEventListener('click', () => {
        config.mode = b.dataset.mode as Mode;
        renderSetup();
      }),
    );
    root.querySelectorAll<HTMLButtonElement>('[data-region]').forEach((b) =>
      b.addEventListener('click', () => {
        config.region = b.dataset.region as Region;
        renderSetup();
      }),
    );
    root.querySelectorAll<HTMLButtonElement>('[data-length]').forEach((b) =>
      b.addEventListener('click', () => {
        config.length = Number(b.dataset.length) as Length;
        renderSetup();
      }),
    );
    root.querySelector('#start')!.addEventListener('click', () => {
      save('flags-config', config);
      if (config.mode === 'learn') renderLearn();
      else startQuiz();
    });
  }

  const bestKey = (): string => `flags-best:${config.mode}:${config.region}:${config.length}`;

  /* ---------------- Learn ---------------- */
  function renderLearn(): void {
    setKeys(null);
    const pool = [...inRegion(config.region)].sort((a, b) => a.name.localeCompare(b.name));
    const streaks = getStreaks();
    root.innerHTML = `
      <button type="button" class="back-link linklike" id="back">← Flags menu</button>
      <div class="fl-learn-head">
        <h1>📖 ${config.region === 'World' ? 'All flags' : config.region}</h1>
        <input type="search" id="search" class="fl-search" placeholder="Search country or capital…" aria-label="Search country or capital" />
      </div>
      <div class="fl-grid" id="grid">
        ${pool
          .map(
            (c, i) => `
          <button type="button" class="fl-tile" data-i="${i}" data-search="${escapeHtml(searchText(c))}">
            ${flagImg(c)}
            <span class="fl-tile-name">${bi(c.name, c.nameCa)}${isMastered(streaks, c.code) ? ' <span title="Mastered">⭐</span>' : ''}</span>
            <small>${escapeHtml(biInline(c.capital, c.capitalCa))}</small>
          </button>`,
          )
          .join('')}
      </div>
      <p class="fl-empty" id="empty" hidden>No country matches your search.</p>`;

    root.querySelector('#back')!.addEventListener('click', renderSetup);
    const search = root.querySelector<HTMLInputElement>('#search')!;
    const tiles = [...root.querySelectorAll<HTMLElement>('.fl-tile')];
    const empty = root.querySelector<HTMLElement>('#empty')!;
    search.addEventListener('input', () => {
      const q = normalize(search.value.trim());
      let shown = 0;
      tiles.forEach((t) => {
        const ok = !q || t.dataset.search!.includes(q);
        t.hidden = !ok;
        if (ok) shown++;
      });
      empty.hidden = shown > 0;
    });
    root.querySelector('#grid')!.addEventListener('click', (e) => {
      const tile = (e.target as HTMLElement).closest<HTMLElement>('.fl-tile');
      if (tile) openDetail(pool, Number(tile.dataset.i), tiles);
    });
  }

  function openDetail(pool: Country[], start: number, tiles: HTMLElement[]): void {
    let index = start;
    const modal = document.createElement('div');
    modal.className = 'fl-modal';
    const visible = (): number[] => pool.map((_, i) => i).filter((i) => !tiles[i].hidden);

    const draw = (): void => {
      modal.innerHTML = `
        <div class="fl-modal-box" role="dialog" aria-modal="true" aria-label="${escapeHtml(biInline(pool[index].name, pool[index].nameCa))}">
          <button type="button" class="icon-btn fl-close" aria-label="Close">✕</button>
          ${factHtml(pool[index])}
          <div class="fl-modal-nav">
            <button type="button" class="btn" data-step="-1">← Previous</button>
            <button type="button" class="btn" data-step="1">Next →</button>
          </div>
        </div>`;
      mountMaps(modal);
    };
    const step = (dir: number): void => {
      const list = visible();
      const pos = list.indexOf(index);
      index = list[(pos + dir + list.length) % list.length];
      draw();
    };
    const close = (): void => {
      modal.remove();
      setKeys(null);
      tiles[index]?.focus();
    };
    draw();
    modal.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t === modal || t.closest('.fl-close')) close();
      const s = t.closest<HTMLElement>('[data-step]');
      if (s) step(Number(s.dataset.step));
    });
    setKeys((e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });
    root.appendChild(modal);
    modal.querySelector<HTMLElement>('.fl-close')!.focus();
  }

  /* ---------------- Quiz ---------------- */
  function makeQuestions(): Question[] {
    const pool = inRegion(config.region);
    const picks = shuffle(pool).slice(0, config.length || pool.length);
    return picks.map((answer) => {
      // Prefer distractors from the same continent: they look more alike and teach more.
      const same = shuffle(countries.filter((c) => c.continent === answer.continent && c !== answer));
      const other = shuffle(countries.filter((c) => c.continent !== answer.continent));
      const wrong = [...same, ...other].filter((c) => config.mode !== 'capital' || c.capital !== answer.capital).slice(0, 3);
      return { answer, options: shuffle([answer, ...wrong]) };
    });
  }

  function startQuiz(): void {
    const questions = makeQuestions();
    let current = 0;
    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    const missed: Country[] = [];

    const renderQuestion = (): void => {
      const q = questions[current];
      const mode = config.mode;
      const prompt =
        mode === 'flag-to-country'
          ? `<p class="fl-q-text">Which country does this flag belong to?</p>${flagImg(q.answer, 'fl-q-flag')}`
          : mode === 'country-to-flag'
            ? `<p class="fl-q-text">Which one is the flag of</p><p class="fl-q-country">${bi(q.answer.name, q.answer.nameCa)}</p>`
            : `<p class="fl-q-text">What is the capital of</p>${flagImg(q.answer, 'fl-q-flag small')}<p class="fl-q-country">${bi(q.answer.name, q.answer.nameCa)}</p>`;

      const option = (c: Country, i: number): string => {
        const label = mode === 'capital' ? bi(c.capital, c.capitalCa) : bi(c.name, c.nameCa);
        return mode === 'country-to-flag'
          ? `<button type="button" class="fl-opt fl-opt-flag" data-i="${i}" aria-label="Option ${i + 1}"><kbd>${i + 1}</kbd>${flagImg(c)}</button>`
          : `<button type="button" class="fl-opt" data-i="${i}"><kbd>${i + 1}</kbd>${label}</button>`;
      };

      root.innerHTML = `
        <button type="button" class="back-link linklike" id="quit">← Flags menu</button>
        <div class="fl-quiz-bar">
          <span>Question <strong>${current + 1}/${questions.length}</strong></span>
          <span>Score <strong>${score}</strong></span>
          <span>Streak <strong>${streak}🔥</strong></span>
        </div>
        <div class="fl-progress-bar thin"><span style="width:${(current / questions.length) * 100}%"></span></div>
        <section class="fl-question">${prompt}</section>
        <div class="fl-options ${mode === 'country-to-flag' ? 'flags' : ''}">${q.options.map(option).join('')}</div>
        <div id="feedback"></div>`;

      root.querySelector('#quit')!.addEventListener('click', renderSetup);
      const opts = [...root.querySelectorAll<HTMLButtonElement>('.fl-opt')];
      let answered = false;

      const answer = (i: number): void => {
        if (answered) return;
        answered = true;
        const chosen = q.options[i];
        const correct = chosen === q.answer;
        record(q.answer.code, correct);
        if (correct) {
          score++;
          streak++;
          bestStreak = Math.max(bestStreak, streak);
          sfx.match();
        } else {
          streak = 0;
          missed.push(q.answer);
          sfx.miss();
        }
        opts.forEach((b, k) => {
          b.disabled = true;
          if (q.options[k] === q.answer) b.classList.add('correct');
          else if (k === i) b.classList.add('wrong');
          if (mode === 'country-to-flag') {
            b.insertAdjacentHTML('beforeend', `<span class="fl-opt-name">${bi(q.options[k].name, q.options[k].nameCa)}</span>`);
          }
        });
        const last = current === questions.length - 1;
        root.querySelector('#feedback')!.innerHTML = `
          <div class="fl-feedback ${correct ? 'ok' : 'ko'}">
            <p class="fl-verdict">${correct ? '✅ Correct!' : `❌ Not quite. The answer is <strong>${escapeHtml(mode === 'capital' ? biInline(q.answer.capital, q.answer.capitalCa) : biInline(q.answer.name, q.answer.nameCa))}</strong>.`}</p>
            ${factHtml(q.answer)}
            <button type="button" class="btn primary" id="next">${last ? 'See results ▸' : 'Next question ▸'}</button>
          </div>`;
        mountMaps(root);
        const next = root.querySelector<HTMLButtonElement>('#next')!;
        next.addEventListener('click', goNext);
        next.focus({ preventScroll: true });
        root.querySelector('#feedback')!.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      };

      const goNext = (): void => {
        current++;
        if (current < questions.length) renderQuestion();
        else renderResults();
      };

      opts.forEach((b) => b.addEventListener('click', () => answer(Number(b.dataset.i))));
      setKeys((e) => {
        if (!answered && ['1', '2', '3', '4'].includes(e.key)) answer(Number(e.key) - 1);
        else if (answered && e.key === 'Enter' && document.activeElement?.id !== 'next') goNext();
      });
    };

    const renderResults = (): void => {
      setKeys(null);
      sfx.win();
      const pct = Math.round((score / questions.length) * 100);
      const prev = load<number | null>(bestKey(), null);
      const isRecord = prev === null || pct > prev;
      if (isRecord) save(bestKey(), pct);
      const medal = pct === 100 ? '🏆' : pct >= 80 ? '🥇' : pct >= 50 ? '👍' : '💪';
      root.innerHTML = `
        <section class="fl-results">
          <div class="fl-results-medal">${medal}</div>
          <h1>${score} / ${questions.length} correct (${pct}%)</h1>
          <p>Best streak: ${bestStreak}🔥</p>
          ${isRecord ? '<p class="fl-best">🏆 New best score for this quiz!</p>' : `<p class="fl-sub">Your best: ${prev}%</p>`}
          ${
            missed.length
              ? `<h2>Flags to review</h2>
                 <div class="fl-grid small">${missed
                   .map(
                     (c) => `<div class="fl-tile static">${flagImg(c)}<span class="fl-tile-name">${bi(c.name, c.nameCa)}</span><small>${escapeHtml(biInline(c.capital, c.capitalCa))}</small></div>`,
                   )
                   .join('')}</div>`
              : '<p>Perfect round. Every answer was right!</p>'
          }
          <div class="fl-actions">
            <button type="button" class="btn primary" id="again">Play again</button>
            <button type="button" class="btn" id="menu">Flags menu</button>
          </div>
        </section>`;
      root.querySelector('#again')!.addEventListener('click', startQuiz);
      root.querySelector('#menu')!.addEventListener('click', renderSetup);
    };

    renderQuestion();
  }

  renderSetup();
  return () => setKeys(null);
}
