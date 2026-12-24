// Заморская держава: Соединённые Штаны Гамбургерии. Просыпаются, когда шейх накачал
// много нефти. Дальше приходят случайные события с выбором, десанты и базы на карте походов.

const FOREIGN = { name: 'Соединённые Штаны Гамбургерии', short: 'Гамбургерия', boss: 'генерал Котлетсон' };
const FOREIGN_OIL = 3000;            // столько баррелей надо накачать, чтобы они заметили
const FOREIGN_GAP = [240, 420];      // пауза между событиями, секунд
const PEACE_TIME = 600;

function newForeign() { return { seen: false, next: 60, peace: 0, last: '', landing: 0 }; }

// Дань зависит от богатства, но не меньше разумной суммы для уровня империи
function tribute(k) { return nice(Math.min(S.usd, Math.max(S.usd * k, 2000 * costScale()))); }
function payTribute() { S.usd = Math.max(0, S.usd - ui.pay); }

// Событие: text — что говорит генерал, a и b — два варианта ответа
const FOREIGN_EVENTS = {
  hello: {
    pay: 0.15, title: 'Нас заметили из-за океана',
    text: () => L`«Хеллоу! Мы — ${FOREIGN.name}. Наш спутник увидел у вас слишком много нефти. Это тревожит нашу демократию и наши грузовики».`,
    a: { label: () => L`Подарить на дружбу $${fmt(ui.pay)}`, hint: 'Мир на 10 минут', run() { payTribute(); S.foreign.peace = PEACE_TIME; toast(L('Дружба куплена. Чек не выдали.')); } },
    b: { label: () => L('Нефть наша!'), hint: 'Скоро высадится десант', run() { landing(45); } },
  },
  deal: {
    title: 'Выгодный контракт',
    text: () => L('«Мы купим вашу нефть дороже рынка! Мелкий шрифт читать не надо, он про то, где мы поставим базу».'),
    a: { label: () => L('Подписать'), hint: 'Цена нефти ×1,5 на 2 минуты, потом десант', run() { setBoost('price', 1.5, 120); landing(150); toast(L('Контракт подписан: нефть дороже в полтора раза!')); } },
    b: { label: () => L('Отказаться'), hint: 'Ничего не случится', run() { toast(L('Генерал обиделся и съел контракт.')); } },
  },
  sanctions: {
    pay: 0.08, title: 'Санкции!',
    text: () => L('«Вы продаёте нефть без нашего кетчупа. Это нарушение. Вводим санкции, пока не извинитесь деньгами».'),
    a: { label: () => L`Извиниться за $${fmt(ui.pay)}`, hint: 'Санкций не будет', run() { payTribute(); toast(L('Извинения приняты и пересчитаны.')); } },
    b: { label: () => L('Терпеть'), hint: 'Цена нефти −30% на 2 минуты', run() { setBoost('price', 0.7, 120); toast(L('Санкции: нефть дешевле на 30%.')); } },
  },
  defector: {
    pay: 0.06, title: 'Перебежчик',
    text: () => L('Ночью в дворец постучал инженер из Гамбургерии. Он устал от фастфуда и предлагает чертежи новых насосов в обмен на плов и гонорар.'),
    a: { label: () => L`Нанять за $${fmt(ui.pay)}`, hint: 'Добыча ×2 на 3 минуты', run() { payTribute(); setBoost('rate', 2, 180); toast(L('Инженер разогнал насосы: добыча ×2!')); } },
    b: { label: () => L('Накормить и отпустить'), hint: 'Мир на 3 минуты', run() { S.foreign.peace = Math.max(S.foreign.peace, 180); toast(L('Инженер рассказал дома, какой у шейха плов. Они задумались.')); } },
  },
  ultimatum: {
    pay: 0.12, title: 'Ультиматум',
    text: () => L('«Наши солдаты уже везут вам свободу. Она тяжёлая, поэтому на танках. Но можно договориться».'),
    a: { label: () => L`Заплатить $${fmt(ui.pay)}`, hint: 'Мир на 10 минут', run() { payTribute(); S.foreign.peace = PEACE_TIME; toast(L('Танки развернулись. До следующего раза.')); } },
    b: { label: () => L('Встретить как следует'), hint: 'Десант, но награда за врагов выше', run() { landing(20); } },
  },
};

