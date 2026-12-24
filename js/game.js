// Игровой цикл: шейх, войска, мышь, режим стройки, отрисовка сцены.

const game = { mode: 'home' }; // 'home' — своя база, 'battle' — поход

const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

// Телефон: узкий экран или телефон лёжа (низкий экран)
const MOBILE_MQ = matchMedia('(max-width: 760px), (max-height: 500px)');

function fit() {
  // сначала сжимаем карту: иначе после поворота телефона широкая карта
  // растягивает страницу и экран кажется шире, чем он есть
  canvas.style.width = canvas.style.height = '1px';
  const mobile = MOBILE_MQ.matches;
  const landscape = mobile && document.documentElement.clientWidth > innerHeight;
  const cl = document.body.classList;
  cl.toggle('mobile', mobile);
  cl.toggle('m-landscape', landscape);
  cl.toggle('m-portrait', mobile && !landscape);
  const vw = document.documentElement.clientWidth, vh = innerHeight;
  const top = document.getElementById('topbar').offsetHeight;
  const bar = document.getElementById('buildbar').offsetHeight;
  let aw, ah;
  if (!mobile) {
    // поля страницы (40px по бокам, 28px сверху и снизу), промежутки 18px, рамка карты 8px
    aw = vw - document.getElementById('panelWrap').offsetWidth - 80 - 18 - 8;
    ah = vh - top - bar - 56 - 36 - 8;
  } else if (landscape) {
    aw = vw - 250 - 30;                  // справа панель 250px
    ah = vh - top - bar - 26;
  } else {
    aw = vw - 16;
    ah = (vh - top - bar) * 0.55;       // остальное — панели под картой
  }
  let s = Math.min(aw / W, ah / H);
  // на больших экранах — ровный пиксельный масштаб, на маленьких — сколько влезет
  s = s >= 1 && !mobile ? Math.min(4, Math.floor(s * 2) / 2) : Math.max(0.5, Math.min(4, s));
  canvas.style.width = W * s + 'px';
  canvas.style.height = H * s + 'px';
  document.body.style.setProperty('--bar-h', bar + 'px');
  document.body.style.setProperty('--stage-h', H * s + 8 + 'px');   // боковая панель по высоте карты
}

// ===== Шейх =====
const HB = { w: 10, h: 5 }; // хитбокс ног
const player = { x: 13 * TILE + 3, y: 9 * TILE + 6, dir: 'down', frame: 0, animTime: 0, moving: false, speed: 55 };

function isSolidAt(px, py) {
  const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return true;
  return world.occ[ty][tx] !== null;
}
function collides(x, y) {
  return isSolidAt(x, y) || isSolidAt(x + HB.w - 1, y) ||
         isSolidAt(x, y + HB.h - 1) || isSolidAt(x + HB.w - 1, y + HB.h - 1);
}

const keys = new Set();
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};
addEventListener('keydown', e => {
  if (KEYMAP[e.code]) { keys.add(KEYMAP[e.code]); e.preventDefault(); }
  if (e.key === 'Shift') keys.add('run');
  if (e.code === 'KeyP' && !e.repeat) { togglePause(); return; }
  if (finale.active) { if (e.key === 'Escape') closeFinale(); return; }
  if (mini.active) { miniKey(e); return; }
  if (e.key === 'Escape' && game.mode === 'home') { if (ui.buildType) ui.buildType = null; else ui.selected = null; renderPanel(true); renderBuildBar(true); }
});
addEventListener('keyup', e => {
  if (KEYMAP[e.code]) keys.delete(KEYMAP[e.code]);
  if (e.key === 'Shift') keys.delete('run');
  if (['Space', 'Enter', 'ArrowUp', 'KeyW'].includes(e.code)) miniRelease();
});
addEventListener('blur', () => keys.clear());

// ===== Ходьба по клику/касанию: поиск пути по клеткам в обход зданий =====
const walk = { path: [], dest: null, run: false, stuckT: 0 };

function freeTile(tx, ty) { return tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS && world.occ[ty][tx] === null; }

