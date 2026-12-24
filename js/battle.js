// Походы: карта целей, бой на вражеской базе и итоги.
// В бою игрок высаживает войска вне красной зоны, дальше они воюют сами.

const battle = {
  target: null, buildings: [], enemies: [], attackers: [], reserve: {},
  selected: null, time: 0, forbid: null, sand: null, result: null, deployT: 0,
};

function warReason() {
  if (readyCount('barracks') === 0) return 'Нужны казармы';
  if (!S.units.length) return 'Нет войск';
  if (raid.active) return 'Идёт набег';
  return null;
}

function targetState(i) {
  const tg = TARGETS[i];
  const locked = i > 0 && !((S.war.stars[TARGETS[i - 1].id] || 0) >= 1);
  const cd = Math.max(0, Math.ceil(((S.war.cooldown[tg.id] || 0) - Date.now()) / 1000));
  return { locked, cd, stars: S.war.stars[tg.id] || 0 };
}

// Полная добыча — только за первую победу, потом база уже разграблена
function targetLoot(tg) {
  const k = (S.war.stars[tg.id] || 0) >= 1 ? REPEAT_LOOT : 1;
  return { usd: Math.round(tg.loot.usd * k), oil: Math.round(tg.loot.oil * k), repeat: k < 1 };
}

function starsText(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }
function reserveCount() { return Object.values(battle.reserve).reduce((s, a) => s + a.length, 0); }

// ===== Вражеская база =====
function makeBattleBuilding(type, lvl, x, y) {
  const T = BUILDINGS[type];
  const hp = type === 'tower' ? TOWER_STATS.hp[lvl - 1] : Math.round(BATTLE_HP[type] * (1 + 0.6 * (lvl - 1)));
  return {
    isBuilding: true, type, lvl, x, y, px: x * TILE, py: y * TILE, pw: T.w * TILE, ph: T.h * TILE,
    hp, max: hp, dead: false, cd: 0, aim: Math.PI, hq: false,
  };
}

function genBase(tg) {
  let seed = tg.seed * 9301 + 49297;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const occ = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
  const list = [];
  const place = (type, x, y) => {
    const T = BUILDINGS[type];
    if (x < 7 || y < 2 || x + T.w > 21 || y + T.h > 14) return false;
    for (let ty = y - 1; ty <= y + T.h; ty++) for (let tx = x - 1; tx <= x + T.w; tx++) {
      if (occ[ty] && occ[ty][tx]) return false;
    }
    for (let ty = y; ty < y + T.h; ty++) for (let tx = x; tx < x + T.w; tx++) occ[ty][tx] = true;
    list.push(makeBattleBuilding(type, tg.lvl, x, y));
    return true;
  };
  const HT = BUILDINGS[tg.hq];
  place(tg.hq, 14 - Math.ceil(HT.w / 2), 8 - Math.ceil(HT.h / 2));
  for (const [type, count] of Object.entries(tg.build)) {
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < 80; k++) if (place(type, 7 + Math.floor(rnd() * 13), 2 + Math.floor(rnd() * 11))) break;
    }
  }
  list[0].hq = true;
  return list;
}

