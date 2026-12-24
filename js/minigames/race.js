// Верблюжьи гонки: бежим, прыгаем через камни и кактусы, бочки дают рывок.
// Открываются в 1970-е. Верблюды меняются с эпохой: обычный, модный, робот, реактивный.

const RACE = { gy: 226, px: 100, len: 8900, vmax: 250, grav: 960, gravHold: 580, jump: 335 };
const RACE_RIVALS = [
  { c: '#3aa85a', c2: '#c8f0d0', y: -14 },
  { c: '#3a78c8', c2: '#cfe4ff', y: -26 },
  { c: '#7a4ab0', c2: '#ead8ff', y: -38 },
];
let race = null;

// Скорость соперников растёт с каждой победой, но упирается в потолок
function raceRivalSpeed(lvl, i) { return RACE.vmax * (0.985 + 0.125 * (1 - Math.exp(-lvl / 5)) - i * 0.04); }

function raceStart(lvl) {
  race = {
    lvl, d: 0, v: 0, y: 0, vy: 0, hold: false, buffer: 0, boost: 0, inv: 0, t: 0, place: 0, done: 0, crashes: 0, barrels: 0, anim: 0,
    items: [], look: Math.max(1, eraLook(S.era)),
    rivals: RACE_RIVALS.map((r, i) => ({ ...r, d: 0, v: 0, base: raceRivalSpeed(lvl, i) * (0.985 + Math.random() * 0.03), wob: Math.random() * 6, hop: 0, fin: 0 })),
  };
  // трасса: промежутки считаем в секундах бега, чтобы всегда можно было успеть
  let x = 640;
  const minGap = Math.max(1.05, 1.45 - lvl * 0.04), kinds = race.look >= 3 ? ['pipe', 'crate', 'cone'] : ['rock', 'cactus', 'crate'];
  while (x < RACE.len - 380) {
    const r = Math.random();
    if (lvl >= 2 && r < Math.min(0.22, 0.08 + lvl * 0.02)) race.items.push({ k: 'bird', x, w: 24, h: 0 });
    else {
      const k = kinds[Math.floor(Math.random() * kinds.length)], h = { rock: 22, cactus: 36, crate: 28, pipe: 26, cone: 32 }[k];
      const wide = lvl >= 1 && Math.random() < Math.min(0.4, 0.1 + lvl * 0.05);
      race.items.push({ k, x, w: wide ? 46 : 22, h, n: wide ? 2 : 1 });
      if (Math.random() < 0.45) race.items.push({ k: 'barrel', x, y: 88 });
    }
    const gap = minGap + Math.random() * 0.8;
    if (Math.random() < 0.4 && gap > 1.4) race.items.push({ k: 'barrel', x: x + gap * RACE.vmax * 0.55, y: 16 });
    x += gap * RACE.vmax;
  }
  race.items.sort((a, b) => a.x - b.x);
}

