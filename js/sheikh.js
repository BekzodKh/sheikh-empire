// Шейх Бекзодулы: клик по герою — он говорит «Маллах!» и что-то на своём
// игровом языке (синтезированная тарабарщина), а сбоку открывается окно
// с пиксельным портретом и лором.

const SHEIKH_PORTRAIT = 'images/portrait/sheikh-bekzoduly.png';

// Реплики: первая строка показывается в облачке, голос — тарабарщина той же длины
const SHEIKH_LINES = [
  'Маллах! Шукран-шукран!',
  'Маллах! Хабиби, где нефть?',
  'Маллах! Баррель-марриль!',
  'Маллах... Йалла, работаем!',
  'Маллах! Бурум-барам, биржа!',
  'Маллах! Мой ус — мой закон.',
  'Маллах! Иншаллах, подорожает!',
  'Маллах! Кто трогал мои чётки?',
  'Маллах! Султан — шайтан!',
  'Маллах! Халяльные доллары!',
];

const speech = { text: '', time: 0, last: -1 };

function sheikhSpeak() {
  S.metSheikh = true;
  let i;
  do { i = Math.floor(Math.random() * SHEIKH_LINES.length); } while (i === speech.last && SHEIKH_LINES.length > 1);
  speech.last = i;
  speech.text = SHEIKH_LINES[i];
  speech.time = 2.8;
  sheikhVoice(speech.text);
  burst(player.x + HB.w / 2, player.y - 20, { n: 8, colors: ['#ffd84a', '#fff3a0'], speed: 25, up: 15, g: 20, life: 0.6 });
}

// ===== Голос: тарабарщина с «гласными» через форманты =====
const VOWELS = { // две форманты на гласную, Гц
  а: [800, 1200], о: [500, 900], у: [350, 700], и: [300, 2300], е: [500, 1900], ы: [350, 1500],
};

function syllable(c, t, dur, pitch, vowel, vol, bus) {
  const osc = c.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(pitch, t);
  osc.frequency.linearRampToValueAtTime(pitch * (0.85 + Math.random() * 0.3), t + dur);
  const [f1, f2] = VOWELS[vowel] || VOWELS.а;
  const out = c.createGain();
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  out.gain.setValueAtTime(vol, t + dur * 0.7);
  out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  for (const [f, q, g] of [[f1, 6, 1], [f2, 9, 0.5]]) {
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
    const gg = c.createGain(); gg.gain.value = g;
    osc.connect(bp); bp.connect(gg); gg.connect(out);
  }
  out.connect(bus);
  osc.start(t); osc.stop(t + dur + 0.05);
  voice.nodes.push(osc);
  // согласная в начале слога — короткий щелчок шума
  if (Math.random() < 0.7) noise(0.03, { filter: 'highpass', freq: 2500 + Math.random() * 2500, vol: vol * 0.6, delay: t - c.currentTime, bus });
}

// Текущая реплика: у каждой свой регулятор громкости, чтобы новую можно было
// пустить поверх, мгновенно заглушив и остановив старую
const voice = { bus: null, nodes: [] };

function stopVoice() {
  const c = sound.ctx;
  if (!c || !voice.bus) return;
  const old = voice.bus, now = c.currentTime;
  old.gain.cancelScheduledValues(now);
  old.gain.setValueAtTime(old.gain.value, now);
  old.gain.linearRampToValueAtTime(0, now + 0.04);   // короткое затухание без щелчка
  for (const n of voice.nodes) { try { n.stop(now + 0.05); } catch (e) {} }
  setTimeout(() => old.disconnect(), 120);
  voice.bus = null; voice.nodes = [];
}

