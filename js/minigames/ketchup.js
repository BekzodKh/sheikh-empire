// Кетчуп-тир: сбиваем летающий фастфуд Гамбургерии струёй кетчупа.
// Открывается, когда отбит первый десант, или в 2020-е. Плов трогать нельзя.

const KET = { time: 40, ammo: 8, reload: 0.75, stars: [260, 480, 760], peace: [180, 300, 480] };
const KET_KINDS = {
  burger:  { r: 14, pts: 10, v: 62 },
  fries:   { r: 12, pts: 15, v: 84 },
  shake:   { r: 11, pts: 20, v: 108 },
  gold:    { r: 11, pts: 50, v: 130 },
  plov:    { r: 13, pts: -40, v: 58 },
  general: { r: 17, pts: 60, v: 0, hp: 3 },
};
let ket = null;

function ketGoal(i, lvl) { return Math.round(KET.stars[i] * (1 + 0.55 * (1 - Math.exp(-lvl / 6))) / 10) * 10; }
function ketStars(score, lvl) { return KET.stars.filter((s, i) => score >= ketGoal(i, lvl)).length; }

function ketStart(lvl) {
  ket = { lvl, t: KET.time, score: 0, combo: 0, best: 0, ammo: KET.ammo, reload: 0, spawn: 0, gen: 9, list: [], splats: [], pops: [], shot: 0, hits: 0, shots: 0, x: W / 2, y: 110 };
  mouse.x = W / 2; mouse.y = 110;
}

function ketSpawn(kind) {
  const k = ket, K = KET_KINDS[kind], sp = K.v * (1 + Math.min(0.5, k.lvl * 0.05)) * (0.85 + Math.random() * 0.35);
  const o = { kind, r: K.r, hp: K.hp || 1, t: Math.random() * 6, spin: 0 };
  if (kind === 'general') Object.assign(o, { x: 60 + Math.random() * (W - 120), y: 196, y0: 196, life: 2.8, vx: 0 });
  else if (Math.random() < 0.6) {                      // пролетает мимо, покачиваясь
    const dir = Math.random() < 0.5 ? 1 : -1;
    Object.assign(o, { x: dir > 0 ? -18 : W + 18, y0: 42 + Math.random() * 105, vx: sp * dir, amp: 4 + Math.random() * 14 });
    o.y = o.y0;
  } else {                                             // подброшен из-за прилавка
    const x = 60 + Math.random() * (W - 120);
    Object.assign(o, { x, y: 205, lob: true, vx: (W / 2 - x) * 0.25 + (Math.random() - 0.5) * 40, vy: -(170 + Math.random() * 45) });
  }
  k.list.push(o);
}

