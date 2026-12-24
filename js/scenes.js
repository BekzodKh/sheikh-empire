// Карикатурные картинки в окнах: смена эпохи и гости из Гамбургерии.
// Рисуются в <canvas class="scene" data-scene="..."> 200x90, анимируются каждый кадр.

const SCENE_W = 200, SCENE_H = 90;
const SCENE_SKY = [
  ['#f0c070', '#f6d79a', '#fbe8c0'],
  ['#e0663a', '#f0954a', '#ffcf7a'],
  ['#3a8ad0', '#7cc0ec', '#d0ecfa'],
  ['#48b8d8', '#a0e4ee', '#e8fbff'],
  ['#0c0824', '#2a1050', '#6a1f80'],
];
const JET_CAMEL = [
  '...........##.', '..........####', '...##.....##..', '..####....#...', '.######..##...',
  '##########....', '.#########....', '..#.#..#.#....', '..#.#..#.#....',
];

function sceneSky(cols) {
  const n = 9, h = SCENE_H / n;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1) * (cols.length - 1), a = Math.min(cols.length - 2, Math.floor(k));
    R(0, Math.round(i * h), SCENE_W, Math.ceil(h) + 1, mix(cols[a], cols[a + 1], k - a));
  }
}

// Шейх крупным планом с приметой эпохи. x, y — левый верхний угол, k — масштаб
function sceneSheikh(g, x, y, k, look, t) {
  narr.talk = Math.max(narr.talk, Math.sin(t * 1.3) > 0 ? 0.1 : 0);
  drawBust(t);
  bctx = g;
  g.imageSmoothingEnabled = false;
  g.drawImage(narrCanvas, x, y, NARR_W * k, NARR_H * k);
  const talking = narr.talk > 0, hy = talking ? (Math.sin(t * 9) > 0.4 ? 1 : 0) : (Math.sin(t * 2.2) > 0.7 ? 1 : 0);
  // рисуем поверх портрета в его пикселях
  const P = (bx, by, w, h, c) => R(x + bx * k, y + (by + hy) * k, w * k, h * k, c);
  if (look === 1) {                                    // диско: очки-капли и золотая цепь
    P(13, 15, 14, 1, '#d8a020'); P(13, 16, 6, 4, '#5a2408'); P(21, 16, 6, 4, '#5a2408'); P(14, 16, 2, 1, '#ff9a4a'); P(22, 16, 2, 1, '#ff9a4a');
    for (let i = 0; i < 7; i++) P(14 + i * 2, 31 + Math.round(Math.sin(i / 6 * Math.PI) * 5), 2, 1, '#ffd84a');
    P(18, 37, 5, 5, '#a87a1a'); P(19, 38, 3, 3, '#ffd84a');
  } else if (look === 2) {                             // зеркальные очки и золотой телефон
    P(13, 16, 14, 1, '#111'); P(13, 16, 6, 3, '#1a2a3a'); P(21, 16, 6, 3, '#1a2a3a'); P(14, 16, 2, 1, '#7cc4f2'); P(22, 16, 2, 1, '#7cc4f2');
    P(28, 15, 5, 12, '#7a5510'); P(29, 16, 3, 9, '#ffcf4a'); P(27, 25, 7, 6, NP.skin);
    if (Math.floor(t * 2) % 2) { P(35, 16, 1, 3, '#fff'); P(37, 14, 1, 7, '#fff'); }
  } else if (look === 3) {                             // визор дополненной реальности
    P(12, 15, 16, 5, '#eaf6fb'); P(13, 16, 14, 3, '#0f3a52');
    P(13 + Math.floor(t * 9) % 12, 16, 2, 3, '#35d6ff'); P(11, 16, 1, 3, '#35d6ff'); P(28, 16, 1, 3, '#35d6ff');
  } else if (look >= 4) {                              // стеклянный шлем поверх куфии
    const [n] = neon(S.era), cx = x + 20 * k, cy = y + 17 * k, r = 19 * k;
    ring(cx, cy, r, r, '#dff6ff', 160, a => Math.sin(a) > 0.75); ring(cx, cy, r - 1, r - 1, n, 160, a => Math.sin(a) > 0.75);
    R(cx - r * 0.6, cy - r * 0.55, 3, 8, 'rgba(255,255,255,.7)'); R(cx - r * 0.6 + 4, cy - r * 0.68, 2, 4, 'rgba(255,255,255,.6)');
    P(8, 30, 24, 3, '#c8d4e0'); P(10, 31, 20, 1, n); P(19, -5, 1, 4, '#c8d4e0'); P(18, -7, 3, 2, Math.floor(t * 3) % 2 ? '#ff4a7a' : n);
  }
}

