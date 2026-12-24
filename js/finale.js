// Финал: минутный мюзикл «Песня шейха».
// Включается, когда выполнены все задания (или кнопкой предпросмотра).
// Песня — записанный трек audio/finale-song.mp3 с настоящим вокалом
// (сгенерирован ИИ на наши слова). Если файл не загрузится, играет
// запасной вариант, синтезированный Web Audio в ладу хиджаз.
// Слова идут субтитрами-караоке по таймингам из распознавания трека.
// Сцены: рассвет → шейх поёт у дворца → золотой город → армия до горизонта
// → припев с нефтяными фонтанами → общий план империи → «Маллах!».

const BEAT = 0.6, BAR = BEAT * 4;          // 100 ударов в минуту
const SONG_BARS = 25, SONG_LEN = SONG_BARS * BAR; // 60 секунд

const finale = {
  active: false, t: 0, t0: 0, bus: null, ended: false, preview: false,
  notes: [], lines: [], rockets: [], delay: 0, flash: 0, savedMusic: 0,
  src: null, loading: false, run: 0,
};

// ===== Записанная песня =====
const SONG_URL = 'audio/finale-song.mp3';
let songBuf = null, songLoad = null;
function loadSong(c) {
  if (songBuf) return Promise.resolve(songBuf);
  if (!songLoad) songLoad = fetch(SONG_URL)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(b => new Promise((ok, no) => c.decodeAudioData(b, ok, no)))
    .then(b => (songBuf = b))
    .catch(e => { songLoad = null; throw e; });
  return songLoad;
}

// Когда в треке поётся каждая строка (секунды от начала, по распознаванию)
const SONG_LINES = [
  [4.3, 9.9, 'А-а-а…', true],
  [10.0, 14.4, 'Маллах! Над песками встаёт мой рассвет'],
  [15.4, 19.3, 'Нефть — моя песня, и ей края нет'],
  [20.2, 23.8, 'Дворцы до небес в золотом огне'],
  [25.0, 28.7, 'Весь этот мир улыбается мне'],
  [29.2, 33.5, 'Мои воины встали до края земли'],
  [34.3, 38.1, 'Танки и джипы пылят вдали!'],
  [39.2, 43.1, 'О-о-о, шейх Бекзодулы!'],
  [43.6, 48.2, 'Баррель за баррелем — к звёздам взлетим!'],
  [48.8, 52.7, 'О-о-о, шейх Бекзодулы!'],
  [53.2, 57.4, 'Сначала биржа — потом весь мир!'],
  [57.4, 58.3, 'Маллах!'],
];
// Ноты для анимации рта и караоке-разметка под записанный трек
function buildRecordedVocal() {
  const notes = [], lines = [];
  for (const [a, b, text, intro] of SONG_LINES) {
    if (intro) {
      notes.push({ t: a, dur: b - a, v: 'a' });
      lines.push({ text, t0: a, t1: b, marks: [], intro: true });
      continue;
    }
    const sy = syllables(text), n = sy.length, step = (b - a) / n;
    const line = { text, t0: a, t1: b, marks: [] };
    sy.forEach((s, i) => {
      const t = a + i * step;
      notes.push({ t, dur: step * 0.85, v: s.v });
      line.marks.push({ t, end: s.end });
    });
    lines.push(line);
  }
  return { notes, lines };
}

// ===== Лад и аккорды =====
const HZ_STEPS = [0, 1, 4, 5, 7, 8, 10];                       // хиджаз от ре
const semi = d => 12 * Math.floor(d / 7) + HZ_STEPS[((d % 7) + 7) % 7];
const hz = s => 293.66 * Math.pow(2, s / 12);                   // s полутонов от ре первой октавы
const CH = { D: [0, 4, 7], Gm: [5, 8, 12], Eb: [1, 5, 8], Cm: [-2, 1, 5] };
const PROG = ['D', 'D', 'Eb', 'D',                    // вступление
  'D', 'D', 'Gm', 'Gm', 'Eb', 'Eb', 'D', 'D',          // куплет
  'Gm', 'Gm', 'Eb', 'D',                               // армия
  'D', 'Gm', 'Eb', 'D', 'D', 'Gm', 'Cm', 'D',          // припев
  'D'];                                                // финальный аккорд

// ===== Слова (свои) и контуры мелодии в ступенях лада =====
const LYRICS = [
  { bar: 5,  text: 'Маллах! Над песками встаёт мой рассвет', c: [7, 7, 5, 4, 4, 3, 4, 5, 4, 3, 2, 1, 0] },
  { bar: 7,  text: 'Нефть — моя песня, и ей края нет',       c: [4, 5, 4, 3, 2, 3, 4, 3, 2, 1, 0] },
  { bar: 9,  text: 'Дворцы до небес в золотом огне',         c: [7, 8, 7, 5, 4, 5, 7, 5, 4] },
  { bar: 11, text: 'Весь этот мир улыбается мне',            c: [4, 5, 4, 3, 2, 1, 2, 1, 0] },
  { bar: 13, text: 'Мои воины встали до края земли',         c: [4, 4, 5, 7, 7, 5, 4, 5, 7, 8, 7] },
  { bar: 15, text: 'Танки и джипы пылят вдали',              c: [7, 8, 9, 8, 7, 5, 4, 5, 4] },
  { bar: 17, text: 'О-о-о, шейх Бекзодулы!',                 c: [7, 9, 10, 9, 7, 8, 7, 5] },
  { bar: 19, text: 'Баррель за баррелем — к звёздам взлетим!', c: [7, 7, 8, 9, 8, 7, 5, 7, 8, 7, 5, 4, 3] },
  { bar: 21, text: 'О-о-о, шейх Бекзодулы!',                 c: [7, 9, 10, 9, 7, 8, 7, 5] },
  { bar: 23, text: 'Сначала биржа — потом весь мир!',        c: [9, 8, 7, 8, 7, 5, 4, 3, 2, 1, 0] },
  { bar: 25, text: 'Маллах!',                                 c: [7, 11], shout: true },
];

