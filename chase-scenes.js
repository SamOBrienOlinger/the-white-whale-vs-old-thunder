import { drawPequod, drawBoat } from './pequod-art.js';
import { drawWhale } from './whale-art.js';
import { paintSky, paintWaves, finishPrint, spray, eddy } from './sea-art.js';

const { sin, cos, PI } = Math;
const clamp = x => Math.max(0, Math.min(1, x));
function progress(t, start, end) {
  const x = clamp((t - start) / (end - start));
  return x * x * (3 - 2 * x);
}

const lengths = {
  wake: 1.75, 'harpoon-miss': 1.75, ram: 2.24, 'harpoon-hit': 2.24, sink: 3.38, dive: 3.38
};

// No target, coordinates or bearing are needed by the illustration. On the
// last day the campaign victor can differ from the winner of the day's chase.
export function planStrike({ role, hit, status, day, campaignWon }) {
  const moby = role === 'moby';
  const action = moby ? (hit ? 'ram' : 'wake') : (hit ? 'harpoon-hit' : 'harpoon-miss');
  if (status === 'playing') return [{ action, duration: lengths[action] }];

  const final = day == null || day === 2;
  const won = day === 2 ? campaignWon : status === 'won';
  const whaleWins = moby === won;
  const ending = whaleWins ? (final ? 'sink' : 'ram') : (final ? 'dive' : 'harpoon-hit');
  const scenes = [];
  if (!hit || !won) scenes.push({ action, duration: hit ? 1.08 : .9 });
  scenes.push({ action: ending, duration: lengths[ending] });
  return scenes;
}

function ship(c, time, x, y, angle, scale, damage, breakup = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  drawPequod(c, { time, damage, breakup });
  c.restore();
}

function whale(c, time, x, y, angle, scale, flex, wounded) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  drawWhale(c, { time, flex, wounded });
  c.restore();
}

const ink = '#191612', bone = '#fff4db';
function stroke(c, colour, width) {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.stroke();
}

function point(x, y, angle, dx, dy) {
  return [x + cos(angle) * dx - sin(angle) * dy, y + sin(angle) * dx + cos(angle) * dy];
}

function iron(c, x, y, angle) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.beginPath();
  c.moveTo(-54, 0);
  c.lineTo(-4, 0);
  stroke(c, '#f7eed68c', 3.35);
  stroke(c, ink, 2.24);
  stroke(c, '#bca682', .68);
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(-11, -3);
  c.lineTo(-8, 0);
  c.lineTo(-10, 2.6);
  c.closePath();
  c.fill();
  for (let n = 0; n < 4; n++) c.fillRect(-15 - n * 1.7, -1.6, .9, 3.2);
  c.restore();
}

// Sheer at the bows, mist from the spout and salt water draining off
// the case all follow the whale, even when it turns to sound.
function breath(c, x, y, p) {
  if (p <= 0 || p >= 1) return;
  c.save();
  c.globalAlpha *= sin(PI * p);
  c.beginPath();
  for (let i = 1; i < 145; i++) {
    const lift = (i / 145 + p * 1.6) % 1;
    const spread = lift * lift * 11;
    const dx = -24 * lift + spread * sin(i * 3.73);
    const dy = -35 * lift + spread * cos(i * 5.09);
    c.moveTo(x + dx, y + dy);
    c.lineTo(x + dx + 2.1, y + dy + 3);
  }
  stroke(c, '#fff9e575', 1.17);
  c.restore();
}

function wash(c, x, y, width, time, power) {
  c.save();
  c.globalAlpha *= clamp(power);
  c.beginPath();
  for (let i = 0; i < 155; i++) {
    const u = (i * .618 + time * .41) % 1;
    const v = sin(i * 5.18);
    const dx = x - width * u;
    const dy = y + v * (2 + 5 * u) - (1 - u) * (3 + 2 * cos(i)) * sin(u * 15);
    c.moveTo(dx, dy);
    c.lineTo(dx - 5 + v * 3, dy + sin(i * 41) * 1.7);
  }
  stroke(c, '#2b211b80', 2);
  stroke(c, bone, 1.06);
  c.restore();
}

