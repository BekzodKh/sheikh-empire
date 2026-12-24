// Состояние игры, экономика, биржа, армия, сохранение.

let S = null;           // всё сохраняемое состояние
const floaters = [];    // всплывающие надписи «+20 нефти»

function floatText(x, y, text, color) { floaters.push({ x, y, text, color, life: 1.4 }); }

function newGame() {
  clearBuildingOcc();
  S = {
    usd: 1500, oil: 0, price: 72, history: [], marketT: 0,
    buildings: [], units: [], stats: { sold: 0, trained: 0, pumped: 0 }, goals: [],
    nextId: 1, lastSave: Date.now(), tutorial: 0, metSheikh: false,
    war: newWar(), era: 0, helpers: newHelpers(), foreign: newForeign(), boosts: {}, mini: newMini(),
  };
  TARGETS.length = BASE_TARGETS; ensureTargets();
  for (let i = 0; i < 80; i++) marketStep(true);
  addBuilding('palace', 12, 6, true);
  // немного нефти сразу, чтобы в обучении было что собрать
  addBuilding('derrick', 8, 6, true).buffer = 10;
}

function newWar() { return { stars: {}, cooldown: {}, raidNext: RAID_FIRST, raidCount: 0, defended: 0 }; }

// ===== Здания =====
function getB(id) { return S.buildings.find(b => b.id === id); }
function palaceLvl() { const p = S.buildings.find(b => b.type === 'palace'); return p ? p.lvl : 1; }
function countType(type) { return S.buildings.filter(b => b.type === type).length; }
function readyCount(type) { return S.buildings.filter(b => b.type === type && b.state !== 'building').length; }
function limitFor(type) { const a = LIMITS[type]; return a[Math.min(palaceLvl(), a.length) - 1]; }

function addBuilding(type, x, y, instant) {
  const T = BUILDINGS[type];
  const b = {
    id: S.nextId++, type, x, y, lvl: 1,
    state: instant ? 'ready' : 'building',
    timer: instant ? 0 : T.times[0], total: T.times[0],
    buffer: 0, queue: [],
  };
  S.buildings.push(b);
  occupy(b);
  return b;
}

// Почему нельзя начать стройку (null — можно)
function buildReason(type) {
  const T = BUILDINGS[type];
  const lim = limitFor(type), cnt = countType(type);
  // пока нет биржи, нефть не продать — поэтому первой строится только она
  if (type !== 'exchange' && countType('exchange') === 0) return L('Сначала биржа');
  if (cnt >= lim) {
    const next = LIMITS[type].findIndex(l => l > cnt);
    return next >= 0 ? L`Нужен дворец ${next + 1} ур.` : L('Лимит');
  }
  if (S.usd < T.costs[0]) return L('Мало $');
  return null;
}

function canPlace(type, x, y) {
  const T = BUILDINGS[type];
  if (x < 0 || y < 0 || x + T.w > COLS || y + T.h > ROWS) return false;
  for (let ty = y; ty < y + T.h; ty++) for (let tx = x; tx < x + T.w; tx++) {
    if (world.occ[ty][tx] !== null) return false;
  }
  // нельзя строить на шейхе
  const px0 = x * TILE, py0 = y * TILE, px1 = px0 + T.w * TILE, py1 = py0 + T.h * TILE;
  if (player.x < px1 && player.x + HB.w > px0 && player.y < py1 && player.y + HB.h > py0) return false;
  return true;
}

function tryPlace(type, x, y) {
  const reason = buildReason(type);
  if (reason) { fail(reason); return false; }
  if (!canPlace(type, x, y)) { fail(L('Здесь строить нельзя')); return false; }
  S.usd -= BUILDINGS[type].costs[0];
  const b = addBuilding(type, x, y, false);
  sfx('build'); FX.dust((x + BUILDINGS[type].w / 2) * TILE, (y + BUILDINGS[type].h) * TILE - 4);
  ui.selected = b.id;
  return true;
}

function upgradeInfo(b) {
  const cost = buildCost(b.type, b.lvl + 1), time = buildTime(b.type, b.lvl + 1);
  let reason = null;
  if (b.state !== 'ready') reason = L('Сначала дождись окончания стройки');
  else if (countType('exchange') === 0) reason = L('Сначала построй нефтяную биржу');
  else if (b.type !== 'palace' && b.lvl >= palaceLvl()) reason = L`Сначала улучши дворец до ${b.lvl + 1} ур.`;
  else if (S.usd < cost) reason = L('Не хватает долларов');
  return { cost, time, reason };
}

function startUpgrade(b) {
  const u = upgradeInfo(b);
  if (u.reason) { fail(u.reason); return; }
  S.usd -= u.cost;
  b.state = 'upgrading'; b.timer = u.time; b.total = u.time;
  sfx('build'); FX.dust((b.x + BUILDINGS[b.type].w / 2) * TILE, (b.y + BUILDINGS[b.type].h) * TILE - 4);
}

// ===== Ремонт сломанной вышки =====
function repairCost(b) { return nice(buildCost('derrick', b.lvl) * REPAIR_SHARE); }

