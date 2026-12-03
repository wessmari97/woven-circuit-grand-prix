// The roster: twelve patchwork racers, each with its own silhouette, paint, stitching and
// temperament. Cars are drawn in code — a side profile for the select screen and a rear view
// for the road — so every one of them reads differently at a glance.

/**
 * A car. `shape` picks the body the painters draw; `top`, `acc` and `grip` are 1..10 stats;
 * paint is body / shade (darker) / trim (accents, lights, stitching thread).
 */
export const CARS = [
  { name: 'BUTTON BANDIT', shape: 'hatch', top: 6, acc: 8, grip: 8, spoiler: false, stripe: true,
    paint: ['#e8546d', '#b93a52', '#ffd9de'], flavor: 'A coat-pocket runabout that never met a corner it could not buttonhole.' },
  { name: 'THIMBLE DART', shape: 'wedge', top: 7, acc: 10, grip: 6, spoiler: false, stripe: false,
    paint: ['#69d2a0', '#3da878', '#eafff3'], flavor: 'Light as a sewing basket and twice as quick off the mark.' },
  { name: 'VELVET COMET', shape: 'wedge', top: 10, acc: 6, grip: 7, spoiler: true, stripe: true,
    paint: ['#7b4fd0', '#57339c', '#e6d9ff'], flavor: 'A midnight comet in a velvet sleeve. Built for the Moonlight Mile.' },
  { name: 'PATCHWORK PONY', shape: 'muscle', top: 8, acc: 9, grip: 5, spoiler: false, stripe: false,
    paint: ['#e8913a', '#c06d24', '#fff0d6'], flavor: 'Stitched from six other ponies. Kicks like all of them at once.' },
  { name: 'SPOOL ROCKET', shape: 'longhood', top: 10, acc: 7, grip: 4, spoiler: true, stripe: true,
    paint: ['#f2e3c6', '#d9bd8a', '#c33d2e'], flavor: 'A whole spool of thread wound into one long, loud straight line.' },
  { name: 'MISO MINI', shape: 'round', top: 5, acc: 7, grip: 10, spoiler: false, stripe: false,
    paint: ['#d9a05f', '#b57e3e', '#ffedd2'], flavor: 'Small, round and glued to the ribbon. Corners are its home address.' },
  { name: 'DENIM DUKE', shape: 'boxy', top: 6, acc: 6, grip: 9, spoiler: false, stripe: true,
    paint: ['#4a6fb5', '#33507f', '#dbe7ff'], flavor: 'Double-stitched and twice as stubborn. Rivets over ribbons.' },
  { name: 'SATIN STINGRAY', shape: 'wedge', top: 9, acc: 7, grip: 8, spoiler: true, stripe: false,
    paint: ['#3fb8af', '#2a8a84', '#dcfffa'], flavor: 'Wide, low and slippery as satin on a ballroom floor.' },
  { name: 'BASTING BOLT', shape: 'wedge', top: 9, acc: 10, grip: 5, spoiler: false, stripe: true,
    paint: ['#f5c33b', '#d9a41f', '#5b4a12'], flavor: 'A loose stitch at full sprint: barely held together, barely catchable.' },
  { name: 'QUILT QUEEN', shape: 'longhood', top: 8, acc: 5, grip: 8, spoiler: false, stripe: false,
    paint: ['#a63d5c', '#7e2c44', '#ffd9a8'], flavor: 'Arrives like royalty and brakes like it, too. Plan your pass early.' },
  { name: 'HEMLINE HERO', shape: 'roadster', top: 8, acc: 8, grip: 7, spoiler: false, stripe: false,
    paint: ['#6db3e8', '#4785bd', '#eaf7ff'], flavor: 'No roof, no worries. The button moon is its headliner.' },
  { name: 'LOOM LORD', shape: 'hauler', top: 5, acc: 5, grip: 10, spoiler: false, stripe: false,
    paint: ['#5d8a4a', '#40602f', '#eaffe0'], flavor: 'A wardrobe on wheels. It does not move for anyone, ever.' },
];

/** The seven rival drivers who contest every race, each in a roster car of their own. */
export const RIVAL_DRIVERS = ['MISO', 'POPPY', 'ZIGGY', 'BUTTONS', 'VELVET', 'PATCH', 'SPOOLINA'];

