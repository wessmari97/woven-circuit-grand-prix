// The race HUD, borrowed from a fighting game's manners: a fat position read, a lap and
// clock panel, a speed read, a segmented BOOST meter, a progress ribbon for the whole
// field, big announcement banners and a commentator's event feed along the bottom.

import { COLORS, TOTAL_LAPS, VIEW_WIDTH } from './config.js';
import { effects } from './effects.js';
import { topKmh, topSpeedWorld } from './roster.js';
import { MAX_SPEED } from './config.js';

/** Seconds as m:ss.t, the way a timing tower writes it. */
export function formatTime(seconds) {
  if (!isFinite(seconds) || seconds < 0) seconds = 0;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return `${minutes}:${rest.toFixed(1).padStart(4, '0')}`;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.panel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(247,236,210,0.5)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([6, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
}

function label(ctx, text, x, y, size, color, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

function truncate(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  while (text.length > 4 && ctx.measureText(text + '…').width > maxWidth) text = text.slice(0, -1);
  return text + '…';
}

function drawPositionPanel(ctx, race) {
  panel(ctx, 20, 18, 168, 92);
  label(ctx, 'POSITION', 38, 44, 13, COLORS.gold);
  ctx.fillStyle = COLORS.cream;
  ctx.font = 'bold 52px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${race.rank}`, 36, 98);
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.fillStyle = 'rgba(253,246,224,0.65)';
  ctx.fillText(`/ ${race.rivals.length + 1}`, 36 + ctx.measureText(`${race.rank}`).width + 34, 98);
}

function drawLapPanel(ctx, race) {
  const player = race.player;
  panel(ctx, VIEW_WIDTH / 2 - 130, 18, 260, 92);
  label(ctx, `LAP ${Math.min(player.lap, TOTAL_LAPS)} / ${TOTAL_LAPS}`, VIEW_WIDTH / 2, 46, 17, COLORS.gold, 'center');
  label(ctx, formatTime(race.time), VIEW_WIDTH / 2, 76, 24, COLORS.cream, 'center');
  const last = player.lapTimes[player.lapTimes.length - 1];
  const best = player.lapTimes.length ? Math.min(...player.lapTimes) : 0;
  if (last) label(ctx, `LAST ${formatTime(last)} · BEST ${formatTime(best)}`, VIEW_WIDTH / 2, 98, 11.5, 'rgba(253,246,224,0.7)', 'center');
}

function drawSpeedPanel(ctx, race) {
  const player = race.player;
  const kmh = Math.round((player.speed / topSpeedWorld(player.car, MAX_SPEED)) * topKmh(player.car));
  panel(ctx, VIEW_WIDTH - 208, 18, 188, 92);
  ctx.fillStyle = player.boosting ? COLORS.boost : COLORS.cream;
  ctx.font = 'bold 52px Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${kmh}`, VIEW_WIDTH - 62, 98);
  label(ctx, 'KM/H', VIEW_WIDTH - 34, 98, 14, COLORS.gold, 'right');
  label(ctx, player.car.name, VIEW_WIDTH - 34, 44, 12.5, 'rgba(253,246,224,0.75)', 'right');
}

function drawBoostMeter(ctx, race) {
  const player = race.player;
  const x = VIEW_WIDTH - 356;
  const y = 716;
  panel(ctx, x, y - 30, 336, 62);
  label(ctx, 'BOOST', x + 16, y + 8, 14, COLORS.boost);
  const segments = 12;
  const filled = Math.round((player.boost / 100) * segments);
  for (let i = 0; i < segments; i++) {
    const sx = x + 92 + i * 19;
    ctx.fillStyle = i < filled ? (player.boost >= 100 ? COLORS.gold : COLORS.boost) : 'rgba(253,246,224,0.16)';
    ctx.beginPath();
    ctx.roundRect(sx, y - 12, 15, 22, 3);
    ctx.fill();
  }
  if (player.boost >= 100) {
    if (Math.floor(race.time * 3) % 2 === 0) label(ctx, 'SHIFT!', x + 92, y + 26, 12.5, COLORS.gold);
  } else if (player.drafting) {
    label(ctx, 'DRAFTING +', x + 92, y + 26, 12.5, COLORS.mint);
  } else if (player.boosting) {
    label(ctx, 'BOOSTING', x + 92, y + 26, 12.5, COLORS.boost);
  }
}

function drawProgressRibbon(ctx, race) {
  const raceDistance = TOTAL_LAPS * race.track.totalLength;
  const x0 = 400;
  const x1 = 880;
  const y = 762;
  ctx.strokeStyle = 'rgba(247,236,210,0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let lap = 1; lap < TOTAL_LAPS; lap++) {
    const tx = x0 + (x1 - x0) * (lap / TOTAL_LAPS);
    ctx.fillStyle = 'rgba(247,236,210,0.6)';
    ctx.fillRect(tx - 1, y - 7, 2, 14);
  }
  label(ctx, 'START', x0 - 6, y + 4, 10.5, 'rgba(253,246,224,0.6)', 'right');
  label(ctx, 'FINISH', x1 + 8, y + 4, 10.5, COLORS.gold);
  for (const rival of race.rivals) {
    const fx = x0 + (x1 - x0) * Math.min(1, rival.progress / raceDistance);
    ctx.fillStyle = rival.car.paint[0];
    ctx.beginPath();
    ctx.arc(fx, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,12,30,0.7)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  const px = x0 + (x1 - x0) * Math.min(1, race.player.totalProgress / raceDistance);
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.arc(px, y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff8e6';
  ctx.lineWidth = 2.2;
  ctx.stroke();
}

const FEED_LABEL_COLORS = {
  'THE PASS': '#7fe3b1',
  'THE SCARE': '#ffd76a',
  'THE CRUNCH': '#ff7a66',
  'THE CHARGE': '#ff9a3d',
  'THE DRAFT': '#6db3e8',
  'RACE CONTROL': '#f2e3c6',
};

function drawEventFeed(ctx, race) {
  const entries = effects.feed.slice(-3);
  if (!entries.length) return;
  const x = 20;
  const w = 470;
  const h = 34 + entries.length * 25;
  const y = 800 - 18 - h;
  panel(ctx, x, y, w, h);
  label(ctx, 'FROM THE COMMENTARY BOX', x + 16, y + 22, 11, COLORS.gold);
  ctx.font = '13.5px Verdana, sans-serif';
  entries.forEach((entry, i) => {
    const ey = y + 46 + i * 25;
    ctx.fillStyle = FEED_LABEL_COLORS[entry.label] || COLORS.cream;
    ctx.font = 'bold 12.5px Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(entry.label, x + 16, ey);
    const labelWidth = ctx.measureText(entry.label).width;
    ctx.fillStyle = 'rgba(253,246,224,0.92)';
    ctx.font = '13.5px Verdana, sans-serif';
    ctx.fillText(truncate(ctx, entry.text, w - labelWidth - 46), x + 24 + labelWidth, ey);
  });
}

function drawBanner(ctx, race) {
  const banner = effects.banner;
  if (!banner) return;
  const p = banner.t / banner.dur;
  const alpha = p < 0.1 ? p / 0.1 : p > 0.78 ? Math.max(0, (1 - p) / 0.22) : 1;
  const scale = 1 + 0.35 * Math.max(0, 1 - banner.t * 3.4);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(VIEW_WIDTH / 2, 268);
  ctx.scale(scale, scale);
  ctx.font = 'bold 74px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 14;
  ctx.strokeStyle = COLORS.ink;
  ctx.strokeText(banner.title, 0, 0);
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(banner.title, 0, 0);
  if (banner.sub) {
    ctx.font = 'bold 21px Verdana, sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeText(banner.sub, 0, 40);
    ctx.fillStyle = COLORS.cream;
    ctx.fillText(banner.sub, 0, 40);
  }
  ctx.restore();
}

function drawCountdown(ctx, race) {
  const n = Math.ceil(race.countdownT);
  if (n <= 0) return;
  const frac = race.countdownT - Math.floor(race.countdownT);
  const scale = 1 + 0.4 * frac;
  ctx.save();
  ctx.translate(VIEW_WIDTH / 2, 330);
  ctx.scale(scale, scale);
  ctx.font = 'bold 130px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 20;
  ctx.strokeStyle = COLORS.ink;
  ctx.strokeText(`${n}`, 0, 44);
  ctx.fillStyle = COLORS.cream;
  ctx.fillText(`${n}`, 0, 44);
  ctx.restore();
  label(ctx, 'the ribbon is stitched — hold your line', VIEW_WIDTH / 2, 420, 17, 'rgba(253,246,224,0.85)', 'center');
}

/** Everything the HUD draws over the world for one frame. */
export function drawHUD(ctx, race) {
  drawPositionPanel(ctx, race);
  drawLapPanel(ctx, race);
  drawSpeedPanel(ctx, race);
  drawBoostMeter(ctx, race);
  drawProgressRibbon(ctx, race);
  drawEventFeed(ctx, race);
  drawBanner(ctx, race);
  if (race.state === 'countdown') drawCountdown(ctx, race);
  if (race.player.offroad && race.state === 'racing') {
    label(ctx, 'ON THE QUILT — SLOWING YOU DOWN', VIEW_WIDTH / 2, 138, 14.5, COLORS.coral, 'center');
  }
  if (race.state === 'racing' || race.state === 'countdown') {
    label(ctx, 'P pause · R restart', VIEW_WIDTH - 24, 792, 11.5, 'rgba(253,246,224,0.5)', 'right');
  }
}