function walkTo(x, y) {
  const sx = Math.floor((player.x + HB.w / 2) / TILE), sy = Math.floor((player.y + HB.h / 2) / TILE);
  let tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  // поиск в ширину от шейха; цель — нужная клетка или ближайшая к ней свободная
  const prev = new Map(), key = (a, b) => a * 100 + b;
  const q = [[sx, sy]]; prev.set(key(sx, sy), null);
  let best = [sx, sy], bestD = Math.hypot(sx - tx, sy - ty);
  while (q.length) {
    const [cx, cy] = q.shift();
    const d = Math.hypot(cx - tx, cy - ty);
    if (d < bestD) { bestD = d; best = [cx, cy]; }
    if (d === 0) break;
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + ox, ny = cy + oy;
      if (!freeTile(nx, ny) || prev.has(key(nx, ny))) continue;
      prev.set(key(nx, ny), [cx, cy]);
      q.push([nx, ny]);
    }
  }
  const path = [];
  for (let c = best; c; c = prev.get(key(c[0], c[1]))) path.unshift(c);
  path.shift(); // клетка, где шейх уже стоит
  // последняя точка — ровно туда, куда нажали, если там свободно
  walk.path = path.map(([cx, cy]) => ({ x: cx * TILE + TILE / 2, y: cy * TILE + TILE / 2 }));
  if (bestD === 0 && walk.path.length) walk.path[walk.path.length - 1] = { x, y };
  else if (bestD === 0) walk.path = [{ x, y }];
  walk.dest = walk.path.length ? walk.path[walk.path.length - 1] : null;
  walk.run = path.length > 9;
  walk.stuckT = 0;
}

function stopWalk() { walk.path = []; walk.dest = null; }

// Метка цели: пульсирующий ромб на песке
function drawWalkMarker(t) {
  if (!walk.dest) return;
  bctx = ctx;
  const x = Math.round(walk.dest.x), y = Math.round(walk.dest.y), r = 3 + Math.round((Math.sin(t * 8) + 1));
  for (let i = -r; i <= r; i++) {
    const h = r - Math.abs(i);
    R(x + i, y - h, 1, 1, '#ffd84a'); R(x + i, y + h, 1, 1, '#ffd84a');
  }
}

function updatePlayer(dt) {
  let dx = 0, dy = 0;
  if (keys.has('left')) dx -= 1;
  if (keys.has('right')) dx += 1;
  if (keys.has('up')) dy -= 1;
  if (keys.has('down')) dy += 1;
  let auto = false;
  if (dx || dy) stopWalk();                       // клавиши отменяют ходьбу по клику
  else if (walk.path.length) {
    const p = walk.path[0];
    const ex = p.x - (player.x + HB.w / 2), ey = p.y - (player.y + HB.h / 2);
    if (Math.hypot(ex, ey) < 1.5) { walk.path.shift(); if (!walk.path.length) walk.dest = null; }
    else { dx = ex; dy = ey; auto = true; }
  }
  player.moving = dx !== 0 || dy !== 0;
  if (player.moving) {
    if (Math.abs(dx) > Math.abs(dy) * (auto ? 1.2 : 0)) player.dir = dx > 0 ? 'right' : 'left';
    else player.dir = dy > 0 ? 'down' : 'up';
    const run = keys.has('run') || (auto && walk.run) ? 1.7 : 1;
    const len = Math.hypot(dx, dy);
    const sp = player.speed * run * dt;
    const step = auto ? Math.min(sp, len) : sp;     // не перескакивать точку пути
    const nx = player.x + dx / len * step, ny = player.y + dy / len * step;
    const ox = player.x, oy = player.y;
    if (!collides(nx, player.y)) player.x = nx;
    if (!collides(player.x, ny)) player.y = ny;
    // упёрся и не двигается — бросаем путь
    if (auto) {
      if (Math.hypot(player.x - ox, player.y - oy) < step * 0.2) walk.stuckT += dt; else walk.stuckT = 0;
      if (walk.stuckT > 0.4) stopWalk();
    }
    player.animTime += dt * run;
    player.frame = [1, 0, 2, 0][Math.floor(player.animTime * 8) % 4];
  } else {
    player.frame = 0; player.animTime = 0;
  }
  // шейх лично собирает нефть с ближайших вышек
  const pcx = player.x + HB.w / 2, pcy = player.y + HB.h / 2;
  for (const b of S.buildings) {
    if (b.type !== 'derrick' || b.state === 'building' || b.buffer < 5) continue;
    const cx = (b.x + 1) * TILE, cy = (b.y + 1) * TILE;
    if (Math.hypot(pcx - cx, pcy - cy) < 30) collect(b, true);
  }
}

