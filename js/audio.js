// Звук: все эффекты синтезируются Web Audio — без звуковых файлов.
// Музыка — чиптюн как на старых приставках: две написанные восточные темы
// в ладу хиджаз (спокойная для базы и боевая для набегов и походов).
// Четыре «канала»: импульсная мелодия, тихое арпеджио, треугольный бас и шумовые барабаны.

const sound = { ctx: null, master: null, sfxBus: null, musicBus: null, noiseBuf: null,
  on: true, music: true, last: {}, nextBeat: 0, step: 0, note: 0, timer: null };

try {
  const saved = JSON.parse(localStorage.getItem('sheikh-audio') || '{}');
  if (saved.on === false) sound.on = false;
  if (saved.music === false) sound.music = false;
} catch (e) { /* настройки недоступны */ }

function saveAudioPrefs() {
  try { localStorage.setItem('sheikh-audio', JSON.stringify({ on: sound.on, music: sound.music })); } catch (e) {}
}

// Браузер разрешает звук только после действия игрока — включаем при первом клике или клавише
function audioInit() {
  // на паузе звук должен молчать — клик по экрану его не включает
  if (typeof game !== 'undefined' && game.paused) return;
  if (sound.ctx) { if (sound.ctx.state === 'suspended') sound.ctx.resume().catch(() => {}); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    const c = new AC();
    sound.ctx = c;
    sound.master = c.createGain(); sound.master.gain.value = 0.6; sound.master.connect(c.destination);
    sound.sfxBus = c.createGain(); sound.sfxBus.gain.value = sound.on ? 1 : 0; sound.sfxBus.connect(sound.master);
    sound.musicBus = c.createGain(); sound.musicBus.gain.value = sound.music ? 0.5 : 0; sound.musicBus.connect(sound.master);
    const len = c.sampleRate;
    sound.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = sound.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    sound.nextBeat = c.currentTime + 0.2;
    sound.timer = setInterval(musicTick, 80);
  } catch (e) { sound.ctx = null; }
}
addEventListener('pointerdown', audioInit, true);
addEventListener('keydown', audioInit, true);

function toggleSound() {
  sound.on = !sound.on;
  if (sound.sfxBus) sound.sfxBus.gain.value = sound.on ? 1 : 0;
  saveAudioPrefs();
}
function toggleMusic() {
  sound.music = !sound.music;
  if (sound.musicBus) sound.musicBus.gain.value = sound.music ? 0.5 : 0;
  saveAudioPrefs();
}

// ===== Синтез =====
function tone(freq, dur, o = {}) {
  const c = sound.ctx;
  const t = c.currentTime + (o.delay || 0);
  const osc = c.createOscillator(), g = c.createGain();
  osc.type = o.type || 'square';
  osc.frequency.setValueAtTime(freq, t);
  if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t + dur);
  const v = o.vol == null ? 0.15 : o.vol;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(o.bus || sound.sfxBus);
  osc.start(t); osc.stop(t + dur + 0.05);
}

function noise(dur, o = {}) {
  const c = sound.ctx;
  const t = c.currentTime + (o.delay || 0);
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = sound.noiseBuf;
  f.type = o.filter || 'lowpass';
  f.frequency.setValueAtTime(o.freq || 1000, t);
  if (o.sweep) f.frequency.exponentialRampToValueAtTime(o.sweep, t + dur);
  const v = o.vol == null ? 0.2 : o.vol;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(o.bus || sound.sfxBus);
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
}

const notes = (list, step, o) => list.forEach((f, i) => tone(f, o.dur || 0.12, { ...o, delay: (o.delay || 0) + i * step }));

// Минимальный интервал между одинаковыми звуками, чтобы бой не превращался в шум
const SFX_GAP = { shot: 0.045, slash: 0.07, die: 0.08, boom: 0.12, deploy: 0.05, click: 0.03 };