const SING_VOWELS = { а: 'a', я: 'a', о: 'o', ё: 'o', у: 'u', ю: 'u', э: 'e', е: 'e', и: 'i', ы: 'i' };
const FORMANTS = { a: [730, 1090, 2440], o: [570, 840, 2410], u: [320, 870, 2240], e: [530, 1840, 2480], i: [390, 1990, 2550] };
const SIBILANT = /[сшщжзчцфх]/i;

// Разбить строку на слоги: гласная + согласные перед ней
function syllables(text) {
  const out = []; let cons = '';
  [...text].forEach((ch, i) => {
    const v = SING_VOWELS[ch.toLowerCase()];
    if (v) { out.push({ v, cons, end: i + 1 }); cons = ''; }
    else if (/[а-яё]/i.test(ch)) cons += ch;
  });
  return out;
}

// Ноты партии вокала: время в секундах от начала песни
function buildVocal() {
  const notes = [], lines = [];
  // вступительный вокализ «А-а-а…»
  const wail = [[4, 1.5], [5, 0.5], [4, 1], [3, 1], [4, 2], [2, 0.75], [1, 0.75], [0, 2.5]];
  let t = BAR * 1 + BEAT;
  wail.forEach(([d, b]) => { notes.push({ t, dur: b * BEAT * 0.97, s: semi(d) - 12, v: 'a', cons: '' }); t += b * BEAT; });
  lines.push({ text: 'А-а-а…', t0: BAR + BEAT, t1: t, marks: wail.map((_, i) => ({ t: 0, end: 1 })), intro: true });

  for (const L of LYRICS) {
    const sy = syllables(L.text), n = sy.length;
    const start = (L.bar - 1) * BAR;
    const span = L.shout ? 1.5 : 5.5;
    const line = { text: L.text, t0: start, t1: 0, marks: [] };
    sy.forEach((s, i) => {
      const beat = n === 1 ? 0 : Math.round(i * span / (n - 1) * 4) / 4;
      const last = i === n - 1;
      const next = last ? (L.shout ? 3.5 : 7.6) : Math.round((i + 1) * span / (n - 1) * 4) / 4;
      const deg = L.c[Math.round(i * (L.c.length - 1) / Math.max(1, n - 1))];
      const nt = { t: start + beat * BEAT, dur: Math.max(0.12, (next - beat) * BEAT * 0.9), s: semi(deg) - 12, v: s.v, cons: s.cons, shout: L.shout };
      notes.push(nt);
      line.marks.push({ t: nt.t, end: s.end });
      line.t1 = nt.t + nt.dur;
    });
    lines.push(line);
  }
  return { notes, lines };
}

// ===== Синтез =====
function voiceOsc(c, type, f, t, dur, vol, out, o = {}) {
  const osc = c.createOscillator(), g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t);
  if (o.detune) osc.detune.setValueAtTime(o.detune, t);
  if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t + dur);
  const a = o.attack || 0.01, r = Math.min(o.release || 0.15, dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + a);
  if (o.decay) g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol * o.decay), t + a + (o.decayT || 0.2));
  g.gain.setValueAtTime(o.decay ? Math.max(0.0001, vol * o.decay) : vol, Math.max(t + a, t + dur - r));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = osc;
  if (o.lp) {
    const f2 = c.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.setValueAtTime(o.lp, t); f2.Q.value = o.q || 0.7;
    if (o.lpTo) f2.frequency.exponentialRampToValueAtTime(o.lpTo, t + dur);
    osc.connect(f2); node = f2;
  }
  node.connect(g); g.connect(out);
  osc.start(t); osc.stop(t + dur + 0.05);
}

function noiseHit(c, t, dur, vol, out, o = {}) {
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = sound.noiseBuf;
  f.type = o.type || 'lowpass'; f.frequency.setValueAtTime(o.f || 1000, t);
  if (o.fTo) f.frequency.exponentialRampToValueAtTime(o.fTo, t + dur);
  if (o.q) f.Q.value = o.q;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + (o.attack || 0.003));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(out);
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
}

function boom(c, t, vol, out) {
  voiceOsc(c, 'sine', 120, t, 0.9, vol, out, { slide: 38, attack: 0.005, release: 0.6 });
  noiseHit(c, t, 0.5, vol * 0.4, out, { f: 400, fTo: 80 });
}

