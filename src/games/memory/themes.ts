import { countries, CONTINENTS } from '../flags/data';
import { flagUrl } from '../../core/flagUrl';

export interface CardItem {
  /** Inner HTML for the card face. */
  html: string;
  /** Accessible name. */
  label: string;
  /** Optional sub-group, used to filter a theme (e.g. continent). */
  group?: string;
}

export interface MemoryTheme {
  id: string;
  name: string;
  icon: string;
  items: CardItem[];
  /** If set, the player can limit the theme to one of these groups. */
  groups?: string[];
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
    groups: CONTINENTS,
    items: countries.map((c) => ({
      label: c.name === c.nameCa ? c.name : `${c.name} / ${c.nameCa}`,
      group: c.continent,
      html:
        `<img class="flag" src="${flagUrl(c.code)}" alt="" /><span class="flag-name">${c.name}</span>` +
        (c.nameCa !== c.name ? `<span class="flag-name-ca" lang="ca">${c.nameCa}</span>` : ''),
    })),
  },
];