function raceUpdate(dt, rawDt) {
  const r = race;
  r.anim += rawDt * (0.3 + r.v / RACE.vmax);
  if (!dt) {
    if (mini.phase === 'end') { r.d += r.v * rawDt; r.v *= 1 - rawDt; r.y = 0; for (const o of r.rivals) { o.d += o.v * rawDt; o.v *= 1 - rawDt; } }
    return;
  }
  if (!r.done) r.t += dt;
  // прыжок: короткое нажатие — низко, держишь — выше; нажатие чуть раньше земли тоже считается
  r.buffer -= dt;
  if (r.buffer > 0 && r.y === 0) { r.vy = RACE.jump; r.buffer = 0; r.y = 0.01; sfx('jump'); burst(RACE.px, RACE.gy, { n: 6, colors: ['#d8b878', '#efd9a8'], speed: 20, up: 8, g: 30, life: 0.4, size: 2 }); }
  if (r.y > 0) {
    r.vy -= (r.hold && r.vy > 0 ? RACE.gravHold : RACE.grav) * dt;
    r.y += r.vy * dt;
    if (r.y <= 0) { r.y = 0; r.vy = 0; }
  }
  r.boost = Math.max(0, r.boost - dt); r.inv = Math.max(0, r.inv - dt);
  const want = RACE.vmax * (r.boost > 0 ? 1.24 : 1);
  r.v += (want - r.v) * Math.min(1, dt * 1.25);
  r.d += r.v * dt;
  for (const it of r.items) {
    if (it.gone || it.x < r.d - 90) continue;
    if (it.x > r.d + 90) break;
    const dx = it.x - r.d;
    if (it.k === 'barrel') {
      if (Math.abs(dx) < 30 && Math.abs(it.y - (r.y + 28)) < 38) { it.gone = true; r.barrels++; r.boost = Math.min(2.6, r.boost + 1.1); sfx('collect'); burst(RACE.px + dx, RACE.gy - it.y, { n: 10, colors: ['#ffd84a', '#fff3a0'], speed: 40, up: 20, life: 0.5 }); }
    } else if (r.inv <= 0 && !r.done && Math.abs(dx) < 16 + it.w / 2 && (it.k === 'bird' ? r.y > 24 && r.y < 110 : r.y < it.h - 6)) {
      it.gone = it.k !== 'bird'; r.crashes++; r.inv = 1; r.v = 68; r.boost = 0;
      sfx('bonk'); shakeScreen(3); burst(RACE.px + dx, RACE.gy - 8, { n: 16, colors: ['#a89a80', '#d8b878', '#fff'], speed: 55, up: 30, life: 0.6, size: 2 });
    }
  }
  for (const o of r.rivals) {
    o.wob += dt;
    // лёгкая «резинка»: никто не убегает за горизонт
    const lead = o.d - r.d, k = lead > 330 ? 0.95 : lead < -390 ? 1.03 : 1;
    o.v += (o.base * k * (1 + Math.sin(o.wob * 0.9) * 0.05) - o.v) * Math.min(1, dt * 1.7);
    o.d += o.v * dt;
    o.hop = Math.max(0, o.hop - dt); if (!o.hop && Math.random() < dt * 0.5) o.hop = 0.6;
    if (!o.fin && o.d >= RACE.len) o.fin = r.t;
  }
  if (!r.done && r.d >= RACE.len) { r.place = 1 + r.rivals.filter(o => o.fin || o.d > r.d).length; r.done = 0.01; sfx('ready'); }
  if (r.done) {
    r.done += dt;
    if (r.done > 1.1) finishMini({
      score: r.t, place: r.place, share: [1, 0.5, 0.25, 0][r.place - 1], up: r.place === 1,
      title: () => r.place === 1 ? L('Победа! Верблюд доволен') : r.place < 4 ? L`Финиш: место ${r.place}` : L('Последний, зато красиво'),
    });
  }
}

