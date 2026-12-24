// Шейх-рассказчик для обучения: поясной портрет 40x44 пикселя.
// Анимация: дыхание, моргание, рот во время речи, жест рукой с чётками.

const NARR_W = 40, NARR_H = 44;
const narrCanvas = makeCanvas(NARR_W, NARR_H);
const narr = { talk: 0, mouth: 0, mouthT: 0, blinkT: 2.5, blink: 0 };

const NP = {
  k: '#2a1e1a', red: '#c4302b', redD: '#962420', white: '#f1ece4', whiteD: '#d8d0c2',
  agal: '#141414', agalH: '#3a3a3a', skin: '#d9a77c', skinD: '#b9835a', skinDD: '#8f5f3f',
  hair: '#2b1b12', eye: '#1a1a1a', thobe: '#cfccc1', thobeD: '#a6a398', stripe: '#1e1e1e',
  bead: '#2a2a35', silver: '#cfd3d8', mouth: '#3a1410', lip: '#8a4a36', teeth: '#f1ece4',
};

// Силуэт куфии: купол на голове, по бокам лица и свисающие концы на груди
function inKeffiyeh(x, y) {
  const d = Math.abs(x - 19.5);
  if (y < 3) return false;
  if (y < 9) return d <= 5 + (y - 3) * 1.25;
  if (y < 29) return d <= 12;
  return d >= 5 && d <= 14.5;
}

// Сделать, чтобы сказал фразу: рот двигается примерно столько, сколько звучит голос
function narrSay(text) {
  const v = (text.match(/[аоуиеыяюёэaeiouyıöü]/gi) || []).length;
  narr.talk = Math.min(4, 0.6 + v * 0.11);
  sheikhVoice(text);
}

function updateNarrator(dt) {
  if (narr.talk > 0) {
    narr.talk -= dt;
    narr.mouthT -= dt;
    if (narr.mouthT <= 0) { narr.mouth = [0, 1, 2, 1, 2][Math.floor(Math.random() * 5)]; narr.mouthT = 0.07 + Math.random() * 0.07; }
  } else narr.mouth = 0;
  narr.blinkT -= dt;
  if (narr.blinkT <= 0) { narr.blink = 0.13; narr.blinkT = 2 + Math.random() * 2.5; }
  if (narr.blink > 0) narr.blink -= dt;
}

function drawBust(t) {
  const g = narrCanvas.getContext('2d');
  g.clearRect(0, 0, NARR_W, NARR_H);
  bctx = g;
  const talking = narr.talk > 0;
  const hy = talking ? (Math.sin(t * 9) > 0.4 ? 1 : 0) : (Math.sin(t * 2.2) > 0.7 ? 1 : 0);

  // тоуб и плечи
  R(5, 31, 30, 13, NP.k);
  R(6, 32, 28, 12, NP.thobe);
  R(6, 32, 2, 12, NP.thobeD); R(32, 32, 2, 12, NP.thobeD);
  R(16, 29, 8, 15, NP.thobeD);
  // полосатая футболка в вырезе
  for (let y = 29; y < 36; y++) R(17, y, 6, 1, y % 2 ? NP.stripe : NP.white);
  R(19, 36, 2, 8, NP.thobeD);

  // куфия: клетка 2x2, контур по краю силуэта
  for (let y = 0; y < NARR_H; y++) {
    for (let x = 0; x < NARR_W; x++) {
      const yy = y - (y < 29 ? hy : 0);
      if (!inKeffiyeh(x, yy)) continue;
      const edge = !inKeffiyeh(x - 1, yy) || !inKeffiyeh(x + 1, yy) || !inKeffiyeh(x, yy - 1) || (yy < 29 && !inKeffiyeh(x, yy + 1));
      let c;
      if (edge) c = NP.k;
      else if (yy > 36 && (yy % 6 === 0)) c = NP.red;               // полосы на концах
      else if (((x >> 1) + (yy >> 1)) % 2) c = yy > 30 ? NP.redD : NP.red;
      else c = yy > 30 ? NP.whiteD : NP.white;
      R(x, y, 1, 1, c);
    }
  }

  // агаль — двойной чёрный шнур
  R(9, 8 + hy, 22, 2, NP.agal);
  R(10, 8 + hy, 20, 1, NP.agalH);
  R(8, 9 + hy, 1, 1, NP.k); R(31, 9 + hy, 1, 1, NP.k);

  // лицо
  const fy = 11 + hy;
  R(14, fy, 12, 17, NP.skin);
  R(14, fy, 1, 17, NP.skinD); R(25, fy, 1, 17, NP.skinD);
  R(15, fy + 15, 10, 2, NP.skinD);                    // тень под скулами
  R(14, fy + 16, 1, 1, NP.k); R(25, fy + 16, 1, 1, NP.k);
  R(15, fy + 17, 10, 1, NP.k);                         // подбородок
  // брови
  R(15, fy + 4, 4, 1, NP.hair); R(21, fy + 4, 4, 1, NP.hair);
  // глаза: тяжёлые веки, как на фото
  if (narr.blink > 0) {
    R(15, fy + 6, 4, 1, NP.skinDD); R(21, fy + 6, 4, 1, NP.skinDD);
  } else {
    R(15, fy + 5, 4, 1, NP.skinD); R(21, fy + 5, 4, 1, NP.skinD);
    R(15, fy + 6, 4, 1, NP.white); R(21, fy + 6, 4, 1, NP.white);
    R(16, fy + 6, 2, 1, NP.eye); R(22, fy + 6, 2, 1, NP.eye);
  }
  // нос
  R(19, fy + 7, 2, 3, NP.skinD);
  R(18, fy + 10, 1, 1, NP.skinDD); R(21, fy + 10, 1, 1, NP.skinDD);
  // тонкие усы
  R(17, fy + 12, 6, 1, NP.hair);
  R(16, fy + 13, 1, 1, NP.hair); R(23, fy + 13, 1, 1, NP.hair);
  // рот
  if (narr.mouth === 0) R(18, fy + 14, 4, 1, NP.lip);
  else if (narr.mouth === 1) { R(18, fy + 13, 4, 2, NP.mouth); R(18, fy + 13, 4, 1, NP.teeth); }
  else { R(18, fy + 13, 4, 3, NP.mouth); R(18, fy + 13, 4, 1, NP.teeth); R(19, fy + 15, 2, 1, '#a8322a'); }
  // бородка под губой
  R(19, fy + 16, 2, 1, NP.hair);

  // рука с чётками: во время речи жестикулирует
  const lift = talking ? Math.round(Math.abs(Math.sin(t * 5)) * 3) : 0;
  const hx = 8, hyy = 31 - lift;
  R(hx - 1, hyy - 1, 7, 7, NP.k);
  R(hx, hyy, 5, 5, NP.skin);
  R(hx, hyy + 4, 5, 1, NP.skinD);
  R(hx + 1, hyy + 1, 3, 1, NP.skinD);                  // пальцы
  for (let i = 0; i < 6; i++) {
    const by = hyy + 6 + i * 2;
    if (by >= NARR_H) break;
    R(hx + 2 + (i % 2), by, 2, 2, i === 3 ? NP.silver : NP.bead);
  }
}

// Рисует рассказчика во все <canvas class="narrator"> на странице
function drawNarrators(t) {
  const list = document.querySelectorAll('canvas.narrator');
  if (!list.length) return;
  drawBust(t);
  for (const c of list) {
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const srcH = +(c.dataset.crop || NARR_H);
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(narrCanvas, 0, 0, NARR_W, srcH, 0, 0, c.width, c.height);
  }
}
