// Звук: все эффекты синтезируются Web Audio — без звуковых файлов.
// Музыка — генеративная мелодия в восточном ладу хиджаз с ритмом дарбуки.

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

// ===== Музыка: хиджаз от ре =====
const HIJAZ = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 523.25, 587.33];
const DARBUKA = ['D', '', 'T', '', 'T', 'D', 'T', '']; // D — «дум», T — «тек»

function musicTick() {
  const c = sound.ctx;
  if (!c || !sound.music || c.state !== 'running') { if (c) sound.nextBeat = c.currentTime + 0.1; return; }
  const tense = (typeof raid !== 'undefined' && raid.active) || (typeof game !== 'undefined' && game.mode === 'battle');
  const beat = tense ? 0.19 : 0.27;
  while (sound.nextBeat < c.currentTime + 0.25) {
    const d = sound.nextBeat - c.currentTime;
    const s = sound.step % 8;
    const bus = sound.musicBus;
    if (DARBUKA[s] === 'D') noise(0.16, { freq: 180, vol: 0.35, delay: d, bus });
    if (DARBUKA[s] === 'T') noise(0.05, { filter: 'highpass', freq: 2500, vol: 0.12, delay: d, bus });
    if (s === 0) tone(HIJAZ[0] / 4, beat * 7, { type: 'triangle', vol: 0.12, delay: d, bus, attack: 0.05 });
    // мелодия: случайное блуждание по ладу, иногда пауза
    if (Math.random() < (tense ? 0.75 : 0.6)) {
      sound.note = Math.max(0, Math.min(HIJAZ.length - 1, sound.note + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]));
      const f = HIJAZ[sound.note] * (tense ? 1 : 0.5) * 2;
      tone(f, beat * 1.6, { type: tense ? 'square' : 'triangle', vol: tense ? 0.035 : 0.06, delay: d, bus, attack: 0.02 });
    }
    sound.step++;
    sound.nextBeat += beat;
  }
}