function sheikhVoice(text) {
  if (!sound.ctx || !sound.on) return;
  const c = sound.ctx;
  stopVoice();
  const bus = c.createGain();
  bus.connect(sound.sfxBus);
  voice.bus = bus;
  let t = c.currentTime + 0.03;
  const base = 120 + Math.random() * 15;          // низкий мужской голос
  const vol = 0.55;
  // «Мал-лах!» — всегда первым словом, с восклицательной интонацией
  syllable(c, t, 0.14, base * 1.25, 'а', vol, bus); t += 0.15;
  syllable(c, t, 0.26, base * 1.05, 'а', vol, bus); t += 0.36;
  // дальше — тарабарщина по числу гласных в реплике
  const rest = text.replace(/^Маллах[!.]*\s*/, '').toLowerCase();
  const vowels = (rest.match(/[аоуиеыяюёэ]/g) || []).map(v => ({ я: 'а', ю: 'у', ё: 'о', э: 'е' }[v] || v));
  const question = rest.includes('?');
  vowels.forEach((v, i) => {
    const k = i / Math.max(1, vowels.length - 1);
    const contour = question ? 1 + k * 0.35 : 1.15 - k * 0.25;
    const dur = 0.07 + Math.random() * 0.07;
    syllable(c, t, dur, base * contour * (0.92 + Math.random() * 0.16), v, vol * 0.8, bus);
    t += dur + 0.015 + (Math.random() < 0.18 ? 0.09 : 0); // иногда пауза между «словами»
  });
}

function updateSpeech(dt) { if (speech.time > 0) speech.time -= dt; }

// Облачко с репликой над шейхом
function drawSpeech() {
  if (speech.time <= 0) return;
  const a = Math.min(1, speech.time / 0.3);
  ctx.globalAlpha = a;
  ctx.font = 'bold 8px monospace';
  const w = Math.ceil(ctx.measureText(speech.text).width) + 10, h = 13;
  const cx = player.x + HB.w / 2;
  let x = Math.round(cx - w / 2), y = Math.round(player.y - 40);
  x = Math.max(2, Math.min(W - w - 2, x)); y = Math.max(2, y);
  bctx = ctx;
  R(x - 1, y - 1, w + 2, h + 2, '#2a1e1a');
  R(x, y, w, h, '#fff8e6');
  // хвостик к голове
  const tx = Math.round(Math.max(x + 4, Math.min(x + w - 6, cx - 2)));
  R(tx, y + h, 4, 1, '#fff8e6'); R(tx + 1, y + h + 1, 2, 1, '#fff8e6'); R(tx + 1, y + h + 2, 1, 1, '#2a1e1a');
  R(tx - 1, y + h, 1, 1, '#2a1e1a'); R(tx + 4, y + h, 1, 1, '#2a1e1a'); R(tx, y + h + 1, 1, 1, '#2a1e1a'); R(tx + 3, y + h + 1, 1, 1, '#2a1e1a');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2a1e1a';
  ctx.fillText(speech.text, x + w / 2, y + 10);
  ctx.globalAlpha = 1;
}

// Попал ли клик по шейху
function heroHit(x, y) {
  const spr = HERO[player.dir][0];
  const sx = player.x + HB.w / 2 - spr.width / 2, sy = player.y + HB.h - spr.height + 1;
  return x >= sx - 2 && x < sx + spr.width + 2 && y >= sy - 2 && y < sy + spr.height + 2;
}

// Выделение шейха — золотая рамка под ногами
function drawHeroSelection(t) {
  if (ui.selected !== 'hero') return;
  const cx = player.x + HB.w / 2, cy = player.y + HB.h;
  const p = Math.sin(t * 6) > 0 ? 1 : 0;
  ctx.strokeStyle = '#ffd84a';
  ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(cx - 9 - p) + 0.5, Math.round(cy - 4 - p) + 0.5, 18 + p * 2, 7 + p * 2);
}

// ===== Окно шейха =====
function sheikhTitle() {
  const stars = Object.values(S.war.stars).reduce((a, s) => a + s, 0);
  if ((S.war.stars.capital || 0) >= 1) return 'Повелитель всех песков';
  if (palaceLvl() >= 3 || stars >= 9) return 'Нефтяной эмир';
  if (palaceLvl() >= 2 || stars >= 3) return 'Шейх караванных путей';
  return 'Шейх маленького оазиса';
}