function camel(x, y, c, k = 1) {
  JET_CAMEL.forEach((row, r) => [...row].forEach((ch, i) => { if (ch === '#') R(x + i * k, y + r * k, k, k, c); }));
}

function drawEraScene(g, t) {
  const e = S.era, look = eraLook(e);
  bctx = g;
  sceneSky(SCENE_SKY[look]);
  const ground = ['#d8b070', '#d9a860', '#e4cf9c', '#dcecf0', '#140e30'][look];
  if (look >= 4) for (let i = 0; i < 40; i++) R((i * 47) % SCENE_W, (i * 29) % 50, 1, 1, Math.sin(t * 2 + i) > 0 ? '#fff' : '#8a7ac0');
  // лучи за шейхом
  const [n, m] = neon(e);
  const rayC = ['#fff0c0', '#ffe08a', '#ffffff', '#ffffff', n][look];
  g.globalAlpha = look >= 4 ? 0.22 : 0.3;
  g.fillStyle = rayC;
  for (let i = 0; i < 12; i++) {
    const a = t * 0.3 + i * Math.PI / 6;
    g.beginPath(); g.moveTo(100, 50); g.lineTo(100 + Math.cos(a) * 160, 50 + Math.sin(a) * 160); g.lineTo(100 + Math.cos(a + 0.24) * 160, 50 + Math.sin(a + 0.24) * 160); g.fill();
  }
  g.globalAlpha = 1;
  R(0, 74, SCENE_W, 16, ground); R(0, 74, SCENE_W, 1, 'rgba(255,255,255,.4)');
  // слева — вчерашний дворец, выцветший, справа — новый
  g.globalAlpha = 0.55;
  drawBuilding(g, 'palace', 4, 32, 1, 0, { era: Math.max(0, e - 1) });
  g.globalAlpha = 1;
  drawBuilding(g, 'palace', 148, 32, look === 2 ? 1 : 2, t, { era: e });
  bctx = g;
  if (look === 1) {
    // диско-шар и кадиллак с рогами
    R(66, 0, 1, 8, '#555'); ball(66, 14, 7, '#7a8a9a');
    for (let i = 0; i < 22; i++) R(60 + (i * 5) % 13, 9 + (i * 3) % 11, 2, 1, (i + Math.floor(t * 6)) % 3 ? '#c8d4e0' : '#fff');
    for (let i = 0; i < 6; i++) R(66 + Math.cos(t + i) * (22 + i * 3), 18 + Math.sin(t + i) * 12, 2, 2, ['#ff5a9a', '#5affc0', '#ffe05a'][i % 3]);
    R(8, 78, 44, 7, '#7a1420'); R(9, 77, 42, 6, '#e0405a'); R(20, 72, 14, 5, '#7a1420'); R(22, 73, 10, 4, '#bfe6f6'); R(4, 76, 6, 2, '#fff'); R(3, 73, 1, 4, '#fff');
    for (const x of [16, 40]) { ball(x, 85, 3, '#1a1a1a'); R(x, 85, 1, 1, '#ddd'); }
  } else if (look === 2) {
    // золотой спорткар и самолёт
    R(8, 79, 42, 6, '#8a5f10'); R(9, 78, 40, 6, '#ffcf4a'); R(20, 74, 16, 5, '#8a5f10'); R(22, 75, 12, 4, '#1a2a3a'); R(47, 80, 3, 1, '#fff');
    for (const x of [16, 41]) { ball(x, 85, 3, '#1a1a1a'); R(x, 85, 1, 1, '#ddd'); }
    const px = (t * 14) % 250 - 30; R(px, 9, 20, 3, '#fff'); R(px + 6, 11, 6, 3, '#d0dae2'); R(px, 5, 3, 5, '#e0552f'); R(px - 26, 10, 24, 1, 'rgba(255,255,255,.6)');
  } else if (look === 3) {
    // дрон с кофе и летающие машины
    const y = 20 + Math.sin(t * 2) * 3; R(56, y, 18, 2, '#34506a'); R(54, y - 2, 6, 1, '#8ab'); R(70, y - 2, 6, 1, '#8ab'); R(61, y + 2, 7, 7, '#fff'); R(68, y + 4, 2, 3, '#fff'); R(62, y + 3, 5, 1, '#5a3010'); R(64, y - 3 - Math.floor(t * 3) % 3, 1, 2, 'rgba(255,255,255,.8)');
    for (let i = 0; i < 3; i++) { const x = (t * (18 + i * 6) + i * 80) % 240 - 20; R(x, 6 + i * 7, 12, 3, ['#fff', '#ffcf4a', '#ff7a9a'][i]); R(x + 3, 4 + i * 7, 5, 2, '#35d6ff'); }
    R(10, 78, 14, 6, '#4a6478'); R(11, 79, 12, 4, '#f4fbff'); R(13, 76, 8, 2, '#35d6ff'); R(12, 85, 10, 1, '#35d6ff');
  } else if (look >= 4) {
    // реактивный верблюд возвращается
    const x = (t * 34) % 280 - 50, y = 20 + Math.sin(t * 3) * 5;
    camel(x, y, '#ffcf6a', 2); R(x + 5, y + 9, 10, 4, '#c8d4e0');
    for (let i = 0; i < 6; i++) R(x - 4 - i * 4, y + 9 + (i + Math.floor(t * 12)) % 3, 4, 3, i < 2 ? '#fff' : i < 4 ? n : m);
    ball(182, 14, 8, '#e8dcff'); ball(185, 12, 2, '#c0b0e8'); ring(182, 14, 14, 3, m, 50);
  }
  sceneSheikh(g, 64, 22, 1.75, look, t);
  for (let i = 0; i < 16; i++) R((i * 37 + Math.sin(t + i) * 6 + 200) % SCENE_W, (i * 23 + t * 22) % SCENE_H, 2, 2, ['#ffd84a', '#5dff7a', '#ff6a5a', '#7cc4f2'][i % 4]);
}

