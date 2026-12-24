// Бесконечный рост: формулы для любого уровня и эпохи.
// Уровни 1..3 заданы вручную в config.js, дальше числа растут по формулам.

const COST_G = 1.75;      // во сколько раз дороже каждый уровень после 3-го
const RATE_G = 1.6;       // во сколько раз больше добыча и хранилища
const PRICE_G = 1.05;     // надбавка к цене нефти за уровень биржи
const POWER_G = 1.25;     // во сколько раз сильнее армия и враги
const UNIT_COST_G = 1.5;  // во сколько раз дороже бойцы

// На этих уровнях добыча и хранилища удваиваются сверх обычного роста
const MILESTONES = [5, 10, 25, 50, 100];
function milestoneCount(l) { return MILESTONES.filter(m => l >= m).length + Math.max(0, Math.floor((l - 100) / 50)); }
function nextMilestone(l) { return MILESTONES.find(m => m > l) || (Math.floor(l / 50) + 1) * 50; }

const over3 = l => Math.max(0, l - 3);
// значение из таблицы для уровней 1..3, дальше — рост в g раз за уровень
function grow(table, l, g) { return table[Math.min(l, table.length) - 1] * Math.pow(g, over3(l)); }
// округление до «красивой» цены: 3 значащие цифры
function nice(n) {
  if (n < 1000) return Math.round(n);
  const k = Math.pow(10, Math.floor(Math.log10(n)) - 2);
  return Math.round(n / k) * k;
}

// ===== Здания =====
function buildCost(type, l) { return nice(grow(BUILDINGS[type].costs, l, COST_G)); }
function buildTime(type, l) { return Math.round(Math.min(240, grow(BUILDINGS[type].times, l, 1.12))); }
function derrickRate(l) { return grow(DERRICK_RATE, l, RATE_G) * Math.pow(2, milestoneCount(l)); }
function derrickBuffer(l) { return Math.round(grow(DERRICK_BUFFER, l, RATE_G) * Math.pow(2, milestoneCount(l))); }
function palaceCap(l) { return Math.round(grow(PALACE_CAP, l, RATE_G) * Math.pow(2, milestoneCount(l))); }
function storageCap(l) { return Math.round(grow(STORAGE_CAP, l, RATE_G) * Math.pow(2, milestoneCount(l))); }
function exchangeFeeAt(l) { return l <= 3 ? EXCHANGE_FEE[l - 1] : Math.max(0.02, 0.06 - 0.005 * (l - 3)); }
function armySpace(type, l) { return ARMY_SPACE[type][Math.min(l, 3) - 1]; }

// ===== Масштаб экономики: во сколько раз всё дороже и крупнее, чем при дворце 3 ур. =====
function costScale() { return Math.pow(COST_G, over3(palaceLvl())); }
function oilScale() { return Math.pow(RATE_G, over3(palaceLvl())) * Math.pow(2, milestoneCount(palaceLvl())); }

// ===== Армия: уровень казарм усиливает пехоту, уровень автобазы — технику =====
function bestLvl(type) {
  let l = 0;
  for (const b of S.buildings) if (b.type === type && b.state !== 'building') l = Math.max(l, b.lvl);
  return l;
}
function unitPower(kind) { return Math.pow(POWER_G, over3(bestLvl(UNITS[kind].from))); }
function unitCost(kind) { return nice(UNITS[kind].cost * Math.pow(UNIT_COST_G, over3(bestLvl(UNITS[kind].from)))); }
// сила армии одним числом: место в армии × усиление. С ней сравнивается сила вражеской базы
function armyStrength() {
  const p = {};
  let s = 0;
  for (const u of S.units) s += UNITS[u.type].space * (p[u.type] || (p[u.type] = unitPower(u.type)));
  return Math.round(s);
}
function towerDmg(l) { return grow(TOWER_STATS.dmg, l, POWER_G); }
function towerRange(l) { return TOWER_STATS.range[Math.min(l, 3) - 1]; }
function towerHp(l) { return Math.round(grow(TOWER_STATS.hp, l, POWER_G)); }

// ===== Набеги =====
function raidMax() { const pl = palaceLvl(); return pl <= 3 ? RAID_MAX[pl - 1] : Math.min(18, 15 + Math.floor((pl - 3) / 3)); }
function raidPower() { return grow(RAID_POWER, palaceLvl(), POWER_G); }

// ===== Цена нефти для игрока =====
// биржа выше 3 ур., эпоха, брокер и временные события меняют рыночную цену
function priceBonus() {
  const ex = bestExchange();
  return Math.pow(PRICE_G, over3(ex ? ex.lvl : 1)) * Math.pow(ERA_BONUS, S.era) * brokerBonus() * boostK('price');
}
function oilPrice() { return S.price * priceBonus(); }
function sellUnit() { return oilPrice() * (1 - exchangeFee()); }
function buyUnit() { return oilPrice() * (1 + exchangeFee() + BUY_MARKUP); }
// добыча одной вышки с учётом сборщика и временных событий
function derrickOut(b) { return derrickRate(b.lvl) * collectorBonus() * boostK('rate'); }
// порция нефти для кнопок «продать / купить»: растёт вместе с хранилищами
function tradeStep() { return Math.max(10, Math.pow(10, Math.floor(Math.log10(oilCap())) - 1)); }

