// Набеги разбойников. Воры крадут нефть из вышек и хранилищ, а если нефти нет —
// доллары из казны (дворец и биржа). Диверсанты ломают нефтяные вышки.
// Армия и сторожевые вышки защищают базу.

const raid = {
  active: false, raiders: [], warned: false, faction: null,
  stolen: 0, cash: 0, sabotaged: 0, killed: 0, bounty: 0, lost: 0,
};

const RAID_EASE = 0.82;        // набеги слабее вражеских баз: дома шейха защищают и стены
function raidsEnabled() { return S.tutorial === -1 && readyCount('exchange') > 0; }

function raidTick(dt) {
  if (raid.active) { updateRaid(dt); return; }
  if (!raidsEnabled()) return;
  S.war.raidNext -= dt;
  if (S.war.raidNext <= 15 && !raid.warned) {
    raid.warned = true;
    sfx('horn');
    toast(L('⚠ Разведчики заметили разбойников! Набег через 15 секунд.'));
  }
  if (S.war.raidNext <= 0) startRaid();
}

// кто нападает: разбойники или заморский десант (faction = 'burger')
const foeWord = () => raid.faction ? L('десантников') : L('разбойников');
const foeWho = () => raid.faction ? L('Десантники') : L('Разбойники');

function startRaid(faction = null) {
  const pl = palaceLvl();
  raid.faction = faction;
  const n = faction ? raidMax() : Math.min(raidMax(), 2 + pl + S.war.raidCount);
  const power = raidPower() * RAID_EASE * (faction ? 1.15 : 1);
  const gun = faction ? Math.floor(n * 0.6) : S.war.raidCount >= 1 ? Math.floor(n / 3) : 0;
  const saboteurs = S.war.raidCount >= 1 ? Math.max(1, Math.floor(n / 6)) : 0;
  const kinds = [];
  for (let i = 0; i < n - gun; i++) kinds.push('bandit');
  for (let i = 0; i < gun; i++) kinds.push('gunman');
  for (let i = 0; i < Math.min(3, pl - 1); i++) kinds.push('technical');
  // с каждой эпохой в отрядах всё больше тяжёлой техники
  for (let i = 0; i < Math.min(3, S.era - 1) + (faction ? 1 : 0); i++) kinds.push('elite');
  const side = Math.random() < 0.5 ? -1 : 1;
  const baseY = (3 + Math.random() * 9) * TILE;
  raid.raiders = kinds.map((k, i) => {
    const x = side < 0 ? -10 - i * 6 : W + 10 + i * 6;
    const y = Math.max(20, Math.min(H - 6, baseY + (Math.random() * 2 - 1) * 40));
    const r = makeFighter('raid', k, x, y, undefined, power);
    r.skin = skinFor(k, S.era, faction);
    // первые разбойники-пехотинцы в отряде — диверсанты
    r.mode = k === 'bandit' && i < saboteurs ? 'sabotage' : 'steal';
    r.side = side; r.carry = 0; r.cash = 0; r.work = 0; r.goal = null;
    r.onDeath = onRaiderDeath;
    return r;
  });
  raid.active = true;
  raid.stolen = 0; raid.cash = 0; raid.sabotaged = 0;
  raid.killed = 0; raid.bounty = 0; raid.lost = 0;
  if (!faction) S.war.raidCount++;
  for (const u of S.units) { arm(u); u.target = null; }
  sfx('drums');
  const who = faction ? L('Десант Гамбургерии') : L('Набег');
  toast(saboteurs ? L`⚔ ${who}! ${kinds.length} ${foeWord()} идут на базу, среди них диверсанты (${saboteurs}) — береги вышки!`
    : L`⚔ ${who}! ${kinds.length} ${foeWord()} идут на базу`);
}

