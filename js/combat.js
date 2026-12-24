// Общий боевой движок: бойцы, поиск целей, атаки, выстрелы и эффекты.
// Боец — объект с x, y (точка у ног), hp, dmg, range, rate, speed, target.
// Здание-цель — объект с isBuilding и прямоугольником px, py, pw, ph.

const fx = { shots: [], puffs: [] };

function statsOf(kind) { return UNITS[kind] || ENEMIES[kind]; }
function alive(t) { return !!t && !t.dead && t.hp > 0; }

// power усиливает врага: больше здоровья и урона
function makeFighter(team, kind, x, y, ref, power = 1) {
  const s = statsOf(kind);
  return {
    team, kind, x, y, ref,
    hp: Math.round(s.hp * power), max: Math.round(s.hp * power), dmg: s.dmg * power, range: s.range, rate: s.rate, speed: s.speed, heavy: !!s.heavy,
    cd: Math.random() * 0.6, target: null, retarget: 0, dir: x < W / 2 ? 1 : -1,
    anim: 0, moving: false, dead: false,
  };
}

// Домашний юнит получает боевые параметры перед боем у базы
function arm(u) {
  const s = UNITS[u.type], k = unitPower(u.type);
  u.kind = u.type;
  u.max = Math.round(s.hp * k);
  u.hp = u.max;
  u.dmg = s.dmg * k; u.range = s.range; u.rate = s.rate; u.speed = s.speed; u.heavy = !!s.heavy;
  u.cd = 0; u.retarget = 0; u.dead = false;
}

function distToRect(x, y, rx, ry, rw, rh) {
  const dx = Math.max(rx - x, 0, x - (rx + rw));
  const dy = Math.max(ry - y, 0, y - (ry + rh));
  return Math.hypot(dx, dy);
}
function targetPoint(t) { return t.isBuilding ? { x: t.px + t.pw / 2, y: t.py + t.ph / 2 } : { x: t.x, y: t.y }; }
function targetDist(f, t) {
  return t.isBuilding ? distToRect(f.x, f.y - 4, t.px, t.py, t.pw, t.ph) : Math.hypot(t.x - f.x, t.y - f.y);
}

function nearestOf(f, list, maxD = Infinity) {
  let best = null, bd = maxD;
  for (const t of list) {
    if (!alive(t)) continue;
    const d = targetDist(f, t);
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}

function moveToward(f, x, y, dt) {
  const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy);
  if (d < 0.5) { f.moving = false; return true; }
  const s = Math.min(d, f.speed * dt);
  f.x += dx / d * s; f.y += dy / d * s;
  if (Math.abs(dx) > 0.5) f.dir = dx > 0 ? 1 : -1;
  f.moving = true; f.anim += dt;
  // техника поднимает пыль
  if ((f.kind === 'jeep' || f.kind === 'tank' || f.kind === 'technical') && Math.random() < dt * 10) {
    burst(f.x - f.dir * 6, f.y - 1, { n: 2, colors: ['#d8b878', '#efd9a8'], speed: 8, up: 6, g: -4, life: 0.6, size: 2 });
  }
  return d <= s;
}

// Подойти к цели на дистанцию удара и атаковать
function engage(f, dt) {
  const t = f.target;
  const p = targetPoint(t);
  if (targetDist(f, t) > f.range) { moveToward(f, p.x, p.y, dt); return; }
  f.moving = false;
  if (Math.abs(p.x - f.x) > 1) f.dir = p.x > f.x ? 1 : -1;
  f.cd -= dt;
  if (f.cd <= 0) {
    f.cd = 1 / f.rate;
    hit(f.x + f.dir * 4, f.y - 7, t, f.dmg, f.range > 20, f.heavy);
  }
}

function hit(sx, sy, t, dmg, ranged, heavy) {
  const p = targetPoint(t);
  const tx = p.x + (Math.random() * 6 - 3), ty = (t.isBuilding ? p.y : p.y - 5) + (Math.random() * 4 - 2);
  if (ranged) {
    fx.shots.push({ x1: sx, y1: sy, x2: tx, y2: ty, life: heavy ? 0.14 : 0.08, c: heavy ? '#ffb347' : '#fff3a0' });
    fx.puffs.push({ x: sx, y: sy, life: 0.06, max: 0.06, r: heavy ? 3 : 1, c: '#ffe680' }); // вспышка выстрела
  }
  if (heavy) { sfx('boom'); shakeScreen(2); burst(tx, ty, { n: 10, colors: ['#ff9a3a', '#ffd84a', '#5e5040'], speed: 45, up: 20, g: 120, life: 0.45, size: 2 }); }
  else if (ranged) { sfx('shot'); FX.hit(tx, ty); }
  else { sfx('slash'); FX.hit(tx, ty); }
  const pr = heavy ? 6 : 2, pl = heavy ? 0.4 : 0.15;
  fx.puffs.push({ x: tx, y: ty, life: pl, max: pl, r: pr, c: heavy ? '#ff9a3a' : '#ffffff' });
  t.hp -= dmg;
  if (t.hp <= 0 && !t.dead) {
    t.hp = 0; t.dead = true;
    fx.puffs.push({ x: p.x, y: t.isBuilding ? p.y : p.y - 4, life: 0.6, max: 0.6, r: t.isBuilding ? 12 : 5, c: '#a89a80' });
    if (t.isBuilding) { sfx('explode'); shakeScreen(5); FX.explosion(p.x, p.y); }
    else { sfx('die'); FX.death(p.x, p.y - 4); }
    if (t.onDeath) t.onDeath(t);
  }
}

