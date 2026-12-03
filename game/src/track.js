// The Ribbon Loop: a ring of road segments woven through the patchwork — named corners,
// a quilt climb, a spool hairpin and one long moonlit straight. Built once from a seed;
// the same seed always weaves the same circuit.

import { RUMBLE_LENGTH, SEGMENT_LENGTH } from './config.js';

const SPRITE_TYPES = ['yarn', 'yarn', 'yarn', 'spool', 'sign', 'button', 'thimble'];

/**
 * Build the circuit. Returns { segments, totalLength, corners } where each segment is
 * { index, curve, yStart, yEnd, alt, sprites, cars, startLine } and corners are the named
 * stretches the event feed talks about: { name, from, to } in segment indexes.
 */
export function buildTrack(rng) {
  const segments = [];
  const corners = [];
  let lastY = 0;

  function addSegment(curve, yEnd) {
    const index = segments.length;
    segments.push({
      index,
      curve,
      yStart: lastY,
      yEnd,
      alt: Math.floor(index / RUMBLE_LENGTH) % 2 === 0,
      sprites: [],
      cars: [],
      startLine: index === 0,
    });
    lastY = yEnd;
  }

  function easeInOut(percent) {
    return percent < 0.5 ? 2 * percent * percent : 1 - Math.pow(-2 * percent + 2, 2) / 2;
  }

  /** A stretch of road: ease in, hold, ease out, climbing `dy` world units in all. */
  function addRoad(name, enter, hold, leave, curve, dy) {
    const from = segments.length;
    const startY = lastY;
    const total = enter + hold + leave;
    for (let n = 0; n < enter; n++) addSegment(curve * (n / enter), startY + dy * easeInOut(n / total));
    for (let n = 0; n < hold; n++) addSegment(curve, startY + dy * easeInOut((enter + n) / total));
    for (let n = 0; n < leave; n++) addSegment(curve * (1 - n / leave), startY + dy * easeInOut((enter + hold + n) / total));
    if (name) corners.push({ name, from, to: segments.length - 1 });
  }

  function addStraight(name, length) {
    addRoad(name, Math.floor(length / 3), Math.floor(length / 3), length - 2 * Math.floor(length / 3), 0, 0);
  }

  addStraight('Button Straight', 70);
  addRoad('Ribbon Bend', 30, 35, 30, 2.2, 0);
  addRoad('Quilt Climb', 30, 30, 30, -2.0, 1000);
  addRoad('Spool Hairpin', 25, 25, 25, 4.4, -700);
  addRoad('Moonlight Mile', 40, 60, 40, 0.7, -300);
  addRoad('Thimble Esses', 20, 20, 20, -3.4, 250);
  addRoad(null, 20, 20, 20, 3.4, -250);
  addRoad('Patchwork Plains', 30, 40, 30, 1.5, 300);
  addRoad('the Run Home', 25, 25, 25, -1.6, -300);

  // The start gantry stands a few segments in, so it is in view on the grid.
  segments[3].sprites.push({ type: 'gantry', offset: 0 });

  // Roadside dressing: yarn-ball trees, thread spools, button rocks, thimbles and signs,
  // kept clear of the start straight so the grid reads cleanly.
  for (let index = 40; index < segments.length; index++) {
    if (!rng.chance(0.16)) continue;
    const side = rng.chance(0.5) ? -1 : 1;
    segments[index].sprites.push({
      type: SPRITE_TYPES[rng.int(0, SPRITE_TYPES.length - 1)],
      offset: side * rng.range(2.1, 4.6),
    });
    if (rng.chance(0.3)) {
      segments[index].sprites.push({
        type: SPRITE_TYPES[rng.int(0, SPRITE_TYPES.length - 1)],
        offset: -side * rng.range(2.4, 5.2),
      });
    }
  }

  return { segments, totalLength: segments.length * SEGMENT_LENGTH, corners };
}

/** The segment under a distance along the circuit. */
export function findSegment(track, distance) {
  const index = Math.floor(distance / SEGMENT_LENGTH) % track.segments.length;
  return track.segments[(index + track.segments.length) % track.segments.length];
}

/** Height of the road surface at a distance, eased between the segment's two ends. */
export function roadYAt(track, distance) {
  const segment = findSegment(track, distance);
  const percent = (distance % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  return segment.yStart + (segment.yEnd - segment.yStart) * percent;
}

/** The name of the corner a segment belongs to ('the Ribbon Loop' between named parts). */
export function cornerNameAt(track, segmentIndex) {
  for (const corner of track.corners) {
    if (segmentIndex >= corner.from && segmentIndex <= corner.to) return corner.name;
  }
  return 'the Ribbon Loop';
}
