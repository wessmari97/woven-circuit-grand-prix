// Screenshot scenes behind ?shot=select|race|boost|finish. Each one plays the real game
// forward with a steady-handed autopilot, so the frame is what a real race looks like —
// same seed, same frame, every time. The race is then frozen for the camera.

import { MAX_SPEED, STEP } from './config.js';
import { CARS, topSpeedWorld } from './roster.js';
import { findSegment } from './track.js';
import { input } from './input.js';
import { setupRace } from './race.js';
import { postFeed } from './effects.js';

/**
 * The autopilot's hands: aim for the inside of the bend ahead, give rivals a car's width,
 * brake when the bend is sharp and the speed is high, spend a full meter on straights.
 */
function pilotDrive(race) {
  const player = race.player;
  const track = race.track;
  const carTop = topSpeedWorld(player.car, MAX_SPEED);
  const speedPercent = player.speed / carTop;
  const ahead = findSegment(track, player.totalProgress + 260 + player.speed * 0.55);
  let target = Math.max(-0.62, Math.min(0.62, ahead.curve * 0.16));
  for (const rival of race.rivals) {
    const gap = rival.progress - player.totalProgress;
    if (gap > 0 && gap < 560 && Math.abs(rival.offset - player.x) < 0.55) {
      target = rival.offset + (player.x <= rival.offset ? -0.66 : 0.66);
      target = Math.max(-0.85, Math.min(0.85, target));
    }
  }
  input.left = player.x > target + 0.06;
  input.right = player.x < target - 0.06;
  input.up = true;
  input.down = Math.abs(ahead.curve) > 2.7 && speedPercent > 0.6;
  input.boost = player.boost > 92 && Math.abs(ahead.curve) < 0.8;
}

/** Run the real race forward under the autopilot until `done(race)` or the step cap. */
function runScene(race, done, capSteps) {
  let steps = 0;
  while (!done(race) && steps < capSteps) {
    if (race.state === 'racing') pilotDrive(race);
    race.update(STEP);
    steps++;
  }
  input.left = input.right = input.up = input.down = input.boost = false;
  return steps;
}

function startStagedRace(race, carIndex) {
  race.selection = carIndex;
  race.playerCar = CARS[carIndex];
  setupRace(race);
}

/**
 * Set the race to the named scene. 'select' shows the parlour; the others start a race in
 * the named car and drive it to the moment the camera wants.
 */
export function stageScene(name, race) {
  if (name === 'select') {
    race.selection = 4; // the Spool Rocket, mid-parlour
    race.state = 'select';
    return race;
  }
  if (name === 'boost') {
    startStagedRace(race, 2); // Velvet Comet
    // Phase 1: drive deep into the race with the meter saved, until a rival sits just
    // ahead on a gentle stretch at real speed — the moment a player would spend it.
    let steps = 0;
    while (steps < 60 * 45) {
      if (race.state === 'racing') {
        pilotDrive(race);
        input.boost = false; // the autopilot saves the meter for the camera
      }
      race.update(STEP);
      steps++;
      const player = race.player;
      const nearRival = race.rivals.some((rival) => {
        const gap = rival.progress - player.totalProgress;
        return gap > 200 && gap < 720 && Math.abs(rival.offset - player.x) < 0.45;
      });
      const gentle = Math.abs(findSegment(race.track, player.totalProgress).curve) < 1.2;
      if (race.time > 9 && nearRival && gentle && player.speed > 7800) break;
    }
    // Phase 2: spend it — sixteen steps with the boost held open behind the rival.
    race.player.boost = 100;
    for (let i = 0; i < 16; i++) {
      pilotDrive(race);
      input.boost = true;
      race.update(STEP);
    }
    input.left = input.right = input.up = input.down = input.boost = false;
    race.player.boosting = true;
    race.player.boost = 57;
    race.fovKick = Math.max(race.fovKick, 0.85);
    postFeed('THE CHARGE', 'boost spent in one long flame — the field comes back to you');
    race.frozen = true;
    return race;
  }
  if (name === 'finish') {
    startStagedRace(race, 2);
    runScene(race, (r) => r.state === 'finished', 60 * 300);
    race.frozen = true;
    return race;
  }
  // 'race' (and anything else): mid-race on the Ribbon Bend, field in sight, lap 1 or 2.
  startStagedRace(race, 2);
  const bend = race.track.corners.find((corner) => corner.name === 'Ribbon Bend');
  runScene(race, (r) => {
    const player = r.player;
    const segIndex = player.segmentIndex || 0;
    const inBend = bend && segIndex >= bend.from + 12 && segIndex <= bend.to - 6;
    const rivalsAhead = r.rivals.filter((rival) => {
      const gap = rival.progress - player.totalProgress;
      return gap > 200 && gap < 2800;
    }).length;
    return inBend && rivalsAhead >= 2 && player.speed > 5200 && r.rank >= 3 && r.rank <= 6;
  }, 60 * 50);
  race.player.boost = Math.max(race.player.boost, 68);
  race.frozen = true;
  return race;
}
