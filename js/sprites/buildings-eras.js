// Здания по эпохам. DRAW из buildings.js — это 1970-е, здесь остальные:
// 0 — 1930-е (глина и дерево), 2 — 2020-е (стекло), 3 — 2050-е (белый футуризм),
// 4 — 2100-е и дальше (тёмный неон, цвет меняется с каждой новой эпохой).
// lvl в этих функциях — это «вид» 1..3 внутри эпохи.

let drawEra = 0;     // эпоха здания, которое рисуется сейчас

// Цвета неона: у каждой эпохи после 2100-х свои
function neon(era, light = 62) {
  const h = (185 + Math.max(0, era - LAST_LOOK) * 67) % 360;
  return [`hsl(${h},100%,${light}%)`, `hsl(${(h + 130) % 360},100%,${light + 4}%)`];
}

const shadow = (x, y, w) => R(x, y, w, 3, 'rgba(0,0,0,.2)');
function box(x, y, w, h, fill, line, side) {
  R(x, y, w, h, line);
  R(x + 1, y + 1, w - 2, h - 2, fill);
  if (side) R(x + w - 1 - Math.ceil(w / 4), y + 1, Math.ceil(w / 4), h - 2, side);
}
// окна сеткой; часть горит, рисунок окон постоянный
function panes(x, y, cols, rows, dx, dy, w, h, off, on, t = 0) {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const lit = (r * 7 + c * 13 + r * c * 3 + Math.floor(t / 3 + r * 0.7 + c)) % 5 === 0;
    R(x + c * dx, y + r * dy, w, h, lit ? on : off);
  }
}
function ball(cx, cy, r, c) {
  for (let dy = -r; dy <= r; dy++) { const h = Math.round(Math.sqrt(r * r - dy * dy)); R(cx - h, cy + dy, h * 2 + 1, 1, c); }
}
function ring(cx, cy, rx, ry, c, n = 40, skip = null) {
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; if (skip && skip(a)) continue; R(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, 1, 1, c); }
}
function dollar(x, y, c) {
  R(x, y, 5, 1, c); R(x, y + 1, 1, 1, c); R(x, y + 2, 5, 1, c); R(x + 4, y + 3, 1, 1, c); R(x, y + 4, 5, 1, c); R(x + 2, y - 1, 1, 7, c);
}