function ketUpdate(dt, rawDt) {
  const k = ket;
  for (const s of k.splats) s.life -= rawDt;
  k.splats = k.splats.filter(s => s.life > 0);
  for (const p of k.pops) { p.life -= rawDt; p.y -= 16 * rawDt; }
  k.pops = k.pops.filter(p => p.life > 0);
  k.shot = Math.max(0, k.shot - rawDt);
  // прицел: мышь, палец или стрелки
  const kx = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0), ky = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0);
  if (kx || ky) { mouse.x = Math.max(0, Math.min(W - 1, mouse.x + kx * 190 * rawDt)); mouse.y = Math.max(0, Math.min(H - 1, mouse.y + ky * 190 * rawDt)); }
  if (!dt) return;
  k.t -= dt;
  if (k.reload > 0) { k.reload -= dt; if (k.reload <= 0) { k.ammo = KET.ammo; sfx('ready'); } }
  k.spawn -= dt; k.gen -= dt;
  if (k.spawn <= 0 && k.t > 1) {
    const r = Math.random(), bad = Math.min(0.2, 0.08 + k.lvl * 0.015);
    ketSpawn(r < bad ? 'plov' : r < bad + 0.06 ? 'gold' : r < bad + 0.22 ? 'shake' : r < bad + 0.45 ? 'fries' : 'burger');
    k.spawn = (0.85 - Math.min(0.2, k.lvl * 0.02)) * (0.6 + Math.random() * 0.6) * (0.75 + 0.35 * k.t / KET.time);
  }
  if (k.gen <= 0 && k.t > 4) { ketSpawn('general'); k.gen = 10 + Math.random() * 3; }
  for (const o of k.list) {
    o.t += dt;
    if (o.kind === 'general') { o.life -= dt; o.y = o.y0 - 34 * Math.min(1, Math.min(2.8 - o.life, o.life) * 4); if (o.life <= 0) o.dead = true; continue; }
    o.x += o.vx * dt;
    if (o.lob) { o.vy += 150 * dt; o.y += o.vy * dt; if (o.y > 215 && o.vy > 0) o.dead = true; }
    else { o.y = o.y0 + Math.sin(o.t * 2.4) * o.amp; if (o.x < -24 || o.x > W + 24) o.dead = true; }
  }
  k.list = k.list.filter(o => !o.dead);
  if (k.t <= 0) {
    k.t = 0;
    const stars = ketStars(k.score, k.lvl);
    finishMini({
      score: k.score, stars, share: [0, 0.35, 0.65, 1][stars], up: stars >= 2, acc: k.shots ? k.hits / k.shots : 0, combo: k.best,
      title: () => [L('Генерал ушёл сухим'), L('Неплохо, шейх!'), L('Генерал весь в кетчупе!'), L('Полный разгром фастфуда!')][stars],
      onWin() { if (stars) { S.foreign.peace = Math.max(S.foreign.peace, KET.peace[stars - 1]); S.foreign.landing = 0; } },
    });
  }
}

function ketMult() { return 1 + Math.min(2, Math.floor(ket.combo / 5)); }
function ketPress() {
  const k = ket;
  if (k.reload > 0 || k.ammo <= 0) return;
  k.ammo--; k.shots++; k.shot = 0.12;
  if (!k.ammo) k.reload = KET.reload;
  const x = mouse.x, y = mouse.y, extra = mouse.touch ? 7 : 3;
  sfx('splat');
  k.splats.push({ x, y, life: 1.2, s: Math.random() * 6 });
  let hit = null, bd = 1e9;
  for (const o of k.list) { const d = Math.hypot(o.x - x, o.y - y); if (d < o.r + extra && d < bd) { hit = o; bd = d; } }
  if (!hit) { k.combo = 0; return; }
  const K = KET_KINDS[hit.kind];
  if (hit.kind === 'plov') {
    k.combo = 0; k.score = Math.max(0, k.score + K.pts); hit.dead = true;
    sfx('error'); shakeScreen(2);
    k.pops.push({ x, y: y - 10, text: L`Только не плов! ${K.pts}`, c: '#ff8a7a', life: 1.2 });
    return;
  }
  k.hits++; k.combo++; k.best = Math.max(k.best, k.combo);
  burst(x, y, { n: 14, colors: ['#d92a1a', '#ff5a3a', '#a81a10'], speed: 55, up: 20, g: 160, life: 0.6, size: 2 });
  if (--hit.hp > 0) { sfx('bonk'); return; }
  hit.dead = true;
  const p = K.pts * ketMult();
  k.score += p;
  k.pops.push({ x: hit.x, y: hit.y - 12, text: '+' + p, c: hit.kind === 'gold' || hit.kind === 'general' ? '#ffd84a' : '#fff', life: 0.9 });
  if (hit.kind === 'general') { sfx('goal'); shakeScreen(3); } else if (hit.kind === 'gold') sfx('cash');
}