function lookout(c, time, damage, role, bob) {
  if (role === 'ahab') {
    const x = 324 + 12 * sin(time * .82);
    const y = 111 - 5 * sin(time * 1.38);
    const angle = -.15 + .06 * sin(time * 1.38);
    whale(c, time, x, y, angle, 1.25, .71 * sin(time * 2), damage);
    const [bx, by] = point(x, y, angle, 105, -29);
    c.save();
    c.translate(bx, by);
    c.scale(-1, 1);
    breath(c, 0, 0, (time % 6) / 1.55);
    c.restore();
    wash(c, x + 104, 126 + bob, 175, time, .77);
    whaleboat(c, time, bob, 89 + 5 * sin(time * .6));
    return;
  }
  ship(c, time, 113 + 6 * sin(time * .65), 122 + bob, .02 * bob, .86,
    role === 'moby' ? damage : 0);
  const x = 340 + 6 * sin(time * .7);
  const y = 110 - 7 * sin(time * 1.38);
  const angle = .42 + .077 * sin(time * 1.38);
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(-1.26, 1.26);
  drawWhale(c, { time, flex: .72 * sin(time * 2) });
  c.restore();
  const [bx, by] = point(x, y, angle, -105, -29);
  breath(c, bx, by, (time % 6) / 1.55);
  wash(c, 177, 123 + bob, 128, time, .77);
  wash(c, x + 47, 126 + bob, 110, time, 1);
  spray(c, x + 20, 128, (time * .45) % 1, false, .49);
}

// The throwing arm, loose line and harpoon share one release point.
// On contact the oarsmen feel the pull only after the slack runs out.
function cast(c, time, t, action, bob) {
  const hit = action !== 'harpoon-miss', final = action === 'dive';
  const throwArm = progress(t, 0, .19);
  const flight = clamp((t - .19) / .4);
  const elapsed = Math.max(0, t - .59);
  const strain = hit ? progress(t, .66, 1.03) : 0;
  const heave = progress(t, .59, 1.08) - progress(t, 1.08, final ? 1.83 : 1.6);
  const sound = progress(t, final ? 1.36 : 1.08, final ? 2.95 : 2.06);
  const pull = strain * (1 - .78 * sound);
  const surge = 15 * t + 47 * strain - (hit ? 11 * heave : 0);

  // The miss falls short as the back slips under and a fluke rolls up.
  const roll = sin(elapsed * 11) * (1 - sound);
  const dodge = progress(t, .11, 1.09);
  const wx = hit ? 283 + 19 * t + 22 * strain + 9 * heave : 332 + 74 * dodge;
  const wy = hit
    ? 139 - 30 * progress(t, 0, .59) - 20 * heave + 3 * roll + 170 * sound ** 2
    : 113 + 144 * progress(t, .36, 1.57) ** 2;
  const pitchW = hit ? -.12 - .24 * heave + .063 * roll + 1.24 * sound
    : -.13 + 1.22 * progress(t, .35, 1.35);
  const size = hit ? 1.21 : 1.02;
  if (hit && heave > 0) spray(c, wx - 57, 123, elapsed * .93, false, 1.13);
  whale(c, time, wx, wy, pitchW, size,
    hit ? .8 * sin(8 * t) + sound : .68 * sin(t * 2.8), 0);
  if (!hit) wash(c, wx + 62, 125, 151, time, 1 - progress(t, .57, 1.3));

  // The iron bites into the shoulder or falls short. In the latter case
  // its shaft pivots underwater while the loose hemp washes back to the boat.
  const target = hit ? point(wx, wy, pitchW, -9 * size, -14 * size)
    : [236 + 26 * progress(elapsed, 0, .49), 129 + 65 * progress(elapsed, 0, .63)];
  const angle = -.37 + .56 * flight + (hit ? .22 : .54) * flight ** 2
    + (hit ? (pitchW + .12) * strain : .58 * progress(elapsed, 0, .6));
  const slack = hit ? 29 * (1 - strain) + 1 : 24 + 24 * progress(elapsed, 0, .55);
  whaleboat(c, time, bob, 89 + surge, { throwArm, pull, flight, target, angle, slack });
}