localize([FOREIGN], 'name', 'short');
localize(FOREIGN_EVENTS, 'title');
for (const ev of Object.values(FOREIGN_EVENTS)) localize([ev.a, ev.b], 'hint');

function landing(t) { S.foreign.landing = t; toast(L`⚠ ${FOREIGN.short} готовит десант: примерно ${t} с`); }

function foreignTick(dt) {
  const f = S.foreign;
  for (const k in S.boosts) if (S.boosts[k].t > 0) S.boosts[k].t -= dt;
  if (f.peace > 0) f.peace -= dt;
  if (S.tutorial !== -1) return;
  // обещанный десант приходит, когда на базе спокойно
  if (f.landing > 0 && game.mode === 'home' && !raid.active) {
    f.landing -= dt;
    if (f.landing <= 0) { f.landing = 0; startRaid('burger'); }
  }
  if (S.era < 1 || S.stats.pumped < FOREIGN_OIL) return;
  if (game.mode !== 'home' || raid.active || ui.overlay || ui.buildType || f.landing > 0) return;
  if (!f.seen) { f.seen = true; f.next = nextForeign(); ensureTargets(); openForeign('hello'); return; }
  f.next -= dt;
  if (f.next > 0) return;
  f.next = nextForeign();
  const pool = Object.keys(FOREIGN_EVENTS).filter(k => k !== 'hello' && k !== f.last && !(f.peace > 0 && (k === 'ultimatum' || k === 'sanctions')));   // в мирное время не угрожают
  openForeign(pool[Math.floor(Math.random() * pool.length)]);
}
function nextForeign() { return FOREIGN_GAP[0] + Math.random() * (FOREIGN_GAP[1] - FOREIGN_GAP[0]); }

function openForeign(id) {
  S.foreign.last = id;
  ui.event = id;
  ui.pay = FOREIGN_EVENTS[id].pay ? tribute(FOREIGN_EVENTS[id].pay) : 0;
  ui.overlay = 'event';
  sfx('horn');
  refreshUI();
}
function answerForeign(which) {
  const ev = FOREIGN_EVENTS[ui.event];
  ui.overlay = null; ui.event = null;
  if (ev) ev[which].run();
}

function eventHTML() {
  const ev = FOREIGN_EVENTS[ui.event];
  if (!ev) return '';
  const btn = w => `<button class="wide ${w === 'b' ? 'ghost' : ''}" data-act="answer:${w}">${ev[w].label()}<small>${ev[w].hint}</small></button>`;
  return `<div class="tmodal"><div class="tcard scene-card">
    <canvas class="px scene" data-scene="${ui.event === 'defector' ? 'defector' : 'burger'}" width="200" height="90"></canvas>
    <h2>${ev.title}</h2><p>${ev.text()}</p>
    <div class="answers">${btn('a')}${btn('b')}</div></div></div>`;
}

// Строка в боковой панели
function foreignStatus() {
  const f = S.foreign;
  if (!f.seen) return '';
  const p = S.boosts.price, r = S.boosts.rate, li = [];
  li.push(f.landing > 0 ? L`${FOREIGN.short}: десант через ${Math.ceil(f.landing)} с` : f.peace > 0 ? L`${FOREIGN.short}: мир ещё ${Math.ceil(f.peace / 60)} мин` : L`${FOREIGN.short}: следит за нефтью`);
  if (p && p.t > 0) li.push(L`Цена нефти ×${decimal(p.k)}: ещё ${Math.ceil(p.t)} с`);
  if (r && r.t > 0) li.push(L`Добыча ×${r.k}: ещё ${Math.ceil(r.t)} с`);
  return li.map(x => `<li>${x}</li>`).join('');
}
