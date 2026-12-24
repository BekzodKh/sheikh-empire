// Интерфейс: верхняя панель ресурсов, панель здания, строительная панель, уведомления.

const ui = { selected: null, buildType: null, overlay: null, lastPanel: '', lastBar: '', lastOverlay: '', thumbs: {}, icons: {}, unitIcons: {} };

// 12 345 → 1,25 млн → 3,4 млрд …; дальше трлн — степени десяти
const BIG = ['млн', 'млрд', 'трлн', 'квдрлн', 'квнтлн'];
function fmt(n) {
  n = Math.floor(n);
  if (n < 1e6) return n.toLocaleString(LOCALE[lang]);
  const g = Math.floor(Math.log10(n) / 3 + 1e-9);
  const v = n / Math.pow(10, g * 3);
  const s = (v >= 100 ? Math.floor(v) : v >= 10 ? Math.floor(v * 10) / 10 : Math.floor(v * 100) / 100).toLocaleString(LOCALE[lang]);
  return g - 2 < BIG.length ? `${s} ${L(BIG[g - 2])}` : `${s}·10^${g * 3}`;
}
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

// Миниатюры зданий и войск текущей эпохи
const THUMB_TOP = { palace: 48, exchange: 20, derrick: 14, tower: 12 };
function makeThumbs() {
  for (const type in BUILDINGS) {
    const T = BUILDINGS[type], top = eraLook(S.era) >= 2 ? THUMB_TOP[type] || 8 : 12;
    const c = makeCanvas(T.w * TILE, T.h * TILE + top);
    drawBuilding(c.getContext('2d'), type, 0, top, 1, 0, { fill: 0.6, trend: 1, era: S.era });
    ui.thumbs[type] = c.toDataURL();
  }
  for (const type in UNITS) ui.unitIcons[type] = spriteSet({ type }).right[0].toDataURL();
}

function makeIcons() {
  makeThumbs();
  // помощники: сборщик в каске, брокер в очках, генерал в фуражке
  const face = (hat, hatD, extra) => {
    const k = makeCanvas(14, 14); bctx = k.getContext('2d');
    R(2, 1, 10, 12, '#2a1e1a'); R(3, 5, 8, 6, '#d9a77c'); R(3, 2, 8, 3, hat); R(1, 5, 12, 1, hatD);
    R(4, 7, 2, 1, '#1a1a1a'); R(8, 7, 2, 1, '#1a1a1a'); R(5, 9, 4, 1, '#2b1b12'); R(3, 11, 8, 2, hatD); extra();
    return k.toDataURL();
  };
  ui.icons.collector = face('#f5c542', '#c4902a', () => R(6, 2, 2, 2, '#fff'));
  ui.icons.broker = face('#2a2a35', '#14141c', () => { R(3, 6, 3, 2, '#7cc4f2'); R(8, 6, 3, 2, '#7cc4f2'); R(6, 6, 2, 1, '#111'); R(6, 11, 2, 2, '#c4302b'); });
  ui.icons.general = face('#3f7d3a', '#2c5a29', () => { R(6, 3, 2, 2, '#ffd84a'); R(4, 11, 2, 1, '#ffd84a'); });

  // мини-игры: голова верблюда и бутылка кетчупа
  const mi = (w, h, f) => outlined(w, h, f).toDataURL();
  ui.icons.race = mi(16, 16, () => { R(5, 8, 4, 7, '#d8a860'); R(5, 3, 7, 5, '#d8a860'); R(11, 5, 3, 3, '#b07f42'); R(5, 1, 2, 2, '#b07f42'); R(9, 4, 1, 2, '#1a1010'); R(3, 12, 7, 3, '#c8322a'); R(3, 12, 7, 1, '#ffd84a'); });
  ui.icons.ketchup = mi(16, 16, () => { R(7, 1, 2, 3, '#fff'); R(6, 4, 4, 2, '#d92a1a'); R(4, 6, 8, 9, '#d92a1a'); R(5, 7, 1, 7, '#ff6a4a'); R(4, 9, 8, 3, '#fff'); R(7, 10, 2, 1, '#3aa85a'); });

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
  else if (ui.overlay === 'era') html = eraHTML();
  else if (ui.overlay === 'event') html = eventHTML();
  else if (ui.overlay === 'offline') html = offlineHTML();
  else if (ui.overlay === 'mini') html = miniHTML();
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
    case 'hire':    hireHelper(arg); break;
    case 'openmini': openMini(arg); break;
    case 'mini':    startMini(arg); break;
    case 'answer':  answerForeign(arg); break;
    case 'broker':
      if (arg === 't') S.helpers.brokerOn = !S.helpers.brokerOn;
      else S.helpers.minPrice = Math.max(40, Math.min(110, S.helpers.minPrice + (arg === '+' ? 4 : -4)));
      break;
    case 'general': S.helpers.generalOn = !S.helpers.generalOn; break;
    case 'reset':
      // подтверждение вторым нажатием (системный confirm() в некоторых окнах заблокирован)
      if (ui.resetArmed && Date.now() - ui.resetArmed < 4000) { resetGame(); ui.selected = null; ui.resetArmed = 0; toast(L('Новая игра началась')); }
      else { ui.resetArmed = Date.now(); toast(L('Нажми «Начать заново» ещё раз, чтобы стереть прогресс')); }
      break;
  }
  refreshUI();
}