// ===== Рисунки =====
const ketSprites = {};
function ketSprite(kind) {
  if (ketSprites[kind]) return ketSprites[kind];
  const bun = kind === 'gold' ? '#ffd84a' : '#e0a050', top = kind === 'gold' ? '#fff3a0' : '#f0bc70', meat = kind === 'gold' ? '#c8901a' : '#6e3418';
  const burger = (x, y) => {
    R(x + 4, y, 16, 2, top); R(x + 2, y + 2, 20, 2, bun); R(x + 1, y + 4, 22, 4, bun);
    for (const [a, b] of [[6, 2], [11, 1], [16, 3], [9, 5]]) R(x + a, y + b, 2, 1, '#fff8dc');
    for (let i = 0; i < 6; i++) R(x + i * 4, y + 8 + i % 2, 4, 2, '#5cb030');
    R(x + 1, y + 11, 22, 1, '#ffcf4a'); R(x + 1, y + 12, 22, 3, meat); R(x + 1, y + 15, 22, 2, bun); R(x + 3, y + 17, 18, 2, bun);
  };
  return ketSprites[kind] = outlined(34, 38, () => {
    if (kind === 'burger' || kind === 'gold') burger(5, 9);
    if (kind === 'fries') { for (let i = 0; i < 7; i++) R(8 + i * 2.6, 7 + (i * 5) % 6, 2, 14, i % 2 ? '#ffe08a' : '#ffcf4a'); R(8, 17, 18, 13, '#d9452b'); R(10, 30, 14, 1, '#a8281a'); R(14, 20, 6, 6, '#ffd84a'); }
    if (kind === 'shake') { R(18, 3, 2, 8, '#d9452b'); R(11, 9, 12, 3, '#fff'); R(9, 11, 16, 3, '#ffb0c8'); R(10, 14, 14, 16, '#f7e4ea'); R(10, 19, 14, 5, '#ff7a9a'); R(12, 30, 10, 1, '#c890a0'); }
    if (kind === 'plov') { R(4, 23, 26, 3, '#3a8ad0'); R(7, 26, 20, 3, '#2a6aa8'); R(11, 29, 12, 2, '#2a6aa8'); R(8, 19, 18, 4, '#ffb84a'); R(11, 16, 12, 3, '#ffc870'); for (let i = 0; i < 9; i++) R(9 + (i * 5) % 16, 17 + i % 5, 2, 1, i % 3 ? '#fff0c0' : '#c85a1a'); R(14, 14, 6, 3, '#8a5030'); }
    if (kind === 'general') { burger(5, 13); R(8, 5, 18, 6, '#3a5aa4'); R(6, 10, 22, 2, '#141414'); R(15, 6, 4, 3, '#ffd84a'); R(8, 14, 8, 4, '#141414'); R(18, 14, 8, 4, '#141414'); R(9, 14, 2, 1, '#7a8aaa'); R(19, 14, 2, 1, '#7a8aaa'); }
  });
}
function drawKetTarget(g, o, x, y, t) {
  const s = ketSprite(o.kind);
  g.save();
  g.translate(Math.round(x), Math.round(y));
  if (o.kind !== 'general' && o.kind !== 'plov') g.rotate(Math.round(Math.sin(t * 3 + o.t) * 3) * 0.1);
  g.imageSmoothingEnabled = false;
  g.drawImage(s, -17, -19);
  g.restore();
  bctx = g;
  if (o.kind === 'burger' || o.kind === 'gold') {        // крылышки
    const f = Math.floor(t * 12 + o.t) % 2;
    for (const d of [-1, 1]) { R(x + d * 15 - 3, y - 6 - f * 3, 7, 4 + f * 2, '#1e1420'); R(x + d * 15 - 2, y - 5 - f * 3, 5, 2 + f * 2, '#fff'); }
  }
  if (o.kind === 'plov') for (let i = 0; i < 2; i++) R(x - 4 + i * 7, y - 12 - Math.floor(t * 6 + i * 2) % 4, 1, 3, 'rgba(255,255,255,.75)');
}

