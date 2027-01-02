// Fixed copperplate marks on separate planes. Only their relative motion,
// the breaking water, the rain and the gulls need drawing on every frame.
const { sin, cos, PI, floor, abs, min, max } = Math;
const ivory = '#fff6df', ink = '#221f1b';
const clamp = x => min(1, max(0, x));
const grain = i => { const n = sin(i * 35.17) * 14232.42; return n - floor(n); };
const table = Float32Array.from({ length: 16384 }, (_, i) => grain(i) - .5);

function field(x, y) {
  const i = floor(x), j = floor(y);
  let u = x - i, v = y - j;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  const a = i + 157 * j, b = a + 157;
  return (1 - v) * ((1 - u) * table[a & 16383] + u * table[(a + 1) & 16383])
    + v * ((1 - u) * table[b & 16383] + u * table[(b + 1) & 16383]);
}

function sheet(c, width, height) {
  const page = c.canvas.ownerDocument?.createElement('canvas') ?? new c.canvas.constructor(width, height);
  page.width = width;
  page.height = height;
  return page.getContext('2d');
}

function stroke(c, colour, width) {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.stroke();
}

function clouds(c, day) {
  const sky = sheet(c, 1024, 208);
  const raster = sky.createImageData(1024, 208);
  const light = [173, 277, 170][day];
  for (let j = 0, k = 0; j < 208; j++) {
    const y = j * .5;
    for (let i = 0; i < 1024; i++, k += 4) {
      const x = i * .5, dx = x - light;
      // Fractured banks of cloud with a rift in the lee of the squall.
      const u = x / 56 + day * 71, v = y / 25;
      let a = u + .56 * field(u * 1.4, v), b = v + 1.27 * field(u, v * .9);
      let vapour = 0;
      for (let n = 0, weight = .88; n < 6; n++, weight *= .56) {
        vapour += field(a, b) * weight;
        [a, b] = [1.71 * a - 1.13 * b, 1.71 * b + 1.13 * a];
      }
      const gap = Math.exp(-((dx / 105) ** 2) - ((y - 56) / 42) ** 2);
      const shafts = field(dx / (y + 22) * 14, 3) * .17 + field(dx / (y + 22) * 37, 5) * .06;
      const lightness = .06 + .0055 * y - day * .072 + .63 * gap + vapour * (1.12 - y / 150)
        + (shafts + .4) * clamp((y - 32) / 36) * Math.exp(-abs(dx) / 112);
      const cuts = sin(j * 2.26 + 15 * vapour + 1.6 * sin(i * .05)) * .068
        + sin(i * 1.9 - j * .94 + 8 * vapour) * .045 + table[(i + 827 * j) & 16383] * .12;
      const tone = clamp(lightness + cuts);
      raster.data[k] = 28 + tone * 227;
      raster.data[k + 1] = 25 + tone * 220;
      raster.data[k + 2] = 23 + tone * 197;
      raster.data[k + 3] = 255;
    }
  }
  sky.putImageData(raster, 0, 0);
  return sky.canvas;
}

// A strip joins itself exactly after 480 units. Cuts follow the slope of
// each roller, falling away into the dark trough under its near face.
function roller(c, day, layer) {
  const width = 960, height = 138;
  const sea = sheet(c, width, height);
  const amplitude = [1.4, 3, 5, 7, 9.5, 14, 16][layer] * (.92 + day * .22);
  const white = [139, 117, 90, 75, 58, 46, 37][layer];
  const seed = layer * 243 + day * 53;
  const raster = sea.createImageData(width, height);
  const rand = n => table[(n + seed) & 16383];
  // Periodic noise avoids a seam on the passing crests.
  const wave = (i, frequency) => {
    const u = i * frequency / width;
    const j = floor(u);
    const k = (j + frequency) % frequency + seed + frequency;
    const l = (j + 1 + frequency) % frequency + seed + frequency;
    const t = u - j;
    return rand(k) + (rand(l) - rand(k)) * t * t * (3 - 2 * t);
  };
  const crest = i => wave(i, 7) + .64 * wave(i, 13) + .33 * wave(i, 29)
    + .21 * wave(i, 57) + .1 * wave(i, 137);
  for (let i = 0; i < width; i++) {
    const ridge = crest(i), lip = 56 + 2 * amplitude * ridge;
    const froth = clamp(.15 - ridge * 1.6 + wave(i, 39) + rand(i) * .28);
    for (let j = max(0, floor(lip - 7)); j < height; j++) {
      const fall = j - lip, k = (j * width + i) * 4;
      const grit = rand(i + j * 701);
      if (fall < 0 && (grit < .38 || fall < -7 * froth)) continue;
      const depth = fall / (2 + layer);
      const cut = sin(fall * 1.85 + 2 * wave(i, 67) + .07 * i);
      const curl = wave(i + j, 63) + .55 * wave(i + j, 186);
      const trace = wave(i - j * 2, 114) + .6 * grit;
      const foam = fall <= 0 ? 1 : clamp((1 + froth * 1.85 + curl + grit * 1.28 - depth) * .72)
        * clamp(.14 + froth + trace + .24 * cut);
      const value = white - 16 + 34 * wave(i, 15) + 32 * trace + 17 * grit + 19 * cut
        + 38 * curl + (cut > .4 && trace > .24 ? 59 : 0);
      const tone = max(0, value) * (1 - foam) + 226 * foam;
      raster.data[k] = 23 + tone;
      raster.data[k + 1] = 21 + tone * .96;
      raster.data[k + 2] = 19 + tone * .86;
      raster.data[k + 3] = 255;
    }
  }
  sea.putImageData(raster, 0, 0);
  return sea.canvas;
}

