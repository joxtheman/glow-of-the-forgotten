// The Lamp House, entered on leaving the last level of chapter one: the hero's
// own home, which they no longer know. The ten runes light its ten lamps, and
// what the lamps forge on the workbench flies into the second seat of the relic
// circle. That happens once. After it the house stays, to be walked into:
// Level 10 lies to its left, Level 11 to its right. Leaving Level 20 it is
// entered again, and the second chapter's runes forge the Memory Orb.

// The second relic: a living coal. Molten at the heart, crusted over with black
// rock that cracks to show it, wrapped in flame and throwing sparks.
// `even` flames ring it alike, above and below; `quiet` keeps them low, for the
// orb held or thrown. Without `even` they rise, as on the pedestal.
function drawEmberOrb(c, x, y, r, time, even = false, quiet = false) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 3.1) * Math.sin(time * 1.7 + 1);
  const disc = (px, py, radius, fill) => {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(px, py, radius, 0, Math.PI * 2);
    c.fill();
  };
  const glow = (px, py, radius, stops) => {
    const g = c.createRadialGradient(px, py, 0, px, py, radius);
    for (const [at, colour] of stops) g.addColorStop(at, colour);
    disc(px, py, radius, g);
  };
  c.save();
  glow(x, y, r * (quiet ? 2.4 : 3.2), [[0, `rgba(255, 140, 40, ${0.5 + 0.2 * pulse})`], [0.4, 'rgba(255, 70, 20, 0.2)'], [1, 'rgba(160, 20, 10, 0)']]);

  // Tongues of flame, three skins one inside another.
  c.globalCompositeOperation = 'lighter';
  const whole = c.globalAlpha;
  if (quiet) c.globalAlpha = whole * 0.7;
  for (const [colour, reach, wide, speed] of [['rgba(190, 35, 10, 0.75)', 1.85, 0.62, 2.3],
    ['rgba(255, 105, 15, 0.65)', 1.35, 0.46, 3.1], ['rgba(255, 196, 60, 0.6)', 0.85, 0.3, 4.2]]) {
    c.fillStyle = colour;
    for (let i = 0; even && i < 12; i++) { // straight out, all the way round
      const flick = Math.sin(time * speed * 2 + i * 2.6) * Math.sin(time * speed + i);
      const high = r * reach * (0.42 + 0.22 * Math.abs(flick)) * (quiet ? 0.55 : 1);
      const sway = r * (0.36 + 0.18 * Math.sin(time * speed * 1.6 + i * 1.9)) * (quiet ? 0.6 : 1); // licking round one way
      const half = r * wide * 0.7, base = -r * 0.7;
      c.save();
      c.translate(x, y);
      c.rotate((i / 12) * Math.PI * 2 + (reach - 1.35) * 0.4); // the skins sit a little askew
      c.beginPath();
      c.moveTo(-half, base);
      c.bezierCurveTo(-half, base - high * 0.55, sway * 0.1, base - high * 0.6, sway, base - high);
      c.quadraticCurveTo(half * 0.7, base - high * 0.55, half, base);
      c.fill();
      c.restore();
    }
    for (let i = 0; !even && i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.55; // about the upper half
      const flick = 0.55 + 0.45 * Math.sin(time * speed * 2 + i * 2.6) * Math.sin(time * speed + i);
      const bx = x + Math.cos(a) * r * 0.66, by = y + Math.sin(a) * r * 0.66;
      const high = r * reach * (1 - Math.abs(i - 3) * 0.16) * (0.65 + 0.6 * Math.abs(flick));
      const sway = Math.sin(time * speed * 1.6 + i * 1.9) * r * 0.45;
      const tx = bx + Math.cos(a) * r * 0.35 + sway, ty = by - high;
      c.beginPath();
      c.moveTo(bx - r * wide, by + r * 0.15);
      c.quadraticCurveTo(bx - r * wide * 0.9, by - high * 0.45, tx, ty);
      c.quadraticCurveTo(bx + r * wide * 0.35 + sway * 0.4, by - high * 0.4, bx + r * wide, by + r * 0.15);
      c.quadraticCurveTo(bx, by + r * 0.55, bx - r * wide, by + r * 0.15);
      c.fill();
    }
  }
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = whole;

  // The molten ball.
  const heat = c.createRadialGradient(x, y + r * 0.15, 0, x, y, r);
  for (const [at, colour] of [[0, '#fffbe0'], [0.3, '#ffd23c'], [0.6, '#ff7a10'], [0.85, '#d22c08'], [1, '#6e1004']]) {
    heat.addColorStop(at, colour);
  }
  disc(x, y, r, heat);

  // Soft patches of char drifting over it, and bright veins splitting them.
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.clip();
  for (let i = 0; i < 5; i++) {
    const a = i * 1.9 + time * (0.3 + (i % 2) * 0.15), far = r * (0.45 + 0.3 * Math.abs(Math.sin(i * 2.7)));
    glow(x + Math.cos(a) * far, y + Math.sin(a) * far * 0.8, r * (0.5 + 0.18 * (i % 3)),
      [[0, 'rgba(60, 6, 0, 0.8)'], [0.55, 'rgba(90, 12, 0, 0.4)'], [1, 'rgba(90, 12, 0, 0)']]);
  }
  c.lineCap = c.lineJoin = 'round';
  for (const [width, colour] of [[0.17, `rgba(255, 120, 20, ${0.5 + 0.3 * pulse})`], [0.06, '#fff0a8']]) {
    c.strokeStyle = colour;
    c.lineWidth = r * width;
    for (let i = 0; i < 5; i++) {
      const a = i * 1.31 + time * 0.25 + Math.sin(i * 5) * 0.3;
      const at = (turn, far) => [x + Math.cos(a + turn) * r * far, y + Math.sin(a + turn) * r * far];
      c.beginPath();
      c.moveTo(...at(0, 0.1));
      c.lineTo(...at(0.45, 0.42));
      c.lineTo(...at(0.05, 0.7));
      c.lineTo(...at(0.3, 1.02));
      c.moveTo(...at(0.05, 0.7));
      c.lineTo(...at(-0.4, 0.95));
      c.stroke();
    }
  }
  c.restore();

  c.globalCompositeOperation = 'lighter';
  glow(x, y + r * 0.1, r * 0.9, [[0, `rgba(255, 220, 130, ${0.4 + 0.3 * pulse})`], [1, 'rgba(255, 120, 20, 0)']]);
  c.lineWidth = r * 0.11; // its burning edge
  c.strokeStyle = `rgba(255, 150, 40, ${0.5 + 0.3 * pulse})`;
  c.beginPath();
  c.arc(x, y, r * 0.98, 0, Math.PI * 2);
  c.stroke();

  if (r >= 6.5) {
    for (let i = 0; i < 9; i++) { // sparks going up
      const k = (time * (0.7 + (i % 3) * 0.22) + i * 0.381) % 1;
      const px = x + Math.sin(i * 7.3) * r * 0.9 + Math.sin(time * 3 + i) * r * 0.35 * k;
      const py = y - r * 0.4 - k * r * 3;
      disc(px, py, r * 0.11 * (1 - k * 0.7), `rgba(255, ${Math.round(225 - 130 * k)}, 80, ${1 - k})`);
    }
  }
  c.restore();
}

