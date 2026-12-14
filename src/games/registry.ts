/** Every game the hub knows about. Add a new entry here to list a new game. */
export interface GameDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  /** Lazily loaded so each game's code is only downloaded when played. */
  load: () => Promise<{ mount: (root: HTMLElement) => (() => void) | void }>;
}

export const games: GameDefinition[] = [
  {
    id: 'memory',
    title: 'Memory',
    description: 'Flip the cards and find all the matching pairs. Pick a theme, choose how many pairs, play solo or against a friend.',
    icon: '🃏',
    color: '#6c5ce7',
    load: () => import('./memory/memory'),
  },
  {
    id: 'flags',
    title: 'Flags of the World',
    description: 'Learn the flag, capital and population of every country, with names in English and Catalan. Browse by continent or test yourself with three kinds of quiz.',
    icon: '🌍',
    color: '#00b894',
    load: () => import('./flags/flags'),
  },
  {
    id: 'hangman',
    title: 'Hangman',
    description: 'Guess the hidden word letter by letter before the drawing is complete. Everyday vocabulary in English or Catalan, ten categories, three difficulty levels and a two-player mode.',
    icon: '🪢',
    color: '#e17055',
    load: () => import('./hangman/hangman'),
  },
  {
    id: 'math',
    title: 'Math Race',
    description: 'Practise additions, subtractions, multiplications, divisions and mixed operations. Every right answer moves your vehicle forward in a race against a funny animal. In English and Catalan.',
    icon: '🏁',
    color: '#0984e3',
    load: () => import('./math/math'),
  },
];

export const comingSoon = [
  { title: 'More games', icon: '✨', description: 'New games are on the way. Stay tuned!' },
];