function whaleboat(c, time, bob, bx, {
  throwArm = 0, pull = 0, flight = 0, target: [targetX, targetY] = [0, 0], angle = -.37, slack = 24
} = {}) {
  const by = 125 + bob - 5 * pull;
  const pitch = .018 * bob - .122 * pull + .035 * sin(7 * time);
  c.save();
  c.translate(bx, by);
  c.rotate(pitch);
  drawBoat(c, { time, cast: throwArm, pull });
  c.restore();
  wash(c, bx + 69, by + pitch * 42, 133, time, .83);
  const [hx, hy] = point(bx, by, pitch, 26 + 34 * throwArm,
    -38 + 3 * throwArm - 7 * sin(PI * throwArm));
  const [bowX, bowY] = point(bx, by, pitch, 66, -13);
  const x = (hx + cos(angle) * 30) * (1 - flight) + targetX * flight;
  const y = (hy + sin(angle) * 30) * (1 - flight) + targetY * flight - 16 * sin(PI * flight);
  const [endX, endY] = point(x, y, angle, -19, 0);
  c.beginPath();
  c.moveTo(bowX, bowY);
  c.quadraticCurveTo((bowX + endX) / 2, (bowY + endY) / 2 + slack, endX, endY);
  stroke(c, '#fffae4db', 2.42);
  stroke(c, ink, 1.28);
  if (y < 202) iron(c, x, y, angle);
}

// On a miss the ship clears the charge by a boat's length. The whale
// sounds in her wake without either the shock or the burst of timber.
function passAstern(c, time, t, damage, bob) {
  const keel = 289 + 44 * t + 12 * progress(t, .24, .91);
  const deck = 122 + bob;
  ship(c, time, keel, deck, .018 * bob, .89, damage);
  wash(c, keel + 51, deck, 179, time, .77);
  const run = progress(t, .02, .72);
  const dip = progress(t, .52, 1.51);
  const x = 14 + 105 * run + 78 * dip;
  whale(c, time, x, 146 - 34 * run + 171 * dip ** 2,
    -.16 + 1.18 * dip, 1.16, .86 * sin(t * 7.3), 0);
  wash(c, x + 44, 126, 128, time, 1 - dip);
}

function ram(c, time, t, final, damage, bob) {
  const attack = progress(t, .02, .72);
  const rebound = progress(t, .74, 1.91);
  const recoil = Math.max(0, t - .59);
  const shock = sin(recoil * 11) * Math.exp(-recoil * 2.9);
  const split = final ? progress(t, .76, 1.94) : 0;
  const sink = final ? progress(t, 1.43, 2.95) : 0;
  const rock = .016 * bob + .32 * shock + split * .16 + sink * .42;
  const stern = 313 + 17 * rebound + 19 * shock;
  const deck = 124 + bob - 13 * shock + sink * 142;
  ship(c, time, stern, deck, rock, 1.09,
    t >= .59 ? damage : Math.max(0, damage - .5), split);
  wash(c, stern + 72, deck, 168, time, .7 * (1 - sink));
  // The blunt forehead meets the stern at the instant the hull recoils.
  const x = 5 + 122 * attack + 19 * shock - 25 * rebound;
  const y = 149 - 32 * attack - 16 * shock + 162 * rebound ** 2;
  const pitch = -.14 + .085 * attack + .86 * rebound;
  spray(c, x - 13, 128, (t + .04) * .79, false, .83);
  whale(c, time, x, y, pitch, 1.28, sin(t * 8.44) + .43 * rebound, 0);
  wash(c, x + 44, 126, 117, time, 1 - rebound);
}

function wreck(c, time, t) {
  const sweep = progress(t, 1.51, 3.34);
  eddy(c, 303, 138, 30 + 93 * sin(PI * sweep * .82), t * 3.2, sweep * 1.5);
  for (let i = 0; i < 9 && t > 1.36; i++) {
    const a = i * 2.37 + sweep * 2.6;
    const r = (t - 1.36) * (33 + 30 * sin(i * 3.57)) + 11;
    c.save();
    c.translate(302 + r * cos(a), 135 + 4 * sin(i + time * 2) + .17 * r * sin(a));
    c.rotate(.36 * sin(a + time * 3));
    c.beginPath();
    c.moveTo(-7, 0);
    c.lineTo(i === 2 ? 31 : 9, 0);
    stroke(c, ink, i === 2 ? 4 : 2.5);
    stroke(c, '#d7c6a9', .82);
    if (i === 2) {
      c.beginPath();
      c.moveTo(-4, 0);
      c.lineTo(1, -8);
      c.lineTo(19, -4);
      c.lineTo(13, 2);
      c.fillStyle = '#e9d8b8';
      c.fill();
      stroke(c, ink, .72);
    }
    c.restore();
  }
}