// Сторожевая вышка: стреляет в ближайшего врага в радиусе
function towerFire(b, foes, dt) {
  const s = TOWER_STATS;
  b.cd = (b.cd || 0) - dt;
  if (b.cd > 0) return;
  const cx = (b.x + 0.5) * TILE, cy = b.y * TILE - 4;
  let best = null, bd = towerRange(b.lvl);
  for (const f of foes) {
    if (!alive(f)) continue;
    const d = Math.hypot(f.x - cx, f.y - 5 - cy);
    if (d < bd) { bd = d; best = f; }
  }
  if (!best) return;
  b.cd = 1 / s.rate;
  b.aim = Math.atan2(best.y - 5 - cy, best.x - cx);
  hit(cx + Math.cos(b.aim) * 6, cy - 1 + Math.sin(b.aim) * 6, best, towerDmg(b.lvl) * (b.k || 1), true, false);
}

// Бойцы немного расталкивают друг друга, чтобы не слипаться в одну точку
function separate(list, dt) {
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    if (!alive(a) || !alive(b)) continue;
    let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    const min = 7;
    if (d >= min) continue;
    if (d < 0.01) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d = Math.hypot(dx, dy); }
    const push = (min - d) * Math.min(1, dt * 8) / 2;
    a.x -= dx / d * push; a.y -= dy / d * push;
    b.x += dx / d * push; b.y += dy / d * push;
  }
}

function updateFx(dt) {
  for (const a of [fx.shots, fx.puffs]) {
    for (const e of a) e.life -= dt;
    for (let i = a.length - 1; i >= 0; i--) if (a[i].life <= 0) a.splice(i, 1);
  }
}

function drawFx() {
  ctx.lineWidth = 1;
  for (const s of fx.shots) {
    ctx.strokeStyle = s.c;
    ctx.beginPath();
    ctx.moveTo(Math.round(s.x1) + 0.5, Math.round(s.y1) + 0.5);
    ctx.lineTo(Math.round(s.x2) + 0.5, Math.round(s.y2) + 0.5);
    ctx.stroke();
  }
  bctx = ctx;
  for (const p of fx.puffs) {
    const k = 1 - p.life / p.max, r = Math.max(1, Math.round(p.r * (0.5 + k)));
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    R(p.x - r, p.y - r, r * 2, r * 2, p.c);
    ctx.globalAlpha = 1;
  }
}

function drawHp(x, y, w, frac, c) {
  bctx = ctx;
  R(x - 1, y - 1, w + 2, 3, '#1a1208');
  R(x, y, Math.max(1, Math.round(w * frac)), 1, c);
}

function drawFighter(f) {
  const set = spriteSet(f);
  const spr = set[f.dir > 0 ? 'right' : 'left'][set.air ? Math.floor(performance.now() / 70) % 2 : f.moving ? Math.floor(f.anim * 6) % 2 : 0];
  // летающая техника висит над своей тенью
  const air = set.air ? set.air + Math.round(Math.sin((f.x + f.y) * 0.05 + performance.now() / 250)) : 0;
  const x = Math.round(f.x - spr.width / 2), y = Math.round(f.y - spr.height) - air;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(x + 2, y + air + spr.height - 1, spr.width - 4, 2);
  ctx.drawImage(spr, x, y);
  if (f.carry > 0 || f.cash > 0) { // мешок с краденой нефтью или деньгами
    bctx = ctx;
    R(x + spr.width - 3, y - 2, 5, 5, '#2a1e1a');
    R(x + spr.width - 2, y - 1, 3, 3, f.cash > 0 ? '#4caf50' : '#c9a15a');
  }
}

function drawFighterHp(f, c) {
  if (!f.max || f.hp >= f.max || f.hp <= 0) return;
  const set = spriteSet(f), h = set.right[0].height + (set.air || 0);
  drawHp(Math.round(f.x) - 6, Math.round(f.y) - h - 4, 12, f.hp / f.max, c);
}