// The third relic: violet glass with old moments drifting in it, and rings going
// out from it the way a sound comes back.
function drawMemoryOrb(c, x, y, r, time) {
  const disc = (px, py, radius, fill) => {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(px, py, radius, 0, Math.PI * 2);
    c.fill();
  };
  c.save();
  const halo = c.createRadialGradient(x, y, 0, x, y, r * 3.1);
  halo.addColorStop(0, 'rgba(184, 140, 255, 0.6)');
  halo.addColorStop(0.45, 'rgba(130, 90, 230, 0.2)');
  halo.addColorStop(1, 'rgba(90, 60, 180, 0)');
  disc(x, y, r * 3.1, halo);
  for (let i = 0; i < 2; i++) {
    const p = (time * 0.4 + i / 2) % 1;
    c.strokeStyle = `rgba(205, 175, 255, ${0.5 * (1 - p)})`;
    c.lineWidth = Math.max(0.6, r * 0.06);
    c.beginPath();
    c.arc(x, y, r * (1.05 + p * 1.2), 0, Math.PI * 2);
    c.stroke();
  }
  const glass = c.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r);
  for (const [at, colour] of [[0, '#ffffff'], [0.22, '#e2d0ff'], [0.55, '#9a6ce8'], [0.85, '#4d2a96'], [1, '#24124e']]) {
    glass.addColorStop(at, colour);
  }
  disc(x, y, r, glass);
  c.strokeStyle = 'rgba(245, 238, 255, 0.75)'; // what turns inside it
  c.lineWidth = Math.max(0.6, r * 0.09);
  c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = time * 0.9 + i * 2.1;
    c.beginPath();
    c.arc(x + Math.cos(a) * r * 0.22, y + Math.sin(a) * r * 0.22, r * (0.28 + i * 0.16), a, a + 2.6);
    c.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.7 - time * (0.5 + i * 0.07);
    disc(x + Math.cos(a) * r * 0.62, y + Math.sin(a * 1.3) * r * 0.55, Math.max(0.5, r * 0.06), 'rgba(255, 246, 220, 0.9)');
  }
  c.restore();
}

// The hero exactly as in the levels, for the scenes told outside them: feet at
// (x, feet), an orb in the hand. The player is lent out for one drawing.
function drawFigure(c, x, feet, { time = 0, scale = 1, turn = 0, facing = 1, vx = 0, vy = 0, grounded = true, held = 'heavy', drop = 0, fine = 0 } = {}) {
  const keep = { x: player.x, y: player.y, vx: player.vx, vy: player.vy, facing: player.facing, grounded: player.grounded, dead: player.dead, emptyHanded: player.emptyHanded };
  const chosen = orbs.selected, state = orb.state;
  Object.assign(player, { x: -player.w / 2, y: -player.h, vx, vy, facing, grounded, dead: 0, emptyHanded: held === 'none' });
  orbs.selected = 'light';
  orb.state = 'held';
  c.save();
  c.translate(x, feet - 22 * scale); // it turns about its middle
  c.rotate(turn);
  c.translate(0, 22 * scale);
  c.scale(scale, scale);
  if (fine) art.portrait(c, clock + time, fine);
  else art.hero(c, clock + time);
  const hand = orb.hand();
  if (held === 'heavy') drawEmberOrb(c, hand.x, hand.y + drop, 6, time, true, true);
  else if (held === 'light') {
    const g = c.createRadialGradient(hand.x, hand.y, 0, hand.x, hand.y, 40);
    g.addColorStop(0, orbColour('halo', 0.45));
    g.addColorStop(1, orbColour('halo', 0));
    c.fillStyle = g;
    c.fillRect(hand.x - 40, hand.y - 40, 80, 80);
    art.orb(c, hand.x, hand.y, 6, clock + time);
  }
  c.restore();
  Object.assign(player, keep);
  orbs.selected = chosen;
  orb.state = state;
}

