// Процедурная пиксельная отрисовка зданий (вид 1970-х; остальные эпохи — в buildings-eras.js).
// Все функции рисуют в bctx — текущий контекст (холст игры или миниатюра).

let bctx = null;

function R(x, y, w, h, c) {
  bctx.fillStyle = c;
  bctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function line(x0, y0, x1, y1, c, th = 1) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    R(x0, y0, th, th, c);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

// Верхняя половина круга (купол)
function dome(cx, cy, r, c) {
  for (let dy = 0; dy <= r; dy++) {
    const half = Math.round(Math.sqrt(r * r - dy * dy));
    R(cx - half, cy - dy, half * 2, 1, c);
  }
}

const DRAW = {
  palace(px, py, lvl) {
    const O = '#4a3320', wall = '#ead2a0', sh = '#cfae74', gold = '#e8b23a', gd = '#b07f1c';
    const tile = '#2f6fb0', tl = '#7cc4f2';
    const domeC = lvl >= 2 ? gold : '#3aa6b9';
    R(px + 2, py + 44, 46, 4, 'rgba(0,0,0,.18)');
    // стены
    R(px + 5, py + 19, 38, 28, O);
    R(px + 6, py + 20, 36, 26, wall);
    R(px + 6, py + 40, 36, 6, sh);
    for (let i = 0; i < 9; i++) R(px + 6 + i * 4, py + 17, 2, 3, wall);
    // изразцовый пояс
    R(px + 6, py + 23, 36, 3, tile);
    for (let i = 0; i < 36; i += 3) R(px + 7 + i, py + 24, 1, 1, tl);
    if (lvl >= 3) { R(px + 6, py + 37, 36, 2, tile); for (let i = 0; i < 36; i += 4) R(px + 7 + i, py + 37, 1, 1, gold); }
    // купол
    const cx = px + 24, cy = py + 20;
    dome(cx, cy, 12, O);
    dome(cx, cy, 11, domeC);
    R(cx - 7, cy - 7, 2, 3, 'rgba(255,255,255,.55)');
    R(cx - 5, cy - 9, 2, 1, 'rgba(255,255,255,.55)');
    R(cx - 1, cy - 16, 2, 5, gd);
    R(cx - 2, cy - 19, 4, 1, gold); R(cx - 3, cy - 18, 1, 2, gold); R(cx + 2, cy - 18, 1, 1, gold);
    // окна
    for (const wx of [px + 10, px + 33]) {
      R(wx, py + 29, 5, 8, O); R(wx + 1, py + 30, 3, 7, '#2b4a6b'); R(wx + 1, py + 30, 1, 1, '#5b8ab0');
    }
    // дверь-арка
    R(px + 19, py + 31, 10, 2, tile);
    R(px + 19, py + 33, 10, 14, O);
    R(px + 20, py + 34, 8, 12, '#3a2a1a');
    R(px + 24, py + 34, 1, 12, '#2a1d12');
    // минареты
    const minaret = (mx) => {
      R(mx, py + 5, 7, 42, O);
      R(mx + 1, py + 6, 5, 40, wall);
      R(mx + 4, py + 6, 2, 40, sh);
      R(mx - 1, py + 13, 9, 3, O);
      R(mx, py + 14, 7, 1, tile);
      if (lvl >= 2) { R(mx + 1, py + 26, 5, 2, tile); R(mx + 1, py + 36, 5, 1, gold); }
      R(mx + 1, py + 2, 5, 3, domeC);
      R(mx + 2, py + 0, 3, 2, domeC);
      R(mx + 3, py - 2, 1, 2, gold);
    };
    minaret(px);
    minaret(px + 41);
  },

  derrick(px, py, lvl, t) {
    R(px + 2, py + 22, 28, 9, '#4d3f30');
    R(px + 4, py + 24, 10, 4, '#2a221a');
    R(px + 18, py + 27, 8, 2, '#2a221a');
    // мотор
    R(px + 2, py + 21, 8, 7, '#1d2a3a');
    R(px + 3, py + 22, 6, 5, '#3a6ea5');
    R(px + 4, py + 23, 2, 1, '#9fd3ff');
    // стойка
    line(px + 10, py + 27, px + 16, py + 10, '#555', 2);
    line(px + 22, py + 27, px + 16, py + 10, '#444', 2);
    // качающееся коромысло
    const a = Math.sin(t * 2.4) * 0.32;
    const beam = ['#e0552f', '#e8b23a', '#3b3b3b'][lvl - 1];
    const pvx = px + 16, pvy = py + 10;
    const fx = pvx + Math.cos(a) * 12, fy = pvy + Math.sin(a) * 12;
    const bx = pvx - Math.cos(a) * 10, by = pvy - Math.sin(a) * 10;
    line(bx, by, fx, fy, '#2a1e1a', 3);
    line(bx, by, fx, fy, beam, 2);
    // «голова лошади»
    R(fx - 1, fy - 3, 4, 8, '#2a1e1a');
    R(fx, fy - 2, 2, 6, beam);
    // штанга насоса
    line(fx + 1, fy + 5, fx + 1, py + 28, '#888');
    // противовес
    R(bx - 3, by, 6, 6, '#2a1e1a');
    R(bx - 2, by + 1, 4, 4, '#555');
    R(pvx - 1, pvy - 1, 3, 3, '#222');
    // устье скважины
    R(px + 25, py + 26, 5, 3, '#666');
  },

  storage(px, py, lvl, t, ex) {
    const O = '#3a3a3a';
    const top = py + 12 - lvl * 2;
    R(px + 3, py + 27, 28, 3, 'rgba(0,0,0,.18)');
    R(px + 4, top, 24, py + 29 - top, O);
    R(px + 5, top + 1, 22, py + 27 - top, '#e4e2da');
    R(px + 20, top + 1, 7, py + 27 - top, '#b9b7ae');
    R(px + 5, top + 6, 22, 2, '#c4302b');
    if (lvl >= 2) R(px + 5, top + 12, 22, 2, '#c4302b');
    if (lvl >= 3) R(px + 5, top + 18, 22, 1, '#e8b23a');
    R(px + 6, top - 2, 20, 3, O);
    R(px + 7, top - 1, 18, 2, '#f4f2ea');
    // лестница
    R(px + 8, top + 1, 1, py + 27 - top, '#777');
    R(px + 11, top + 1, 1, py + 27 - top, '#777');
    for (let y = top + 3; y < py + 28; y += 3) R(px + 8, y, 4, 1, '#777');
    // датчик заполнения
    const gy = top + 3, gh = py + 26 - gy;
    R(px + 28, gy - 1, 4, gh + 2, O);
    R(px + 29, gy, 2, gh, '#ddd');
    const f = Math.round(gh * Math.max(0, Math.min(1, (ex && ex.fill) || 0)));
    R(px + 29, gy + gh - f, 2, f, '#1a1a1a');
  },

  exchange(px, py, lvl, t, ex) {
    const O = '#2a2a35';
    R(px + 3, py + 29, 44, 3, 'rgba(0,0,0,.18)');
    R(px + 3, py + 6, 42, 24, O);
    R(px + 4, py + 7, 40, 22, '#ece6d6');
    R(px + 4, py + 25, 40, 4, '#cfc6b0');
    // бегущая строка котировок
    R(px + 4, py + 8, 40, 3, '#111');
    const up = ((ex && ex.trend) || 0) >= 0;
    for (let i = 0; i < 10; i++) {
      const x = ((i * 4 - Math.floor(t * 12)) % 40 + 40) % 40;
      R(px + 4 + x, py + 9, 2, 1, up ? '#3cff6a' : '#ff4a3c');
    }
    // окна
    for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) {
      if (r === 1 && (c === 2 || c === 3)) continue;
      R(px + 7 + c * 6, py + 13 + r * 6, 4, 4, '#3a7fc0');
      R(px + 7 + c * 6, py + 13 + r * 6, 1, 1, '#9fd3ff');
    }
    // дверь
    R(px + 19, py + 19, 10, 10, O);
    R(px + 20, py + 20, 8, 9, '#7a5a2a');
    R(px + 24, py + 20, 1, 9, O);
    if (lvl >= 2) { R(px + 3, py + 6, 2, 24, '#e8b23a'); R(px + 43, py + 6, 2, 24, '#e8b23a'); }
    // вывеска со знаком $
    R(px + 17, py + 0, 14, 7, O);
    R(px + 18, py + 1, 12, 5, lvl >= 3 ? '#e8b23a' : '#2e7d3a');
    const gx = px + 22, gy = py + 1, gc = lvl >= 3 ? '#2a1e1a' : '#fff';
    R(gx, gy, 4, 1, gc); R(gx, gy + 1, 1, 1, gc); R(gx, gy + 2, 4, 1, gc);
    R(gx + 3, gy + 3, 1, 1, gc); R(gx, gy + 4, 4, 1, gc); R(gx + 2, gy - 1, 1, 7, gc);
  },

  barracks(px, py, lvl, t) {
    const O = '#3a2614';
    R(px + 2, py + 28, 44, 3, 'rgba(0,0,0,.18)');
    // стены шатра
    R(px + 4, py + 15, 40, 14, O);
    R(px + 5, py + 16, 38, 12, '#c9ab78');
    for (let i = 0; i < 38; i += 6) R(px + 5 + i, py + 16, 3, 12, '#b8975f');
    // крыша в полоску
    R(px + 12, py + 5, 24, 1, O);
    for (let i = 0; i < 10; i++) R(px + 13 - i, py + 6 + i, 22 + 2 * i, 1, i % 3 === 0 ? '#2a1e14' : '#5a3a22');
    // вход
    for (let i = 0; i < 12; i++) {
      const hw = Math.floor(i / 2);
      R(px + 24 - hw, py + 17 + i, hw * 2 + 1, 1, '#20160e');
    }
    R(px + 4, py + 14, 1, 15, O); R(px + 43, py + 14, 1, 15, O);
    // флаг
    R(px + 40, py - 2, 1, 18, '#555');
    const wave = Math.floor(t * 4) % 2;
    R(px + 41, py - 2 + wave, 6, 4, '#2e8b3a');
    R(px + 41, py - 2 + wave, 2, 4, '#c4302b');
    R(px + 43, py - 1 + wave, 4, 1, '#fff');
    // стойка с копьями
    for (let i = 0; i < lvl + 1; i++) {
      R(px + 7 + i * 3, py + 19, 1, 10, '#8b5a2b');
      R(px + 7 + i * 3, py + 18, 1, 1, '#d0d6dc');
    }
    // мешки с песком
    if (lvl >= 2) for (let i = 0; i < 4; i++) R(px + 30 + i * 3, py + 26, 3, 3, i % 2 ? '#a88f5a' : '#97804f');
  },

  tower(px, py, lvl, t, ex) {
    const O = '#2a1e1a';
    R(px + 1, py + 13, 14, 3, 'rgba(0,0,0,.18)');
    // опоры
    R(px + 3, py + 2, 2, 13, '#6f4520');
    R(px + 11, py + 2, 2, 13, '#6f4520');
    line(px + 4, py + 4, px + 11, py + 12, '#8b5a2b');
    line(px + 11, py + 4, px + 4, py + 12, '#8b5a2b');
    // площадка с мешками
    R(px + 1, py - 3, 14, 6, O);
    R(px + 2, py - 2, 12, 4, lvl >= 2 ? '#8a8f7a' : '#c9ab78');
    for (let i = 0; i < 3; i++) R(px + 2 + i * 4, py - 2, 3, 2, lvl >= 2 ? '#a3a892' : '#b8975f');
    if (lvl >= 3) R(px + 1, py + 2, 14, 1, '#e8b23a');
    // пулемёт поворачивается к цели
    const a = ex.aim != null ? ex.aim : 0;
    const cx = px + 8, cy = py - 4;
    R(cx - 2, cy - 2, 4, 3, '#333');
    line(cx, cy - 1, cx + Math.cos(a) * 7, cy - 1 + Math.sin(a) * 7, '#1a1a1a');
  },

  garage(px, py, lvl, t) {
    const O = '#2e3222';
    R(px + 2, py + 29, 44, 3, 'rgba(0,0,0,.18)');
    const cx = px + 24;
    for (let i = 0; i <= 10; i++) {
      const half = Math.round(Math.sqrt(1 - (i / 11) ** 2) * 22);
      R(cx - half - 1, py + 14 - i, half * 2 + 2, 1, O);
    }
    for (let i = 0; i < 10; i++) {
      const half = Math.round(Math.sqrt(1 - (i / 11) ** 2) * 22) - 1;
      R(cx - half, py + 14 - i, half * 2, 1, i % 3 === 0 ? '#5e634a' : '#6f7458');
    }
    R(px + 1, py + 14, 46, 16, O);
    R(px + 2, py + 15, 44, 14, '#8b8f6e');
    // ворота с полосами
    R(px + 11, py + 16, 26, 14, O);
    for (let y = 0; y < 12; y++) R(px + 12, py + 18 + y, 24, 1, y % 2 ? '#555' : '#4a4a4a');
    R(px + 12, py + 17, 24, 1, '#222');
    for (let i = 0; i < 6; i++) R(px + 12 + i * 4, py + 17, 2, 1, '#f5d742');
    // камуфляж и эмблема
    R(px + 4, py + 18, 4, 3, '#6d7350'); R(px + 40, py + 22, 4, 3, '#6d7350'); R(px + 38, py + 17, 3, 2, '#6d7350');
    R(px + 5, py + 24, 3, 3, '#e8b23a');
    if (lvl >= 2) {
      R(px + 40, py + 0, 1, 9, '#333');
      R(px + 39, py + 0, 3, 1, Math.floor(t * 2) % 2 ? '#ff4a3c' : '#5a1a1a');
    }
    if (lvl >= 3) R(px + 2, py + 28, 44, 1, '#e8b23a');
  },
};

