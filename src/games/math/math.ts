import './math.css';
import { makeQuestion, type Carry, type Level, type Op, type Question } from './generator';
import { ANIMALS, CHEERS, VEHICLES, tr, type Animal, type Key, type Lang, type Sprite } from './i18n';
import { load, save } from '../../core/storage';
import { sfx } from '../../core/sound';

/** 'off' = no rival: only the vehicle moves, so the race can't be lost. */
type Speed = 'off' | 'slow' | 'normal' | 'fast';

interface Settings {
  ops: Op[];
  carry: Carry;
  level: Level;
  length: 10 | 15 | 20;
  speed: Speed;
}

interface Player {
  id: string;
  name: string;
  vehicle: string;
  settings: Settings;
  wins: number;
  races: number;
}

interface Mistake {
  text: string;
  answer: number;
  given: number;
}

const OPS: { id: Op; icon: string }[] = [
  { id: 'add', icon: '➕' },
  { id: 'sub', icon: '➖' },
  { id: 'mul', icon: '✖️' },
  { id: 'div', icon: '➗' },
  { id: 'mix', icon: '🧮' },
];

/** Seconds the animal needs per step of the track, before level and operation adjustments. */
const SECONDS_PER_STEP: Record<Exclude<Speed, 'off'>, number> = { slow: 14, normal: 9, fast: 6 };
const LEVEL_FACTOR: Record<Level, number> = { 1: 1, 2: 1.25, 3: 1.6 };
const OP_FACTOR: Record<Op, number> = { add: 1, sub: 1, mul: 1, div: 1.1, mix: 1.6 };

const DEFAULT_SETTINGS: Settings = { ops: ['add', 'sub'], carry: 'both', level: 1, length: 10, speed: 'slow' };

const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const spriteHtml = (s: Sprite, cls = ''): string => `<span class="mr-sprite turn-${s.turn} ${cls}" aria-hidden="true">${s.emoji}</span>`;
const capitalize = (s: string): string => s.charAt(0).toLocaleUpperCase() + s.slice(1);
const vehicleOf = (p: Player): Sprite => VEHICLES.find((v) => v.id === p.vehicle) ?? VEHICLES[0];