// Поющий голос шейха: пила с вибрато через три полосовых фильтра-форманты
function singNote(c, n, t0, out, prevHz) {
  const t = t0 + n.t, f = hz(n.s), dur = n.dur;
  const osc = c.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(prevHz || f, t);
  osc.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.07, dur * 0.4));
  if (n.shout) osc.frequency.exponentialRampToValueAtTime(f * 0.75, t + dur);
  // вибрато нарастает на длинных нотах
  const lfo = c.createOscillator(), lg = c.createGain();
  lfo.frequency.value = 5.4;
  lg.gain.setValueAtTime(0, t);
  lg.gain.linearRampToValueAtTime(f * 0.022, t + Math.min(0.35, dur * 0.6));
  lfo.connect(lg); lg.connect(osc.frequency);
  const env = c.createGain();
  const vol = n.shout ? 0.5 : 0.32;
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(vol, t + 0.035);
  env.gain.setValueAtTime(vol, Math.max(t + 0.04, t + dur - 0.09));
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  FORMANTS[n.v].forEach((ff, i) => {
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = ff; bp.Q.value = [5, 7, 9][i];
    const g = c.createGain(); g.gain.value = [1.6, 0.9, 0.45][i];
    osc.connect(bp); bp.connect(g); g.connect(env);
  });
  env.connect(out);
  osc.start(t); osc.stop(t + dur + 0.05); lfo.start(t); lfo.stop(t + dur + 0.05);
  // согласная перед слогом: шипящая или короткий щелчок
  if (n.cons) {
    const sib = SIBILANT.test(n.cons);
    noiseHit(c, Math.max(t0, t - 0.035), sib ? 0.07 : 0.03, sib ? 0.07 : 0.05, out, sib ? { type: 'highpass', f: 3500 } : { type: 'bandpass', f: 1600, q: 1 });
  }
  return f;
}

function scheduleSong(c, out, t0) {
  // общий «зал»: короткое эхо на вокал и струнные
  const wet = c.createGain(); wet.gain.value = 0.28;
  const dl = c.createDelay(1); dl.delayTime.value = BEAT * 0.75;
  const fb = c.createGain(); fb.gain.value = 0.3;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
  wet.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(out);
  const vox = c.createGain(); vox.gain.value = 1; vox.connect(out); vox.connect(wet);
  const strings = c.createGain(); strings.gain.value = 1; strings.connect(out); strings.connect(wet);

  // дрон: низкое ре и квинта на всю песню
  voiceOsc(c, 'sine', hz(-24), t0, SONG_LEN + 1.5, 0.09, out, { attack: 2, release: 1.5 });
  voiceOsc(c, 'triangle', hz(-17), t0 + BAR, SONG_LEN - BAR + 1.5, 0.035, out, { attack: 3, release: 1.5 });
  // ветер во вступлении
  noiseHit(c, t0, BAR * 4, 0.05, out, { type: 'bandpass', f: 500, fTo: 1400, q: 0.8, attack: 2 });

  for (let bar = 0; bar < SONG_BARS; bar++) {
    const tb = t0 + bar * BAR, ch = CH[PROG[bar]];
    const intro = bar < 4, verse = bar >= 4 && bar < 12, army = bar >= 12 && bar < 16, chorus = bar >= 16 && bar < 24, end = bar === 24;

    // струнные: аккорд на весь такт
    const padVol = intro ? 0.022 : verse ? 0.018 : army ? 0.03 : chorus ? 0.04 : 0.05;
    ch.forEach(s => {
      voiceOsc(c, 'sawtooth', hz(s - 12), tb, BAR * (end ? 1.6 : 1.02), padVol, strings, { attack: 0.5, release: 0.6, lp: chorus || end ? 2200 : 1200, detune: -7 });
      voiceOsc(c, 'sawtooth', hz(s - 12), tb, BAR * (end ? 1.6 : 1.02), padVol, strings, { attack: 0.5, release: 0.6, lp: chorus || end ? 2200 : 1200, detune: 7 });
    });

    // уд: арпеджио восьмыми во вступлении и куплете
    if (intro || verse) {
      const arp = [0, 1, 2, 1, 0, 2, 1, 2];
      for (let i = 0; i < 8; i++) {
        if (intro && bar === 0 && i < 4) continue;
        const s = ch[arp[i]] + (i % 4 === 3 ? 12 : 0);
        voiceOsc(c, 'triangle', hz(s), tb + i * BEAT / 2, 0.32, 0.07, out, { attack: 0.004, decay: 0.25, decayT: 0.08, release: 0.2 });
        voiceOsc(c, 'square', hz(s), tb + i * BEAT / 2, 0.12, 0.012, out, { attack: 0.002, release: 0.1, lp: 2500 });
      }
    }

    // дарбука и бас — с куплета
    if (!intro && !end) {
      const pat = ['D', 'T', '', 'T', 'D', '', 'T', ''];
      pat.forEach((p, i) => {
        const t = tb + i * BEAT / 2;
        if (p === 'D') noiseHit(c, t, 0.18, 0.5, out, { f: 190 });
        if (p === 'T') noiseHit(c, t, 0.06, 0.16, out, { type: 'highpass', f: 2600 });
      });
      if (chorus) for (let i = 0; i < 16; i++) noiseHit(c, tb + i * BEAT / 4, 0.04, i % 2 ? 0.035 : 0.06, out, { type: 'highpass', f: 6000 });
      [[0, 0.9], [1.5, 0.45], [2, 0.9], [3, 0.8]].forEach(([b, len]) => {
        voiceOsc(c, 'triangle', hz(ch[0] - 24), tb + b * BEAT, len * BEAT, 0.2, out, { attack: 0.01, release: 0.15 });
      });
    }

    // армия: барабаны-«бум» и медные удары
    if (army) {
      [0, 2].forEach(b => boom(c, tb + b * BEAT, 0.55, out));
      [0, 1.5, 3.5].forEach(b => ch.forEach(s =>
        voiceOsc(c, 'sawtooth', hz(s), tb + b * BEAT, 0.42, 0.05, out, { attack: 0.02, release: 0.25, lp: 700, lpTo: 2600 })));
    }
    // тарелка и удар в начале припева и его второй половины
    if (bar === 16 || bar === 20 || end) { boom(c, tb, 0.7, out); noiseHit(c, tb, 2.2, 0.14, out, { type: 'highpass', f: 5000, attack: 0.002 }); }
    // нарастание перед армией и припевом
    if (bar === 11 || bar === 15) noiseHit(c, tb + BEAT * 2, BEAT * 2, 0.12, out, { type: 'bandpass', f: 400, fTo: 6000, q: 1.2, attack: BEAT * 1.8 });
  }

  // вокал
  let prev = 0;
  finale.notes.forEach(n => { prev = singNote(c, n, t0, vox, prev); });
}