/** Display top speed in km/h for a car's top-speed stat. */
export function topKmh(car) {
  return 176 + car.top * 17;
}

/** World-units top speed for a car's top-speed stat. */
export function topSpeedWorld(car, maxSpeed) {
  return maxSpeed * (0.78 + car.top * 0.022);
}

/** Acceleration in world units a second squared, from the accel stat. */
export function accelWorld(car, maxSpeed) {
  return maxSpeed * (0.16 + car.acc * 0.021);
}

/** Grip factor 0..1ish: how much of the road's outward throw the car shrugs off. */
export function gripFactor(car) {
  return 0.5 + car.grip * 0.062;
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A wheel with a button hubcap: four thread holes, like everything in this world. */
function drawWheel(ctx, x, y, r) {
  ctx.fillStyle = '#241a30';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f6e7bd';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241a30';
  const d = r * 0.2;
  for (const [ox, oy] of [[-d, -d], [d, -d], [-d, d], [d, d]]) {
    ctx.beginPath();
    ctx.arc(x + ox, y + oy, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The body outline of a car in side profile, in a 100x36 box with the ground at y=36. */
function profilePath(ctx, shape) {
  ctx.beginPath();
  switch (shape) {
    case 'wedge':
      ctx.moveTo(2, 30); ctx.lineTo(10, 22); ctx.lineTo(38, 19); ctx.lineTo(58, 8); ctx.lineTo(78, 9);
      ctx.lineTo(94, 20); ctx.lineTo(98, 26); ctx.lineTo(98, 31); ctx.lineTo(2, 31); break;
    case 'hatch':
      ctx.moveTo(3, 30); ctx.lineTo(6, 18); ctx.lineTo(20, 15); ctx.lineTo(34, 6); ctx.lineTo(62, 5);
      ctx.lineTo(84, 12); ctx.lineTo(96, 20); ctx.lineTo(97, 30); ctx.lineTo(3, 30); break;
    case 'muscle':
      ctx.moveTo(2, 29); ctx.lineTo(4, 21); ctx.lineTo(30, 19); ctx.lineTo(44, 9); ctx.lineTo(66, 9);
      ctx.lineTo(78, 18); ctx.lineTo(96, 20); ctx.lineTo(98, 25); ctx.lineTo(98, 30); ctx.lineTo(2, 30); break;
    case 'round':
      ctx.moveTo(3, 30); ctx.quadraticCurveTo(2, 14, 24, 11); ctx.quadraticCurveTo(36, 3, 54, 3);
      ctx.quadraticCurveTo(76, 3, 88, 13); ctx.quadraticCurveTo(98, 18, 97, 30); ctx.lineTo(3, 30); break;
    case 'boxy':
      ctx.moveTo(4, 31); ctx.lineTo(4, 12); ctx.lineTo(16, 11); ctx.lineTo(24, 4); ctx.lineTo(72, 4);
      ctx.lineTo(82, 11); ctx.lineTo(96, 12); ctx.lineTo(96, 31); ctx.lineTo(4, 31); break;
    case 'longhood':
      ctx.moveTo(2, 29); ctx.lineTo(4, 22); ctx.lineTo(38, 20); ctx.lineTo(56, 8); ctx.lineTo(76, 8);
      ctx.lineTo(88, 16); ctx.lineTo(97, 21); ctx.lineTo(98, 29); ctx.lineTo(2, 29); break;
    case 'roadster':
      ctx.moveTo(3, 29); ctx.lineTo(6, 21); ctx.lineTo(34, 19); ctx.lineTo(48, 12); ctx.lineTo(56, 12);
      ctx.lineTo(64, 19); ctx.lineTo(94, 21); ctx.lineTo(97, 26); ctx.lineTo(97, 30); ctx.lineTo(3, 30); break;
    default: // hauler
      ctx.moveTo(4, 31); ctx.lineTo(4, 8); ctx.lineTo(14, 6); ctx.lineTo(60, 6); ctx.lineTo(74, 10);
      ctx.lineTo(94, 14); ctx.lineTo(96, 22); ctx.lineTo(96, 31); ctx.lineTo(4, 31); break;
  }
  ctx.closePath();
}

/** Draw a car in side profile: centre x, ground y, `w` wide. Used by the select screen. */
export function drawCarProfile(ctx, car, cx, groundY, w) {
  const s = w / 100;
  const x0 = cx - w / 2;
  const y0 = groundY - 36 * s;
  ctx.save();
  ctx.translate(x0, y0);
  ctx.scale(s, s);
  // Body, then a darker hem along the bottom.
  profilePath(ctx, car.shape);
  ctx.fillStyle = car.paint[0];
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = car.paint[1];
  ctx.fillRect(0, 27, 100, 9);
  if (car.stripe) {
    ctx.fillStyle = car.paint[2];
    ctx.fillRect(0, 20, 100, 3.4);
  }
  if (car.name === 'PATCHWORK PONY') {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(30, 8, 16, 12);
    ctx.fillStyle = 'rgba(30,20,60,0.22)';
    ctx.fillRect(62, 14, 15, 12);
  }
  // Cabin glass (the roadster wears none, just a windscreen lip).
  ctx.fillStyle = 'rgba(20, 26, 48, 0.85)';
  if (car.shape === 'roadster') {
    ctx.beginPath();
    ctx.moveTo(44, 13); ctx.lineTo(50, 6); ctx.lineTo(55, 6); ctx.lineTo(58, 13); ctx.closePath();
    ctx.fill();
  } else {
    const glass = {
      wedge: [46, 10, 66, 10, 60, 18, 40, 18],
      hatch: [30, 8, 58, 7, 68, 14, 28, 14],
      muscle: [42, 11, 64, 11, 70, 18, 38, 18],
      round: [36, 6, 58, 6, 68, 12, 30, 12],
      boxy: [26, 6, 70, 6, 76, 12, 24, 12],
      longhood: [52, 10, 72, 10, 80, 17, 48, 17],
      hauler: [16, 9, 56, 9, 62, 16, 14, 16],
    }[car.shape] || [40, 10, 64, 10, 68, 17, 38, 17];
    ctx.beginPath();
    ctx.moveTo(glass[0], glass[1]);
    ctx.lineTo(glass[2], glass[3]);
    ctx.lineTo(glass[4], glass[5]);
    ctx.lineTo(glass[6], glass[7]);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Stitching along the hem.
  ctx.strokeStyle = car.paint[2];
  ctx.lineWidth = 1.1;
  ctx.setLineDash([3.4, 2.6]);
  ctx.beginPath();
  ctx.moveTo(4, 25.4);
  ctx.lineTo(96, 25.4);
  ctx.stroke();
  ctx.setLineDash([]);
  // Spoiler: a wing on a strut over the rear deck (the right-hand end of every profile).
  if (car.spoiler) {
    ctx.fillStyle = car.paint[1];
    ctx.fillRect(90, 9, 3.6, 11);
    roundedRect(ctx, 79, 5.5, 20, 3.6, 1.8);
    ctx.fillStyle = car.paint[0];
    ctx.fill();
  }
  drawWheel(ctx, 24, 30, 7.6);
  drawWheel(ctx, 76, 30, 7.6);
  ctx.restore();
}

/**
 * Draw a car from behind: centre x, ground y, `w` wide. `tilt` leans it in corners,
 * `brake` lights the tail lamps, `flame` is 0..1 boost flame length.
 */
export function drawCarRear(ctx, car, cx, groundY, w, tilt = 0, brake = false, flame = 0) {
  const h = w * 0.54;
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.rotate(tilt);
  const x0 = -w / 2;
  const y0 = -h;
  // Boost flames from the twin exhausts.
  if (flame > 0) {
    for (const side of [-1, 1]) {
      const ex = side * w * 0.26;
      const len = h * (0.35 + flame * 0.55);
      const grad = ctx.createLinearGradient(0, -h * 0.1, 0, len);
      grad.addColorStop(0, 'rgba(255,220,130,0.95)');
      grad.addColorStop(0.4, 'rgba(255,140,50,0.85)');
      grad.addColorStop(1, 'rgba(255,70,40,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(ex - w * 0.045, -h * 0.08);
      ctx.lineTo(ex + w * 0.045, -h * 0.08);
      ctx.lineTo(ex, len * (0.8 + flame * 0.4));
      ctx.closePath();
      ctx.fill();
    }
  }
  // Rear wheels.
  ctx.fillStyle = '#20162c';
  roundedRect(ctx, x0 - w * 0.02, -h * 0.3, w * 0.17, h * 0.3, w * 0.04);
  ctx.fill();
  roundedRect(ctx, x0 + w * 0.85, -h * 0.3, w * 0.17, h * 0.3, w * 0.04);
  ctx.fill();
  // Body: the bulk of the shape family decides the shoulders.
  const bulk = { wedge: 0.86, hatch: 0.8, muscle: 0.92, round: 0.96, boxy: 0.98, longhood: 0.9, roadster: 0.84, hauler: 1 }[car.shape] || 0.9;
  const topW = w * bulk * 0.62;
  ctx.beginPath();
  ctx.moveTo(x0, 0);
  ctx.lineTo(x0 + w * 0.03, y0 + h * 0.38);
  ctx.quadraticCurveTo(x0 + w * 0.06, y0 + h * 0.1, x0 + (w - topW) / 2, y0 + h * 0.06);
  ctx.lineTo(x0 + (w + topW) / 2, y0 + h * 0.06);
  ctx.quadraticCurveTo(x0 + w * 0.94, y0 + h * 0.1, x0 + w * 0.97, y0 + h * 0.38);
  ctx.lineTo(x0 + w, 0);
  ctx.closePath();
  ctx.fillStyle = car.paint[0];
  ctx.fill();
  // Darker lower hem and a stitched seam.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = car.paint[1];
  ctx.fillRect(x0, -h * 0.3, w, h * 0.3);
  if (car.stripe) {
    ctx.fillStyle = car.paint[2];
    ctx.fillRect(x0, -h * 0.52, w, h * 0.09);
  }
  ctx.restore();
  ctx.strokeStyle = car.paint[2];
  ctx.lineWidth = Math.max(1, w * 0.008);
  ctx.setLineDash([w * 0.045, w * 0.032]);
  ctx.beginPath();
  ctx.moveTo(x0 + w * 0.05, -h * 0.33);
  ctx.lineTo(x0 + w * 0.95, -h * 0.33);
  ctx.stroke();
  ctx.setLineDash([]);
  // Rear window.
  ctx.fillStyle = 'rgba(18, 24, 46, 0.88)';
  roundedRect(ctx, -topW * 0.36, y0 + h * 0.13, topW * 0.72, h * 0.24, w * 0.03);
  ctx.fill();
  // Spoiler wing.
  if (car.spoiler) {
    ctx.fillStyle = car.paint[1];
    ctx.fillRect(-w * 0.3, y0 + h * 0.1, w * 0.05, h * 0.2);
    ctx.fillRect(w * 0.25, y0 + h * 0.1, w * 0.05, h * 0.2);
    roundedRect(ctx, -w * 0.46, y0 - h * 0.02, w * 0.92, h * 0.1, w * 0.03);
    ctx.fillStyle = car.paint[0];
    ctx.fill();
  }
  // Tail lamps: two stitched hearts of light, brighter under braking.
  ctx.fillStyle = brake ? '#ff5040' : '#c93a4a';
  roundedRect(ctx, x0 + w * 0.07, -h * 0.46, w * 0.17, h * 0.1, w * 0.03);
  ctx.fill();
  roundedRect(ctx, x0 + w * 0.76, -h * 0.46, w * 0.17, h * 0.1, w * 0.03);
  ctx.fill();
  if (brake) {
    ctx.fillStyle = 'rgba(255,80,60,0.25)';
    ctx.beginPath();
    ctx.arc(x0 + w * 0.155, -h * 0.41, w * 0.13, 0, Math.PI * 2);
    ctx.arc(x0 + w * 0.845, -h * 0.41, w * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }
  // Number plate.
  ctx.fillStyle = '#fdf6e0';
  roundedRect(ctx, -w * 0.11, -h * 0.24, w * 0.22, h * 0.15, w * 0.02);
  ctx.fill();
  ctx.fillStyle = '#1d1430';
  ctx.font = `bold ${Math.round(h * 0.13)}px Verdana, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(car.plate, 0, -h * 0.165);
  ctx.restore();
}

// Every car carries its grid number on the plate.
CARS.forEach((car, index) => {
  car.plate = String(index + 1).padStart(2, '0');
});