function sheikhHTML() {
  const stars = Object.values(S.war.stars).reduce((a, s) => a + s, 0);
  return `<div class="sheikh-card">
      <div class="portrait"><img src="${SHEIKH_PORTRAIT}" alt="Портрет шейха Бекзодулы"></div>
      <h2>Шейх Бекзодулы</h2>
      <div class="sheikh-title">${sheikhTitle()}</div>
    </div>
    <ul class="stats">
      <li>Казна: <b>$${fmt(S.usd)}</b></li>
      <li>Продано нефти: ${fmt(S.stats.sold)} бар.</li>
      <li>Армия: ${armyUsed()} / ${armyCap()}</li>
      <li>Отбито набегов: ${S.war.defended}</li>
      <li>Звёзд в походах: ${stars} / ${TARGETS.length * 3}</li>
    </ul>
    <h3>Легенда</h3>
    <div class="lore">
      <p>Шейх Бекзодулы ибн Самарканди родился в караван-сарае на Великом шёлковом пути, под изразцами цвета ночного неба. Говорят, первым его словом было «Маллах!», а вторым — «почём баррель?».</p>
      <p>Ещё юношей он выменял верблюда на ржавую вышку, а вышку — на две новые. Так в песках появилась империя.</p>
      <p>В его чётках 33 бусины — по одной на каждую сделку, которую он не проиграл. Тонкие усы он подравнивает раз в год, в ночь полной луны, и только у лучшего цирюльника пустыни.</p>
      <p>Его заклятый враг — султан из Столицы, который называет нефть «чёрной водичкой». Бекзодулы поклялся взять столицу и устроить в тронном зале биржу.</p>
      <p class="motto">«Сначала биржа — потом всё остальное»</p>
    </div>
    <button class="green wide" data-act="talk">Поговорить</button>
    <button class="wide" data-act="close">Закрыть</button>`;
}

// ===== Ненавязчивая подсказка: «шейху есть что сказать» =====
// Пока игрок ни разу не кликнул по шейху, над ним мигает облачко с многоточием
// и иногда вспыхивают искры. Если долго не замечает — появляется стрелка.
const sheikhHint = { t: 0 };

function sheikhHintActive() {
  return !S.metSheikh && S.tutorial === -1 && game.mode === 'home' && !raid.active &&
    speech.time <= 0 && ui.selected !== 'hero';
}

function updateSheikhHint(dt) { if (sheikhHintActive()) sheikhHint.t += dt; }

function drawSheikhHint(t) {
  if (!sheikhHintActive()) return;
  bctx = ctx;
  const cx = Math.round(player.x + HB.w / 2);
  const head = Math.round(player.y + HB.h - 24);
  // облачко с бегущим многоточием
  const by = head - 11 + (Math.sin(t * 3) > 0 ? 0 : -1);
  R(cx - 7, by, 15, 9, '#2a1e1a');
  R(cx - 6, by + 1, 13, 7, '#fff8e6');
  R(cx - 2, by + 9, 3, 1, '#2a1e1a'); R(cx - 1, by + 10, 1, 1, '#2a1e1a');
  R(cx - 1, by + 8, 1, 1, '#fff8e6');
  const n = Math.floor(t * 2.5) % 4;
  for (let i = 0; i < 3; i++) R(cx - 4 + i * 4, by + 3, 2, 2, i < n ? '#2a1e1a' : '#d8c8a8');
  // редкие золотые искры вокруг шейха
  if (Math.random() < 0.04) {
    burst(cx + (Math.random() * 18 - 9), head + 4 + Math.random() * 16,
      { n: 1, colors: ['#ffd84a', '#fff3a0'], speed: 4, up: 10, g: -6, life: 0.8 });
  }
  // если подсказку долго не замечают — прыгающая стрелка
  if (sheikhHint.t > 25) {
    const ay = by - 11 + Math.round(Math.sin(t * 6) * 2);
    R(cx - 2, ay - 1, 5, 7, '#2a1e1a');
    for (let i = 0; i < 5; i++) R(cx - 5 + i, ay + 5 + i, 11 - 2 * i, 1, '#2a1e1a');
    R(cx - 1, ay, 3, 6, '#ffd84a');
    for (let i = 0; i < 4; i++) R(cx - 4 + i, ay + 5 + i, 9 - 2 * i, 1, '#ffd84a');
  }
}
