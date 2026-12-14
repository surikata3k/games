import { load, save } from './storage';

type ColorScheme = 'light' | 'dark';

const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

let scheme: ColorScheme = load<ColorScheme>('scheme', prefersDark ? 'dark' : 'light');
let soundOn: boolean = load<boolean>('sound', true);

export function isSoundOn(): boolean {
  return soundOn;
}

function applyScheme(button: HTMLButtonElement): void {
  document.documentElement.dataset.theme = scheme;
  button.textContent = scheme === 'dark' ? '☀️' : '🌙';
  button.title = scheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
}

function applySound(button: HTMLButtonElement): void {
  button.textContent = soundOn ? '🔊' : '🔇';
  button.title = soundOn ? 'Mute sounds' : 'Turn sounds on';
  button.setAttribute('aria-pressed', String(soundOn));
}

export function initSettings(): void {
  const themeBtn = document.querySelector<HTMLButtonElement>('#theme-toggle')!;
  const soundBtn = document.querySelector<HTMLButtonElement>('#sound-toggle')!;
  applyScheme(themeBtn);
  applySound(soundBtn);

  themeBtn.addEventListener('click', () => {
    scheme = scheme === 'dark' ? 'light' : 'dark';
    save('scheme', scheme);
    applyScheme(themeBtn);
  });
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    save('sound', soundOn);
    applySound(soundBtn);
  });
}