// ===== Начало и конец боя =====
function startBattle(id) {
  const i = TARGETS.findIndex(t => t.id === id);
  const tg = TARGETS[i], st = targetState(i), reason = warReason();
  if (reason || st.locked || st.cd > 0) { fail(reason || 'Эта цель пока недоступна'); return; }

  battle.target = tg;
  battle.buildings = genBase(tg);
  const hq = battle.buildings[0];
  battle.enemies = [];
  for (const [kind, count] of Object.entries(tg.def)) {
    for (let k = 0; k < count; k++) {
      const x = hq.px + hq.pw / 2 + (Math.random() * 2 - 1) * 50;
      const y = Math.min(H - 8, hq.py + hq.ph + 6 + (Math.random() * 2 - 1) * 30);
      const e = makeFighter('enemy', kind, x, y, undefined, tg.power);
      e.hx = x; e.hy = y;
      battle.enemies.push(e);
    }
  }
  battle.attackers = [];
  battle.reserve = {};
  for (const u of S.units) (battle.reserve[u.type] = battle.reserve[u.type] || []).push(u);
  battle.selected = Object.keys(UNITS).find(k => battle.reserve[k]) || null;
  battle.forbid = Array.from({ length: ROWS }, (_, y) => Array.from({ length: COLS }, (_, x) =>
    battle.buildings.some(b => x >= b.x - 1 && x <= b.x + BUILDINGS[b.type].w && y >= b.y - 1 && y <= b.y + BUILDINGS[b.type].h)));
  battle.sand = makeSand(tg.seed + 100, []);
  battle.time = BATTLE_TIME;
  battle.result = null;
  battle.deployT = 0;
  fx.shots.length = 0; fx.puffs.length = 0;

  game.mode = 'battle';
  ui.overlay = null; ui.selected = null; ui.buildType = null;
  sfx('horn');
  toast(`Бой: ${tg.name}. Высаживай войска вне красной зоны!`);
  refreshUI();
}

function battleProgress() {
  const total = battle.buildings.length;
  const pct = battle.buildings.filter(b => b.dead).length / total;
  let stars = 0;
  if (pct >= 0.5) stars++;
  if (battle.buildings[0].dead) stars++;
  if (pct >= 1) stars++;
  return { pct, stars };
}

function endBattle(reason) {
  if (battle.result) return;
  const tg = battle.target;
  const { pct, stars } = battleProgress();
  const loot = targetLoot(tg);
  const usd = Math.floor(loot.usd * pct);
  const oilRaw = Math.floor(loot.oil * pct);
  const oil = Math.max(0, Math.min(oilRaw, Math.floor(oilCap() - S.oil)));
  S.usd += usd;
  S.oil += oil;

  // погибшие бойцы не возвращаются
  const lost = {};
  const deadRefs = new Set();
  for (const a of battle.attackers) if (a.dead) { deadRefs.add(a.ref); lost[a.kind] = (lost[a.kind] || 0) + 1; }
  S.units = S.units.filter(u => !deadRefs.has(u));

  S.war.stars[tg.id] = Math.max(S.war.stars[tg.id] || 0, stars);
  S.war.cooldown[tg.id] = Date.now() + TARGET_COOLDOWN * 1000;
  battle.result = { stars, pct, usd, oil, oilLost: oilRaw - oil, lost, reason };
  sfx(stars ? 'victory' : 'defeat');
  if (stars) FX.confetti();
  refreshUI();
}

function leaveBattle() {
  game.mode = 'home';
  battle.result = null;
  ui.overlay = null;
  for (const u of S.units) {
    const b = getB(u.home) || S.buildings[0];
    const T = BUILDINGS[b.type];
    u.x = (b.x + T.w / 2) * TILE; u.y = (b.y + T.h) * TILE + 6;
    u.tx = null; u.target = null; u.wait = Math.random() * 2; u.moving = false;
  }
  fx.shots.length = 0; fx.puffs.length = 0;
  refreshUI();
}

// ===== Высадка =====
function deployAt(x, y) {
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return 'out';
  if (battle.forbid[ty][tx]) return 'forbid';
  let type = battle.selected;
  if (!type || !battle.reserve[type] || !battle.reserve[type].length) {
    type = Object.keys(UNITS).find(k => battle.reserve[k] && battle.reserve[k].length);
    battle.selected = type || null;
    if (!type) return 'empty';
  }
  const ref = battle.reserve[type].pop();
  battle.attackers.push(makeFighter('att', type, x, y, ref));
  sfx('deploy');
  burst(x, y, { n: 5, colors: ['#d8b878', '#efd9a8'], speed: 20, g: 10, life: 0.4, size: 2 });
  return 'ok';
}

