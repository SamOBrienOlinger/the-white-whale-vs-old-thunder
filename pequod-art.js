// Port quarter, looking forward. The waterline is y = 0 and the main truck
// is at y = -99. Keep fixed cuts of the engraving separate from moving spars.
const ink = '#211d19', tar = '#130f0d', bone = '#fff5dc', ash = '#ab9e87';
const cuts = new Map();

function plate(d) {
  if (!cuts.has(d)) cuts.set(d, new Path2D(d));
  return cuts.get(d);
}

// Irregular groups of fine lines follow the round of the canvas. Build these
// paths once, in sail coordinates, and reuse them at every size and angle.
function clothCuts() {
  const seams = new Path2D(), shade = new Path2D(), light = new Path2D();
  const grain = new Path2D();
  for (let i = 0; i < 69; i++) {
    const x = -17 + i * .48;
    const h = Math.sin(i * 42);
    const y = 17 + .007 * x * x;
    const m = 1.8 + x * .15;
    shade.moveTo(x, 0);
    shade.quadraticCurveTo(x + 1.8, 1, x + 2.5, 1.7 + h * 1.1 + Math.abs(x) * .1);
    shade.moveTo(x + m, y);
    shade.quadraticCurveTo(x + m + 2, y - 2, x + m + 2.4, y - 3.2 - h - .007 * x * x);
    if (i % 7 === 0) {
      seams.moveTo(x, 0);
      seams.bezierCurveTo(x + 4, 4, x + 4 + m, 12, x + m, y);
      light.moveTo(x + .55, 1);
      light.bezierCurveTo(x + 4.5, 4, x + 4.5 + m, 12, x + m + .6, y - 1);
    }
    if (i % 3 === 0) {
      seams.moveTo(x + 2, 5 + h * .2);
      seams.lineTo(x + 2.35, 6.2 + h * .5);
    }
  }
  for (let i = 0; i < 29; i++) {
    const y = 1 + .55 * i;
    shade.moveTo(-17, y);
    shade.lineTo(-11 + Math.sin(i * 15) * 2.3, y + 1.7);
    shade.moveTo(23, y + 3);
    shade.lineTo(15 + Math.sin(i * 6) * 2.2, y + .5);
  }
  for (let i = 0; i < 264; i++) {
    const x = Math.sin(i * 35) * 18;
    const y = 9 + Math.cos(i * 4.7) * 9;
    grain.moveTo(x, y);
    grain.lineTo(x + .22, y + .81 + Math.cos(x) * .53);
  }
  for (const [k, p] of [['seams', seams], ['shade', shade], ['light', light], ['grain', grain]]) {
    cuts.set(k, p);
  }
}