function drawPlayer() {
  const spr = HERO[player.dir][player.frame];
  const sx = Math.round(player.x + HB.w / 2 - spr.width / 2);
  const sy = Math.round(player.y + HB.h - spr.height + 1);
  const bob = player.moving && player.frame !== 0 ? -1 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(sx + 3, sy + spr.height - 2, spr.width - 6, 2);
  ctx.drawImage(spr, sx, sy + bob);
}

// ===== Войска бродят возле своих зданий =====
function pickTarget(u) {
  const b = getB(u.home) || S.buildings[0];
  const T = BUILDINGS[b.type];
  const cx = (b.x + T.w / 2) * TILE, cy = (b.y + T.h / 2) * TILE;
  for (let i = 0; i < 10; i++) {
    const x = cx + (Math.random() * 2 - 1) * TILE * 4, y = cy + (Math.random() * 2 - 1) * TILE * 4;
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if (tx < 0 || ty < 1 || tx >= COLS || ty >= ROWS || world.occ[ty][tx] !== null) continue;
    u.tx = x; u.ty = y;
    return;
  }
  u.wait = 1;
}

function updateUnits(dt) {
  for (const u of S.units) {
    if (u.wait > 0) { u.wait -= dt; u.moving = false; continue; }
    if (u.tx == null) { pickTarget(u); continue; }
    const dx = u.tx - u.x, dy = u.ty - u.y, d = Math.hypot(dx, dy);
    const sp = UNITS[u.type].speed * dt;
    if (d <= sp) {
      u.x = u.tx; u.y = u.ty; u.tx = null; u.wait = 1 + Math.random() * 4; u.moving = false;
    } else {
      u.x += dx / d * sp; u.y += dy / d * sp;
      if (Math.abs(dx) > 0.5) u.dir = dx > 0 ? 1 : -1;
      u.moving = true; u.anim += dt;
    }
  }
}

// ===== Мышь =====
const mouse = { x: -1, y: -1, inside: false, down: false, touch: false };
// стройка пальцем: палец двигает «призрак» здания, здание ставится, когда палец отпущен
const drag = { id: null };
function readMouse(e) {
  const r = canvas.getBoundingClientRect();
  mouse.x = Math.max(0, Math.min(W - 0.01, (e.clientX - r.left) * W / r.width));
  mouse.y = Math.max(0, Math.min(H - 0.01, (e.clientY - r.top) * H / r.height));
  mouse.inside = true;
  mouse.touch = e.pointerType === 'touch' || e.pointerType === 'pen';
}
canvas.addEventListener('mousemove', readMouse);
canvas.addEventListener('mouseleave', () => { if (!mouse.touch) mouse.inside = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (finale.active) return;            // во время финала карта не нажимается
  readMouse(e);
  if (mini.active) { if (e.button === 0) miniPress(); return; }
  if (game.mode === 'battle') {
    if (e.button === 0) { mouse.down = true; battleClick(); }
    return;
  }
  if (e.button === 2) { ui.buildType = null; renderPanel(true); renderBuildBar(true); return; }
  if (ui.buildType && mouse.touch) {
    drag.id = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    return;
  }
  handleClick();
});
canvas.addEventListener('pointermove', e => {
  if (drag.id !== null && e.pointerId !== drag.id) return;
  readMouse(e);
});
function endDrag(e, place) {
  if (drag.id === null || e.pointerId !== drag.id) return;
  drag.id = null;
  if (place && ui.buildType) { readMouse(e); handleClick(); }
}
canvas.addEventListener('pointerup', e => endDrag(e, true));
canvas.addEventListener('pointercancel', e => endDrag(e, false));
addEventListener('pointerup', () => { mouse.down = false; miniRelease(); });
// страховка для мобильных браузеров: касание карты никогда не листает страницу
['touchstart', 'touchmove'].forEach(t => canvas.addEventListener(t, e => e.preventDefault(), { passive: false }));