// ===== 1930-е: глина, дерево, верёвки =====
const DRAW_1930 = {
  palace(px, py, lvl, t) {
    const O = '#4a3320', clay = '#c99a62', sh = '#a97c48', lt = '#dcb27c';
    shadow(px + 1, py + 45, 46);
    box(px + 4, py + 22, 40, 25, clay, O, sh);
    for (let i = 0; i < 7; i++) R(px + 5 + i * 6, py + 19, 4, 4, O), R(px + 6 + i * 6, py + 20, 2, 3, clay);
    R(px + 8, py + 27, 6, 1, sh); R(px + 32, py + 38, 5, 1, sh); R(px + 10, py + 41, 4, 1, lt);
    // торчащие балки, как в глиняных крепостях
    for (let i = 0; i < 6; i++) R(px + 8 + i * 6, py + 25, 2, 1, O);
    dome(px + 24, py + 21, 8, O); dome(px + 24, py + 21, 7, lt); R(px + 20, py + 16, 2, 2, '#f0d0a0');
    // угловая башня
    box(px + 1, py + 13, 10, 34, clay, O, sh);
    for (let i = 0; i < 3; i++) R(px + 1 + i * 4, py + 11, 2, 3, O);
    R(px + 5, py + 20, 2, 5, O);
    // дверь с навесом из ткани
    R(px + 19, py + 33, 11, 14, O); R(px + 20, py + 34, 9, 13, '#5a3a20'); R(px + 24, py + 34, 1, 13, O);
    for (let i = 0; i < 5; i++) R(px + 17 + i * 3, py + 30, 3, 3, i % 2 ? '#f1ece4' : '#b3261e');
    R(px + 35, py + 31, 4, 5, O); R(px + 36, py + 32, 2, 3, '#e8b23a');
    // флаг
    const w = Math.floor(t * 4) % 2;
    R(px + 5, py + 1, 1, 11, '#6f4520'); R(px + 6, py + 1 + w, 6, 4, '#2e8b3a'); R(px + 6, py + 2 + w, 6, 1, '#fff');
    // кувшины
    R(px + 40, py + 42, 4, 5, '#8b4a2a'); R(px + 41, py + 41, 2, 1, '#8b4a2a');
  },
  derrick(px, py, lvl, t) {
    const a = '#8b5a2b', b = '#6f4520', c = '#a9713c';
    R(px + 2, py + 24, 28, 7, '#7a5a34'); R(px + 3, py + 28, 26, 2, '#4d3a24');
    // деревянная решётчатая вышка
    line(px + 5, py + 26, px + 13, py - 8, b, 2); line(px + 26, py + 26, px + 18, py - 8, b, 2);
    for (let i = 0; i < 4; i++) {
      const y = py + 24 - i * 8, l = px + 6 + i * 2, r = px + 26 - i * 2;
      R(l, y, r - l, 1, a); line(l, y, r - 2, y - 7, c); line(r - 1, y, l + 2, y - 7, c);
    }
    R(px + 11, py - 10, 11, 3, b); R(px + 12, py - 9, 9, 1, c);
    // канат и бур ходят вверх-вниз
    const k = Math.round((Math.sin(t * 3) + 1) * 4);
    R(px + 16, py - 7, 1, 26 + k, '#d8c8a0'); R(px + 15, py + 13 + k, 3, 7, '#333');
    // бочка у вышки
    R(px + 1, py + 22, 6, 8, '#2a1e1a'); R(px + 2, py + 23, 4, 6, '#5a3a20'); R(px + 2, py + 25, 4, 1, '#999');
  },
  storage(px, py, lvl, t, ex) {
    shadow(px + 2, py + 28, 28);
    const full = Math.round(6 * Math.max(0, Math.min(1, ex.fill || 0)));
    const barrel = (x, y, on) => { R(x, y, 9, 11, '#2a1e1a'); R(x + 1, y + 1, 7, 9, '#8b5a2b'); R(x + 5, y + 1, 3, 9, '#6f4520'); R(x + 1, y + 3, 7, 1, '#aaa'); R(x + 1, y + 7, 7, 1, '#aaa'); if (on) R(x + 2, y + 1, 5, 1, '#111'); };
    [[2, 19], [11, 19], [20, 19], [6, 10], [15, 10], [11, 1]].forEach(([x, y], i) => barrel(px + x, py + y, i < full));
    if (lvl >= 2) { R(px + 1, py + 29, 30, 1, '#6f4520'); }
  },
  exchange(px, py, lvl, t, ex) {
    const O = '#3a2614';
    shadow(px + 2, py + 28, 44);
    // базарная лавка с полосатым навесом
    R(px + 4, py + 10, 2, 20, O); R(px + 42, py + 10, 2, 20, O);
    R(px + 6, py + 12, 36, 10, '#7a5230');
    for (let i = 0; i < 11; i++) { R(px + 2 + i * 4, py + 4, 4, 7, i % 2 ? '#f1ece4' : '#2f8a7a'); R(px + 2 + i * 4, py + 11, 3, 1, i % 2 ? '#d8d0c2' : '#1f6a5c'); }
    R(px + 2, py + 3, 44, 1, O);
    // прилавок, весы, мешки
    R(px + 3, py + 21, 42, 9, O); R(px + 4, py + 22, 40, 7, '#a9713c'); R(px + 4, py + 25, 40, 1, '#8b5a2b');
    R(px + 9, py + 15, 1, 6, '#e8b23a'); R(px + 6, py + 15, 7, 1, '#e8b23a'); R(px + 5, py + 17, 3, 1, '#e8b23a'); R(px + 11, py + 17, 3, 1, '#e8b23a');
    R(px + 33, py + 17, 7, 5, '#d8b878'); R(px + 35, py + 16, 3, 1, '#b8975f');
    // меловая доска с графиком
    R(px + 17, py + 11, 14, 10, '#6f4520'); R(px + 18, py + 12, 12, 8, '#22332a');
    const up = (ex.trend || 0) >= 0;
    line(px + 19, py + (up ? 18 : 13), px + 28, py + (up ? 13 : 18), up ? '#8fe58a' : '#ff8a7a');
    R(px + 20, py + 24, 8, 1, '#e8b23a');
  },
};

