/* A sperm whale in side elevation. All linework follows the same bending spine.
   The caller positions the animal, sets its scale and draws the waterline. */
export function drawWhale(ctx, { time = 0, flex = 0, wounded = 0 } = {}) {
  const ink = '#292b28';
  const chalk = '#fffae5';
  const stroke = Math.max(-1, Math.min(1, flex));
  const injury = Math.max(0, Math.min(1, wounded));
  const roll = Math.sin(time * 3.2);
  // Bend at the caudal peduncle, drawing the tail in as it lifts.
  const bend = x => Math.max(0, (6 - x) / 88);
  const X = x => x + 7 * stroke * stroke * bend(x) ** 3;
  const Y = (x, y) => y - 25 * stroke * bend(x) ** 2;

  function curve(points, fill, colour = ink, width = 1) {
    ctx.beginPath();
    ctx.moveTo(X(points[0]), Y(points[0], points[1]));
    for (let i = 2; i < points.length; i += 6) {
      const [x1, y1, x2, y2, x3, y3] = points.slice(i, i + 6);
      ctx.bezierCurveTo(X(x1), Y(x1, y1), X(x2), Y(x2, y2), X(x3), Y(x3, y3));
    }
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (colour) {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.stroke();
    }
  }
  function dot(x, y, radius, colour) {
    ctx.beginPath();
    ctx.arc(X(x), Y(x, y), radius, 0, 2 * Math.PI);
    ctx.fillStyle = colour;
    ctx.fill();
  }
  function hatch(x, y, dx, dy) {
    ctx.moveTo(X(x), Y(x, y));
    ctx.lineTo(X(x + dx), Y(x + dx, y + dy));
  }
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';

  // Two lobes seen at a slight bank, with a notch at the trailing edge.
  const twist = 2.4 * roll + 3 * stroke;
  curve([-72, -3, -79, -8, -88, -12, -99, -13 + twist,
    -96, -8, -93, -3, -87, 0, -93, 2, -96, 7, -99, 12 + twist,
    -91, 11, -80, 8, -72, 3], '#a4aaa0', ink, 1.8);
  curve([-74, -2, -85, -8, -85, -9, -96, -11 + twist,
    -90, -7, -88, -3, -76, 0], chalk, null);
  curve([-74, 0, -83, 2, -92, 6, -96, 10 + twist,
    -88, 8, -79, 6, -74, 2], '#f4ecd3', null);
  curve([-90, -5, -88, -2, -83, 0, -78, 0], null, ink, .8);
  curve([-91, 6, -85, 2, -82, 2, -78, 2], null, ink, .7);

  // The dorsal hump and row of knuckles taper into the tail stock.
  const outline = [-80, -2,
    -74, -3, -70, -3, -67, -4, -65, -6, -64, -6, -62, -5,
    -60, -8, -58, -8, -56, -7, -53, -11, -51, -10, -49, -9,
    -46, -14, -43, -13, -40, -12, -36, -13, -35, -20, -32, -20,
    -26, -20, -25, -16, -18, -17, 7, -22, 38, -22, 57, -22,
    69, -22, 80, -23, 86, -24, 88, -26, 91, -26, 92, -24,
    98, -22, 99, -16, 99, -8, 99, 3, 98, 9, 94, 12,
    92, 14, 88, 14, 86, 14, 85, 18, 83, 19, 76, 20,
    54, 22, 36, 24, 15, 23, -10, 23, -36, 14, -53, 8,
    -62, 5, -71, 3, -80, 2, -82, 1, -82, -1, -80, -2];
  const ivory = ctx.createLinearGradient(0, -22 - stroke * 7, 0, 24 - stroke * 7);
  ivory.addColorStop(0, '#fffbed');
  ivory.addColorStop(.4, '#efe8d2');
  ivory.addColorStop(.73, '#cdc8b6');
  ivory.addColorStop(1, '#879792');
  curve(outline, ivory, null);
  ctx.save();
  ctx.clip();
  curve([-83, 0, -40, 4, -10, 14, 17, 10,
    41, 5, 65, 17, 90, 14, 55, 24, -47, 39, -83, 0], '#697f8054', null);
  curve([-69, -2, -31, -8, -12, -18, 29, -17,
    48, -16, 86, -25, 95, -19, 28, -11, -22, -9, -69, -2], chalk, null);

  // Copperplate shading and uneven skin folds, deterministic between frames.
  ctx.beginPath();
  for (let x = -76; x < 97; x += 2.1) {
    const y = x < 8 ? 2 + (x + 76) * .17 : 16 - (x - 8) * .07;
    hatch(x, y + 1.3 * Math.sin(x * 1.4), -5, 11);
    hatch(x, y + 3, 5, 7);
  }
  ctx.lineWidth = .55;
  ctx.strokeStyle = '#283c3da8';
  ctx.stroke();
  for (let i = 0; i < 29; i++) {
    const x = -55 + i * 3.1;
    const h = Math.min(12, (x + 70) * .17);
    const y = -h + Math.sin(i * 5) * 2;
    const end = h * (.52 + .42 * Math.cos(i * 3.3));
    curve([x, y, x + 2.7, y + 3, x - 4, end - 4, x - 1, end], null, '#39484663', .65);
    curve([x + 1, y, x + 3, y + 3, x - 2, 0, x, end], null, '#fffbe3aa', .85);
  }
  for (let i = 0; i < 50; i++) {
    const x = Math.sin(i * 43.1) * 69 + 20;
    const y = Math.cos(i * 7.7) * 13 - 3;
    dot(x, y, .38 + .47 * (i % 3), i % 2 ? '#45565138' : '#fffcec9e');
  }
  for (let i = 0; i < 5; i++) {
    const x = 33 + i * 1.6;
    curve([x, 1 - i, x - 2, -9, x + 3, -11, x, -16], null, '#8e8d7e99', .52);
    curve([96 - i * 1.4, -16 + i, 98 - i, -3, 94 - i, 8, 90 - i, 11], null, '#555e5299', .59);
  }
  ctx.restore();
  curve(outline, null, ink, 1.95);

  // Broad forehead, single blowhole, little eye and narrow underslung jaw.
  curve([84, -21, 86, -23, 90, -24, 92, -22], null, ink, 1.55);
  curve([37, 10, 45, 7, 61, 14, 87, 14], null, ink, 1.8);
  curve([43, 12, 57, 14, 71, 16, 83, 16], null, chalk, 1.6);
  curve([50, 16, 63, 18, 72, 18, 81, 17], null, '#4e5851', .85);
  curve([28, 6, 32, 1, 39, 2, 44, 5, 39, 5, 35, 10, 28, 6], '#a5aa97', ink, .8);
  dot(36, 5, 2.4, ink);
  dot(36.8, 4.3, .72, chalk);
  curve([46, -9, 49, -6, 55, -4, 60, -4], null, '#938b77', .85);
  curve([57, -9, 60, -6, 62, -6, 66, -5], null, '#938b77', .75);
  curve([46, -10, 50, -7, 53, -7, 56, -6], null, chalk, 1.3);

  // A short spatulate pectoral fin pivots around the shoulder.
  ctx.save();
  ctx.translate(24, 11);
  ctx.rotate(-.16 * stroke + .08 * roll);
  curve([1, 0, -7, -3, -19, 3, -25, 11, -27, 16, -18, 16, -10, 13,
    -6, 11, -1, 7, 2, 5], '#909c94', ink, 1.45);
  curve([-1, 1, -9, 1, -18, 6, -23, 11], null, '#faf1d8', 2);
  for (let i = 0; i < 5; i++) {
    curve([-20 + 2 * i, 13, -13 + i, 8, -9 + i, 8, -8 + 2 * i, 4], null, '#344543a8', .75);
  }
  ctx.restore();

  if (injury > 0) {
    ctx.globalAlpha *= injury;
    curve([-8, -15, -6, -12, -4, -9, 1, -6], null, ink, 1.4);
    curve([-3, -15, -3, -11, 0, -10, 4, -8], null, '#5d4c40', 1);
    curve([-18, -26, -12, -19, -10, -16, -5, -12], null, ink, 2.9);
    curve([-17, -26, -12, -19, -10, -17, -8, -15], null, '#ac8152', 1.2);
  }
  ctx.restore();
}