// Площадка новой стройки: фундамент, леса, ящики
function drawConstruction(g, px, py, w, h) {
  bctx = g;
  const pw = w * TILE, ph = h * TILE;
  R(px + 2, py + ph - 8, pw - 4, 6, '#b0905c');
  R(px + 2, py + ph - 8, pw - 4, 1, '#8b6a3a');
  for (let x = px + 3; x < px + pw - 2; x += 8) R(x, py + 6, 1, ph - 8, '#8b5a2b');
  for (let y = py + 8; y < py + ph - 4; y += 7) R(px + 3, y, pw - 6, 1, '#a0703a');
  R(px + 5, py + ph - 13, 7, 6, '#c08a4a'); R(px + 6, py + ph - 11, 5, 1, '#8b5a2b');
  R(px + pw - 12, py + ph - 11, 6, 4, '#c08a4a');
}

// Лёгкие леса поверх здания во время улучшения
function drawScaffold(g, px, py, w, h) {
  bctx = g;
  const pw = w * TILE, ph = h * TILE;
  R(px + 1, py + 4, 1, ph - 4, '#8b5a2b');
  R(px + pw - 2, py + 4, 1, ph - 4, '#8b5a2b');
  R(px + 1, py + 10, pw - 2, 1, '#a0703a');
  R(px + 1, py + ph - 8, pw - 2, 1, '#a0703a');
}