// ===== Временные усиления и штрафы от событий: S.boosts = { price: { k, t }, rate: { k, t } } =====
function boostK(kind) { const b = S.boosts[kind]; return b && b.t > 0 ? b.k : 1; }
function setBoost(kind, k, t) { S.boosts[kind] = { k, t }; }

// ===== Эпохи =====
const ERA_BONUS = 1.4;    // каждая эпоха делает нефть дороже во столько раз
// need: что нужно прокачать для входа в эпоху (n зданий типа type уровня lvl)
const ERAS = [
  { year: '1930-е', name: 'Эпоха песка', short: '1930', need: [], text: '' },
  { year: '1970-е', name: 'Нефтяной бум', short: '1970',
    need: [['palace', 2, 1], ['derrick', 2, 2], ['barracks', 2, 1]],
    text: 'Верблюд продан, куплен кадиллак. Нефть подорожала, шейх купил диско-шар размером со шатёр, а в казармы привезли настоящие джипы.' },
  { year: '2020-е', name: 'Город небоскрёбов', short: '2020',
    need: [['palace', 4, 1], ['exchange', 4, 1], ['derrick', 4, 4], ['garage', 3, 1]],
    text: 'На месте шатра — башня, которая чешет облака. Вокруг газоны, фонтаны и золотой телефон, по которому шейх звонит сам себе.' },
  { year: '2050-е', name: 'Умный эмират', short: '2050',
    need: [['palace', 7, 1], ['exchange', 7, 1], ['derrick', 7, 5], ['barracks', 6, 1], ['tower', 6, 2]],
    text: 'Машины летают, песок подметают роботы, а кофе варит искусственный интеллект. Он тоже говорит «Маллах!».' },
  { year: '2100-е', name: 'Неоновый эмират', short: '2100',
    need: [['palace', 11, 1], ['exchange', 11, 1], ['derrick', 11, 6], ['barracks', 10, 1], ['garage', 10, 1]],
    text: 'Нефть качают прямо из времени, город светится так, что его видно с Луны. Верблюд вернулся. Теперь он с реактивным двигателем.' },
];
localize(ERAS, 'year', 'name', 'text');
const SPACE_NAMES = ['Лунный эмират', 'Марсианский оазис', 'Эмират колец Сатурна', 'Галактическая биржа'];
const LAST_LOOK = ERAS.length - 1;     // дальше внешний вид тот же, меняются цвета неона

// описание любой эпохи: после 2100-х они создаются по формуле и не кончаются
function eraInfo(i) {
  if (i < ERAS.length) return ERAS[i];
  const k = i - LAST_LOOK, pl = 11 + 5 * k;
  const year = 2100 + 100 * k;
  return {
    year: L`${year}-е`, short: String(year),
    name: L(SPACE_NAMES[k - 1] || '') || L`Звёздная эра ${k - SPACE_NAMES.length}`,
    need: [['palace', pl, 1], ['exchange', pl, 1], ['derrick', pl, 6], ['barracks', pl - 1, 1], ['garage', pl - 1, 1]],
    text: L('Шейх воткнул флаг ещё дальше прежнего. Нефти там не было, но он уже договорился.'),
  };
}
const eraLook = i => Math.min(i, LAST_LOOK);

function eraNeeds(i) {
  return eraInfo(i).need.map(([type, lvl, n]) => {
    const have = S.buildings.filter(b => b.type === type && b.state !== 'building' && b.lvl >= lvl).length;
    return { type, lvl, n, have: Math.min(have, n), ok: have >= n };
  });
}
function eraReady() { return eraNeeds(S.era + 1).every(n => n.ok); }

// Переход: сам срабатывает, когда всё прокачано и на экране спокойно
function eraTick() {
  if (S.tutorial !== -1 || game.mode !== 'home' || raid.active || ui.overlay || ui.buildType) return;
  if (!eraReady()) return;
  S.era++;
  const gift = eraGift(S.era);
  S.usd += gift;
  ui.overlay = 'era';
  sfx('era');
  applyEraLook();
  refreshUI();
}
function eraGift(i) { return i === 1 ? 2000 : nice(buildCost('palace', eraInfo(i).need[0][1]) * 0.25); }

// Уровень внешнего вида внутри эпохи (1..3): здание хорошеет и между эпохами
const ERA_START = [1, 2, 4, 7, 11];
function lookTier(era, lvl) {
  const e = eraLook(era), from = ERA_START[e], to = ERA_START[e + 1] || from + 5;
  return Math.max(1, Math.min(3, 1 + Math.floor((lvl - from + 1) / Math.max(1, (to - from + 1) / 3))));
}