function repairDerrick(b) {
  if (!b.broken || b.repairing) return;
  const cost = repairCost(b);
  if (S.usd < cost) { fail(L('Не хватает долларов на ремонт')); return; }
  S.usd -= cost;
  b.repairing = true;
  b.brokenT = Math.min(b.brokenT, REPAIR_TIME);
  sfx('build');
  FX.dust((b.x + 1) * TILE, (b.y + 2) * TILE - 4);
}

// ===== Нефть =====
function oilCap() {
  let cap = palaceCap(palaceLvl());
  for (const b of S.buildings) if (b.type === 'storage' && b.state !== 'building') cap += storageCap(b.lvl);
  return cap;
}

// auto — собрал помощник: без звука и брызг
function collect(b, quiet, auto) {
  const space = Math.floor(oilCap() - S.oil);
  const amt = Math.min(Math.floor(b.buffer), space);
  if (amt <= 0) {
    if (!quiet) fail(space <= 0 ? L('Хранилища полны! Продай нефть или построй хранилище.') : L('Пока нечего собирать'));
    return false;
  }
  b.buffer -= amt;
  S.oil += amt;
  S.stats.pumped += amt;
  floatText((b.x + BUILDINGS[b.type].w / 2) * TILE, b.y * TILE, L`+${fmt(amt)} нефти`, '#ffd84a');
  if (auto) return true;
  sfx('collect'); FX.oil((b.x + BUILDINGS[b.type].w / 2) * TILE, b.y * TILE + 4);
  return true;
}

// ===== Биржа =====
function bestExchange() {
  const ex = S.buildings.filter(b => b.type === 'exchange' && b.state !== 'building');
  return ex.sort((a, b) => b.lvl - a.lvl)[0] || null;
}
function exchangeFee() { const ex = bestExchange(); return ex ? exchangeFeeAt(ex.lvl) : 0; }
function priceTrend() { const h = S.history; return h[h.length - 1] - h[Math.max(0, h.length - 8)]; }

function marketStep(silent) {
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.6;
  S.price += (75 - S.price) * 0.03 + gauss() * 2.2;
  if (!silent && Math.random() < 0.015) {
    const [text, k] = NEWS[Math.floor(Math.random() * NEWS.length)];
    S.price *= 1 + k;
    sfx('news');
    toast(L`📰 ${L(text)}: нефть ${k > 0 ? L('дорожает') : L('дешевеет')}!`);
  }
  S.price = Math.max(25, Math.min(190, S.price));
  S.history.push(S.price);
  if (S.history.length > 120) S.history.shift();
}

function sellOil(n, auto) {
  if (!bestExchange()) { fail(L('Сначала построй биржу')); return; }
  n = Math.min(n, Math.floor(S.oil));
  if (n <= 0) { fail(L('Нет нефти на продажу')); return; }
  const gain = Math.floor(n * sellUnit());
  S.oil -= n; S.usd += gain; S.stats.sold += n;
  const ex = bestExchange();
  floatText((ex.x + 1.5) * TILE, ex.y * TILE, `+$${fmt(gain)}`, '#8fe58a');
  if (auto) return;
  toast(L`Продано ${fmt(n)} бар. за $${fmt(gain)}`);
  sfx('cash'); FX.coins((ex.x + 1.5) * TILE, ex.y * TILE + 4);
}

function buyOil(n) {
  if (!bestExchange()) { fail(L('Сначала построй биржу')); return; }
  const unit = buyUnit();
  n = Math.min(n, Math.floor(oilCap() - S.oil), Math.floor(S.usd / unit));
  if (n <= 0) { fail(L('Нет места или денег')); return; }
  const cost = Math.ceil(n * unit);
  S.oil += n; S.usd -= cost;
  toast(L`Куплено ${fmt(n)} бар. за $${fmt(cost)}`);
  sfx('cash');
}

// ===== Армия =====
function armyCap() {
  let cap = 0;
  for (const b of S.buildings) if (ARMY_SPACE[b.type] && b.state !== 'building') cap += armySpace(b.type, b.lvl);
  return cap;
}
function armyUsed() {
  let used = 0;
  for (const u of S.units) used += UNITS[u.type].space;
  for (const b of S.buildings) for (const q of b.queue) used += UNITS[q.type].space;
  return used;
}

function trainReason(b, type) {
  const U = UNITS[type];
  if (b.state === 'building') return L('Идёт стройка');
  if (b.lvl < U.lvl) return L`Нужен ур. ${U.lvl}`;
  if (S.usd < unitCost(type)) return L('Мало $');
  if (armyUsed() + U.space > armyCap()) return L('Нет места');
  if (b.queue.length >= 8) return L('Очередь полна');
  return null;
}

function trainUnit(b, type) {
  const r = trainReason(b, type);
  if (r) { fail(r); return; }
  S.usd -= unitCost(type);
  b.queue.push({ type, t: UNITS[type].time });
}