// Генерал Котлетсон: голова-бургер, фуражка, тёмные очки, медали из картошки фри
function drawBurgerScene(g, t) {
  bctx = g;
  sceneSky(['#3a5a9a', '#8ab0d8', '#e8d8b0']);
  // полосатый флаг с бургером вместо звёзд
  for (let i = 0; i < 8; i++) for (let x = 0; x < 60; x += 2) R(6 + x, 8 + i * 5 + Math.round(Math.sin(x * 0.12 - t * 3) * 1.5), 2, 5, i % 2 ? '#f6efe0' : '#d9452b');
  R(6, 8, 24, 21, '#27407a'); R(4, 5, 2, 72, '#7a5a30');
  R(11, 14, 14, 3, '#e0a050'); R(12, 12, 12, 2, '#e0a050'); R(10, 17, 16, 1, '#5cb030'); R(11, 18, 14, 2, '#6a3418'); R(11, 20, 14, 2, '#e0a050');
  // море и авианосец
  R(0, 72, SCENE_W, 18, '#2a6a9a'); for (let i = 0; i < 14; i++) R((i * 17 + t * 8) % SCENE_W, 76 + (i * 5) % 12, 7, 1, '#6ab0d8');
  const sy = Math.round(Math.sin(t * 1.5));
  for (let i = 0; i < 9; i++) R(140 + i, 64 + i + sy, 58 - i, 1, '#4a5560');
  R(140, 62 + sy, 58, 2, '#7a8894'); R(172, 50 + sy, 12, 12, '#5a6670'); R(174, 53 + sy, 8, 2, '#cfe8ff'); R(178, 42 + sy, 1, 8, '#333'); R(148, 59 + sy, 9, 3, '#8a98a4'); R(160, 59 + sy, 7, 3, '#8a98a4');
  // тело в мундире
  const y = Math.round(Math.sin(t * 2.2)), O = '#1a1420';
  R(74, 70, 54, 20, O); R(75, 71, 52, 19, '#2f4a8a'); R(97, 71, 8, 19, '#f1ece4'); R(100, 72, 2, 14, '#d9452b');
  R(72, 69, 12, 4, '#ffcf4a'); R(118, 69, 12, 4, '#ffcf4a');
  for (let i = 0; i < 4; i++) { R(80 + i * 4, 76, 3, 3, ['#d9452b', '#ffcf4a', '#5cb030', '#fff'][i]); R(81 + i * 4, 79, 1, 5, '#ffe08a'); }
  // голова-бургер
  const mouth = Math.floor(t * 7) % 3;
  for (let i = 0; i < 20; i++) { const h = Math.round(Math.sqrt(1 - (i / 21) ** 2) * 27); R(101 - h - 1, 44 - i + y, h * 2 + 2, 1, O); R(101 - h, 44 - i + y, h * 2, 1, i > 14 ? '#f0b868' : '#e0a050'); }
  for (const [a, b] of [[84, 33], [117, 34], [92, 29], [108, 30], [121, 40], [80, 40]]) R(a, b + y, 2, 1, '#fff4d0');
  for (let i = 0; i < 18; i++) R(74 + i * 3, 45 + (i % 2) + y, 3, 3, i % 2 ? '#5cb030' : '#7cd048');
  R(73, 48 + y, 56, 3, '#ffcf4a'); for (const a of [80, 96, 114]) R(a, 51 + y, 5, 2, '#ffcf4a');
  R(74, 51 + y, 54, mouth ? 3 + mouth * 2 : 2, '#4a1410');                    // рот — щель над котлетой
  if (mouth) for (let i = 0; i < 6; i++) R(84 + i * 6, 51 + y, 4, 2, '#fff');
  const my = 52 + y + mouth * 2;
  R(73, my, 56, 7, O); R(74, my, 54, 6, '#7a3e1c'); for (let i = 0; i < 9; i++) R(77 + i * 6, my + 2, 2, 1, '#5a2c12');
  R(75, my + 6, 52, 6, O); R(76, my + 6, 50, 5, '#d89848');
  // авиаторы и фуражка
  R(82, 35 + y, 38, 1, '#ffcf4a'); R(83, 35 + y, 16, 7, O); R(103, 35 + y, 16, 7, O); R(85, 36 + y, 5, 2, '#5a6a8a'); R(105, 36 + y, 5, 2, '#5a6a8a');
  R(76, 20 + y, 50, 8, O); R(77, 21 + y, 48, 6, '#2f4a8a'); R(80, 13 + y, 42, 8, O); R(81, 14 + y, 40, 7, '#3a5aa4'); R(74, 27 + y, 54, 3, '#141414'); R(97, 16 + y, 8, 7, '#ffcf4a'); R(99, 18 + y, 4, 3, '#d9452b');
  // бинокль, направленный на твою нефть
  R(132, 44 + y, 12, 5, O); R(132, 51 + y, 12, 5, O); R(143, 43 + y, 4, 7, '#333'); R(143, 50 + y, 4, 7, '#333'); R(146, 44 + y, 1, 5, '#7cc4f2'); R(146, 51 + y, 1, 5, '#7cc4f2');
}