export function mount(root: HTMLElement): () => void {
  let lang = load<Lang>('math-lang', 'en');
  let players = load<Player[]>('math-players', []);
  let currentId = load<string | null>('math-current', null);
  let editing: Player | 'new' | null = players.length ? null : 'new';
  let keyHandler: ((e: KeyboardEvent) => void) | null = null;
  let raf = 0;
  const timers = new Set<number>();

  const t = (key: Key): string => tr(lang, key);
  const later = (fn: () => void, ms: number): void => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };
  const stopAll = (): void => {
    cancelAnimationFrame(raf);
    timers.forEach((id) => clearTimeout(id));
    timers.clear();
  };
  const setKeys = (fn: ((e: KeyboardEvent) => void) | null): void => {
    if (keyHandler) document.removeEventListener('keydown', keyHandler);
    keyHandler = fn;
    if (fn) document.addEventListener('keydown', fn);
  };
  const savePlayers = (): void => save('math-players', players);
  const current = (): Player | undefined => players.find((p) => p.id === currentId) ?? players[0];
  const opSymbols = (text: string): string => (lang === 'ca' ? text.replace(/÷/g, ':') : text);
  const nameOf = (s: Sprite): string => (lang === 'en' ? s.en : s.ca);

  /* ---------------- Setup ---------------- */
  function renderSetup(): void {
    stopAll();
    setKeys(null);
    const player = current();
    if (player) currentId = player.id;
    const st = player?.settings ?? DEFAULT_SETTINGS;
    const usesCarry = st.ops.includes('add') || st.ops.includes('sub');

    root.innerHTML = `
      <a href="#/" class="back-link">${t('allGames')}</a>
      <section class="mr-setup">
        <div class="mr-head">
          <h1>🏁 ${t('title')}</h1>
          <div class="mr-lang" role="group" aria-label="Language">
            <button type="button" class="${lang === 'en' ? 'selected' : ''}" data-lang="en" aria-pressed="${lang === 'en'}">English</button>
            <button type="button" class="${lang === 'ca' ? 'selected' : ''}" data-lang="ca" aria-pressed="${lang === 'ca'}">Català</button>
          </div>
        </div>
        <p class="mr-sub">${t('intro')}</p>

        <h2>${t('whoPlays')}</h2>
        <div class="mr-players">
          ${players
            .map(
              (p) => `
              <div class="mr-player ${p.id === player?.id ? 'selected' : ''}">
                <button type="button" class="mr-player-main" data-player="${p.id}" aria-pressed="${p.id === player?.id}">
                  ${spriteHtml(vehicleOf(p))}
                  <span class="mr-player-name">${escapeHtml(p.name)}</span>
                  <small>🏆 ${p.wins}</small>
                </button>
                <button type="button" class="mr-edit" data-edit="${p.id}" aria-label="${t('editPlayer')}: ${escapeHtml(p.name)}">✏️</button>
              </div>`,
            )
            .join('')}
          <button type="button" class="mr-player mr-add" data-new>＋ ${t('newPlayer')}</button>
        </div>
        ${editing ? playerForm() : ''}

        ${
          player && !editing
            ? `
        <h2>${t('operations')} <small>${t('opsHelp')}</small></h2>
        <div class="mr-ops">
          ${OPS.map(
            (o) => `<button type="button" class="mr-op ${st.ops.includes(o.id) ? 'selected' : ''}" data-op="${o.id}" aria-pressed="${st.ops.includes(o.id)}">
              <span class="mr-op-icon">${o.icon}</span>${t(o.id)}</button>`,
          ).join('')}
        </div>

        ${
          usesCarry
            ? `<h2>${t('carrying')}</h2>
        <div class="mr-chips">
          ${(['without', 'with', 'both'] as Carry[])
            .map((c) => `<button type="button" class="mr-chip ${st.carry === c ? 'selected' : ''}" data-carry="${c}" aria-pressed="${st.carry === c}">${t(c)}</button>`)
            .join('')}
        </div>`
            : ''
        }

        <h2>${t('level')}</h2>
        <div class="mr-chips">
          ${([1, 2, 3] as Level[])
            .map(
              (l) => `<button type="button" class="mr-chip ${st.level === l ? 'selected' : ''}" data-level="${l}" aria-pressed="${st.level === l}">
                ${'⭐'.repeat(l)} <strong>${t(`level${l}` as Key)}</strong>${
                  st.ops.some((o) => o === 'mul' || o === 'div') ? ` <small>${t(`level${l}Text` as Key)}</small>` : ''
                }</button>`,
            )
            .join('')}
        </div>

        <div class="mr-two">
          <div>
            <h2>${t('length')}</h2>
            <div class="mr-chips">
              ${[10, 15, 20]
                .map((n) => `<button type="button" class="mr-chip ${st.length === n ? 'selected' : ''}" data-length="${n}" aria-pressed="${st.length === n}">${n} <small>${t('answers')}</small></button>`)
                .join('')}
            </div>
          </div>
          <div>
            <h2>${t('speed')}</h2>
            ${st.speed === 'off' ? `<p class="mr-note">${t('offHelp')}</p>` : ''}
            <div class="mr-chips">
              ${(['off', 'slow', 'normal', 'fast'] as Speed[])
                .map((s, i) => `<button type="button" class="mr-chip ${st.speed === s ? 'selected' : ''}" data-speed="${s}" aria-pressed="${st.speed === s}">${['🚫', '🐢', '🐇', '🐆'][i]} ${t(s)}</button>`)
                .join('')}
            </div>
          </div>
        </div>

        <div class="mr-actions">
          <button type="button" class="btn primary mr-start" id="mr-start">${spriteHtml(vehicleOf(player))} ${t('start')}</button>
        </div>`
            : ''
        }
      </section>`;

    root.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((b) =>
      b.addEventListener('click', () => {
        lang = b.dataset.lang as Lang;
        save('math-lang', lang);
        renderSetup();
      }),
    );
    root.querySelectorAll<HTMLButtonElement>('[data-player]').forEach((b) =>
      b.addEventListener('click', () => {
        currentId = b.dataset.player!;
        save('math-current', currentId);
        editing = null;
        renderSetup();
      }),
    );
    root.querySelectorAll<HTMLButtonElement>('[data-edit]').forEach((b) =>
      b.addEventListener('click', () => {
        editing = players.find((p) => p.id === b.dataset.edit) ?? null;
        renderSetup();
      }),
    );
    root.querySelector('[data-new]')?.addEventListener('click', () => {
      editing = 'new';
      renderSetup();
    });
    if (editing) bindPlayerForm();
    if (!player || editing) return;

    const update = (fn: (s: Settings) => void): void => {
      fn(player.settings);
      savePlayers();
      renderSetup();
    };
    root.querySelectorAll<HTMLButtonElement>('[data-op]').forEach((b) =>
      b.addEventListener('click', () =>
        update((s) => {
          const op = b.dataset.op as Op;
          if (s.ops.includes(op)) {
            if (s.ops.length > 1) s.ops = s.ops.filter((o) => o !== op);
          } else s.ops = OPS.map((o) => o.id).filter((o) => o === op || s.ops.includes(o));
        }),
      ),
    );
    root.querySelectorAll<HTMLButtonElement>('[data-carry]').forEach((b) =>
      b.addEventListener('click', () => update((s) => (s.carry = b.dataset.carry as Carry))),
    );
    root.querySelectorAll<HTMLButtonElement>('[data-level]').forEach((b) =>
      b.addEventListener('click', () => update((s) => (s.level = Number(b.dataset.level) as Level))),
    );
    root.querySelectorAll<HTMLButtonElement>('[data-length]').forEach((b) =>
      b.addEventListener('click', () => update((s) => (s.length = Number(b.dataset.length) as Settings['length']))),
    );
    root.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((b) =>
      b.addEventListener('click', () => update((s) => (s.speed = b.dataset.speed as Speed))),
    );
    root.querySelector('#mr-start')!.addEventListener('click', () => startRace(player));
  }

  function playerForm(): string {
    const p = editing === 'new' ? null : editing;
    const chosen = p?.vehicle ?? VEHICLES[Math.floor(Math.random() * VEHICLES.length)].id;
    return `
      <form class="mr-form" autocomplete="off">
        <h3>${p ? t('editPlayer') : t('newPlayer')}</h3>
        <label class="mr-label" for="mr-name">${t('name')}</label>
        <input id="mr-name" maxlength="16" placeholder="${t('namePlaceholder')}" value="${escapeHtml(p?.name ?? '')}" />
        <p class="mr-label">${t('chooseVehicle')}</p>
        <div class="mr-vehicles" role="radiogroup" aria-label="${t('chooseVehicle')}">
          ${VEHICLES.map(
            (v) => `<button type="button" role="radio" class="mr-vehicle ${v.id === chosen ? 'selected' : ''}" data-vehicle="${v.id}" aria-checked="${v.id === chosen}" title="${nameOf(v)}">
              ${spriteHtml(v)}<small>${nameOf(v)}</small></button>`,
          ).join('')}
        </div>
        <p class="mr-error" role="alert"></p>
        <div class="mr-actions">
          <button type="submit" class="btn primary">${t('save')}</button>
          ${players.length ? `<button type="button" class="btn" data-cancel>${t('cancel')}</button>` : ''}
          ${p ? `<button type="button" class="btn mr-danger" data-remove>${t('remove')}</button>` : ''}
        </div>
      </form>`;
  }

  function bindPlayerForm(): void {
    const form = root.querySelector<HTMLFormElement>('.mr-form')!;
    const nameInput = form.querySelector<HTMLInputElement>('#mr-name')!;
    let vehicle = form.querySelector<HTMLElement>('.mr-vehicle.selected')!.dataset.vehicle!;
    form.querySelectorAll<HTMLButtonElement>('[data-vehicle]').forEach((b) =>
      b.addEventListener('click', () => {
        vehicle = b.dataset.vehicle!;
        form.querySelectorAll('[data-vehicle]').forEach((x) => {
          x.classList.toggle('selected', x === b);
          x.setAttribute('aria-checked', String(x === b));
        });
        sfx.flip();
      }),
    );
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = nameInput.value.trim();
      if (!name) {
        form.querySelector('.mr-error')!.textContent = t('needName');
        nameInput.focus();
        return;
      }
      if (editing === 'new') {
        const p: Player = {
          id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          name,
          vehicle,
          settings: structuredClone(DEFAULT_SETTINGS),
          wins: 0,
          races: 0,
        };
        players.push(p);
        currentId = p.id;
      } else if (editing) {
        editing.name = name;
        editing.vehicle = vehicle;
        currentId = editing.id;
      }
      save('math-current', currentId);
      savePlayers();
      editing = null;
      renderSetup();
    });
    form.querySelector('[data-cancel]')?.addEventListener('click', () => {
      editing = null;
      renderSetup();
    });
    form.querySelector('[data-remove]')?.addEventListener('click', () => {
      if (editing === 'new' || !editing || !confirm(t('confirmRemove'))) return;
      const id = editing.id;
      players = players.filter((p) => p.id !== id);
      savePlayers();
      editing = players.length ? null : 'new';
      renderSetup();
    });
    if (!nameInput.value) nameInput.focus();
  }

  /* ---------------- Race ---------------- */
  function startRace(player: Player): void {
    const st = player.settings;
    const vehicle = vehicleOf(player);
    const animal: Animal | null = st.speed === 'off' ? null : ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
    const opFactor = st.ops.reduce((sum, o) => sum + OP_FACTOR[o], 0) / st.ops.length;
    const totalMs = animal && st.speed !== 'off'
      ? (st.length * SECONDS_PER_STEP[st.speed] * LEVEL_FACTOR[st.level] * opFactor * 1000) / animal.pace
      : Infinity;

    let question: Question = makeQuestion(st.ops, st.level, st.carry);
    let input = '';
    let correct = 0;
    let wrong = 0;
    const mistakes: Mistake[] = [];
    let running = false;
    let locked = true;
    let elapsed = 0; // ms of racing (pauses excluded)
    let lastTick = 0;
    let finished = false;

    root.innerHTML = `
      <section class="mr-race">
        <div class="mr-race-top">
          <span class="mr-vs">${spriteHtml(vehicle)} <strong>${escapeHtml(player.name)}</strong>${
            animal ? ` <span class="mr-vs-x">vs</span> ${spriteHtml(animal)} <strong>${nameOf(animal)}</strong>` : ''
          }</span>
          <button type="button" class="btn" id="mr-pause">⏸ ${t('pause')}</button>
        </div>
        <div class="mr-track" aria-hidden="true">
          <div class="mr-lane"><div class="mr-runner" id="mr-me">${spriteHtml(vehicle, 'big')}</div><div class="mr-finish"></div></div>
          ${animal ? `<div class="mr-lane"><div class="mr-runner" id="mr-animal">${spriteHtml(animal, 'big')}</div><div class="mr-finish"></div></div>` : ''}
        </div>
        <p class="mr-progress" id="mr-progress"></p>
        <div class="mr-question" id="mr-question" aria-live="polite"></div>
        <div class="mr-feedback" id="mr-feedback" aria-live="polite"></div>
        <div class="mr-pad" id="mr-pad">
          ${['7', '8', '9', '4', '5', '6', '1', '2', '3', '⌫', '0', '✓']
            .map((k) => `<button type="button" class="mr-key ${k === '✓' ? 'ok' : k === '⌫' ? 'del' : ''}" data-k="${k}" aria-label="${k === '✓' ? t('check') : k === '⌫' ? 'Delete' : k}">${k}</button>`)
            .join('')}
        </div>
        <div class="mr-overlay" id="mr-overlay" hidden></div>
      </section>`;

    root.querySelector('.mr-race')!.scrollIntoView({ block: 'start' });
    const me = root.querySelector<HTMLElement>('#mr-me')!;
    const them = root.querySelector<HTMLElement>('#mr-animal');
    const qEl = root.querySelector<HTMLElement>('#mr-question')!;
    const fb = root.querySelector<HTMLElement>('#mr-feedback')!;
    const progress = root.querySelector<HTMLElement>('#mr-progress')!;
    const overlay = root.querySelector<HTMLElement>('#mr-overlay')!;
    const pauseBtn = root.querySelector<HTMLButtonElement>('#mr-pause')!;

    const place = (el: HTMLElement, fraction: number): void => {
      el.style.setProperty('--pos', String(Math.min(1, fraction)));
    };
    const drawQuestion = (state = ''): void => {
      qEl.className = `mr-question ${state}`;
      qEl.innerHTML = `<span>${opSymbols(question.text)} =</span> <span class="mr-answer ${input ? '' : 'empty'}">${input || '?'}</span>`;
    };
    const drawProgress = (): void => {
      progress.textContent = `${correct} / ${st.length}`;
      place(me, correct / st.length);
    };

    const tick = (now: number): void => {
      if (running) {
        elapsed += Math.max(0, now - lastTick);
        if (them) place(them, elapsed / totalMs);
        if (them && elapsed >= totalMs && !finished) {
          end(false);
          return;
        }
      }
      lastTick = now;
      raf = requestAnimationFrame(tick);
    };

    const submit = (): void => {
      if (locked || finished || !input) return;
      const given = Number(input);
      locked = true;
      if (given === question.answer) {
        correct++;
        sfx.match();
        drawQuestion('right');
        fb.className = 'mr-feedback right';
        fb.textContent = CHEERS[lang][Math.floor(Math.random() * CHEERS[lang].length)];
        drawProgress();
        if (correct >= st.length) {
          later(() => end(true), 500);
          return;
        }
        later(next, 650);
      } else {
        wrong++;
        mistakes.push({ text: question.text, answer: question.answer, given });
        sfx.miss();
        drawQuestion('wrong');
        fb.className = 'mr-feedback wrong';
        fb.innerHTML = `${t('theAnswerWas')} <strong>${question.answer}</strong>`;
        later(next, 1800);
      }
    };

    const next = (): void => {
      if (finished) return;
      question = makeQuestion(st.ops, st.level, st.carry, question.text);
      input = '';
      fb.textContent = '';
      fb.className = 'mr-feedback';
      locked = false;
      drawQuestion();
    };

    const press = (k: string): void => {
      if (locked || finished || !running) return;
      if (k === '✓') return submit();
      if (k === '⌫') input = input.slice(0, -1);
      else if (input.length < 4) input = input === '0' ? k : input + k;
      drawQuestion();
    };

    const setPaused = (paused: boolean): void => {
      if (finished) return;
      running = !paused;
      overlay.hidden = !paused;
      if (paused) {
        overlay.innerHTML = `
          <div class="mr-overlay-box">
            <h2>⏸ ${t('paused')}</h2>
            <button type="button" class="btn primary" id="mr-resume">▶ ${t('resume')}</button>
            <button type="button" class="btn" id="mr-quit">${t('quit')}</button>
          </div>`;
        overlay.querySelector('#mr-resume')!.addEventListener('click', () => setPaused(false));
        overlay.querySelector('#mr-quit')!.addEventListener('click', renderSetup);
        overlay.querySelector<HTMLButtonElement>('#mr-resume')!.focus();
      }
    };

    const end = (won: boolean): void => {
      finished = true;
      running = false;
      stopAll();
      setKeys(null);
      player.races++;
      if (won && animal) player.wins++; // trophies are for beating an animal
      savePlayers();
      if (won) sfx.win();
      else sfx.lose();
      later(() => renderResults(player, animal, won, correct, wrong, elapsed, mistakes), won ? 900 : 1200);
    };

    root.querySelectorAll<HTMLButtonElement>('[data-k]').forEach((b) => b.addEventListener('click', () => press(b.dataset.k!)));
    pauseBtn.addEventListener('click', () => setPaused(running));
    setKeys((e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape' || e.key === 'p') {
        if (!pauseBtn.disabled) setPaused(running);
        return;
      }
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') {
        e.preventDefault();
        press('⌫');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        press('✓');
      }
    });

    // Countdown, then go.
    place(me, 0);
    if (them) place(them, 0);
    drawProgress();
    qEl.className = 'mr-question countdown';
    pauseBtn.disabled = true;
    const steps: Key[] = ['ready', 'set', 'go'];
    steps.forEach((k, i) =>
      later(() => {
        qEl.textContent = t(k);
        if (i < 2) sfx.flip();
      }, i * 800),
    );
    later(() => {
      running = true;
      locked = false;
      pauseBtn.disabled = false;
      lastTick = performance.now();
      raf = requestAnimationFrame(tick);
      drawQuestion();
    }, steps.length * 800);
  }

  /* ---------------- Results ---------------- */
  function renderResults(player: Player, animal: Animal | null, won: boolean, correct: number, wrong: number, ms: number, mistakes: Mistake[]): void {
    const secs = Math.round(ms / 1000);
    const time = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    root.innerHTML = `
      <section class="mr-results ${won ? 'won' : 'lost'}">
        <div class="mr-podium">${won || !animal ? spriteHtml(vehicleOf(player), 'huge') : spriteHtml(animal, 'huge')}</div>
        <h1>${!animal ? t('finished') : won ? t('youWin') : `${capitalize(nameOf(animal))} ${t('youLose')}`}</h1>
        <div class="mr-stats">
          <div><strong>${correct}</strong><span>✅ ${t('rightAnswers')}</span></div>
          <div><strong>${wrong}</strong><span>❌ ${t('wrongAnswers')}</span></div>
          <div><strong>${time}</strong><span>⏱️ ${t('time')}</span></div>
          <div><strong>${player.wins}</strong><span>🏆 ${t('trophies')}</span></div>
        </div>
        ${
          mistakes.length
            ? `<h2>${t('review')}</h2>
          <ul class="mr-mistakes">
            ${mistakes.map((m) => `<li>${opSymbols(m.text)} = <strong>${m.answer}</strong> <s>${m.given}</s></li>`).join('')}
          </ul>`
            : `<p class="mr-perfect">${t('noMistakes')}</p>`
        }
        <div class="mr-actions">
          <button type="button" class="btn primary" id="mr-again">🏁 ${t('again')}</button>
          <button type="button" class="btn" id="mr-settings">${t('settings')}</button>
        </div>
      </section>`;
    root.querySelector('.mr-results')!.scrollIntoView({ block: 'start' });
    root.querySelector('#mr-again')!.addEventListener('click', () => startRace(player));
    root.querySelector('#mr-settings')!.addEventListener('click', renderSetup);
    root.querySelector<HTMLButtonElement>('#mr-again')!.focus();
  }

  renderSetup();
  return () => {
    stopAll();
    setKeys(null);
  };
}