export function drawPequod(c, {time = 0, damage = 0, breakup = 0} = {}) {
  const split = Math.max(0, Math.min(1, breakup));
  const scar = Math.max(split, Math.min(1, damage));
  const {sin} = Math;
  if (!cuts.has('seams')) clothCuts();
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';

  function mark(d, fill, colour = ink, width = .55) {
    const p = plate(d);
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (colour) { c.lineWidth = width; c.strokeStyle = colour; c.stroke(p); }
  }
  function line(x, y, u, v, width = .43, colour = ink) {
    c.beginPath(); c.moveTo(x, y); c.lineTo(u, v);
    c.strokeStyle = colour; c.lineWidth = width; c.stroke();
  }
  function wash(x, y, u, v, stops) {
    const grad = c.createLinearGradient(x, y, u, v);
    for (const [p, colour] of stops) grad.addColorStop(p, colour);
    return grad;
  }

  // Bunt, leeches and reef points on a sail viewed at a slant. Light falls
  // across the windward belly, while the foot curls under its own shadow.
  function square(y, span, drop, phase) {
    c.save();
    c.translate(0, y);
    c.scale(span / 40, drop / 20);
    c.transform(1, .025 * sin(phase), .048 * sin(phase + time * 2.8) - .035, 1, 0, 0);
    const d = 'M-16 0Q-2 1 11 -1C16 1 22 9 19 20Q2 14 -19 20C-12 15 -10 6 -16 0Z';
    mark(d, wash(-15, 11, 20, 6, [
      [0, '#40372e'], [.13, '#928673'], [.3, '#d6c9b3'], [.54, bone],
      [.74, '#e7dcc6'], [.92, '#897e6d'], [1, '#463f37']
    ]), tar, .68);
    c.save();
    c.clip(plate(d));
    mark(d, wash(0, 0, 0, 18, [
      [0, '#211d19aa'], [.22, '#211d1900'], [.62, '#211d1900'],
      [.84, '#41372c64'], [1, '#120f0cd6']
    ]), null);
    c.transform(1, 0, sin(phase + time * 3.4) * .013, 1, 0, 0);
    mark('shade', null, '#241c17a8', .23);
    mark('seams', null, '#3c342b91', .27);
    mark('light', null, '#fff5dcba', .26);
    mark('grain', null, '#231d1880', .21);
    mark('M-16 5Q2 6 18 4M-17 16Q2 12 20 17M-17 17Q2 13 20 18', null, '#392f2580', .4);
    mark('M-17 5.4Q1 6.5 18 4.4M-10 3Q-7 8 -11 15M14 4Q17 9 15 15', null, '#fff5dcca', .48);
    c.restore();
    // Yard with blocks, lifts and the line along the foot of the sail.
    mark('M-22 0L17 -1M-21 .7L16 -.35', null, tar, .88);
    mark('M-20 .12L15 -.89', null, ash, .25);
    mark('M-21 0Q-20 1 -18 2L-15 .4M14 -.8L15 1L17 -.4M-19 20Q-.5 15 19 20', null, tar, .38);
    c.restore();
  }

  function mast(x, y, height, span, decline, mizzen = false) {
    c.save();
    c.translate(x, y);
    c.rotate(decline - .055);
    const top = -height, basket = top * .53, w = span / 2;
    const gust = .9 * sin(time * 5 + x);
    line(0, 0, 0, basket, 2.1, tar);
    line(0, basket, 0, top, .96, tar);
    line(-.55, -1, -.55, basket, .32, ash);
    // Standing rig, then lifts and braces to the three yards.
    for (let side of [-1, 1]) {
      line(0, top + 5, side * w * .62, -1);
      line(0, top * .68, side * w * 1.06, 0, .39);
      line(0, top + 5, side * w * .54, top * .84);
      line(0, top * .81, side * w * .8, top * .65);
      line(0, basket, side * w, top * .43);
    }
    line(-2, top + 6, 2, top + 6, .84);
    line(-4, top * .687, 3, top * .687, 1.4);
    // Short, narrow streamer on the main truck.
    if (height > 75) {
      c.beginPath();
      c.moveTo(0, top + 1);
      c.bezierCurveTo(6, top - 1, 6, top + 3, 16, top + 1 + gust);
      c.quadraticCurveTo(9, top + 4 + gust, 0, top + 3.8);
      c.closePath();
      c.fillStyle = ink;
      c.fill();
    }
    square(top * .84, span * .58, height * .147, x);
    square(top * .661, span * .84, height * .21, x + .5);
    c.save();
    c.translate(0, basket + 5);
    mark('M-5 0L4 -1L2 1L-2 2Z', ink);
    mark('M-5 0L4 -1', null, ash, .43);
    c.restore();
    if (!mizzen) {
      square(top * .42, span, height * .305, x + 1.3);
      line(-span * .475, top * .115, -span * .59, -1, .6);
      line(span * .475, top * .115, span * .54, -3, .61);
      line(-w * .7, top * .63, -w * 1.12, -1, .46);
      line(-w * .64, top * .64, -w * 1.03, -1, .3);
    } else {
      line(-w, top * .43, w, top * .45, 1.1);
      line(-w, top * .43, w / 3, 0, .55);
    }
    // Shrouds spread down to the chain plates, with ratlines like fine steps.
    const left = -w * .74, right = -w * .32;
    for (let i = 0; i <= 5; i++) line(-2 + .55 * i, basket + 6, left + (right-left) * i/5, 4, .44);
    for (let i = 1; i < 18; i++) {
      const t = i / 18, h = (basket + 6) * (1 - t) + 3 * t;
      line(-2 * (1-t) + left * t, h, (1-t) * .75 + right * t, h - .23, .29, '#211d19ca');
    }
    c.restore();
  }

  function boat(x, y, slope) {
    c.save();
    c.translate(x, y);
    c.rotate(slope);
    mark('M-11 5L-11 -3Q-11 -8 -9 -5M11 5V-4Q10 -7 9 -5', null, tar, .87);
    mark('M-9 -5V1M9 -5V1', null, ink, .4);
    mark('M-16 -2Q-4 0 16 -2Q14 2 9 2.8Q1 3.5 -8 3Q-14 3 -16 -2Z', '#d2c7af', tar, .75);
    mark('M-16 -2Q1 1 16 -2Q1 3 -16 -2M-13 1Q0 3 13 1M-10 -2L-8 3M8 3L10 -2', null, ink, .56);
    mark('M-14 -1Q0 2 14 -1', null, bone, .57);
    c.restore();
  }

  function hull() {
    // Gunwale, tumblehome, black strakes and thin cuts of exposed wood.
    const sheer = 'M-76 -25Q-45 -16 49 -20L56 -22L74 -25Q69 -21 68 -14Q66 -1 51 5L-51 6Q-66 3 -71 -12Z';
    mark(sheer, wash(0,-24,0,6,[[0,'#463c31'],[.47,tar],[.75,'#322b23'],[1,'#635445']]), tar, .86);
    c.save();
    c.clip(plate(sheer));
    for (let i = 0; i < 9; i++) {
      c.save();
      c.translate(0, i * 2.7);
      mark('M-77 -22Q-3 -10 74 -23', null, i === 1 ? '#c1b399' : '#746957', i === 1 ? 1.01 : .32);
      c.restore();
    }
    for (let x = -73; x < 74; x += 2) {
      const h = -9 - x*x*.0013;
      line(x, h, x + 4, h + 13, .33 + .15 * sin(x), tar);
      line(x, h + 6 + sin(x), x + 3 + sin(x * 2), h + 5.8, .33, '#a7917068');
      line(x, h + 2 + sin(x), x - 3, h + 14, .3, '#96887558');
    }
    mark('M-77 -16Q-11 -3 73 -17', null, bone, .58);
    mark('M-73 -15Q-11 -2 73 -16', null, tar, 1.35);
    for (let i = -61; i <= 65; i += 6) {
      const h = -12.8 - i*i*.0013;
      line(i, h, i + 1.3, h, 1.46, tar);
      line(i, h - 1.4, i + 2, h - 1.4, .46, ash);
    }
    c.restore();

    mark('M-76 -25Q-45 -16 49 -20L56 -22L74 -25', null, tar, 1.9);
    mark('M-76 -25Q-45 -16 49 -20L56 -22L74 -25', null, '#ccbea4', .48);
    // A view into the stern gallery and the pale teeth decorating the rail.
    mark('M-76 -23L-57 -20L-55 -13L-72 -16Z', ink);
    for (let i = 0; i < 5; i++) line(-73 + i*3.1,-21 + i*.54,-72 + i*3.1,-18 + i*.52,1.42,ash);
    mark('M-76 -24L-56 -21M-74 -17L-56 -13M-73 -20L-56 -17', null, ash, .39);
    for (let i = -57; i < 53; i += 3.3) {
      const h = -19 - i*i*.00088;
      line(i, h, i + .33, h + 1.6, .48, bone);
    }
    // Small silhouettes give the masts scale.
    for (const x of [-62,-55,-38,-27,-20,-6,16,19,29,44,57,60]) {
      c.save();
      c.translate(x, -19 - x*x*.001);
      c.rotate(sin(x) * .23);
      mark('M-1 0L-.8 -3Q0 -4.7 1 -3L1.3 0ZM-.66 -4Q-.85 -5.8 .7 -5L.6 -4Z', tar);
      line(0, -3, 2.1, -2.2 + sin(x * 3), .66);
      c.restore();
    }
    boat(-36, -19, .075);
    boat(29, -18.5, -.058);
    // Cathead and anchor just aft of the stem.
    mark('M56 -24L62 -11M58 -19L64 -21M57 -12Q63 -8 65 -16', null, tar, 1.22);
    mark('M56 -23L61 -12M58 -12Q62 -10 65 -15', null, ash, .45);

    if (scar) {
      c.save();
      c.translate(4,-9);
      c.scale(.55 + scar, .54 + scar * .6);
      mark('M-19 -5L-7 -4L-9 -6L-2 -5L-4 -9L3 -5L12 -7L9 -4L18 -2L5 -2L9 2L5 2L1 9L-1 2L-7 4L-5 2L-17 1L-7 -1Z', '#0c0a08', ash, .46);
      mark('M-17 -5L-3 -2M-5 0L-14 2M2 4L1 8M9 -4L5 -2M7 -2L16 -2M-3 -5L-6 -9', null, bone, .52);
      c.restore();
    }
  }

  // Both parts of the deck carry their own rig. As the keel fractures, the
  // forestay drops and the mainmast folds aft with the weight of the yards.
  if (split < .37) {
    c.save();
    c.globalAlpha *= 1 - split / .37;
    mark('M-46 -76Q-27 -80 -12 -98Q7 -87 30 -86M-46 -69Q-28 -70 -12 -86Q10 -73 31 -74M-48 -69L-8 -21M-12 -94L34 -19M-10 -68L36 -19M-10 -88L-44 -20M31 -81L-10 -18', null, ink, .49);
    c.restore();
  }
  for (const bow of [false,true]) {
    const side = bow ? 1 : -1;
    c.save();
    c.translate(5 + side * split * 8, -8 + 11 * split);
    c.rotate(-side * split * (bow ? .35 : .18));
    c.translate(-5, 8);

    if (bow) {
      // The jibs collapse into folds as the foremast pitches toward the sea.
      c.save();
      c.translate(97, -36);
      c.rotate(-.64 * split);
      c.scale(1 - .41 * split, 1 - .55 * split);
      c.translate(-97,36);
      mark('M30 -86Q60 -57 99 -36M31 -76L87 -32M32 -65L74 -27M33 -51L68 -24M30 -80L55 -20', null, tar, .5);
      mark('M42 -75Q62 -53 95 -36Q79 -36 66 -32Q64 -56 42 -75Z', wash(47,-65,84,-32,[[0,'#4e4437'],[.55,bone],[1,'#958b78']]), ink,.66);
      mark('M39 -65Q54 -48 77 -32Q64 -33 52 -28Q54 -45 39 -65Z', wash(45,-51,65,-36,[[0,'#665a49'],[.7,'#ede1c7'],[1,ash]]), ink,.58);
      mark('M41 -62Q52 -48 56 -31M45 -57Q56 -44 61 -33M49 -53L66 -34M54 -60L74 -36M59 -56L80 -36M64 -53L84 -37M70 -48L89 -37M53 -29Q59 -33 73 -32', null, '#382c2284', .42);
      for (let i = 0; i < 21; i++) {
        const x = 68 + i, y = -32 - (i * .24);
        line(x, y - .12, x - 1.8, y - 2.65 + sin(i), .28, '#3c3126b3');
      }
      c.restore();
      mark('M99 -36L68 -10M89 -33L69 -15M85 -32L80 -19L68 -10M65 -22Q75 -20 81 -29', null, tar, .52);
      mark('M51 -20L99 -36', null, tar,1.5);
      mark('M51 -20L99 -36', null, ash,.38);
      mast(34, -18, 68, 38, .82 * split);
    } else {
      c.save();
      c.translate(-43,-20);
      c.rotate(-.25 * split);
      mark('M-3 -55L-34 0M-2 -38L-44 -11M-4 -46L-40 -9M-2 -53L-33 -36', null, ink,.57);
      mark('M-3 -24L-29 -34Q-27 -22 -41 -11L-3 -5Z',wash(-29,-25,-4,-11,[[0,'#504434'],[.45,'#d7c8ac'],[.84,bone],[1,'#a69882']]),ink,.72);
      mark('M-3 -24L-33 -36M-3 -5L-45 -11.5', null, tar,1.2);
      for (let i = 0; i < 28; i++) {
        const h = 2 + sin(i) * .82, x = -26 + i * .79;
        line(x, -32 + .35 * (x + 25), x + 1, -32 + .35 * (x + 25) + h, .33, '#3c3126cc');
        line(x, -8 + .16 * (x + 25), x + 1.8, -8 + .16 * (x + 25) - h, .33, '#3c3126cc');
      }
      mark('M-24 -31Q-24 -20 -34 -10M-19 -29Q-19 -19 -27 -9M-14 -27Q-14 -15 -19 -8M-10 -26Q-11 -15 -12 -7M-33 -13L-4 -7M-30 -15L-4 -9',null,'#3b322779',.5);
      c.restore();
      mast(-43,-20,56,30,-.24 * split,true);
      mast(-8,-18,81,44,-.86 * split * split);
    }
    if (split) {
      const edge = 'M5 -32L4 -19L10 -17L1 -15L7 -14L3 -10L9 -8L2 -5L8 -3L4 7';
      c.clip(plate(edge + (bow ? 'H110V-32Z' : 'H-110V-32Z')));
      hull();
      mark(edge, null, '#c2ae88', 1.22);
      mark('M7 -17L-8 -24M4 -16L-6 -19M5 -11L-5 -16M4 -9L21 -15M5 -6L19 -5',null,ash,.62);
    } else if (bow) hull();
    c.restore();
  }
  c.restore();
}