// ===== Запуск и остановка =====
function startFinale(preview) {
  if (game.paused) togglePause(false);
  audioInit();
  finale.active = true; finale.ended = false; finale.preview = !!preview;
  finale.t = 0; finale.rockets = []; finale.flash = 0;
  const v = buildRecordedVocal(); finale.notes = v.notes; finale.lines = v.lines;
  if (!preview) S.finaleSeen = true;
  if (game.paused) togglePause(false);
  ui.buildType = null; ui.selected = null; stopWalk && stopWalk();
  particles.length = 0;
  document.body.classList.add('finale');
  showFinaleUI('play');
  const c = sound.ctx;
  if (c) {
    if (c.state === 'suspended') c.resume().catch(() => {});
    finale.savedMusic = sound.musicBus.gain.value;
    sound.musicBus.gain.setTargetAtTime(0, c.currentTime, 0.3);   // фоновая музыка игры уходит
    finale.bus = c.createGain();
    finale.bus.gain.value = (sound.music || sound.on) ? 0.85 : 0;
    finale.bus.connect(sound.master);
    const run = ++finale.run, bus = finale.bus;
    finale.loading = true;
    const go = buf => {
      if (run !== finale.run || !finale.active) return;   // финал уже закрыт или перезапущен
      finale.loading = false;
      finale.t0 = c.currentTime + 0.1;
      if (buf) {
        const src = c.createBufferSource();
        src.buffer = buf; src.connect(bus); src.start(finale.t0);
        finale.src = src;
      } else {
        // запасной вариант: синтезированная песня
        const sv = buildVocal(); finale.notes = sv.notes; finale.lines = sv.lines;
        scheduleSong(c, bus, finale.t0);
      }
    };
    const timer = setTimeout(() => go(null), 8000);
    loadSong(c).then(b => { clearTimeout(timer); go(b); }, () => { clearTimeout(timer); go(null); });
  }
  renderPanel(true); renderBuildBar(true);
}

function stopFinaleSound() {
  const c = sound.ctx;
  if (c && finale.bus) {
    const b = finale.bus, src = finale.src;
    b.gain.setTargetAtTime(0, c.currentTime, 0.08);
    if (src) setTimeout(() => { try { src.stop(); } catch (e) {} }, 500);
    finale.src = null; finale.run++;
    setTimeout(() => b.disconnect(), 600);
    finale.bus = null;
  }
}

function closeFinale() {
  stopFinaleSound();
  finale.active = false;
  particles.length = 0;
  document.body.classList.remove('finale');
  showFinaleUI(null);
  const c = sound.ctx;
  if (c) sound.musicBus.gain.setTargetAtTime(sound.music ? 0.5 : 0, c.currentTime, 0.5);
  last = performance.now();
  renderPanel(true); renderBuildBar(true);
}

function showFinaleUI(mode) {
  const box = document.getElementById('finaleUI');
  if (!mode) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  if (mode === 'play') {
    box.innerHTML = `<button class="ghost finale-skip" data-fin="skip">${L`Пропустить ✕`}</button>`;
  } else {
    box.innerHTML = `<div class="finale-card">
      <h2>${L`Империя построена!`}</h2>
      <p>${L`Шейх Бекзодулы взял столицу, а пустыня поёт его песню. Маллах!`}</p>
      <div class="tbtns">
        <button class="green" data-fin="again">${L`↻ Ещё раз`}</button>
        <button data-fin="skip">${finale.preview ? L('Вернуться в игру') : L('Продолжить править')}</button>
      </div></div>`;
  }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-fin]');
  if (!b) return;
  if (b.dataset.fin === 'skip') closeFinale();
  if (b.dataset.fin === 'again') { stopFinaleSound(); startFinale(finale.preview); }
});

