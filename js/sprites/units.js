// Спрайты войск (смотрят вправо, влево — зеркально). Два кадра анимации.

const UNIT_PAL = {
  '.': null,
  'k': '#2a1e1a', 'w': '#f1ece4', 'r': '#c4302b', 's': '#d9a77c', 'e': '#1a1a1a', 'b': '#2b1b12',
  'G': '#3f7d3a', 'g': '#2c5a29', 'D': '#3a3a48', 'd': '#26262f',
  'x': '#d0d6dc', 'h': '#8b5a2b', 'f': '#3b2a20',
  'Y': '#c8a564', 'y': '#9c7d45', 'B': '#7cc4f2', 'O': '#222222', 'o': '#666666',
  'C': '#b39a5c', 'c': '#7d6a3a',
};

const WARRIOR = [
  '...kkkk...',
  '..kwwwwk..',
  '..kwwwwk..',
  '..ksssek..',
  '..kbbbsk.x',
  '.kGGGGgkx.',
  '.kGGGGshk.',
  '..kGGGgk..',
  '..kGGGgk..',
  '..kGGGgk..',
];
const RIFLEMAN = [
  '...kkkk...',
  '..krwrwk..',
  '..kwrwrk..',
  '..ksssek..',
  '..kbbbsk..',
  '.kDDDDdk..',
  '.kDDDshxxx',
  '..kDDDdk..',
  '..kDDDdk..',
  '..kDDDdk..',
];
const FEET_A = ['..kf..kf..'];
const FEET_B = ['...kffk...'];

const JEEP = [
  '......kk........',
  '.....kook.xxxx..',
  '.....kkkkkk.....',
  '..kkkYYYYYBkk...',
  '.kYYYYYYYYYBYYk.',
  'kYYYYYYYYYYYYYYk',
  'kyyyyyyyyyyyyyyk',
  '.kkOOkkkkkkOOkk.',
];
const WHEELS_A = ['..kOOk....kOOk..'];
const WHEELS_B = ['..koOk....koOk..'];

const TANK = [
  '......kkkkkk......',
  '.....kCCcCCCkxxxxx',
  '.....kCCCCcCk.....',
  '..kkkkkkkkkkkkkk..',
  '.kCCcCCCCCcCCCCCk.',
  'kCCCCCCcCCCCCCcCCk',
  'kOOOOOOOOOOOOOOOOk',
];
const TRACKS_A = ['kOoOOoOOoOOoOOoOOk', '.kOOOOOOOOOOOOOOk.'];
const TRACKS_B = ['kOOoOOoOOoOOoOOoOk', '.kOOOOOOOOOOOOOOk.'];

function unitFrames(a, b, pal = UNIT_PAL) {
  return {
    right: [makeSprite(a, pal), makeSprite(b, pal)],
    left:  [makeSprite(mirror(a), pal), makeSprite(mirror(b), pal)],
  };
}

const UNIT_SPRITES = {
  warrior:  unitFrames([...WARRIOR, ...FEET_A], [...WARRIOR, ...FEET_B]),
  rifleman: unitFrames([...RIFLEMAN, ...FEET_A], [...RIFLEMAN, ...FEET_B]),
  jeep:     unitFrames([...JEEP, ...WHEELS_A], [...JEEP, ...WHEELS_B]),
  tank:     unitFrames([...TANK, ...TRACKS_A], [...TANK, ...TRACKS_B]),
};

// Враги — те же фигуры в другой раскраске: чёрные платки-маски, тёмно-красная одежда
const BANDIT_PAL = { ...UNIT_PAL, w: '#1e1e1e', G: '#7a2a1f', g: '#5a1d15' };
const GUNMAN_PAL = { ...UNIT_PAL, r: '#1e1e1e', w: '#4a4a4a', D: '#6b4a2a', d: '#4a321c' };
const PICKUP_PAL = { ...UNIT_PAL, Y: '#8a8a80', y: '#5f5f58', B: '#2a2a2a', o: '#444444' };

const ENEMY_SPRITES = {
  bandit:    unitFrames([...WARRIOR, ...FEET_A], [...WARRIOR, ...FEET_B], BANDIT_PAL),
  gunman:    unitFrames([...RIFLEMAN, ...FEET_A], [...RIFLEMAN, ...FEET_B], GUNMAN_PAL),
  technical: unitFrames([...JEEP, ...WHEELS_A], [...JEEP, ...WHEELS_B], PICKUP_PAL),
};

const ALL_SPRITES = { ...UNIT_SPRITES, ...ENEMY_SPRITES };