function paper(c) {
  const plate = sheet(c, 960, 360);
  const raster = plate.createImageData(960, 360);
  for (let j = 0, k = 0; j < 360; j++) {
    for (let i = 0; i < 960; i++, k += 4) {
      const noise = table[(i + 977 * j) & 16383];
      const edge = ((i - 480) / 480) ** 4 + ((j - 180) / 180) ** 4;
      const density = noise * 64 + edge * 47 + ((i + j) % 4 === 0 ? 14 : 0);
      raster.data[k] = density < 0 ? 255 : 26;
      raster.data[k + 1] = density < 0 ? 246 : 22;
      raster.data[k + 2] = density < 0 ? 224 : 19;
      raster.data[k + 3] = abs(density);
    }
  }
  plate.putImageData(raster, 0, 0);
  return plate.canvas;
}

let texture;
const skies = [], seas = [];
export function paintSky(c, day, time) {
  skies[day] ??= clouds(c, day);
  c.drawImage(skies[day], -16 - 15 * sin(.12 * time), 0, 512, 104);
  for (let i = 0; i < 4 - day; i++) {
    const x = 520 - ((time * 9 + i * 19 + 267) % 560);
    const y = 44 + 17 * sin(i * 3.8) + 5 * sin(time * .82 + i);
    const flap = 1.1 + sin(4.5 * time + i) * 3.4;
    c.save();
    c.translate(x, y);
    c.scale(1 - .16 * i, 1 - .16 * i);
    c.rotate(.28 * sin(i * 2.32 + time));
    c.beginPath();
    c.moveTo(-10, -flap);
    c.quadraticCurveTo(-3, -3.2, 0, -.8);
    c.quadraticCurveTo(3, -3.4, 9, -flap);
    c.quadraticCurveTo(4, -2, 0, 1.45);
    c.quadraticCurveTo(-4, -1.6, -10, -flap);
    c.fillStyle = ink;
    c.fill();
    c.restore();
  }
}

export function paintWaves(c, day, time, front) {
  const bands = seas[day] ??= [];
  for (let i = front ? 4 : 0; i < (front ? 7 : 4); i++) {
    const band = bands[i] ??= roller(c, day, i);
    const x = Math.round(2 * (time * (3 + i * 3.5) * (1 + day * .2) + i * 23)) % 960 / 2;
    const y = [94, 99, 107, 116, 131, 147, 167][i] + .58 * i * sin(time * 2.1 + i * 2);
    c.drawImage(band, x - 480, y - 28, 480, 69);
    c.drawImage(band, x, y - 28, 480, 69);
  }
}

export function finishPrint(c, day, time) {
  if (day) {
    c.beginPath();
    for (let i = 0; i < 68 * day; i++) {
      const x = (grain(i) * 520 + time * 150) % 520 - 20;
      const y = (grain(i + 84) * 210 + time * (306 + 80 * grain(i))) % 210 - 20;
      c.moveTo(x, y);
      c.lineTo(x + 4 * day, y + 9 * day);
    }
    stroke(c, '#fff3d941', .56);
  }
  texture ??= paper(c);
  c.drawImage(texture, 0, 0, 480, 180);
}

// Short, broken arcs of foam form a spreading wake. The late spirals
// close in on the wreck as the last of the mastheads goes under.
export function eddy(c, x, y, radius, turn, strength) {
  c.save();
  c.translate(x, y);
  c.scale(1, .155);
  c.globalAlpha *= clamp(strength);
  c.beginPath();
  for (let i = 0; i < 77; i++) {
    const a = 6.28 * grain(i + 8) + turn * (.6 + grain(i));
    const r = radius * (.26 + .74 * grain(i + 92));
    c.moveTo(cos(a) * r, sin(a) * r);
    c.arc(0, 0, r, a, a + .04 + .52 * grain(913 + i));
  }
  stroke(c, '#201914a1', 7);
  stroke(c, ivory, 3.2);
  c.restore();
}

export function spray(c, x, y, p, timber = false, strength = 1) {
  if (p <= 0 || p >= 1) return;
  c.save();
  c.translate(x, y);
  c.scale(strength, strength);
  c.globalAlpha *= min(1, (1 - p) * 3);
  eddy(c, 0, 0, p * 105, p * 1.4, .84);
  // Droplets peel off the lifting sheets of water at different speeds.
  for (let group = 0; group < 3; group++) {
    c.beginPath();
    for (let i = group; i < 282; i += 3) {
      const life = .38 + .62 * grain(i + 4);
      const u = p / life;
      if (u > 1) continue;
      const dx = (grain(i + 63) - .5) * 222;
      const v = (89 + grain(i + 45) * 174) * (1 - abs(dx) / 158);
      const px = dx * u, py = v * u * (u - 1);
      const lens = (1 - u) * (.009 + .037 * grain(i + 9));
      c.moveTo(px, py);
      c.lineTo(px - dx * lens, py - v * (2 * u - 1) * lens);
    }
    stroke(c, '#4b403594', 1.6 + .4 * group);
    stroke(c, [ivory, '#fffae7cd', '#fff8e4ed'][group], .65 + .5 * group);
  }
  for (let i = 0; timber && i < 17; i++) {
    const dx = (grain(i + 19) - .5) * 202;
    const px = dx * p, py = (80 + 235 * grain(i + 5)) * p * (p - 1);
    const angle = i + 11 * p;
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(px + 11 * cos(angle), py + 11 * sin(angle));
    stroke(c, ink, 2.3);
    stroke(c, '#cfb99a', .65);
  }
  c.restore();
}