// ===== Верхняя панель =====
function priceText(d) { const p = oilPrice(); return p < 1000 ? p.toFixed(d) : fmt(p); }
const hudCache = {};
function setText(id, text) { if (hudCache[id] !== text) { hudCache[id] = text; $(id).textContent = text; } }

function renderHUD() {
  const cap = oilCap();
  setText('oilText', `${fmt(S.oil)} / ${fmt(cap)}`);
  $('oilFill').style.width = Math.min(100, S.oil / cap * 100) + '%';
  setText('usdText', '$' + fmt(S.usd));
  const tr = priceTrend();
  setText('eraText', eraInfo(S.era).year);
  setText('priceText', `$${priceText(1)} ${tr >= 0 ? '▲' : '▼'}`);
  $('priceText').className = tr >= 0 ? 'up' : 'down';
  setText('armyText', `${armyUsed()} / ${armyCap()}`);
  setText('btnPause', game.paused ? L('▶ Играть') : L('⏸ Пауза'));
  $('btnPause').classList.toggle('on', !!game.paused);
  setText('btnSound', L('Звук'));
  setText('btnMusic', L('Музыка'));
  $('btnSound').classList.toggle('off', !sound.on);
  $('btnMusic').classList.toggle('off', !sound.music);
  let alert = '';
  if (game.mode === 'home') {
    if (raid.active) alert = `⚔ ${raid.faction ? L('Десант! Врагов') : L('Набег! Разбойников')}: ${raid.raiders.filter(alive).length}`;
    else if (S.foreign.landing > 0) alert = L`⚠ Десант через ${Math.ceil(S.foreign.landing)} с`;
    else if (raidsEnabled() && S.war.raidNext <= 15) alert = L`⚠ Набег через ${Math.ceil(S.war.raidNext)} с`;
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
      <span class="n">${unitName(k)}</span>
      <span class="cnt">${L`в резерве: ${n}`}</span>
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
      <span class="n">${L`Поход`}</span>
      <span class="c">⚔</span>
      <span class="cnt">${war || L('Атаковать врагов')}</span>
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
    return `<h2>${L`Стройка: ${T.name}`}</h2>
      <p class="desc">${T.desc}</p>
      <ul class="stats"><li>${L`Цена: <b>$${fmt(T.costs[0])}</b>`}</li><li>${L`Время: ${T.times[0]} с`}</li><li>${L`Размер: ${T.w}×${T.h}`}</li></ul>
      <p class="tip">${L`Кликни по песку, чтобы поставить здание. Правая кнопка мыши или Esc — отмена.`}</p>
      <button class="wide" data-act="cancel">${L`Отмена`}</button>`;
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
  return items.length ? `<div class="chips">${items.join('')}</div>` : `<p class="muted">${L`Пока нет войск`}</p>`;
}

function homeHTML() {
  const done = GOALS.filter((g, i) => S.goals[i]).length, all = done === GOALS.length;
  let h = `<h2>${S.era ? eraInfo(S.era).name : L('Империя шейха')}</h2>
    <p class="desc">${L`${eraInfo(S.era).year}. Качай нефть, продавай её на бирже, строй казармы и собирай армию.`}</p>
    ${eraGoalsHTML()}
    ${all ? '' : `<h3>${L`Задания`}</h3>`}<ul class="goals">`;
  if (!all) GOALS.forEach((g, i) => {
    h += `<li class="${S.goals[i] ? 'done' : ''}">${S.goals[i] ? '✔' : '◆'} ${g.text}<span>+$${fmt(g.reward)}</span></li>`;
  });
  const next = raid.active ? L('идёт прямо сейчас!')
    : raidsEnabled() ? L`примерно через ${Math.max(1, Math.ceil(S.war.raidNext / 60))} мин` : L('после обучения и постройки биржи');
  h += `</ul>${S.tutorial === -1 ? miniPanelHTML() + helpersHTML() : ''}<h3>${L`Армия`}</h3>${armySummary()}
    <ul class="stats">${S.units.length ? `<li>${L`Сила армии: ${fmt(armyStrength())}`}</li>` : ''}${foreignStatus()}<li>${L`Следующий набег: ${next}`}</li><li>${L`Отбито набегов: ${S.war.defended}`}</li></ul>
    <button class="wide" data-act="warmap" ${warReason() ? 'disabled' : ''}>${L`Карта походов`}</button>
    <p class="tip">${L`Нажми на песок или WASD — ходить. Подойди к вышке, чтобы собрать нефть. Клик по зданию — управление им.`}</p>
    ${finaleUnlocked() ? `<button class="wide ghost" data-act="finale" title="${L`Посмотреть финальную песню шейха ещё раз`}">${L`🎬 Смотреть финал`}</button>` : ''}
    <button class="danger small" data-act="reset">${L`Начать заново`}</button>`;
  return h;
}

function buildingHTML(b) {
  const T = BUILDINGS[b.type];
  let h = `<div class="ph"><img class="px" src="${ui.thumbs[b.type]}"><div><h2>${T.name}</h2>
    <div class="lvl">${L`Уровень ${b.lvl}${b.type === 'palace' || b.type === 'derrick' || b.type === 'storage' ? ` ${L`· удвоение на ${nextMilestone(b.lvl)}`}` : ''}`}</div></div></div>
    <p class="desc">${T.desc}</p>`;
  if (b.state !== 'ready') {
    const p = 1 - b.timer / b.total;
    h += `<div class="status">${L`${b.state === 'building' ? L('Строится') : L`Улучшается до ${b.lvl + 1} ур.`}: осталось ${Math.ceil(b.timer)} с`}</div>
      <div class="prog"><div style="width:${(p * 100).toFixed(0)}%"></div></div>`;
  }
  if (b.state !== 'building') h += typeBlock(b);
  const u = upgradeInfo(b);
  if (b.state !== 'building') h += `<div class="gain">${upgradeGain(b)}</div>`;
  h += `<button class="wide" data-act="upgrade" ${u.reason ? 'disabled' : ''}>${L`Улучшить до ${b.lvl + 1} ур.: $${fmt(u.cost)} · ${u.time} с`}</button>`;
  if (u.reason) h += `<div class="why">${u.reason}</div>`;
  h += `<button class="wide ghost" data-act="close">${L`Закрыть`}</button>`;
  return h;
}

// Что даст следующий уровень
function upgradeGain(b) {
  const l = b.lvl, n = l + 1, to = (a, c, unit) => `${fmt(a)} → <b>${fmt(c)}</b> ${unit}`;
  switch (b.type) {
    case 'derrick':  return L('Добыча: ') + to(derrickRate(l) * 60, derrickRate(n) * 60, L('бар./мин'));
    case 'storage':  return L('Вместимость: ') + to(storageCap(l), storageCap(n), L('бар.'));
    case 'palace':   return L('Хранит: ') + to(palaceCap(l), palaceCap(n), L('бар.')) + L`<br>Открывает уровни остальных зданий`;
    case 'exchange': return n <= 3 ? L`Комиссия: ${Math.round(exchangeFeeAt(l) * 100)}% → <b>${Math.round(exchangeFeeAt(n) * 100)}%</b>` : L`Цена нефти: <b>+${Math.round((PRICE_G - 1) * 100)}%</b>`;
    case 'tower':    return L('Урон: ') + to(towerDmg(l), towerDmg(n), '');
    default:         return n <= 3 ? L('Место для армии: ') + to(armySpace(b.type, l), armySpace(b.type, n), '') : L`${b.type === 'barracks' ? L('Пехота') : L('Техника')} сильнее на <b>${Math.round((POWER_G - 1) * 100)}%</b>`;
  }
}

// Чего не хватает до следующей эпохи
function eraGoalsHTML() {
  const e = eraInfo(S.era + 1);
  return `<h3>${L`Впереди: ${e.year}, «${e.name}»`}</h3><ul class="goals">` + eraNeeds(S.era + 1).map(n =>
    `<li class="${n.ok ? 'done' : ''}">${L`${n.ok ? '✔' : '◆'} ${BUILDINGS[n.type].name} ${n.lvl} ур.${n.n > 1 ? ` ×${n.n}` : ''}`}<span>${n.have} / ${n.n}</span></li>`).join('') + '</ul>';
}

// Имена войск меняются с эпохой
const UNIT_NAMES = {
  warrior:  ['Воин с саблей', 'Гвардеец', 'Щитоносец', 'Экзо-воин', 'Кибер-страж'],
  rifleman: ['Стрелок', 'Автоматчик', 'Спецназовец', 'Лазерный стрелок', 'Плазменный стрелок'],
  jeep:     ['Джип с пулемётом', 'Боевой джип', 'Броневик', 'Ховер-джип', 'Гравицикл'],
  tank:     ['Старый танк', 'Танк', 'Современный танк', 'Ховер-танк', 'Плазменный танк'],
};
function unitName(k) { return L(UNIT_NAMES[k][eraLook(S.era)]); }

function typeBlock(b) {
  const l = b.lvl;
  switch (b.type) {
    case 'palace':
      return `<ul class="stats"><li>${L`Хранит нефти: ${fmt(palaceCap(l))}`}</li>` +
        BUILD_ORDER.map(t => `<li>${BUILDINGS[t].name}: ${countType(t)} / ${limitFor(t)}</li>`).join('') + '</ul>';
    case 'derrick':
      return (b.broken ? `<div class="broken">${L`🔥 Вышку сломали диверсанты — она не качает нефть.
          ${b.repairing ? L`Ремонт: ${Math.ceil(b.brokenT)} с` : L`Починится сама через ${Math.ceil(b.brokenT)} с.`}`}</div>
          ${b.repairing ? '' : `<button class="wide" data-act="repair" ${S.usd < repairCost(b) ? 'disabled' : ''}>${L`Починить за $${fmt(repairCost(b))} (${REPAIR_TIME} с)`}</button>`}` : '') +
        `<ul class="stats"><li>${L`Добыча: ${fmt(Math.round(derrickOut(b) * 60))} бар./мин`}</li>
        <li>${L`Накоплено: ${fmt(b.buffer)} / ${fmt(derrickBuffer(l))}`}</li></ul>
        <button class="green wide" data-act="collect" ${b.buffer < 1 ? 'disabled' : ''}>${L`Собрать ${fmt(b.buffer)} бар.`}</button>`;
    case 'tower':
      return `<ul class="stats"><li>${L`Урон: ${fmt(towerDmg(l))} × ${TOWER_STATS.rate} в секунду`}</li>
        <li>${L`Дальность: ${Math.round(towerRange(l) / TILE * 10) / 10} клетки`}</li></ul>`;
    case 'storage':
      return `<ul class="stats"><li>${L`Вместимость: +${fmt(storageCap(l))} бар.`}</li>
        <li>${L`Всего нефти: ${fmt(S.oil)} / ${fmt(oilCap())}`}</li></ul>`;
    case 'exchange': {
      const tr = priceTrend(), fee = exchangeFeeAt(l), step = tradeStep(), bonus = priceBonus();
      const all = Math.floor(Math.floor(S.oil) * sellUnit());
      return `<div class="price">$${priceText(2)} <span class="${tr >= 0 ? 'up' : 'down'}">${tr >= 0 ? '▲' : '▼'} ${Math.abs(tr).toFixed(2)}</span></div>
        <canvas id="chart" width="240" height="80"></canvas>
        <ul class="stats"><li>${L`Комиссия: ${(fee * 100).toFixed(0)}%, при покупке ещё +${Math.round(BUY_MARKUP * 100)}%`}</li>${Math.abs(bonus - 1) > 0.005 ? `<li>${L`Рынок $${S.price.toFixed(1)} × твоя надбавка ${decimal(bonus.toFixed(2))}`}</li>` : ''}<li>${L`Нефть: ${fmt(S.oil)} бар.`}</li></ul>
        <div class="grid">
          <button data-act="sell:${step}">${L`Продать ${fmt(step)}`}</button><button data-act="sell:${step * 10}">${L`Продать ${fmt(step * 10)}`}</button>
          <button class="green wide" data-act="sell:all">${L`Продать всё ≈ $${fmt(all)}`}</button>
          <button data-act="buy:${step}">${L`Купить ${fmt(step)}`}</button><button data-act="buy:${step * 10}">${L`Купить ${fmt(step * 10)}`}</button>
        </div>`;
    }
    case 'barracks':
    case 'garage': {
      let h = `<ul class="stats"><li>${L`Место для армии: +${armySpace(b.type, l)}`}</li><li>${L`Армия: ${armyUsed()} / ${armyCap()}`}</li></ul>`;
      if (b.queue.length) {
        const q = b.queue[0];
        h += `<div class="status">${L`Обучается: ${unitName(q.type)} (${Math.ceil(q.t)} с)${b.queue.length > 1 ? L`, ещё в очереди: ${b.queue.length - 1}` : ''}`}</div>`;
      }
      for (const type in UNITS) {
        const U = UNITS[type];
        if (U.from !== b.type) continue;
        const r = trainReason(b, type);
        h += `<div class="unit"><img class="px" src="${ui.unitIcons[type]}">
          <div class="ui">${L`<b>${unitName(type)}</b><small>$${fmt(unitCost(type))} · ${U.time} с · место ${U.space}</small>
          <small>здоровье ${fmt(U.hp * unitPower(type))} · урон ${fmt(U.dmg * unitPower(type))}${U.range > 20 ? L(' · стреляет') : ''}</small>`}</div>
          <button data-act="train:${type}" ${r ? 'disabled' : ''}>${r || L('Обучить')}</button></div>`;
      }
      h += `<button class="wide" data-act="warmap" ${warReason() ? 'disabled' : ''}>${L`Карта походов`}</button>`;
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
  g.fillText(L('2 мин'), c.width - 36, c.height - 4);
}