function ghostPos() {
  const T = BUILDINGS[ui.buildType];
  // под пальцем здание не видно, поэтому на телефоне призрак чуть выше точки касания
  const lift = mouse.touch ? TILE * 1.5 + T.h * TILE / 2 : 0;
  return { x: Math.round(mouse.x / TILE - T.w / 2), y: Math.round((mouse.y - lift) / TILE - T.h / 2) };
}
function hasBubble(b) { return b.type === 'derrick' && b.state !== 'building' && !b.broken && b.buffer >= 5; }
function bubbleRect(b) { return { x: (b.x + 1) * TILE - 6, y: b.y * TILE - 13, w: 12, h: 14 }; }

function buildingAt(x, y) {
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  const id = world.occ[ty] && world.occ[ty][tx];
  return typeof id === 'number' ? getB(id) : null;
}

function handleClick() {
  if (ui.buildType) {
    const g = ghostPos();
    if (tryPlace(ui.buildType, g.x, g.y)) ui.buildType = null;
  } else {
    let hit = null;
    for (const b of S.buildings) {
      const r = bubbleRect(b);
      if (hasBubble(b) && mouse.x >= r.x && mouse.x < r.x + r.w && mouse.y >= r.y && mouse.y < r.y + r.h) hit = b;
    }
    if (hit) { collect(hit); }
    else if (heroHit(mouse.x, mouse.y)) { ui.selected = 'hero'; sheikhSpeak(); }
    else {
      const b = buildingAt(mouse.x, mouse.y);
      if (b && b.type === 'derrick' && b.state !== 'building' && b.buffer >= 1) collect(b);
      ui.selected = b ? b.id : null;
      if (!b) walkTo(mouse.x, mouse.y);              // клик по песку — шейх идёт туда
    }
  }
  renderPanel(true); renderBuildBar(true);
}

// ===== Отрисовка =====
function drawBuildingObj(b, t) {
  const T = BUILDINGS[b.type];
  const px = b.x * TILE, py = b.y * TILE;
  if (b.state === 'building') { drawConstruction(ctx, px, py, T.w, T.h); return; }
  drawBuilding(ctx, b.type, px, py, b.lvl, b.broken ? 0 : t, { fill: S.oil / oilCap(), trend: priceTrend(), aim: b.aim });
  if (b.state === 'upgrading') drawScaffold(ctx, px, py, T.w, T.h);
  if (b.broken) drawBrokenDerrick(b, px, py, t);
}

// Сломанная вышка: огонь у основания, дым и значок поломки
function drawBrokenDerrick(b, px, py, t) {
  bctx = ctx;
  const f = Math.floor(t * 10) % 3;
  R(px + 13, py + 22 - f, 3, 5 + f, '#ff5a2a');
  R(px + 16, py + 23 - (2 - f), 3, 4 + (2 - f), '#ff9a3a');
  R(px + 14, py + 25, 4, 2, '#ffd84a');
  if (Math.random() < 0.25) burst(px + 16, py + 20, { n: 1, colors: ['rgba(50,50,50,.7)', 'rgba(80,80,80,.6)'], speed: 4, up: 14, g: -6, life: 1.4, size: 3 });
  // красный значок над вышкой
  const bob = Math.round(Math.sin(t * 5) * 1);
  R(px + 10, py - 12 + bob, 12, 11, '#2a1e1a');
  R(px + 11, py - 11 + bob, 10, 9, b.repairing ? '#e8b23a' : '#d9452b');
  if (b.repairing) { // гаечный ключ
    R(px + 14, py - 9 + bob, 2, 6, '#2a1e1a'); R(px + 13, py - 10 + bob, 4, 2, '#2a1e1a');
  } else { // восклицательный знак
    R(px + 15, py - 10 + bob, 2, 4, '#fff'); R(px + 15, py - 5 + bob, 2, 2, '#fff');
  }
}