// ===== Верблюд =====
const raceCamels = {};
// style: look эпохи, c и c2 — цвета седла и платка всадника (null — сам шейх), f — кадр 0..3 или 4 в прыжке
function raceCamel(look, c, c2, f) {
  const key = [look, c, f].join();
  if (raceCamels[key]) return raceCamels[key];
  return raceCamels[key] = outlined(44, 42, () => {
    const bot = look >= 3, coat = look === 4 ? '#3f3a7a' : bot ? '#d6e4ec' : '#d8a860', dark = look === 4 ? '#2c2958' : bot ? '#9ab4c4' : '#b07f42', light = look === 4 ? '#6a62c0' : bot ? '#ffffff' : '#ecc88a';
    const glow = look === 4 ? '#ff4ad8' : '#35d6ff', cl = c || '#c8322a', kc = c2 || '#ffffff';
    // ноги: дальняя пара темнее
    const sw = f === 4 ? [-4, 4] : [[-4, 4], [-1, 1], [4, -4], [1, -1]][f];
    for (const [x, o, col] of [[11, sw[1], dark], [25, sw[0], dark], [9, sw[0], coat], [23, sw[1], coat]]) {
      const up = f === 4 ? 3 : 0;
      R(x + o * 0.4, 28, 3, 6, col); R(x + o, 33 - up * 0.3, 2, 6 - up, col); R(x + o, 38 - up, 3, 1, '#5a3a20');
      if (bot) R(x + o * 0.6, 32, 2, 1, glow);
    }
    // туловище, горб, шея, голова, хвост
    R(8, 20, 21, 9, coat); R(7, 22, 23, 5, coat); R(9, 27, 18, 2, dark); R(9, 20, 18, 1, light);
    R(13, 16, 10, 4, coat); R(15, 14, 6, 2, coat);
    R(27, 17, 5, 8, coat); R(29, 11, 4, 8, coat); R(29, 8, 9, 5, coat); R(36, 10, 4, 3, dark); R(29, 6, 2, 2, dark); R(30, 8, 6, 1, light);
    R(34, 9, 1, 2, bot ? glow : '#1a1010'); R(39, 10, 1, 1, '#4a2a18');
    R(5, 21, 2, 4, dark); R(4, 24, 2, 3, dark);
    if (look === 2) { R(31, 9, 6, 2, '#141414'); R(32, 9, 1, 1, '#7cc4f2'); R(28, 15, 5, 1, '#ffd84a'); }
    if (look === 4) { R(3, 18, 8, 5, '#c8d4e0'); R(3, 20, 8, 1, glow); R(9, 28, 18, 1, glow); }
    // седло с бахромой
    R(12, 17, 13, 6, cl); R(12, 17, 13, 1, '#ffd84a'); for (let i = 0; i < 6; i++) R(12 + i * 2 + 1, 23, 1, 2, '#ffd84a');
    // всадник
    R(15, 8, 7, 9, c ? c2 : '#f4efe4'); R(20, 10, 7, 2, c ? c2 : '#f4efe4'); R(27, 10, 2, 2, '#c88a5a');
    R(15, 2, 7, 7, '#c88a5a'); R(14, 1, 7, 3, kc); R(13, 2, 3, 9, kc);
    if (!c) for (let i = 0; i < 9; i++) R(13 + (i % 3) + (i % 2) * 4, 1 + i % 4 + (i > 5 ? 4 : 0), 1, 1, '#c8322a'); else R(14, 1, 7, 1, c);
    R(14, 3, 8, 1, '#1a1010'); R(20, 5, 1, 1, '#1a1010'); R(19, 7, 4, 1, '#2a1a10');
  });
}
function drawRaceCamel(g, x, y, k, look, c, c2, anim, air, t) {
  const f = air ? 4 : Math.floor(anim * 9) % 4, s = raceCamel(look, c, c2, f), bob = air || f % 2 ? 0 : 1;
  const X = Math.round(x - 20 * k), Y = Math.round(y - (39 + bob) * k);
  g.imageSmoothingEnabled = false;
  g.drawImage(s, X, Y, s.width * k, s.height * k);
  if (look === 4) { const l = 3 + Math.floor(t * 20) % 4; bctx = g; R(X + (3 - l) * k, Y + 19 * k, l * k, 3 * k, '#ff9a3a'); R(X + (3 - l / 2) * k, Y + 20 * k, l / 2 * k, k, '#fff3a0'); }
}

