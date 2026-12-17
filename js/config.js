// ===== Основные настройки =====
const TILE = 16;
const COLS = 28, ROWS = 16;
const W = COLS * TILE, H = ROWS * TILE;

const MAX_LEVEL = 3;
const SAVE_KEY = 'sheikh-empire-save-v1';

// Здания: размер в тайлах, цена и время стройки для уровней 1..3
const BUILDINGS = {
  palace:   { name: 'Дворец шейха',   w: 3, h: 3, costs: [0, 6000, 20000],     times: [0, 20, 40],
              desc: 'Сердце империи. Уровень дворца открывает новые постройки и уровни зданий.' },
  derrick:  { name: 'Нефтяная вышка', w: 2, h: 2, costs: [400, 1200, 3500],    times: [5, 15, 30],
              desc: 'Качает нефть. Когда над вышкой появится бочка, нажми на неё или подойди к вышке.' },
  storage:  { name: 'Нефтехранилище', w: 2, h: 2, costs: [700, 1800, 4500],    times: [6, 15, 30],
              desc: 'Увеличивает запас нефти, который можно хранить.' },
  exchange: { name: 'Нефтяная биржа', w: 3, h: 2, costs: [1200, 4000, 10000],  times: [8, 20, 40],
              desc: 'Продавай нефть за доллары по рыночной цене. Чем выше уровень, тем ниже комиссия.' },
  barracks: { name: 'Казармы',        w: 3, h: 2, costs: [2000, 5000, 12000],  times: [10, 25, 45],
              desc: 'Тренирует пехоту и даёт место для армии.' },
  tower:    { name: 'Сторожевая вышка', w: 1, h: 1, costs: [1500, 4000, 9000], times: [8, 20, 40],
              desc: 'Пулемётное гнездо: само стреляет по разбойникам, которые подходят близко.' },
  garage:   { name: 'Автобаза',       w: 3, h: 2, costs: [6000, 15000, 30000], times: [15, 30, 60],
              desc: 'Собирает боевую технику: джипы и танки.' },
};
const BUILD_ORDER = ['derrick', 'storage', 'exchange', 'tower', 'barracks', 'garage'];

// Сколько зданий можно иметь на уровне дворца 1, 2, 3
const LIMITS = {
  palace: [1, 1, 1], derrick: [2, 4, 6], storage: [1, 2, 3],
  exchange: [1, 1, 1], tower: [1, 2, 4], barracks: [1, 2, 2], garage: [0, 1, 2],
};

const DERRICK_RATE   = [0.6, 1.2, 2.0];     // баррелей в секунду
const DERRICK_BUFFER = [40, 90, 160];       // сколько копит вышка до сбора
const PALACE_CAP     = [200, 500, 1000];    // запас нефти во дворце
const STORAGE_CAP    = [400, 900, 2000];    // запас нефти в хранилище
const EXCHANGE_FEE   = [0.06, 0.04, 0.02];  // комиссия биржи
const ARMY_SPACE     = { barracks: [10, 20, 30], garage: [8, 16, 24] };

// Войска: где обучаются, с какого уровня здания, цена, время, место в армии,
// скорость (px/с), здоровье, урон за удар, дальность (px), ударов в секунду
const UNITS = {
  warrior:  { name: 'Воин с саблей', from: 'barracks', lvl: 1, cost: 250,  time: 4,  space: 1, speed: 22, hp: 80,  dmg: 11, range: 10, rate: 1.2 },
  rifleman: { name: 'Стрелок',       from: 'barracks', lvl: 2, cost: 450,  time: 6,  space: 1, speed: 20, hp: 45,  dmg: 8,  range: 52, rate: 1.1 },
  jeep:     { name: 'Боевой джип',   from: 'garage',   lvl: 1, cost: 2500, time: 12, space: 4, speed: 34, hp: 200, dmg: 12, range: 58, rate: 1.6 },
  tank:     { name: 'Танк',          from: 'garage',   lvl: 2, cost: 7000, time: 25, space: 8, speed: 14, hp: 550, dmg: 48, range: 74, rate: 0.5, heavy: true },
};

// Враги: разбойники в набегах и защитники вражеских баз. bounty — награда за победу над ним
const ENEMIES = {
  bandit:    { name: 'Разбойник',            hp: 50,  dmg: 7,  range: 10, rate: 1.1, speed: 22, bounty: 60 },
  gunman:    { name: 'Налётчик с винтовкой', hp: 38,  dmg: 7,  range: 48, rate: 1.0, speed: 20, bounty: 90 },
  technical: { name: 'Пикап с пулемётом',    hp: 170, dmg: 10, range: 54, rate: 1.5, speed: 30, bounty: 350 },
};

