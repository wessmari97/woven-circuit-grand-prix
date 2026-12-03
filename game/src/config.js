// Woven Circuit — shared constants: the canvas, the road geometry, the race format and the
// patchwork palette every other module paints with.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;

/** Length of one road segment in world units; the whole circuit is a ring of these. */
export const SEGMENT_LENGTH = 200;
/** How many segments the camera draws ahead of the player. */
export const DRAW_DISTANCE = 170;
/** Segments per rumble-strip colour band. */
export const RUMBLE_LENGTH = 3;
/** Half-width of the ribbon road in world units. */
export const ROAD_WIDTH = 2200;
/** Camera height above the road surface. */
export const CAMERA_HEIGHT = 1020;
/** Base projection depth (1 / tan of half the field of view); boost narrows it for a speed kick. */
export const CAMERA_DEPTH = 0.84;
/** Top speed of a stat-10 car in world units a second. */
export const MAX_SPEED = SEGMENT_LENGTH * 62;
/** How hard the road's curve throws the car outward, before the car's grip stat answers. */
export const CENTRIFUGAL = 0.31;

export const TOTAL_LAPS = 3;
export const RIVAL_COUNT = 7;
/** Fixed simulation step; the race advances in these, never in raw frame time. */
export const STEP = 1 / 60;

/** The patchwork palette: quilt fields, ribbon road, cream stitching, dusk sky. */
export const COLORS = {
  skyTop: '#2b1e4f',
  skyLow: '#7a4a7e',
  skyHorizon: '#e8907c',
  moon: '#f6e7bd',
  moonShade: '#e3cd96',
  hillFar: '#4c3a6e',
  hillNear: '#5d7a4a',
  grassA: '#79a85b',
  grassB: '#8fbc6a',
  grassPatch: '#a5c46e',
  roadA: '#4a3555',
  roadB: '#513c5e',
  rumbleA: '#e86a5e',
  rumbleB: '#f2e3c6',
  stitch: '#f7ecd2',
  ink: '#1d1430',
  panel: 'rgba(23, 15, 40, 0.78)',
  gold: '#ffc94d',
  cream: '#fdf6e0',
  coral: '#ff7a66',
  mint: '#7fe3b1',
  boost: '#ff9a3d',
};
