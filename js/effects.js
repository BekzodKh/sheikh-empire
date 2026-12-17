// Визуальные эффекты: частицы, тряска экрана, красная виньетка при набеге.

const particles = [];
const shake = { power: 0 };

// Вылет частиц из точки. o: n, colors, speed, up (сила вверх), g (гравитация), life, size
function burst(x, y, o = {}) {
  const n = o.n || 10, colors = o.colors || ['#fff'];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = (o.speed || 30) * (0.4 + Math.random() * 0.8);
    const life = (o.life || 0.6) * (0.6 + Math.random() * 0.6);
    particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - (o.up || 0) * (0.5 + Math.random()),
      g: o.g == null ? 120 : o.g, life, max: life, size: o.size || 1,
      c: colors[Math.floor(Math.random() * colors.length)], fade: o.fade !== false,
    });
  }
  if (particles.length > 600) particles.splice(0, particles.length - 600);
}

function shakeScreen(p) { shake.power = Math.min(6, Math.max(shake.power, p)); }

function updateEffects(dt) {
  for (const p of particles) {
    p.vy += p.g * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= 1 - dt * 1.5;
    p.life -= dt;
  }
  for (let i = particles.length - 1; i >= 0; i--) if (particles[i].life <= 0) particles.splice(i, 1);

  // тряска — сдвигаем холст целиком, без пустых краёв на карте
  if (shake.power > 0.1) {
    const s = shake.power;
    canvas.style.transform = `translate(${(Math.random() * 2 - 1) * s}px, ${(Math.random() * 2 - 1) * s}px)`;
    shake.power *= Math.pow(0.02, dt);
  } else if (shake.power) {
    shake.power = 0;
    canvas.style.transform = '';
  }
}

function drawEffects() {
  for (const p of particles) {
    ctx.globalAlpha = p.fade ? Math.max(0, Math.min(1, p.life / p.max * 1.5)) : 1;
    ctx.fillStyle = p.c;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

// Пульсирующая красная рамка во время набега
function drawRaidVignette(t) {
  const a = 0.18 + Math.sin(t * 5) * 0.08;
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
  g.addColorStop(0, 'rgba(160,20,10,0)');
  g.addColorStop(1, `rgba(160,20,10,${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

// ===== Готовые эффекты для событий =====
const FX = {
  dust(x, y)      { burst(x, y, { n: 14, colors: ['#d8b878', '#c9a86a', '#efd9a8'], speed: 35, up: 10, g: 20, life: 0.8, size: 2 }); },
  sparkle(x, y)   { burst(x, y, { n: 22, colors: ['#ffe680', '#fff', '#e8b23a'], speed: 45, up: 30, g: 60, life: 0.9 }); },
  oil(x, y)       { burst(x, y, { n: 12, colors: ['#1a1a1a', '#3a3a48', '#e8b23a'], speed: 30, up: 40, g: 160, life: 0.7, size: 2 }); },
  coins(x, y)     { burst(x, y, { n: 18, colors: ['#ffd84a', '#e8b23a', '#fff3a0'], speed: 35, up: 60, g: 170, life: 0.9, size: 2 }); },
  hit(x, y)       { burst(x, y, { n: 4, colors: ['#fff3a0', '#ffb347'], speed: 40, g: 0, life: 0.18 }); },
  death(x, y)     { burst(x, y, { n: 10, colors: ['#a89a80', '#7a6a55', '#d8b878'], speed: 30, up: 15, g: 80, life: 0.6, size: 2 }); },
  explosion(x, y) {
    burst(x, y, { n: 30, colors: ['#ff9a3a', '#ffd84a', '#ff5a2a', '#fff3a0'], speed: 70, up: 25, g: 40, life: 0.5, size: 2 });
    burst(x, y, { n: 18, colors: ['#5e5040', '#4a3f33', '#7a6a55'], speed: 55, up: 50, g: 180, life: 1.0, size: 2 });
    burst(x, y, { n: 12, colors: ['rgba(60,60,60,.7)', 'rgba(90,90,90,.6)'], speed: 12, up: 25, g: -10, life: 1.4, size: 3 });
  },
  confetti()      { for (let i = 0; i < 6; i++) burst(W * (0.15 + i * 0.14), H * 0.25, { n: 20, colors: ['#ffd84a', '#5dff7a', '#ff6a5a', '#7cc4f2', '#fff'], speed: 60, up: 60, g: 90, life: 1.8, size: 2 }); },
};
