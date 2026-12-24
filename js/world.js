// Пустынная карта: песок, оазис, пальмы, камни и сетка занятости тайлов.
// world.occ[y][x]: null — свободно, число — id здания, 'water' / 'palm' / 'rock' — препятствие.

const world = { occ: [], sand: null, water: [], palms: [], rocks: [] };

function initWorld() {
  world.occ = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  world.water = [[2, 11], [3, 11], [4, 11], [1, 12], [2, 12], [3, 12], [4, 12], [2, 13], [3, 13]];
  world.palms = [[1, 10], [5, 10], [5, 13], [1, 14], [0, 12], [25, 1], [26, 3], [23, 14], [19, 1], [6, 1]];
  world.rocks = [[17, 13], [10, 14], [26, 9], [21, 4]];
  for (const [x, y] of world.water) world.occ[y][x] = 'water';
  for (const [x, y] of world.palms) world.occ[y][x] = 'palm';
  for (const [x, y] of world.rocks) world.occ[y][x] = 'rock';

  world.sand = makeSand(11, world.water, 0);
}

// Песчаная подложка карты (рисуется один раз)
// Чем дальше эпоха, тем меньше песка: дороги → газоны → белые плиты → неоновая сетка
const GROUND = [
  { tiles: ['#e8c98a', '#e5c585', '#e1c07e'], dots: ['#d4b06c', '#f3dba5'], rim: '#c9a86a' },
  { tiles: ['#e6c78a', '#e2c283', '#dfbd7c'], dots: ['#d0ab68', '#f0d8a2'], rim: '#b89a66' },
  { tiles: ['#ead9b0', '#e7d4a8', '#e4d0a2'], dots: ['#d6c08c', '#f6ebcc'], rim: '#e4e2da' },
  { tiles: ['#e4eef0', '#dde9ec', '#d8e5e9'], dots: ['#c4d6dc', '#f6fcfd'], rim: '#9ad8e8' },
  { tiles: ['#1a1636', '#1d1940', '#17132f'], dots: ['#2a2456', '#3a3272'], rim: '#4a3a9a' },
];
function makeSand(seed, water, era = 0) {
  const c = makeCanvas(W, H);
  bctx = c.getContext('2d');
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const e = eraLook(era), G = GROUND[e], sands = G.tiles;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    R(x * TILE, y * TILE, TILE, TILE, sands[Math.floor(rnd() * 3)]);
  }
  for (let i = 0; i < 700; i++) R(Math.floor(rnd() * W), Math.floor(rnd() * H), 1, 1, rnd() < 0.5 ? G.dots[0] : G.dots[1]);
  if (e < 3) for (let i = 0; i < 45 - e * 12; i++) {
    const x = Math.floor(rnd() * W), y = Math.floor(rnd() * H);
    R(x, y, 6, 1, G.dots[0]); R(x + 2, y + 1, 5, 1, G.dots[1]);
  }
  if (e === 2) {
    // газоны с кромкой и мощёные площади
    for (let i = 0; i < 12; i++) {
      const x = Math.floor(rnd() * 25) * TILE, y = Math.floor(rnd() * 13) * TILE, w = (2 + Math.floor(rnd() * 3)) * TILE, h = (1 + Math.floor(rnd() * 2)) * TILE;
      if (i % 3) { R(x + 1, y + 1, w - 2, h - 2, '#f4ecd6'); R(x + 2, y + 2, w - 4, h - 4, '#79b85a'); for (let k = 0; k < w / 3; k++) R(x + 3 + Math.floor(rnd() * (w - 7)), y + 3 + Math.floor(rnd() * (h - 7)), 1, 2, k % 4 ? '#8fcc6c' : '#f08aa0'); }
      else for (let a = 0; a < w; a += 8) for (let b = 0; b < h; b += 8) R(x + a, y + b, 7, 7, (a + b) % 16 ? '#dcd0b4' : '#efe6d0');
    }
  }
  if (e >= 3) {
    // плиты со швами; в неоновой эпохе швы светятся
    const [n, m] = neon(era, 40), seam = e === 3 ? '#c2d8de' : '#2c2660';
    for (let x = 0; x < W; x += TILE * 2) R(x, 0, 1, H, seam);
    for (let y = 0; y < H; y += TILE * 2) R(0, y, W, 1, seam);
    for (let i = 0; i < 16; i++) {
      const x = Math.floor(rnd() * 14) * TILE * 2, y = Math.floor(rnd() * 8) * TILE * 2, len = (1 + Math.floor(rnd() * 3)) * TILE * 2, c = e === 3 ? '#7ce0f4' : i % 3 ? n : m;
      if (i % 2) R(x, y, len, 1, c); else R(x, y, 1, len, c);
      R(x - 1, y - 1, 3, 3, c);
    }
    if (e === 3) for (let i = 0; i < 7; i++) { const x = Math.floor(rnd() * 13) * TILE * 2 + 5, y = Math.floor(rnd() * 7) * TILE * 2 + 5; R(x, y, 23, 23, '#a8dcb0'); R(x + 1, y + 1, 21, 21, '#6ecb7c'); R(x + 5, y + 6, 4, 3, '#9ae8a4'); R(x + 13, y + 12, 5, 4, '#9ae8a4'); }
  }
  if (e === 1 || e === 2) {
    // шоссе вдоль нижнего края карты
    R(0, H - 14, W, 14, '#5a5650'); R(0, H - 15, W, 1, e === 2 ? '#f4ecd6' : '#8a7a5a');
    for (let x = 4; x < W; x += 18) R(x, H - 7, 9, 1, '#f0e0b0');
  }
  for (const [x, y] of water) R(x * TILE - 3, y * TILE - 3, TILE + 6, TILE + 6, G.rim);
  return c;
}