// Все задания выполнены?
const allGoalsDone = () => S.goals.length >= GOALS.length && GOALS.every((g, i) => S.goals[i]);
// Кнопка «Смотреть финал» открывается только тем, кто прошёл все задания
const finaleUnlocked = () => !!S.finaleSeen || allGoalsDone();

// Все задания выполнены — через пару секунд начинается песня (один раз за игру)
function checkFinale() {
  if (S.finaleSeen || game.mode !== 'home' || ui.overlay) { finale.delay = 0; return; }
  if (!allGoalsDone()) return;
  finale.delay += 1 / 60;
  if (finale.delay > 2.5) { finale.delay = 0; startFinale(false); }
}

function finaleUpdate(dt) {
  const c = sound.ctx;
  // время берём из аудио, чтобы картинка шла ровно в такт музыке
  if (finale.loading) finale.t = 0;
  else if (c && finale.bus && c.state === 'running') finale.t = Math.max(0, c.currentTime - finale.t0);
  else finale.t += dt;
  if (!finale.ended && finale.t > SONG_LEN + 1.2) { finale.ended = true; showFinaleUI('end'); }
  updateEffects(dt);
  if (finale.flash > 0) finale.flash -= dt * 2.5;
  // ракеты салюта
  for (const r of finale.rockets) {
    r.y += r.vy * dt; r.vy += 30 * dt;
    if (Math.random() < 0.7) burst(r.x, r.y, { n: 1, colors: ['#ffe9a8'], speed: 3, g: 10, life: 0.35 });
    if (r.vy > -8) { r.done = true; burst(r.x, r.y, { n: 46, colors: [r.c, r.c, '#fff', '#ffe680'], speed: 70, up: 4, g: 28, life: 1.3 }); }
  }
  finale.rockets = finale.rockets.filter(r => !r.done);
}

// ===== Рисование =====
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = k => Math.max(0, Math.min(1, k));
function mix(c1, c2, k) {
  const a = c1.match(/\w\w/g).map(h => parseInt(h, 16)), b = c2.match(/\w\w/g).map(h => parseInt(h, 16));
  return '#' + a.map((v, i) => Math.round(lerp(v, b[i], k)).toString(16).padStart(2, '0')).join('');
}
// небо полосами по 4 пикселя — как в пиксельной игре
function skyBands(stops, y0, y1) {
  for (let y = y0; y < y1; y += 4) {
    const k = (y - y0) / (y1 - y0) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(k));
    ctx.fillStyle = mix(stops[i], stops[i + 1], k - i);
    ctx.fillRect(0, y, W, 4);
  }
}
function dunes(base, amp, freq, phase, color) {
  ctx.fillStyle = color;
  for (let x = 0; x < W; x += 2) {
    const y = Math.round(base + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 2.7 + phase * 1.3) * amp * 0.35);
    ctx.fillRect(x, y, 2, H - y);
  }
}
function stripedSun(cx, cy, r, colors) {
  for (let y = -r; y <= r; y++) {
    if (y > 0 && y % 5 === 2) continue;
    const half = Math.round(Math.sqrt(r * r - y * y));
    ctx.fillStyle = colors[Math.min(colors.length - 1, Math.floor((y + r) / (2 * r) * colors.length))];
    ctx.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2, 1);
  }
}
function rays(cx, cy, n, t, color, len = 400) {
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const a = t * 0.25 + i * Math.PI * 2 / n;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a - 0.09) * len, cy + Math.sin(a - 0.09) * len);
    ctx.lineTo(cx + Math.cos(a + 0.09) * len, cy + Math.sin(a + 0.09) * len);
    ctx.fill();
  }
}
const spriteCache = {};
function buildingSprite(type, lvl, t) {
  const T = BUILDINGS[type];
  const key = type + lvl;
  const c = spriteCache[key] || (spriteCache[key] = makeCanvas(T.w * TILE + 8, T.h * TILE + 12));
  const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
  drawBuilding(g, type, 4, 12, lvl, t, { fill: 0.8, trend: 1, era: 1 });
  return c;
}
function big(img, x, y, k, alpha = 1) {
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, Math.round(x), Math.round(y), Math.round(img.width * k), Math.round(img.height * k));
  ctx.globalAlpha = 1;
}
// поёт ли шейх сейчас и какую гласную
function currentNote(t) {
  for (const n of finale.notes) if (t >= n.t && t < n.t + n.dur) return n;
  return null;
}
function singingBust(x, y, k, t) {
  const n = currentNote(finale.t);
  narr.talk = n ? 0.2 : 0;
  narr.mouth = n ? (n.v === 'a' || n.v === 'o' ? 2 : 1) : 0;
  if (n && finale.t - n.t > n.dur * 0.85) narr.mouth = 1;
  drawBust(t);
  big(narrCanvas, x, y, k);
}
function rocket(x, c) { finale.rockets.push({ x, y: H, vy: -150 - Math.random() * 40, c }); }

