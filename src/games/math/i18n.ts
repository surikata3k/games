/** Texts for Math Race in English and Catalan. */
export type Lang = 'en' | 'ca';

const T = {
  title: ['Math Race', 'Cursa de Càlcul'],
  intro: [
    'Every right answer moves your vehicle forward. Can you beat the animal to the finish line?',
    'Cada resposta correcta fa avançar el teu vehicle. Arribaràs a la meta abans que l’animal?',
  ],
  whoPlays: ['Who’s playing?', 'Qui juga?'],
  newPlayer: ['New player', 'Nou jugador'],
  editPlayer: ['Edit player', 'Edita el jugador'],
  name: ['Name', 'Nom'],
  namePlaceholder: ['Your name', 'El teu nom'],
  chooseVehicle: ['Choose your vehicle', 'Tria el teu vehicle'],
  save: ['Save', 'Desa'],
  cancel: ['Cancel', 'Cancel·la'],
  remove: ['Delete player', 'Esborra el jugador'],
  confirmRemove: ['Delete this player and their trophies?', 'Vols esborrar aquest jugador i els seus trofeus?'],
  needName: ['Write a name first.', 'Primer escriu un nom.'],
  operations: ['Operations', 'Operacions'],
  opsHelp: ['Pick one or more.', 'Tria’n una o més.'],
  add: ['Additions', 'Sumes'],
  sub: ['Subtractions', 'Restes'],
  mul: ['Multiplications', 'Multiplicacions'],
  div: ['Divisions', 'Divisions'],
  mix: ['Mixed operations', 'Operacions combinades'],
  carrying: ['Carrying in additions and subtractions', 'Portant en sumes i restes'],
  without: ['Without carrying', 'Sense portar'],
  with: ['With carrying', 'Portant'],
  both: ['Both', 'De tot'],
  level: ['Numbers', 'Nombres'],
  level1: ['Up to 20', 'Fins a 20'],
  level2: ['Up to 100', 'Fins a 100'],
  level3: ['Up to 1000', 'Fins a 1000'],
  level1Text: ['Tables of 2, 5 and 10', 'Taules del 2, 5 i 10'],
  level2Text: ['All tables up to 10', 'Totes les taules fins al 10'],
  level3Text: ['Two digits × one digit', 'Dues xifres × una xifra'],
  length: ['Race length', 'Llargada de la cursa'],
  answers: ['right answers', 'encerts'],
  speed: ['Rival animal', 'Animal rival'],
  off: ['No rival', 'Sense rival'],
  offHelp: [
    'Only your vehicle moves: take your time, you can’t lose. Trophies are only won against an animal.',
    'Només es mou el teu vehicle: pots anar amb calma, no es pot perdre. Els trofeus només es guanyen contra un animal.',
  ],
  finished: ['You reached the finish line! 🏁', 'Has arribat a la meta! 🏁'],
  slow: ['Slow', 'Lenta'],
  normal: ['Normal', 'Normal'],
  fast: ['Fast', 'Ràpida'],
  start: ['Start the race!', 'Comença la cursa!'],
  allGames: ['← All games', '← Tots els jocs'],
  ready: ['Ready…', 'Preparats…'],
  set: ['Set…', 'Llestos…'],
  go: ['Go!', 'Ja!'],
  pause: ['Pause', 'Pausa'],
  paused: ['Paused', 'En pausa'],
  resume: ['Keep racing', 'Continua'],
  quit: ['Quit race', 'Surt de la cursa'],
  check: ['Check', 'Comprova'],
  youWin: ['You won the race! 🏆', 'Has guanyat la cursa! 🏆'],
  youLose: ['won this time!', 'ha guanyat aquesta vegada!'],
  rightAnswers: ['Right', 'Encerts'],
  wrongAnswers: ['Wrong', 'Errors'],
  time: ['Time', 'Temps'],
  review: ['Let’s review the mistakes', 'Repassem els errors'],
  noMistakes: ['No mistakes at all. Amazing! ⭐', 'Cap error. Increïble! ⭐'],
  again: ['Race again', 'Una altra cursa'],
  settings: ['Change settings', 'Canvia la configuració'],
  trophies: ['Trophies', 'Trofeus'],
  against: ['Today you race against', 'Avui corres contra'],
  theAnswerWas: ['The answer is', 'La resposta és'],
} satisfies Record<string, [string, string]>;