// Инженер-перебежчик: ночь, чертёж насоса и тарелка плова
function drawDefectorScene(g, t) {
  bctx = g;
  sceneSky(['#0c0a24', '#1c1a44', '#3a2a5a']);
  for (let i = 0; i < 30; i++) R((i * 53) % SCENE_W, (i * 17) % 44, 1, 1, Math.sin(t * 2 + i) > 0 ? '#fff' : '#7a78a8');
  R(0, 74, SCENE_W, 16, '#6a5030');
  drawBuilding(g, 'derrick', 14, 44, 1, t, { era: Math.max(1, S.era) });
  bctx = g;
  const y = Math.round(Math.sin(t * 3)), O = '#1a1420';
  // человек в бумажном колпаке
  R(84, 62, 34, 28, O); R(85, 63, 32, 27, '#e8e4da'); R(98, 63, 5, 27, '#d9452b');
  R(88, 32 + y, 26, 30, O); R(89, 33 + y, 24, 28, '#e8b890'); R(89, 56 + y, 24, 5, '#c89468');
  R(86, 22 + y, 30, 11, O); R(87, 23 + y, 28, 9, '#fff'); R(87, 28 + y, 28, 2, '#d9452b');
  R(90, 41 + y, 10, 7, O); R(102, 41 + y, 10, 7, O); R(91, 42 + y, 8, 5, '#cfe8ff'); R(103, 42 + y, 8, 5, '#cfe8ff');
  const e = Math.floor(t) % 3; R(93 + e, 43 + y, 3, 3, O); R(105 + e, 43 + y, 3, 3, O);
  R(96, 53 + y, 10, Math.floor(t * 5) % 2 ? 3 : 1, '#6a1a14'); R(119, 38 + y + Math.floor(t * 8) % 8, 2, 3, '#7cc4f2');
  // чертёж
  R(126, 40, 42, 30, O); R(127, 41, 40, 28, '#2a5aa8'); for (let i = 0; i < 4; i++) R(127, 47 + i * 6, 40, 1, '#4a7ac8');
  line(134, 64, 145, 46, '#fff'); line(156, 64, 145, 46, '#fff'); line(136, 48, 157, 44, '#fff'); dollar(159, 60, '#ffe27a');
  // плов
  R(56, 72, 26, 4, O); R(57, 72, 24, 3, '#3a8ad0'); for (let i = 0; i < 9; i++) R(60 + i * 2, 70 - (i % 3), 2, 2, i % 3 ? '#ffb84a' : '#fff0c0'); R(68, 64 - Math.floor(t * 3) % 4, 1, 3, 'rgba(255,255,255,.6)');
}