// надпись на карте — рисуется чётким шрифтом в слое TXT (js/textlayer.js)
function pixelText(text, x, y, color, alpha = 1) {
  TXT.text(text, x, y, { size: 7, color, alpha, minPx: 12 });
}

function drawOverlays(t) {
  bctx = ctx;
  for (const b of S.buildings) {
    const T = BUILDINGS[b.type];
    const px = b.x * TILE, py = b.y * TILE, pw = T.w * TILE;
    // выделение
    if (ui.selected === b.id) {
      ctx.strokeStyle = `rgba(255,255,255,${0.55 + Math.sin(t * 6) * 0.35})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, T.h * TILE - 1);
    }
    // прогресс стройки
    if (b.state !== 'ready') {
      const p = 1 - b.timer / b.total;
      R(px + 4, py - 5, pw - 8, 4, '#1a1208');
      R(px + 5, py - 4, Math.round((pw - 10) * p), 2, b.state === 'building' ? '#4caf50' : '#e8b23a');
    } else if (b.queue && b.queue.length) {
      const q = b.queue[0], p = 1 - q.t / UNITS[q.type].time;
      R(px + 4, py - 5, pw - 8, 4, '#1a1208');
      R(px + 5, py - 4, Math.round((pw - 10) * p), 2, '#5aa9ff');
    }
    // бочка над вышкой
    if (hasBubble(b)) {
      const r = bubbleRect(b), bob = Math.round(Math.sin(t * 4 + b.id) * 1.5);
      const full = b.buffer >= derrickBuffer(b.lvl);
      R(r.x, r.y + bob, 12, 11, '#2a1e1a');
      R(r.x + 1, r.y + 1 + bob, 10, 9, full ? '#ffe9a8' : '#fff');
      R(r.x + 5, r.y + 11 + bob, 2, 2, '#2a1e1a');
      R(r.x + 4, r.y + 2 + bob, 4, 7, '#2a2a35');
      R(r.x + 4, r.y + 3 + bob, 4, 1, '#e8b23a');
      R(r.x + 4, r.y + 7 + bob, 4, 1, '#e8b23a');
    }
  }
  // призрак здания в режиме стройки
  if (ui.buildType && mouse.inside) {
    const T = BUILDINGS[ui.buildType], g = ghostPos();
    const ok = canPlace(ui.buildType, g.x, g.y) && !buildReason(ui.buildType);
    ctx.fillStyle = ok ? 'rgba(80,255,120,0.35)' : 'rgba(255,60,60,0.4)';
    ctx.fillRect(g.x * TILE, g.y * TILE, T.w * TILE, T.h * TILE);
    ctx.globalAlpha = 0.75;
    drawBuilding(ctx, ui.buildType, g.x * TILE, g.y * TILE, 1, t, { fill: 0, trend: 1 });
    ctx.globalAlpha = 1;
  }
  drawTutorialArrow(t);
  for (const f of floaters) pixelText(f.text, f.x, f.y, f.color, Math.min(1, f.life));
}

function draw(t) {
  ctx.drawImage(world.sand, 0, 0);
  drawWater(ctx, t);
  drawAmbient(t);
  const list = [];
  for (const b of S.buildings) list.push({ y: (b.y + BUILDINGS[b.type].h) * TILE, f: () => drawBuildingObj(b, t) });
  for (const [x, y] of world.palms) list.push({ y: (y + 1) * TILE, f: () => drawPalm(ctx, x, y, t) });
  for (const [x, y] of world.rocks) list.push({ y: (y + 1) * TILE, f: () => drawRock(ctx, x, y) });
  for (const u of S.units) list.push({ y: u.y, f: () => drawFighter(u) });
  for (const r of raid.raiders) if (alive(r)) list.push({ y: r.y, f: () => drawFighter(r) });
  drawWalkMarker(t);
  drawHeroSelection(t);
  list.push({ y: player.y + HB.h, f: drawPlayer });
  list.sort((a, b) => a.y - b.y);
  for (const d of list) d.f();
  drawFx();
  drawEffects();
  drawSkyTraffic(t);
  drawRaiders();
  if (raid.active) drawRaidVignette(t);
  drawOverlays(t);
  drawSpeech();
  drawSheikhHint(t);

  // курсор
  const hover = !ui.buildType && mouse.inside && buildingAt(mouse.x, mouse.y);
  canvas.style.cursor = ui.buildType ? 'crosshair' : hover ? 'pointer' : 'default';
}

// Новая эпоха меняет землю, фон страницы, миниатюры зданий и значки войск
function applyEraLook() {
  world.sand = makeSand(11, world.water, S.era);
  makeThumbs();
  if (window.setBackdropEra) setBackdropEra(S.era);
  document.body.dataset.era = eraLook(S.era);
}

// ===== Пауза =====
// Игра замирает целиком: экономика, набеги, бой, музыка и звуки
function togglePause(force) {
  const on = force == null ? !game.paused : force;
  if (on === !!game.paused) return;
  game.paused = on;
  if (on) {
    game.pausedAt = performance.now() / 1000;
    keys.clear();
    if (sound.ctx && sound.ctx.state === 'running') sound.ctx.suspend().catch(() => {});
  } else {
    last = performance.now();
    if (sound.ctx) sound.ctx.resume().catch(() => {});
  }
  document.body.classList.toggle('paused', on);
  $('pauseScreen').hidden = !on;
  $('btnFinalePreview').hidden = !finaleUnlocked();
  renderHUD(true);
}

// ===== Цикл =====
let last = performance.now(), saveT = 0;
function loop(now) {
  const realDt = Math.min((now - last) / 1000, 60);
  last = now;
  const dt = Math.min(realDt, 0.05);
  if (finale.active) {
    // музыкальная сцена финала: игра стоит, пока шейх поёт
    if (!game.paused) finaleUpdate(dt);
    drawFinale();
  } else if (mini.active) {
    // мини-игра: база стоит, пока шейх развлекается
    if (!game.paused) miniUpdate(dt);
    drawMini(game.paused ? game.pausedAt : now / 1000);
  } else if (game.paused) {
    if (game.mode === 'battle') drawBattle(game.pausedAt); else draw(game.pausedAt);
  } else {
    economyUpdate(realDt);
    if (game.mode === 'battle') {
      battleUpdate(dt);
    } else {
      tutorialUpdate();
      updatePlayer(dt);
      raidTick(dt);
      if (!raid.active) updateUnits(dt);
    }
    updateFx(dt);
    updateEffects(dt);
    updateSpeech(dt);
    updateNarrator(dt);
    updateSheikhHint(dt);
    for (const f of floaters) { f.y -= 14 * dt; f.life -= dt; }
    while (floaters.length && floaters[0].life <= 0) floaters.shift();
    if (game.mode === 'battle') drawBattle(now / 1000); else draw(now / 1000);
    checkFinale();
  }
  TXT.flush();
  renderHUD();
  if (!game.paused) { drawNarrators(now / 1000); drawScenes(now / 1000); }
  saveT += realDt;
  if (saveT > 3) { saveGame(); saveT = 0; }
  requestAnimationFrame(loop);
}

// ===== Старт =====
initWorld();
if (!loadGame()) newGame();
TXT.init();
initLang();
initUI();
ensureExchangeFunds();
initTutorial();
applyEraLook();
refreshUI();
fit();
addEventListener('resize', fit);
MOBILE_MQ.addEventListener('change', fit);
// панели меняют высоту при перерисовке — пересчитываем масштаб
const fitObserver = new ResizeObserver(() => fit());
fitObserver.observe(document.getElementById('topbar'));
fitObserver.observe(document.getElementById('buildbar'));
setTimeout(fit, 100);
addEventListener('beforeunload', saveGame);
requestAnimationFrame(loop);
