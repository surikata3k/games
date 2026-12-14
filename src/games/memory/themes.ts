import { flagItems } from './flags';

export interface CardItem {
  /** Inner HTML for the card face. */
  html: string;
  /** Accessible name. */
  label: string;
}

export interface MemoryTheme {
  id: string;
  name: string;
  icon: string;
  items: CardItem[];
}

function emoji(list: string): CardItem[] {
  return list
    .trim()
    .split(/\s+/)
    .map((entry) => {
      const [char, ...name] = entry.split(':');
      return { html: `<span class="emoji">${char}</span>`, label: name.join(' ').replace(/_/g, ' ') };
    });
}

export const themes: MemoryTheme[] = [
  {
    id: 'animals',
    name: 'Animals',
    icon: '🐼',
    items: emoji(`
      🐶:dog 🐱:cat 🐭:mouse 🐹:hamster 🐰:rabbit 🦊:fox 🐻:bear 🐼:panda 🐨:koala 🐯:tiger
      🦁:lion 🐮:cow 🐷:pig 🐸:frog 🐵:monkey 🐔:chicken 🐧:penguin 🐦:bird 🦆:duck 🦉:owl
      🐴:horse 🦄:unicorn 🐝:bee 🦋:butterfly 🐢:turtle 🐍:snake 🐙:octopus 🐬:dolphin 🐳:whale
      🦒:giraffe 🐘:elephant 🦓:zebra
    `),
  },
  {
    id: 'food',
    name: 'Food & Fruits',
    icon: '🍕',
    items: emoji(`
      🍎:apple 🍐:pear 🍊:orange 🍋:lemon 🍌:banana 🍉:watermelon 🍇:grapes 🍓:strawberry
      🍒:cherries 🍑:peach 🥭:mango 🍍:pineapple 🥥:coconut 🥝:kiwi 🍅:tomato 🥑:avocado
      🥕:carrot 🌽:corn 🥦:broccoli 🍄:mushroom 🧀:cheese 🍕:pizza 🍔:burger 🍟:fries
      🌭:hot_dog 🌮:taco 🍩:doughnut 🍪:cookie 🎂:cake 🍦:ice_cream 🍫:chocolate 🧁:cupcake 🍿:popcorn
    `),
  },
  {
    id: 'space',
    name: 'Space',
    icon: '🚀',
    items: emoji(`
      🚀:rocket 🛸:flying_saucer 🌍:earth 🌕:full_moon 🌑:new_moon 🌙:crescent_moon ☀️:sun
      ⭐:star 🌟:glowing_star 💫:dizzy_star ☄️:comet 🪐:planet 👽:alien 🛰️:satellite
      🌌:milky_way 🔭:telescope 🧑‍🚀:astronaut 🌠:shooting_star 🌓:half_moon 👾:space_invader
      🌞:sun_face 🌝:moon_face
    `),
  },
  {
    id: 'sports',
    name: 'Sports',
    icon: '⚽',
    items: emoji(`
      ⚽:football 🏀:basketball 🏈:american_football ⚾:baseball 🥎:softball 🎾:tennis
      🏐:volleyball 🏉:rugby 🥏:frisbee 🎱:pool 🏓:ping_pong 🏸:badminton 🏒:ice_hockey
      🏑:field_hockey 🥍:lacrosse 🏏:cricket ⛳:golf 🏹:archery 🎣:fishing 🥊:boxing
      🥋:martial_arts ⛸️:ice_skate 🎿:skis 🛹:skateboard 🏆:trophy 🥇:gold_medal
    `),
  },
  {
    id: 'flags',
    name: 'World Flags',
    icon: '🏳️',
    items: flagItems,
  },
];