// город: башни с золотыми верхушками и окнами
const TOWERS = (() => {
  let s = 11; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const list = []; let x = -20;
  while (x < 900) {
    const w = 14 + Math.floor(rnd() * 18), h = 50 + Math.floor(rnd() * 110);
    list.push({ x, w, h, kind: Math.floor(rnd() * 4), seed: Math.floor(rnd() * 1000) });
    x += w + 2 + Math.floor(rnd() * 8);
  }
  return list;
})();
function drawTower(tw, ox, ground, t) {
  const x = Math.round(tw.x - ox), y = ground - tw.h;
  if (x > W + 40 || x + tw.w < -40) return;
  bctx = ctx;
  const body = ['#e9d9b0', '#d4b66a', '#c9d2dc', '#f1e6c8'][tw.kind];
  R(x - 1, y - 1, tw.w + 2, tw.h + 1, '#2a1a20');
  R(x, y, tw.w, tw.h, body);
  R(x + tw.w - 3, y, 3, tw.h, 'rgba(0,0,0,0.18)');
  // окна: часть горит и мерцает
  for (let wy = y + 6; wy < ground - 4; wy += 6) for (let wx = x + 3; wx < x + tw.w - 4; wx += 5) {
    const h = (wx * 31 + wy * 17 + tw.seed) % 7;
    const lit = h < 4 || (h === 4 && Math.sin(t * 3 + wx) > 0);
    R(wx, wy, 3, 3, lit ? '#ffd86a' : '#4a3a52');
  }
  // верхушки: купол, шпиль, «парус», ступени
  if (tw.kind === 0) { for (let i = 0; i < 6; i++) R(x + tw.w / 2 - 6 + i, y - 6 + i, 12 - i * 2, 1, '#ffd84a'); R(x + tw.w / 2, y - 12, 1, 7, '#ffd84a'); }
  if (tw.kind === 1) { R(x + tw.w / 2 - 1, y - 22, 2, 22, '#ffd84a'); R(x + tw.w / 2 - 3, y - 8, 6, 2, '#ffd84a'); }
  if (tw.kind === 2) { for (let i = 0; i < 14; i++) R(x, y - 14 + i, Math.round(tw.w * (i / 14)), 1, '#7cc4f2'); }
  if (tw.kind === 3) { R(x + 2, y - 5, tw.w - 4, 5, body); R(x + 5, y - 9, tw.w - 10, 4, '#ffd84a'); }
  if (Math.sin(t * 4 + tw.seed) > 0.6) R(x + Math.floor(tw.w / 2), y - (tw.kind === 1 ? 23 : 3), 1, 1, '#ff4a4a'); // огонёк
}

function marchRow(kinds, y, k, speed, spacing, t, dir = 1) {
  const span = W + 80;
  kinds.forEach((kind, i) => {
    const set = UNIT_SPRITES[kind];
    let x = ((i * spacing + t * speed) % span + span) % span - 40;
    if (dir < 0) x = W - x;
    const spr = set[dir > 0 ? 'right' : 'left'][Math.floor(t * 6 + i) % 2];
    const hop = kind === 'warrior' || kind === 'rifleman' ? (Math.floor(t * 6 + i) % 2) : 0;
    big(spr, x, y - spr.height * k - hop * k * 0.5, k);
    if (i % 4 === 0 && (kind === 'warrior' || kind === 'rifleman')) { // знамя
      bctx = ctx;
      const fx = Math.round(x + spr.width * k * 0.5), fy = Math.round(y - spr.height * k - 12 * k);
      R(fx, fy, 1 * k, 12 * k, '#3a2a1a');
      const wave = Math.round(Math.sin(t * 6 + i) * k);
      R(fx + k, fy + wave * 0.3, 7 * k, 4 * k, '#2e8b3a'); R(fx + k, fy + 4 * k + wave * 0.3, 7 * k, 1 * k, '#fff');
    }
    if (Math.random() < 0.05) burst(x + spr.width * k / 2, y - 1, { n: 2, colors: ['#e7c58a', '#d4a866'], speed: 8, up: 6, g: 4, life: 0.8, size: 2 });
  });
}

function lyricsStrip(t) {
  const line = finale.lines.find(l => t >= l.t0 - 0.3 && t <= l.t1 + 0.7);
  if (!line) return;
  let prog = 0;
  if (line.intro) prog = clamp01((t - line.t0) / (line.t1 - line.t0));
  else {
    let done = 0;
    for (const m of line.marks) if (t >= m.t) done = m.end;
    prog = done / line.text.length;
  }
  ctx.fillStyle = 'rgba(14,8,6,0.55)';
  ctx.fillRect(0, H - 22, W, 22);
  const a = clamp01(Math.min((t - line.t0 + 0.3) / 0.3, (line.t1 + 0.7 - t) / 0.4));
  TXT.karaoke(L(line.text), W / 2, H - 11, prog, { size: 10, minPx: 14, alpha: a });
}

