// The still screens: the car-select parlour with all twelve racers on their cards, the
// finish results table and the pause card. race.js owns the state; this file only paints
// it and reports where the select cards sit, so mouse and keyboard agree.

import { COLORS, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { CARS, drawCarProfile, topKmh } from './roster.js';
import { formatTime } from './hud.js';

export const SELECT_LAYOUT = { x: 40, y: 118, cardW: 288, cardH: 140, gapX: 16, gapY: 12, cols: 4 };

/** The rectangle of roster card `index` on the select screen. */
export function selectCardRect(index) {
  const { x, y, cardW, cardH, gapX, gapY, cols } = SELECT_LAYOUT;
  return {
    x: x + (index % cols) * (cardW + gapX),
    y: y + Math.floor(index / cols) * (cardH + gapY),
    w: cardW,
    h: cardH,
  };
}

export function ordinal(n) {
  return `${n}${['th', 'st', 'nd', 'rd'][((n % 100) > 10 && (n % 100) < 14) || n % 10 > 3 ? 0 : n % 10] || 'th'}`;
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if (ctx.measureText(line + ' ' + word).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = line ? line + ' ' + word : word;
  }
  if (line) lines.push(line);
  return lines;
}

function statBar(ctx, x, y, labelText, value, max, suffix) {
  ctx.fillStyle = 'rgba(253,246,224,0.75)';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(labelText, x, y + 4);
  for (let i = 0; i < max; i++) {
    ctx.fillStyle = i < value ? COLORS.gold : 'rgba(253,246,224,0.18)';
    ctx.beginPath();
    ctx.roundRect(x + 86 + i * 15.5, y - 7, 12, 14, 2.5);
    ctx.fill();
  }
  if (suffix) {
    ctx.fillStyle = COLORS.cream;
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText(suffix, x + 86 + max * 15.5 + 10, y + 4);
  }
}

function drawSelectCard(ctx, car, index, selected) {
  const rect = selectCardRect(index);
  ctx.fillStyle = selected ? 'rgba(64,44,102,0.95)' : 'rgba(30,21,54,0.88)';
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.strokeStyle = selected ? COLORS.gold : 'rgba(247,236,210,0.28)';
  ctx.lineWidth = selected ? 2.6 : 1.3;
  ctx.setLineDash([7, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  drawCarProfile(ctx, car, rect.x + rect.w / 2, rect.y + 84, 168);
  ctx.fillStyle = selected ? COLORS.gold : COLORS.cream;
  ctx.font = 'bold 15.5px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(car.name, rect.x + rect.w / 2, rect.y + 110);
  ctx.fillStyle = 'rgba(253,246,224,0.66)';
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillText(`SPD ${car.top} · ACC ${car.acc} · GRP ${car.grip}`, rect.x + rect.w / 2, rect.y + 130);
}

/** The parlour: title, twelve cards, and the chosen car's portrait, flavour and stats. */
export function drawSelectScreen(ctx, race) {
  const W = VIEW_WIDTH;
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  grad.addColorStop(0, '#2b1e4f');
  grad.addColorStop(0.7, '#3c2758');
  grad.addColorStop(1, '#54355e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, VIEW_HEIGHT);
  // A quilt band along the floor of the parlour.
  const cell = 46;
  for (let gx = 0; gx * cell < W; gx++) {
    ctx.fillStyle = gx % 2 === 0 ? 'rgba(121,168,91,0.5)' : 'rgba(143,188,106,0.42)';
    ctx.fillRect(gx * cell, VIEW_HEIGHT - 26, cell, 26);
  }
  ctx.font = 'bold 52px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 10;
  ctx.strokeStyle = COLORS.ink;
  ctx.strokeText('WOVEN CIRCUIT', W / 2, 62);
  ctx.fillStyle = COLORS.gold;
  ctx.fillText('WOVEN CIRCUIT', W / 2, 62);
  ctx.fillStyle = COLORS.cream;
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.fillText('P A T C H W O R K   G R A N D   P R I X', W / 2, 92);
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillStyle = 'rgba(253,246,224,0.75)';
  ctx.fillText('12 racers on the pegboard · 3 laps of the Ribbon Loop · 7 rivals who want your line', W / 2, 112 - 6);

  CARS.forEach((car, index) => drawSelectCard(ctx, car, index, index === race.selection));

  // The chosen car, large: portrait, flavour, honest numbers.
  const car = CARS[race.selection];
  const y = 584;
  ctx.fillStyle = 'rgba(23,15,40,0.9)';
  ctx.beginPath();
  ctx.roundRect(40, y, W - 80, 128, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([7, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  drawCarProfile(ctx, car, 218, y + 96, 268);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 25px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(car.name, 386, y + 40);
  ctx.fillStyle = 'rgba(253,246,224,0.88)';
  ctx.font = '14.5px Verdana, sans-serif';
  wrapText(ctx, car.flavor, 400).slice(0, 3).forEach((line, i) => ctx.fillText(line, 386, y + 66 + i * 20));
  statBar(ctx, 830, y + 34, 'TOP SPEED', car.top, 10, `${topKmh(car)} km/h`);
  statBar(ctx, 830, y + 66, 'ACCEL', car.acc, 10, '');
  statBar(ctx, 830, y + 98, 'GRIP', car.grip, 10, '');
  ctx.fillStyle = 'rgba(253,246,224,0.8)';
  ctx.font = 'bold 14px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('← → ↑ ↓ or the mouse to choose · ENTER or click twice to take the wheel', W / 2, 748);
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillStyle = 'rgba(253,246,224,0.55)';
  ctx.fillText('Arrows / WASD drive · SHIFT spends boost · near misses and drafts fill the meter', W / 2, 772);
}

/** The timing tower's final word: every finisher, every gap, your own line picked out. */
export function drawResultsScreen(ctx, race) {
  const W = VIEW_WIDTH;
  ctx.fillStyle = 'rgba(12,7,24,0.6)';
  ctx.fillRect(0, 0, W, VIEW_HEIGHT);
  const x = 300;
  const y = 108;
  const w = W - 600;
  const h = 584;
  ctx.fillStyle = 'rgba(25,17,46,0.96)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  const results = race.results;
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px Verdana, sans-serif';
  ctx.lineWidth = 9;
  ctx.strokeStyle = COLORS.ink;
  ctx.strokeText('FINISH!', W / 2, y + 58);
  ctx.fillStyle = COLORS.gold;
  ctx.fillText('FINISH!', W / 2, y + 58);
  ctx.font = 'bold 19px Verdana, sans-serif';
  ctx.fillStyle = COLORS.cream;
  ctx.fillText(`You take ${ordinal(results.place)} of ${results.rows.length} on the Ribbon Loop`, W / 2, y + 88);

  results.rows.forEach((row, i) => {
    const ry = y + 116 + i * 43;
    if (row.isPlayer) {
      ctx.fillStyle = 'rgba(255,201,77,0.16)';
      ctx.beginPath();
      ctx.roundRect(x + 22, ry - 25, w - 44, 38, 8);
      ctx.fill();
    }
    ctx.font = `bold 17px Verdana, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillStyle = row.isPlayer ? COLORS.gold : 'rgba(253,246,224,0.85)';
    ctx.fillText(`${i + 1}`, x + 40, ry);
    ctx.fillText(row.isPlayer ? `YOU — ${row.car.name}` : `${row.driver} — ${row.car.name}`, x + 76, ry);
    ctx.textAlign = 'right';
    ctx.fillText(row.time !== null ? formatTime(row.time) : `+${row.gapMeters} m`, x + w - 40, ry);
  });

  const player = race.player;
  const best = player.lapTimes.length ? Math.min(...player.lapTimes) : 0;
  ctx.textAlign = 'center';
  ctx.font = '13.5px Verdana, sans-serif';
  ctx.fillStyle = 'rgba(253,246,224,0.8)';
  ctx.fillText(
    `BEST LAP ${formatTime(best)} · NEAR MISSES ${race.stats.nearMisses} · OVERTAKES ${race.stats.overtakes} · TOP SPEED ${race.stats.topKmh} KM/H`,
    W / 2, y + h - 52,
  );
  ctx.font = 'bold 14.5px Verdana, sans-serif';
  ctx.fillStyle = COLORS.gold;
  ctx.fillText('ENTER — race again · C — change car', W / 2, y + h - 24);
}

/** A held breath: the pause card over a frozen world. */
export function drawPauseOverlay(ctx) {
  ctx.fillStyle = 'rgba(12,7,24,0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.font = 'bold 58px Verdana, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = COLORS.ink;
  ctx.strokeText('PAUSED', VIEW_WIDTH / 2, 380);
  ctx.fillStyle = COLORS.cream;
  ctx.fillText('PAUSED', VIEW_WIDTH / 2, 380);
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.fillStyle = 'rgba(253,246,224,0.85)';
  ctx.fillText('P — resume · R — restart · C — change car', VIEW_WIDTH / 2, 424);
}