function spawnUnit(type, b) {
  const T = BUILDINGS[b.type];
  S.units.push({
    type, home: b.id, dir: 1, anim: 0, wait: 0, moving: false,
    x: (b.x + T.w / 2) * TILE, y: (b.y + T.h) * TILE + 6, tx: null, ty: null,
  });
}

// ===== Шаг экономики =====
function economyUpdate(dt, offline) {
  for (const b of S.buildings) {
    // стройка и улучшение
    if (b.state !== 'ready') {
      b.timer -= dt;
      if (b.timer <= 0) {
        if (b.state === 'upgrading') b.lvl++;
        const wasNew = b.state === 'building';
        b.state = 'ready'; b.timer = 0;
        if (!offline) { sfx('done'); FX.sparkle((b.x + BUILDINGS[b.type].w / 2) * TILE, b.y * TILE + 8); }
        if (!offline) toast(wasNew ? L`${BUILDINGS[b.type].name} построен${BUILDINGS[b.type].end}!` : L`${BUILDINGS[b.type].name} улучшен${BUILDINGS[b.type].end} до ${b.lvl} ур.!`);
      }
    }
    if (b.state === 'building') continue;
    // добыча
    if (b.type === 'derrick') {
      if (b.broken) {
        b.brokenT -= dt;
        if (b.brokenT <= 0) {
          b.broken = false; b.repairing = false;
          if (!offline) { sfx('done'); FX.sparkle((b.x + 1) * TILE, b.y * TILE + 8); toast(L('Нефтяная вышка снова качает нефть')); }
        }
      } else {
        b.buffer = Math.min(b.buffer + derrickOut(b) * dt, derrickBuffer(b.lvl));
      }
    }
    // обучение войск
    let rem = dt;
    while (b.queue.length && rem > 0) {
      const q = b.queue[0];
      const d = Math.min(rem, q.t);
      q.t -= d; rem -= d;
      if (q.t <= 0) {
        b.queue.shift();
        spawnUnit(q.type, b);
        S.stats.trained++;
        if (!offline) { sfx('ready'); toast(L`${unitName(q.type)} готов!`); }
      }
    }
  }
  // рынок раз в секунду
  if (!offline) {
    S.marketT += dt;
    while (S.marketT >= 1) { S.marketT -= 1; marketStep(false); }
    helpersTick(dt);
    foreignTick(dt);
    eraTick();
    miniTick();
  }
  // задания
  GOALS.forEach((g, i) => {
    if (!S.goals[i] && g.done()) {
      S.goals[i] = true;
      S.usd += g.reward;
      sfx('goal');
      toast(L`✔ Задание выполнено: ${g.text} (+$${fmt(g.reward)})`);
    }
  });
}

// ===== Сохранение =====
function saveGame() {
  S.lastSave = Date.now();
  // ссылки на цели и функции не сохраняем — они живут только во время боя
  const skip = (k, v) => (k === 'target' || k === 'ref' || k === 'onDeath') ? undefined : v;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S, skip)); } catch (e) { /* хранилище недоступно */ }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    if (!d || !Array.isArray(d.buildings) || !d.buildings.length) return false;
    S = d;
    S.stats = S.stats || { sold: 0, trained: 0 };
    S.goals = S.goals || [];
    S.marketT = 0;
    // сохранения до появления эпох и помощников
    if (S.stats.pumped === undefined) S.stats.pumped = S.stats.sold;
    S.era = S.era || 0;
    S.helpers = Object.assign(newHelpers(), S.helpers || {});
    S.foreign = Object.assign(newForeign(), S.foreign || {});
    S.boosts = S.boosts || {};
    S.mini = Object.assign(newMini(), S.mini || {});
    S.war = Object.assign(newWar(), S.war || {});
    // старые сохранения: без биржи — показать обучение, с биржей — нет
    if (S.metSheikh === undefined) S.metSheikh = false;
    if (S.tutorial === undefined) S.tutorial = S.buildings.some(b => b.type === 'exchange') ? -1 : 0;
    clearBuildingOcc();
    for (const b of S.buildings) occupy(b);
    TARGETS.length = BASE_TARGETS; ensureTargets();
    const away = (Date.now() - (S.lastSave || Date.now())) / 1000;
    if (away > 10) {
      const got = offlineIncome(away);
      if (away > 120 && S.tutorial === -1) { ui.offline = got; ui.overlay = 'offline'; }
    }
    return true;
  } catch (e) {
    return false;
  }
}

// Если игрок уже потратил деньги и остался без биржи — казна выдаёт сумму на её постройку
function ensureExchangeFunds() {
  const cost = BUILDINGS.exchange.costs[0];
  if (countType('exchange') === 0 && S.usd < cost) {
    S.usd = cost;
    toast(L`Казна выделила $${fmt(cost)} на постройку нефтяной биржи`);
  }
}

function resetGame() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  raid.active = false; raid.raiders = []; raid.warned = false;
  game.mode = 'home'; battle.result = null; ui.overlay = null;
  newGame();
  applyEraLook();
  player.x = 13 * TILE + 3; player.y = 9 * TILE + 6;
}
