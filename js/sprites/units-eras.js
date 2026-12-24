// Войска и враги по эпохам: сабли → автоматы → спецназ → экзоскелеты → плазма.
// Набор кадров строится при первом обращении. Ключ: «сторона:тип@эпоха».

const SHIELD = [
  '...kkkk...', '..kHHHHk..', '..kHHHHHk.', '..kVVVVkzz', '..ksssk.zZ',
  '.kUUUUukzZ', '.kUPUUhhzZ', '..kUUUukzZ', '..kUuUukzz', '..kUuUuk..',
];
const SOLDIER = [
  '...kkkk...', '..kHHHHk..', '..kHHHHHk.', '..kVVVVk..', '..ksssk...',
  '.kUUUUuk..', '.kUPUUhxxx', '..kUUUuk..', '..kUuUuk..', '..kUuUuk..',
];
const MRAP = [
  '......kkkxxxx...', '..kkkkkkkkkk....', '.kYYYYYkBBBkk...', '.kYYYYYkBBBYYkk.',
  'kYYPYYYYYYYYYYYk', 'kYYYYYYYYYYYYYYk', 'kyyyyyyyyyyyyyyk', '.kkOOkkkkkkOOkk.',
];
const HOVERJEEP = [
  '.......kkk......', '......kBBBkxxxx.', '..kkkkBBBBBkk...', '.kYYYYYYYYYYYkk.',
  'kYYPPYYYYYYYYYYk', '.kyyyyyyyyyyyyk.', '..kkkkkkkkkkkk..', '..NN..NNNN..NN..',
];
const JGLOW_A = ['...N...NN...N...'], JGLOW_B = ['..N...N..N...N..'];
const MODERN_TANK = [
  '.....kkkkkkk......', '....kCCCCCCCkxxxxx', '...kCCCPCCCCkk....', '..kkkkkkkkkkkkkkk.',
  '.kCCcCCCCCcCCCCCk.', 'kCCCCCCcCCCCCCcCCk', 'kOOOOOOOOOOOOOOOOk',
];
const HOVERTANK = [
  '......kkkkk.......', '.....kCCBCCkxxxxxx', '...kkkkkkkkkkkk...', '..kCCCCCCCCCCCCk..',
  '.kCCPPCCCCCCPPCCk.', 'kcccccccccccccccck', '.kkkkkkkkkkkkkkkk.',
];
const TGLOW_A = ['..NNNN......NNNN..'], TGLOW_B = ['...NN..NNNN..NN...'];
const HELI = [
  '..........kk........', 'kk......kkkkkk......', 'kCk....kCCCCBBk.....', 'kCCkkkkCCCCCBBBk....',
  '.kCCCCCCCPCCCCCk....', '..kkkkkcccccccck....', '.......kkkkkkkkxx...', '......kk..kk........',
];
const ROTOR_A = ['...xxxxxxxxxxxxxxxx.'], ROTOR_B = ['.......xxxxxxxx.....'];
const MECH = [
  '...kkkkkkk....', '..kCCCCCCCk...', '..kCVVVVVCkxxx', '..kCCCCCCCk...', '.kkkCCPCCkkk..',
  '.kCkCCCCCkCkxx', '.kkkkkkkkkkk..', '...kck.kck....', '...kck.kck....',
];
const MFEET_A = ['..kkkk.kkkk...'], MFEET_B = ['...kkk.kkkkk..'];
const UFO = [
  '......kkkkkk......', '.....kBBBBBBk.....', '....kBBVBBVBBk....', '..kkkkkkkkkkkkkk..',
  '.kCCPCCPCCPCCPCCk.', 'kcccccccccccccccck', '..kkkkkkkkkkkkkk..',
];
const UGLOW_A = ['.....NN..NN..N....'], UGLOW_B = ['....N..NN..NN.....'];

