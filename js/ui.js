// Интерфейс: верхняя панель ресурсов, панель здания, строительная панель, уведомления.

const ui = { selected: null, buildType: null, overlay: null, lastPanel: '', lastBar: '', lastOverlay: '', thumbs: {}, icons: {}, unitIcons: {} };

function fmt(n) { return Math.floor(n).toLocaleString('ru-RU'); }
const $ = (id) => document.getElementById(id);

// Сообщение об ошибке со звуком
function fail(msg) { sfx('error'); toast(msg); }

function toast(msg) {
  const box = $('toasts');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  box.appendChild(el);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => el.remove(), 3200);
}

function makeIcons() {
  for (const type in BUILDINGS) {
    const T = BUILDINGS[type];
    const c = makeCanvas(T.w * TILE, T.h * TILE + 8);
    drawBuilding(c.getContext('2d'), type, 0, 8, 1, 0, { fill: 0.6, trend: 1 });
    ui.thumbs[type] = c.toDataURL();
  }
  for (const type in UNIT_SPRITES) ui.unitIcons[type] = UNIT_SPRITES[type].right[0].toDataURL();

  let c = makeCanvas(10, 12); bctx = c.getContext('2d');
  R(1, 0, 8, 12, '#1a1a1a'); R(2, 1, 6, 10, '#3a3a48'); R(2, 3, 6, 1, '#e8b23a'); R(2, 8, 6, 1, '#e8b23a'); R(3, 1, 1, 10, '#5a5a70');
  ui.icons.oil = c.toDataURL();
  c = makeCanvas(12, 8); bctx = c.getContext('2d');
  R(0, 0, 12, 8, '#1f5a2a'); R(1, 1, 10, 6, '#4caf50'); R(5, 2, 2, 4, '#1f5a2a'); R(4, 2, 1, 1, '#1f5a2a'); R(7, 5, 1, 1, '#1f5a2a');
  ui.icons.usd = c.toDataURL();
  c = makeCanvas(10, 10); bctx = c.getContext('2d');
  R(4, 0, 2, 7, '#d0d6dc'); R(2, 7, 6, 1, '#e8b23a'); R(4, 8, 2, 2, '#8b5a2b');
  ui.icons.army = c.toDataURL();
  c = makeCanvas(12, 10); bctx = c.getContext('2d');
  R(0, 0, 12, 10, '#14110c'); line(1, 8, 4, 4, '#3cff6a'); line(4, 4, 7, 6, '#3cff6a'); line(7, 6, 10, 1, '#3cff6a');
  ui.icons.chart = c.toDataURL();
}

function initUI() {
  makeIcons();
  $('icoOil').src = ui.icons.oil;
  $('icoUsd').src = ui.icons.usd;
  $('icoArmy').src = ui.icons.army;
  $('panel').addEventListener('pointerdown', onAction);
  $('buildbar').addEventListener('pointerdown', onAction);
  $('overlay').addEventListener('pointerdown', onAction);
  $('btnPause').addEventListener('click', () => togglePause());
  $('btnResume').addEventListener('click', () => togglePause(false));
  $('btnFinalePreview').addEventListener('click', () => { togglePause(false); if (finaleUnlocked()) startFinale(true); });
  $('btnSound').addEventListener('click', () => { toggleSound(); sfx('click'); });
  $('btnMusic').addEventListener('click', () => { toggleMusic(); sfx('click'); });
  setInterval(() => { renderPanel(); renderBuildBar(); renderOverlay(); }, 250);
  refreshUI();
}

function refreshUI() { renderPanel(true); renderBuildBar(true); renderOverlay(true); }

// Окна поверх карты: карта походов и итоги боя
function renderOverlay(force) {
  let html = '';
  if (game.mode === 'battle' && battle.result) html = resultHTML();
  else if (ui.overlay === 'warmap') html = warmapHTML();
  if (force || html !== ui.lastOverlay) {
    // окно перерисовывается (таймеры, деньги) — сохраняем прокрутку, чтобы она не прыгала наверх
    const old = $('overlay').querySelector('.tcard');
    const top = old && old.innerHTML && ui.lastOverlayKind === ui.overlay + game.mode ? old.scrollTop : 0;
    $('overlay').innerHTML = html;
    const card = $('overlay').querySelector('.tcard');
    if (card && top) card.scrollTop = top;
    ui.lastOverlay = html;
    ui.lastOverlayKind = ui.overlay + game.mode;
  }
}

