/** General vocabulary for Hangman: [English word, Catalan translation]. Letters A–Z only in the English word. */
export type Word = [en: string, ca: string];

export interface Category {
  id: string;
  title: string;
  icon: string;
  words: Word[];
}

export const CATEGORIES: Category[] = [
  {
    id: 'animals', title: 'Animals', icon: '🐾',
    words: [
      ['cat', 'gat'], ['dog', 'gos'], ['horse', 'cavall'], ['rabbit', 'conill'], ['elephant', 'elefant'],
      ['giraffe', 'girafa'], ['monkey', 'mico'], ['tiger', 'tigre'], ['lion', 'lleó'], ['zebra', 'zebra'],
      ['dolphin', 'dofí'], ['whale', 'balena'], ['penguin', 'pingüí'], ['eagle', 'àguila'], ['owl', 'òliba'],
      ['turtle', 'tortuga'], ['snake', 'serp'], ['frog', 'granota'], ['butterfly', 'papallona'], ['squirrel', 'esquirol'],
      ['kangaroo', 'cangur'], ['crocodile', 'cocodril'], ['octopus', 'pop'], ['spider', 'aranya'], ['sheep', 'ovella'],
      ['donkey', 'ruc'], ['camel', 'camell'], ['bee', 'abella'], ['mouse', 'ratolí'], ['duck', 'ànec'],
    ],
  },
  {
    id: 'food', title: 'Food', icon: '🍎',
    words: [
      ['bread', 'pa'], ['cheese', 'formatge'], ['apple', 'poma'], ['banana', 'plàtan'], ['orange', 'taronja'],
      ['lemon', 'llimona'], ['strawberry', 'maduixa'], ['tomato', 'tomàquet'], ['potato', 'patata'], ['carrot', 'pastanaga'],
      ['onion', 'ceba'], ['rice', 'arròs'], ['pasta', 'pasta'], ['butter', 'mantega'], ['honey', 'mel'],
      ['egg', 'ou'], ['chicken', 'pollastre'], ['sandwich', 'entrepà'], ['chocolate', 'xocolata'], ['cookie', 'galeta'],
      ['pizza', 'pizza'], ['soup', 'sopa'], ['salad', 'amanida'], ['pepper', 'pebrot'], ['cucumber', 'cogombre'],
      ['pineapple', 'pinya'], ['watermelon', 'síndria'], ['grape', 'raïm'], ['cherry', 'cirera'], ['yogurt', 'iogurt'],
    ],
  },
  {
    id: 'home', title: 'Home', icon: '🏠',
    words: [
      ['house', 'casa'], ['kitchen', 'cuina'], ['bedroom', 'dormitori'], ['bathroom', 'bany'], ['window', 'finestra'],
      ['door', 'porta'], ['table', 'taula'], ['chair', 'cadira'], ['sofa', 'sofà'], ['mirror', 'mirall'],
      ['pillow', 'coixí'], ['blanket', 'manta'], ['lamp', 'làmpada'], ['carpet', 'catifa'], ['shelf', 'prestatge'],
      ['fridge', 'nevera'], ['oven', 'forn'], ['spoon', 'cullera'], ['fork', 'forquilla'], ['knife', 'ganivet'],
      ['plate', 'plat'], ['cup', 'tassa'], ['bottle', 'ampolla'], ['stairs', 'escales'], ['garden', 'jardí'],
      ['roof', 'teulada'], ['key', 'clau'], ['curtain', 'cortina'], ['wardrobe', 'armari'], ['towel', 'tovallola'],
    ],
  },
  {
    id: 'nature', title: 'Nature', icon: '🌳',
    words: [
      ['tree', 'arbre'], ['flower', 'flor'], ['river', 'riu'], ['mountain', 'muntanya'], ['forest', 'bosc'],
      ['ocean', 'oceà'], ['beach', 'platja'], ['island', 'illa'], ['desert', 'desert'], ['volcano', 'volcà'],
      ['rain', 'pluja'], ['snow', 'neu'], ['cloud', 'núvol'], ['rainbow', 'arc de Sant Martí'], ['thunder', 'tro'],
      ['wind', 'vent'], ['storm', 'tempesta'], ['sun', 'sol'], ['moon', 'lluna'], ['star', 'estrella'],
      ['lake', 'llac'], ['waterfall', 'cascada'], ['leaf', 'fulla'], ['grass', 'herba'], ['stone', 'pedra'],
      ['sky', 'cel'], ['valley', 'vall'], ['sunset', 'posta de sol'], ['earthquake', 'terratrèmol'], ['planet', 'planeta'],
    ],
  },
  {
    id: 'jobs', title: 'Jobs', icon: '👩‍🔧',
    words: [
      ['doctor', 'metge'], ['nurse', 'infermer'], ['teacher', 'mestre'], ['farmer', 'pagès'], ['baker', 'forner'],
      ['chef', 'cuiner'], ['pilot', 'pilot'], ['driver', 'conductor'], ['painter', 'pintor'], ['singer', 'cantant'],
      ['dancer', 'ballarí'], ['writer', 'escriptor'], ['lawyer', 'advocat'], ['dentist', 'dentista'], ['engineer', 'enginyer'],
      ['scientist', 'científic'], ['firefighter', 'bomber'], ['waiter', 'cambrer'], ['plumber', 'lampista'], ['mechanic', 'mecànic'],
      ['astronaut', 'astronauta'], ['journalist', 'periodista'], ['architect', 'arquitecte'], ['carpenter', 'fuster'], ['fisherman', 'pescador'],
      ['gardener', 'jardiner'], ['librarian', 'bibliotecari'], ['photographer', 'fotògraf'], ['vet', 'veterinari'], ['butcher', 'carnisser'],
    ],
  },
  {
    id: 'body', title: 'Body', icon: '🖐️',
    words: [
      ['head', 'cap'], ['hair', 'cabell'], ['eye', 'ull'], ['ear', 'orella'], ['nose', 'nas'],
      ['mouth', 'boca'], ['tooth', 'dent'], ['tongue', 'llengua'], ['neck', 'coll'], ['shoulder', 'espatlla'],
      ['arm', 'braç'], ['elbow', 'colze'], ['hand', 'mà'], ['finger', 'dit'], ['knee', 'genoll'],
      ['leg', 'cama'], ['foot', 'peu'], ['heart', 'cor'], ['stomach', 'estómac'], ['brain', 'cervell'],
      ['back', 'esquena'], ['chin', 'barbeta'], ['cheek', 'galta'], ['eyebrow', 'cella'], ['thumb', 'polze'],
      ['ankle', 'turmell'], ['skin', 'pell'], ['skeleton', 'esquelet'], ['forehead', 'front'], ['eyelash', 'pestanya'],
    ],
  },
  {
    id: 'clothes', title: 'Clothes', icon: '👕',
    words: [
      ['shirt', 'camisa'], ['trousers', 'pantalons'], ['skirt', 'faldilla'], ['dress', 'vestit'], ['jacket', 'jaqueta'],
      ['coat', 'abric'], ['sweater', 'jersei'], ['scarf', 'bufanda'], ['gloves', 'guants'], ['hat', 'barret'],
      ['cap', 'gorra'], ['socks', 'mitjons'], ['shoes', 'sabates'], ['boots', 'botes'], ['belt', 'cinturó'],
      ['pyjamas', 'pijama'], ['tie', 'corbata'], ['sandals', 'sandàlies'], ['pocket', 'butxaca'], ['button', 'botó'],
      ['glasses', 'ulleres'], ['necklace', 'collaret'], ['ring', 'anell'], ['bracelet', 'braçalet'], ['uniform', 'uniforme'],
      ['swimsuit', 'banyador'], ['raincoat', 'impermeable'], ['slippers', 'sabatilles'], ['handbag', 'bossa de mà'], ['earrings', 'arracades'],
    ],
  },
  {
    id: 'transport', title: 'Transport', icon: '🚲',
    words: [
      ['car', 'cotxe'], ['bus', 'autobús'], ['train', 'tren'], ['plane', 'avió'], ['bicycle', 'bicicleta'],
      ['motorbike', 'moto'], ['ship', 'vaixell'], ['truck', 'camió'], ['taxi', 'taxi'], ['subway', 'metro'],
      ['helicopter', 'helicòpter'], ['rocket', 'coet'], ['tractor', 'tractor'], ['scooter', 'patinet'], ['ambulance', 'ambulància'],
      ['tram', 'tramvia'], ['submarine', 'submarí'], ['airport', 'aeroport'], ['station', 'estació'], ['bridge', 'pont'],
      ['road', 'carretera'], ['tunnel', 'túnel'], ['ticket', 'bitllet'], ['wheel', 'roda'], ['engine', 'motor'],
      ['sailboat', 'veler'], ['caravan', 'caravana'], ['balloon', 'globus'], ['boat', 'barca'], ['passenger', 'passatger'],
    ],
  },
  {
    id: 'school', title: 'School', icon: '🎒',
    words: [
      ['book', 'llibre'], ['pencil', 'llapis'], ['eraser', 'goma'], ['ruler', 'regle'], ['notebook', 'llibreta'],
      ['backpack', 'motxilla'], ['classroom', 'aula'], ['homework', 'deures'], ['exam', 'examen'], ['lesson', 'lliçó'],
      ['student', 'alumne'], ['library', 'biblioteca'], ['scissors', 'tisores'], ['glue', 'cola'], ['map', 'mapa'],
      ['desk', 'pupitre'], ['blackboard', 'pissarra'], ['playground', 'pati'], ['calculator', 'calculadora'], ['dictionary', 'diccionari'],
      ['alphabet', 'alfabet'], ['science', 'ciència'], ['history', 'història'], ['music', 'música'], ['geography', 'geografia'],
      ['computer', 'ordinador'], ['question', 'pregunta'], ['answer', 'resposta'], ['holiday', 'vacances'], ['timetable', 'horari'],
    ],
  },
  {
    id: 'hobbies', title: 'Sports & Hobbies', icon: '⚽',
    words: [
      ['football', 'futbol'], ['tennis', 'tennis'], ['basketball', 'bàsquet'], ['swimming', 'natació'], ['cycling', 'ciclisme'],
      ['chess', 'escacs'], ['guitar', 'guitarra'], ['piano', 'piano'], ['drums', 'bateria'], ['painting', 'pintura'],
      ['reading', 'lectura'], ['cooking', 'cuina'], ['dancing', 'dansa'], ['skiing', 'esquí'], ['surfing', 'surf'],
      ['hiking', 'excursionisme'], ['running', 'cursa'], ['golf', 'golf'], ['volleyball', 'voleibol'], ['baseball', 'beisbol'],
      ['karate', 'karate'], ['yoga', 'ioga'], ['camping', 'càmping'], ['fishing', 'pesca'], ['photography', 'fotografia'],
      ['gardening', 'jardineria'], ['puzzle', 'trencaclosques'], ['skateboard', 'monopatí'], ['boxing', 'boxa'], ['climbing', 'escalada'],
    ],
  },
];