export type Key = keyof typeof T;
export const tr = (lang: Lang, key: Key): string => T[key][lang === 'en' ? 0 : 1];

export const CHEERS: Record<Lang, string[]> = {
  en: ['Great!', 'Well done!', 'Super!', 'Brilliant!', 'Yes!', 'Awesome!', 'Keep going!', 'Fantastic!'],
  ca: ['Molt bé!', 'Genial!', 'Súper!', 'Fantàstic!', 'Sí!', 'Boníssim!', 'Endavant!', 'Increïble!'],
};

export interface Sprite {
  id: string;
  emoji: string;
  en: string;
  ca: string;
  /** How to turn the emoji so it faces right (most vehicle and animal emoji face left). */
  turn: 'flip' | 'none' | 'rocket';
}

export const VEHICLES: Sprite[] = [
  { id: 'car', emoji: '🚗', en: 'Car', ca: 'Cotxe', turn: 'flip' },
  { id: 'racecar', emoji: '🏎️', en: 'Racing car', ca: 'Cotxe de curses', turn: 'flip' },
  { id: 'police', emoji: '🚓', en: 'Police car', ca: 'Cotxe de policia', turn: 'flip' },
  { id: 'fire', emoji: '🚒', en: 'Fire engine', ca: 'Camió de bombers', turn: 'flip' },
  { id: 'bus', emoji: '🚌', en: 'Bus', ca: 'Autobús', turn: 'flip' },
  { id: 'tractor', emoji: '🚜', en: 'Tractor', ca: 'Tractor', turn: 'flip' },
  { id: 'bike', emoji: '🚲', en: 'Bike', ca: 'Bicicleta', turn: 'flip' },
  { id: 'motorbike', emoji: '🏍️', en: 'Motorbike', ca: 'Moto', turn: 'flip' },
  { id: 'train', emoji: '🚂', en: 'Train', ca: 'Tren', turn: 'flip' },
  { id: 'helicopter', emoji: '🚁', en: 'Helicopter', ca: 'Helicòpter', turn: 'flip' },
  { id: 'rocket', emoji: '🚀', en: 'Rocket', ca: 'Coet', turn: 'rocket' },
  { id: 'ufo', emoji: '🛸', en: 'Flying saucer', ca: 'Plat volador', turn: 'none' },
];

export interface Animal extends Sprite {
  /** Small speed difference so each animal feels a bit different (1 = normal). */
  pace: number;
}

export const ANIMALS: Animal[] = [
  { id: 'snail', emoji: '🐌', en: 'Lightning the Snail', ca: 'el Cargol Llamp', turn: 'flip', pace: 0.95 },
  { id: 'turtle', emoji: '🐢', en: 'Turbo the Turtle', ca: 'la Tortuga Turbo', turn: 'flip', pace: 0.95 },
  { id: 'sloth', emoji: '🦥', en: 'Zoom the Sloth', ca: 'el Peresós Zum', turn: 'flip', pace: 0.9 },
  { id: 'pig', emoji: '🐖', en: 'Oinky the Pig', ca: 'la Porqueta Oinc', turn: 'flip', pace: 1 },
  { id: 'duck', emoji: '🦆', en: 'Quackers the Duck', ca: 'l’Ànec Quac', turn: 'flip', pace: 1 },
  { id: 'hen', emoji: '🐓', en: 'Cocky the Rooster', ca: 'el Gall Quiquiriquic', turn: 'flip', pace: 1 },
  { id: 'elephant', emoji: '🐘', en: 'Trumpet the Elephant', ca: 'l’Elefant Trompeta', turn: 'flip', pace: 1 },
  { id: 'penguin', emoji: '🐧', en: 'Wobbly the Penguin', ca: 'el Pingüí Tentines', turn: 'none', pace: 0.95 },
  { id: 'kangaroo', emoji: '🦘', en: 'Boing the Kangaroo', ca: 'el Cangur Boing', turn: 'flip', pace: 1.1 },
  { id: 'rabbit', emoji: '🐇', en: 'Zippy the Rabbit', ca: 'el Conill Llampec', turn: 'flip', pace: 1.1 },
  { id: 'cow', emoji: '🐄', en: 'Daisy the Cow', ca: 'la Vaca Margarida', turn: 'flip', pace: 1 },
  { id: 'llama', emoji: '🦙', en: 'Lola the Llama', ca: 'la Llama Lola', turn: 'flip', pace: 1.05 },
];
