// The race itself: the state machine that runs the meeting — car select, countdown,
// three laps against the field, and the results table — plus the racecraft bookkeeping
// (passes, near misses, the boost economy's jackpots) that the feed and banners report.

import { MAX_SPEED, TOTAL_LAPS, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { createRng } from './random.js';
import { CARS, topKmh, topSpeedWorld } from './roster.js';
import { buildTrack, cornerNameAt, findSegment } from './track.js';
import { input, takeClicks, takePress } from './input.js';
import { createPlayer, updatePlayer } from './physics.js';
import { createRivals, refreshRoadCars, updateRivals } from './rivals.js';
import {
  announce, drawParticles, drawSpeedLines, effects, postFeed, resetEffects, spawnConfetti,
  spawnSparks, updateEffects,
} from './effects.js';
import { renderWorld, resetRender } from './render.js';
import { drawHUD } from './hud.js';
import { drawPauseOverlay, drawResultsScreen, drawSelectScreen, ordinal, selectCardRect } from './screens.js';
import {
  beepCountdown, chimeNearMiss, chimeOvertake, engineHum, engineStop, fanfareFinish, unlockAudio,
} from './audio.js';

/** A fresh meeting in the select parlour. `seed` weaves the circuit and the field. */
export function createRace(seed) {
  const race = {
    seed,
    attempt: 0,
    state: 'select',
    selection: 2,
    playerCar: CARS[2],
    track: buildTrack(createRng(seed)),
    player: createPlayer(CARS[2]),
    rivals: [],
    time: 0,
    countdownT: 0,
    lastCount: 4,
    rank: 8,
    prevRank: 8,
    nearChain: 0,
    nearChainTimer: 0,
    announceCooldown: 0,
    boostFullTold: false,
    fovKick: 0,
    steerVisual: 0,
    shakeX: 0,
    shakeY: 0,
    frozen: false,
    results: null,
    stats: { nearMisses: 0, overtakes: 0, topKmh: 0 },
    usedSegments: [],
    view: { playerX: VIEW_WIDTH / 2, playerY: VIEW_HEIGHT - 14, playerW: 348, rivalScreen: new Map() },
    update(dt) { updateRace(race, dt); },
    draw(ctx) { drawRace(race, ctx); },
  };
  return race;
}

/** Put the chosen car on the grid, the field around it, and start the countdown. */
export function setupRace(race) {
  race.attempt += 1;
  const rng = createRng(race.seed * 131 + race.attempt * 7919);
  race.player = createPlayer(race.playerCar);
  race.rivals = createRivals(rng, race.playerCar);
  race.time = 0;
  race.countdownT = 3.4;
  race.lastCount = 4;
  race.rank = race.rivals.length + 1;
  race.prevRank = race.rank;
  race.nearChain = 0;
  race.nearChainTimer = 0;
  race.announceCooldown = 0;
  race.boostFullTold = false;
  race.fovKick = 0;
  race.results = null;
  race.stats = { nearMisses: 0, overtakes: 0, topKmh: 0 };
  race.state = 'countdown';
  resetEffects();
  resetRender();
  refreshRoadCars(race.rivals, race.track, race.usedSegments);
  postFeed('RACE CONTROL', `three laps of the Ribbon Loop — ${race.playerCar.name} against seven hungry rivals`);
  postFeed('THE GRID', 'you start at the back. the only way is through.');
}

function updateSelect(race) {
  const cols = 4;
  if (takePress('ArrowLeft') || takePress('KeyA')) race.selection = (race.selection + CARS.length - 1) % CARS.length;
  if (takePress('ArrowRight') || takePress('KeyD')) race.selection = (race.selection + 1) % CARS.length;
  if (takePress('ArrowUp') || takePress('KeyW')) race.selection = (race.selection + CARS.length - cols) % CARS.length;
  if (takePress('ArrowDown') || takePress('KeyS')) race.selection = (race.selection + cols) % CARS.length;
  if (input.mouseX >= 0) {
    CARS.forEach((car, index) => {
      const rect = selectCardRect(index);
      if (input.mouseX >= rect.x && input.mouseX <= rect.x + rect.w && input.mouseY >= rect.y && input.mouseY <= rect.y + rect.h) {
        race.selection = index;
      }
    });
  }
  let start = takePress('Enter') || takePress('Space');
  for (const click of takeClicks()) {
    CARS.forEach((car, index) => {
      const rect = selectCardRect(index);
      if (click.x >= rect.x && click.x <= rect.x + rect.w && click.y >= rect.y && click.y <= rect.y + rect.h) {
        if (race.selection === index) start = true;
        race.selection = index;
      }
    });
  }
  input.pressed.length = 0;
  if (start) {
    race.playerCar = CARS[race.selection];
    unlockAudio();
    setupRace(race);
  }
}

function updateCountdown(race, dt) {
  race.countdownT -= dt;
  const count = Math.ceil(race.countdownT);
  if (count < race.lastCount && count > 0) {
    race.lastCount = count;
    beepCountdown(false);
  }
  race.steerVisual *= 0.9;
  if (race.countdownT <= 0) {
    race.state = 'racing';
    beepCountdown(true);
    announce('GO!', 'three laps — make them count', 0.9);
    postFeed('RACE CONTROL', 'away! the ribbon unspools');
  }
}

function watchPasses(race, aheadBefore) {
  const player = race.player;
  const carTop = topSpeedWorld(player.car, MAX_SPEED);
  for (const rival of race.rivals) {
    const wasAhead = aheadBefore.get(rival);
    const isAhead = rival.progress > player.totalProgress;
    if (!wasAhead || isAhead) continue;
    // The player just went past this rival: score the pass by its margin.
    const lateral = Math.abs(player.x - rival.offset);
    if (lateral < 0.82 && player.speed > carTop * 0.6) {
      race.nearChain += 1;
      race.nearChainTimer = 4;
      race.stats.nearMisses += 1;
      player.boost = Math.min(100, player.boost + 17);
      const at = race.view.rivalScreen.get(rival);
      if (at) spawnSparks(at.x, at.y - at.w * 0.2, 14);
      chimeNearMiss();
      if (race.nearChain >= 2) announce(`NEAR MISS ×${race.nearChain}`, 'a whisker of daylight', 1.15);
      postFeed('THE SCARE', `threaded past ${rival.driver} with a whisker to spare`);
    } else {
      player.boost = Math.min(100, player.boost + 9);
      const corner = cornerNameAt(race.track, player.segmentIndex || 0);
      postFeed('THE PASS', `slipped past ${rival.driver} at ${corner}`);
    }
    if (player.boost >= 100 && !race.boostFullTold) {
      race.boostFullTold = true;
      postFeed('THE CHARGE', 'boost meter full — SHIFT spends it, all of it');
    }
  }
  const rank = 1 + race.rivals.filter((rival) => rival.progress > player.totalProgress).length;
  if (rank < race.prevRank) {
    race.stats.overtakes += race.prevRank - rank;
    if (race.announceCooldown <= 0 && race.state === 'racing') {
      announce('OVERTAKE!', `now running ${ordinal(rank)} of ${race.rivals.length + 1}`, 1.2);
      chimeOvertake();
      race.announceCooldown = 2.4;
    }
  }
  race.rank = rank;
  race.prevRank = rank;
}

function buildResults(race) {
  const raceDistance = TOTAL_LAPS * race.track.totalLength;
  const rows = [{
    driver: 'YOU', car: race.playerCar, isPlayer: true,
    time: race.player.finishTime, gapMeters: 0,
  }];
  for (const rival of race.rivals) {
    rows.push({
      driver: rival.driver, car: rival.car, isPlayer: false,
      time: rival.finished ? rival.finishTime : null,
      gapMeters: Math.max(0, Math.round((raceDistance - rival.progress) / 46)),
    });
  }
  rows.sort((a, b) => {
    if (a.time !== null && b.time !== null) return a.time - b.time;
    if (a.time !== null) return -1;
    if (b.time !== null) return 1;
    return a.gapMeters - b.gapMeters;
  });
  race.results = { rows, place: rows.findIndex((row) => row.isPlayer) + 1 };
}

function updateRacing(race, dt) {
  race.time += dt;
  const aheadBefore = new Map(race.rivals.map((rival) => [rival, rival.progress > race.player.totalProgress]));
  updatePlayer(race, dt, input);
  updateRivals(race.rivals, dt, race.track, race.time, race.player.totalProgress);
  refreshRoadCars(race.rivals, race.track, race.usedSegments);
  watchPasses(race, aheadBefore);

  if (race.nearChainTimer > 0) {
    race.nearChainTimer -= dt;
    if (race.nearChainTimer <= 0) race.nearChain = 0;
  }
  if (race.announceCooldown > 0) race.announceCooldown -= dt;
  race.fovKick += ((race.player.boosting ? 1 : 0) - race.fovKick) * Math.min(1, dt * 3.2);
  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  race.steerVisual += (steer - race.steerVisual) * Math.min(1, dt * 9);
  const kmh = Math.round((race.player.speed / topSpeedWorld(race.playerCar, MAX_SPEED)) * topKmh(race.playerCar));
  if (kmh > race.stats.topKmh) race.stats.topKmh = kmh;
  engineHum(race.player.speed / topSpeedWorld(race.playerCar, MAX_SPEED), race.player.boosting);

  if (race.player.finished) {
    buildResults(race);
    race.state = 'finished';
    announce('FINISH!', `you take ${ordinal(race.results.place)} — the quilt applauds`, 2.2);
    postFeed('RACE CONTROL', `chequered banner — ${ordinal(race.results.place)} place for the ${race.playerCar.name}`);
    spawnConfetti(VIEW_WIDTH / 2, 130, 110);
    fanfareFinish();
    engineStop();
  }
}

function updateRace(race, dt) {
  if (race.state !== 'select' && takePress('KeyP')) {
    if (race.state === 'paused') race.state = race.pausedFrom;
    else if (race.state === 'racing' || race.state === 'countdown') {
      race.pausedFrom = race.state;
      race.state = 'paused';
    }
  }
  if ((race.state === 'racing' || race.state === 'countdown' || race.state === 'paused') && takePress('KeyR')) {
    setupRace(race);
    return;
  }
  if (race.state === 'finished' || race.state === 'paused') {
    if (takePress('KeyC')) {
      race.state = 'select';
      engineStop();
      return;
    }
    if (race.state === 'finished' && (takePress('Enter') || takePress('Space'))) {
      setupRace(race);
      return;
    }
  }

  switch (race.state) {
    case 'select':
      updateSelect(race);
      break;
    case 'countdown':
      updateCountdown(race, dt);
      updateEffects(dt);
      break;
    case 'racing':
      updateRacing(race, dt);
      updateEffects(dt);
      break;
    case 'finished':
      updateRivals(race.rivals, dt, race.track, race.time, race.player.totalProgress);
      refreshRoadCars(race.rivals, race.track, race.usedSegments);
      updateEffects(dt);
      break;
    default:
      break;
  }
  race.shakeX = effects.shakeX;
  race.shakeY = effects.shakeY;
  if (race.state !== 'select') input.pressed.length = 0;
}

function drawRace(race, ctx) {
  if (race.state === 'select') {
    drawSelectScreen(ctx, race);
    return;
  }
  renderWorld(ctx, race);
  const speedPercent = race.player.speed / topSpeedWorld(race.playerCar, MAX_SPEED);
  drawSpeedLines(ctx, VIEW_WIDTH, VIEW_HEIGHT, race.fovKick * Math.min(1, speedPercent + 0.25));
  drawParticles(ctx);
  drawHUD(ctx, race);
  if (race.state === 'paused') drawPauseOverlay(ctx);
  if (race.state === 'finished') drawResultsScreen(ctx, race);
}
