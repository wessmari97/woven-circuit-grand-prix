// Woven Circuit — Patchwork Grand Prix. Boot: size the canvas, bind the keys, start the
// meeting and run it in fixed steps so the race is the same race at any refresh rate.
// A ?shot=<scene> address stages a screenshot scene instead (see scenes.js).

import { STEP } from './config.js';
import { bindInput } from './input.js';
import { createRace } from './race.js';
import { stageScene } from './scenes.js';
import { updateEffects } from './effects.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;

const race = createRace(seed);
bindInput(canvas);

const shot = params.get('shot');
if (shot) stageScene(shot, race);

// A handle for local testing and curious players: the whole meeting, live.
window.WOVEN_CIRCUIT = { race, stageScene };

let last = performance.now();
let accumulator = 0;
let lastStatus = '';

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  if (race.frozen) {
    // A staged scene: the race holds still, the confetti and flames keep breathing.
    updateEffects(dt);
    race.time += dt;
  } else {
    accumulator += dt;
    while (accumulator >= STEP) {
      race.update(STEP);
      accumulator -= STEP;
    }
  }
  race.draw(ctx);
  const summary = race.state === 'racing' || race.state === 'countdown'
    ? `Lap ${Math.min(race.player.lap, 3)} of 3, position ${race.rank} of ${race.rivals.length + 1}.`
    : race.state;
  if (summary !== lastStatus) {
    lastStatus = summary;
    if (status) status.textContent = `Woven Circuit: ${summary}`;
  }
}

requestAnimationFrame(frame);