const ceremony = (() => {
  const SAVE = 'orbbound-relics';
  const W = 960, H = 540, FLOOR = 440, MID = 480;
  const HEAVY_STORY = '“Some memories are heavy,” said the voice. “Carry this one gently.”';
  const $ = (id) => document.getElementById(id);

  const MEMORY_STORY = '“Some memories only wake when someone asks,” said the voice.';
  let had = false, had3 = false; // the Ember Orb, and the Memory Orb
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE));
    had = !!saved?.two;
    had3 = !!saved?.three;
  } catch {}
  let chapter = 0; // which set of lamps hangs: 0 for the first chapter, 1 for the second

  let keeping = false; // whether this visit earns the relic
  let phase = null, since = 0, time = 0, last = 0, done = null, heard = 0;

  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (v) => { const k = clamp(v); return k * k * (3 - 2 * k); };
  const mix = (a, b, k) => a + (b - a) * k;

  function disc(c, x, y, r, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function glow(c, x, y, r, rgb, alpha) {
    if (alpha <= 0 || r <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    disc(c, x, y, r, g);
  }
  function path(c, points, close = true) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (close) c.closePath();
  }

  // ---------- The Lamp House ----------
  // The hero's own home, which they no longer know. Ten lamps hang over it, one
  // for each level: a rune lights each and stays set on top, and together they
  // forge the Ember Orb on the old workbench.
  const BENCH_ORB = FLOOR - 112; // where an orb stands on the bench
  const noise = (n) => { const v = Math.sin(n * 91.7 + 13.1) * 4375.5; return v - Math.floor(v); };
  const ink = '#1a1018';

  // A shape from its outline, written as SVG writes it.
  function draw(c, d, fill, stroke, width = 2) {
    const shape = new Path2D(d);
    if (fill) { c.fillStyle = fill; c.fill(shape); }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.lineCap = c.lineJoin = 'round';
      c.stroke(shape);
    }
  }
  function box(c, x, y, w, h, fill) {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
  }

  // What each level woke, drawn small on its lamp, about (0, 0).
  const PICTURES = [
    (c) => draw(c, 'M -8 16 L -7 -2 Q -9 -10 0 -10 Q 9 -10 7 -2 L 8 16 Z M -6 -16 a 6 6 0 1 0 12 0 a 6 6 0 1 0 -12 0 Z', '#c9c2d6', ink),
    (c) => draw(c, 'M 0 -8 Q -9 -14 -17 -9 L -17 11 Q -9 6 0 12 Q 9 6 17 11 L 17 -9 Q 9 -14 0 -8 Z M 0 -8 L 0 12', '#f3e6c4', ink),
    (c) => draw(c, 'M -13 10 Q -9 6 -9 -4 Q -8 -15 0 -15 Q 8 -15 9 -4 Q 9 6 13 10 Z M -3 13 a 3 3 0 1 0 6 0', '#e0b458', ink),
    (c) => {
      draw(c, 'M -12 15 L -12 -4 Q -12 -17 0 -17 Q 12 -17 12 -4 L 12 15 Z', '#ffd98a', ink);
      draw(c, 'M 0 -17 L 0 15 M -12 1 L 12 1', null, ink);
    },
    (c) => {
      draw(c, 'M -11 16 L -11 -6 L -5 -6 L -5 16 M -1 16 L -1 -12 L 5 -12 L 5 16 M 9 16 L 9 -2 L 15 -2 L 15 16', '#b98a55', ink);
      draw(c, 'M 2 -14 Q -5 -20 1 -26 Q 2 -21 6 -20 Q 8 -15 2 -14 Z', '#ff9a3c', null);
    },
    (c) => draw(c, 'M -18 4 L 18 4 L 10 13 L -10 13 Z M -12 4 L 0 -15 L 12 4 Z M 0 -15 L 0 4', '#f4f0e6', ink),
    (c) => {
      draw(c, 'M -13 17 L -14 -10 L -5 -18 L 8 -15 L 14 -6 L 12 17 Z', 'rgba(170, 215, 250, 0.75)', ink);
      draw(c, 'M -4 6 a 5 6 0 1 0 10 0 a 5 6 0 1 0 -10 0 Z M -5 -2 L -7 -7 M -1 -4 L -1 -10 M 4 -4 L 5 -10 M 7 -1 L 10 -6', '#ffffff', '#ffffff', 2.6);
    },
    (c) => draw(c, 'M -15 15 L -11 -2 Q -16 -14 -6 -14 Q 3 -13 0 -2 L 3 15 Z M 6 15 L 9 2 a 4 4 0 1 1 5 0 L 17 15 Z M -2 4 Q 3 9 9 5', '#3a2630', '#3a2630', 2),
    (c) => {
      draw(c, 'M -15 0 a 15 15 0 1 0 30 0 a 15 15 0 1 0 -30 0 Z', '#f6e4bd', ink);
      draw(c, 'M 0 0 L -1 -12 M 0 0 L -5 8', null, ink, 2.4);
    },
    (c) => {
      draw(c, 'M -13 2 Q -12 -14 0 -14 Q 12 -14 13 2 Z', '#6e6478', ink);
      draw(c, 'M -4 -5 a 4 4 0 1 0 8 0 a 4 4 0 1 0 -8 0 Z', '#ffe2a0', ink);
      draw(c, 'M -12 15 L 12 3 M -4 5 Q -12 -1 -18 3', null, '#9aa0b4', 3);
    },
  ];

  // The second chapter's ten, from the drowned library.
  const LIBRARY = [
    (c) => draw(c, 'M -14 17 L -14 -17 L 14 -17 L 14 17 Z M -14 -5 L 14 -5 M -14 6 L 14 6 M -8 -17 L -8 -5 M -2 -15 L -2 -5 M 5 -5 L 7 6 M -6 6 L -6 17', '#8a5c40', ink),
    (c) => {
      draw(c, 'M -13 -15 L 13 -15 L 13 16 L -13 16 Z', '#7a3440', ink);
      draw(c, 'M -8 -15 L -8 16 M -13 -8 L -8 -4 M -13 2 L -8 6 M -13 11 L -8 15', null, '#f3e6c4', 1.5);
    },
    (c) => {
      draw(c, 'M -17 2 L 17 2 L 17 16 L -17 16 Z M -4 9 L 4 9', '#8a6a3c', ink);
      draw(c, 'M -11 2 L -11 -14 L 11 -14 L 11 2 Z M -6 -8 L 6 -8 M -6 -3 L 3 -3', '#f6efda', ink, 1.5);
    },
    (c) => {
      draw(c, 'M -16 6 Q -16 -17 0 -17 Q 16 -17 16 6 Z M 0 -17 L 0 -22', '#9fc4d8', ink);
      draw(c, 'M -18 10 q 6 -5 12 0 t 12 0 t 12 0 M -18 16 q 6 -5 12 0 t 12 0 t 12 0', null, '#3a6ab0', 2.4);
    },
    (c) => {
      draw(c, 'M -10 -2 L -10 -10 Q -10 -19 0 -19 Q 10 -19 10 -10 L 10 -2', null, ink, 4);
      draw(c, 'M -13 -3 L 13 -3 L 13 16 L -13 16 Z', '#c99a4c', ink);
      draw(c, 'M 0 3 L 0 10', null, ink, 3);
    },
    (c) => {
      draw(c, 'M -11 -4 L -13 16 L 13 16 L 11 -4 L 5 -9 L 5 -14 L -5 -14 L -5 -9 Z', '#2a2050', ink);
      draw(c, 'M -8 3 L 8 3 L 9 12 L -9 12 Z', '#58c88a', null);
    },
    (c) => {
      draw(c, 'M -17 -13 L -6 -17 L 6 -12 L 17 -16 L 17 12 L 6 16 L -6 11 L -17 15 Z', '#e8d8a8', ink);
      draw(c, 'M -6 -17 L -6 11 M 6 -12 L 6 16', null, 'rgba(90, 70, 40, 0.5)', 1.2);
      draw(c, 'M -12 6 Q -2 -8 4 2 T 13 -6', null, '#b8463a', 2);
    },
    (c) => {
      draw(c, 'M -13 -13 L 13 -13 L 13 14 L -13 14 Z', '#dcc794', ink);
      draw(c, 'M -5 8 L -5 -7 L 2 -7 Q 8 -7 8 -3 Q 8 1 2 1 L -5 1 M 2 1 L 7 8', null, ink, 3);
    },
    (c) => draw(c, 'M 0 -18 L 5 -6 L 17 -5 L 8 4 L 11 16 L 0 9 L -11 16 L -8 4 L -17 -5 L -5 -6 Z', '#ffe2a0', ink),
    (c) => {
      draw(c, 'M -8 13 Q -16 2 -10 -9 L -6 -13 L 6 -13 L 10 -9 Q 16 2 8 13 Z', 'rgba(255, 214, 140, 0.85)', ink);
      draw(c, 'M -10 13 L 10 13 L 10 18 L -10 18 Z M -6 -18 L 6 -18 L 6 -13 L -6 -13 Z', '#8a6a3c', ink);
      draw(c, 'M 0 8 Q -6 2 0 -7 Q 6 2 0 8 Z', '#ff9a3c', null);
    },
  ];

  // There is one house, and its ten lamps show the chapter behind the hero: a
  // set of pictures for each chapter that has its ceremony, with that chapter's
  // runes. Each set also leaves its light in one of the glasses on the shelf,
  // which stays when the lamps change.
  const SETS = [PICTURES, LIBRARY];
  // What the lamps forge, in whichever chapter it is.
  const made = (c, x, y, r) => (chapter ? drawMemoryOrb(c, x, y, r, time) : drawEmberOrb(c, x, y, r, time));

  // Where lamp i hangs: ten in an arc over the room, swaying a little.
  function lampAt(i) {
    const k = (i - 4.5) / 4.5;
    return [MID + k * 385 + Math.sin(time * 0.9 + i) * 2, 168 - (1 - k * k) * 62];
  }

  function walls(c) {
    const wall = c.createLinearGradient(0, -100, 0, FLOOR);
    wall.addColorStop(0, '#171019');
    wall.addColorStop(1, '#3a2733');
    box(c, -700, -500, W + 1400, FLOOR + 500, wall);
    for (let row = 0; row < 12; row++) { // old stone
      for (let i = -8; i < 18; i++) {
        c.fillStyle = `rgba(255, 215, 190, ${0.015 + noise(row * 31 + i) * 0.035})`;
        c.beginPath();
        c.roundRect(i * 92 + (row % 2) * 46 + 3, FLOOR - 37 - row * 40, 84, 34, 7);
        c.fill();
      }
    }
    // The window: night, the city, and the clock a minute short of seven.
    const x = 118, y = 250;
    draw(c, `M ${x - 52} ${y + 90} L ${x - 52} ${y} Q ${x - 52} ${y - 56} ${x} ${y - 56} Q ${x + 52} ${y - 56} ${x + 52} ${y} L ${x + 52} ${y + 90} Z`, '#1d2a52', '#6a4630', 8);
    for (let i = 0; i < 16; i++) box(c, x - 44 + noise(i) * 86, y - 40 + noise(i + 9) * 60, 1.6, 1.6, '#cfe0ff');
    draw(c, `M ${x - 48} ${y + 86} L ${x - 48} ${y + 52} L ${x - 26} ${y + 40} L ${x - 8} ${y + 58} L ${x + 10} ${y + 58} L ${x + 10} ${y + 2} L ${x + 24} ${y - 16} L ${x + 38} ${y + 2} L ${x + 38} ${y + 86} Z`, '#0d1228');
    disc(c, x + 24, y + 12, 8, '#ffe9b8');
    draw(c, `M ${x + 24} ${y + 12} L ${x + 23} ${y + 6} M ${x + 24} ${y + 12} L ${x + 21} ${y + 16}`, null, ink, 1.4);
    draw(c, `M ${x} ${y - 56} L ${x} ${y + 90} M ${x - 52} ${y + 18} L ${x + 52} ${y + 18}`, null, '#6a4630', 4);
    box(c, x - 62, y + 90, 124, 10, '#7a5238');
    // Beams.
    box(c, -700, 40, W + 1400, 22, '#4a2f24');
    box(c, -700, 40, W + 1400, 4, '#6a4630');
    for (const post of [24, 920]) {
      box(c, post, 40, 20, FLOOR - 40, '#43291f');
      box(c, post, 40, 5, FLOOR - 40, '#5c3b2a');
    }
    // The floor and a rug.
    const floor = c.createLinearGradient(0, FLOOR, 0, H);
    floor.addColorStop(0, '#5a3a2a');
    floor.addColorStop(1, '#1e120f');
    box(c, -700, FLOOR, W + 1400, H - FLOOR + 500, floor);
    box(c, -700, FLOOR, W + 1400, 3, '#8a5c40');
    for (let i = -8; i < 20; i++) draw(c, `M ${i * 80} ${FLOOR} L ${i * 80 + (i * 80 - MID) * 0.3} ${H}`, null, 'rgba(0, 0, 0, 0.35)', 2);
    draw(c, `M 300 ${FLOOR + 6} L 660 ${FLOOR + 6} L 730 ${FLOOR + 46} L 230 ${FLOOR + 46} Z`, '#6b2f3a', '#b98a55', 3);
  }

  const glassX = (n) => 386 + n * 22; // where chapter n's glass stands

  // What was left as it was: two of everything, one of them very small.
  // Nothing here is explained.
  // `kept(n)` is how full of light the glass of chapter n is, 0 to 1.
  function belongings(c, kept) {
    // Warmth on the wall, and shadow up in the rafters.
    glow(c, MID, 330, 520, '255, 150, 80', 0.13);
    const roof = c.createLinearGradient(0, 62, 0, 150);
    roof.addColorStop(0, 'rgba(6, 3, 8, 0.75)');
    roof.addColorStop(1, 'rgba(6, 3, 8, 0)');
    box(c, -700, 62, W + 1400, 90, roof);
    for (const x of [200, 480, 760]) draw(c, `M ${x - 60} 62 L ${x} 44 L ${x + 60} 62`, null, '#3a241b', 12);
    draw(c, 'M 70 340 L 166 340 L 300 440 L 150 440 Z', 'rgba(140, 170, 255, 0.08)'); // moonlight

    for (const [x, long] of [[62, 70], [90, 52], [888, 64]]) { // herbs drying
      draw(c, `M ${x} 62 L ${x} ${40 + long}`, null, '#8a7a55', 1.5);
      for (let i = -3; i <= 3; i++) draw(c, `M ${x} ${40 + long} Q ${x + i * 5} ${56 + long} ${x + i * 6} ${68 + long}`, null, i % 2 ? '#6f7a48' : '#87905a', 3);
    }

    // Two coats on their pegs.
    box(c, 216, 236, 132, 8, '#6a4630');
    for (const x of [244, 318]) disc(c, x, 246, 4, '#2a1a14');
    draw(c, 'M 244 244 Q 224 252 220 280 L 214 348 Q 244 358 274 346 L 268 278 Q 264 252 244 244 Z', '#3f4a6a', ink, 2.5);
    draw(c, 'M 244 250 L 244 350 M 230 262 Q 244 274 258 262', null, '#2b3350', 2.5);
    draw(c, 'M 318 244 Q 305 249 303 264 L 299 298 Q 318 305 337 297 L 333 262 Q 330 249 318 244 Z', '#8a3f4c', ink, 2.5);
    draw(c, 'M 318 248 Q 306 268 308 310 M 318 248 Q 330 266 329 286', null, '#c98a50', 4);

    // The shelf over the bench: lamp glasses, oil, books.
    box(c, 372, 262, 216, 8, '#6a4630');
    draw(c, 'M 386 270 L 386 292 L 406 270 Z M 574 270 L 574 292 L 554 270 Z', '#4a2f24');
    [32, 26, 35, 28, 31].forEach((high, n) => {
      const x = glassX(n), full = kept(n);
      if (full > 0) {
        glow(c, x, 262 - high / 2, 30, '255, 200, 110', 0.6 * full);
        disc(c, x, 262 - high * 0.42, 5 * full, '#ffe2a0');
        disc(c, x - 1.5, 262 - high * 0.42 - 1.5, 2 * full, '#fffbe8');
      }
      draw(c, `M ${x - 5} 262 Q ${x - 15} ${262 - high / 2} ${x - 4} ${262 - high} L ${x + 4} ${262 - high} Q ${x + 15} ${262 - high / 2} ${x + 5} 262 Z`, 'rgba(170, 215, 235, 0.22)', '#9fc4d8', 1.5);
      draw(c, `M ${x - 4} ${258 - high / 3} Q ${x - 7} ${262 - high * 0.7} ${x - 2} ${266 - high}`, null, 'rgba(255, 255, 255, 0.5)', 1.2);
    });
    draw(c, 'M 492 262 L 492 242 L 498 235 L 498 227 L 508 227 L 508 235 L 514 242 L 514 262 Z', '#7a5a2c', ink);
    for (const [colour, x, high] of [['#7a3440', 522, 36], ['#3f5a4a', 533, 30], ['#4a4a72', 544, 34]]) {
      draw(c, `M ${x} 262 L ${x} ${262 - high} L ${x + 10} ${262 - high} L ${x + 10} 262 Z`, colour, ink, 1.5);
    }
    draw(c, 'M 558 262 L 580 240 L 588 246 L 568 262 Z', '#8a6a3c', ink, 1.5);

    // The drawing over the little bed: two hand in hand, and a name written backwards.
    c.save();
    c.translate(722, 300);
    c.rotate(-0.05);
    box(c, -46, -34, 92, 70, '#e9dcc0');
    draw(c, 'M -20 24 L -20 4 M -26 26 L -20 14 L -14 26 M -20 10 L -6 14 L 8 16 M 8 26 L 8 14 M 4 28 L 8 20 L 12 28', null, '#3a2a40', 2);
    draw(c, 'M -27 -4 a 7 7 0 1 0 14 0 a 7 7 0 1 0 -14 0 Z M 3 6 a 5 5 0 1 0 10 0 a 5 5 0 1 0 -10 0 Z', null, '#3a2a40', 2);
    glow(c, 28, -6, 16, '255, 180, 60', 0.9);
    draw(c, 'M 24 -6 a 4 5 0 1 0 8 0 a 4 5 0 1 0 -8 0 Z M 28 -1 L 14 14', '#ffb030', '#3a2a40', 1.4);
    const name = t('Glim?').replace('?', '');
    c.scale(-1, 1);
    c.fillStyle = '#6a3a5a';
    c.font = 'italic 19px "Segoe Print", cursive';
    c.textAlign = 'center';
    c.fillText(name, 12, -16);
    c.restore();
    disc(c, 722, 267, 3.5, '#c9584a');

    // The table laid for two, with a stool for each.
    draw(c, `M 190 ${FLOOR - 46} L 300 ${FLOOR - 46} L 300 ${FLOOR - 38} L 190 ${FLOOR - 38} Z M 200 ${FLOOR - 38} L 196 ${FLOOR} M 290 ${FLOOR - 38} L 294 ${FLOOR}`, '#7a5238', ink, 4);
    draw(c, `M 210 ${FLOOR - 66} L 230 ${FLOOR - 66} L 228 ${FLOOR - 46} L 212 ${FLOOR - 46} Z M 230 ${FLOOR - 62} q 9 2 0 10`, '#7fa0b8', ink);
    draw(c, `M 260 ${FLOOR - 58} L 274 ${FLOOR - 58} L 272 ${FLOOR - 46} L 262 ${FLOOR - 46} Z M 274 ${FLOOR - 56} q 7 2 0 7`, '#d89aa8', ink);
    draw(c, `M 150 ${FLOOR - 28} L 182 ${FLOOR - 28} M 154 ${FLOOR - 28} L 152 ${FLOOR} M 178 ${FLOOR - 28} L 180 ${FLOOR}`, null, '#8a5c40', 6);
    draw(c, `M 312 ${FLOOR - 17} L 332 ${FLOOR - 17} M 315 ${FLOOR - 17} L 314 ${FLOOR} M 329 ${FLOOR - 17} L 330 ${FLOOR}`, null, '#8a5c40', 5);

    // The old workbench, with its tools and the cradle for an orb.
    draw(c, `M 408 ${FLOOR - 70} L 552 ${FLOOR - 70} L 552 ${FLOOR - 56} L 408 ${FLOOR - 56} Z`, '#8a5c40', ink, 2.5);
    draw(c, `M 422 ${FLOOR - 56} L 416 ${FLOOR} M 538 ${FLOOR - 56} L 544 ${FLOOR} M 420 ${FLOOR - 22} L 540 ${FLOOR - 22}`, null, '#6a4630', 8);
    draw(c, `M 416 ${FLOOR - 70} L 430 ${FLOOR - 88} L 438 ${FLOOR - 84} L 428 ${FLOOR - 70} M 520 ${FLOOR - 70} L 522 ${FLOOR - 82} L 542 ${FLOOR - 82} L 544 ${FLOOR - 70} Z`, '#9aa0b4', ink);
    draw(c, `M 462 ${FLOOR - 70} L 498 ${FLOOR - 70} L 490 ${FLOOR - 80} L 470 ${FLOOR - 80} Z`, '#c99a4c', ink);

    // An iron stove, still warm, and the kettle.
    draw(c, 'M 603 322 L 603 62', null, '#241a20', 13);
    glow(c, 603, 392, 110, '255, 130, 50', 0.34 + 0.05 * Math.sin(time * 5) + 0.03 * Math.sin(time * 13));
    draw(c, 'M 575 372 L 631 372 L 631 428 L 575 428 Z M 570 364 L 636 364 L 636 374 L 570 374 Z', '#2c2230', ink, 2.5);
    draw(c, 'M 582 428 L 578 440 M 624 428 L 628 440', null, '#2c2230', 6);
    draw(c, 'M 588 388 L 618 388 L 618 412 L 588 412 Z', '#ff9a3c', ink, 2);
    for (let i = 0; i < 4; i++) draw(c, `M ${593 + i * 7} 412 Q ${590 + i * 7} 402 ${595 + i * 7} ${392 + 5 * Math.sin(time * 6 + i)} Q ${599 + i * 7} 402 ${598 + i * 7} 412 Z`, '#ffd36a');
    draw(c, 'M 590 364 q -2 -16 10 -16 l 14 0 q 12 0 10 16 Z M 624 352 q 14 -6 14 4', '#6a7488', ink);
    for (let i = 0; i < 3; i++) {
      const p = (time * 0.35 + i / 3) % 1;
      disc(c, 640 + Math.sin(p * 7) * 5, 348 - p * 46, 3 + p * 6, `rgba(220, 220, 240, ${0.16 * (1 - p)})`);
    }

    // The little bed, in the shadow, its blanket turned back.
    draw(c, 'M 662 372 L 662 440 M 806 394 L 806 440', null, '#5c3b2a', 10);
    draw(c, 'M 662 404 L 806 404 L 806 426 L 662 426 Z', '#6a4630', ink);
    draw(c, 'M 668 392 Q 668 382 686 382 L 702 384 Q 710 392 702 404 L 668 404 Z', '#d8cfc0', ink);
    draw(c, 'M 700 390 Q 730 380 764 388 Q 790 392 804 390 L 804 420 L 700 420 Z', '#4d5f8a', ink, 2.5);
    draw(c, 'M 700 390 L 716 400 L 712 420', null, '#d8cfc0', 5);
    for (const [x, y] of [[736, 400], [760, 408], [784, 398]]) draw(c, `M ${x - 4} ${y} L ${x + 4} ${y} M ${x} ${y - 4} L ${x} ${y + 4}`, null, '#e8c170', 1.6);
    draw(c, 'M 682 382 a 7 7 0 1 0 0.1 0 M 682 383 L 682 396 M 674 390 L 690 390', '#b98a70', ink, 1.5); // a cloth doll
    box(c, 652, 344, 164, 96, 'rgba(8, 4, 12, 0.22)');

    // The keeper's lamp pole and pail, waiting by the way out.
    draw(c, 'M 858 440 L 884 214 Q 886 200 898 206', null, '#8a5c40', 6);
    draw(c, 'M 898 206 q 8 8 0 14', null, '#c99a4c', 3);
    draw(c, 'M 838 418 L 872 418 L 868 440 L 842 440 Z', '#5a4030', ink);
  }

  // The ten lamps. `lit(i)` is how brightly each one burns, 0 to 1.
  function lamps(c, lit) {
    for (let i = 0; i < 10; i++) {
      const [x, y] = lampAt(i), k = lit(i);
      c.save();
      c.translate(x, FLOOR + 14); // its pool of light on the boards
      c.scale(1, 0.2);
      glow(c, 0, 0, 70, '255, 180, 90', 0.3 * k);
      c.restore();
      draw(c, `M ${MID + ((i - 4.5) / 4.5) * 385} 62 L ${x} ${y - 30}`, null, '#1c1216', 2);
      c.save();
      c.translate(x, y);
      glow(c, 0, 0, 92, '255, 180, 90', 0.34 * k);
      draw(c, 'M -15 -20 L 15 -20 L 7 -31 L -7 -31 Z', '#8a6a3c', ink);
      draw(c, 'M -20 -20 L 20 -20 L 17 24 L -17 24 Z', k ? `rgba(255, 214, 140, ${0.22 + 0.68 * k})` : '#241c2c', ink, 2.5);
      draw(c, 'M -18 24 L 18 24 L 12 31 L -12 31 Z', '#8a6a3c', ink);
      c.globalAlpha *= 0.1 + 0.9 * k;
      c.scale(0.86, 0.86);
      c.translate(0, 2);
      SETS[chapter][i](c);
      c.restore();
    }
  }

  // Rune i, set in the top of its lamp or on its way there.
  function setRune(c, i, from = null, k = 1) {
    const [x, y] = lampAt(i), top = y - 43;
    const at = (v) => (from ? [mix(from[0], x, v), mix(from[1], top, v) - Math.sin(v * Math.PI) * 60] : [x, top]);
    const [px, py] = at(k);
    glow(c, px, py, k < 1 ? 38 : 26, '150, 200, 255', k < 1 ? 0.55 : 0.32 + 0.08 * Math.sin(time * 2 + i));
    for (let n = 1; k < 1 && n < 7; n++) { // its trail
      const [tx, ty] = at(clamp(k - n * 0.035));
      disc(c, tx, ty, 3 - n * 0.35, `rgba(190, 225, 255, ${0.6 - n * 0.08})`);
    }
    drawRune(c, px, py, k < 1 ? 14 : 12, chapter * 10 + i);
  }

  // Dust in the lamplight.
  function dust(c) {
    for (let i = 0; i < 30; i++) {
      const p = (time * 0.025 + i * 0.211) % 1;
      disc(c, MID + Math.sin(i * 1.9 + time * 0.2) * (60 + (i * 53) % 340), 120 + p * 300, 1.2,
        `rgba(255, 230, 190, ${0.4 * Math.sin(p * Math.PI)})`);
    }
  }

  // Dark corners nearer than the floor the hero walks, for depth.
  function corners(c, left, right) {
    draw(c, `M ${left} ${H} L ${left} 470 Q ${left + 40} 462 ${left + 74} 484 L ${left + 96} ${H} Z`, '#0c0709');
    draw(c, `M ${right} ${H} L ${right} 452 L ${right - 56} 458 L ${right - 70} ${H} Z`, '#0c0709');
    const dim = c.createRadialGradient(MID, 300, 220, MID, 300, 640);
    dim.addColorStop(0, 'rgba(0, 0, 0, 0)');
    dim.addColorStop(1, 'rgba(6, 2, 8, 0.6)');
    box(c, left, -500, right - left, H + 1000, dim);
  }

  function words(c, text, y, size, colour, alpha, italic = false) {
    if (alpha <= 0) return;
    c.save();
    c.globalAlpha = clamp(alpha);
    c.font = `${italic ? 'italic ' : ''}${size}px Georgia, serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.shadowColor = 'rgba(0, 0, 0, 0.9)';
    c.shadowBlur = 8;
    c.fillStyle = colour;
    const lines = [''];
    for (const word of text.split(' ')) {
      const longer = (lines.at(-1) + ' ' + word).trim();
      if (c.measureText(longer).width > 620 && lines.at(-1)) lines.push(word);
      else lines[lines.length - 1] = longer;
    }
    lines.forEach((line, i) => c.fillText(line, MID, y + i * size * 1.3));
    c.restore();
  }

  // ---------- The scenes, one for each phase ----------
  // The orb of light, loose in the room.
  function lightOrb(c, x, y, alpha = 1) {
    if (alpha <= 0) return;
    c.save();
    c.globalAlpha *= alpha;
    const halo = c.createRadialGradient(x, y, 0, x, y, 44);
    halo.addColorStop(0, orbColour('halo', 0.6));
    halo.addColorStop(1, orbColour('halo', 0));
    disc(c, x, y, 44, halo);
    art.orb(c, x, y, 8, clock + time);
    c.restore();
  }

  function room(c) {
    const at = (name) => phase === name;
    const view = c.getTransform();
    const left = -view.e / view.a, right = (c.canvas.width - view.e) / view.a;

    c.save();
    const shake = at('forge') ? ease((since - 2.5) / 2.5) * 3 : at('birth') ? 4 * clamp(1 - since) : 0;
    c.translate(Math.sin(time * 61) * shake, Math.cos(time * 47) * shake);
    walls(c);
    // (The first chapter goes straight on to the seats; the second stays on here.)
    belongings(c, (n) => (n < chapter || (n === chapter && at('ask')) ? 1 : n === chapter && at('birth') ? ease((since - 2.6) / 0.7) : 0));

    // Each lamp waits in the dark for its rune.
    const leaves = (i) => i * 0.38;
    const lit = (i) => (at('ready') || at('enter') ? 0 : at('runes') ? ease((since - leaves(i) - 0.85) / 0.4) : 1);
    lamps(c, lit);

    const walk = at('ready') ? 0 : at('enter') ? ease(since / 3.6) : 1;
    const x = mix(-60, 360, walk);
    const step = at('enter') && since < 3.6;
    const hand = [x + 20, FLOOR - 36], cradle = [MID, BENCH_ORB];
    const between = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k) - Math.sin(k * Math.PI) * 60];
    // The hero gives their own light to the forging, and has it back after.
    const given = at('forge') || (at('birth') && since < 1.5);
    drawFigure(c, x, FLOOR - (step ? Math.abs(Math.sin(time * 9)) * 4 : 0),
      { time, scale: 1.3, held: given ? 'none' : 'light', vx: step ? 200 : 0 });

    if (!at('ready') && !at('enter')) {
      for (let i = 0; i < 10; i++) {
        const k = at('runes') ? (since - leaves(i)) / 0.9 : 1;
        if (k > 0) setRune(c, i, [x, FLOOR - 60], ease(k));
      }
    }

    if (at('forge')) {
      // Light runs down from every lamp to the bench.
      const pour = ease((since - 1) / 0.8) * (1 - ease((since - 4.4) / 0.8));
      for (let i = 0; pour > 0 && i < 10; i++) {
        const [lx, ly] = lampAt(i);
        for (let n = 0; n < 9; n++) {
          const u = (time * 0.6 + n / 9 + i * 0.13) % 1;
          disc(c, mix(lx, MID, u), mix(ly + 30, BENCH_ORB, u) - Math.sin(u * Math.PI) * 30, 2.6,
            `rgba(255, 224, 150, ${Math.sin(u * Math.PI) * pour})`);
        }
      }
      const heat = ease((since - 1.8) / 3.2);
      if (heat > 0) made(c, MID, BENCH_ORB, mix(8, 32, heat));
      lightOrb(c, ...between(hand, cradle, ease(since / 0.9)), 1 - ease((since - 2.2) / 2));
    }

    if (at('birth')) {
      const rise = ease(since / 1.8);
      const y = mix(BENCH_ORB, 265, rise) + Math.sin(time * 1.6) * 5;
      for (let i = 0; i < 14; i++) { // rays from the newborn thing
        const a = (i / 14) * Math.PI * 2 + time * 0.2;
        c.fillStyle = chapter ? `rgba(190, 160, 255, ${0.08 * rise})` : `rgba(255, 190, 110, ${0.08 * rise})`;
        path(c, [[MID, y], [MID + Math.cos(a - 0.05) * 330, y + Math.sin(a - 0.05) * 330], [MID + Math.cos(a + 0.05) * 330, y + Math.sin(a + 0.05) * 330]]);
        c.fill();
      }
      made(c, MID, y, mix(32, 36, rise));
      if (since > 0.4 && since < 1.5) lightOrb(c, ...between(cradle, hand, ease((since - 0.4) / 1.1)));
      // And a little of the chapter's light goes to keep on the shelf.
      const u = ease((since - 1.6) / 1.2);
      if (u > 0 && u < 1) {
        for (let n = 0; n < 5; n++) {
          const v = clamp(u - n * 0.04);
          const px = mix(MID, glassX(chapter), v), py = mix(y, 248, v) - Math.sin(v * Math.PI) * 50;
          if (!n) glow(c, px, py, 26, '255, 200, 110', 0.7);
          disc(c, px, py, 4 - n * 0.6, `rgba(255, 232, 170, ${1 - n * 0.18})`);
        }
      }
    }

    if (at('ask')) asking(c, x, hand);

    dust(c);
    corners(c, left, right);
    c.restore();

    if (at('ask')) words(c, t('The thread on his wrist lights, and ties the two orbs, once.'), 505, 20, '#cfe8ff', Math.min((since - 0.4) * 1.4, (3.9 - since) * 2), true);
    if (at('enter')) words(c, t(chapter ? 'Ten more memories have found their way home.' : 'Ten memories have found their way home.'), 500, 24, '#ffe3a3', Math.min((since - 0.8) * 1.5, (4.4 - since) * 2), true);
    if (at('wait')) words(c, t(chapter ? 'The old house remembers them too.' : 'The old house remembers them.'), 505, 22, '#ffe3c0', since * 1.5, true);
    if (at('birth')) {
      words(c, t(chapter ? 'The Memory Orb' : 'The Ember Orb'), 478, 34, chapter ? '#d5bcff' : '#ffc98a', (since - 1.4) * 1.5);
      words(c, t(chapter ? MEMORY_STORY : HEAVY_STORY), 515, 19, '#f4ead2', (since - 2.4) * 1.2, true);
    }
    const flash = at('forge') ? clamp((since - 5.3) * 2) : at('birth') ? clamp(1 - since / 0.9) : 0;
    if (flash > 0) box(c, -700, -500, W + 1400, H + 1000, `rgba(255, 236, 205, ${flash})`);
  }

  // Chapter two's own moment: the blue thread lights and ties the two orbs,
  // once, and Iri writes him the first question of all.
  function asking(c, x, hand) {
    const y = 265 + Math.sin(time * 1.6) * 5;
    made(c, MID, y, 36);
    const ember = [x + 92, FLOOR - 92 + Math.sin(time * 2.1) * 4];
    drawEmberOrb(c, ...ember, 9, time, true, true);
    const drawn = ease((since - 0.5) / 1.6), fade = 1 - ease((since - 3.6) / 1.2);
    if (drawn > 0 && fade > 0) {
      // From his wrist to the light in his hand, and on round the ember.
      const wrist = [hand[0] - 9, hand[1] + 2];
      const way = [[wrist, [wrist[0] - 4, wrist[1] - 34], hand], [hand, [hand[0] + 40, hand[1] - 70], ember], [ember, [hand[0] + 30, hand[1] + 44], wrist]];
      c.save();
      c.globalAlpha = fade;
      c.lineCap = 'round';
      c.shadowColor = 'rgba(90, 180, 255, 0.95)';
      c.shadowBlur = 14;
      c.strokeStyle = '#a9dcff';
      c.lineWidth = 2.2;
      way.forEach(([a, bend, b], i) => {
        const k = clamp(drawn * 3 - i);
        if (k <= 0) return;
        const q = (v) => [0, 1].map((n) => mix(mix(a[n], bend[n], v), mix(bend[n], b[n], v), v));
        c.beginPath();
        c.moveTo(...a);
        for (let s = 1; s <= 16; s++) c.lineTo(...q((k * s) / 16));
        c.stroke();
      });
      c.restore();
    }
    // Then her, by the little bed, writing it.
    const shown = ease((since - 3.6) / 0.8);
    if (shown > 0) {
      c.save();
      c.translate(652, FLOOR);
      c.scale(1.3, 1.3);
      waking.girl(c, 0, 0, shown, time, -1);
      c.restore();
      glow(c, MID, 376, 220, '12, 10, 30', 0.75 * shown);
      inkwells.write(c, t('Do you remember what I like?'), MID, 386, ease((since - 4.3) / 1.8), '#e4f5ff', 'rgba(120, 205, 255, 0.95)');
    }
  }

  // The relic circle: the new orb flies to its seat beside the others.
  function seating(c) {
    const night = c.createRadialGradient(MID, 270, 40, MID, 270, 560);
    night.addColorStop(0, '#182447');
    night.addColorStop(1, '#04050c');
    c.fillStyle = night;
    c.fillRect(-700, -500, W + 1400, H + 1000);
    const R = 166, cy = 250;
    const seat = (i) => {
      const a = -Math.PI / 2 + (i / ORB_SLOTS) * Math.PI * 2;
      return [MID + Math.cos(a) * R, cy + Math.sin(a) * R];
    };
    c.lineWidth = 2;
    for (const [r, a] of [[R + 46, 0.55], [R + 36, 0.25], [R - 50, 0.45], [R - 62, 0.2]]) {
      c.strokeStyle = `rgba(120, 200, 255, ${a})`;
      c.beginPath();
      c.arc(MID, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ease(since / 1));
      c.stroke();
    }
    c.save();
    c.translate(MID + 8, cy + 4);
    c.scale(2, 2);
    drawBadgeHero(c);
    c.restore();

    const landed = since > 2.6;
    for (let i = 0; i < ORB_SLOTS; i++) {
      const [x, y] = seat(i);
      disc(c, x, y, 30, 'rgba(14, 18, 36, 0.96)');
      c.strokeStyle = i === 0 ? orbColour('body') : i === 1 && (landed || chapter) ? '#ff9a50'
        : i === 2 && chapter && landed ? '#b88cff' : 'rgba(130, 160, 205, 0.55)';
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(x, y, 30, 0, Math.PI * 2);
      c.stroke();
    }
    const [ax, ay] = seat(0);
    glow(c, ax, ay, 54, '255, 214, 130', vault.opened() ? 0.6 : 0);
    glow(c, ax, ay, 54, '143, 227, 232', vault.opened() ? 0 : 0.6);
    disc(c, ax, ay, 15, orbColour('body'));
    disc(c, ax - 4, ay - 4, 6, orbColour('shine'));

    if (chapter) drawEmberOrb(c, ...seat(1), 16, time); // it is there already
    const [bx, by] = seat(1 + chapter);
    const flown = ease((since - 0.9) / 1.7);
    const where = (k) => [mix(MID, bx, k) - Math.sin(k * Math.PI) * 170, mix(cy - 130, by, k) + Math.sin(k * Math.PI) * 40];
    if (!landed) {
      for (let i = 10; i > 0 && flown > 0; i--) { // its tail of fire
        const [px, py] = where(clamp(flown - i * 0.022));
        disc(c, px, py, 16 - i, chapter ? `rgba(${150 + i * 6}, 110, 255, ${0.45 - i * 0.04})`
          : `rgba(255, ${120 + i * 6}, 50, ${0.45 - i * 0.04})`);
      }
      const [px, py] = where(flown);
      made(c, px, py, mix(30, 16, flown));
    } else {
      const after = since - 2.6;
      for (const [delay, reach] of [[0, 130], [0.18, 90]]) {
        const k = clamp((after - delay) / 0.8);
        if (k > 0 && k < 1) {
          c.strokeStyle = chapter ? `rgba(200, 165, 255, ${1 - k})` : `rgba(255, 190, 120, ${1 - k})`;
          c.lineWidth = 4 * (1 - k) + 1;
          c.beginPath();
          c.arc(bx, by, 30 + reach * k, 0, Math.PI * 2);
          c.stroke();
        }
      }
      for (let i = 0; i < 24; i++) {
        const k = clamp(after / 1.1), a = i * 2.4;
        if (k < 1) disc(c, bx + Math.cos(a) * k * (50 + (i % 5) * 18), by + Math.sin(a) * k * (50 + (i % 5) * 18), 2.5 * (1 - k), chapter ? '#d5bcff' : '#ffce90');
      }
      made(c, bx, by, 16 + 7 * clamp(1 - after * 2));
      words(c, t(chapter ? 'The Memory Orb' : 'The Ember Orb'), 488, 28, chapter ? '#d5bcff' : '#ffc98a', after * 2);
      words(c, t(chapter ? 'It takes its place beside the others, and waits.' : 'It takes its place beside your orb.'), 517, 18, '#cfe0ff', after * 1.5 - 0.4, true);
    }
  }

  // ---------- The room afterwards ----------
  // The house as it is walked through afterwards, the lamps lit and the runes
  // set. It is played as a level (main.js), which draws the hero and the arrows,
  // so only its scenery is drawn here, between the left and right edges of what
  // is on screen.
  function backdrop(c, seconds, left, right, top) {
    time = seconds;
    chapter = had3 ? 1 : 0;
    walls(c);
    belongings(c, (n) => (n <= chapter ? 1 : 0));
    lamps(c, () => 1);
    for (let i = 0; i < 10; i++) setRune(c, i);
    made(c, MID, BENCH_ORB + Math.sin(time * 1.6) * 3, 32);
    dust(c);
    corners(c, left, right);
    // On a phone the lamps sit close under the top: the name goes aside.
    if (document.body.classList.contains('touch')) {
      c.fillStyle = '#ffe3a3';
      c.font = '24px Georgia, serif';
      c.fillText(t('The Lamp House'), left + 40, top + 34);
    } else words(c, t('The Lamp House'), 24, 26, '#ffe3a3', 1);
  }

  // ---------- Running it ----------
  function enter(name) {
    phase = name;
    since = 0;
    heard = 0;
    const button = $('ceremony-go');
    button.hidden = true;
    button.textContent = t(name === 'ready' ? 'Enter the room' : name === 'wait' ? 'Set down your light' : 'Continue');
    button.className = ['wait', 'birth', 'ask', 'seat'].includes(name) ? 'low' : ''; // clear of the words
    $('ceremony-skip').textContent = t('Skip');
    $('ceremony-skip').hidden = true; // no skipping, for now
    if (name === 'enter') sound.play('hall');
    if (name === 'forge') sound.play('forge');
    if (name === 'birth') sound.play('birth');
    if (name === 'ask') sound.play('shimmer');
  }

  // Each phase moves on by itself, or waits for the player.
  function tick() {
    if (phase === 'enter' && since > 4.4) enter('runes');
    else if (phase === 'runes') {
      while (heard < 10 && since > heard * 0.38 + 0.8) sound.play('rune' + heard++);
      if (since > 5.5) enter('wait');
    } else if (phase === 'forge' && since > 5.8) enter('birth');
    else if (phase === 'ask' && since > 4.3 && !heard) {
      heard = 1;
      sound.play('page');
    }
    else if (phase === 'seat' && since > 2.6 && !heard) {
      heard = 1;
      sound.play('seated');
    }
    const ready = phase === 'ready' || (phase === 'wait' && since > 0.4) ||
      (phase === 'birth' && since > 3.6) || (phase === 'ask' && since > 6.4) || (phase === 'seat' && since > 3.6);
    if ($('ceremony-go').hidden && ready) $('ceremony-go').hidden = false;
  }

  function next() {
    if ($('ceremony-go').hidden) return;
    if (phase === 'ready') enter('enter');
    else if (phase === 'wait') {
      if (keeping) earn(); // the offering is made
      enter('forge');
    }
    else if (phase === 'birth') enter(chapter ? 'ask' : 'seat');
    else if (phase === 'ask') enter('seat');
    else if (phase === 'seat') close();
  }

  function frame(now) {
    if (!phase) return;
    const step = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    since += step;
    time += step;
    tick();
    if (!phase) return;
    const canvas = $('ceremony-canvas'), dpr = window.devicePixelRatio || 1;
    const wide = Math.round(canvas.clientWidth * dpr), tall = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== wide || canvas.height !== tall) { canvas.width = wide; canvas.height = tall; }
    const c = canvas.getContext('2d');
    const k = Math.min(wide / W, tall / H);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#04050c';
    c.fillRect(0, 0, wide, tall);
    c.setTransform(k, 0, 0, k, (wide - W * k) / 2, (tall - H * k) / 2);
    if (phase === 'seat') seating(c);
    else room(c);
    requestAnimationFrame(frame);
  }

  function close() {
    phase = null;
    $('ceremony').hidden = true;
    input.clear();
    const then = done;
    done = null;
    then?.();
  }

  function save() {
    try { localStorage.setItem(SAVE, JSON.stringify({ two: had, three: had3 })); } catch {}
  }
  function earn() {
    had = true;
    if (chapter) had3 = true;
    save();
  }

  // `keep` lets the offering earn the relic; without it the room is only being looked at.
  // `second` is the second chapter's, which forges the Memory Orb.
  function open({ then, keep = false, ready = false, second = false } = {}) {
    keeping = keep;
    chapter = second ? 1 : 0;
    done = then ?? null;
    const running = !!phase;
    $('ceremony').hidden = false;
    document.activeElement?.blur();
    enter(ready ? 'ready' : 'enter');
    last = performance.now();
    if (!running) requestAnimationFrame(frame);
  }

  $('ceremony-go').addEventListener('click', (e) => { e.currentTarget.blur(); next(); });
  $('ceremony-skip').addEventListener('click', (e) => { e.currentTarget.blur(); enter('seat'); });
  window.addEventListener('keydown', (e) => {
    if (!phase || e.repeat || !['Space', 'Enter', 'KeyE'].includes(e.code)) return;
    e.preventDefault();
    next();
  });
  // A look at the room without playing up to it: add ?ceremony to the address.
  const look = new URLSearchParams(location.search).get('ceremony'); // ?ceremony, or ?ceremony=2
  if (look !== null) window.addEventListener('load', () => open({ ready: true, second: look === '2' }));

  return {
    open,
    backdrop,
    get active() { return !!phase; },
    earned: () => had,
    remembers: () => had3,
    // For testing: the orbs without their offerings.
    unlock(second = false) {
      had = true;
      had3 ||= second;
      save();
    },
    forget() {
      had = had3 = false;
      try { localStorage.removeItem(SAVE); } catch {}
    },
    forgetMemory() {
      had3 = false;
      save();
    },
  };
})();
