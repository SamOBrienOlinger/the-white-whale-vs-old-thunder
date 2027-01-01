import { drawPequod } from './pequod-art.js';
import { drawWhale } from './whale-art.js';
import { paintSky, paintWaves, paintRain, spray } from './sea-art.js';

const { sin, PI } = Math;
const clamp = x => Math.max(0, Math.min(1, x));
function progress(t, start, end) {
  const x = clamp((t - start) / (end - start));
  return x * x * (3 - 2 * x);
}

const lengths = {
  wake: 1.36, 'harpoon-miss': 1.36, ram: 1.8, 'harpoon-hit': 1.8, sink: 2.85, dive: 2.85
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

function harpoon(c, x, y, angle, slack) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.beginPath();
  c.moveTo(-92, 0);
  c.quadraticCurveTo(-150, slack, -320, 52);
  c.strokeStyle = '#402d20';
  c.lineWidth = 1.3;
  c.stroke();
  c.beginPath();
  c.moveTo(-99, 0);
  c.lineTo(-9, 0);
  c.lineWidth = 5;
  c.stroke();
  c.strokeStyle = '#c28e49';
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = '#172328';
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(-19, -6);
  c.lineTo(-14, 0);
  c.lineTo(-21, 5);
  c.closePath();
  c.fill();
  for (let n = 0; n < 4; n++) c.fillRect(-28 - n * 3, -3, 1.6, 6);
  c.restore();
}

// Each shot takes half a second to land. The broken shaft, recoil and spray
// all originate at contact, with the animal continuing to move underneath.
function cast(c, time, t, action, damage) {
  const hit = action !== 'harpoon-miss', final = action === 'dive';
  const travel = clamp(t / .5);
  const reaction = Math.max(0, t - .5);
  const lunge = progress(t, .5, .76) - progress(t, .76, 1.28);
  const plunge = progress(t, final ? 1.3 : .94, final ? 2.52 : 1.78);
  const struggle = sin(reaction * 14) * (1 - plunge);
  const x = 274 + t * 21;
  const y = 124 - progress(t, 0, .48) * 23 - lunge * 36 + struggle * 6 + plunge * 112;
  const angle = -.13 - lunge * .16 + struggle * .13 + plunge * .85;
  if (hit) {
    whale(c, time, x, y, angle, 1.23, .95 * sin(t * 11) + plunge,
      t > .5 ? damage : 0);
  }
  if (t <= .5) {
    const endX = hit ? x - 6 : 267, endY = hit ? y - 17 : 125;
    harpoon(c, endX * travel, 32 + (endY - 32) * travel ** 2,
      Math.atan2(2 * (endY - 32) * travel, endX), 62 - 27 * travel);
  } else if (hit && plunge < .8) {
    // Anchor the line to the wound as the whale pitches.
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    harpoon(c, -6, -16, .46 + .12 * struggle, 38 + 25 * struggle);
    c.restore();
  } else if (!hit && t < .76) {
    harpoon(c, 267 + reaction * 184, 125 + reaction * 315, .61 + reaction * 1.8, 24);
  }
}

function ram(c, time, t, final, damage, bob) {
  const attack = progress(t, 0, .5);
  const rebound = progress(t, .5, 1.47);
  const recoil = Math.max(0, t - .5);
  const shake = sin(recoil * 14) * Math.exp(-recoil * 3);
  const split = final ? progress(t, .64, 1.65) : 0;
  const sink = final ? progress(t, 1.18, 2.58) : 0;
  const rock = .025 * bob + .31 * shake + split * .15 + sink * .5;
  ship(c, time, 295 + 17 * rebound + 13 * shake, 123 + bob - 14 * shake + sink * 141,
    rock, 1.09, t >= .5 ? damage : Math.max(0, damage - .5), split);
  whale(c, time, 50 + 142 * attack - 36 * rebound, 144 - attack * 20 + 72 * rebound,
    -.13 - attack * .12 + .93 * rebound, 1.07, sin(t * 9), 0);
}

