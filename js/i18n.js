// Языки игры. Исходный текст в коде — русский, он же ключ перевода.
// L`Нужен дворец ${n} ур.` ищет в словаре строку «Нужен дворец {0} ур.» и подставляет числа.
// Словари лежат в js/i18n/en.js и js/i18n/tr.js. Нет перевода — показываем русский текст.

const LANGS = { ru: 'Русский', en: 'English', tr: 'Türkçe' };
const LOCALE = { ru: 'ru-RU', en: 'en-US', tr: 'tr-TR' };
const LANG_KEY = 'sheikh-lang';
const DICT = { ru: null, en: {}, tr: {} };   // наполняют файлы словарей
const missingTexts = new Set();              // чего не хватило в словаре (для проверки)

let lang = pickLang();
// запоминаем сразу: иначе после первого сохранения новичка приняли бы за старого игрока
try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* хранилище недоступно */ }

// Сохранённый выбор → старые игроки остаются на русском → язык браузера
function pickLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (LANGS[saved]) return saved;
    if (localStorage.getItem('sheikh-empire-save-v1')) return 'ru';
  } catch (e) { /* хранилище недоступно */ }
  const n = String(navigator.language || 'ru').slice(0, 2).toLowerCase();
  if (n === 'tr') return 'tr';
  return ['ru', 'be', 'uk', 'kk', 'ky', 'uz', 'tg'].includes(n) ? 'ru' : 'en';
}

const normKey = s => s.replace(/\s+/g, ' ').trim();

function L(str, ...vals) {
  const src = typeof str === 'string' ? str : str.map((s, i) => (i ? `{${i - 1}}` : '') + s).join('');
  let out = src;
  const key = normKey(src);
  if (lang !== 'ru' && key) {
    const t = DICT[lang][key];
    if (t == null) missingTexts.add(key);
    // пробелы по краям сохраняем: фраза может быть частью строки
    else out = src.match(/^\s*/)[0] + t + src.match(/\s*$/)[0];
  }
  return vals.length ? out.replace(/\{(\d+)\}/g, (m, i) => i < vals.length ? vals[i] : m) : out;
}

// Поля с текстом в таблицах данных (названия зданий, баз…) переводятся при каждом чтении
function localize(table, ...keys) {
  for (const o of Object.values(table)) for (const k of keys) {
    if (typeof o[k] !== 'string') continue;
    const src = o[k];
    Object.defineProperty(o, k, { get: () => L(src), enumerable: true, configurable: true });
  }
  return table;
}

// дробные числа: точка в английском, запятая в русском и турецком
const decimal = s => lang === 'en' ? String(s) : String(s).replace('.', ',');

// Готовая разметка страницы: data-i18n — содержимое, data-i18n-title — подсказка
function translatePage() {
  document.documentElement.lang = lang;
  document.title = L('Империя шейха');
  for (const el of document.querySelectorAll('[data-i18n]')) {
    if (el.i18nSrc == null) el.i18nSrc = el.innerHTML;
    el.innerHTML = L(el.i18nSrc);
  }
  for (const el of document.querySelectorAll('[data-i18n-title]')) {
    if (el.i18nTitle == null) el.i18nTitle = el.title;
    el.title = L(el.i18nTitle);
  }
}

function setLang(next) {
  if (!LANGS[next]) return;
  lang = next;
  try { localStorage.setItem(LANG_KEY, next); } catch (e) { /* хранилище недоступно */ }
  translatePage();
  renderLangMenu();
  speech.time = 0;
  $('toasts').innerHTML = '';
  renderHUD();
  refreshUI();
  renderTutorial();
  if (finale.active && finale.ended) showFinaleUI('end');
  renderMiniUI();
}

// Кнопка языка с выпадающим списком
function renderLangMenu() {
  $('langText').textContent = lang.toUpperCase();
  $('langMenu').innerHTML = Object.entries(LANGS).map(([k, name]) =>
    `<button data-lang="${k}" lang="${k}" class="${k === lang ? 'on' : ''}">${name}</button>`).join('');
}
function initLang() {
  const menu = $('langMenu'), btn = $('btnLang');
  const show = on => { menu.hidden = !on; btn.setAttribute('aria-expanded', on); };
  btn.addEventListener('click', () => { sfx('click'); show(menu.hidden); });
  menu.addEventListener('click', e => {
    const b = e.target.closest('[data-lang]');
    if (b) { setLang(b.dataset.lang); sfx('click'); show(false); }
  });
  addEventListener('pointerdown', e => { if (!e.target.closest('#langBox')) show(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') show(false); });
  translatePage();
  renderLangMenu();
}