// Цвета сторон. H — шлем, V — визор, U/u — форма, P — нашивка, z/Z — щит,
// Y/y — корпус машины, C/c — корпус танка, B — стекло, N — свечение
const SIDE_PAL = {
  me: [
    {},
    { w: '#8b1a12', G: '#5a7a3a', g: '#42592a', r: '#2e8b3a' },
    { H: '#c8b27a', V: '#2a3a4a', U: '#b39a68', u: '#8a744a', P: '#2e8b3a', z: '#9fd3ee', Z: '#d8f2ff', x: '#333333', Y: '#d8c088', y: '#a88f5a', C: '#d0b878', c: '#9c8248' },
    { H: '#f4fbff', V: '#35d6ff', U: '#dfeaf0', u: '#a9c0cc', P: '#2ee88a', z: '#35d6ff', Z: '#c8f6ff', x: '#4a6478', Y: '#f4fbff', y: '#b8d0dc', C: '#eef6fa', c: '#b0c8d4', N: '#35d6ff' },
    { H: '#8a86e0', V: '#3cffe0', U: '#6a66c4', u: '#4a4690', P: '#ffe27a', z: '#3cffe0', Z: '#ffffff', x: '#3cffe0', Y: '#8a86e0', y: '#5a56a8', C: '#7a76d4', c: '#4e4a9c', B: '#3cffe0', N: '#3cffe0' },
  ],
  foe: [
    { w: '#1e1e1e', G: '#7a2a1f', g: '#5a1d15', r: '#1e1e1e', D: '#6b4a2a', d: '#4a321c', Y: '#8a8a80', y: '#5f5f58', B: '#2a2a2a', o: '#444444', C: '#7a5a50', c: '#5a3a34' },
    { w: '#3a3a2a', G: '#5a2a3a', g: '#3f1c28', r: '#2a2a1e', D: '#4a4a3a', d: '#33332a', Y: '#7a3a2f', y: '#55261e', B: '#2a2a2a', C: '#6a4a44', c: '#4a302c' },
    { H: '#22242a', V: '#ff4a3c', U: '#33363f', u: '#22242a', P: '#c4302b', z: '#5a5f6a', Z: '#8a8f9a', x: '#111111', Y: '#3a3d46', y: '#25272e', C: '#454954', c: '#2c2f38', B: '#8a2a24' },
    { H: '#5a4a3a', V: '#ff9a2a', U: '#4a4038', u: '#332c26', P: '#ff9a2a', z: '#ff9a2a', Z: '#ffe0a8', x: '#222222', Y: '#5a5048', y: '#3a342e', C: '#5f554c', c: '#3e3731', B: '#ff9a2a', N: '#ff9a2a' },
    { H: '#7a2448', V: '#ff2a6a', U: '#64203e', u: '#451428', P: '#ff7ab0', z: '#ff2a6a', Z: '#ffd0e0', x: '#ff2a6a', Y: '#6a2242', y: '#45142a', C: '#6a2242', c: '#45142a', B: '#ff2a6a', N: '#ff2a6a' },
  ],
  // Гамбургерия: шлемы-булочки с кунжутом, синяя форма, красные нашивки
  burger: [
    null, null,
    { H: '#e0a050', V: '#5cb030', s: '#8a4a24', U: '#2f4a8a', u: '#22366a', P: '#e0342a', z: '#f5c542', Z: '#fff0b0', x: '#222222', Y: '#e0a050', y: '#a8662a', C: '#3a559a', c: '#273c70', B: '#cfe8ff' },
    { H: '#f0b050', V: '#ff4a3c', s: '#8a4a24', U: '#3a5ac0', u: '#2a4290', P: '#ffffff', z: '#ff5a4a', Z: '#ffd0c0', x: '#1a2a5a', Y: '#f0b050', y: '#b8742a', C: '#4a6ad0', c: '#30489a', B: '#ffe27a', N: '#ff5a4a' },
    { H: '#ffb84a', V: '#ff3a4a', s: '#a05a2a', U: '#1a2a7a', u: '#121c54', P: '#ffffff', z: '#ff3a4a', Z: '#ffffff', x: '#ff5a6a', Y: '#ffb84a', y: '#c87a2a', C: '#22369a', c: '#16246a', B: '#ffe27a', N: '#ff5a6a' },
  ],
};

// форма по типу бойца и эпохе: [строки, кадр А, кадр Б, высота полёта]
function unitShape(kind, era) {
  const melee = kind === 'warrior' || kind === 'bandit', shoot = kind === 'rifleman' || kind === 'gunman';
  if (melee) return era < 2 ? [WARRIOR, FEET_A, FEET_B] : [SHIELD, FEET_A, FEET_B];
  if (shoot) return era < 2 ? [RIFLEMAN, FEET_A, FEET_B] : [SOLDIER, FEET_A, FEET_B];
  if (kind === 'jeep' || kind === 'technical') return era < 2 ? [JEEP, WHEELS_A, WHEELS_B] : era === 2 ? [MRAP, WHEELS_A, WHEELS_B] : [HOVERJEEP, JGLOW_A, JGLOW_B];
  if (kind === 'tank') return era < 2 ? [TANK, TRACKS_A, TRACKS_B] : era === 2 ? [MODERN_TANK, TRACKS_A, TRACKS_B] : [HOVERTANK, TGLOW_A, TGLOW_B];
  // elite: танк → вертолёт → шагоход → тарелка
  if (era < 2) return [TANK, TRACKS_A, TRACKS_B];
  if (era === 2) return [HELI, ROTOR_A, ROTOR_B, 12];
  if (era === 3) return [MECH, MFEET_A, MFEET_B];
  return [UFO, UGLOW_A, UGLOW_B, 9];
}

const skinCache = {};
function buildSkin(key) {
  const [side, rest] = key.split(':'), [kind, e] = rest.split('@');
  const era = +e, [rows, a, b, air] = unitShape(kind, era);
  const pal = { ...UNIT_PAL, ...(SIDE_PAL[side][era] || SIDE_PAL[side][2]) };
  // винт вертолёта крутится над корпусом, остальное движется снизу
  const join = f => rows === HELI ? [...f, ...rows] : [...rows, ...f];
  const set = unitFrames(join(a), join(b), pal);
  set.air = air || 0;
  return set;
}
function skinFor(kind, era, faction) { return `${faction || 'foe'}:${kind}@${eraLook(era)}`; }
function spriteSet(f) {
  const key = f.skin || `me:${f.kind || f.type}@${eraLook(S.era)}`;
  return skinCache[key] || (skinCache[key] = buildSkin(key));
}
