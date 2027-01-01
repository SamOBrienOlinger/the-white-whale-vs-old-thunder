// A 480 x 180 engraved seascape. The foreground crests pass in front of the
// figures, so the waterline can hide the wreck and diving flukes progressively.
const { sin, cos, PI } = Math;
const skies = [
  ['#779597', '#f3ddb0', '#fff1be', '#55584d'],
  ['#495a62', '#d2bd99', '#ffdb91', '#384145'],
  ['#243641', '#9c978a', '#f0d7a1', '#1d333e']
];
const depths = ['#899d8e', '#718e84', '#577675', '#466568', '#385961', '#2a4b51', '#203941'];
const foam = '#f9edcf';

// Stable imperfections in the print, independent of the game's random source.
function grain(i) {
  const x = sin(i * 35.17) * 124.42;
  return x - Math.floor(x);
}

function line(c, colour, width) {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.stroke();
}

export function paintSky(c, day, time) {
  const [zenith, horizon, sun, ink] = skies[day];
  const sky = c.createLinearGradient(0, 0, 0, 96);
  sky.addColorStop(0, zenith);
  sky.addColorStop(1, horizon);
  c.fillStyle = sky;
  c.fillRect(0, 0, 480, 105);
  const x = 119 - day * 12, y = 51 + day * 12;
  c.beginPath();
  for (let i = 0; i < 136; i++) {
    const a = i * PI / 68, r = 65 + 140 * grain(i);
    c.moveTo(x + cos(a) * 24, y + sin(a) * 24);
    c.lineTo(x + cos(a) * r, y + sin(a) * r);
  }
  line(c, sun + '5c', .65);
  c.beginPath();
  c.arc(x, y, 22, 0, 2 * PI);
  c.fillStyle = sun;
  c.fill();
  line(c, ink + '80', .8);

  // Wind shears the banks of stratus into horizontal strokes.
  for (let i = 0; i < 15; i++) {
    const u = (grain(i + 8) * 720 + time * (2 + day * 4)) % 720 - 120;
    const v = 5 + grain(i + 56) * 84;
    const radius = 30 + grain(i) * 62;
    c.beginPath();
    for (let j = 0; j < 11; j++) {
      const r = radius * (.26 + .74 * grain(11 * i + j));
      const l = u + (j - 5) * 3;
      c.moveTo(l - r, v - j * 1.65);
      c.lineTo(l + r, v - j * 1.65);
    }
    line(c, ink + ['3d','62','87'][day], 1.1 + day * .19);
    c.beginPath();
    c.moveTo(u - radius * .9, v + 1.5);
    c.lineTo(u + radius * .43, v + 1.5);
    line(c, sun + 'b0', .9);
  }
  for (let i = 0; i < 5 - day; i++) {
    const u = (time * 7 + i * 18 + 174) % 520 - 20;
    const v = 35 + 17 * sin(i * 2.45) + 2 * sin(time + i);
    const flap = 2 + sin(4 * time + i) * 2.3;
    c.beginPath();
    c.moveTo(u - 6, v - flap);
    c.quadraticCurveTo(u - 2, v - 4, u, v);
    c.quadraticCurveTo(u + 2, v - 4, u + 6, v - flap);
    line(c, ink, 1.1);
  }
}

export function paintWaves(c, day, time, front) {
  for (let layer = front ? 4 : 0; layer < (front ? 7 : 4); layer++) {
    const t = time * (1.1 + day * .33) + layer * 8;
    const y = [95, 98, 105, 113, 130, 148, 166][layer];
    const amp = (layer + .55) * (1 + day * .48);
    const waterline = x => y + amp * (sin(x * .063 - t) + .56 * sin(x * .123 - t * 1.7)
      + .26 * sin(x * .34 + t * 1.6) + .15 * sin(x * .79 - t * 2));

    c.beginPath();
    for (let x = 0; x <= 480; x += 2) c.lineTo(x, waterline(x));
    c.lineTo(480, 185);
    c.lineTo(0, 185);
    c.closePath();
    c.fillStyle = depths[layer];
    c.fill();
    line(c, '#172e34', 1.2);

    // Curling lines of foam, dark troughs and short cross-hatching.
    for (let k = 0; k < 4; k++) {
      c.beginPath();
      for (let x = 0; x < 480; x += 3) {
        const h = waterline(x);
        const glint = Math.abs(x - (119 - day * 12)) < 22 + layer * 6;
        if (k === 3) {
          if (h < y) { c.moveTo(x, h + 4); c.lineTo(x + 5, h + 10); }
        } else if (k !== 0 || h < y + (glint ? 6 : 0)) {
          const dy = 1.1 + k * (1.5 + layer * .42);
          c.moveTo(x, h + dy);
          c.lineTo(x + 3, waterline(x + 3) + dy);
        }
      }
      line(c, [foam, '#132f38bc', '#dbd6ab80', '#142e35a6'][k], k === 0 ? 1 + .2 * layer : .75);
    }
  }
}

export function paintRain(c, day, time) {
  if (!day) return;
  c.beginPath();
  for (let i = 0; i < 70 * day; i++) {
    const x = (grain(i) * 520 + time * 150) % 520 - 20;
    const y = (grain(i + 84) * 210 + time * (306 + 80 * grain(i))) % 210 - 20;
    c.moveTo(x, y);
    c.lineTo(x + 4 * day, y + 9 * day);
  }
  line(c, '#fff3d950', .8);
}

// Water and oak fragments share the same ballistic paths on the chart and at sea.
export function spray(c, x, y, p, timber = false, strength = 1) {
  if (p <= 0 || p >= 1) return;
  c.save();
  c.translate(x, y);
  c.scale(strength, strength);
  c.globalAlpha *= Math.min(1, (1 - p) * 3);
  for (let i = 0; i < 3; i++) {
    const r = p * 96 - i * 12;
    if (r <= 0) continue;
    c.beginPath();
    c.ellipse(0, 0, r, .17 * r, 0, p * 4 + i, p * 4 + i + 5.3);
    line(c, '#15393d', 3.2);
    line(c, foam, 1.75);
  }
  for (let i = 0; i < 67; i++) {
    const u = p / (.47 + grain(i + 1) * .53);
    if (u > 1) continue;
    const wood = timber && i % 4 === 1;
    const dx = (grain(i + 33) - .5) * 226;
    const v = (42 + grain(i + 72) * 217) * (1 - Math.abs(dx) / 280);
    const a = wood ? i + u * 9 : Math.atan2(v * (2 * u - 1), dx);
    const length = wood ? 12 : 2 + 9 * (1 - u);
    const px = dx * u, py = v * u * (u - 1);
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(px + cos(a) * length, py + sin(a) * length);
    line(c, wood ? '#342117' : '#24454d', wood ? 5 : 3.4);
    line(c, wood ? '#c08e52' : '#fffbe7', wood ? 2.4 : 2.1);
  }
  c.restore();
}
