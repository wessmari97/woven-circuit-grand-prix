// The renderer: a segment-projected ribbon road through a stitched landscape. The sky, the
// button moon and the quilt hills are painted once onto offscreen canvases and scrolled for
// parallax; the road, its dressing and the cars are projected fresh every frame.

import {
  CAMERA_DEPTH, CAMERA_HEIGHT, COLORS, DRAW_DISTANCE, MAX_SPEED, ROAD_WIDTH, RUMBLE_LENGTH,
  SEGMENT_LENGTH, VIEW_HEIGHT, VIEW_WIDTH,
} from './config.js';
import { drawCarRear, topSpeedWorld } from './roster.js';
import { findSegment, roadYAt } from './track.js';

const CAR_WORLD_WIDTH = 760;
const SPRITE_WIDTHS = { yarn: 1500, spool: 880, sign: 680, button: 1080, thimble: 920, gantry: 0 };

let skyCanvas = null;
let farHillsCanvas = null;
let nearHillsCanvas = null;
let skyOffset = 0;
let hillOffset = 0;
let lastPosition = 0;

/** Forget parallax state (a new race starts). */
export function resetRender() {
  skyOffset = 0;
  hillOffset = 0;
  lastPosition = 0;
}

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** Paint the three backdrop layers once: dusk sky with a button moon, then two quilt ridges. */
function buildBackdrop() {
  const W = VIEW_WIDTH;
  const H = VIEW_HEIGHT;
  skyCanvas = makeCanvas(W, H);
  {
    const ctx = skyCanvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, H * 0.55);
    grad.addColorStop(0, COLORS.skyTop);
    grad.addColorStop(0.75, COLORS.skyLow);
    grad.addColorStop(1, COLORS.skyHorizon);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Pinprick stars in the upper sky.
    ctx.fillStyle = 'rgba(253,246,224,0.8)';
    for (let i = 0; i < 90; i++) {
      const x = (i * 173) % W;
      const y = (i * 97) % 240;
      ctx.fillRect(x, y, i % 3 === 0 ? 2.4 : 1.4, i % 3 === 0 ? 2.4 : 1.4);
    }
    // The button moon: a cream disc, four thread holes, a stitched rim.
    const mx = W * 0.79;
    const my = 118;
    const mr = 62;
    ctx.fillStyle = COLORS.moon;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.moonShade;
    ctx.beginPath();
    ctx.arc(mx - 16, my + 14, mr * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.moon;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9ae72';
    for (const [ox, oy] of [[-15, -15], [15, -15], [-15, 15], [15, 15]]) {
      ctx.beginPath();
      ctx.arc(mx + ox, my + oy, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(90,64,20,0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(mx, my, mr - 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  farHillsCanvas = quiltRidge(2048, 250, COLORS.hillFar, '#5f4a85', 64);
  nearHillsCanvas = quiltRidge(2048, 300, COLORS.hillNear, '#6f9159', 84);
}

/** One rolling ridge of patchwork: a sine silhouette filled with cloth squares and stitching. */
function quiltRidge(width, height, base, patch, cell) {
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width; x += 16) {
    const y = height * 0.52
      - Math.sin(x * 0.004 + 1.2) * height * 0.2
      - Math.sin(x * 0.0013) * height * 0.16;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fillStyle = base;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = 0.5;
  for (let gx = 0; gx < width / cell; gx++) {
    for (let gy = 0; gy < height / cell; gy++) {
      if ((gx + gy) % 2 === 0) continue;
      ctx.fillStyle = patch;
      ctx.fillRect(gx * cell, gy * cell, cell, cell);
    }
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(253,246,224,0.35)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([8, 7]);
  for (let gy = 1; gy < height / cell; gy++) {
    ctx.beginPath();
    ctx.moveTo(0, gy * cell);
    ctx.lineTo(width, gy * cell);
    ctx.stroke();
  }
  ctx.restore();
  ctx.setLineDash([]);
  return canvas;
}

function scrollLayer(ctx, image, offset, y) {
  const width = image.width;
  let start = -(offset % width);
  if (start > 0) start -= width;
  for (let x = start; x < VIEW_WIDTH; x += width) ctx.drawImage(image, x, y);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

/** One strip of the world: quilt field, rumble stones, ribbon, stitching. */
function drawSegmentStrip(ctx, segment, r1, r2) {
  const W = VIEW_WIDTH;
  // Quilt field strip.
  ctx.fillStyle = segment.alt ? COLORS.grassA : COLORS.grassB;
  ctx.fillRect(0, r2.y, W, r1.y - r2.y);
  if (segment.index % 9 === 0) {
    ctx.fillStyle = COLORS.grassPatch;
    const patchX = ((segment.index * 389) % 1000) / 1000 * W;
    ctx.fillRect(patchX, r2.y, W * 0.16, Math.max(1, r1.y - r2.y));
  }
  const rumble = segment.alt ? COLORS.rumbleA : COLORS.rumbleB;
  polygon(ctx, r1.x - r1.w * 1.16, r1.y, r1.x + r1.w * 1.16, r1.y, r2.x + r2.w * 1.16, r2.y, r2.x - r2.w * 1.16, r2.y, rumble);
  polygon(ctx, r1.x - r1.w, r1.y, r1.x + r1.w, r1.y, r2.x + r2.w, r2.y, r2.x - r2.w, r2.y, segment.alt ? COLORS.roadA : COLORS.roadB);
  if (segment.startLine) {
    // The chequered start line: two rows of cloth squares across the ribbon.
    const cols = 10;
    for (let row = 0; row < 2; row++) {
      const ya = r1.y + (r2.y - r1.y) * (row / 2);
      const yb = r1.y + (r2.y - r1.y) * ((row + 1) / 2);
      const wa = r1.w + (r2.w - r1.w) * (row / 2);
      const wb = r1.w + (r2.w - r1.w) * ((row + 1) / 2);
      const xa = r1.x + (r2.x - r1.x) * (row / 2);
      const xb = r1.x + (r2.x - r1.x) * ((row + 1) / 2);
      for (let col = 0; col < cols; col++) {
        ctx.fillStyle = (col + row) % 2 === 0 ? '#f8f2df' : '#241a30';
        const fx1 = (col / cols) * 2 - 1;
        const fx2 = ((col + 1) / cols) * 2 - 1;
        polygon(ctx, xa + fx1 * wa, ya, xa + fx2 * wa, ya, xb + fx2 * wb, yb, xb + fx1 * wb, yb, ctx.fillStyle);
      }
    }
  } else if (Math.floor(segment.index / RUMBLE_LENGTH) % 2 === 0) {
    // A dashed stitch down the middle of the ribbon.
    polygon(ctx, r1.x - r1.w * 0.018, r1.y, r1.x + r1.w * 0.018, r1.y, r2.x + r2.w * 0.018, r2.y, r2.x - r2.w * 0.018, r2.y, COLORS.stitch);
  }
}

/** A yarn-ball tree: a stick trunk under wound green yarn with loose thread arcs. */
function drawYarnTree(ctx, x, groundY, w) {
  const h = w * 1.25;
  ctx.fillStyle = '#6d4c33';
  ctx.fillRect(x - w * 0.035, groundY - h * 0.4, w * 0.07, h * 0.4);
  const greens = ['#5d8a4a', '#6f9c57', '#527a40'];
  const blobs = [[0, -0.72, 0.34], [-0.2, -0.58, 0.26], [0.21, -0.6, 0.27]];
  blobs.forEach(([ox, oy, r], i) => {
    ctx.fillStyle = greens[i % greens.length];
    ctx.beginPath();
    ctx.arc(x + ox * w, groundY + oy * h, r * w, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(240,250,230,0.4)';
    ctx.lineWidth = Math.max(1, w * 0.012);
    for (let a = 0; a < 3; a++) {
      ctx.beginPath();
      ctx.arc(x + ox * w, groundY + oy * h, r * w * (0.45 + a * 0.22), Math.PI * (0.15 + a * 0.3), Math.PI * (0.75 + a * 0.3));
      ctx.stroke();
    }
  });
}

/** A giant thread spool standing by the road. */
function drawSpool(ctx, x, groundY, w) {
  const h = w * 1.05;
  ctx.fillStyle = '#c98d54';
  ctx.fillRect(x - w * 0.52, groundY - h, w * 1.04, h * 0.13);
  ctx.fillRect(x - w * 0.52, groundY - h * 0.13, w * 1.04, h * 0.13);
  ctx.fillStyle = '#c33d2e';
  ctx.fillRect(x - w * 0.4, groundY - h * 0.87, w * 0.8, h * 0.74);
  ctx.strokeStyle = 'rgba(255,220,200,0.5)';
  ctx.lineWidth = Math.max(1, w * 0.02);
  for (let i = 1; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x - w * 0.4, groundY - h * 0.87 + (h * 0.74 * i) / 5);
    ctx.lineTo(x + w * 0.4, groundY - h * 0.87 + (h * 0.74 * i) / 5);
    ctx.stroke();
  }
}

/** A roadside sign: a cream board on a post, with a button and a chevron. */
function drawSign(ctx, x, groundY, w) {
  const h = w * 1.15;
  ctx.fillStyle = '#6d4c33';
  ctx.fillRect(x - w * 0.04, groundY - h * 0.62, w * 0.08, h * 0.62);
  ctx.fillStyle = '#f2e3c6';
  ctx.beginPath();
  ctx.roundRect(x - w * 0.5, groundY - h, w, h * 0.42, w * 0.08);
  ctx.fill();
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = Math.max(1, w * 0.02);
  ctx.setLineDash([w * 0.05, w * 0.04]);
  ctx.strokeRect(x - w * 0.42, groundY - h * 0.92, w * 0.84, h * 0.26);
  ctx.setLineDash([]);
  ctx.fillStyle = '#c33d2e';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.16, groundY - h * 0.9);
  ctx.lineTo(x + w * 0.2, groundY - h * 0.79);
  ctx.lineTo(x - w * 0.16, groundY - h * 0.68);
  ctx.closePath();
  ctx.fill();
}

/** A boulder that is plainly a coat button, half sunk in the quilt. */
function drawButtonRock(ctx, x, groundY, w) {
  const r = w * 0.5;
  ctx.fillStyle = '#8d84a8';
  ctx.beginPath();
  ctx.arc(x, groundY - r * 0.4, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a89ec2';
  ctx.beginPath();
  ctx.arc(x, groundY - r * 0.4, r * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d5478';
  for (const [ox, oy] of [[-0.18, -0.55], [0.18, -0.55], [-0.18, -0.25], [0.18, -0.25]]) {
    ctx.beginPath();
    ctx.arc(x + ox * w, groundY + oy * w, w * 0.055, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A tailor's thimble, dimpled and silver, tipped on its side by the road. */
function drawThimble(ctx, x, groundY, w) {
  const h = w * 0.92;
  ctx.fillStyle = '#b9c1cc';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.42, groundY);
  ctx.lineTo(x - w * 0.3, groundY - h * 0.82);
  ctx.quadraticCurveTo(x, groundY - h * 1.05, x + w * 0.3, groundY - h * 0.82);
  ctx.lineTo(x + w * 0.42, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8d97a5';
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      ctx.beginPath();
      ctx.arc(x - w * 0.24 + col * w * 0.16, groundY - h * (0.3 + row * 0.2), w * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSprite(ctx, type, x, groundY, w) {
  if (type === 'yarn') drawYarnTree(ctx, x, groundY, w);
  else if (type === 'spool') drawSpool(ctx, x, groundY, w);
  else if (type === 'sign') drawSign(ctx, x, groundY, w);
  else if (type === 'button') drawButtonRock(ctx, x, groundY, w);
  else if (type === 'thimble') drawThimble(ctx, x, groundY, w);
}

/** The start gantry: two stitched poles and a chequered banner over the ribbon. */
function drawGantry(ctx, r1) {
  const poleH = r1.w * 2.6;
  const topY = r1.y - poleH;
  ctx.fillStyle = '#6d4c33';
  ctx.fillRect(r1.x - r1.w * 1.14, topY, Math.max(2, r1.w * 0.07), poleH);
  ctx.fillRect(r1.x + r1.w * 1.07, topY, Math.max(2, r1.w * 0.07), poleH);
  const cols = 12;
  const cellW = (r1.w * 2.28) / cols;
  const cellH = poleH * 0.16;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < cols; col++) {
      ctx.fillStyle = (col + row) % 2 === 0 ? '#f8f2df' : '#241a30';
      ctx.fillRect(r1.x - r1.w * 1.14 + col * cellW, topY + row * cellH, cellW + 1, cellH + 1);
    }
  }
  ctx.fillStyle = '#241a30';
  ctx.font = `bold ${Math.max(9, Math.round(cellH * 1.15))}px Verdana, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('WOVEN CIRCUIT', r1.x, topY + cellH * 2 + cellH * 1.25);
}

/**
 * Draw the whole world for this frame: backdrop, ribbon, dressing, rivals, then the
 * player's car. Fills race.view with the screen positions effects and physics borrow.
 */
export function renderWorld(ctx, race) {
  if (!skyCanvas) buildBackdrop();
  const W = VIEW_WIDTH;
  const H = VIEW_HEIGHT;
  const track = race.track;
  const player = race.player;
  const segments = track.segments;
  const count = segments.length;
  const depth = CAMERA_DEPTH * (1 - 0.13 * race.fovKick);
  const playerZ = CAMERA_HEIGHT * depth;
  const position = player.totalProgress % track.totalLength;
  const base = findSegment(track, position);
  const basePercent = (position % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerY = roadYAt(track, position);

  // Parallax from the road travelled since last frame.
  let travelled = position - lastPosition;
  if (travelled < 0) travelled += track.totalLength;
  if (travelled > track.totalLength / 2) travelled = 0;
  lastPosition = position;
  skyOffset += base.curve * (travelled / SEGMENT_LENGTH) * 0.55;
  hillOffset += base.curve * (travelled / SEGMENT_LENGTH) * 1.5;

  ctx.save();
  ctx.translate(race.shakeX || 0, race.shakeY || 0);
  ctx.drawImage(skyCanvas, 0, 0);
  scrollLayer(ctx, farHillsCanvas, skyOffset, 168);
  scrollLayer(ctx, nearHillsCanvas, hillOffset, 128);

  const cameraY = playerY + CAMERA_HEIGHT;
  let maxY = H;
  let x = 0;
  let dx = -(base.curve * basePercent);
  const drawn = [];
  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const segment = segments[(base.index + n) % count];
    const looped = segment.index < base.index;
    const r1 = segment.r1 || (segment.r1 = {});
    const r2 = segment.r2 || (segment.r2 = {});
    const z1 = segment.index * SEGMENT_LENGTH;
    // Distance from the camera, which rides playerZ behind the player's own position.
    const dz1 = z1 - position + playerZ + (looped ? track.totalLength : 0);
    const dz2 = dz1 + SEGMENT_LENGTH;
    const scale1 = depth / Math.max(1, dz1);
    const scale2 = depth / Math.max(1, dz2);
    r1.scale = scale1;
    r2.scale = scale2;
    r1.x = W / 2 - scale1 * (x - player.x * ROAD_WIDTH) * (W / 2);
    r1.y = H / 2 - scale1 * (segment.yStart - cameraY) * (H / 2);
    r1.w = scale1 * ROAD_WIDTH * (W / 2);
    r2.x = W / 2 - scale2 * (x + dx - player.x * ROAD_WIDTH) * (W / 2);
    r2.y = H / 2 - scale2 * (segment.yEnd - cameraY) * (H / 2);
    r2.w = scale2 * ROAD_WIDTH * (W / 2);
    segment.clip = maxY;
    segment.drawn = false;
    if (dz1 > depth && r2.y < r1.y && r2.y < maxY) {
      drawSegmentStrip(ctx, segment, r1, r2);
      maxY = r1.y;
      segment.drawn = true;
      drawn.push(segment);
    }
    x += dx;
    dx += segment.curve;
  }

  // Dressing and rivals, far to near, clipped by the road drawn over them.
  for (let i = drawn.length - 1; i >= 0; i--) {
    const segment = drawn[i];
    const r1 = segment.r1;
    for (const sprite of segment.sprites) {
      const destW = r1.scale * SPRITE_WIDTHS[sprite.type] * (W / 2);
      if (destW < 3) continue;
      const sx = r1.x + r1.scale * sprite.offset * ROAD_WIDTH * (W / 2);
      ctx.save();
      if (r1.y > segment.clip) {
        ctx.beginPath();
        ctx.rect(0, 0, W, segment.clip);
        ctx.clip();
      }
      if (sprite.type === 'gantry') drawGantry(ctx, r1);
      else drawSprite(ctx, sprite.type, sx, r1.y, destW);
      ctx.restore();
    }
    for (const rival of segment.cars) {
      const percent = ((rival.progress % SEGMENT_LENGTH) + SEGMENT_LENGTH) % SEGMENT_LENGTH / SEGMENT_LENGTH;
      const scale = r1.scale + (segment.r2.scale - r1.scale) * percent;
      const carW = scale * CAR_WORLD_WIDTH * (W / 2);
      if (carW < 6) continue;
      const carX = r1.x + (segment.r2.x - r1.x) * percent + scale * rival.offset * ROAD_WIDTH * (W / 2);
      const carY = r1.y + (segment.r2.y - r1.y) * percent;
      ctx.save();
      if (carY > segment.clip) {
        ctx.beginPath();
        ctx.rect(0, 0, W, segment.clip);
        ctx.clip();
      }
      ctx.fillStyle = 'rgba(20,12,30,0.35)';
      ctx.beginPath();
      ctx.ellipse(carX, carY, carW * 0.52, carW * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
      drawCarRear(ctx, rival.car, carX, carY, carW, 0, !!rival.braking, 0);
      ctx.restore();
      race.view.rivalScreen.set(rival, { x: carX, y: carY, w: carW });
    }
  }

  // The player's car, big at the bottom of the frame, leaning with the steering.
  const speedPercent = player.speed / topSpeedWorld(player.car, MAX_SPEED);
  const bounce = Math.sin(race.time * 39) * speedPercent * 1.6;
  const carW = 348 * (1 + race.fovKick * 0.07);
  const carX = W / 2 + race.steerVisual * 7;
  const carY = H - 14 + bounce;
  ctx.fillStyle = 'rgba(20,12,30,0.4)';
  ctx.beginPath();
  ctx.ellipse(carX, carY + 2, carW * 0.52, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  const flame = player.boosting ? 0.65 + Math.sin(race.time * 43) * 0.3 : 0;
  drawCarRear(ctx, player.car, carX, carY, carW, race.steerVisual * 0.045, player.braking, flame);
  race.view.playerX = carX;
  race.view.playerY = carY;
  race.view.playerW = carW;
  ctx.restore();
}