// ===== Картинка гонки =====
function raceBackdrop(look, d, t) {
  const cols = SCENE_SKY[look], n = 16, hh = 150 / n;
  for (let i = 0; i < n; i++) { const k = i / (n - 1) * (cols.length - 1), a = Math.min(cols.length - 2, Math.floor(k)); R(0, Math.round(i * hh), W, Math.ceil(hh) + 1, mix(cols[a], cols[a + 1], k - a)); }
  if (look === 4) for (let i = 0; i < 50; i++) R((i * 97) % W, (i * 41) % 110, 1, 1, Math.sin(t * 2 + i) > 0 ? '#fff' : '#7a6ac0');
  ball(360, 52, 17, look === 4 ? '#e8dcff' : '#fff2c0');
  // дальние силуэты
  const far = ['#c89050', '#b8623a', '#7aa8c8', '#8ac8d0', '#2a1650'][look], near = ['#b87a40', '#8a4430', '#5a88b0', '#6ab4be', '#1c0e3c'][look];
  for (let i = -1; i < 9; i++) {
    const x = Math.round(i * 64 - (d * 0.08) % 64), id = ((Math.floor(d * 0.08 / 64) + i) % 7 + 7) % 7;
    if (look === 1) { ball(x + 30, 152, 22 + id * 2, far); if (id % 2) { line(x + 24, 140, x + 30, 104, near); line(x + 36, 140, x + 30, 104, near); R(x + 27, 118, 7, 1, near); R(x + 25, 128, 11, 1, near); } }
    else {
      const h = 34 + id * 9, w = look === 3 ? 26 : 22;
      R(x + 6, 150 - h, w, h, far);
      if (look === 3) ball(x + 19, 150 - h, 12, far);
      if (look === 2 && id % 3 === 0) R(x + 16, 138 - h, 2, 12, far);
      for (let a = 0; a < 3; a++) for (let b = 0; b < h / 9 - 1; b++) if ((a * 3 + b * 5 + id) % 4) R(x + 9 + a * 6, 154 - h + b * 9, 3, 4, look === 4 ? ((a + b) % 2 ? '#ff4ad8' : '#35d6ff') : 'rgba(255,255,255,.35)');
    }
  }
  for (let i = -1; i < 7; i++) { const x = i * 90 - (d * 0.2) % 90; ball(x + 45, 172, 34, near); }
  // дорожка
  const sand = ['#d8b070', '#dba860', '#e4cf9c', '#dfe9ea', '#1a1238'][look], sand2 = ['#c89c5c', '#c8924c', '#d2ba84', '#c4d6da', '#261a50'][look];
  R(0, 150, W, H - 150, sand); R(0, 150, W, 2, sand2);
  // трибуна с флажками
  for (let i = -1; i < 16; i++) { const x = Math.round(i * 32 - (d * 0.75) % 32), id = Math.floor(d * 0.75 / 32) + i; R(x, 146, 2, 12, look === 4 ? '#6a62c0' : '#7a5230'); R(x, 149, 32, 1, look === 4 ? '#35d6ff' : '#fff'); R(x + 2, 141 + Math.round(Math.sin(t * 6 + i)), 7, 5, ['#d9452b', '#ffd84a', '#3aa85a', '#3a78c8'][((id % 4) + 4) % 4]); }
  for (let i = 0; i < 26; i++) { const y = 166 + (i * 31) % 86, x = W - ((d + i * 71) % (W + 30)); R(x, y, 7 + i % 6, 1 + (y > 215 ? 1 : 0), sand2); }
}