function battleClick() {
  if (battle.result) return;
  const r = deployAt(mouse.x, mouse.y);
  if (r === 'forbid') fail('Сюда нельзя: слишком близко к вражеской базе');
  else if (r === 'empty') fail('Все войска уже в бою');
  battle.deployT = 0.3;
  renderBuildBar(true);
}

// ===== Шаг боя =====
function battleUpdate(dt) {
  if (battle.result) return;
  battle.time -= dt;

  // зажатая мышь высаживает войска очередью
  if (mouse.down && mouse.inside) {
    battle.deployT -= dt;
    if (battle.deployT <= 0) {
      battle.deployT = 0.15;
      if (deployAt(mouse.x, mouse.y) === 'ok') renderBuildBar(true);
    }
  }

  const atk = battle.attackers.filter(alive);
  const ens = battle.enemies.filter(alive);
  const bs = battle.buildings.filter(alive);

  for (const f of atk) {
    f.retarget -= dt;
    if (!alive(f.target) || f.retarget <= 0) {
      f.retarget = 0.6;
      f.target = f.heavy
        ? (nearestOf(f, bs) || nearestOf(f, ens))
        : (nearestOf(f, ens, 70) || nearestOf(f, bs) || nearestOf(f, ens));
    }
    if (f.target) engage(f, dt); else f.moving = false;
  }

  for (const e of ens) {
    e.retarget -= dt;
    if (!alive(e.target) || e.retarget <= 0) { e.retarget = 0.5; e.target = nearestOf(e, atk, 110); }
    if (e.target) engage(e, dt);
    else if (Math.hypot(e.hx - e.x, e.hy - e.y) > 2) moveToward(e, e.hx, e.hy, dt);
    else e.moving = false;
  }

  for (const b of bs) if (b.type === 'tower') towerFire(b, atk, dt);
  separate(atk, dt);
  separate(ens, dt);

  if (!battle.buildings.some(alive)) endBattle('all');
  else if (battle.time <= 0) endBattle('time');
  else if (battle.attackers.length && !battle.attackers.some(alive) && reserveCount() === 0) endBattle('troops');
}

// ===== Отрисовка боя =====
function drawBattle(t) {
  ctx.drawImage(battle.sand, 0, 0);
  if (!battle.result && reserveCount() > 0) {
    ctx.fillStyle = 'rgba(190,40,30,0.14)';
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (battle.forbid[y][x]) ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
    }
  }
  const list = [];
  for (const b of battle.buildings) list.push({ y: b.py + b.ph, f: () => drawEnemyBuilding(b, t) });
  for (const f of battle.attackers) if (alive(f)) list.push({ y: f.y, f: () => drawFighter(f) });
  for (const e of battle.enemies) if (alive(e)) list.push({ y: e.y, f: () => drawFighter(e) });
  list.sort((a, b) => a.y - b.y);
  for (const d of list) d.f();

  for (const b of battle.buildings) if (alive(b) && b.hp < b.max) drawHp(b.px + 2, b.py - 6, b.pw - 4, b.hp / b.max, '#ff5a4a');
  for (const f of battle.attackers) if (alive(f)) drawFighterHp(f, '#5dff7a');
  for (const e of battle.enemies) if (alive(e)) drawFighterHp(e, '#ff5a4a');
  drawFx();
  drawEffects();

  if (mouse.inside && !battle.result && reserveCount() > 0) {
    const tx = Math.floor(mouse.x / TILE), ty = Math.floor(mouse.y / TILE);
    const bad = !battle.forbid[ty] || battle.forbid[ty][tx];
    ctx.strokeStyle = bad ? '#ff4a3c' : '#5dff7a';
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(mouse.x) - 4.5, Math.round(mouse.y) - 4.5, 9, 9);
  }
  canvas.style.cursor = 'crosshair';
}

