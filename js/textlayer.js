// Чёткий текст поверх пиксельной карты.
// Карта рисуется в 448x256 и растягивается, поэтому надписи на ней получались
// мутными. Здесь надписи копятся за кадр и рисуются на отдельном холсте
// в настоящем разрешении экрана — обычным жирным шрифтом с обводкой.
// Координаты везде игровые (как у карты), размер шрифта — в игровых пикселях.

const TXT = {
  layer: null, g: null, queue: [], scale: 1,
  FONT: '"Trebuchet MS", "Segoe UI", "Helvetica Neue", Arial, sans-serif',

  init() {
    const c = document.createElement('canvas');
    c.id = 'textLayer';
    document.getElementById('stage').appendChild(c);
    this.layer = c; this.g = c.getContext('2d');
  },

  // надпись: o — size, color, align, alpha, stroke, weight, minPx (минимум в CSS-пикселях)
  text(str, x, y, o = {}) { this.queue.push({ kind: 'text', str: String(str), x, y, o }); },
  // облачко с репликой над точкой (cx, bottomY)
  bubble(str, cx, bottomY, o = {}) { this.queue.push({ kind: 'bubble', str: String(str), x: cx, y: bottomY, o }); },
  // строка караоке: спетая часть золотая
  karaoke(str, x, y, progress, o = {}) { this.queue.push({ kind: 'karaoke', str: String(str), x, y, progress, o }); },

  font(o, px) { return `${o.weight || 800} ${px}px ${this.FONT}`; },
  px(o) {
    // размер в пикселях экрана; на телефоне не даём буквам стать мельче читаемого
    const dpr = window.devicePixelRatio || 1;
    return Math.round(Math.max((o.size || 8) * this.scale, (o.minPx || 11) * dpr));
  },

  sync() {
    const c = this.layer, game = canvas;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(game.clientWidth * dpr), h = Math.round(game.clientHeight * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    // слой лежит ровно поверх карты (внутри её рамки)
    const bl = game.clientLeft, bt = game.clientTop;
    c.style.left = game.offsetLeft + bl + 'px'; c.style.top = game.offsetTop + bt + 'px';
    c.style.width = game.clientWidth + 'px'; c.style.height = game.clientHeight + 'px';
    c.style.transform = game.style.transform || '';   // трясётся вместе с картой
    this.scale = w / W;
  },

  flush() {
    if (!this.layer) return;
    this.sync();
    const g = this.g, k = this.scale;
    g.clearRect(0, 0, this.layer.width, this.layer.height);
    g.lineJoin = 'round';
    for (const it of this.queue) {
      const o = it.o, px = this.px(o);
      g.globalAlpha = o.alpha == null ? 1 : Math.max(0, Math.min(1, o.alpha));
      g.font = this.font(o, px);
      g.textBaseline = 'middle';
      const x = it.x * k, y = it.y * k;
      if (it.kind === 'text') {
        g.textAlign = o.align || 'center';
        g.strokeStyle = o.stroke || 'rgba(20,12,6,0.95)';
        g.lineWidth = Math.max(2, px * 0.28);
        g.strokeText(it.str, x, y);
        g.fillStyle = o.color || '#fff';
        g.fillText(it.str, x, y);
      } else if (it.kind === 'bubble') {
        const pad = px * 0.55, tw = g.measureText(it.str).width;
        const bw = tw + pad * 2, bh = px * 1.6, tail = px * 0.5;
        let bx = x - bw / 2;
        bx = Math.max(4, Math.min(this.layer.width - bw - 4, bx));
        const by = Math.max(4, y - bh - tail);
        const line = Math.max(2, Math.round(px * 0.14));
        g.fillStyle = '#2a1e1a';
        g.fillRect(bx - line, by - line, bw + line * 2, bh + line * 2);
        g.fillStyle = '#fff8e6';
        g.fillRect(bx, by, bw, bh);
        const tx = Math.max(bx + tail, Math.min(bx + bw - tail * 2, x - tail / 2));
        g.fillStyle = '#2a1e1a';
        g.beginPath(); g.moveTo(tx - line, by + bh); g.lineTo(tx + tail / 2, by + bh + tail + line); g.lineTo(tx + tail + line, by + bh); g.fill();
        g.fillStyle = '#fff8e6';
        g.beginPath(); g.moveTo(tx, by + bh - 1); g.lineTo(tx + tail / 2, by + bh + tail - line / 2); g.lineTo(tx + tail, by + bh - 1); g.fill();
        g.textAlign = 'center';
        g.fillStyle = '#2a1e1a';
        g.fillText(it.str, bx + bw / 2, by + bh / 2 + px * 0.05);
      } else if (it.kind === 'karaoke') {
        g.textAlign = 'left';
        const tw = g.measureText(it.str).width, x0 = x - tw / 2;
        g.strokeStyle = 'rgba(20,10,4,0.95)'; g.lineWidth = Math.max(3, px * 0.3);
        g.strokeText(it.str, x0, y);
        g.fillStyle = o.color || '#fff4dc';
        g.fillText(it.str, x0, y);
        if (it.progress > 0) {
          g.save();
          g.beginPath(); g.rect(x0, y - px, tw * Math.min(1, it.progress), px * 2); g.clip();
          g.fillStyle = o.sung || '#ffd84a';
          g.fillText(it.str, x0, y);
          g.restore();
        }
      }
    }
    g.globalAlpha = 1;
    this.queue.length = 0;
  },
};