const TOWER_STATS = { dmg: [5, 8, 12], range: [64, 76, 90], rate: 2, hp: [300, 450, 650] };
const BATTLE_HP = { palace: 1200, exchange: 450, barracks: 400, garage: 500, derrick: 260, storage: 330 };

// Набеги на базу
const RAID_FIRST = 150;          // первый набег через N секунд после обучения
const RAID_GAP = [180, 300];     // пауза между набегами
const RAID_CARRY = 25;           // сколько нефти уносит один разбойник
const STEAL_RATE = 5;            // баррелей в секунду
const CASH_RATE = 60;            // если нефти нет — долларов в секунду из казны
const CASH_CARRY = 300;          // сколько долларов уносит один разбойник
const SABOTAGE_TIME = 3;         // секунд нужно диверсанту, чтобы сломать вышку
const DERRICK_SELF_REPAIR = 90;  // сломанная вышка чинится сама за N секунд
const REPAIR_TIME = 5;           // платный ремонт
const REPAIR_SHARE = 0.4;        // цена ремонта — доля от цены вышки этого уровня

// Походы
const BATTLE_TIME = 120;
const TARGET_COOLDOWN = 180;     // база восстанавливается после атаки
const TARGETS = [
  { id: 'camp', name: 'Лагерь разбойников', diff: 1, hq: 'barracks', lvl: 1, seed: 3,
    desc: 'Те самые бандиты, что грабят твои вышки. Пара шатров и краденая нефть.',
    build: { derrick: 1, storage: 1 }, def: { bandit: 3 }, loot: { usd: 1500, oil: 120 } },
  { id: 'smugglers', name: 'Деревня контрабандистов', diff: 2, hq: 'barracks', lvl: 1, seed: 7,
    desc: 'Контрабандисты прячут бочки в песке и держат сторожевую вышку.',
    build: { derrick: 2, storage: 1, tower: 1 }, def: { bandit: 5, gunman: 3 }, loot: { usd: 4000, oil: 300 } },
  { id: 'corp', name: 'Промысел «Песчаной корпорации»', diff: 3, hq: 'exchange', lvl: 2, seed: 13,
    desc: 'Иностранная компания качает нефть на спорной земле под охраной наёмников.',
    build: { derrick: 3, storage: 2, tower: 2 }, def: { bandit: 2, gunman: 3, technical: 1 }, loot: { usd: 9000, oil: 700 } },
  { id: 'fort', name: 'Крепость Чёрного эмира', diff: 4, hq: 'palace', lvl: 2, seed: 21,
    desc: 'Главный соперник в пустыне: много стрелков, вышек и техники.',
    build: { derrick: 2, storage: 2, barracks: 1, tower: 3 }, def: { bandit: 6, gunman: 6, technical: 3 }, loot: { usd: 18000, oil: 1200 } },
  { id: 'capital', name: 'Столица султана-соперника', diff: 5, hq: 'palace', lvl: 3, seed: 34,
    desc: 'Самая богатая база региона. Победишь — станешь первым шейхом пустыни.',
    build: { derrick: 3, storage: 2, garage: 1, tower: 4 }, def: { bandit: 10, gunman: 9, technical: 4 }, loot: { usd: 40000, oil: 2500 } },
];

const GOALS = [
  { text: 'Построй нефтяную биржу', reward: 500,   done: () => readyCount('exchange') >= 1 },
  { text: 'Продай 100 баррелей',    reward: 1000,  done: () => S.stats.sold >= 100 },
  { text: 'Построй казармы',        reward: 1000,  done: () => readyCount('barracks') >= 1 },
  { text: 'Обучи 5 бойцов',         reward: 1500,  done: () => S.stats.trained >= 5 },
  { text: 'Улучши дворец до 2 ур.', reward: 3000,  done: () => palaceLvl() >= 2 },
  { text: 'Построй автобазу',       reward: 3000,  done: () => readyCount('garage') >= 1 },
  { text: 'Собери первый танк',     reward: 10000, done: () => S.units.some(u => u.type === 'tank') },
  { text: 'Отбей набег разбойников', reward: 2000, done: () => S.war.defended >= 1 },
  { text: 'Победи в первом походе', reward: 2500,  done: () => Object.values(S.war.stars).some(s => s >= 1) },
  { text: 'Возьми столицу соперника', reward: 50000, done: () => (S.war.stars.capital || 0) >= 1 },
];

const NEWS = [
  ['ОПЕК сокращает добычу', 0.18],
  ['Холодная зима в Европе', 0.12],
  ['Танкер застрял в проливе', 0.10],
  ['Найдено огромное месторождение', -0.15],
  ['Мировая экономика замедляется', -0.18],
  ['Электромобили бьют рекорды продаж', -0.08],
];