function drawFinale() {
  const t = finale.t, gt = performance.now() / 1000;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const B = b => (b - 1) * BAR;   // начало такта (с 1)

  if (t < B(5)) {
    // 1. Рассвет над барханами + название
    const k = clamp01(t / B(5));
    skyBands([mix('#0b0820', '#2a1848', k), mix('#2a1640', '#a8455a', k), mix('#5a2a4a', '#f2a24a', k)], 0, 170);
    if (k < 0.7) { ctx.fillStyle = `rgba(255,244,214,${0.8 - k})`; for (let i = 0; i < 60; i++) ctx.fillRect((i * 97) % W, (i * 53) % 120, 1, 1); }
    stripedSun(W * 0.5, lerp(196, 118, Math.pow(k, 0.6)), 46, ['#fff1a8', '#ffd36a', '#ffa84a', '#ff7a3a']);
    dunes(150, 6, 0.018, t * 0.05, '#6a2c46');
    dunes(175, 8, 0.012, 1 + t * 0.12, '#3c1830');
    dunes(205, 6, 0.016, 2 + t * 0.25, '#1e0c18');
    // караван
    for (let i = 0; i < 4; i++) {
      const x = Math.round(-30 + t * 14 - i * 20);
      bctx = ctx; R(x, 196, 10, 4, '#1e0c18'); R(x + 2, 193, 4, 3, '#1e0c18'); R(x + 9, 190, 2, 6, '#1e0c18'); R(x + 10, 189, 3, 2, '#1e0c18');
      R(x + 1, 200, 1, 5, '#1e0c18'); R(x + 8, 200, 1, 5, '#1e0c18');
    }
    const ta = clamp01(Math.min((t - 1) / 1.5, (B(5) - 0.6 - t) / 1));
    TXT.text(L('ИМПЕРИЯ ШЕЙХА'), W / 2, 70, { size: 26, color: '#ffd84a', alpha: ta, minPx: 26 });
    TXT.text(L('Песня шейха Бекзодулы'), W / 2, 96, { size: 10, color: '#fff4dc', alpha: ta, minPx: 14 });
  } else if (t < B(9)) {
    // 2. Шейх поёт у своего дворца
    const lt = t - B(5);
    skyBands(['#3a1648', '#c4503e', '#f6b04e'], 0, 200);
    rays(W / 2, 90, 12, gt, 'rgba(255,230,150,0.10)');
    big(buildingSprite('palace', 3, gt), W / 2 - 84, 10 + Math.sin(lt * 0.5) * 2, 3);
    dunes(195, 3, 0.02, 0, '#c99a5a');
    drawPalmBig(40, 200, gt); drawPalmBig(W - 40, 200, gt);
    singingBust(W / 2 - 66, H - 22 - 132 + 2, 3, gt);
    if (Math.random() < 0.15) FX.sparkle(Math.random() * W, 30 + Math.random() * 120);
  } else if (t < B(13)) {
    // 3. Золотой город до небес, салют
    const lt = t - B(9);
    skyBands(['#120a2a', '#3a1d5a', '#9a3c5a'], 0, 210);
    ctx.fillStyle = 'rgba(255,244,214,0.7)'; for (let i = 0; i < 40; i++) ctx.fillRect((i * 131) % W, (i * 37) % 90, 1, 1);
    const ox = lt * 16;
    for (const tw of TOWERS) drawTower({ ...tw, h: tw.h * 0.6 }, ox * 0.5 - 30, 205, gt);
    for (const tw of TOWERS) drawTower(tw, ox, 222, gt);
    bctx = ctx; R(0, 222, W, 34, '#2a1a20'); for (let x = -(Math.floor(ox * 2) % 24); x < W; x += 24) R(x, 236, 12, 2, '#ffd84a');
    const hs = HERO.right[Math.floor(gt * 8) % HERO.right.length];
    big(hs, 120 + Math.sin(lt * 0.6) * 10, 222 - hs.height * 2, 2);
    if (Math.floor(lt / 0.6) !== Math.floor((lt - 1 / 60) / 0.6)) rocket(40 + Math.random() * (W - 80), ['#ff6a5a', '#7cc4f2', '#5dff7a', '#ffd84a', '#ff9af0'][Math.floor(Math.random() * 5)]);
    if (Math.random() < 0.08) FX.coins(Math.random() * W, -4);
  } else if (t < B(17)) {
    // 4. Армия до горизонта на фоне огромного солнца
    const lt = t - B(13);
    skyBands(['#2a0f2a', '#a8323a', '#ff9a3a', '#ffd46a'], 0, 170);
    stripedSun(W / 2, 150, 78, ['#fff3b0', '#ffd46a', '#ffac4a', '#ff7a3a', '#e8553a']);
    dunes(150, 4, 0.02, 0.5, '#7a3030');
    dunes(168, 5, 0.014, 2, '#4a1a26');
    // силуэты войск на дальнем гребне
    ctx.fillStyle = '#2a0e18';
    for (let i = 0; i < 40; i++) { const x = ((i * 13 + lt * 9) % (W + 20)) - 10; ctx.fillRect(Math.round(x), 160 + (i % 3), 2, 5); }
    dunes(188, 4, 0.01, 1, '#5a2a24');
    marchRow(['tank', 'jeep', 'tank', 'jeep', 'tank', 'jeep'], 196, 2, 20, 82, lt);
    dunes(206, 3, 0.012, 3, '#3a1a18');
    marchRow(['rifleman', 'warrior', 'rifleman', 'warrior', 'rifleman', 'warrior', 'rifleman', 'warrior'], 233, 3, 28, 64, lt);
    // удары барабанов: вспышка и тряска в такт
    const beat = Math.floor(lt / (BEAT * 2));
    if (beat !== finale.lastBoom) { finale.lastBoom = beat; finale.flash = 0.35; shakeScreen(2.5); }
  } else if (t < B(21)) {
    // 5. Припев: нефтяные фонтаны, монеты, шейх в лучах
    const lt = t - B(17);
    skyBands(['#1a0c30', '#6a2a5a', '#e2683e'], 0, 190);
    rays(W / 2, 60, 16, gt * 1.6, 'rgba(255,220,120,0.12)');
    big(buildingSprite('palace', 3, gt), W / 2 - 84, 4, 3, 0.55);
    dunes(185, 3, 0.02, 1, '#b8844a');
    [[40, 1], [118, 0], [W - 160, 0], [W - 84, 1]].forEach(([x, far], i) => {
      const k = far ? 1.6 : 2.2;
      const spr = buildingSprite('derrick', 3, gt + i);
      const y = 190 - spr.height * k + 10;
      big(spr, x, y, k);
      if (Math.random() < 0.6) burst(x + spr.width * k / 2, y + 6, { n: 3, colors: ['#141018', '#2a2230', '#e8b23a'], speed: 18, up: 80, g: 150, life: 1.1, size: 2 });
    });
    if (Math.random() < 0.25) FX.coins(30 + Math.random() * (W - 60), -4);
    marchRow(['warrior', 'rifleman', 'warrior', 'rifleman', 'warrior', 'rifleman', 'warrior', 'rifleman', 'warrior', 'rifleman'], H - 18, 1.5, 0, 46, lt);
    singingBust(W / 2 - 66, H - 22 - 132 + 2, 3, gt);
    if (lt < 0.1) FX.confetti();
  } else if (t < B(25)) {
    // 6. Общий план: дворец на холме, город, армия, салют
    const lt = t - B(21);
    skyBands(['#0e0a26', '#3a1d5a', '#c4503e'], 0, 200);
    for (const tw of TOWERS) drawTower({ ...tw, h: tw.h * 0.7 }, 200 + lt * 6, 175, gt);
    bctx = ctx;
    ctx.fillStyle = '#6a3a2a'; ctx.beginPath(); ctx.ellipse(W / 2, 210, 150, 48, 0, Math.PI, 0); ctx.fill();
    big(buildingSprite('palace', 3, gt), W / 2 - 56, 108, 2);
    const hs = HERO.down[0];
    big(hs, W / 2 - hs.width, 170 - hs.height * 2 + 6, 2);
    marchRow(['tank', 'rifleman', 'rifleman', 'jeep', 'warrior', 'warrior', 'tank', 'rifleman', 'rifleman', 'jeep', 'warrior', 'warrior'], H - 22, 1.5, 0, 38, lt);
    if (Math.floor(lt / 0.4) !== Math.floor((lt - 1 / 60) / 0.4)) rocket(30 + Math.random() * (W - 60), ['#ff6a5a', '#7cc4f2', '#5dff7a', '#ffd84a', '#ff9af0'][Math.floor(Math.random() * 5)]);
    if (lt > BAR * 2 && lt < BAR * 2 + 0.05) FX.confetti();
  } else {
    // 7. «Маллах!» и финальная поза
    const lt = t - B(25);
    skyBands(['#3a1648', '#e2683e', '#ffd46a'], 0, H);
    rays(W / 2, 110, 20, gt * 0.8, 'rgba(255,240,180,0.18)');
    singingBust(W / 2 - 80, H - 176, 4, gt);
    if (lt < 0.05) { FX.confetti(); shakeScreen(4); finale.flash = 0.6; }
    const a = clamp01(lt / 0.4);
    TXT.text(L('МАЛЛАХ!'), W / 2, 34, { size: 28, color: '#ffd84a', alpha: a, minPx: 28 });
    if (finale.ended) TXT.text(L('Конец'), W / 2, 62, { size: 11, color: '#fff4dc', minPx: 15 });
  }

  // частицы, салют, вспышка
  for (const r of finale.rockets) { ctx.fillStyle = '#fff3c0'; ctx.fillRect(Math.round(r.x), Math.round(r.y), 1, 3); }
  drawEffects();
  if (finale.flash > 0) { ctx.fillStyle = `rgba(255,240,200,${finale.flash * 0.6})`; ctx.fillRect(0, 0, W, H); }
  // смены сцен — короткое затемнение
  for (const b of [5, 9, 13, 17, 21, 25]) {
    const d = Math.abs(t - B(b));
    if (d < 0.25) { ctx.fillStyle = `rgba(10,4,12,${(1 - d / 0.25) * 0.85})`; ctx.fillRect(0, 0, W, H); }
  }
  // плавное появление в начале
  if (t < 0.8) { ctx.fillStyle = `rgba(0,0,0,${1 - Math.max(0, t) / 0.8})`; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
  lyricsStrip(t);
}

// крупная пальма для сцен (обычная пальма карты, увеличенная)
const palmCanvas = makeCanvas(24, 32);
function drawPalmBig(x, groundY, t) {
  const g = palmCanvas.getContext('2d');
  g.clearRect(0, 0, 24, 32);
  drawPalm(g, 0.25, 0.5, t);   // в координатах тайлов: (4px, 8px)
  big(palmCanvas, x - 24, groundY - 48, 2);
}
