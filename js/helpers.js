// Помощники шейха: сборщик собирает нефть, брокер продаёт её, генерал водит армию
// в уже побеждённые базы. Уровни помощников бесконечные. Здесь же доход, пока игра закрыта.

const HELPERS = {
  collector: { name: 'Сборщик Юсуф', cost: 5000, g: 2.4,
    desc: 'Сам объезжает вышки и собирает нефть.',
    lock: () => palaceLvl() < 2 && 'Нужен дворец 2 ур.',
    effect: l => `раз в ${collectorGap(l)} с, добыча +${Math.round((l - 1) * 10)}%` },
  broker: { name: 'Брокер Карим', cost: 12000, g: 2.5,
    desc: 'Продаёт нефть, когда цена не ниже заданной или хранилища почти полны.',
    lock: () => bestLvl('exchange') < 2 && 'Нужна биржа 2 ур.',
    effect: l => `цена продажи +${Math.round((l - 1) * 5)}%` },
  general: { name: 'Генерал Фарух', cost: 45000, g: 2.6,
    desc: 'Каждые 3 минуты сам грабит лучшую из побеждённых баз. Армия при этом не гибнет.',
    lock: () => (palaceLvl() < 3 && 'Нужен дворец 3 ур.') || (!bestBeaten() && 'Сначала победи в походе'),
    effect: l => `привозит ${Math.round(generalShare(l) * 100)}% обычной добычи` },
};
const GENERAL_GAP = 180;
const OFFLINE_MAX = 8 * 3600;     // дольше 8 часов без хозяина никто не работает
const OFFLINE_SHARE = 0.4;        // брокер без присмотра успевает продать 40% добычи

function newHelpers() { return { collector: 0, broker: 0, general: 0, minPrice: 72, brokerOn: true, generalOn: true, cT: 0, gT: GENERAL_GAP }; }

function helperCost(k) { return nice(HELPERS[k].cost * Math.pow(HELPERS[k].g, S.helpers[k])); }
function helperReason(k) {
  if (!S.helpers[k]) { const l = HELPERS[k].lock(); if (l) return l; }
  return S.usd < helperCost(k) ? 'Мало $' : null;
}
function hireHelper(k) {
  const r = helperReason(k);
  if (r) { fail(r); return; }
  S.usd -= helperCost(k);
  S.helpers[k]++;
  sfx('ready');
  toast(S.helpers[k] === 1 ? `${HELPERS[k].name} принят на службу!` : `${HELPERS[k].name}: теперь ${S.helpers[k]} ур.`);
}

function collectorGap(l) { return Math.max(3, 14 - 2 * l); }
function collectorBonus() { return 1 + Math.max(0, S.helpers.collector - 1) * 0.1; }
function brokerBonus() { return 1 + Math.max(0, S.helpers.broker - 1) * 0.05; }
function generalShare(l) { return 0.6 + 0.1 * (l - 1); }

// самая богатая из побеждённых баз, с которой справится нынешняя армия
function bestBeaten() {
  let best = null;
  for (const t of TARGETS) if ((S.war.stars[t.id] || 0) >= 1 && (!best || t.loot.usd > best.loot.usd) && armyStrength() >= t.army * 0.7) best = t;
  return best;
}

function helpersTick(dt) {
  const h = S.helpers;
  if (h.collector) {
    h.cT -= dt;
    if (h.cT <= 0) {
      h.cT = collectorGap(h.collector);
      for (const b of S.buildings) if (b.type === 'derrick' && b.state !== 'building' && !b.broken && b.buffer >= 5 && oilCap() - S.oil >= 1) collect(b, true, true);
    }
  }
  if (h.broker && h.brokerOn && bestExchange() && S.oil >= 5) {
    const full = S.oil >= oilCap() * 0.9;
    if (full || (S.price >= h.minPrice && S.oil >= oilCap() * 0.15)) sellOil(Infinity, true);
  }
  if (h.general && h.generalOn && !raid.active) {
    h.gT -= dt;
    if (h.gT <= 0) {
      h.gT = GENERAL_GAP;
      const tg = bestBeaten();
      if (tg) {
        const k = REPEAT_LOOT * generalShare(h.general);
        const usd = Math.round(tg.loot.usd * k), oil = Math.min(Math.round(tg.loot.oil * k), Math.max(0, Math.floor(oilCap() - S.oil)));
        S.usd += usd; S.oil += oil;
        sfx('cash');
        toast(`🎖 ${HELPERS.general.name} вернулся: ${tg.name}, +$${fmt(usd)}${oil ? ` и ${fmt(oil)} бар.` : ''}`);
      }
    }
  }
}