function sfx(name) {
  if (!sound.ctx || !sound.on) return;
  const now = sound.ctx.currentTime;
  if (SFX_GAP[name] && now - (sound.last[name] || 0) < SFX_GAP[name]) return;
  sound.last[name] = now;
  switch (name) {
    case 'click':   tone(880, 0.04, { vol: 0.05 }); break;
    case 'build':   noise(0.2, { freq: 900, sweep: 200, vol: 0.25 }); tone(196, 0.08, { type: 'triangle', vol: 0.2 }); tone(147, 0.1, { type: 'triangle', vol: 0.2, delay: 0.09 }); break;
    case 'done':    notes([523, 659, 784, 1047], 0.07, { vol: 0.09, dur: 0.14 }); break;
    case 'collect': tone(260, 0.14, { type: 'sine', slide: 680, vol: 0.25 }); tone(420, 0.12, { type: 'sine', slide: 900, vol: 0.18, delay: 0.08 }); break;
    case 'cash':    noise(0.05, { filter: 'highpass', freq: 3000, vol: 0.12 }); tone(1319, 0.07, { vol: 0.08 }); tone(1760, 0.2, { vol: 0.08, delay: 0.07 }); break;
    case 'ready':   tone(392, 0.08, { vol: 0.08 }); tone(587, 0.14, { vol: 0.08, delay: 0.08 }); break;
    case 'goal':    notes([523, 659, 784], 0.09, { vol: 0.08, dur: 0.12 }); tone(1047, 0.45, { vol: 0.09, delay: 0.27 }); break;
    case 'era':     notes([392, 523, 659, 784, 1047, 1319], 0.1, { vol: 0.09, dur: 0.2 }); notes([523, 659, 784], 0.02, { type: 'triangle', vol: 0.12, dur: 1.2, delay: 0.65 }); noise(0.6, { filter: 'highpass', freq: 4000, vol: 0.06, delay: 0.65 }); break;
    case 'news':    tone(880, 0.06, { type: 'sine', vol: 0.15 }); tone(1175, 0.1, { type: 'sine', vol: 0.15, delay: 0.08 }); break;
    case 'error':   tone(170, 0.14, { type: 'sawtooth', vol: 0.07 }); tone(125, 0.18, { type: 'sawtooth', vol: 0.07, delay: 0.12 }); break;
    case 'shot':    noise(0.07, { filter: 'highpass', freq: 1400, vol: 0.13 }); tone(900, 0.04, { slide: 200, vol: 0.03 }); break;
    case 'boom':    noise(0.5, { freq: 500, sweep: 60, vol: 0.45 }); tone(90, 0.4, { type: 'sine', slide: 35, vol: 0.4 }); break;
    case 'slash':   noise(0.05, { filter: 'bandpass', freq: 3200, vol: 0.12 }); tone(1900, 0.04, { type: 'triangle', vol: 0.04 }); break;
    case 'die':     tone(320, 0.18, { slide: 90, vol: 0.06 }); break;
    case 'explode': noise(1.0, { freq: 1000, sweep: 50, vol: 0.55 }); tone(65, 0.7, { type: 'sine', slide: 30, vol: 0.45 }); break;
    case 'horn':    tone(196, 0.45, { type: 'sawtooth', vol: 0.08, attack: 0.08 }); tone(262, 0.8, { type: 'sawtooth', vol: 0.08, attack: 0.08, delay: 0.5 }); break;
    case 'drums':   [0, 0.18, 0.36, 0.45].forEach(d => noise(0.18, { freq: 160, vol: 0.5, delay: d })); break;
    case 'deploy':  tone(620, 0.06, { type: 'triangle', slide: 300, vol: 0.07 }); break;
    case 'victory': notes([523, 659, 784, 1047], 0.11, { vol: 0.09, dur: 0.16 }); notes([784, 1047], 0.18, { vol: 0.09, dur: 0.5, delay: 0.5 }); break;
    case 'defeat':  notes([392, 349, 311, 262], 0.2, { type: 'triangle', vol: 0.12, dur: 0.3 }); break;
  }
}