function onAction(e) {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  e.preventDefault();
  sfx('click');
  const [act, arg] = el.dataset.act.split(':');
  const b = ui.selected != null ? getB(ui.selected) : null;
  switch (act) {
    case 'build':   ui.buildType = ui.buildType === arg ? null : arg; ui.selected = null; break;
    case 'cancel':  ui.buildType = null; break;
    case 'close':   ui.selected = null; break;
    case 'talk':    sheikhSpeak(); break;
    case 'upgrade': if (b) startUpgrade(b); break;
    case 'collect': if (b) collect(b); break;
    case 'repair':  if (b) repairDerrick(b); break;
    case 'sell':    sellOil(arg === 'all' ? Infinity : +arg); break;
    case 'buy':     buyOil(+arg); break;
    case 'train':   if (b) trainUnit(b, arg); break;
    case 'warmap':  { const r = warReason(); if (r) fail(r); else ui.overlay = 'warmap'; break; }
    case 'closeov': ui.overlay = null; break;
    case 'attack':  startBattle(arg); break;
    case 'deploy':  battle.selected = arg; break;
    case 'retreat': endBattle('retreat'); break;
    case 'home':    leaveBattle(); break;
    case 'finale':  startFinale(true); break;
    case 'reset':
      // подтверждение вторым нажатием (системный confirm() в некоторых окнах заблокирован)
      if (ui.resetArmed && Date.now() - ui.resetArmed < 4000) { resetGame(); ui.selected = null; ui.resetArmed = 0; toast('Новая игра началась'); }
      else { ui.resetArmed = Date.now(); toast('Нажми «Начать заново» ещё раз, чтобы стереть прогресс'); }
      break;
  }
  refreshUI();
}

// ===== Верхняя панель =====
const hudCache = {};
function setText(id, text) { if (hudCache[id] !== text) { hudCache[id] = text; $(id).textContent = text; } }

function renderHUD() {
  const cap = oilCap();
  setText('oilText', `${fmt(S.oil)} / ${fmt(cap)}`);
  $('oilFill').style.width = Math.min(100, S.oil / cap * 100) + '%';
  setText('usdText', '$' + fmt(S.usd));
  const tr = priceTrend();
  setText('priceText', `$${S.price.toFixed(1)} ${tr >= 0 ? '▲' : '▼'}`);
  $('priceText').className = tr >= 0 ? 'up' : 'down';
  setText('armyText', `${armyUsed()} / ${armyCap()}`);
  setText('btnPause', game.paused ? '▶ Играть' : '⏸ Пауза');
  $('btnPause').classList.toggle('on', !!game.paused);
  setText('btnSound', sound.on ? 'Звук: вкл' : 'Звук: выкл');
  setText('btnMusic', sound.music ? 'Музыка: вкл' : 'Музыка: выкл');
  $('btnSound').classList.toggle('off', !sound.on);
  $('btnMusic').classList.toggle('off', !sound.music);
  let alert = '';
  if (game.mode === 'home') {
    if (raid.active) alert = `⚔ Набег! Разбойников: ${raid.raiders.filter(alive).length}`;
    else if (raidsEnabled() && S.war.raidNext <= 15) alert = `⚠ Набег через ${Math.ceil(S.war.raidNext)} с`;
  }
  setText('alert', alert);
  $('alert').style.display = alert ? '' : 'none';
}

// ===== Строительная панель =====
function renderBuildBar(force) {
  const html = game.mode === 'battle' ? deployBarHTML() : homeBarHTML();
  if (force || html !== ui.lastBar) { $('buildbar').innerHTML = html; ui.lastBar = html; }
  tutHighlight();
}

function deployBarHTML() {
  if (battle.result) return '';
  return Object.keys(UNITS).filter(k => battle.reserve[k]).map(k => {
    const n = battle.reserve[k].length;
    return `<button class="bb ${battle.selected === k ? 'active' : ''}" data-act="deploy:${k}" ${n ? '' : 'disabled'}>
      <img class="px" src="${ui.unitIcons[k]}">
      <span class="n">${UNITS[k].name}</span>
      <span class="cnt">в резерве: ${n}</span>
    </button>`;
  }).join('');
}

function homeBarHTML() {
  const war = warReason();
  return BUILD_ORDER.map(type => {
    const T = BUILDINGS[type];
    const reason = buildReason(type);
    return `<button class="bb ${ui.buildType === type ? 'active' : ''}" data-act="build:${type}" ${reason ? 'disabled' : ''} title="${T.desc}">
      <img class="px" src="${ui.thumbs[type]}">
      <span class="n">${T.name}</span>
      <span class="c">$${fmt(T.costs[0])}</span>
      <span class="cnt">${reason || countType(type) + ' / ' + limitFor(type)}</span>
    </button>`;
  }).join('') + `<button class="bb war" data-act="warmap" ${war ? 'disabled' : ''}>
      <img class="px" src="${ui.icons.army}">
      <span class="n">Поход</span>
      <span class="c">⚔</span>
      <span class="cnt">${war || 'Атаковать врагов'}</span>
    </button>`;
}

