// Спрайты главного героя: красно-белая куфия (шемаг) с чёрным агалем,
// светлый тоуб, полосатая футболка у ворота, усы, тёмные чётки с кисточкой.
// Размер кадра 16x24.

const HERO_PAL = {
  '.': null,
  'k': '#2a1e1a', // контур
  'A': '#141414', // агаль / кисточка
  'r': '#c4302b', // красная клетка куфии
  'w': '#f1ece4', // белая клетка куфии
  's': '#d9a77c', // кожа
  'S': '#b9835a', // тень кожи
  'e': '#1a1a1a', // глаза
  'm': '#2b1b12', // усы
  't': '#cfccc1', // тоуб
  'T': '#a6a398', // тень тоуба
  'n': '#1e1e1e', // полоска футболки
  'o': '#2a2a35', // бусины чёток
  'g': '#cfd3d8', // серебряная вставка чёток
  'f': '#3b2a20', // обувь
};

const HEAD_DOWN = [
  '.....kkkkkk.....',
  '....krwrwrwk....',
  '...kwrwrwrwrk...',
  '...kAAAAAAAAk...',
  '..krwrwrwrwrwk..',
  '..krksssssskwk..',
  '..kwkseSseskrk..',
  '..krksSmmSskwk..',
  '..kwksssmsskrk..',
  '..krwkSSSSkwrk..',
];
const BODY_DOWN = [
  '.krwrwknnkwrwrk.',
  'krwrwrkwwkrwrwrk',
  'kwrwrwknnkwrwrwk',
  'ksswrwktTkrwrwtk', // рука с чётками
  'kotrwrktTkwrwrtk',
  'kotwrwktTkrwrwtk',
  'kgtkrwktTkwrktTk',
  'kotTkrktTkrkTtsk',
  'kAttTkttTtkTttsk',
  'kAtttTttTttTtttk',
  '.ktttTttTttTttk.',
  '.ktttTttTttTttk.',
];
const LEGS_DOWN = [
  ['.kTTTTTTTTTTTTk.', '...kffk..kffk...'],
  ['.kTTTTTTTTTTTTk.', '..kffk...kffk...'],
  ['.kTTTTTTTTTTTTk.', '...kffk...kffk..'],
];

const HEAD_UP = [
  '.....kkkkkk.....',
  '....krwrwrwk....',
  '...kwrwrwrwrk...',
  '...kAAAAAAAAk...',
  '..krwrwrwrwrwk..',
  '..kwrwrwrwrwrk..',
  '..krwrwrwrwrwk..',
  '..kwrwrwrwrwrk..',
  '..krwrwrwrwrwk..',
  '..kwrwrwrwrwrk..',
];
const BODY_UP = [
  '.krwrwrwrwrwrwk.',
  'krwrwrwrwrwrwrwk',
  'ktwrwrwrwrwrwrtk',
  'ktrwrwrwrwrwrwtk',
  'ktTwrwrwrwrwrTtk',
  'ktTkrwrwrwrwkTtk',
  'ktTtkwrwrwrkttTk',
  'kstTtkkkkkktTtsk',
  'kttTttTttTttTttk',
  'kttTttTttTttTttk',
  '.ktTttTttTttTtk.',
  '.ktTttTttTttTtk.',
];

const HEAD_SIDE = [
  '.....kkkkkk.....',
  '....krwrwrwk....',
  '...kwrwrwrwrk...',
  '...kAAAAAAAAk...',
  '..krwrwrwrwrwk..',
  '..kwrwrksssssk..',
  '..krwrwksssesk..',
  '..kwrwrksssmmk..',
  '..krwrwksSsmsk..',
  '..kwrwrwkSSSk...',
];
const BODY_SIDE = [
  '..krwrwrktnnk...',
  '..kwrwrwktwwk...',
  '..krwrwrktnntk..',
  '..kwrwrktttssk..', // рука вперёд
  '..krwrkttTtkok..',
  '..kwrktttTtkgk..',
  '...kktttTttkok..',
  '...ktttTtttkAk..',
  '...ktttTtttkAk..',
  '...kttTtttTtk...',
  '...kttTtttTtk...',
  '...kttTtttTtk...',
];
const LEGS_SIDE = [
  ['...kTTTTTTTTk...', '....kfffffk.....'],
  ['..kTTTTTTTTTk...', '..kffk...kffk...'],
  ['...kTTTTTTTTk...', '....kffffk......'],
];

// Кадры: 0 — стоит, 1 и 2 — шаги
const HERO = { down: [], up: [], left: [], right: [] };
for (let i = 0; i < 3; i++) {
  HERO.down.push(makeSprite([...HEAD_DOWN, ...BODY_DOWN, ...LEGS_DOWN[i]], HERO_PAL));
  HERO.up.push(makeSprite([...HEAD_UP, ...BODY_UP, ...LEGS_DOWN[i]], HERO_PAL));
  const side = [...HEAD_SIDE, ...BODY_SIDE, ...LEGS_SIDE[i]];
  HERO.right.push(makeSprite(side, HERO_PAL));
  HERO.left.push(makeSprite(mirror(side), HERO_PAL));
}