// Руины разрушенного здания с дымом
function drawRubble(g, px, py, pw, ph, t) {
  bctx = g;
  R(px + 2, py + ph - 9, pw - 4, 7, '#5e5040');
  R(px + 4, py + ph - 11, Math.floor(pw / 2), 4, '#7a6a55');
  R(px + pw - 10, py + ph - 12, 6, 5, '#4a3f33');
  R(px + 6, py + ph - 6, 3, 2, '#2a221a');
  const s = Math.floor(t * 2) % 3;
  R(px + pw / 2 - 2, py + ph - 16 - s * 3, 4, 3, 'rgba(70,70,70,.45)');
  R(px + pw / 2 + 1, py + ph - 20 - s * 3, 3, 2, 'rgba(70,70,70,.3)');
}

// Флажок над вражеским зданием (золотой — у главного)
// у баз Гамбургерии — полосатый флажок
function drawPennant(g, x, y, hq, faction) {
  bctx = g;
  R(x, y - 6, 1, 8, '#333');
  if (faction) {
    for (let i = 0; i < 4; i++) R(x + 1, y - 7 + i, 8, 1, i % 2 ? '#f6efe0' : '#d9452b');
    R(x + 1, y - 7, 3, 2, hq ? '#ffcf4a' : '#27407a');
    return;
  }
  R(x + 1, y - 6, 5, 3, hq ? '#e8b23a' : '#b3261e');
}
