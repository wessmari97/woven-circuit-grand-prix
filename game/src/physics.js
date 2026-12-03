// The player's car: steering, the road's outward throw, braking that corners reward,
// off-road quilt drag, drafting, the boost meter's economy and what a crash costs.
// race.js watches the same state for passes, near misses and the lap book.

import { CENTRIFUGAL, MAX_SPEED, SEGMENT_LENGTH, TOTAL_LAPS } from './config.js';
import { accelWorld, gripFactor, topSpeedWorld } from './roster.js';
import { findSegment } from './track.js';
import { addShake, announce, postFeed, spawnSmoke, spawnSparks } from './effects.js';
import { thudCrash } from './audio.js';

export function createPlayer(car) {
  return {
    car,
    x: 0,
    speed: 0,
    totalProgress: 0,
    lap: 1,
    lapStart: 0,
    lapTimes: [],
    boost: 35,
    boosting: false,
    braking: false,
    drifting: false,
    offroad: false,
    crashCooldown: 0,
    draftTime: 0,
    finished: false,
    finishTime: 0,
  };
}

/**
 * Advance the player one step. `view` carries last frame's screen positions (from render.js)
 * so sparks and smoke land where the cars were drawn.
 */
export function updatePlayer(race, dt, controls) {
  const player = race.player;
  const track = race.track;
  const car = player.car;
  const carTop = topSpeedWorld(car, MAX_SPEED);
  const position = player.totalProgress % track.totalLength;
  const segment = findSegment(track, position);
  const speedPercent = player.speed / carTop;
  const grip = gripFactor(car);

  // Steering, and the road throwing the car outward through the corner.
  const steer = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
  const dx = dt * 2.15 * speedPercent;
  player.x += dx * steer * (0.72 + grip * 0.45);
  player.drifting = steer !== 0 && speedPercent > 0.68 && !player.offroad;
  if (player.drifting) player.x += dx * steer * 0.22;
  player.x -= dx * speedPercent * segment.curve * (CENTRIFUGAL / grip);
  player.x = Math.max(-2.3, Math.min(2.3, player.x));
  player.offroad = Math.abs(player.x) > 1.02;

  // Boost: SHIFT spends the meter for a third again on the top speed and a fat shove.
  const wantBoost = controls.boost && player.boost > 1 && player.speed > carTop * 0.3;
  player.boosting = wantBoost;
  if (player.boosting) player.boost = Math.max(0, player.boost - 30 * dt);
  const topNow = carTop * (player.boosting ? 1.3 : 1);

  // Throttle, brake and drag.
  player.braking = controls.down && player.speed > 10;
  if (controls.up) player.speed += accelWorld(car, MAX_SPEED) * (player.boosting ? 1.3 : 1) * dt;
  else player.speed -= carTop * 0.16 * dt;
  if (controls.down) player.speed -= carTop * 1.12 * dt;
  if (player.offroad && player.speed > carTop * 0.3) {
    player.speed -= carTop * 0.85 * dt;
    if (Math.random() < 0.5) spawnSmoke(race.view.playerX + (Math.random() - 0.5) * 90, race.view.playerY - 6, 1, 70);
  }
  if (player.drifting && Math.random() < 0.65) {
    spawnSmoke(race.view.playerX - steer * race.view.playerW * 0.32, race.view.playerY - 4, 1, 26);
  }
  player.speed = Math.max(0, Math.min(topNow, player.speed));

  // Drafting: tucked behind a rival, the meter fills and the air pulls you along.
  player.drafting = false;
  if (player.crashCooldown > 0) player.crashCooldown -= dt;
  for (const rival of race.rivals) {
    const gap = rival.progress - player.totalProgress;
    const lateral = Math.abs(rival.offset - player.x);
    if (gap > 120 && gap < 720 && lateral < 0.34 && player.speed > carTop * 0.45) {
      player.drafting = true;
      player.boost = Math.min(100, player.boost + 11 * dt);
      player.speed = Math.min(topNow, player.speed + carTop * 0.05 * dt);
    }
    // A crash: same patch of ribbon, closing fast. It costs most of the speed difference.
    if (player.crashCooldown <= 0 && gap > -140 && gap < 260 && lateral < 0.37 && player.speed > rival.speed + 320) {
      player.speed = rival.speed * 0.55;
      player.crashCooldown = 1.1;
      addShake(11);
      const at = race.view.rivalScreen.get(rival);
      spawnSparks(at ? at.x : race.view.playerX, at ? at.y : race.view.playerY - 40, 22);
      postFeed('THE CRUNCH', `folded into the back of ${rival.driver} — the quilt forgives, the clock does not`);
      thudCrash();
    }
  }

  // Along the ribbon.
  player.totalProgress += player.speed * dt;
  const newLap = Math.floor(player.totalProgress / track.totalLength) + 1;
  if (newLap !== player.lap && !player.finished) {
    player.lapTimes.push(race.time - player.lapStart);
    player.lapStart = race.time;
    player.lap = newLap;
    if (player.lap === TOTAL_LAPS) {
      announce('FINAL LAP!', 'one more time around the ribbon');
      postFeed('RACE CONTROL', 'final lap — the button moon is watching');
    } else if (player.lap <= TOTAL_LAPS) {
      announce(`LAP ${player.lap}`, `of ${TOTAL_LAPS} — keep it stitched`);
      postFeed('RACE CONTROL', `lap ${player.lap} of ${TOTAL_LAPS} begins`);
    }
  }
  if (!player.finished && player.totalProgress >= TOTAL_LAPS * track.totalLength) {
    player.finished = true;
    player.finishTime = race.time;
  }
  player.segmentIndex = Math.floor(position / SEGMENT_LENGTH);
}
