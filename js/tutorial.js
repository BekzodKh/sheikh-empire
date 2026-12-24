// Обучение: вступительные окна, затем шаги с подсказкой, стрелкой и подсветкой кнопки.
// S.tutorial — номер текущего шага, -1 — обучение пройдено или пропущено.

const icon = (name) => `<img class="px ti" src="${ui.icons[name]}" alt="">`;

const TUTORIAL = [
  {
    modal: true, title: 'Добро пожаловать, шейх!', btn: 'Далее',
    html: () => `<p>${L`Маллах! Я — шейх Бекзодулы. Под песками моих земель — нефть.
      Начнём с одной вышки и маленького дворца, а закончим империей, о которой заговорит весь мир.`}</p>
      <p>${L`Управление: <b>нажми на песок</b> (или <b>WASD</b>/<b>стрелки</b>) — шейх пойдёт туда,
      <b>нажми на здание</b> — управлять им.`}</p>`,
  },
  {
    modal: true, title: 'Как устроена игра', btn: 'Начать',
    html: () => `<div class="flow">
        <div>${L`${icon('oil')}<b>Вышки</b>`}<span>${L`качают нефть`}</span></div><i>→</i>
        <div>${L`${icon('chart')}<b>Биржа</b>`}<span>${L`меняет нефть на доллары`}</span></div><i>→</i>
        <div>${L`${icon('usd')}<b>Доллары</b>`}<span>${L`идут на стройку и армию`}</span></div>
      </div>
      <p>${L`Цена нефти всё время меняется: продавай дороже — богатей быстрее.
      Без биржи нефть не продать, поэтому первой строим именно её.`}</p>`,
  },
  {
    text: 'Построй нефтяную биржу: нажми на неё на панели снизу, затем кликни по песку.',
    hl: 'build:exchange', done: () => countType('exchange') > 0,
  },
  {
    text: 'Пока биржа строится, собери нефть: нажми на бочку над вышкой или подведи к ней шейха.',
    target: 'derrick', done: () => S.oil > 0,
  },
  {
    text: 'Когда биржа достроится, кликни по ней, чтобы открыть торги.',
    target: 'exchange',
    done: () => { const b = ui.selected != null && getB(ui.selected); return !!b && b.type === 'exchange' && b.state !== 'building'; },
  },
  {
    text: 'Нажми «Продать всё» на панели биржи — нефть превратится в доллары.',
    hl: 'sell:all', target: 'exchange', done: () => S.stats.sold > 0,
  },
  {
    modal: true, title: 'Основы освоены!', btn: 'Играть',
    html: () => `<ul>
        <li>${L`Ставь больше вышек и нефтехранилищ — так нефть копится быстрее.`}</li>
        <li>${L`Следи за ценой вверху экрана и новостями: продавай, когда нефть дорогая.`}</li>
        <li>${L`Улучшай дворец — он открывает новые здания и уровни.`}</li>
        <li>${L`Разбойники будут нападать и красть нефть — держи армию и строй сторожевые вышки.`}</li>
        <li>${L`Кнопка «Поход» отправляет армию грабить вражеские базы.`}</li>
        <li>${L`Задания в панели «Империя шейха» дают награды в долларах.`}</li>
      </ul>`,
  },
];

localize(TUTORIAL, 'title', 'btn', 'text');
const GUIDED = TUTORIAL.filter(s => !s.modal);
let tutLast = '';
let tutVoiced = null;

function tutStep() { return S.tutorial >= 0 ? TUTORIAL[S.tutorial] : null; }

function tutGo(next) {
  S.tutorial = next >= TUTORIAL.length ? -1 : next;
  renderTutorial();
  renderPanel(true);
  renderBuildBar(true);
}

function tutorialUpdate() {
  const st = tutStep();
  if (st && !st.modal && st.done()) tutGo(S.tutorial + 1);
  else renderTutorial();
}

function renderTutorial() {
  const st = tutStep();
  let html = '';
  if (st && st.modal) {
    html = `<div class="tmodal"><div class="tcard narr">
      <div class="narr-box"><canvas class="narrator" width="120" height="132"></canvas><div class="narr-name">${L`Шейх Бекзодулы`}</div></div>
      <div class="narr-text"><h2>${st.title}</h2>${st.html()}
      <div class="tbtns"><button data-tut="next">${st.btn}</button>
      ${S.tutorial < TUTORIAL.length - 1 ? `<button class="ghost" data-tut="skip">${L`Пропустить обучение`}</button>` : ''}</div></div>
    </div></div>`;
  } else if (st) {
    html = `<div class="tbar"><canvas class="narrator mini" width="60" height="45" data-crop="30"></canvas>${L`<b>Шаг ${GUIDED.indexOf(st) + 1} из ${GUIDED.length}</b>`}
      <span>${st.text}</span><button class="ghost small" data-tut="skip">${L`Пропустить`}</button></div>`;
  }
  if (html !== tutLast) { $('tutorial').innerHTML = html; tutLast = html; }
  // на каждом новом шаге шейх «говорит» — двигает ртом и бормочет
  if (st && tutVoiced !== S.tutorial) { tutVoiced = S.tutorial; narrSay(L('Маллах! ') + (st.title || st.text)); }
  tutHighlight();
}

// Пульсирующая рамка на нужной кнопке
function tutHighlight() {
  const st = tutStep();
  const want = st && st.hl ? document.querySelector(`[data-act="${st.hl}"]`) : null;
  document.querySelectorAll('.hl').forEach(el => { if (el !== want) el.classList.remove('hl'); });
  if (want) want.classList.add('hl');
}

// Прыгающая стрелка над нужным зданием
function drawTutorialArrow(t) {
  const st = tutStep();
  if (!st || !st.target) return;
  const b = S.buildings.find(x => x.type === st.target);
  if (!b) return;
  const T = BUILDINGS[b.type];
  const cx = Math.round((b.x + T.w / 2) * TILE);
  const y = b.y * TILE - (b.type === 'derrick' ? 30 : 20) + Math.round(Math.sin(t * 6) * 2);
  bctx = ctx;
  R(cx - 2, y - 1, 5, 7, '#2a1e1a');
  for (let i = 0; i < 5; i++) R(cx - 5 + i, y + 5 + i, 11 - 2 * i, 1, '#2a1e1a');
  R(cx - 1, y, 3, 6, '#ffd84a');
  for (let i = 0; i < 4; i++) R(cx - 4 + i, y + 5 + i, 9 - 2 * i, 1, '#ffd84a');
}

function initTutorial() {
  $('tutorial').addEventListener('pointerdown', e => {
    const el = e.target.closest('[data-tut]');
    if (!el) return;
    e.preventDefault();
    tutGo(el.dataset.tut === 'skip' ? -1 : S.tutorial + 1);
  });
  renderTutorial();
}
