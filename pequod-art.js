// Port broadside. Local units run from the main truck at -99 to the keel at +6.
// Both halves pivot at the broken frame, so the caller can move the whole wreck.
const ink = '#292b28', wood = '#663e29', ochre = '#d4a467';
const canvas = '#f9e9c2', shadow = '#bf9e70', light = '#fff6db';
const plates = new Map();

// Cache the fixed engraving only. Wind and collision paths are drawn separately.
function plate(d) {
  if (!plates.has(d)) plates.set(d, new Path2D(d));
  return plates.get(d);
}

export function drawPequod(ctx, { time = 0, damage = 0, breakup = 0 } = {}) {
  const split = Math.max(0, Math.min(1, breakup));
  const scar = Math.max(split, Math.min(1, damage));
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  function engrave(d, fill, stroke = ink, width = 1) {
    const path = plate(d);
    if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(path); }
  }
  function line(x, y, u, v, color = ink, size = 0.7) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.stroke();
  }
  function pennant(x, y, phase) {
    const gust = Math.sin(time * 7 + phase) * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + 6, y + 2, x + 7, y - 2, x + 18, y + 2 + gust);
    ctx.quadraticCurveTo(x + 7, y + 2 + gust, x, y + 5);
    ctx.closePath();
    ctx.fillStyle = '#b93b2a';
    ctx.fill();
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = ink;
    ctx.stroke();
  }

  // A square sail seen obliquely: curved belly, reef bands, sewn panels and
  // fine shadow strokes where the canvas folds under the lower edge.
  function sail(x, y, span, drop) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(span / 40, drop / 20);
    engrave('M-16 0L14 -1Q23 6 20 20Q1 14 -19 20Q-11 13 -16 0Z', canvas, ink, 1.25);
    engrave('M-15 1Q-9 11 -14 17Q1 12 20 19Q0 14 -18 19Q-11 11 -15 1', shadow, null);
    engrave('M-11 2Q-8 9 -10 15M-4 1Q1 11 -2 15M4 1Q9 9 7 15M10 1Q16 10 15 16M-14 6Q3 4 18 5', null, '#8e7351', 0.47);
    engrave('M-9 3Q4 1 13 2M0 8Q7 7 14 8', null, light, 1.15);
    for (let i = 0; i < 10; i++) {
      const px = -15 + 1.45 * i, py = 18 - 0.21 * i;
      line(px, py, px + 2, py - 4 + i * 0.23, '#806346', 0.46);
    }
    engrave('M-21 0L18 -1', null, ink, 1.7);
    engrave('M-19 -0.5L16 -1.5', null, ochre, 0.48);
    ctx.restore();
  }

  function mast(x, y, foot, span, tilt, phase) {
    ctx.save();
    ctx.translate(x, foot);
    ctx.rotate(tilt);
    const height = foot - y;
    const nest = -height * 0.52;
    const reach = 0.36 * span;
    line(0, 0, 0, -height, ink, 2.4);
    line(0, -height, 0, -1, ochre, 0.7);
    line(-reach, 0, 0, -height + 5);
    line(reach * 1.5, 0, 0, -height + 3);
    line(-span * 0.44, nest, 0, -height + 13);
    line(span * 0.44, nest, 0, -height + 13);
    // Ratlines hang from the fighting top.
    for (let i = 0; i <= 3; i++) line(-2, nest, -reach + 3.2 * i, 1);
    for (let i = 1; i < 11; i++) {
      const w = i / 11, py = nest * (1 - w), px = -2 + w * (2 - reach);
      line(px, py, px + 10 * w, py, ink, 0.48);
    }
    pennant(0, -height + 1, phase);
    sail(0, -height * 0.88, span * 0.56, height * 0.151);
    sail(0, -height * 0.70, span * 0.8, height * 0.194);
    ctx.save();
    ctx.translate(0, nest);
    engrave('M-4 0H4L2 3H-2Z', ink);
    ctx.restore();
    line(-5, nest + 1, 5, nest + 1, ink, 2);
    sail(0, -height * 0.45, span, height * 0.30);
    line(span * 0.48, -height * 0.15, span * 0.6, 0);
    line(-span * 0.48, -height * 0.15, -span * 0.59, 0);
    ctx.restore();
  }

  const hull = 'M-75 -25Q-57 -21 -34 -19Q13 -16 42 -19L47 -22L74 -24L67 -8Q62 4 46 5H-42Q-62 4 -70 -11Z';
  function hullPlanks() {
    engrave(hull, wood, ink, 1.8);
    ctx.save();
    ctx.clip(plate(hull));
    engrave('M-76 -13Q-4 -1 75 -12L61 10H-69Z', '#3b3028', null);
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.translate(0, i * 3);
      engrave('M-76 -20Q-1 -9 76 -19', null, i === 1 ? canvas : ochre, i === 1 ? 2 : 0.5);
      ctx.restore();
    }
    for (let x = -76; x < 78; x += 2.4) {
      const y = -7 - x * x * 0.001;
      line(x, y, x + 5, y + 9, ink);
      if (x % 5 < 3) line(x, y + 2, x - 5, y + 7, ink, 0.48);
    }
    for (let i = -65; i <= 65; i += 9) {
      const y = -10.5 - i * i * 0.0012;
      line(i, y, i + 2.5, y, ink, 2.4);
      line(i, y - 1.6, i + 2, y - 1.6, ochre, 0.6);
    }
    ctx.restore();
    engrave('M-75 -25Q-57 -21 -34 -19Q13 -16 42 -19L47 -22L74 -24', null, ink, 2.8);
    engrave('M-75 -25Q-57 -21 -34 -19Q13 -16 42 -19L47 -22L74 -24', null, ochre, 1.1);
    // Quarter gallery and the pale teeth along the bulwark.
    engrave('M-74 -23L-54 -20L-53 -14L-72 -16Z', ink);
    for (let i = 0; i < 5; i++) line(-71 + 3.5 * i, -21 + i * 0.5, -70 + 3.5 * i, -18 + i * 0.5, '#ffcb79', 1.6);
    for (let i = -50; i <= 43; i += 5) line(i, -17.5 - i*i*0.0011, i + 0.4, -15.5 - i*i*0.0011, canvas, 1);
    // Boat suspended from iron davits.
    engrave('M-44 -13V-24Q-43 -27 -40 -23M-24 -13V-23Q-23 -26 -20 -22', null, ink, 1.45);
    engrave('M-47 -19Q-33 -16 -18 -18Q-22 -12 -36 -13Q-44 -13 -47 -19Z', canvas, ink, 1.15);
    engrave('M-43 -17Q-36 -14 -23 -16', null, wood, 0.85);
    line(-41, -24, -40, -14);
    line(-21, -22, -24, -14);
    if (scar > 0) {
      ctx.save();
      ctx.translate(4, -9);
      ctx.scale(0.55 + scar, 0.4 + scar * 0.7);
      engrave('M-5 -11L-3 -5L-9 -6L-5 -2L-11 0L-4 1L-7 6L-1 4L3 10L3 4L10 6L5 1L10 -2L4 -2L8 -8L1 -5L0 -12L-2 -3Z', '#1d1c19', ochre, 0.75);
      engrave('M-5 0L-16 2L-20 1M4 1L11 0L16 3M-5 -2L-13 -6', null, ink, 1.1);
      ctx.restore();
    }
  }

  // The main stays between masts slacken and snap as the frame parts.
  if (split < 0.36) {
    ctx.save();
    ctx.globalAlpha *= 1 - split / 0.36;
    engrave('M-48 -74Q-28 -71 -9 -96Q12 -75 35 -83M-48 -57Q-27 -44 -9 -76Q13 -55 35 -70', null, ink, 0.82);
    ctx.restore();
  }
  for (const bow of [false, true]) {
    const side = bow ? 1 : -1;
    ctx.save();
    ctx.translate(4 + side * split * 6, -6 + 13 * split);
    ctx.rotate(-side * split * (bow ? 0.34 : 0.21));
    ctx.translate(-4, 6);
    if (bow) {
      // Bowsprit, bobstays and two headsails.
      ctx.save();
      // The headsails fall toward the bowsprit as the forestay gives way.
      ctx.translate(98, -35);
      ctx.rotate(-split * 0.65);
      ctx.scale(1 - split * 0.32, 1 - split * 0.56);
      ctx.translate(-98, 35);
      engrave('M33 -83L98 -35M34 -71L85 -31M34 -58L70 -23', null, ink, 0.88);
      engrave('M45 -74Q76 -43 96 -35Q81 -33 75 -32Q62 -58 45 -74Z', canvas);
      engrave('M44 -62Q61 -48 77 -29Q59 -27 53 -25Q61 -41 44 -62Z', canvas);
      engrave('M54 -49L72 -31L56 -29M64 -54L80 -35L88 -35', null, shadow, 1);
      ctx.restore();
      line(98, -35, 68, -10);
      engrave('M55 -20L99 -35', null, ink, 2.3);
      engrave('M60 -22L99 -35', null, ochre, 0.7);
      mast(35, -85, -18, 38, -0.035 - split * 0.46, 1);
    } else {
      // Aft spanker and mizzen, then the mainmast in front.
      engrave('M-48 -73L-74 -24M-50 -54L-84 -32L-72 -25', null, ink, 0.85);
      engrave('M-50 -43L-74 -55Q-70 -44 -83 -33L-49 -26Z', canvas, ink, 1.2);
      engrave('M-81 -33Q-68 -34 -51 -30L-49 -26Z', shadow, null);
      engrave('M-74 -55L-50 -43M-86 -33L-50 -26', null, ink, 1.65);
      engrave('M-73 -48L-56 -41M-74 -41L-54 -35M-77 -36L-52 -31', null, shadow, 0.7);
      mast(-47, -76, -21, 29, -0.06 + split * 0.22, 2);
      mast(-8, -98, -17, 44, -0.025 + split * 0.44, 0);
    }
    if (split) {
      ctx.clip(plate(bow
        ? 'M4 -32L0 -15L7 -12L3 -8L8 -5L3 0L6 10H110V-32Z'
        : 'M4 -32L0 -15L7 -12L3 -8L8 -5L3 0L6 10H-110V-32Z'));
      hullPlanks();
      engrave('M1 -18L0 -15L7 -12L3 -8L8 -5L3 0L5 5', null, ochre, 2);
    } else if (bow) {
      hullPlanks();
    }
    ctx.restore();
  }
  ctx.restore();
}
