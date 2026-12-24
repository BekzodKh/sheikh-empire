// Мини-игры: открытие по ходу развития, окно перед игрой, призы и итоги.
// Сами игры — в race.js и ketchup.js: каждая добавляет себя в MINI.
// Пока идёт мини-игра, база стоит: нефть не качается, набеги ждут.

const MINI = {};
const MINI_COOLDOWN = 300;        // секунд до следующего денежного приза
const mini = { active: false, id: null, phase: 'play', count: 0, endT: 0, result: null };

function newMini() {
  const one = () => ({ lvl: 0, best: 0, plays: 0, next: 0 });
  return { race: one(), ketchup: one(), told: {}, landingBeaten: false };
}

// Приз: примерно полторы минуты дохода всех вышек
function miniIncome() {
  let s = 0;
  for (const b of S.buildings) if (b.type === 'derrick' && b.state !== 'building') s += derrickRate(b.lvl) * collectorBonus();
  return s * S.price * Math.pow(ERA_BONUS, S.era);
}
function miniPrize() { return nice(Math.max(1200 * costScale(), miniIncome() * 90)); }
function miniWait(id) { return Math.max(0, Math.ceil((S.mini[id].next - Date.now()) / 1000)); }

function miniReason() {
  if (game.mode !== 'home') return L('Сначала закончи бой');
  if (raid.active) return L('Идёт набег');
  if (raidsEnabled() && S.war.raidNext <= 15) return L('Скоро набег');
  return null;
}

// Когда игра открылась, один раз показываем окно с приглашением
function miniTick() {
  if (S.tutorial !== -1 || game.mode !== 'home' || raid.active || ui.overlay || ui.buildType) return;
  for (const id in MINI) {
    if (S.mini.told[id] || MINI[id].lock()) continue;
    S.mini.told[id] = true;
    ui.mini = id; ui.miniNew = true; ui.overlay = 'mini';
    sfx('goal');
    refreshUI();
    return;
  }
}

function openMini(id) {
  if (!MINI[id] || MINI[id].lock()) return;
  ui.mini = id; ui.miniNew = false; ui.overlay = 'mini';
}

function startMini(id) {
  const G = MINI[id], r = miniReason();
  if (!G || G.lock() || r) { if (r) fail(r); return; }
  audioInit();
  ui.overlay = null; ui.buildType = null; ui.selected = null;
  stopWalk(); keys.clear();
  particles.length = 0;
  Object.assign(mini, { active: true, id, phase: 'count', count: 2.99, endT: 0, result: null });
  G.start(S.mini[id].lvl);
  document.body.classList.add('mini');
  renderMiniUI();
  refreshUI();
}

function closeMini() {
  mini.active = false; mini.id = null;
  particles.length = 0;
  document.body.classList.remove('mini');
  renderMiniUI();
  last = performance.now();
  refreshUI();
}

// Игра закончилась: share — доля приза 0..1, up — открыть следующую сложность
function finishMini(res) {
  const id = mini.id, m = S.mini[id];
  mini.phase = 'end';
  m.plays++;
  res.record = MINI[id].better(res.score, m.best);
  if (res.record) m.best = res.score;
  if (res.up) m.lvl++;
  res.up = !!res.up;
  res.wait = miniWait(id);
  res.usd = 0;
  if (res.share > 0 && !res.wait) {
    res.usd = nice(miniPrize() * res.share);
    S.usd += res.usd;
    m.next = Date.now() + MINI_COOLDOWN * 1000;
  }
  if (res.onWin) res.onWin();
  mini.result = res;
  sfx(res.share >= 0.5 ? 'victory' : res.share > 0 ? 'goal' : 'defeat');
  if (res.share >= 0.5) FX.confetti();
  saveGame();
  renderMiniUI();
}

function miniUpdate(dt) {
  const G = MINI[mini.id];
  if (mini.phase === 'count') {
    const was = Math.ceil(mini.count);
    mini.count -= dt * 1.3;
    if (mini.count <= 0) { mini.phase = 'play'; sfx('ready'); } else if (Math.ceil(mini.count) !== was) sfx('click');
  }
  G.update(mini.phase === 'play' ? dt : 0, dt);
  updateEffects(dt);
}

function drawMini(t) {
  MINI[mini.id].draw(t);
  drawEffects();
  if (mini.phase === 'count') TXT.text(Math.ceil(mini.count), W / 2, H / 2 - 24, { size: 44, color: '#ffd84a', minPx: 40 });
  canvas.style.cursor = mini.id === 'ketchup' && mini.phase !== 'end' ? 'none' : 'default';
}