// рисуется в масштабе 2: (0, 0) — точка на земле под предметом
function drawRaceItem(it, t) {
  const x = 0, y = 0;
  if (it.k === 'barrel') {   // сияющая бочка с каплей — её надо ловить
    const b = y - it.y / 2 - 7 + Math.round(Math.sin(t * 5 + it.x)), f = Math.floor(t * 6) % 2;
    ctx.globalAlpha = 0.35; ball(x, b + 6, 10 + f, '#fff6b0'); ctx.globalAlpha = 1;
    R(x - 4, b - 1, 8, 14, '#1e1420'); R(x - 6, b + 1, 12, 10, '#1e1420');
    R(x - 4, b, 8, 12, '#ffd84a'); R(x - 5, b + 2, 10, 8, '#ffd84a'); R(x - 5, b + 2, 10, 1, '#c48a1a'); R(x - 5, b + 9, 10, 1, '#c48a1a');
    R(x - 1, b + 4, 2, 1, '#1e1420'); R(x - 2, b + 5, 4, 3, '#1e1420'); R(x - 4, b + 3, 1, 6, '#fff8d0');
    return;
  }
  if (it.k === 'bird') { const b = y - 48 + Math.round(Math.sin(t * 4) * 2), f = Math.floor(t * 7) % 2; R(x - 8, b, 16, 5, '#1e1420'); R(x - 7, b + 1, 13, 3, race.look >= 3 ? '#8aa0b0' : '#5a4030'); R(x - 10, b + 1, 3, 2, '#e8b23a'); R(x - 3, f ? b - 6 : b + 3, 7, 6, '#1e1420'); R(x - 2, f ? b - 5 : b + 4, 5, 4, race.look >= 3 ? '#35d6ff' : '#7a5a44'); return; }
  for (let i = 0; i < it.n; i++) {
    const X = Math.round(x + (it.n === 2 ? i * 12 - 6 : 0));
    R(X - 8, y - 1, 16, 2, 'rgba(0,0,0,.22)');
    if (it.k === 'rock') { R(X - 7, y - 9, 14, 10, '#1e1420'); R(X - 4, y - 12, 8, 4, '#1e1420'); R(X - 6, y - 8, 12, 8, '#8a7a68'); R(X - 3, y - 11, 6, 4, '#a89a84'); R(X - 5, y - 7, 4, 2, '#b8aa94'); }
    if (it.k === 'cactus') { R(X - 3, y - 19, 6, 20, '#1e1420'); R(X - 8, y - 14, 6, 8, '#1e1420'); R(X + 2, y - 12, 6, 7, '#1e1420'); R(X - 2, y - 18, 4, 18, '#3a9a4a'); R(X - 7, y - 13, 2, 6, '#3a9a4a'); R(X - 6, y - 9, 5, 2, '#3a9a4a'); R(X + 5, y - 11, 2, 5, '#3a9a4a'); R(X + 2, y - 8, 4, 2, '#3a9a4a'); R(X - 1, y - 17, 1, 15, '#7ad080'); }
    if (it.k === 'crate') { R(X - 7, y - 14, 14, 15, '#1e1420'); R(X - 6, y - 13, 12, 13, '#a8743a'); R(X - 6, y - 8, 12, 2, '#6e4620'); line(X - 5, y - 12, X + 4, y - 2, '#6e4620'); }
    if (it.k === 'pipe') { R(X - 7, y - 13, 14, 14, '#1e1420'); R(X - 6, y - 12, 12, 12, '#8aa0b0'); R(X - 3, y - 9, 6, 6, '#1e2a3a'); R(X - 6, y - 12, 12, 2, '#d0e0ea'); }
    if (it.k === 'cone') { R(X - 7, y - 3, 14, 4, '#1e1420'); R(X - 4, y - 16, 8, 14, '#1e1420'); R(X - 6, y - 2, 12, 2, '#ff7a2a'); R(X - 3, y - 15, 6, 13, '#ff7a2a'); R(X - 3, y - 10, 6, 3, '#fff'); }
  }
}

