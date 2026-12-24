// ===== Основные настройки =====
const TILE = 16;
const COLS = 28, ROWS = 16;
const W = COLS * TILE, H = ROWS * TILE;

const SAVE_KEY = 'sheikh-empire-save-v1';

// Здания: размер в тайлах, цена и время стройки для уровней 1..3
const BUILDINGS = {
  palace:   { name: 'Дворец шейха', end: '',   w: 3, h: 3, costs: [0, 12000, 38000],    times: [0, 45, 90],
              desc: 'Сердце империи. Уровень дворца открывает новые постройки и уровни зданий.' },
  derrick:  { name: 'Нефтяная вышка', end: 'а', w: 2, h: 2, costs: [900, 4000, 10000],   times: [8, 25, 50],
              desc: 'Качает нефть. Когда над вышкой появится бочка, нажми на неё или подойди к вышке.' },
  storage:  { name: 'Нефтехранилище', end: 'о', w: 2, h: 2, costs: [1200, 4500, 13000],  times: [8, 25, 50],
              desc: 'Увеличивает запас нефти, который можно хранить.' },
  exchange: { name: 'Нефтяная биржа', end: 'а', w: 3, h: 2, costs: [1200, 7000, 22000],  times: [8, 30, 60],
              desc: 'Продавай нефть за доллары по рыночной цене. Чем выше уровень, тем ниже комиссия.' },
  barracks: { name: 'Казармы', end: 'ы',        w: 3, h: 2, costs: [2200, 9000, 21000],  times: [12, 40, 75],
              desc: 'Тренирует пехоту и даёт место для армии.' },
  tower:    { name: 'Сторожевая вышка', end: 'а', w: 1, h: 1, costs: [1800, 7000, 18000], times: [10, 30, 60],
              desc: 'Пулемётное гнездо: само стреляет по разбойникам, которые подходят близко.' },
  garage:   { name: 'Автобаза', end: 'а',       w: 3, h: 2, costs: [14000, 28000, 55000], times: [25, 50, 90],
              desc: 'Собирает боевую технику: джипы и танки.' },
};
const BUILD_ORDER = ['derrick', 'storage', 'exchange', 'tower', 'barracks', 'garage'];

// Сколько зданий можно иметь на уровне дворца 1, 2, 3... (дальше — как в последнем столбце)
const LIMITS = {
  palace: [1], derrick: [2, 4, 6, 6, 7, 7, 7, 8], storage: [1, 2, 3],
  exchange: [1], tower: [1, 2, 4, 4, 5, 5, 5, 6], barracks: [1, 2], garage: [0, 1, 2],
};

const DERRICK_RATE   = [0.16, 0.32, 0.55];  // баррелей в секунду
const DERRICK_BUFFER = [40, 90, 160];       // сколько копит вышка до сбора
const PALACE_CAP     = [200, 500, 1000];    // запас нефти во дворце
const STORAGE_CAP    = [400, 900, 2000];    // запас нефти в хранилище
const EXCHANGE_FEE   = [0.12, 0.09, 0.06];  // комиссия биржи
const BUY_MARKUP     = 0.15;                // наценка при покупке, чтобы перепродажа не заменяла добычу
const ARMY_SPACE     = { barracks: [10, 20, 30], garage: [8, 16, 24] };

// Войска: где обучаются, с какого уровня здания, цена, время, место в армии,
// скорость (px/с), здоровье, урон за удар, дальность (px), ударов в секунду
const UNITS = {
  warrior:  { name: 'Воин с саблей', from: 'barracks', lvl: 1, cost: 300,  time: 6,  space: 1, speed: 22, hp: 80,  dmg: 11, range: 10, rate: 1.2 },
  rifleman: { name: 'Стрелок',       from: 'barracks', lvl: 2, cost: 600,  time: 9,  space: 1, speed: 20, hp: 45,  dmg: 8,  range: 52, rate: 1.1 },
  jeep:     { name: 'Боевой джип',   from: 'garage',   lvl: 1, cost: 3500, time: 20, space: 4, speed: 34, hp: 200, dmg: 12, range: 58, rate: 1.6 },
  tank:     { name: 'Танк',          from: 'garage',   lvl: 2, cost: 10000, time: 40, space: 8, speed: 14, hp: 550, dmg: 48, range: 74, rate: 0.5, heavy: true },
};

// Враги: разбойники в набегах и защитники вражеских баз. bounty — награда за победу над ним
const ENEMIES = {
  bandit:    { name: 'Разбойник',            hp: 50,  dmg: 7,  range: 10, rate: 1.1, speed: 22, bounty: 30 },
  gunman:    { name: 'Налётчик с винтовкой', hp: 38,  dmg: 7,  range: 48, rate: 1.0, speed: 20, bounty: 50 },
  technical: { name: 'Пикап с пулемётом',    hp: 170, dmg: 10, range: 54, rate: 1.5, speed: 30, bounty: 200 },
  elite:     { name: 'Тяжёлая техника',      hp: 380, dmg: 20, range: 62, rate: 1.1, speed: 20, bounty: 600 },
};