// ===== Музыка: чиптюн в ладу хиджаз от ре =====
// Ноты — полутоны от ре (0 = D, 1 = Eb, 4 = F#, 5 = G, 7 = A, 8 = Bb, 10 = C, 12 = D выше).
// Мелодия — пары [нота, длительность в восьмых], null — пауза. В каждом такте 8 восьмых.
const SONGS = {
  home: {
    bpm: 100, lead: 587.33, bass: 73.42, leadVol: 0.05, duty: 0.25,
    melody: [
      [7, 2], [8, 1], [7, 1], [5, 1], [4, 1], [5, 2],
      [4, 1], [1, 1], [0, 4], [null, 2],
      [0, 1], [1, 1], [4, 1], [5, 1], [7, 2], [8, 1], [10, 1],
      [8, 1], [7, 1], [8, 1], [7, 1], [5, 4],
      [7, 2], [8, 1], [7, 1], [5, 1], [4, 1], [5, 2],
      [4, 1], [5, 1], [7, 1], [8, 1], [7, 4],
      [10, 1], [8, 1], [7, 1], [5, 1], [4, 1], [5, 1], [4, 1], [1, 1],
      [0, 6], [null, 2],
      [12, 2], [13, 1], [12, 1], [10, 2], [8, 2],
      [10, 1], [8, 1], [7, 4], [null, 2],
      [8, 1], [10, 1], [12, 2], [10, 1], [8, 1], [7, 2],
      [5, 1], [7, 1], [8, 1], [7, 1], [4, 4],
      [12, 2], [13, 1], [12, 1], [10, 2], [8, 2],
      [7, 1], [8, 1], [10, 1], [8, 1], [7, 2], [5, 2],
      [4, 1], [5, 1], [7, 1], [5, 1], [4, 1], [1, 1], [4, 1], [1, 1],
      [0, 4], [null, 4],
    ],
    roots: [0, 0, 5, 0, 0, 5, -2, 0, 5, 1, 5, 0, 5, 1, 0, 0],
    bassPat: [0, null, 0, 12, null, 0, 12, 0],          // смещения от корня аккорда
    drums: ['D', '', 'T', 'T', 'D', '', 'T', ''],        // дарбука: «дум» и «тек»
  },
  battle: {
    bpm: 144, lead: 587.33, bass: 73.42, leadVol: 0.045, duty: 0.5,
    melody: [
      [7, 2], [7, 1], [8, 1], [7, 2], [5, 1], [4, 1],
      [5, 2], [4, 1], [1, 1], [0, 4],
      [12, 2], [12, 1], [13, 1], [12, 2], [10, 1], [8, 1],
      [10, 1], [8, 1], [7, 1], [8, 1], [7, 4],
      [7, 1], [8, 1], [10, 1], [12, 1], [13, 2], [12, 2],
      [10, 1], [12, 1], [10, 1], [8, 1], [7, 4],
      [8, 1], [7, 1], [5, 1], [4, 1], [5, 1], [4, 1], [1, 1], [4, 1],
      [0, 4], [0, 1], [1, 1], [4, 1], [7, 1],
    ],
    roots: [0, 0, 5, 0, 1, 5, 0, 0],
    bassPat: [0, 0, 12, 0, 1, 0, 12, 1],
    drums: ['K', 'H', 'S', 'H', 'K', 'K', 'S', 'H'],    // бочка, хэт, малый
  },
};
// аккорды для арпеджио: ступени от корня в ладу
const CHORD = { 0: [0, 4, 7], 5: [0, 3, 7], 1: [0, 4, 7], '-2': [0, 3, 7] };

// разворачиваем мелодию в сетку восьмых: на каждой восьмой — начало ноты или ничего
function songGrid(song) {
  const grid = [];
  for (const [n, len] of song.melody) { grid.push({ n, len }); for (let i = 1; i < len; i++) grid.push(null); }
  song.grid = grid;
  return grid;
}