// Освободить / занять тайлы под зданием
function occupy(b) {
  const T = BUILDINGS[b.type];
  for (let y = b.y; y < b.y + T.h; y++) for (let x = b.x; x < b.x + T.w; x++) world.occ[y][x] = b.id;
}
function clearBuildingOcc() {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (typeof world.occ[y][x] === 'number') world.occ[y][x] = null;
  }
}

function drawWater(g, t) {
  bctx = g;
  const e = eraLook(S.era), deep = ['#2f86c9', '#2f86c9', '#22b0dc', '#30c8e8', '#4a1f9a'][e], foam = ['#7cc4f2', '#7cc4f2', '#a8ecfa', '#c8f8ff', '#b06aff'][e];
  for (const [x, y] of world.water) {
    const px = x * TILE, py = y * TILE;
    R(px, py, TILE, TILE, deep);
    const o = Math.floor(t * 3 + x + y) % 4;
    R(px + 2 + o * 2, py + 4, 4, 1, foam);
    R(px + 8 - o, py + 11, 4, 1, foam);
  }
}

function drawPalm(g, x, y, t) {
  bctx = g;
  const hi = eraLook(S.era) >= 4, [n, m] = neon(S.era);
  const L1 = hi ? n : '#3f8f1f', L2 = hi ? '#c8fff4' : '#5bb030', L3 = hi ? m : '#2f7a1a', T1 = hi ? '#3f3a7a' : '#8b5a2b', T2 = hi ? '#2c2958' : '#6f4520';
  const px = x * TILE, py = y * TILE;
  R(px + 3, py + 13, 10, 3, 'rgba(0,0,0,.15)');
  for (let i = 0; i < 5; i++) R(px + 7 + (i < 2 ? 1 : 0), py + 13 - i * 3, 2, 3, i % 2 ? T1 : T2);
  const s = Math.round(Math.sin(t * 1.5 + x) * 0.6);
  R(px + 1 + s, py - 1, 6, 2, L1);
  R(px + 9 + s, py - 1, 6, 2, L1);
  R(px + 3 + s, py - 3, 10, 2, L2);
  R(px + 0 + s, py + 1, 3, 2, L3);
  R(px + 13 + s, py + 1, 3, 2, L3);
  R(px + 6 + s, py - 4, 4, 1, L2);
  R(px + 7, py + 0, 2, 2, '#a0522d');
}

// Камень; с 2020-х на его месте фонтан, в неоновой эпохе — голограмма
function drawRock(g, x, y) {
  bctx = g;
  const px = x * TILE, py = y * TILE, e = eraLook(S.era), t = performance.now() / 1000;
  if (e >= 2) {
    const [n, m] = e === 4 ? neon(S.era) : ['#d8f6ff', '#5ac8f0'], rim = ['#f4ecd6', '#f4fbff', '#0b0a1c'][e - 2];
    R(px + 1, py + 8, 14, 7, rim); R(px + 2, py + 9, 12, 5, m); R(px + 7, py + 5, 2, 7, rim);
    for (let i = 0; i < 6; i++) { const k = (t * 1.3 + i / 6) % 1, s = i % 2 ? 1 : -1; R(px + 7.5 + s * k * 5, py + 4 - Math.sin(k * Math.PI) * 4 + k * 5, 1, 1, n); }
    return;
  }
  R(px + 2, py + 8, 12, 7, '#5e4e3a');
  R(px + 3, py + 7, 10, 7, '#8a765a');
  R(px + 4, py + 8, 4, 2, '#a8937a');
  R(px + 10, py + 11, 3, 2, '#6f5e48');
}
