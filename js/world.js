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

  world.sand = makeSand(11, world.water);
}

// Песчаная подложка карты (рисуется один раз)
function makeSand(seed, water) {
  const c = makeCanvas(W, H);
  bctx = c.getContext('2d');
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sands = ['#e8c98a', '#e5c585', '#e1c07e'];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    R(x * TILE, y * TILE, TILE, TILE, sands[Math.floor(rnd() * 3)]);
  }
  for (let i = 0; i < 700; i++) R(Math.floor(rnd() * W), Math.floor(rnd() * H), 1, 1, rnd() < 0.5 ? '#d4b06c' : '#f3dba5');
  for (let i = 0; i < 45; i++) {
    const x = Math.floor(rnd() * W), y = Math.floor(rnd() * H);
    R(x, y, 6, 1, '#d6b571'); R(x + 2, y + 1, 5, 1, '#f0d69c');
  }
  for (const [x, y] of water) R(x * TILE - 3, y * TILE - 3, TILE + 6, TILE + 6, '#c9a86a');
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
  for (const [x, y] of world.water) {
    const px = x * TILE, py = y * TILE;
    R(px, py, TILE, TILE, '#2f86c9');
    const o = Math.floor(t * 3 + x + y) % 4;
    R(px + 2 + o * 2, py + 4, 4, 1, '#7cc4f2');
    R(px + 8 - o, py + 11, 4, 1, '#7cc4f2');
  }
}

function drawPalm(g, x, y, t) {
  bctx = g;
  const px = x * TILE, py = y * TILE;
  R(px + 3, py + 13, 10, 3, 'rgba(0,0,0,.15)');
  for (let i = 0; i < 5; i++) R(px + 7 + (i < 2 ? 1 : 0), py + 13 - i * 3, 2, 3, i % 2 ? '#8b5a2b' : '#6f4520');
  const s = Math.round(Math.sin(t * 1.5 + x) * 0.6);
  R(px + 1 + s, py - 1, 6, 2, '#3f8f1f');
  R(px + 9 + s, py - 1, 6, 2, '#3f8f1f');
  R(px + 3 + s, py - 3, 10, 2, '#5bb030');
  R(px + 0 + s, py + 1, 3, 2, '#2f7a1a');
  R(px + 13 + s, py + 1, 3, 2, '#2f7a1a');
  R(px + 6 + s, py - 4, 4, 1, '#5bb030');
  R(px + 7, py + 0, 2, 2, '#a0522d');
}

function drawRock(g, x, y) {
  bctx = g;
  const px = x * TILE, py = y * TILE;
  R(px + 2, py + 8, 12, 7, '#5e4e3a');
  R(px + 3, py + 7, 10, 7, '#8a765a');
  R(px + 4, py + 8, 4, 2, '#a8937a');
  R(px + 10, py + 11, 3, 2, '#6f5e48');
}