function raceDraw(t) {
  const r = race;
  bctx = ctx;
  raceBackdrop(r.look, r.d, t);
  const sx = d => RACE.px + d - r.d;
  // старт и финиш
  for (const X of [0, RACE.len]) { const x = Math.round(sx(X)); if (x > -60 && x < W + 60) for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) R(x + j * 5 - i * 2, 180 + i * 6, 5, 6, (i + j) % 2 ? '#1e1420' : '#fff'); }
  const names = r.rivals.slice().sort((a, b) => a.y - b.y);
  for (const o of names) { const x = sx(o.d); if (x < -80 || x > W + 80) continue; const hop = o.hop > 0 ? Math.sin(o.hop / 0.6 * Math.PI) * 30 : 0; R(x - 28, RACE.gy + o.y - 2, 54, 4, 'rgba(0,0,0,.2)'); drawRaceCamel(ctx, x, RACE.gy + o.y - hop, 2, r.look, o.c, o.c2, r.anim + o.wob, hop > 0, t); bctx = ctx; }
  for (const it of r.items) { const x = sx(it.x); if (!it.gone && x > -60 && x < W + 60) { ctx.save(); ctx.translate(Math.round(x), RACE.gy); ctx.scale(2, 2); drawRaceItem(it, t); ctx.restore(); } }
  R(RACE.px - 28, RACE.gy - 2, 54, 4, 'rgba(0,0,0,.25)');
  if (!(r.inv > 0 && Math.floor(t * 14) % 2)) drawRaceCamel(ctx, RACE.px, RACE.gy - r.y, 2, r.look, null, null, r.anim, r.y > 0, t);
  bctx = ctx;
  if (r.boost > 0) for (let i = 0; i < 7; i++) { const x = RACE.px - 50 - ((t * 260 + i * 23) % 70); R(x, RACE.gy - r.y - 12 - i * 8, 18, 2, 'rgba(255,255,255,.7)'); }
  if (r.y === 0 && r.v > 140 && Math.random() < 0.35) burst(RACE.px - 26, RACE.gy, { n: 1, colors: ['#d8b878', '#efd9a8'], speed: 14, up: 8, g: 10, life: 0.5, size: 2 });
  // дорожка прогресса
  const bx = 134, bw = 188;
  R(bx - 2, 10, bw + 4, 6, '#1e1420'); R(bx, 12, bw, 2, '#7a5a30');
  for (let i = 0; i < 4; i++) R(bx + bw - 1 + (i % 2) * 2, 6 + i * 2, 2, 2, i % 2 ? '#fff' : '#1e1420');
  for (const o of r.rivals) { const x = bx + bw * Math.min(1, o.d / RACE.len); R(x - 3, 9, 6, 7, '#1e1420'); R(x - 2, 10, 4, 5, o.c); }
  const mx = bx + bw * Math.min(1, r.d / RACE.len); R(mx - 4, 8, 8, 10, '#1e1420'); R(mx - 3, 9, 6, 8, '#ffd84a');
  const pl = r.place || 1 + r.rivals.filter(o => o.d > r.d).length;
  TXT.text(L`Место ${pl} из 4`, 8, 14, { size: 9, minPx: 12, align: 'left', color: pl === 1 ? '#ffd84a' : '#fff' });
  if (mini.phase !== 'end') TXT.text(miniTime(r.t), 8, 28, { size: 8, minPx: 11, align: 'left' });
  if (mini.phase === 'count' || r.t < 2.5) TXT.text(mouse.touch || MOBILE_MQ.matches ? L('Касание — прыжок. Держи дольше — прыгнешь выше') : L('Пробел или клик — прыжок. Держи дольше — прыгнешь выше'), W / 2, H - 12, { size: 8, minPx: 11 });
}

MINI.race = {
  name: 'Верблюжьи гонки',
  lock: () => S.era < 1 && L('Откроется в 1970-е'),
  secret: () => false,
  rules: () => L('Обгони трёх соперников на пути к финишу. Прыгай через препятствия и лови бочки: каждая даёт рывок. За победу соперники станут быстрее.'),
  better: (a, b) => !b || a < b,
  bestLine: s => L`Лучшее время: ${miniTime(s)} с`,
  resultRows: r => [L`Место: <b>${r.place}</b> из 4`, L`Время: ${miniTime(r.score)} с`],
  start: raceStart, update: raceUpdate, draw: raceDraw,
  press() { race.hold = true; race.buffer = 0.13; },
  release() { if (race) race.hold = false; },
};
localize([MINI.race], 'name');

function drawRaceScene(g, t) {
  bctx = g;
  const look = Math.max(1, eraLook(S.era));
  sceneSky(SCENE_SKY[look]);
  ball(160, 26, 11, look === 4 ? '#e8dcff' : '#fff2c0');
  for (let i = 0; i < 5; i++) ball(i * 56 - (t * 14) % 56, 78, 24, ['', '#b8623a', '#cdb488', '#a8ccd2', '#2a1650'][look]);
  R(0, 68, SCENE_W, 22, ['', '#dba860', '#e4cf9c', '#dfe9ea', '#1a1238'][look]);
  for (let i = 0; i < 9; i++) R(SCENE_W - ((t * 90 + i * 27) % 230), 72 + (i * 7) % 17, 9, 1, 'rgba(0,0,0,.15)');
  drawRaceCamel(g, 50, 74, 1, look, '#3aa85a', '#c8f0d0', t + 0.3, false, t);
  drawRaceCamel(g, 158, 76, 1, look, '#3a78c8', '#cfe4ff', t + 0.1, false, t);
  drawRaceCamel(g, 104, 88, 2, look, null, null, t, false, t);
}
SCENES.race = drawRaceScene;
