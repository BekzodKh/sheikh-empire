// Фон страницы: пиксельная пустыня на закате за игровым полем.
// Рисуется в низком разрешении и растягивается без сглаживания, как сама игра.
// Статичная часть (небо, солнце, дюны, дворец, пальмы) кэшируется,
// поверх неё ~12 раз в секунду рисуются звёзды, вышки-качалки, факел и караван.

(function () {
  const view = document.getElementById('bg');
  if (!view) return;
  const vctx = view.getContext('2d');
  const base = document.createElement('canvas');
  const bctx2 = base.getContext('2d');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // небо и дюны по эпохам: закат 1930-х → розовый закат 70-х → огни большого города → бирюза → неон
  const SUNSET = ['#0b0820', '#120c2c', '#1c1138', '#2a1642', '#3c1b4a', '#55204c', '#72284c',
                  '#923346', '#b0443e', '#cb5e38', '#e07d38', '#eea042'];
  const THEMES = [
    { sky: SUNSET, far: '#6a2c46', mid: '#3c1830', near: '#1e0c18' },
    { sky: SUNSET, far: '#7a3040', mid: '#44202c', near: '#220f16' },
    { sky: ['#060a1c', '#0a1230', '#101c44', '#182a58', '#24386a', '#384678', '#56527e', '#7c5e7c', '#a46c74', '#c87e68', '#e4965e', '#f6b45c'], far: '#2c3a5c', mid: '#18223e', near: '#0c1224' },
    { sky: ['#04121c', '#062230', '#083444', '#0c4858', '#125e6c', '#1c7680', '#2e9094', '#48a8a4', '#6cc0b2', '#98d6be', '#c4e8c8', '#ecf6d0'], far: '#1c5a68', mid: '#0e3844', near: '#061e28' },
    { sky: ['#05030f', '#0a0620', '#120a34', '#1c0e4a', '#2a1262', '#3c167a', '#541a8e', '#70209c', '#8e2aa4', '#ae38a8', '#cc4eaa', '#e86cb0'], far: '#2e1260', mid: '#180a3a', near: '#0a0420' },
  ];
  let look = 0, FAR = THEMES[0].far, MID = THEMES[0].mid, NEAR = THEMES[0].near;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  let w = 0, h = 0, horizon = 0, stars = [], jacks = [], flare = null, seed = 1;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  let SKY_RGB = SUNSET.map(hex);

  // профили дюн: высота земли для каждого столбца
  const dune = (x, y0, a1, f1, p1, a2, f2, p2) => Math.round(y0 + a1 * Math.sin(x * f1 + p1) + a2 * Math.sin(x * f2 + p2));
  const farY = x => dune(x, horizon + 2, h * 0.025, 0.021, 1.3, h * 0.012, 0.067, 0.4);
  const midY = x => dune(x, h * 0.84, h * 0.03, 0.016, 4.1, h * 0.012, 0.052, 2.2);
  const nearY = x => dune(x, h * 0.93, h * 0.022, 0.012, 0.7, h * 0.008, 0.045, 5.0);

  function fillGround(g, fn, color) {
    g.fillStyle = color;
    for (let x = 0; x < w; x++) { const y = fn(x); g.fillRect(x, y, 1, h - y); }
  }
  function line(g, x0, y0, x1, y1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      g.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  // пальма — нарисованный вручную пиксельный спрайт
  const PALM = [
    '....####.####....',
    '..######.######..',
    '.###...#####..###',
    '##....#######...#',
    '#...##..#..##...#',
    '...#....#....#...',
    '........#........',
    '........#........',
    '.......##........',
    '.......#.........',
    '.......#.........',
    '.......##........',
    '........#........',
    '........#........',
    '........##.......',
    '.......####......',
  ];
  function drawPalm(g, x, gy, s, color) {
    const k = Math.max(1, Math.round(s));
    g.fillStyle = color;
    const ox = x - 8 * k, oy = gy - PALM.length * k;
    for (let r = 0; r < PALM.length; r++) for (let c = 0; c < PALM[r].length; c++)
      if (PALM[r][c] === '#') g.fillRect(ox + c * k, oy + r * k, k, k);
  }

  function drawPalace(g, cx, gy, s, color) {
    g.fillStyle = color;
    const bw = 30 * s, bh = 12 * s;
    g.fillRect(cx - bw / 2, gy - bh, bw, bh + 4);
    const r = 8 * s;                                   // купол
    for (let y = -r; y <= 0; y++) {
      const half = Math.round(Math.sqrt(r * r - y * y));
      g.fillRect(cx - half, gy - bh + y, half * 2, 1);
    }
    g.fillRect(cx, gy - bh - r - 4 * s, 1, 4 * s);     // шпиль
    g.fillRect(cx - 1, gy - bh - r - 4 * s, 3, 1);
    [-1, 1].forEach(side => {                          // минареты
      const mx = cx + side * (bw / 2 + 2 * s);
      g.fillRect(mx - 1 * s, gy - 30 * s, 3 * s, 30 * s + 4);
      g.fillRect(mx - 2 * s, gy - 22 * s, 5 * s, 2 * s);
      for (let i = 0; i < 4 * s; i++) g.fillRect(mx - 1 * s + Math.floor(i / 2), gy - 30 * s - i, Math.max(1, 3 * s - i), 1);
    });
    g.fillStyle = '#ffcf6a';                           // тёплые окна
    for (let i = -2; i <= 2; i++) if (i) g.fillRect(cx + i * 5 * s - 1, gy - bh / 2 - 1, 2, 3);
  }

  function drawSun(g, cx, cy, r) {
    for (let y = -r; y <= r; y++) {
      // в нижней половине — полосы, как у ретро-солнца
      if (y > 0 && (y % 4 === 1 || (y > r * 0.5 && y % 3 === 0))) continue;
      const half = Math.round(Math.sqrt(r * r - y * y));
      const t = (y + r) / (2 * r);
      g.fillStyle = t < 0.4 ? '#ffe68a' : t < 0.7 ? '#ffc65a' : '#ff9a48';
      g.fillRect(cx - half, cy + y, half * 2, 1);
    }
  }

  function drawMoon(g, cx, cy, r) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const inA = x * x + y * y <= r * r;
      const ox = x - r * 0.55, oy = y + r * 0.25;
      const inB = ox * ox + oy * oy <= (r * 0.9) * (r * 0.9);
      if (inA && !inB) { g.fillStyle = (x + y) % 5 === 0 ? '#e9dcb0' : '#fff3c8'; g.fillRect(cx + x, cy + y, 1, 1); }
    }
  }

  // Силуэт города на горизонте: чем дальше эпоха, тем выше башни
  function drawSkyline(g, s) {
    if (look < 1) return;
    seed = 99;
    const n = look === 1 ? 9 : 34, glow = ['', '#ffcf6a', '#ffe08a', '#7cf0ff', '#ff7ae0'][look];
    for (let i = 0; i < n; i++) {
      const x = Math.round((i + rnd() * 0.8) / n * w), mid = 1 - Math.abs(x / w - 0.5) * 1.3;
      const bw = Math.round((4 + rnd() * 6) * s), bh = Math.round((look === 1 ? 8 + rnd() * 10 : 14 + rnd() * 30 + mid * (look * 14)) * s), y = farY(x) + 4 - bh;
      g.fillStyle = i % 2 ? FAR : MID;
      if (look >= 3 && i % 3 === 0) for (let k = 0; k < bh; k++) g.fillRect(x + Math.round(Math.sin(k * 0.07 / s + i) * 3 * s), y + k, Math.max(1, Math.round(bw * (0.35 + 0.65 * k / bh))), 1);
      else { g.fillRect(x, y, bw, bh); if (i % 4 === 1) g.fillRect(x + (bw >> 1), y - 7 * s, 1, 7 * s); if (i % 4 === 2) for (let k = 0; k < bw; k++) g.fillRect(x + k, y - Math.floor(k / 2), 1, Math.ceil(k / 2)); }
      g.fillStyle = glow;
      for (let k = 0; k < bh * bw / 26; k++) { const wx = x + 1 + Math.floor(rnd() * Math.max(1, bw - 2)), wy = y + 3 + Math.floor(rnd() * (bh - 4)); if (wy < farY(wx)) g.fillRect(wx, wy, 1, 1); }
    }
    if (look < 2) return;
    // самая высокая башня-игла
    const cx = Math.round(w * 0.62), gy = farY(cx) + 4, H0 = Math.round(h * (look === 2 ? 0.42 : 0.52));
    g.fillStyle = MID;
    for (let k = 0; k < H0; k++) { const q = k / H0, half = Math.round((q < 0.25 ? 6 : q < 0.5 ? 4.4 : q < 0.72 ? 2.8 : q < 0.88 ? 1.4 : 0.4) * s); g.fillRect(cx - half, gy - k, half * 2 + 1, 1); }
    g.fillStyle = glow; for (let k = 4; k < H0 * 0.86; k += 4) g.fillRect(cx - (k % 8 ? 1 : 0), gy - k, 2, 1);
    if (look >= 4) for (let a = 0; a < 6.28; a += 0.02) if (Math.sin(a) > -0.3) g.fillRect(Math.round(cx + Math.cos(a) * 26 * s), Math.round(gy - H0 * 0.7 + Math.sin(a) * 5 * s), 1, 1);
  }

  // Летающие огни над городом
  function drawFlyers(g, t) {
    if (look < 2) return;
    const cols = [['#fff', '#ff5a4a'], ['#d8fbff', '#ffcf4a'], ['#3cffe0', '#ff4ad0']][look - 2];
    for (let i = 0; i < (look === 2 ? 2 : 7); i++) {
      const d = i % 2 ? -1 : 1, x = ((t * (5 + i * 2) + i * 71) % (w + 40)) - 20, y = Math.round(h * (0.2 + (i * 0.37 % 0.4)));
      const X = Math.round(d > 0 ? x : w - x);
      g.fillStyle = cols[0]; g.fillRect(X, y, 3, 1);
      g.fillStyle = cols[1]; g.fillRect(X - d * 2, y, 1, 1);
    }
  }

  function buildBase() {
    const g = bctx2;
    base.width = w; base.height = h;
    // небо: полосы с пиксельным дизерингом между ними
    const img = g.createImageData(w, h), d = img.data, n = SKY_RGB.length - 1;
    for (let y = 0; y < h; y++) {
      const t = Math.min(1, y / horizon) * n, i0 = Math.floor(t), frac = t - i0;
      for (let x = 0; x < w; x++) {
        const c = SKY_RGB[Math.min(n, frac * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? i0 + 1 : i0)];
        const k = (y * w + x) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    // мягкое свечение заката вокруг солнца
    const sunX = Math.round(w * 0.1), sunR = Math.round(Math.min(h * 0.11, w * 0.09));
    const glow = g.createRadialGradient(sunX, horizon, 0, sunX, horizon, sunR * 5);
    glow.addColorStop(0, 'rgba(255,190,90,0.45)'); glow.addColorStop(1, 'rgba(255,150,80,0)');
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
    drawSun(g, sunX, horizon - Math.round(sunR * 0.25), sunR);
    drawMoon(g, Math.round(w * 0.9), Math.round(h * 0.13), Math.max(5, Math.round(h * 0.04)));

    const s = Math.max(1, Math.round(h / 220));
    drawSkyline(g, s);
    fillGround(g, farY, FAR);
    fillGround(g, midY, MID);
    drawPalace(g, Math.round(w * 0.88), midY(Math.round(w * 0.88)) + 2, s, MID);
    [0.03, 0.27, 0.66, 0.74, 0.97].forEach((fx, i) => {
      const x = Math.round(w * fx);
      drawPalm(g, x, midY(x) + 2, s, MID);
    });
    fillGround(g, nearY, NEAR);
    [0.12, 0.55, 0.82].forEach(fx => { const x = Math.round(w * fx); drawPalm(g, x, nearY(x) + 2, s * 2, NEAR); });

    // звёзды и качалки — их позиции, чтобы потом анимировать
    seed = 7;
    stars = [];
    const count = Math.round(w * h / 260);
    for (let i = 0; i < count; i++) {
      const y = Math.floor(Math.pow(rnd(), 1.6) * horizon * 0.62);
      stars.push({ x: Math.floor(rnd() * w), y, big: rnd() < 0.08, ph: rnd() * 6.28, sp: 0.6 + rnd() * 2 });
    }
    jacks = [0.17, 0.36, 0.6, 0.78].map((fx, i) => {
      const x = Math.round(w * fx);
      return { x, gy: midY(x) + 1, ph: i * 1.7, s };
    });
    const fxp = Math.round(w * 0.46);
    flare = { x: fxp, gy: midY(fxp) + 1, s };
  }

  function drawJack(g, j, t) {
    const s = j.s, gy = j.gy, x = j.x;
    g.fillStyle = MID;
    g.fillRect(x - 6 * s, gy - 1, 14 * s, 2);                      // рама
    line(g, x - 3 * s, gy, x, gy - 9 * s);                         // стойка
    line(g, x + 3 * s, gy, x, gy - 9 * s);
    const a = Math.sin(t * 1.5 + j.ph) * 0.32;
    const px = x, py = gy - 9 * s, L = 9 * s;
    const fx = px - Math.cos(a) * L, fy = py - Math.sin(a) * L;   // «голова» качалки
    const rx = px + Math.cos(a) * L * 0.8, ry = py + Math.sin(a) * L * 0.8;
    line(g, fx, fy, rx, ry);
    line(g, fx, fy + 1, rx, ry + 1);
    g.fillRect(Math.round(fx) - 1, Math.round(fy) - 1, 2 * s, 4 * s);
    line(g, fx, fy + 3 * s, fx, gy - 1);                            // трос к скважине
    line(g, rx, ry, x + 6 * s, gy - 3 * s);                         // шатун к кривошипу
  }

  function drawFlare(g, f, t) {
    const s = f.s;
    g.fillStyle = MID;
    g.fillRect(f.x, f.gy - 22 * s, Math.max(1, s), 22 * s);
    const top = f.gy - 22 * s;
    const glow = g.createRadialGradient(f.x, top - 3, 0, f.x, top - 3, 10 * s);
    glow.addColorStop(0, 'rgba(255,170,60,0.55)'); glow.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = glow; g.fillRect(f.x - 12 * s, top - 14 * s, 24 * s, 24 * s);
    const flick = Math.floor(t * 12);
    const hgt = (3 + (flick * 7) % 3) * s;
    for (let i = 0; i < hgt; i++) {
      g.fillStyle = i < hgt * 0.4 ? '#ffe680' : i < hgt * 0.75 ? '#ffa040' : '#e0502c';
      const wob = ((flick + i) % 3) - 1;
      g.fillRect(f.x + (i > 1 ? wob : 0), top - 1 - i, Math.max(1, s + (i < 2 ? 1 : 0)), 1);
    }
  }

  // караван верблюдов идёт по ближней дюне
  const CAMEL = [
    '...........##.',
    '..........####',
    '...##.....##..',
    '..####....#...',
    '.######..##...',
    '##########....',
    '.#########....',
  ];
  const LEGS = [['..#.#..#.#....', '..#.#..#.#....', '..#.#..#.#....'],
                ['.#...#.#...#..', '.#...#..#..#..', '.#...#..#..#..']];
  function drawCamel(g, x, y, frame, rider) {
    g.fillStyle = NEAR;
    const rows = CAMEL.concat(LEGS[frame]);
    for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++)
      if (rows[r][c] === '#') g.fillRect(x + c, y + r, 1, 1);
    if (rider) { g.fillRect(x + 3, y - 2, 2, 4); g.fillRect(x + 2, y - 4, 4, 2); }
  }
  function drawCaravan(g, t) {
    const span = w + 90;
    const lead = ((t * 4) % span) - 45;
    for (let i = 0; i < 4; i++) {
      const x = Math.round(lead - i * 18);
      if (x < -16 || x > w) continue;
      const gy = nearY(x + 7);
      const frame = Math.floor(t * 3 + i) % 2;
      drawCamel(g, x, gy - 10 + (frame ? 0 : 0), frame, i === 0 || i === 2);
    }
  }

  function render(t) {
    vctx.imageSmoothingEnabled = false;
    vctx.drawImage(base, 0, 0);
    for (const st of stars) {
      const b = 0.5 + 0.5 * Math.sin(t * st.sp + st.ph);
      if (b < 0.15) continue;
      vctx.fillStyle = `rgba(255,244,214,${(0.35 + b * 0.65).toFixed(2)})`;
      vctx.fillRect(st.x, st.y, 1, 1);
      if (st.big && b > 0.6) {
        vctx.fillStyle = `rgba(255,244,214,${(b * 0.5).toFixed(2)})`;
        vctx.fillRect(st.x - 1, st.y, 3, 1); vctx.fillRect(st.x, st.y - 1, 1, 3);
      }
    }
    for (const j of jacks) drawJack(vctx, j, t);
    drawFlare(vctx, flare, t);
    drawFlyers(vctx, t);
    drawCaravan(vctx, t);
  }

  function resize() {
    const vw = innerWidth, vh = innerHeight;
    const px = Math.max(3, Math.round(vh / 230));
    w = Math.ceil(vw / px); h = Math.ceil(vh / px);
    horizon = Math.round(h * 0.78);
    view.width = w; view.height = h;
    buildBase();
    render(performance.now() / 1000);
  }

  // вызывается игрой при смене эпохи
  window.setBackdropEra = era => {
    look = Math.min(era, THEMES.length - 1);
    const T = THEMES[look];
    SKY_RGB = T.sky.map(hex); FAR = T.far; MID = T.mid; NEAR = T.near;
    resize();
  };

  let last = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    if (document.hidden || now - last < 80) return;   // ~12 кадров в секунду хватает
    last = now;
    render(now / 1000);
  }

  resize();
  addEventListener('resize', resize);
  if (!reduceMotion) requestAnimationFrame(tick);
})();
