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
  ship(c, time, 113 + 6 * sin(time * .65), 122 + bob, .02 * bob, .86,
    role === 'moby' ? damage : 0);
  const x = 340 + 6 * sin(time * .7);
  const y = 110 - 7 * sin(time * 1.38);
  const angle = .42 + .077 * sin(time * 1.38);
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(-1.26, 1.26);
  drawWhale(c, { time, flex: .72 * sin(time * 2), wounded: role === 'ahab' ? damage : 0 });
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
  const surge = 15 * t + 47 * strain - 11 * heave;
  const bx = 89 + surge, by = 125 + bob - 5 * pull;
  const pitch = .018 * bob - .122 * pull + .035 * sin(7 * time);

  // The miss falls short as the back slips under and a fluke rolls up.
  const roll = sin(elapsed * 11) * (1 - sound);
  const wx = hit ? 283 + 19 * t + 22 * strain + 9 * heave : 366 + 31 * t;
  const wy = hit
    ? 139 - 30 * progress(t, 0, .59) - 25 * heave + 4 * roll + 170 * sound ** 2
    : 118 + 142 * progress(t, .17, 1.35) ** 2;
  const pitchW = hit ? -.12 - .27 * heave + .063 * roll + 1.24 * sound
    : .13 + .89 * progress(t, .12, 1.1);
  const size = hit ? 1.21 : 1.02;
  if (hit && heave > 0) spray(c, wx - 57, 123, elapsed * .93, false, 1.13);
  whale(c, time, wx, wy, pitchW, size,
    hit ? .8 * sin(8 * t) + sound : .85 * sin(t * 4.7), 0);
  if (!hit) wash(c, wx + 85, 125, 92, time, 1 - progress(t, .16, 1.26));

  c.save();
  c.translate(bx, by);
  c.rotate(pitch);
  drawBoat(c, { time, cast: throwArm, pull });
  c.restore();
  wash(c, bx + 69, by + pitch * 42, 133, time, .83);

  const [hx, hy] = point(bx, by, pitch, 26 + 34 * throwArm,
    -38 + 3 * throwArm - 7 * sin(PI * throwArm));
  const [bowX, bowY] = point(bx, by, pitch, 66, -13);
  const [targetX, targetY] = hit ? point(wx, wy, pitchW, -9 * size, -14 * size)
    : [251 + elapsed * 115, 129 + elapsed * 177];
  const angle = -.37 + .56 * flight + .22 * flight ** 2
    + (hit ? (pitchW + .12) * strain : elapsed * 1.87);
  const x = (hx + cos(angle) * 30) * (1 - flight) + targetX * flight;
  const y = (hy + sin(angle) * 30) * (1 - flight) + targetY * flight - 16 * sin(PI * flight);
  const [endX, endY] = point(x, y, angle, -47 + 28 * strain, 0);
  const slack = hit ? 26 * (1 - strain) + 2 : 33 + 45 * elapsed;
  c.beginPath();
  c.moveTo(bowX, bowY);
  c.quadraticCurveTo((bowX + endX) / 2, (bowY + endY) / 2 + slack, endX, endY);
  stroke(c, '#fffae4db', 2.42);
  stroke(c, ink, 1.28);
  if (y < 202) iron(c, x, y, angle);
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
  const x = 22 + 166 * attack - 34 * rebound;
  const y = 150 - 29 * attack + 162 * rebound ** 2;
  const pitch = -.12 - .198 * attack + 1.04 * rebound;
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
    const x = 69 + 218 * t;
    const dip = progress(t, .43, 1.43);
    whale(c, time, x, 147 - 35 * sin(PI * clamp(t)) + 153 * dip ** 2,
      -.23 + 1.21 * dip, 1.24, .89 * sin(t * 8), 0);
  } else if (strike) {
    ram(c, time, t, action === 'sink', damage, bob);
  } else {
    cast(c, time, t, action, bob);
  }
  paintWaves(c, day, time, true);
  if (action === 'wake') {
    wash(c, 68 + 222 * t, 133, 186, time, 1 - progress(t, .76, 1.59));
    for (let i = 0; i < 5; i++) spray(c, 66 + 47 * i, 131, (t - .19 * i) * 1.1, false, .59);
  } else if (strike) {
    spray(c, 286, 119, u * .94, true, 1.32);
    spray(c, 154, 132, (u - .41) * 1.18, false, .95);
    if (action === 'sink') {
      spray(c, 354, 132, u - .84, true, 1.06);
      spray(c, 269, 131, u - 1.33, false, 1.02);
      wreck(c, time, t);
    }
  } else if (action === 'harpoon-miss') {
    spray(c, 251, 129, u * .94, false, .94);
    eddy(c, 252, 130, 77 * clamp(u), u, sin(PI * clamp(u / 1.2)));
  } else if (action !== 'idle') {
    spray(c, 281, 125, u * 1.2, false, .69);
    spray(c, 411, 129, (u - (action === 'dive' ? .92 : .69)) * 1.23, false, 1.15);
    if (action === 'dive') spray(c, 315, 135, u - 1.66, false, .99);
  }
  c.restore();
  finishPrint(c, day, time);
}

// A small, isolated impression of the target on the chosen square only.
// Its bearing never changes with the hidden run of squares.
export function paintImpact(c, role, hit, t, size) {
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.clearRect(0, 0, 144, 144);
  c.save();
  c.translate(72, 72);
  const moby = role === 'moby';
  const after = progress(t, .59, 1.14);
  c.globalAlpha = progress(t, 0, .13) * (1 - after);
  const scale = size / 208;
  if (hit && moby) {
    ship(c, t, 0, size * (.19 + .43 * after), after * .47, scale, t < .59 ? 0 : 1, after);
  } else if (hit) {
    whale(c, t, 0, size * after * .5, -.18 + after * .66, scale, sin(t * 12), after);
  }
  if (!moby) {
    c.scale(.65, .65);
    const flight = clamp((t - .12) / .47);
    iron(c, (flight - 1) * 98, (flight ** 2 - 1) * 85 + after * 44, .7 + after * .58);
  } else if (t <= .59) {
    spray(c, 0, t * 70 - 41, t * 1.62, false, .33);
  }
  c.restore();
  spray(c, 72, 72, (t - .57) / .76, hit && moby, .68);
}