const pulseWaves = {};
function pulseWave(c, duty) {
  if (pulseWaves[duty]) return pulseWaves[duty];
  const N = 32, re = new Float32Array(N), im = new Float32Array(N);
  for (let k = 1; k < N; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
  return (pulseWaves[duty] = c.createPeriodicWave(re, im));
}

// одна чиптюн-нота: ровный звук без «оркестровых» затуханий, короткий хвост
function chip(c, f, at, dur, vol, o = {}) {
  const osc = c.createOscillator(), g = c.createGain();
  if (o.wave) osc.setPeriodicWave(o.wave); else osc.type = o.type || 'square';
  osc.frequency.setValueAtTime(f, at);
  if (o.vib) {   // лёгкое восточное вибрато на длинных нотах
    const lfo = c.createOscillator(), lg = c.createGain();
    lfo.frequency.value = 6; lg.gain.setValueAtTime(0, at); lg.gain.linearRampToValueAtTime(f * 0.012, at + Math.min(0.4, dur));
    lfo.connect(lg); lg.connect(osc.frequency); lfo.start(at); lfo.stop(at + dur + 0.05);
  }
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + 0.008);
  g.gain.setValueAtTime(vol * (o.decay || 0.8), at + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g); g.connect(sound.musicBus);
  osc.start(at); osc.stop(at + dur + 0.05);
}
function chipNoise(c, at, dur, vol, freq, type) {
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = sound.noiseBuf; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(f); f.connect(g); g.connect(sound.musicBus);
  src.start(at, Math.random() * 0.5); src.stop(at + dur + 0.05);
}

const semiHz = (base, s) => base * Math.pow(2, s / 12);

function playEighth(c, song, step, at) {
  const e = 60 / song.bpm / 2;                     // длительность восьмой
  const grid = song.grid || songGrid(song);
  const i = step % grid.length, bar = Math.floor(i / 8) % song.roots.length, pos = i % 8;
  const root = song.roots[bar];
  // мелодия
  const m = grid[i];
  if (m && m.n != null) chip(c, semiHz(song.lead, m.n), at, m.len * e * 0.95, song.leadVol,
    { wave: pulseWave(c, song.duty), vib: m.len >= 3 });
  // бас
  const b = song.bassPat[pos];
  if (b != null) chip(c, semiHz(song.bass, root + b), at, e * 0.9, 0.11, { type: 'triangle', decay: 0.9 });
  // арпеджио: быстрые шестнадцатые по аккорду, очень тихо
  const ch = CHORD[root] || CHORD[0];
  for (let h = 0; h < 2; h++) {
    const tone2 = ch[(pos * 2 + h) % 3];
    chip(c, semiHz(song.lead / 2, root + tone2), at + h * e / 2, e / 2 * 0.8, 0.014, { wave: pulseWave(c, 0.125) });
  }
  // барабаны
  const d = song.drums[pos];
  if (d === 'D') { chipNoise(c, at, 0.14, 0.3, 200, 'lowpass'); chip(c, 110, at, 0.1, 0.12, { type: 'triangle' }); }
  if (d === 'T') chipNoise(c, at, 0.04, 0.09, 3000, 'highpass');
  if (d === 'K') { chip(c, 120, at, 0.1, 0.18, { type: 'triangle' }); chipNoise(c, at, 0.06, 0.15, 300, 'lowpass'); }
  if (d === 'S') chipNoise(c, at, 0.12, 0.16, 1500, 'bandpass');
  if (d === 'H') chipNoise(c, at, 0.03, 0.06, 6000, 'highpass');
}

function musicTick() {
  const c = sound.ctx;
  if (!c || !sound.music || c.state !== 'running') { if (c) sound.nextBeat = c.currentTime + 0.1; return; }
  const tense = (typeof raid !== 'undefined' && raid.active) || (typeof game !== 'undefined' && game.mode === 'battle');
  const name = tense ? 'battle' : 'home';
  if (sound.song !== name) { sound.song = name; sound.step = 0; }   // новая тема начинается с начала
  const song = SONGS[name];
  if (sound.nextBeat < c.currentTime) sound.nextBeat = c.currentTime + 0.05;
  while (sound.nextBeat < c.currentTime + 0.3) {
    playEighth(c, song, sound.step, sound.nextBeat);
    sound.step++;
    sound.nextBeat += 60 / song.bpm / 2;
  }
}