function wake(c, time, t) {
  // A low pass through the surface leaves two diverging lines of foam.
  const x = 44 + 428 * t;
  const y = 146 - 19 * sin(PI * clamp(t)) + 54 * progress(t, .48, 1.03);
  whale(c, time, x, y, -.12 + .58 * progress(t, .33, .9), 1.12, sin(t * 9), 0);
}

export function paintScene(c, { day = 0, time = 0, action = 'idle', t = 0, damage = 0, role }) {
  const bob = sin(time * 2.1) * (1.7 + day);
  paintSky(c, day, time);
  paintWaves(c, day, time, false);
  if (action === 'idle') {
    ship(c, time, 334 + 5 * sin(time * .65), 116 + bob, .017 * bob, 1.04, role === 'moby' ? damage : 0);
    whale(c, time, 139 + 9 * sin(time * .7), 120 - bob * 1.2, -.15 - bob * .015,
      1.02, .7 * sin(time * 2), role === 'ahab' ? damage : 0);
  } else if (action === 'wake') {
    wake(c, time, t);
  } else if (action === 'ram' || action === 'sink') {
    ram(c, time, t, action === 'sink', damage, bob);
  } else {
    cast(c, time, t, action, damage);
  }
  paintWaves(c, day, time, true);
  const u = t - .5;
  if (action === 'wake') {
    for (let i = 0; i < 4; i++) spray(c, 118 + 69 * i, 133, (t - .13 - .155 * i) * 1.37, false, .62);
  } else if (action === 'ram' || action === 'sink') {
    spray(c, 294, 120, u * 1.13, true, 1.22);
    if (action === 'sink') {
      spray(c, 320, 131, u - .63, true, .94);
      spray(c, 273, 131, u - 1.29, false, .79);
      for (let j = 0; j < 8 && u > 1; j++) {
        c.save();
        c.translate(300 + (j - 4) * 24 * (u - 1), 139 + 6 * sin(j * 7 + time * 3));
        c.rotate(.31 * sin(j + time * 4));
        c.fillStyle = '#31221b';
        c.fillRect(0, 0, 10 + j, 4);
        c.fillStyle = '#b28655';
        c.fillRect(1, 0, 8 + j, 1.5);
        c.restore();
      }
    }
  } else if (action !== 'idle') {
    spray(c, 267, 129, u * 1.25, false, action === 'harpoon-miss' ? 1.03 : .76);
    if (action !== 'harpoon-miss') {
      spray(c, 193, 128, (u - .16) * 1.65, false, .93);
      spray(c, 345, 136, (u - (action === 'dive' ? 1.02 : .47)) * 1.22, false, 1.12);
      if (action === 'dive') spray(c, 288, 135, u - 1.33, false, .85);
    }
  }
  paintRain(c, day, time);
}

// A small, isolated impression of the target on the chosen square only.
// Its bearing never changes with the hidden run of squares.
export function paintImpact(c, role, hit, t, size) {
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.clearRect(0, 0, 144, 144);
  c.save();
  c.translate(72, 72);
  const moby = role === 'moby';
  const after = progress(t, .5, 1.05);
  c.globalAlpha = progress(t, 0, .13) * (1 - after);
  const scale = size / 208;
  if (hit && moby) {
    ship(c, t, 0, size * (.19 + .43 * after), after * .47, scale, t < .5 ? 0 : 1, after);
  } else if (hit) {
    whale(c, t, 0, size * after * .5, -.18 + after * .66, scale, sin(t * 12), after);
  }
  if (!moby) {
    c.scale(.51, .51);
    const flight = clamp(t * 2);
    harpoon(c, (flight - 1) * 114, (flight ** 2 - 1) * 104 + after * 44, .7 + after * .58, 25);
  } else if (t <= .5) {
    spray(c, 0, t * 80 - 40, t * 1.9, false, .33);
  }
  c.restore();
  spray(c, 72, 72, (t - .47) / .86, hit && moby, .68);
}