function drawEnemyBuilding(b, t) {
  if (b.dead) { drawRubble(ctx, b.px, b.py, b.pw, b.ph, t); return; }
  drawBuilding(ctx, b.type, b.px, b.py, b.lvl, t, { fill: 0.7, trend: -1, aim: b.aim });
  drawPennant(ctx, b.px + 1, b.py - 1, b.hq);
}

// ===== HTML окон =====
function warmapHTML() {
  const reason = warReason();
  const have = S.units.reduce((s, u) => s + UNITS[u.type].space, 0);
  const cards = TARGETS.map((tg, i) => {
    const st = targetState(i), loot = targetLoot(tg);
    const btn = st.locked ? `Сначала: ${TARGETS[i - 1].name}` : st.cd ? `Восстанавливается: ${st.cd} с` : reason || 'Атаковать';
    const dis = st.locked || st.cd > 0 || !!reason;
    return `<div class="target ${st.locked ? 'locked' : ''}">
      <div class="tn"><b>${tg.name}</b><span class="stars">${starsText(st.stars)}</span></div>
      <div class="td">${tg.desc}</div>
      <div class="tl">Сложность: ${'⚔'.repeat(tg.diff)} · добыча до $${fmt(loot.usd)} и ${fmt(loot.oil)} бар.${loot.repeat ? ' (база уже разграблена)' : ''}<br>
        Нужна армия: от ${tg.army} мест, у тебя ${have}</div>
      <button data-act="attack:${tg.id}" ${dis ? 'disabled' : ''}>${btn}</button>
    </div>`;
  }).join('');
  return `<div class="tmodal"><div class="tcard wide">
    <h2>Карта походов</h2>
    <p class="desc">Отправь армию на вражескую базу. Чем больше разрушишь, тем больше добычи.
      Звёзды: ★ за половину базы, ★ за главное здание, ★ за всё до основания. Погибшие бойцы не вернутся.</p>
    <div class="armyline"><b>Твоя армия:</b> ${armySummary()}</div>
    <div class="targets">${cards}</div>
    <button class="ghost wide" data-act="closeov">Закрыть</button>
  </div></div>`;
}

function resultHTML() {
  const r = battle.result;
  const lost = Object.entries(r.lost).map(([k, n]) => `${UNITS[k].name} ×${n}`).join(', ') || 'нет';
  return `<div class="tmodal"><div class="tcard">
    <h2>${r.stars ? 'Победа!' : 'Поражение'}</h2>
    <div class="bigstars">${starsText(r.stars)}</div>
    <ul class="stats">
      <li>Разрушено: ${Math.round(r.pct * 100)}%</li>
      <li>Добыча: $${fmt(r.usd)} и ${fmt(r.oil)} бар. нефти</li>
      ${r.oilLost ? `<li class="why">Не хватило места для ${fmt(r.oilLost)} бар. нефти</li>` : ''}
      <li>Потери: ${lost}</li>
    </ul>
    <button class="wide" data-act="home">Вернуться домой</button>
  </div></div>`;
}

function battlePanelHTML() {
  const tg = battle.target, { pct, stars } = battleProgress();
  return `<h2>Бой: ${tg.name}</h2>
    <div class="status">Осталось ${Math.max(0, Math.ceil(battle.time))} с</div>
    <div class="bigstars small">${starsText(stars)}</div>
    <div class="prog"><div style="width:${Math.round(pct * 100)}%"></div></div>
    <ul class="stats">
      <li>Разрушено: ${Math.round(pct * 100)}%</li>
      <li>Твоих бойцов в бою: ${battle.attackers.filter(alive).length}</li>
      <li>В резерве: ${reserveCount()}</li>
      <li>Защитников базы: ${battle.enemies.filter(alive).length}</li>
    </ul>
    <p class="tip">Выбери отряд внизу и кликай по песку вне красной зоны — или зажми кнопку мыши, чтобы высаживать очередью.
      Бойцы сами атакуют ближайшие цели. Танки идут прямо на здания.</p>
    ${battle.result ? '' : '<button class="danger wide" data-act="retreat">Завершить бой</button>'}`;
}
