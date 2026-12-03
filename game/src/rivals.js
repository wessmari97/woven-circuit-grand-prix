// The field: seven rival drivers in roster cars of their own. Each one paces itself by the
// corner ahead, wanders its lane on a slow sine, gives room when caught and leans on a
// gentle rubber band so the pack stays close for the whole race — nobody wins a parade.

import { MAX_SPEED, TOTAL_LAPS } from './config.js';
import { CARS, RIVAL_DRIVERS, accelWorld, gripFactor, topSpeedWorld } from './roster.js';
import { findSegment } from './track.js';

/**
 * Build the field around the player's car: seven other roster cars, seven named drivers,
 * staggered on the grid ahead of the player, each with its own skill.
 */
export function createRivals(rng, playerCar) {
  const pool = CARS.filter((car) => car !== playerCar);
  const rivals = [];
  for (let i = 0; i < RIVAL_DRIVERS.length; i++) {
    const car = pool[(i * 2 + rng.int(0, 2)) % pool.length];
    rivals.push({
      car,
      driver: RIVAL_DRIVERS[i],
      // Grid slots ahead of the player; slot 1 is the nearest.
      progress: (RIVAL_DRIVERS.length - i) * 430 + 260,
      offset: (i % 3 - 1) * 0.45,
      offsetTarget: 0,
      speed: 0,
      skill: 0.9 + (i / RIVAL_DRIVERS.length) * 0.09 + rng.range(-0.012, 0.012),
      phase: rng.range(0, Math.PI * 2),
      wanderSpeed: rng.range(0.14, 0.3),
      finished: false,
      finishTime: 0,
    });
  }
  return rivals;
}

/** Advance every rival by one step. `playerProgress` feeds the rubber band. */
export function updateRivals(rivals, dt, track, raceTime, playerProgress) {
  const raceDistance = TOTAL_LAPS * track.totalLength;
  for (const rival of rivals) {
    const carTop = topSpeedWorld(rival.car, MAX_SPEED);
    // Pace: the corner a moment ahead sets the target speed; grip answers the curve.
    const ahead = findSegment(track, rival.progress + rival.speed * 0.85 + 220);
    const curveLoad = Math.min(0.52, (Math.abs(ahead.curve) * 0.085) / gripFactor(rival.car));
    let target = carTop * rival.skill * (1 - curveLoad);
    // The rubber band: a runaway leader eases off, a dropped rival finds a second wind.
    const gap = rival.progress - playerProgress;
    if (gap > 7000) target *= 0.962;
    else if (gap < -7000) target *= 1.032;
    const accel = accelWorld(rival.car, MAX_SPEED) * 0.82;
    rival.braking = target < rival.speed - 24;
    if (rival.speed < target) rival.speed = Math.min(target, rival.speed + accel * dt);
    else rival.speed = Math.max(target, rival.speed - carTop * 0.7 * dt);

    // Lane: a slow wander, plus manners — move over when a car is right behind in the lane.
    rival.offsetTarget = Math.sin(raceTime * rival.wanderSpeed + rival.phase) * 0.52;
    for (const other of rivals) {
      if (other === rival) continue;
      const behind = rival.progress - other.progress;
      if (behind > 0 && behind < 340 && Math.abs(other.offset - rival.offset) < 0.42) {
        rival.offsetTarget += rival.offset <= other.offset ? -0.42 : 0.42;
      }
    }
    rival.offsetTarget = Math.max(-0.78, Math.min(0.78, rival.offsetTarget));
    const shift = rival.offsetTarget - rival.offset;
    rival.offset += Math.max(-dt * 0.55, Math.min(dt * 0.55, shift));

    rival.progress += rival.speed * dt;
    if (!rival.finished && rival.progress >= raceDistance) {
      rival.finished = true;
      rival.finishTime = raceTime - (rival.progress - raceDistance) / Math.max(1, rival.speed);
    }
  }
}

/**
 * File every rival into the road segment it currently stands on, for the renderer,
 * clearing the segments used last frame (tracked in `usedSegments`).
 */
export function refreshRoadCars(rivals, track, usedSegments) {
  for (const segment of usedSegments) segment.cars.length = 0;
  usedSegments.length = 0;
  for (const rival of rivals) {
    const segment = findSegment(track, rival.progress);
    segment.cars.push(rival);
    if (!usedSegments.includes(segment)) usedSegments.push(segment);
  }
}