function onRaiderDeath(r) {
  const b = nice(ENEMIES[r.kind].bounty * costScale() * (raid.faction ? 2 : 1));
  raid.killed++; raid.bounty += b; S.usd += b;
  floatText(r.x, r.y - 14, `+$${fmt(b)}`, '#8fe58a');
  // отобранная добыча возвращается
  if (r.carry > 0) { S.oil = Math.min(oilCap(), S.oil + Math.floor(r.carry)); r.carry = 0; }
  if (r.cash > 0) { S.usd += Math.floor(r.cash); r.cash = 0; }
}

function rectOf(b) {
  const T = BUILDINGS[b.type];
  return { px: b.x * TILE, py: b.y * TILE, pw: T.w * TILE, ph: T.h * TILE };
}

// Что сейчас можно украсть: сначала нефть, если её нет — доллары
function lootTargets() {
  const ready = S.buildings.filter(b => b.state !== 'building');
  const oil = ready.filter(b => (b.type === 'derrick' && b.buffer >= 1) ||
    ((b.type === 'storage' || b.type === 'palace') && S.oil >= 1));
  if (oil.length) return { kind: 'oil', list: oil };
  if (S.usd >= 1) {
    const vault = ready.filter(b => b.type === 'palace' || b.type === 'exchange');
    if (vault.length) return { kind: 'usd', list: vault };
  }
  return { kind: null, list: [] };
}
function sabotageTargets() {
  return S.buildings.filter(b => b.type === 'derrick' && b.state !== 'building' && !b.broken);
}

function nearestBuilding(r, list) {
  let best = null, bd = Infinity;
  for (const b of list) {
    const q = rectOf(b), d = distToRect(r.x, r.y, q.px, q.py, q.pw, q.ph);
    if (d < bd) { bd = d; best = b; }
  }
  return best;
}

// Идти к зданию; true — уже на месте
function reach(r, b, dt) {
  const q = rectOf(b);
  if (distToRect(r.x, r.y - 3, q.px, q.py, q.pw, q.ph) > 3) { moveToward(r, q.px + q.pw / 2, q.py + q.ph / 2, dt); return false; }
  r.moving = false;
  return true;
}

function updateRaid(dt) {
  const defenders = S.units.filter(alive);
  const loot = lootTargets();
  const oilK = oilScale(), cashK = costScale();
  const sabo = sabotageTargets();

  for (const r of raid.raiders) {
    if (!alive(r)) continue;
    // отбиваются от защитников поблизости
    if (r.mode !== 'flee') {
      const foe = nearestOf(r, defenders, r.range + 28);
      if (foe) { r.target = foe; r.work = 0; engage(r, dt); continue; }
    }

    if (r.mode === 'sabotage') {
      if (!r.goal || !sabo.includes(r.goal)) { r.goal = nearestBuilding(r, sabo); r.work = 0; }
      if (!r.goal) { r.mode = 'steal'; continue; } // ломать нечего — идёт воровать
      if (reach(r, r.goal, dt)) {
        r.work += dt;
        if (Math.random() < dt * 8) { burst(r.x + r.dir * 5, r.y - 6, { n: 3, colors: ['#ffe680', '#ff9a3a'], speed: 30, g: 60, life: 0.3 }); sfx('slash'); }
        if (r.work >= SABOTAGE_TIME) {
          breakDerrick(r.goal);
          raid.sabotaged++;
          r.mode = 'flee';
        }
      }
    } else if (r.mode === 'steal') {
      if (!r.goal || !loot.list.includes(r.goal) || r.goalKind !== loot.kind) {
        r.goal = nearestBuilding(r, loot.list);
        r.goalKind = loot.kind;
      }
      if (!r.goal) {
        // красть нечего — напоследок пытается сломать вышку, иначе уходит
        r.mode = sabo.length && !r.triedSabotage ? 'sabotage' : 'flee';
        r.triedSabotage = true;
        continue;
      }
      if (reach(r, r.goal, dt)) {
        if (r.goalKind === 'oil') {
          let take = Math.min(STEAL_RATE * oilK * dt, RAID_CARRY * oilK - r.carry);
          if (r.goal.type === 'derrick') { take = Math.min(take, r.goal.buffer); r.goal.buffer -= take; }
          else { take = Math.min(take, S.oil); S.oil -= take; }
          r.carry += take;
          if (r.carry >= RAID_CARRY * oilK - 0.01) r.mode = 'flee';
        } else {
          const take = Math.min(CASH_RATE * cashK * dt, CASH_CARRY * cashK - r.cash, S.usd);
          S.usd -= take; r.cash += take;
          if (r.cash >= CASH_CARRY * cashK - 0.01) r.mode = 'flee';
        }
      }
    } else {
      // убегают с добычей к краю карты
      moveToward(r, r.side < 0 ? -30 : W + 30, r.y, dt);
      if (r.x < -12 || r.x > W + 12) {
        raid.stolen += r.carry; raid.cash += r.cash;
        r.escaped = true; r.dead = true;
      }
    }
  }

  // защитники бьют ближайших разбойников
  const foes = raid.raiders.filter(alive);
  for (const u of defenders) {
    u.retarget -= dt;
    if (!alive(u.target) || u.retarget <= 0) { u.retarget = 0.5; u.target = nearestOf(u, foes); }
    if (u.target) engage(u, dt); else u.moving = false;
  }
  for (const b of S.buildings) if (b.type === 'tower' && b.state !== 'building') towerFire(b, foes, dt);
  separate(defenders, dt);
  separate(foes, dt);

  // павшие защитники
  const before = S.units.length;
  S.units = S.units.filter(u => !u.dead);
  raid.lost += before - S.units.length;

  if (!raid.raiders.some(alive)) endRaid();
}