function ketchupBottle(g, x, y, ax, ay, kick) {
  const a = Math.max(-1.1, Math.min(1.1, Math.atan2(ax - x, y - ay)));
  g.save(); g.translate(Math.round(x), Math.round(y + kick * 40)); g.rotate(a);
  g.fillStyle = '#1e1420'; g.fillRect(-10, -26, 20, 40); g.fillRect(-4, -38, 8, 13);
  g.fillStyle = '#d92a1a'; g.fillRect(-9, -25, 18, 38); g.fillStyle = '#ff6a4a'; g.fillRect(-7, -23, 3, 34);
  g.fillStyle = '#fff'; g.fillRect(-3, -37, 6, 12); g.fillRect(-9, -12, 18, 12);
  g.fillStyle = '#3aa85a'; g.fillRect(-3, -9, 6, 6);
  g.restore();
}

function ketDraw(t) {
  const k = ket;
  bctx = ctx;
  const cols = ['#3a6ab0', '#7ab0dc', '#f0dcb0'];
  for (let i = 0; i < 16; i++) { const q = i / 15 * 2, a = Math.min(1, Math.floor(q)); R(0, i * 12, W, 13, mix(cols[a], cols[a + 1], q - a)); }
  for (let i = 0; i < 5; i++) { const x = (i * 110 + t * (5 + i)) % (W + 80) - 60, y = 30 + (i * 37) % 60; R(x, y, 40, 6, 'rgba(255,255,255,.55)'); R(x + 8, y - 5, 22, 5, 'rgba(255,255,255,.55)'); }
  // море и далёкий авианосец
  R(0, 170, W, 30, '#2a6a9a'); for (let i = 0; i < 24; i++) R((i * 41 + t * 9) % W, 174 + (i * 7) % 24, 9, 1, '#6ab0d8');
  R(300, 162, 92, 4, '#7a8894'); R(306, 166, 78, 6, '#4a5560'); R(344, 148, 18, 14, '#5a6670'); R(352, 138, 1, 10, '#333');
  // флажки ярмарки
  for (let i = 0; i < 23; i++) R(i * 20 + 3, 22 + Math.round(Math.sin(i * 0.8) * 3), 9, 6, ['#d9452b', '#ffd84a', '#3a78c8', '#fff'][i % 4]);
  for (const o of k.list) if (o.kind === 'general') drawKetTarget(ctx, o, o.x, o.y, t);
  for (const o of k.list) if (o.lob) drawKetTarget(ctx, o, o.x, o.y, t);
  // прилавок
  bctx = ctx;
  R(0, 194, W, 62, '#1e1420'); R(0, 196, W, 8, '#c8864a'); R(0, 204, W, 52, '#8a5428');
  for (let i = 0; i < 28; i++) R(i * 16, 206, 8, 14, i % 2 ? '#f6efe0' : '#d9452b');
  for (const o of k.list) if (o.kind !== 'general' && !o.lob) drawKetTarget(ctx, o, o.x, o.y, t);
  bctx = ctx;
  for (const s of k.splats) {
    ctx.globalAlpha = Math.min(1, s.life);
    ball(s.x, s.y, 4, '#d92a1a'); for (let i = 0; i < 6; i++) { const a = s.s + i * 1.05, d = 6 + (i * 5) % 4; R(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, 3, 3, '#d92a1a'); }
    R(s.x, s.y + 4, 2, (1.2 - s.life) * 12, '#a81a10');
  }
  ctx.globalAlpha = 1;
  const bx = W / 2, by = 238;
  if (k.shot > 0) line(bx, by - 34, Math.round(mouse.x), Math.round(mouse.y), '#ff4a2a', 3);
  ketchupBottle(ctx, bx, by, mouse.x, mouse.y, k.shot);
  bctx = ctx;
  // заряды
  for (let i = 0; i < KET.ammo; i++) { R(12 + i * 11, 232, 8, 15, '#1e1420'); R(13 + i * 11, 233, 6, 13, i < k.ammo ? '#ff4a2a' : '#4a3020'); }
  if (k.reload > 0) { R(12, 224, 85, 5, '#1e1420'); R(13, 225, 83 * (1 - k.reload / KET.reload), 3, '#ffd84a'); }
  // счёт и цель
  const st = ketStars(k.score, k.lvl), goal = ketGoal(Math.min(2, st), k.lvl);
  TXT.text(L`Очки: ${k.score}`, 8, 11, { size: 9, minPx: 13, align: 'left', color: '#ffd84a' });
  TXT.text('★'.repeat(st) + '☆'.repeat(3 - st) + (st < 3 ? '  ' + L`цель ${goal}` : ''), 8, 40, { size: 8, minPx: 11, align: 'left' });
  TXT.text(L`${Math.ceil(k.t)} с`, W / 2, 11, { size: 11, minPx: 14, color: k.t < 8 ? '#ff8a7a' : '#fff' });
  if (ketMult() > 1) TXT.text(L`Серия ${k.combo}: ×${ketMult()}`, W - 12, 240, { size: 9, minPx: 12, align: 'right', color: '#ffd84a' });
  for (const p of k.pops) TXT.text(p.text, Math.max(50, Math.min(W - 50, p.x)), p.y, { size: 9, minPx: 13, color: p.c, alpha: p.life * 2 });
  if (mini.phase === 'count') TXT.text(L('Стреляй по фастфуду, но не по плову'), W / 2, 186, { size: 9, minPx: 12 });
  if (mini.phase !== 'end' && !(mouse.touch && !k.shot)) {
    const x = Math.round(mouse.x), y = Math.round(mouse.y), c = k.reload > 0 ? '#aaa' : '#fff';
    for (const [w, h, col] of [[3, 7, '#1e1420'], [1, 5, c]]) { const m = (w - 1) / 2; R(x - m, y - 5 - h + (w > 1 ? 1 : 0), w, h, col); R(x - m, y + 5 - (w > 1 ? 1 : 0), w, h, col); R(x - 5 - h + (w > 1 ? 1 : 0), y - m, h, w, col); R(x + 5 - (w > 1 ? 1 : 0), y - m, h, w, col); }
    R(x, y, 1, 1, '#ff4a2a');
  }
}