const TOWER_STATS = { dmg: [5, 8, 12], range: [64, 76, 90], rate: 2, hp: [300, 450, 650] };
const BATTLE_HP = { palace: 1200, exchange: 450, barracks: 400, garage: 500, derrick: 260, storage: 330 };

// Набеги на базу
const RAID_FIRST = 240;          // первый набег через N секунд после обучения
const RAID_GAP = [220, 340];     // пауза между набегами
const RAID_CARRY = 15;           // сколько нефти уносит один разбойник
const STEAL_RATE = 3;            // баррелей в секунду
const CASH_RATE = 60;            // если нефти нет — долларов в секунду из казны
const CASH_CARRY = 300;          // сколько долларов уносит один разбойник
// Набеги растут, но не выше потолка для уровня дворца — чтобы отстающий игрок не увяз
const RAID_MAX = [6, 10, 15];         // больше разбойников за раз не приходит
const RAID_POWER = [1, 1.15, 1.4];    // во сколько раз они сильнее обычных
const SABOTAGE_TIME = 3;         // секунд нужно диверсанту, чтобы сломать вышку
const DERRICK_SELF_REPAIR = 90;  // сломанная вышка чинится сама за N секунд
const REPAIR_TIME = 5;           // платный ремонт
const REPAIR_SHARE = 0.4;        // цена ремонта — доля от цены вышки этого уровня

// Походы
const BATTLE_TIME = 120;
const TARGET_COOLDOWN = 300;     // база восстанавливается после атаки
const REPEAT_LOOT = 0.35;        // доля добычи с уже побеждённой базы
// power — во сколько раз защитники базы сильнее обычных разбойников,
// army — сколько мест армии стоит набрать перед походом (подсказка на карте)
const TARGETS = [
  { id: 'camp', name: 'Лагерь разбойников', diff: 1, hq: 'barracks', lvl: 1, seed: 3,
    desc: 'Те самые бандиты, что грабят твои вышки. Пара шатров и краденая нефть.',
    build: { derrick: 1, storage: 1 }, power: 1, army: 6, def: { bandit: 5, gunman: 1 }, loot: { usd: 1500, oil: 40 } },
  { id: 'smugglers', name: 'Деревня контрабандистов', diff: 2, hq: 'barracks', lvl: 1, seed: 7,
    desc: 'Контрабандисты прячут бочки в песке и держат сторожевую вышку.',
    build: { derrick: 2, storage: 1, tower: 1 }, power: 1, army: 10, def: { bandit: 7, gunman: 4 }, loot: { usd: 4000, oil: 80 } },
  { id: 'corp', name: 'Промысел «Песчаной корпорации»', diff: 3, hq: 'exchange', lvl: 2, seed: 13,
    desc: 'Иностранная компания качает нефть на спорной земле под охраной наёмников.',
    build: { derrick: 3, storage: 2, tower: 2 }, power: 1.2, army: 30, def: { bandit: 7, gunman: 7, technical: 2 }, loot: { usd: 10000, oil: 200 } },
  { id: 'fort', name: 'Крепость Чёрного эмира', diff: 4, hq: 'palace', lvl: 2, seed: 21,
    desc: 'Главный соперник в пустыне: много стрелков, вышек и техники.',
    build: { derrick: 2, storage: 2, barracks: 1, tower: 3 }, power: 1.5, army: 60, def: { bandit: 10, gunman: 10, technical: 4 }, loot: { usd: 25000, oil: 400 } },
  { id: 'capital', name: 'Столица султана-соперника', diff: 5, hq: 'palace', lvl: 3, seed: 34,
    desc: 'Самая богатая база региона. Победишь — станешь первым шейхом пустыни.',
    build: { derrick: 3, storage: 2, garage: 1, tower: 4 }, power: 1.8, army: 100, def: { bandit: 14, gunman: 14, technical: 6 }, loot: { usd: 60000, oil: 800 } },
];

const GOALS = [
  { text: 'Построй нефтяную биржу', reward: 300,   done: () => readyCount('exchange') >= 1 },
  { text: 'Продай 100 баррелей',    reward: 500,   done: () => S.stats.sold >= 100 },
  { text: 'Построй казармы',        reward: 600,   done: () => readyCount('barracks') >= 1 },
  { text: 'Обучи 5 бойцов',         reward: 800,   done: () => S.stats.trained >= 5 },
  { text: 'Улучши дворец до 2 ур.', reward: 2000,  done: () => palaceLvl() >= 2 },
  { text: 'Построй автобазу',       reward: 3000,  done: () => readyCount('garage') >= 1 },
  { text: 'Собери первый танк',     reward: 5000,  done: () => S.units.some(u => u.type === 'tank') },
  { text: 'Отбей набег разбойников', reward: 1000, done: () => S.war.defended >= 1 },
  { text: 'Победи в первом походе', reward: 1500,  done: () => Object.values(S.war.stars).some(s => s >= 1) },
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

// названия и описания переводятся на язык игрока (i18n.js)
localize(BUILDINGS, 'name', 'desc'); localize(UNITS, 'name'); localize(ENEMIES, 'name');
localize(TARGETS, 'name', 'desc'); localize(GOALS, 'text');