// ===== 2020-е: стекло, сталь и газоны =====
const GL = { O: '#1d2c3c', a: '#6fb4dc', b: '#4a8ab8', c: '#a9dcf5', on: '#ffe9a0' };
const DRAW_2020 = {
  palace(px, py, lvl, t) {
    shadow(px + 1, py + 45, 47);
    R(px + 1, py + 41, 46, 6, '#5a9a3a'); R(px + 1, py + 41, 46, 1, '#7cc04a');
    // боковые небоскрёбы
    box(px + 3, py + 12 - lvl * 2, 10, 33 + lvl * 2, GL.b, GL.O, '#3a6f98');
    panes(px + 5, py + 15 - lvl * 2, 3, 9 + lvl, 3, 3, 2, 1, GL.c, GL.on, t);
    box(px + 36, py + 6 - lvl * 2, 10, 39 + lvl * 2, GL.b, GL.O, '#3a6f98');
    for (let i = 0; i < 9; i++) R(px + 36 + i, py + 5 - lvl * 2 - Math.floor(i / 2), 1, 2 + Math.floor(i / 2), GL.O);
    panes(px + 38, py + 10 - lvl * 2, 3, 11 + lvl, 3, 3, 2, 1, GL.c, GL.on, t + 2);
    // главная башня: ступени сужаются к шпилю
    const top = py - 12 - lvl * 5, H0 = py + 44 - top;
    const steps = [[18, 1], [14, 0.78], [10, 0.55], [6, 0.3]];
    for (const [w, k] of steps) {
      const h = Math.round(H0 * k), x = px + 24 - w / 2;
      box(x, py + 44 - h, w, h, GL.a, GL.O, GL.b);
      R(x + 2, py + 45 - h, 1, h - 2, GL.c);
    }
    for (let y = top + 6; y < py + 42; y += 4) R(px + 21, y, 6, 1, (Math.floor(y + t) % 5) ? '#d8f2ff' : GL.on);
    R(px + 23, top - 12, 2, 13, '#dfe8ee');
    R(px + 23, top - 13, 2, 2, Math.floor(t * 1.5) % 2 ? '#ff4a3c' : '#7a1a14');
    // вход: золотая арка дворца и фонтан
    dome(px + 24, py + 40, 7, '#a87a1a'); dome(px + 24, py + 40, 6, '#ffcf4a');
    R(px + 17, py + 40, 14, 6, '#fff4d8'); R(px + 22, py + 41, 4, 5, '#3a2a1a');
    for (const x of [6, 39]) { R(px + x, py + 44, 5, 2, '#5ac8f0'); R(px + x + 2, py + 41 - Math.floor(t * 6 + x) % 3, 1, 3, '#d8f6ff'); }
  },
  derrick(px, py, lvl, t) {
    R(px + 1, py + 23, 30, 8, '#7d8a94'); R(px + 1, py + 23, 30, 1, '#a9b6c0');
    for (let i = 0; i < 7; i++) R(px + 2 + i * 4, py + 28, 2, 2, i % 2 ? '#222' : '#f5c542');
    // стальная вышка
    line(px + 8, py + 24, px + 13, py - 8, '#d8e0e6', 1); line(px + 24, py + 24, px + 19, py - 8, '#a9b6c0', 1);
    for (let i = 0; i < 6; i++) { const y = py + 22 - i * 5; R(px + 9 + i, y, 15 - i * 2, 1, i % 2 ? '#e0552f' : '#fff'); if (i < 5) line(px + 9 + i, y, px + 22 - i, y - 5, '#8a98a4'); }
    R(px + 12, py - 10, 9, 3, '#e0552f'); R(px + 13, py - 9, 7, 1, '#ff9a6a');
    const k = Math.floor(t * 14) % 10; R(px + 16, py - 7, 1, 31, '#444'); R(px + 14, py - 5 + k * 2, 5, 3, '#f5c542');
    // модуль управления и факел
    box(px + 1, py + 14, 8, 10, '#f4f6f8', '#3a4650', '#c8d2da'); R(px + 3, py + 17, 4, 2, '#4a9ad8');
    R(px + 28, py + 6, 1, 18, '#6a7680');
    const f = Math.floor(t * 10) % 3; R(px + 27, py + 3 - f, 3, 3 + f, '#ff9a3a'); R(px + 28, py + 4 - f, 1, 2, '#ffe680');
  },
  storage(px, py, lvl, t, ex) {
    shadow(px + 1, py + 28, 30);
    const f = Math.max(0, Math.min(1, ex.fill || 0));
    const sphere = (cx, cy, r) => {
      R(cx - r + 1, cy + 2, 1, r + 3, '#6a7680'); R(cx + r - 1, cy + 2, 1, r + 3, '#6a7680');
      ball(cx, cy, r, '#3a4650'); ball(cx, cy, r - 1, '#f4f6f8'); ball(cx + 1, cy + 2, r - 3, '#dbe3e9');
      R(cx - r + 2, cy, r * 2 - 3, 2, '#e0552f'); R(cx - 3, cy - r + 3, 3, 1, '#fff');
    };
    sphere(px + 21, py + 9 - lvl, 8); sphere(px + 9, py + 18, 8);
    R(px + 17, py + 24, 12, 5, '#7d8a94'); R(px + 18, py + 25, 10, 3, '#1a1a1a'); R(px + 18, py + 25, Math.round(10 * f), 3, '#f5a623');
  },
  exchange(px, py, lvl, t, ex) {
    const up = (ex.trend || 0) >= 0;
    shadow(px + 2, py + 29, 45);
    box(px + 3, py - 4 - lvl * 3, 13, 34 + lvl * 3, GL.a, GL.O, GL.b);
    panes(px + 5, py - 1 - lvl * 3, 3, 9 + lvl, 4, 3, 2, 1, GL.c, GL.on, t);
    box(px + 33, py - 9 - lvl * 3, 12, 39 + lvl * 3, GL.b, GL.O, '#3a6f98');
    panes(px + 35, py - 6 - lvl * 3, 3, 11 + lvl, 3, 3, 2, 1, GL.c, GL.on, t + 1);
    box(px + 13, py + 5, 23, 25, '#e9eff3', GL.O, '#c8d2da');
    // экран с живым графиком
    R(px + 15, py + 7, 19, 12, '#0c1420');
    let prev = 6;
    for (let i = 0; i < 9; i++) {
      const v = 6 + Math.round(Math.sin(i * 1.3 + Math.floor(t * 2)) * 2) + (up ? 2 - i / 2 : i / 2 - 2);
      line(px + 16 + i * 2 - (i ? 2 : 0), py + 8 + prev, px + 16 + i * 2, py + 8 + v, up ? '#3cff6a' : '#ff4a3c'); prev = v;
    }
    R(px + 15, py + 20, 19, 2, '#111'); for (let i = 0; i < 5; i++) R(px + 15 + ((i * 4 + Math.floor(t * 10)) % 19), py + 20, 2, 1, '#ffd84a');
    R(px + 21, py + 23, 7, 7, '#2b4a6b'); R(px + 24, py + 23, 1, 7, GL.c);
    // золотой знак доллара на крыше
    R(px + 19, py - 5, 11, 10, '#8a5f10'); R(px + 20, py - 4, 9, 8, '#ffcf4a'); dollar(px + 22, py - 2, '#5a3a08');
  },
  barracks(px, py, lvl, t) {
    const O = '#2e3830';
    shadow(px + 1, py + 28, 46);
    box(px + 2, py + 10, 44, 20, '#b9b39a', O, '#a19b82');
    R(px + 3, py + 11, 42, 2, '#d3cdb4');
    for (let i = 0; i < 4; i++) { R(px + 6 + i * 7, py + 16, 5, 4, O); R(px + 7 + i * 7, py + 17, 3, 2, '#7cc4f2'); }
    R(px + 35, py + 17, 8, 13, O); R(px + 36, py + 18, 6, 12, '#5a6a52');
    for (let i = 0; i < 9; i++) R(px + 4 + i * 3, py + 26, 3, 3, i % 2 ? '#8a8f6a' : '#757a58');
    // вертолётная площадка на крыше
    R(px + 5, py + 4, 18, 7, '#4a5560'); R(px + 10, py + 5, 1, 5, '#fff'); R(px + 16, py + 5, 1, 5, '#fff'); R(px + 10, py + 7, 7, 1, '#fff');
    // вращающийся радар
    const a = Math.cos(t * 1.8), w = Math.max(1, Math.round(Math.abs(a) * 5));
    R(px + 34, py + 2, 1, 9, '#5a6670'); R(px + 34 - w, py - 2, w * 2 + 1, 5, '#e9eff3'); R(px + 34 - w, py + 1, w * 2 + 1, 1, '#a9b6c0');
    if (lvl >= 2) { R(px + 43, py - 2, 1, 12, '#444'); R(px + 43, py - 3, 1, 1, Math.floor(t * 2) % 2 ? '#ff4a3c' : '#5a1a1a'); }
  },
  tower(px, py, lvl, t, ex) {
    const a = ex.aim != null ? ex.aim : 0;
    shadow(px + 1, py + 13, 14);
    box(px + 3, py + 1, 10, 14, '#aab0a8', '#2e3830', '#8a9088'); R(px + 5, py + 6, 6, 1, '#6a7068');
    R(px + 1, py - 2, 14, 4, '#2e3830'); R(px + 2, py - 1, 12, 2, lvl >= 3 ? '#e8b23a' : '#7a8478');
    const cx = px + 8, cy = py - 5;
    ball(cx, cy, 3, '#2e3830'); ball(cx, cy, 2, '#6a7a6a');
    line(cx, cy - 1, cx + Math.cos(a) * 8, cy - 1 + Math.sin(a) * 8, '#1a1a1a'); line(cx, cy + 1, cx + Math.cos(a) * 8, cy + 1 + Math.sin(a) * 8, '#1a1a1a');
  },
  garage(px, py, lvl, t) {
    const O = '#26303a';
    shadow(px + 1, py + 29, 46);
    box(px + 1, py + 6, 46, 24, '#dfe6ea', O, '#bcc7ce');
    R(px + 1, py + 3, 46, 4, O); R(px + 2, py + 4, 44, 2, '#8a98a4');
    // стеклянная витрина с бронемашиной внутри и ворота
    R(px + 4, py + 11, 17, 18, O); R(px + 5, py + 12, 15, 17, '#9fd3ee'); R(px + 6, py + 13, 1, 14, '#e4f6ff');
    R(px + 7, py + 22, 11, 4, '#b39a5c'); R(px + 9, py + 20, 6, 2, '#b39a5c'); R(px + 8, py + 26, 3, 2, '#222'); R(px + 14, py + 26, 3, 2, '#222');
    R(px + 24, py + 10, 20, 20, O); for (let y = 0; y < 9; y++) R(px + 25, py + 12 + y * 2, 18, 1, '#5a6670');
    for (let i = 0; i < 6; i++) R(px + 25 + i * 3, py + 11, 2, 1, Math.floor(t * 4) % 6 === i ? '#ffe680' : '#7a5a10');
    R(px + 31, py + 5, 7, 1, '#ffcf4a');
    if (lvl >= 2) { R(px + 6, py - 3, 12, 6, '#8a98a4'); R(px + 7, py - 2, 10, 1, '#c8d2da'); }
  },
};