// ===== Боковая панель =====
function renderPanel(force) {
  const html = panelHTML();
  if (force || html !== ui.lastPanel) {
    $('panel').innerHTML = html;
    ui.lastPanel = html;
    drawChart();
  }
  tutHighlight();
}

function panelHTML() {
  if (game.mode === 'battle') return battlePanelHTML();
  if (ui.buildType) {
    const T = BUILDINGS[ui.buildType];
    return `<h2>Стройка: ${T.name}</h2>
      <p class="desc">${T.desc}</p>
      <ul class="stats"><li>Цена: <b>$${fmt(T.costs[0])}</b></li><li>Время: ${T.times[0]} с</li><li>Размер: ${T.w}×${T.h}</li></ul>
      <p class="tip">Кликни по песку, чтобы поставить здание. Правая кнопка мыши или Esc — отмена.</p>
      <button class="wide" data-act="cancel">Отмена</button>`;
  }
  const b = ui.selected != null ? getB(ui.selected) : null;
  if (ui.selected === 'hero') return sheikhHTML();
  return b ? buildingHTML(b) : homeHTML();
}

function armySummary() {
  const counts = {};
  for (const u of S.units) counts[u.type] = (counts[u.type] || 0) + 1;
  const items = Object.keys(UNITS).filter(t => counts[t])
    .map(t => `<span class="chip"><img class="px" src="${ui.unitIcons[t]}"> ×${counts[t]}</span>`);
  return items.length ? `<div class="chips">${items.join('')}</div>` : '<p class="muted">Пока нет войск</p>';
}

function homeHTML() {
  let h = `<h2>Империя шейха</h2>
    <p class="desc">Качай нефть, продавай её на бирже, строй казармы и собирай армию.</p>
    <h3>Задания</h3><ul class="goals">`;
  GOALS.forEach((g, i) => {
    h += `<li class="${S.goals[i] ? 'done' : ''}">${S.goals[i] ? '✔' : '◆'} ${g.text}<span>+$${fmt(g.reward)}</span></li>`;
  });
  const next = raid.active ? 'идёт прямо сейчас!'
    : raidsEnabled() ? `примерно через ${Math.max(1, Math.ceil(S.war.raidNext / 60))} мин` : 'после обучения и постройки биржи';
  h += `</ul><h3>Армия</h3>${armySummary()}
    <ul class="stats"><li>Следующий набег: ${next}</li><li>Отбито набегов: ${S.war.defended}</li></ul>
    <button class="wide" data-act="warmap" ${warReason() ? 'disabled' : ''}>Карта походов</button>
    <p class="tip">Нажми на песок или WASD — ходить. Подойди к вышке, чтобы собрать нефть. Клик по зданию — управление им.</p>
    ${finaleUnlocked() ? '<button class="wide ghost" data-act="finale" title="Посмотреть финальную песню шейха ещё раз">🎬 Смотреть финал</button>' : ''}
    <button class="danger small" data-act="reset">Начать заново</button>`;
  return h;
}

function buildingHTML(b) {
  const T = BUILDINGS[b.type];
  let h = `<div class="ph"><img class="px" src="${ui.thumbs[b.type]}"><div><h2>${T.name}</h2>
    <div class="lvl">Уровень ${b.lvl} из ${MAX_LEVEL}</div></div></div>
    <p class="desc">${T.desc}</p>`;
  if (b.state !== 'ready') {
    const p = 1 - b.timer / b.total;
    h += `<div class="status">${b.state === 'building' ? 'Строится' : 'Улучшается до ' + (b.lvl + 1) + ' ур.'}: осталось ${Math.ceil(b.timer)} с</div>
      <div class="prog"><div style="width:${(p * 100).toFixed(0)}%"></div></div>`;
  }
  if (b.state !== 'building') h += typeBlock(b);
  const u = upgradeInfo(b);
  if (b.lvl < MAX_LEVEL) {
    h += `<button class="wide" data-act="upgrade" ${u.reason ? 'disabled' : ''}>Улучшить: $${fmt(u.cost)} · ${u.time} с</button>`;
    if (u.reason) h += `<div class="why">${u.reason}</div>`;
  } else {
    h += `<div class="why">Максимальный уровень</div>`;
  }
  h += `<button class="wide ghost" data-act="close">Закрыть</button>`;
  return h;
}

