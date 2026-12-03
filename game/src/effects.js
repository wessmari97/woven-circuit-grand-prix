// Juice: particles, screen shake, speed lines, announcement banners and the event feed —
// the fighting-game layer worn by a racer. State lives here; hud.js paints the words and
// render.js borrows the shake, everything else is updated once a step by race.js.

export const effects = {
  particles: [],
  shake: 0,
  shakeX: 0,
  shakeY: 0,
  banner: null,
  feed: [],
  time: 0,
};

let feedClock = 0;

/** Reset every effect; called when a race is set up. */
export function resetEffects() {
  effects.particles.length = 0;
  effects.shake = 0;
  effects.banner = null;
  effects.feed.length = 0;
  effects.time = 0;
  feedClock = 0;
}

/** A big centre banner: 'OVERTAKE!', 'FINAL LAP!', 'FINISH!'. Queue-safe: the newest wins. */
export function announce(title, sub = '', seconds = 1.5) {
  effects.banner = { title, sub, t: 0, dur: seconds };
}

/** One line of commentary in the bottom feed: a label like 'THE PASS' and what happened. */
export function postFeed(label, text) {
  effects.feed.push({ label, text, at: feedClock });
  if (effects.feed.length > 5) effects.feed.shift();
}

/** Add to the screen shake (capped), in pixels at full strength. */
export function addShake(amount) {
  effects.shake = Math.min(16, effects.shake + amount);
}

function spawn(x, y, vx, vy, life, size, color, gravity, drag) {
  if (effects.particles.length > 420) return;
  effects.particles.push({ x, y, vx, vy, life, maxLife: life, size, color, gravity, drag });
}

/** Grey-white puffs that boil off a tyre: drifting, off-roading or a burnout start. */
export function spawnSmoke(x, y, count, spread = 60) {
  for (let i = 0; i < count; i++) {
    spawn(
      x + (Math.random() - 0.5) * spread, y + (Math.random() - 0.5) * 8,
      (Math.random() - 0.5) * 60, -30 - Math.random() * 70,
      0.5 + Math.random() * 0.6, 7 + Math.random() * 13,
      Math.random() < 0.5 ? 'rgba(240,235,225,0.55)' : 'rgba(200,195,205,0.5)', -60, 0.92,
    );
  }
}

/** Golden sparks: a near miss, a scrape, a kiss of the rumble strip at speed. */
export function spawnSparks(x, y, count) {
  for (let i = 0; i < count; i++) {
    spawn(
      x, y, (Math.random() - 0.5) * 520, (Math.random() - 0.7) * 420,
      0.25 + Math.random() * 0.35, 2 + Math.random() * 2.6,
      Math.random() < 0.6 ? '#ffd76a' : '#ff9a3d', 620, 0.98,
    );
  }
}

/** Patchwork confetti for the finish: coloured cloth squares that flutter down. */
export function spawnConfetti(x, y, count) {
  const colors = ['#e8546d', '#f5c33b', '#69d2a0', '#6db3e8', '#b78ae8', '#f2e3c6'];
  for (let i = 0; i < count; i++) {
    spawn(
      x + (Math.random() - 0.5) * 700, y - Math.random() * 160,
      (Math.random() - 0.5) * 90, 40 + Math.random() * 90,
      1.6 + Math.random() * 1.6, 5 + Math.random() * 6,
      colors[i % colors.length], 130, 0.995,
    );
  }
}

/** Advance particles, banner and shake by one step. */
export function updateEffects(dt) {
  effects.time += dt;
  feedClock += dt;
  const list = effects.particles;
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.life -= dt;
    if (p.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    p.vy += p.gravity * dt;
    p.vx *= p.drag;
    p.vy *= p.drag;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  if (effects.banner) {
    effects.banner.t += dt;
    if (effects.banner.t >= effects.banner.dur) effects.banner = null;
  }
  effects.shake *= Math.pow(0.0018, dt);
  if (effects.shake < 0.05) effects.shake = 0;
  effects.shakeX = (Math.random() - 0.5) * 2 * effects.shake;
  effects.shakeY = (Math.random() - 0.5) * 2 * effects.shake;
}

/** Paint the particles (screen space, over the world, under the HUD words). */
export function drawParticles(ctx) {
  for (const p of effects.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Radial speed lines while boosting: the frame itself leans into the speed. */
export function drawSpeedLines(ctx, width, height, strength) {
  if (strength <= 0.02) return;
  ctx.save();
  ctx.strokeStyle = `rgba(255,246,224,${0.16 * strength})`;
  ctx.lineWidth = 2.4;
  const cx = width / 2;
  const cy = height / 2;
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2 + (i % 3) * 0.13;
    const inner = 300 + (i % 5) * 46;
    const outer = inner + 60 + strength * 130;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner * 0.72);
    ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer * 0.72);
    ctx.stroke();
  }
  ctx.restore();
}