// Диверсия: вышка горит и не качает, пока её не починят
function breakDerrick(b) {
  b.broken = true;
  b.brokenT = DERRICK_SELF_REPAIR;
  b.repairing = false;
  const cx = (b.x + 1) * TILE, cy = (b.y + 1) * TILE;
  sfx('explode'); shakeScreen(3); FX.explosion(cx, cy);
  floatText(cx, b.y * TILE, L('Вышка сломана!'), '#ff6a5a');
}

function endRaid() {
  raid.active = false;
  raid.warned = false;
  raid.raiders = [];
  S.war.raidNext = RAID_GAP[0] + Math.random() * (RAID_GAP[1] - RAID_GAP[0]);
  for (const u of S.units) { u.hp = u.max; u.target = null; u.tx = null; u.wait = Math.random() * 2; }

  const oil = Math.floor(raid.stolen), cash = Math.floor(raid.cash), sab = raid.sabotaged;
  const damage = oil > 0 || cash > 0 || sab > 0;
  // Отбитым считается только набег, где разбойников победили и ничего не потеряли
  const repelled = raid.killed > 0 && !damage;
  let msg;
  if (repelled) {
    S.war.defended++;
    if (raid.faction === 'burger') S.mini.landingBeaten = true;   // открывает Кетчуп-тир
    msg = L`🛡 Набег отбит! Побеждено ${foeWord()}: ${raid.killed}, награда $${fmt(raid.bounty)}`;
  } else if (!damage) {
    msg = L`${foeWho()} ничего не нашли и ушли. Набег не засчитан как отбитый — их никто не остановил`;
  } else {
    const parts = [];
    if (oil) parts.push(L`унесли ${fmt(oil)} бар. нефти`);
    if (cash) parts.push(L`украли $${fmt(cash)}`);
    if (sab) parts.push(L`сломали вышек: ${sab}`);
    msg = L`${foeWho()} ${parts.join(', ')}. Побеждено: ${raid.killed}`;
  }
  if (raid.lost) msg += L`. Потери: ${raid.lost}`;
  sfx(repelled ? 'goal' : 'error');
  toast(msg);
}

function drawRaiders() {
  for (const r of raid.raiders) if (alive(r)) drawFighterHp(r, '#ff5a4a');
  for (const u of S.units) drawFighterHp(u, '#5dff7a');
}