export function paintScene(c, { day = 0, time = 0, action = 'idle', t = 0, damage = 0, role }) {
  const bob = sin(time * 2.1) * (1.7 + day);
  const u = t - .59;
  const strike = action === 'ram' || action === 'sink';
  const heave = strike && u > 0 ? sin(u * 17) * Math.exp(-5 * u) : 0;
  const advance = action === 'idle' ? 0 : .038 * progress(t, .15, 1.65);
  c.save();
  c.translate(240, 90 + 2.7 * heave);
  c.scale(1 + advance, 1 + advance);
  c.rotate(.014 * heave);
  c.translate(-240, -90);
  paintSky(c, day, time);
  paintWaves(c, day, time, false);
  if (action === 'idle') {
    lookout(c, time, damage, role, bob);
  } else if (action === 'wake') {
    passAstern(c, time, t, damage, bob);
  } else if (strike) {
    ram(c, time, t, action === 'sink', damage, bob);
  } else {
    cast(c, time, t, action, bob);
  }
  paintWaves(c, day, time, true);
  if (action === 'wake') {
    spray(c, 224, 132, u * 1.17, false, .83);
    spray(c, 102, 133, (u - .27) * 1.19, false, .72);
    eddy(c, 172, 137, 108 * clamp(u), u, sin(PI * clamp(u / 1.17)));
  } else if (strike) {
    spray(c, 243, 112, u * .94, true, 1.32);
    spray(c, 98, 132, (u - .41) * 1.18, false, .95);
    if (action === 'sink') {
      spray(c, 354, 132, u - .84, true, 1.06);
      spray(c, 269, 131, u - 1.33, false, 1.02);
      wreck(c, time, t);
    }
  } else if (action === 'harpoon-miss') {
    c.save();
    c.translate(236, 129);
    c.scale(.55, 1.12);
    spray(c, 0, 0, u * 1.1, false, 1.17);
    c.restore();
    eddy(c, 236, 130, 77 * clamp(u), u, sin(PI * clamp(u / 1.2)));
  } else if (action !== 'idle') {
    spray(c, 281, 125, u * 1.2, false, .69);
    spray(c, 411, 129, (u - (action === 'dive' ? .92 : .69)) * 1.23, false, 1.15);
    if (action === 'dive') spray(c, 315, 135, u - 1.66, false, .99);
  }
  c.restore();
  finishPrint(c, day, time);
}

// Each miniature follows the player's attack. A miss shows only their
// own whale or iron. The fixed angles disclose no part of the hidden run.
export function paintImpact(c, role, hit, t, size) {
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.clearRect(0, 0, 144, 144);
  c.save();
  c.translate(72, 72);
  const after = progress(t, .59, 1.14);
  c.globalAlpha = progress(t, 0, .13) * (1 - after);
  if (role === 'moby') {
    const run = progress(t, 0, .59);
    const kick = sin(PI * after);
    if (hit) {
      ship(c, t, size * (.19 + after * .26), size * (.09 - .17 * kick),
        kick * .36, size / 245, t < .59 ? 0 : 1);
    }
    const angle = hit ? -.28 + after * .66 : -.21 + progress(t, .38, 1.03) * 1.5;
    const x = size * (hit ? -.79 + .36 * run - .1 * after : -.68 + .68 * run + .26 * after);
    whale(c, t, x, size * (.5 - .38 * run + .46 * after), angle, size / 224,
      sin(t * 9), 0);
  } else {
    if (hit) whale(c, t, 0, size * after * .5, -.18 + after * .66, size / 208, sin(t * 12), 0);
    c.scale(.65, .65);
    const flight = clamp((t - .12) / .47);
    iron(c, (flight - 1) * 98, (flight ** 2 - 1) * 85 + after * 44, .7 + after * .58);
  }
  c.restore();
  if (!hit && role === 'moby') {
    const wake = clamp((t - .34) / .99);
    eddy(c, 72, 77, wake * size, t, sin(PI * wake));
  } else {
    spray(c, 72, 72, (t - .59) / .74, hit && role === 'moby', .68);
  }
}