function miniPress() { if (mini.phase === 'play' && !game.paused) MINI[mini.id].press(); }
function miniRelease() { if (mini.active && MINI[mini.id].release) MINI[mini.id].release(); }

function miniKey(e) {
  if (e.key === 'Escape') { closeMini(); return; }
  if (['Space', 'Enter', 'ArrowUp', 'KeyW'].includes(e.code)) {
    e.preventDefault();
    if (e.repeat) return;
    if (mini.phase === 'play' && (mini.id === 'race' || e.code === 'Space' || e.code === 'Enter')) miniPress();
  }
}

// ===== Окна =====
function miniTime(s) { return decimal(s.toFixed(1)); }

function renderMiniUI() {
  const box = $('miniUI');
  box.hidden = !mini.active;
  if (!mini.active) { box.innerHTML = ''; return; }
  if (mini.phase !== 'end') { box.innerHTML = `<button class="ghost finale-skip" data-mini="exit">${L`Выйти ✕`}</button>`; return; }
  const r = mini.result, G = MINI[mini.id];
  box.innerHTML = `<div class="finale-card">
    <h2>${r.title()}</h2>
    <ul class="stats">${G.resultRows(r).map(x => `<li>${x}</li>`).join('')}
      ${r.record ? `<li class="up"><b>${L`Новый рекорд!`}</b></li>` : ''}
      ${r.usd ? `<li>${L`Приз: <b>$${fmt(r.usd)}</b>`}</li>` : r.share > 0 ? `<li>${L`Следующий приз через ${Math.max(1, Math.ceil(r.wait / 60))} мин, это был забег на рекорд`}</li>` : ''}
      ${r.up ? `<li>${L`Открыта сложность ${S.mini[mini.id].lvl + 1}`}</li>` : ''}</ul>
    <div class="tbtns"><button class="green" data-mini="again">${L`↻ Ещё раз`}</button>
      <button data-mini="exit">${L`Вернуться на базу`}</button></div></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-mini]');
  if (!b || !mini.active) return;
  if (b.dataset.mini === 'exit') closeMini(); else startMini(mini.id);
});

function miniPrizeLine(id) {
  const w = miniWait(id);
  return w ? L`Следующий приз через ${Math.ceil(w / 60)} мин` : L`Приз: до <b>$${fmt(miniPrize())}</b>`;
}

function miniHTML() {
  const id = ui.mini, G = MINI[id], m = S.mini[id], r = miniReason();
  return `<div class="tmodal"><div class="tcard scene-card">
    <canvas class="px scene" data-scene="${id}" width="${SCENE_W}" height="${SCENE_H}"></canvas>
    <h2>${ui.miniNew ? L`Новая мини-игра: ${G.name}` : G.name}</h2>
    <p>${G.rules()}</p>
    <ul class="stats"><li>${L`Сложность: <b>${m.lvl + 1}</b>`}</li>${m.best ? `<li>${G.bestLine(m.best)}</li>` : ''}<li>${miniPrizeLine(id)}</li></ul>
    <div class="answers"><button class="green wide" data-act="mini:${id}" ${r ? 'disabled' : ''}>${r || L('Начать')}</button>
      <button class="wide ghost" data-act="closeov">${L`Позже`}</button></div></div></div>`;
}

// Раздел в боковой панели: закрытые игры видны, но с условием
function miniPanelHTML() {
  return `<h3>${L`Развлечения`}</h3>` + Object.entries(MINI).map(([id, G]) => {
    const lock = G.lock(), m = S.mini[id];
    return `<div class="helper ${lock ? 'locked' : ''}"><img class="px" src="${ui.icons[id]}" alt="">
      <div class="ui"><b>${lock && G.secret() ? '???' : G.name}</b>
      ${lock ? `<small class="why">${lock}</small>`
        : `<small>${m.best ? G.bestLine(m.best) + '. ' : ''}${miniPrizeLine(id)}</small><button data-act="openmini:${id}">${L`Играть`}</button>`}</div></div>`;
  }).join('');
}

// ===== Помощь с рисованием =====
// спрайт с тёмной обводкой: draw рисует цветные блоки, контур добавляется сам
function outlined(w, h, draw) {
  const c = makeCanvas(w, h), g = c.getContext('2d'), keep = bctx;
  bctx = g; draw(g); bctx = keep;
  const im = g.getImageData(0, 0, w, h), a = im.data, solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 0;
  const edge = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
    if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) edge.push([x, y]);
  g.fillStyle = '#1e1420';
  for (const [x, y] of edge) g.fillRect(x, y, 1, 1);
  return c;
}