// A double-ended whaleboat. The caller supplies the iron, its line, and the
// sea. In the release pose the throwing hand meets the iron at (60, -35).
export function drawBoat(c, {time = 0, cast = 0, pull = 0} = {}) {
  c.save();
  c.lineCap = c.lineJoin = 'round';
  function cut(path, colour = tar) {
    c.fillStyle = colour;
    c.fill(plate(path));
  }
  function etch(path, width = .44, colour = ash) {
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.stroke(plate(path));
  }
  function stroke(x, y, u, v, width, colour = tar) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.stroke();
  }

  const {sin, cos} = Math;
  const beat = time * 3.65;
  const sweep = sin(beat) * (1 - pull);
  const lift = cos(beat) * (1 - pull);
  // Stern sheets, steering gear and the sheltered side of the boat.
  cut('M-70 -14Q1 -10 69 -14L47 -3H-48Z');
  cut('M-66 -13L-64 -19L-62 -19L-62 -13M-58 -13L-57 -17H-53L-52 -12');
  etch('M-68 -12Q-56 -17 -53 -13M-64 -18L-63 -15', .5, bone);
  stroke(-68,-18,-47,-10,1.3);
  stroke(-59,-12,-32,-14,1.4);
  // The aft-facing crew pull in unison and then brace against the benches.
  for (let i = 0; i < 5; i++) {
    const x = -46 + i * 16;
    const lean = .28 * sweep - pull * .43 + .06 * sin(i * 6.7);
    c.save();
    c.translate(x, -10 - (i === 0 ? 1 : 0));
    c.rotate(lean);
    c.scale(1, .95 + .07 * sin(i * 2));
    cut('M-7 0L-6 -4L-1 -5L-3 -10L-2 -13Q.5 -15 3 -12L5 -7L4 0Z');
    cut('M-3 -12L-4.1 -13L-4 -14.4L-5 -14.7L-4 -16Q-4 -20 -.3 -19Q2 -18 1 -15L.2 -12Z');
    if (i % 2 === 0) cut('M-6 -17L-4 -18L-3 -20L.5 -20L1.7 -17Z');
    etch('M-4 -16L-3 -16.3M-4 -14.7L-3.3 -14M-.5 -13L-2 -12M1 -12L3 -8M1 -10L2 -7M-2 -5L-5 -4');
    if (i % 2) etch('M-2 -12Q1 -12 1 -10L2 -7L1 -6M-1 -8L1 -6', 1.05, '#cebfa8');
    c.restore();
    // Sleeves drawn to the handle keep the rowlocks fixed through the stroke.
    const hand = x - 7 - sweep * 3.5;
    stroke(x + lean * 10, -21, x - 1 + lean * 4, -16, 3.05);
    stroke(x - 1 + lean * 4, -16, hand, -15.5 - lift, 2.25);
    stroke(x - 2 + lean * 4, -17, hand, -16.3 - lift, .46, ash);
    stroke(hand, -15.5 - lift, x - 5, -9.5, 1.24);
  }

  // The captain plants his feet either side of the bow thwart. The body
  // follows the throwing shoulder, while the coat catches the breeze astern.
  const lean = .66 * cast - .26 - .84 * pull;
  const shoulder = 42 + 12 * sin(lean);
  const height = -23 - 12 * cos(lean);
  cut('M38 -25L43 -22L38 -18L34 -10H30L34 -20ZM43 -24L47 -23L52 -20L51 -11H48L48 -18L42 -19Z');
  stroke(50,-19,50,-10,1.32,bone);
  c.save();
  c.translate(42,-23);
  c.rotate(lean);
  cut('M-4 -10L-1 -14L4 -13L6 -6L5 1L8 9L4 6L2 4L-2 7L-4 10L-13 8L-8 5L-4 -1Z');
  cut('M-2 -12L-1 -16Q-2 -21 3 -20Q6 -20 6 -17L7.5 -15.5L6 -15L6 -12L3 -10Z');
  cut('M-5 -18L-1 -19L-.5 -22L5 -22L6 -19L9 -18Q2 -17 -5 -18Z');
  etch('M-4 -18L7 -18.5M-.3 -21L.5 -21.5M5 -17L6 -16M5.5 -15L4.6 -14.5M2 -16L2 -12L4 -11M-1 -13L3 -11L4 -7M6 -6L5 -2M-4 -1L-10 7M-2 0L-4 7M1 2L-2 7', .52, '#d7c8ab');
  etch('M-4 -9L-4 -3M-2 -12L1 -10M-2 -6L-3 1M-6 4L-9 7M0 0L-2 4', .49);
  c.restore();

  // Release the lead hand and then haul in the line.
  const frontX = 56 - 12 * cast + pull * 5;
  stroke(shoulder + 1, height + 1, frontX, -29 + 7 * cast, 2.64);
  stroke(frontX, -29 + 7 * cast, frontX + 5, -33 + 13 * cast, 1.84);
  const handX = 26 + 34 * cast - 7 * pull;
  const handY = -38 + 3 * cast - 7 * sin(Math.PI * cast) + 10 * pull;
  const elbowX = (shoulder + handX) * .5 - 2 + 3 * cast;
  const elbowY = (height + handY) * .5 + 3.1;
  stroke(shoulder, height, elbowX, elbowY, 4.12);
  stroke(elbowX, elbowY, handX, handY, 2.84);
  stroke(shoulder, height - 1.45, elbowX, elbowY - 1.4, .64, ash);
  stroke(elbowX, elbowY - 1.3, handX, handY - .91, .49, bone);
  stroke(handX, handY, handX + 1.3, handY - .2, 1.54);

  // Clinker strakes, stem, gunwale and the glint along the copper fastenings.
  cut('M-70 -14Q-2 -5 70 -14Q65 -2 48 3Q4 6 -48 3Q-64 0 -70 -14Z');
  cut('M-68 -12Q-5 -3 68 -12Q53 1 -47 -.5Q-62 -2 -68 -12Z', '#54483a');
  etch('M-69 -12.8Q-4 -4 69 -12.8', .97, bone);
  etch('M-66 -10Q-3 -2 67 -10M-63 -7.3Q-1 0 64 -7.7M-59 -4.7Q-2 2 61 -5M-54 -2Q-8 4 54 -2.7', .5, ash);
  etch('M-67 -11Q-2 -3 67 -11M-64 -8.4Q-4 -1 64 -9M-62 -6Q0 1 61 -6.4', .69, tar);
  for (let x = -57; x < 60; x += 4) {
    const y = -7 - x * x * .00092;
    stroke(x, y, x + 1, y + 5, .47);
    stroke(x + 1, y + .33, x + 1.44, y + .6, .48, bone);
  }
  // Alternate thwarts work the oars on this side of the hull.
  for (let i = 0; i < 5; i += 2) {
    const x = -51 + i * 16;
    const y = -9.7 - x * x * .0008;
    const tip = x - 5 + sweep * 9 + pull * 4;
    const end = 2.1 + 4.2 * lift - pull * 5;
    stroke(x, y + 2, x, y - 2, 1.7);
    stroke(x, y, tip, end, 1.74);
    stroke(tip, end, tip + (tip - x) * .26, end + (end - y) * .26, 2.63);
    stroke(x + .24, y, tip + .43, end, .42, '#eee0c4');
  }
  c.restore();
}
