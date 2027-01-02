// The White Whale, side elevation. All dimensions are local engraving units.
// The head is a reusable plate. The tail stock, flukes, jaw and paddle articulate.
const ink = '#211d19', ivory = '#fff5dc';
const { sin, cos } = Math;
const plates = new Map();

function plate(key, draw) {
  if (!plates.has(key)) {
    const path = draw ? new Path2D() : new Path2D(key);
    if (draw) draw(path);
    plates.set(key, path);
  }
  return plates.get(key);
}

// A repeatable distribution of pits and short burin strokes, independent of play.
function freckles(path, n, seed, x, y, w, h) {
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < n; ++i) {
    const px = x + w * rand(), py = y + h * rand();
    path.moveTo(px, py);
    path.lineTo(px + .08 + 1.15 * rand() ** 3, py - rand() ** 2 * .7);
  }
}

// Thousands of fine incisions share one transparent plate where supported.
// The contour, folds and articulated parts are still drawn on every stroke.
let texture;
function skinTexture(ctx) {
  function etch(c) {
    for (const [seed, count, colour, width] of [
      [857, 2400, '#36282085', .27],
      [629, 1450, '#fff4dbce', .35],
      [51, 347, '#231a1590', .54]
    ]) {
      c.strokeStyle = colour;
      c.lineWidth = width;
      c.stroke(plate('skin' + seed, p => freckles(p, count, seed, -40, -26, 140, 50)));
    }
  }
  if (typeof OffscreenCanvas === 'undefined') return etch(ctx);
  if (!texture) {
    const sheet = new OffscreenCanvas(560, 200);
    const pen = sheet.getContext('2d');
    if (!pen) return etch(ctx);
    pen.scale(4, 4);
    pen.translate(40, 26);
    pen.lineCap = 'round';
    etch(pen);
    texture = sheet;
  }
  ctx.drawImage(texture, -40, -26, 140, 50);
}