function typeBlock(b) {
  const l = b.lvl - 1;
  switch (b.type) {
    case 'palace':
      return `<ul class="stats"><li>Хранит нефти: ${fmt(PALACE_CAP[l])}</li>` +
        BUILD_ORDER.map(t => `<li>${BUILDINGS[t].name}: ${countType(t)} / ${limitFor(t)}</li>`).join('') + '</ul>';
    case 'derrick':
      return (b.broken ? `<div class="broken">🔥 Вышку сломали диверсанты — она не качает нефть.
          ${b.repairing ? `Ремонт: ${Math.ceil(b.brokenT)} с` : `Починится сама через ${Math.ceil(b.brokenT)} с.`}</div>
          ${b.repairing ? '' : `<button class="wide" data-act="repair" ${S.usd < repairCost(b) ? 'disabled' : ''}>Починить за $${fmt(repairCost(b))} (${REPAIR_TIME} с)</button>`}` : '') +
        `<ul class="stats"><li>Добыча: ${Math.round(DERRICK_RATE[l] * 60)} бар./мин</li>
        <li>Накоплено: ${Math.floor(b.buffer)} / ${DERRICK_BUFFER[l]}</li></ul>
        <button class="green wide" data-act="collect" ${b.buffer < 1 ? 'disabled' : ''}>Собрать ${Math.floor(b.buffer)} бар.</button>`;
    case 'tower':
      return `<ul class="stats"><li>Урон: ${TOWER_STATS.dmg[l]} × ${TOWER_STATS.rate} в секунду</li>
        <li>Дальность: ${Math.round(TOWER_STATS.range[l] / TILE * 10) / 10} клетки</li></ul>`;
    case 'storage':
      return `<ul class="stats"><li>Вместимость: +${fmt(STORAGE_CAP[l])} бар.</li>
        <li>Всего нефти: ${fmt(S.oil)} / ${fmt(oilCap())}</li></ul>`;
    case 'exchange': {
      const tr = priceTrend(), fee = EXCHANGE_FEE[l];
      const all = Math.floor(Math.floor(S.oil) * S.price * (1 - fee));
      return `<div class="price">$${S.price.toFixed(2)} <span class="${tr >= 0 ? 'up' : 'down'}">${tr >= 0 ? '▲' : '▼'} ${Math.abs(tr).toFixed(2)}</span></div>
        <canvas id="chart" width="240" height="80"></canvas>
        <ul class="stats"><li>Комиссия: ${(fee * 100).toFixed(0)}%, при покупке ещё +${Math.round(BUY_MARKUP * 100)}%</li><li>Нефть: ${fmt(S.oil)} бар.</li></ul>
        <div class="grid">
          <button data-act="sell:10">Продать 10</button><button data-act="sell:100">Продать 100</button>
          <button class="green wide" data-act="sell:all">Продать всё ≈ $${fmt(all)}</button>
          <button data-act="buy:10">Купить 10</button><button data-act="buy:100">Купить 100</button>
        </div>`;
    }
    case 'barracks':
    case 'garage': {
      let h = `<ul class="stats"><li>Место для армии: +${ARMY_SPACE[b.type][l]}</li><li>Армия: ${armyUsed()} / ${armyCap()}</li></ul>`;
      if (b.queue.length) {
        const q = b.queue[0];
        h += `<div class="status">Обучается: ${UNITS[q.type].name} (${Math.ceil(q.t)} с)${b.queue.length > 1 ? ', ещё в очереди: ' + (b.queue.length - 1) : ''}</div>`;
      }
      for (const type in UNITS) {
        const U = UNITS[type];
        if (U.from !== b.type) continue;
        const r = trainReason(b, type);
        h += `<div class="unit"><img class="px" src="${ui.unitIcons[type]}">
          <div class="ui"><b>${U.name}</b><small>$${fmt(U.cost)} · ${U.time} с · место ${U.space}</small>
          <small>здоровье ${U.hp} · урон ${U.dmg}${U.range > 20 ? ' · стреляет' : ''}</small></div>
          <button data-act="train:${type}" ${r ? 'disabled' : ''}>${r || 'Обучить'}</button></div>`;
      }
      h += `<button class="wide" data-act="warmap" ${warReason() ? 'disabled' : ''}>Карта походов</button>`;
      return h;
    }
  }
  return '';
}

function drawChart() {
  const c = $('chart');
  if (!c) return;
  const g = c.getContext('2d');
  const h = S.history;
  g.fillStyle = '#14110c'; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#2c2418'; g.lineWidth = 1;
  for (let y = 10; y < c.height; y += 20) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(c.width, y + 0.5); g.stroke(); }
  const min = Math.min(...h) - 2, max = Math.max(...h) + 2;
  g.strokeStyle = h[h.length - 1] >= h[0] ? '#3cff6a' : '#ff5a4a';
  g.lineWidth = 2;
  g.beginPath();
  h.forEach((v, i) => {
    const x = i / (h.length - 1) * (c.width - 4) + 2;
    const y = c.height - 4 - (v - min) / (max - min) * (c.height - 8);
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  });
  g.stroke();
  g.fillStyle = '#b9a582'; g.font = '10px monospace';
  g.fillText('$' + max.toFixed(0), 4, 12);
  g.fillText('$' + min.toFixed(0), 4, c.height - 4);
  g.fillText('2 мин', c.width - 36, c.height - 4);
}