// Что заработала империя, пока игра была закрыта
function offlineIncome(sec) {
  const t = Math.min(sec, OFFLINE_MAX);
  const usd0 = S.usd, oil0 = S.oil;
  let pumped = 0;
  for (const b of S.buildings) if (b.type === 'derrick' && b.state !== 'building' && !b.broken) pumped += derrickRate(b.lvl) * collectorBonus() * t;
  economyUpdate(t, true);                // стройка, обучение, бочки у вышек
  if (S.helpers.collector) {
    const space = Math.max(0, oilCap() - S.oil), stored = Math.min(space, pumped);
    S.oil += stored; S.stats.pumped += stored;
    if (S.helpers.broker && S.helpers.brokerOn && bestExchange()) {
      const sold = (pumped - stored) * OFFLINE_SHARE;
      S.usd += Math.floor(sold * 72 * priceBonus() * (1 - exchangeFee()));
      S.stats.sold += sold; S.stats.pumped += sold;
    }
  }
  return { sec, usd: Math.floor(S.usd - usd0), oil: Math.floor(S.oil - oil0),
    wells: Math.floor(S.buildings.reduce((n, b) => n + (b.type === 'derrick' ? b.buffer : 0), 0)) };
}

// ===== HTML =====
function helpersHTML() {
  const h = S.helpers;
  return `<h3>Помощники</h3>` + Object.entries(HELPERS).map(([k, H]) => {
    const l = h[k], r = helperReason(k), locked = !l && H.lock();
    let extra = '';
    if (l && k === 'broker') extra = `<div class="hrow"><button data-act="broker:-">−</button><span>продавать от <b>$${h.minPrice}</b></span><button data-act="broker:+">+</button>
      <button class="ghost" data-act="broker:t">${h.brokerOn ? 'Пауза' : 'Включить'}</button></div>`;
    if (l && k === 'general') extra = `<div class="hrow"><span>${h.generalOn ? `следующий поход через ${Math.max(1, Math.ceil(h.gT / 60))} мин` : 'отдыхает'}</span>
      <button class="ghost" data-act="general:t">${h.generalOn ? 'Пауза' : 'Включить'}</button></div>`;
    return `<div class="helper ${locked ? 'locked' : ''}"><img class="px" src="${ui.icons[k]}" alt="">
      <div class="ui"><b>${H.name}${l ? ` · ${l} ур.` : ''}</b><small>${l ? H.effect(l) : H.desc}</small>
      ${extra}
      ${locked ? `<small class="why">${locked}</small>` : `<button data-act="hire:${k}" ${r ? 'disabled' : ''}>${l ? 'Повысить' : 'Нанять'}: $${fmt(helperCost(k))}</button>`}</div></div>`;
  }).join('');
}

function offlineHTML() {
  const o = ui.offline;
  const h = Math.floor(o.sec / 3600), m = Math.round(o.sec % 3600 / 60);
  const tip = !S.helpers.collector ? 'Найми сборщика, и нефть будет попадать в хранилища без тебя.'
    : !S.helpers.broker ? 'Найми брокера, и он будет продавать нефть, пока тебя нет.' : 'Помощники работают без тебя до 8 часов подряд.';
  return `<div class="tmodal"><div class="tcard">
    <h2>С возвращением, шейх!</h2>
    <p>Тебя не было ${h ? h + ' ч ' : ''}${m} мин. За это время:</p>
    <ul class="stats">${o.usd > 0 ? `<li>Заработано: <b>$${fmt(o.usd)}</b></li>` : ''}${o.oil > 0 ? `<li>В хранилища добавилось: <b>${fmt(o.oil)} бар.</b></li>` : ''}
      <li>Ждёт у вышек: <b>${fmt(o.wells)} бар.</b></li></ul>
    <p class="tip">${tip}</p>
    <button class="wide" data-act="closeov">За работу</button></div></div>`;
}