const SCENES = { era: drawEraScene, burger: drawBurgerScene, defector: drawDefectorScene };
function drawScenes(t) {
  for (const c of document.querySelectorAll('canvas.scene')) {
    const f = SCENES[c.dataset.scene];
    if (f) f(c.getContext('2d'), t);
  }
}

// Окно новой эпохи
function eraHTML() {
  const e = eraInfo(S.era), prev = eraInfo(S.era - 1);
  return `<div class="tmodal"><div class="tcard scene-card era-card">
    <div class="years"><s>${prev.year}</s><i>→</i><b>${e.year}</b></div>
    <canvas class="px scene" data-scene="era" width="${SCENE_W}" height="${SCENE_H}"></canvas>
    <h2>${e.name}</h2><p>${e.text}</p>
    <ul class="stats"><li>${L`Цена нефти: <b>+${Math.round((ERA_BONUS - 1) * 100)}%</b> навсегда`}</li>
      <li>${L`Подарок казне: <b>$${fmt(eraGift(S.era))}</b>`}</li>
      <li>${L`Здания и армия обновились. Враги тоже.`}</li></ul>
    <button class="green wide" data-act="closeov">${L`Маллах! Вперёд`}</button></div></div>`;
}

// ===== Жизнь на карте: машины, самолёты, летающие такси =====
function drawAmbient(t) {
  const e = eraLook(S.era);
  bctx = ctx;
  if (e === 0) return;
  const y0 = H - 6;
  for (let i = 0; i < 3; i++) {
    const dir = i % 2 ? -1 : 1, sp = 26 + i * 9, span = W + 60;
    const x = Math.round(dir > 0 ? (t * sp + i * 170) % span - 30 : W + 30 - (t * sp + i * 170) % span);
    if (e <= 2) {
      const c = [['#c44a3a', '#3a7a9a', '#e0b050'], ['#f4f6f8', '#ffcf4a', '#2a2a34']][e - 1][i];
      R(x, y0 - 3 + (i % 2) * 4, 12, 4, '#1a1a1a'); R(x + 1, y0 - 4 + (i % 2) * 4, 10, 4, c); R(x + 3, y0 - 6 + (i % 2) * 4, 6, 2, '#9fd3ee');
    }
  }
}
// то, что летает, рисуется поверх зданий
function drawSkyTraffic(t) {
  const e = eraLook(S.era);
  if (e < 2) return;
  bctx = ctx;
  if (e === 2) {
    const x = Math.round((t * 30) % (W * 3)) - 40;
    if (x < W + 40) { R(x + 4, 38, 22, 2, 'rgba(0,0,0,.14)'); R(x, 12, 24, 4, '#fff'); R(x, 7, 4, 6, '#2e8b3a'); R(x + 8, 14, 7, 5, '#d0dae2'); R(x + 20, 13, 3, 1, '#2b4a6b'); }
    return;
  }
  const [n, m] = e === 3 ? ['#35d6ff', '#ffcf4a'] : neon(S.era);
  for (let i = 0; i < 4; i++) {
    const dir = i % 2 ? -1 : 1, span = W + 80, x = Math.round(dir > 0 ? (t * (32 + i * 8) + i * 130) % span - 40 : W + 40 - (t * (32 + i * 8) + i * 130) % span);
    const y = [8, 60, 150, 226][i] + Math.round(Math.sin(t * 2 + i) * 1.5);
    R(x + 2, y + 13, 10, 1, 'rgba(0,0,0,.15)');
    R(x, y, 12, 4, e === 3 ? '#4a6478' : '#0b0a1c'); R(x + 1, y + 1, 10, 2, e === 3 ? '#fff' : '#3f3a7a'); R(x + 4, y - 1, 4, 1, n);
    R(dir > 0 ? x - 4 : x + 12, y + 1, 4, 1, i % 2 ? m : n);
  }
}