// ===== 2050-е: белые изгибы, зелень и голубой свет =====
const FU = { O: '#4a6478', w: '#f4fbff', s: '#cfe2ec', g: '#5cc46a', b: '#35d6ff', d: '#1b5a7a' };
const DRAW_2050 = {
  palace(px, py, lvl, t) {
    shadow(px + 1, py + 45, 47);
    R(px + 1, py + 41, 46, 6, '#dff0f6'); R(px + 1, py + 41, 46, 1, FU.b);
    // две закрученные башни с садами
    const tw = (cx, h, ph) => {
      for (let i = 0; i < h; i++) {
        const x = Math.round(cx + Math.sin(i * 0.09 + ph) * 3), w = 5 - Math.floor(i / h * 2.5);
        R(x - w - 1, py + 43 - i, w * 2 + 3, 1, FU.O); R(x - w, py + 43 - i, w * 2 + 1, 1, i % 9 < 2 ? FU.g : i % 9 === 4 ? FU.b : FU.w);
        R(x + w - 1, py + 43 - i, 2, 1, i % 9 < 2 ? '#3f9a4c' : FU.s);
      }
      return [Math.round(cx + Math.sin(h * 0.09 + ph) * 3), py + 43 - h];
    };
    const [ax, ay] = tw(px + 13, 44 + lvl * 4, 0), [bx, by] = tw(px + 35, 56 + lvl * 5, 2.4);
    R(ax, ay - 5, 1, 6, FU.O); R(bx, by - 7, 1, 8, FU.O);
    // мост между башнями и шар-дворец
    R(px + 15, py + 14, 18, 3, FU.O); R(px + 15, py + 15, 18, 1, FU.b);
    ball(px + 24, py + 33, 12, FU.O); ball(px + 24, py + 33, 11, FU.w); ball(px + 26, py + 35, 8, FU.s);
    R(px + 13, py + 32, 23, 3, FU.d); for (let i = 0; i < 6; i++) R(px + 14 + (i * 4 + Math.floor(t * 6)) % 22, py + 33, 2, 1, FU.b);
    R(px + 21, py + 39, 7, 7, FU.O); R(px + 22, py + 40, 5, 6, FU.b);
    // кольцо вокруг высокой башни
    ring(bx, by + 8 + Math.sin(t * 1.5) * 2, 10, 3, '#ffcf4a', 34);
    // дроны
    for (let i = 0; i < lvl; i++) { const a = t * 0.9 + i * 2.1; R(px + 24 + Math.cos(a) * 25, py - 2 + Math.sin(a * 1.3) * 8, 3, 1, '#34506a'); R(px + 25 + Math.cos(a) * 25, py - 1 + Math.sin(a * 1.3) * 8, 1, 1, '#ff5a7a'); }
  },
  derrick(px, py, lvl, t) {
    R(px + 1, py + 22, 30, 8, FU.O); R(px + 2, py + 23, 28, 6, FU.w); R(px + 2, py + 27, 28, 2, FU.s);
    R(px + 13, py - 8, 7, 32, FU.O); R(px + 14, py - 7, 5, 31, '#0f3a52');
    // свет бежит по шахте вверх
    for (let i = 0; i < 5; i++) { const y = 23 - ((i * 7 + t * 16) % 30); R(px + 14, py + y, 5, 2, i % 2 ? FU.b : '#1a1a2a'); }
    for (let i = 0; i < 3; i++) { const y = py + 17 - i * 9 + Math.sin(t * 2 + i) * 1.5; ring(px + 16, y, 9 - i * 1.5, 2.5, FU.O, 34); ring(px + 16, y - 1, 9 - i * 1.5, 2.5, i === 1 ? '#ffcf4a' : FU.w, 34); }
    ball(px + 16, py - 9, 4, FU.O); ball(px + 16, py - 9, 3, FU.w); R(px + 15, py - 10, 3, 2, FU.b);
    R(px + 4, py + 19, 5, 4, FU.g); R(px + 24, py + 19, 5, 4, FU.g);
  },
  storage(px, py, lvl, t, ex) {
    shadow(px + 2, py + 28, 28);
    const f = Math.max(0, Math.min(1, ex.fill || 0)), top = py + 3 - lvl * 2, h = py + 26 - top;
    const tank = (x) => {
      R(x, top, 12, h + 2, FU.O); R(x + 1, top + 1, 10, h, '#c8f0fb');
      const o = Math.round((h - 2) * f); R(x + 1, top + 1 + h - o, 10, o, '#1c1430');
      if (o > 1) R(x + 1 + Math.floor(t * 4) % 3 * 3, top + 1 + h - o, 4, 1, '#8a6cff');
      R(x + 2, top + 2, 1, h - 3, '#fff');
      R(x - 1, top - 3, 14, 4, FU.O); R(x, top - 2, 12, 2, FU.w); R(x - 1, top + h, 14, 4, FU.O); R(x, top + h + 1, 12, 2, FU.b);
    };
    tank(px + 3); tank(px + 17);
  },
  exchange(px, py, lvl, t, ex) {
    const up = (ex.trend || 0) >= 0, c = up ? '#2ee88a' : '#ff5a7a';
    shadow(px + 2, py + 29, 45);
    for (let i = 0; i <= 12; i++) { const h = Math.round(Math.sqrt(1 - (i / 13) ** 2) * 22); R(px + 24 - h - 1, py + 27 - i, h * 2 + 2, 1, FU.O); R(px + 24 - h, py + 27 - i, h * 2, 1, i % 5 === 2 ? FU.b : FU.w); }
    R(px + 2, py + 27, 44, 3, FU.O); R(px + 3, py + 28, 42, 1, FU.s);
    R(px + 20, py + 20, 9, 9, FU.O); R(px + 21, py + 21, 7, 8, FU.d);
    // голограмма: луч, знак доллара и столбики котировок
    bctx.globalAlpha *= 0.35; for (let i = 0; i < 18; i++) R(px + 23 - Math.floor(i / 2), py + 13 - i, 3 + i, 1, FU.b); bctx.globalAlpha /= 0.35;
    const y = py - 8 + Math.round(Math.sin(t * 2)); dollar(px + 22, y, '#ffe27a');
    for (let i = 0; i < 4 + lvl; i++) { const h = 3 + (up ? i : 6 - i) + Math.round(Math.sin(t * 2 + i) + 1); R(px + 3 + i * 3, py + 10 - h, 2, h, c); }
    for (let i = 0; i < 4; i++) R(px + 35 + i * 3, py + 4 + (up ? 3 - i : i), 2, 2, c);
  },
  barracks(px, py, lvl, t) {
    shadow(px + 1, py + 28, 46);
    const d = (cx, r) => { dome(cx, py + 28, r + 1, FU.O); dome(cx, py + 28, r, FU.w); dome(cx + 2, py + 28, r - 4, FU.s); R(cx - r + 1, py + 23, r * 2 - 2, 2, FU.d); for (let i = 0; i < 3; i++) R(cx - r + 2 + (i * 6 + Math.floor(t * 5)) % (r * 2 - 5), py + 23, 2, 1, FU.b); };
    d(px + 12, 10); d(px + 36, 10); d(px + 24, 15 + lvl);
    R(px + 1, py + 28, 46, 2, FU.O);
    // шлюз с силуэтом экзоскелета
    R(px + 19, py + 17, 11, 12, FU.O); R(px + 20, py + 18, 9, 11, '#0f3a52');
    R(px + 23, py + 19, 3, 3, FU.b); R(px + 22, py + 22, 5, 4, '#dff0f6'); R(px + 22, py + 26, 2, 3, '#dff0f6'); R(px + 25, py + 26, 2, 3, '#dff0f6');
    R(px + 23, py + 5 - lvl, 2, 7, FU.O); R(px + 22, py + 4 - lvl, 4, 2, Math.floor(t * 2) % 2 ? '#ff5a7a' : FU.b);
  },
  tower(px, py, lvl, t, ex) {
    const a = ex.aim != null ? ex.aim : 0, cx = px + 8, cy = py - 4;
    shadow(px + 2, py + 13, 12);
    R(px + 3, py + 11, 10, 4, FU.O); R(px + 4, py + 12, 8, 2, FU.w);
    R(px + 6, py - 1, 4, 13, FU.O); R(px + 7, py, 2, 12, FU.w);
    ball(cx, cy, 5, FU.O); ball(cx, cy, 4, FU.w); ball(cx, cy, 2, lvl >= 3 ? '#ffcf4a' : FU.b);
    line(cx + Math.cos(a) * 4, cy + Math.sin(a) * 4, cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, '#ff5a7a', 2);
  },
  garage(px, py, lvl, t) {
    shadow(px + 1, py + 29, 46);
    for (let i = 0; i < 20; i++) { const o = Math.max(0, i - 13) * 2; R(px + 1 + o, py + 27 - i, 46 - o * 2, 1, FU.O); R(px + 2 + o, py + 27 - i, 44 - o * 2, 1, i > 16 ? FU.w : i % 6 === 5 ? FU.b : FU.w); }
    R(px + 1, py + 27, 46, 3, FU.O); R(px + 2, py + 28, 44, 1, FU.s);
    R(px + 9, py + 13, 30, 16, FU.O); R(px + 10, py + 14, 28, 15, '#0f3a52');
    // ховер внутри парит на подушке
    const y = py + 19 + Math.round(Math.sin(t * 3)); R(px + 16, y, 16, 4, '#dff0f6'); R(px + 20, y - 2, 8, 2, FU.b); R(px + 17, y + 5, 14, 1, FU.b);
    // посадочные огни
    for (let i = 0; i < 7; i++) R(px + 10 + i * 4, py + 29, 2, 1, Math.floor(t * 8) % 7 === i ? '#fff' : FU.b);
    if (lvl >= 2) { R(px + 4, py + 2, 1, 8, FU.O); R(px + 3, py + 1, 3, 1, '#ff5a7a'); }
  },
};

