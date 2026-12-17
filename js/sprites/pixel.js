// Утилиты для пиксельных спрайтов из строк

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function mirror(rows) { return rows.map(r => [...r].reverse().join('')); }

// rows — массив строк одинаковой длины, pal — символ → цвет (null = прозрачный)
function makeSprite(rows, pal) {
  const w = rows[0].length;
  rows.forEach((r, i) => { if (r.length !== w) console.warn('Неровная строка спрайта', i, r); });
  const c = makeCanvas(w, rows.length);
  const g = c.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    const col = pal[ch];
    if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
  }));
  return c;
}