export function drawWhale(ctx, { time = 0, flex = 0, wounded = 0 } = {}) {
  const kick = Math.max(-1, Math.min(1, flex));
  const scar = Math.max(0, Math.min(1, wounded));
  const roll = sin(time * 2.4);
  // Arc the tail without stretching its outer vertebrae.
  const bend = x => Math.max(0, (-13 - x) / 66);
  const X = x => x + 7 * kick * kick * bend(x) ** 3;
  const Y = (x, y) => y - 25 * kick * bend(x) ** 2;

  function mark(d, colour = ink, width = .44, fill) {
    const p = typeof d === 'string' ? plate(d) : d;
    if (fill) { ctx.fillStyle = fill; ctx.fill(p); }
    if (colour) { ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke(p); }
    return p;
  }
  function shading(x, y, u, v, colours) {
    const g = ctx.createLinearGradient(x, y, u, v);
    colours.forEach((value, i) => g.addColorStop(i / (colours.length - 1), value));
    return g;
  }
  function joint(path, x, y, u, v, a, b) {
    path.bezierCurveTo(X(x), Y(x, y), X(u), Y(u, v), X(a), Y(a, b));
  }

  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';

  // Flukes bank on the returning stroke, showing their pale undersides in a dive.
  ctx.save();
  ctx.translate(X(-77), Y(-77, 0));
  ctx.rotate(.65 * kick + roll * .07);
  ctx.scale(1, .65 + .37 * Math.abs(kick) + .09 * roll);
  const flukes = 'M6 -2 C-6 -4 -6 -17 -22 -21 C-19 -14 -24 -8 -7 -1 L-6 0 L-8 1 C-21 6 -16 13 -21 19 C-7 16 -4 5 7 2Z';
  mark(flukes, ink, .78, shading(-19, -3, 5, 1, ['#61594b', '#c6b8a0', ivory, '#8e8170']));
  ctx.clip(plate(flukes));
  for (const sign of [-1, 1]) {
    ctx.save();
    ctx.scale(1, sign);
    mark('M5 0Q-7 -1 -19 20Q-11 0 5 0Z', null, 0, '#4e4031a0');
    mark('M5 0Q-7 -.5 -18 17', '#fff3d4', .87);
    mark(plate('fluke grooves', p => {
      for (let i = 0; i < 30; i++) {
        const d = i * .65;
        p.moveTo(4 - d, -1);
        p.quadraticCurveTo(-3 - d, d * .6, -8 - d, 15 + d * .3);
      }
    }), '#37271f70', .28);
    mark(plate('fluke flecks', p => freckles(p, 210, 8, -22, 0, 29, 22)), '#342a2380', .32);
    ctx.restore();
  }
  ctx.restore();

  // The narrow mandible hangs below the massive, nearly square upper jaw.
  ctx.save();
  ctx.translate(39, 12);
  ctx.rotate(.047 + .026 * roll + .03 * kick);
  mark('M-7 1C8 -3 27 .3 49 -2Q53 -1 52 1Q50 4 38 4C14 4 11 8 -8 7Z',
    ink, .8, shading(0, -1, 0, 7, ['#fdf2d5', '#c8b59b', '#615749', '#362c25']));
  mark('M-4 0Q19 2 50 -1', ivory, .8);
  mark(plate('teeth', p => {
    for (let i = 0; i < 19; i++) {
      const x = 10 + i * 2.09, y = -.35 - .00092 * x * x;
      p.moveTo(x, y);
      p.lineTo(x + .28, y - 1.03 - .25 * sin(i));
      p.lineTo(x + .98, y + .17);
    }
  }), '#2f2722', .27, ivory);
  mark(plate('jaw flecks', p => freckles(p, 186, 4, 2, 1, 45, 2.5)), '#584437aa', .28);
  ctx.restore();

  const body = new Path2D();
  body.moveTo(X(-78), Y(-78, -2));
  joint(body, -72, -3, -70, -3, -66, -4);
  // A low hump and four knuckles break up the dorsal ridge.
  for (let i = 0; i < 4; i++) {
    const x = -66 + i * 6.5, y = -4 - i * 1.85;
    joint(body, x + 4, y - 1, x + 3, y - 3.85, x + 6.5, y - 1.85);
  }
  joint(body, -33, -11.9, -34, -20.6, -26, -18.3);
  joint(body, -18, -17.2, -16, -18, -10, -19.2);
  body.bezierCurveTo(13, -23.8, 24, -19.9, 49, -22);
  body.bezierCurveTo(68, -23.7, 77, -25.1, 84, -24.8);
  body.bezierCurveTo(87, -26.4, 90, -26.3, 92, -24);
  body.bezierCurveTo(99, -22.3, 99.8, -16, 99.5, -4.7);
  body.bezierCurveTo(99, 11.6, 94.2, 11.3, 83, 10.1);
  body.bezierCurveTo(61, 8.6, 54, 7.6, 43, 11.7);
  body.bezierCurveTo(39, 15.7, 38, 19.8, 30, 20.7);
  body.bezierCurveTo(15, 23.8, 8, 23.6, -12, 21);
  joint(body, -38, 17.5, -63, 3.2, -78, 2.2);

  ctx.save();
  ctx.clip(body);
  mark(body, null, 0, shading(-2, -25, 4, 24, [ivory, '#f7eacb', '#ebe0c9', '#cbc0ab', '#968777', '#605446', '#322b23']));
  mark(body, null, 0, shading(-67, 1, -10, -5, ['#251c1255', '#61392135', '#51352100']));
  // Light wraps around the brow while the back and the underjaw fall into shadow.
  const wash = ctx.createRadialGradient(64, -12, 3, 64, -12, 39);
  wash.addColorStop(0, '#fff8e4');
  wash.addColorStop(.55, '#f9ebce77');
  wash.addColorStop(.76, '#58473727');
  wash.addColorStop(.95, '#55423475');
  wash.addColorStop(1, '#3f302300');
  mark(body, null, 0, wash);
  mark('M26 7Q48 3 56 5Q90 9 100 -2L100 13L38 19Z', null, 0,
    shading(0, 3, 0, 12, ['#211d1900', '#211d19e0']));
  mark('M8 -19Q28 -22 52 -21T92 -23Q63 -15 43 -18T8 -19Z', null, 0, '#fff8e598');

  // Sets of short engraved lines follow the ribbed hide and shadow under the belly.
  const folds = new Path2D(), narrow = new Path2D(), ridges = new Path2D();
  for (let i = 0; i < 128; i++) {
    const x = i * .84 - 79;
    const h = Math.min(1, (x + 80) / 58);
    const y = h * (-11 + 3.8 * sin(i * 5.7) + 3 * cos(i));
    const r = 1.17 * sin(i * .49) + 1.03 * cos(i * 1.8);
    const p = i % 4 ? narrow : folds;
    p.moveTo(X(x), Y(x, y));
    joint(p, x - 5, y + h * 9, x + 5 + r, 7 * h, x - 1 + r, 16 * h);
    ridges.moveTo(X(x - .41), Y(x, y + 2));
    joint(ridges, x - 5.4, y + h * 9, x + 4.6 + r, 7 * h, x - 1.4 + r, 16 * h);
  }
  mark(folds, '#30231d97', .36);
  mark(narrow, '#342a224e', .22);
  mark(ridges, '#fff7debf', .35);
  const cross = new Path2D();
  for (let i = 0; i < 260; i++) {
    const x = -82 + i * .72;
    const y = 8.8 + 1.9 * sin(i * 1.7) - Math.max(0, 2 - x) * .133 - Math.max(0, x - 24) * .093;
    cross.moveTo(X(x), Y(x, y));
    cross.lineTo(X(x - 6), Y(x - 6, y + 10));
    cross.moveTo(X(x), Y(x, y + 4));
    cross.lineTo(X(x + 9), Y(x + 9, y + 13));
  }
  mark(cross, '#221a157e', .32);
  mark(plate('brow etching', p => {
    for (let i = 0; i < 84; ++i) {
      const x = i * .8 + 34, y = -17 - 4 * sin(i * 3);
      p.moveTo(x, y);
      p.quadraticCurveTo(x + 2, y + 4, x + 1.6 * sin(i), y + 3 + 4.5 * (1 + sin(i)));
      const h = i * .62;
      p.moveTo(96 + cos(h), h - 25);
      p.lineTo(99.5, h - 29);
    }
  }), '#392d255e', .24);
  skinTexture(ctx);

  // The conical folds converge on a small, deep-set eye.
  const socket = ctx.createRadialGradient(31, 4, 0, 31, 4, 16);
  socket.addColorStop(0, '#1a130cc2');
  socket.addColorStop(.4, '#46362645');
  socket.addColorStop(1, '#48332000');
  mark(body, null, 0, socket);
  mark(plate('eye grooves', p => {
    for (let i = 0; i < 13; i++) {
      const k = .74 * i;
      p.moveTo(20 - k, 1 - k * 1.45);
      p.bezierCurveTo(22, 3 - k, 25, -5 - k, 37 + k, 3 - k * 1.5);
      p.moveTo(19 - k, 9 + k);
      p.bezierCurveTo(24, 1 + k, 29, 11 + k, 34 + k, 5 + k * .84);
      p.moveTo(34 + k, 3 + k * .4);
      p.quadraticCurveTo(39 + k, -1 + k * .28, 46 + k, -2 + k * .39);
    }
  }), '#3d31279f', .33);
  ctx.save();
  ctx.translate(31, 4);
  ctx.scale(.68, .68);
  ctx.translate(-31, -4);
  mark('M26 4Q30 -1 39 1Q34 1 32 6Q29 7 26 4Z', '#483729', .62, '#9e8d75');
  mark('M27 4Q30 1 35 3Q31 7 27 4Z', ink, .51, ink);
  mark('M24 3Q30 -2 39 0M28 6Q32 8 36 4', ivory, .63);
  mark('M30.7 3.5L31.15 3.4', ivory, .83);
  ctx.restore();
  mark('M41 10Q50 6 65 7Q76 8 91 9', '#18130f', .98);
  mark('M42 8Q53 5 64 6M82 -23Q86 -25 91 -23', '#46382c', .66);
  mark('M44 7.25Q52 4 62 5M83 -23.6Q86 -26 90 -23.8', ivory, .48);

  // Old scars crossing the spermaceti case.
  mark('M47 -24Q55 -15 51 -3M71 -26Q69 -21 72 -14L72 -10M60 -19L65 -12', '#5546349e', .46);
  mark('M46.4 -24Q54.4 -15 50.4 -3M70.4 -26Q68.4 -21 71.4 -14L71.4 -10', ivory, .61);
  ctx.restore();
  mark(body, ink, .76);

  // Short, broad paddle, attached behind the eye.
  ctx.save();
  ctx.translate(19, 9.2);
  ctx.rotate(-.16 - kick * .24 + .09 * roll);
  mark('M4 3C4 -3 -3 -9 -12 0C1 -4 -12 12 4 3Z', null, 0, '#3a2a1c80');
  mark('M3 0Q-1 -8 -9 -3M4 2Q3 -7 -12 -5', '#584732', .38);
  const paddle = 'M2 3C4 -1 1 -2.8 -3 -2C-12 -1 -20 5 -25 13C-28 19 -14 16 -10 14C-4 11 -1 7 2 3Z';
  mark(paddle, ink, .74, shading(-11, 3, -5, 14, [ivory, '#ded1b9', '#96816b', '#493e31']));
  ctx.clip(plate(paddle));
  mark(plate('paddle folds', p => {
    for (let i = 0; i < 16; i++) {
      p.moveTo(1 - i * .49, i * .31 - 1.4);
      p.quadraticCurveTo(-10, i * .65, -26 + i * .62, 12 + i * .52);
    }
  }), '#49362591', .23);
  mark(plate('paddle pits', p => freckles(p, 190, 912, -24, -2, 27, 18)), '#2c221f72', .29);
  ctx.restore();

  if (scar) {
    ctx.globalAlpha *= scar;
    mark('M-12 -17L-8 -14L-5 -12L-7 -9M-2 -15L-6 -12L-1 -9', ink, 1);
    mark('M-17 -25L-5 -12', ink, 2);
    mark('M-16 -25L-5 -13', '#d2bc9b', .63);
  }
  ctx.restore();
}