// ===== 2100-е и дальше: тёмный неон, антигравитация =====
const DK = { O: '#0b0a1c', a: '#1c1a3a', b: '#2c2958', c: '#3f3a7a' };
const DRAW_2100 = {
  palace(px, py, lvl, t) {
    const [n, m] = neon(drawEra), fl = Math.round(Math.sin(t * 1.4) * 2);
    // светящееся основание, над ним парит дворец
    ring(px + 24, py + 43, 22, 4, n, 70); ring(px + 24, py + 43, 15, 2.5, m, 50);
    bctx.globalAlpha *= 0.3; for (let i = 0; i < 12; i++) R(px + 12 + i, py + 31 + i, 24 - i * 2, 1, n); bctx.globalAlpha /= 0.3;
    const b = py + 31 + fl, h = 46 + lvl * 7;
    for (let i = 0; i < 8; i++) { R(px + 6 + i * 2, b + i, 36 - i * 4, 1, DK.O); R(px + 7 + i * 2, b + i, 34 - i * 4, 1, i === 2 ? m : DK.b); }
    // боковые кристаллы
    for (const [x, hh] of [[8, 24], [35, 30]]) for (let i = 0; i < hh; i++) { const w = i < hh - 6 ? 4 : Math.max(0, Math.ceil((hh - i) * 4 / 6)); R(px + x + 4 - w - 1, b - i, w * 2 + 2, 1, DK.O); if (w) { R(px + x + 4 - w, b - i, w * 2, 1, i % 6 === 3 ? n : DK.a); R(px + x + 4, b - i, w, 1, i % 6 === 3 ? n : DK.b); } }
    // главный шпиль
    for (let i = 0; i < h; i++) {
      const w = Math.max(0, Math.round((1 - i / h) ** 0.7 * 10));
      R(px + 24 - w - 1, b - i, w * 2 + 2, 1, DK.O);
      if (w) { R(px + 24 - w, b - i, w * 2, 1, DK.b); R(px + 24, b - i, w, 1, DK.c); }
      if ((i + Math.floor(t * 8)) % 8 === 0 && w) R(px + 24 - w, b - i, w * 2, 1, n);
    }
    R(px + 21, b - 9, 6, 9, DK.O); R(px + 22, b - 8, 4, 8, m);
    // кольца и голографический полумесяц
    ring(px + 24, b - h * 0.45, 14, 4, m, 50, a => Math.sin(a) < -0.3); ring(px + 24, b - h * 0.68, 9, 2.5, n, 36, a => Math.sin(a) < -0.3);
    const cy = b - h - 7; ball(px + 24, cy, 5, '#ffe27a'); ball(px + 26, cy - 1, 4, DK.O); R(px + 26, cy - 1, 1, 1, '#fff');
  },
  derrick(px, py, lvl, t) {
    const [n, m] = neon(drawEra);
    R(px + 2, py + 23, 28, 7, DK.O); R(px + 3, py + 24, 26, 5, DK.a); R(px + 3, py + 26, 26, 1, n);
    // портал: нефть качают из других времён
    const cx = px + 16, cy = py + 7;
    ball(cx, cy, 12, DK.O); ball(cx, cy, 10, '#120a2a');
    for (let i = 0; i < 26; i++) { const a = i * 0.55 + t * 2.4, r = 10 * (1 - i / 26); R(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2, 1, i % 3 ? n : m); }
    ring(cx, cy, 11.5, 11.5, n, 70); ring(cx, cy, 13, 13, DK.c, 80);
    R(px + 14, py + 19, 5, 6, DK.b);
    const k = (t * 1.6) % 1; R(cx - 1, cy + 8 + k * 9, 3, 3, '#050508'); R(cx, cy + 8 + k * 9, 1, 1, m);
    for (const x of [3, 25]) { R(px + x, py + 12, 4, 13, DK.O); R(px + x + 1, py + 13, 2, 11, DK.c); R(px + x + 1, py + 13 + Math.floor(t * 6) % 10, 2, 2, m); }
  },
  storage(px, py, lvl, t, ex) {
    const [n, m] = neon(drawEra), f = Math.max(0, Math.min(1, ex.fill || 0));
    ring(px + 16, py + 27, 14, 3, n, 50);
    const cy = py + 12 - lvl + Math.sin(t * 1.7) * 1.5, r = 10 + lvl;
    ball(px + 16, cy, r + 1, DK.O); ball(px + 16, cy, r, DK.a);
    // сфера с нефтяной плазмой
    for (let dy = -r; dy <= r; dy++) { if ((dy + r) / (2 * r) < 1 - f) continue; const h = Math.round(Math.sqrt(r * r - dy * dy)); R(px + 16 - h, cy + dy, h * 2 + 1, 1, (dy + Math.floor(t * 5)) % 5 === 0 ? m : '#5a2a9a'); }
    ring(px + 16, cy, r + 3, 3, n, 46, a => Math.sin(a) < -0.2);
    R(px + 11, cy - r + 4, 3, 2, 'rgba(255,255,255,.6)');
    R(px + 5, py + 22, 3, 7, DK.O); R(px + 24, py + 22, 3, 7, DK.O); R(px + 6, py + 23, 1, 5, m); R(px + 25, py + 23, 1, 5, m);
  },
  exchange(px, py, lvl, t, ex) {
    const [n, m] = neon(drawEra), up = (ex.trend || 0) >= 0, c = up ? '#3cffa0' : '#ff4a7a';
    ring(px + 24, py + 27, 21, 3.5, n, 66);
    R(px + 5, py + 20, 38, 9, DK.O); R(px + 6, py + 21, 36, 7, DK.a); R(px + 6, py + 24, 36, 1, c);
    for (let i = 0; i < 7; i++) R(px + 6 + (i * 6 + Math.floor(t * 14)) % 35, py + 26, 3, 1, m);
    // парящий куб с голограммой
    const y = py - 7 - lvl + Math.round(Math.sin(t * 1.8) * 2), w = 9 + Math.round(Math.abs(Math.sin(t * 0.9)) * 3);
    R(px + 24 - w - 1, y, w * 2 + 2, 22, n); R(px + 24 - w, y + 1, w * 2, 20, DK.O); R(px + 24 - w + 1, y + 2, w * 2 - 2, 18, DK.b);
    dollar(px + 22, y + 5, '#ffe27a');
    line(px + 24 - w + 2, y + (up ? 17 : 13), px + 24 + w - 3, y + (up ? 13 : 17), c);
    for (const x of [4, 39]) { R(px + x, py + 4, 5, 18, DK.O); R(px + x + 1, py + 5, 3, 16, DK.b); R(px + x + 1, py + 6 + Math.floor(t * 9 + x) % 14, 3, 1, n); }
  },
  barracks(px, py, lvl, t) {
    const [n, m] = neon(drawEra);
    shadow(px + 1, py + 28, 46);
    for (let i = 0; i < 19 + lvl; i++) { const w = 22 - i; R(px + 24 - w - 1, py + 28 - i, w * 2 + 2, 1, DK.O); R(px + 24 - w, py + 28 - i, w * 2, 1, i % 5 === 4 ? n : DK.a); R(px + 24, py + 28 - i, w, 1, i % 5 === 4 ? n : DK.b); }
    R(px + 19, py + 16, 11, 13, DK.O); R(px + 20, py + 17, 9, 12, m); R(px + 23, py + 19, 3, 10, DK.O); R(px + 22, py + 21, 5, 4, DK.O);
    // силовой купол
    bctx.globalAlpha *= 0.55 + 0.25 * Math.sin(t * 3); for (let a = Math.PI; a < Math.PI * 2; a += 0.05) R(px + 24 + Math.cos(a) * 24, py + 28 + Math.sin(a) * (24 + lvl), 1, 1, n); bctx.globalAlpha /= 0.55 + 0.25 * Math.sin(t * 3);
    R(px + 23, py + 3 - lvl, 3, 5, '#ffe27a');
  },
  tower(px, py, lvl, t, ex) {
    const [n, m] = neon(drawEra), cx = px + 8, cy = py - 6 + Math.round(Math.sin(t * 2.5));
    ring(cx, py + 13, 7, 2, n, 26);
    for (let i = 0; i < 13; i++) { const w = 1 + Math.floor(i / 4); R(cx - w - 1, py + i, w * 2 + 2, 1, DK.O); R(cx - w, py + i, w * 2, 1, i % 4 === 1 ? n : DK.b); }
    ball(cx, cy, 5, DK.O); ball(cx, cy, 4, m); ball(cx, cy, 2, '#fff');
    // разряды
    for (let i = 0; i < 1 + lvl; i++) { const a = ex.aim != null && i === 0 ? ex.aim : t * 5 + i * 2; line(cx + Math.cos(a) * 4, cy + Math.sin(a) * 4, cx + Math.cos(a + 0.2) * 8, cy + Math.sin(a + 0.2) * 8, n); }
  },
  garage(px, py, lvl, t) {
    const [n, m] = neon(drawEra);
    ring(px + 24, py + 27, 22, 3.5, n, 66);
    box(px + 2, py + 8, 44, 20, DK.a, DK.O, DK.b);
    for (let i = 0; i < 6; i++) { R(px + 2 + i * 2, py + 7 - i, 44 - i * 4, 1, DK.O); R(px + 3 + i * 2, py + 7 - i, 42 - i * 4, 1, DK.b); }
    R(px + 2, py + 8, 44, 1, m); R(px + 5, py + 12, 2, 14, n); R(px + 41, py + 12, 2, 14, n);
    // ворота-портал, из них вылетает машина
    R(px + 10, py + 11, 28, 18, DK.O); for (let y = 0; y < 16; y++) R(px + 11, py + 12 + y, 26, 1, (y + Math.floor(t * 10)) % 4 ? '#1a0f3a' : '#4a2a8a');
    const y = py + 19 + Math.round(Math.sin(t * 3)); R(px + 15, y, 18, 4, DK.c); R(px + 20, y - 3, 8, 3, n); R(px + 17, y + 4, 14, 1, m);
    if (lvl >= 2) R(px + 22, py - 4, 4, 6, '#ffe27a');
  },
};

const ERA_DRAW = [{ ...DRAW, ...DRAW_1930 }, DRAW, DRAW_2020, DRAW_2050, DRAW_2100];

// Общий вход: рисует здание в облике нужной эпохи (по умолчанию — текущей)
function drawBuilding(g, type, px, py, lvl, t, extra = {}) {
  bctx = g;
  const era = extra.era != null ? extra.era : S ? S.era : 0;
  drawEra = era;
  ERA_DRAW[eraLook(era)][type](px, py, extra.era != null ? Math.min(3, lvl) : lookTier(era, lvl), t || 0, extra);
}