MINI.ketchup = {
  name: 'Кетчуп-тир',
  lock: () => !S.mini.landingBeaten && S.era < 2 && (S.foreign.seen ? L('Отбей десант Гамбургерии или доживи до 2020-х') : L('Откроется, когда нас заметят из-за океана')),
  secret: () => !S.foreign.seen,
  rules: () => L('Генерал Котлетсон запустил фастфуд в небо. Сбивай его кетчупом, копи серию попаданий и береги плов. За звёзды — деньги и мир с Гамбургерией: обещанный десант отменится.'),
  better: (a, b) => a > b,
  bestLine: s => L`Рекорд: ${s} очков`,
  resultRows: r => ['★'.repeat(r.stars) + '☆'.repeat(3 - r.stars), L`Очки: <b>${r.score}</b>`, L`Точность: ${Math.round(r.acc * 100)}%, лучшая серия: ${r.combo}`,
    ...(r.stars ? [L`Мир с Гамбургерией: ${KET.peace[r.stars - 1] / 60} мин`] : [])],
  start: ketStart, update: ketUpdate, draw: ketDraw, press: ketPress,
};
localize([MINI.ketchup], 'name');

function drawKetchupScene(g, t) {
  drawBurgerScene(g, t);
  for (const [i, kind] of ['burger', 'fries', 'gold'].entries()) drawKetTarget(g, { kind, t: i * 2 }, [30, 158, 60][i] + Math.sin(t * 1.4 + i) * 9, [56, 24, 20][i] + Math.cos(t * 2 + i) * 5, t);
  ketchupBottle(g, 24, 100, 90, 40, 0);
  bctx = g;
  for (let i = 0; i < 9; i++) { const q = (t * 1.2 + i / 9) % 1; R(38 + q * 52, 70 - q * 34 + q * q * 10, 4, 3, '#ff4a2a'); }
  ball(96, 44, 4, '#d92a1a'); R(99, 46, 6, 3, '#d92a1a'); R(94, 48, 2, 7, '#d92a1a');
}
SCENES.ketchup = drawKetchupScene;
