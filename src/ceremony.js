// The Relic Room, entered on leaving the last level of chapter one. The ten
// runes gather over an old pedestal, the hero wakes it, and what it forges flies
// into the second seat of the relic circle. That happens once. After it the room
// stays, to be walked into: Level 10 lies to its left, Level 11 to its right.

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
    g.addColorStop(0, 'rgba(160, 230, 240, 0.45)');
    g.addColorStop(1, 'rgba(160, 230, 240, 0)');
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
  const BOWL = 318; // the top of the pedestal
  const RING_Y = 168, RING_R = 112; // where the runes gather
  const HEAVY_STORY = '“Some memories are heavy,” said the voice. “Carry this one gently.”';
  const $ = (id) => document.getElementById(id);

  let had = false;
  try { had = !!JSON.parse(localStorage.getItem(SAVE))?.two; } catch {}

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

  // ---------- The room ----------
  function hall(c, waken) {
    const back = c.createLinearGradient(0, 0, 0, FLOOR);
    back.addColorStop(0, '#05060f');
    back.addColorStop(1, '#141427');
    c.fillStyle = back;
    c.fillRect(-700, -500, W + 1400, FLOOR + 500);

    c.lineWidth = 2; // a great carved wheel on the far wall
    for (const [r, a] of [[232, 0.1], [196, 0.16], [150, 0.08]]) {
      c.strokeStyle = `rgba(150, 160, 210, ${a + 0.1 * waken})`;
      c.beginPath();
      c.arc(MID, RING_Y + 30, r, 0, Math.PI * 2);
      c.stroke();
    }
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2 + time * 0.02;
      path(c, [[MID + Math.cos(a) * 200, RING_Y + 30 + Math.sin(a) * 200], [MID + Math.cos(a) * (214 + (i % 3) * 5), RING_Y + 30 + Math.sin(a) * (214 + (i % 3) * 5)]], false);
      c.stroke();
    }

    for (const [x, w] of [[-150, 70], [70, 54], [236, 38], [686, 38], [836, 54], [1040, 70]]) { // pillars
      c.fillStyle = w > 50 ? '#1b1b30' : '#151527';
      c.fillRect(x, -500, w, FLOOR + 500);
      c.fillStyle = 'rgba(255, 255, 255, 0.05)';
      c.fillRect(x + 6, -500, 5, FLOOR + 500);
      c.fillStyle = '#23233b';
      c.fillRect(x - 8, FLOOR - 26, w + 16, 26);
      c.fillRect(x - 8, 62, w + 16, 14);
    }

    const shaft = c.createLinearGradient(0, -40, 0, FLOOR); // light from high above
    shaft.addColorStop(0, `rgba(170, 190, 255, ${0.16 + 0.12 * waken})`);
    shaft.addColorStop(1, 'rgba(170, 190, 255, 0.02)');
    c.fillStyle = shaft;
    path(c, [[MID - 40, -500], [MID + 40, -500], [MID + 150, FLOOR], [MID - 150, FLOOR]]);
    c.fill();

    const floor = c.createLinearGradient(0, FLOOR, 0, H);
    floor.addColorStop(0, '#2a2638');
    floor.addColorStop(1, '#0b0a12');
    c.fillStyle = floor;
    c.fillRect(-700, FLOOR, W + 1400, H - FLOOR + 500);
    c.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    for (let x = -640; x < W + 640; x += 92) {
      path(c, [[x, FLOOR], [x + (x - MID) * 0.25, H]], false);
      c.stroke();
    }
    c.fillStyle = 'rgba(190, 180, 230, 0.25)';
    c.fillRect(-700, FLOOR, W + 1400, 2);
  }

  function brazier(c, x, lit) {
    c.fillStyle = '#2d2a40';
    path(c, [[x - 6, FLOOR], [x - 3, FLOOR - 62], [x + 3, FLOOR - 62], [x + 6, FLOOR]]);
    c.fill();
    path(c, [[x - 18, FLOOR - 76], [x + 18, FLOOR - 76], [x + 9, FLOOR - 60], [x - 9, FLOOR - 60]]);
    c.fill();
    if (lit <= 0) return;
    glow(c, x, FLOOR - 92, 120, '255, 140, 60', 0.3 * lit);
    for (let i = 0; i < 3; i++) {
      const h = (26 - i * 6) * lit * (0.85 + 0.15 * Math.sin(time * 9 + i * 2 + x));
      const lean = Math.sin(time * 6 + i + x) * 4;
      c.fillStyle = ['#c8471e', '#f08a32', '#ffe0a0'][i];
      c.beginPath();
      c.moveTo(x - 13 + i * 4, FLOOR - 76);
      c.quadraticCurveTo(x - 6 + lean, FLOOR - 76 - h * 0.6, x + lean, FLOOR - 76 - h);
      c.quadraticCurveTo(x + 6 + lean, FLOOR - 76 - h * 0.6, x + 13 - i * 4, FLOOR - 76);
      c.fill();
    }
  }

  // The pedestal: stepped stone with a spiral cut round it. `molten` is how far
  // the fire has risen in the cuts, and spilt back down onto the floor.
  function pedestal(c, waken, molten) {
    const stone = c.createLinearGradient(MID - 70, 0, MID + 70, 0);
    stone.addColorStop(0, '#4a4260');
    stone.addColorStop(0.38, '#9088a8');
    stone.addColorStop(1, '#383148');
    c.fillStyle = stone;
    for (const [half, y, h] of [[96, FLOOR - 14, 14], [72, FLOOR - 28, 14]]) c.fillRect(MID - half, y, half * 2, h);
    path(c, [[MID - 50, FLOOR - 28], [MID - 34, BOWL + 22], [MID + 34, BOWL + 22], [MID + 50, FLOOR - 28]]);
    c.fill();
    path(c, [[MID - 64, BOWL], [MID + 64, BOWL], [MID + 40, BOWL + 22], [MID - 40, BOWL + 22]]);
    c.fill();
    c.fillStyle = 'rgba(225, 220, 255, 0.55)'; // light from above on every ledge
    for (const [half, y] of [[96, FLOOR - 14], [72, FLOOR - 28], [64, BOWL]]) c.fillRect(MID - half, y, half * 2, 2.5);
    c.fillStyle = '#17121f';
    c.fillRect(MID - 52, BOWL + 3, 104, 5); // the hollow of the bowl

    // The spiral: bands climbing round the shaft, and curls on the steps.
    const low = FLOOR - 30, high = BOWL + 24;
    const bands = () => {
      for (let i = 0; i < 5; i++) {
        const y = low - i * ((low - high) / 5);
        const half = mix(46, 33, (low - y) / (low - high));
        c.beginPath();
        c.moveTo(MID - half, y - 2);
        c.bezierCurveTo(MID - half * 0.3, y + 5, MID + half * 0.3, y - 12, MID + half, y - 17);
        c.stroke();
      }
      for (const side of [-1, 1]) {
        c.beginPath();
        for (let a = 0; a < Math.PI * 3.2; a += 0.25) {
          const r = 1.5 + a * 1.25;
          const x = MID + side * 78 + Math.cos(a) * r * side, y = FLOOR - 14 + Math.sin(a) * r * 0.45;
          if (a) c.lineTo(x, y); else c.moveTo(x, y);
        }
        c.stroke();
      }
    };
    c.lineCap = 'round';
    c.strokeStyle = '#100c18';
    c.lineWidth = 5;
    bands();
    c.strokeStyle = `rgba(255, 130, 60, ${0.25 * waken * (0.7 + 0.3 * Math.sin(time * 2.4))})`;
    c.lineWidth = 2;
    bands();
    if (molten > 0) {
      c.save();
      c.beginPath();
      const reach = mix(FLOOR, BOWL, ease(molten));
      c.rect(MID - 130, reach, 260, FLOOR + 6 - reach);
      c.clip();
      c.strokeStyle = 'rgba(255, 110, 30, 0.45)';
      c.lineWidth = 9;
      bands();
      c.strokeStyle = '#ffc060';
      c.lineWidth = 3;
      bands();
      c.restore();
    }

    const spill = ease((molten - 0.75) * 2.2); // it brims over
    if (spill > 0) {
      glow(c, MID, BOWL, 90, '255, 140, 50', 0.7 * spill);
      c.fillStyle = '#ffd68a';
      c.fillRect(MID - 56, BOWL - 2, 112, 4);
      for (const side of [-1, 1]) {
        const x = MID + side * 58;
        const end = mix(BOWL, FLOOR, clamp(spill * 1.4));
        for (const [width, colour] of [[9, 'rgba(255, 100, 30, 0.55)'], [3.5, '#ffd080']]) {
          c.strokeStyle = colour;
          c.lineWidth = width * (0.9 + 0.1 * Math.sin(time * 11 + side));
          c.beginPath();
          c.moveTo(x, BOWL);
          c.quadraticCurveTo(x + side * 16, BOWL + 22, x + side * 20, end);
          c.stroke();
        }
      }
      for (const [dx, len, bend] of [[-78, -150, 14], [78, 160, 9], [-40, -90, 26], [46, 100, 30]]) { // cracks in the floor
        const run = len * spill;
        for (const [width, colour] of [[6, 'rgba(255, 100, 30, 0.35)'], [2, '#ffb050']]) {
          c.strokeStyle = colour;
          c.lineWidth = width;
          path(c, [[MID + dx, FLOOR + 2], [MID + dx + run * 0.35, FLOOR + bend * 0.7], [MID + dx + run * 0.55, FLOOR + bend * 0.5], [MID + dx + run, FLOOR + bend * 1.6]], false);
          c.stroke();
        }
      }
      glow(c, MID, FLOOR, 220, '255, 120, 40', 0.28 * spill);
    }
  }

  function seatOfRune(i, turn) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2 + turn;
    return [MID + Math.cos(a) * RING_R, RING_Y + Math.sin(a) * RING_R, a];
  }

  function circleOfLight(c, k, turn, shrink = 1) {
    if (k <= 0) return;
    c.strokeStyle = `rgba(160, 205, 255, ${0.55 * k})`;
    c.lineWidth = 2;
    for (const r of [RING_R - 26, RING_R + 26]) {
      c.beginPath();
      c.arc(MID, RING_Y, r * shrink, turn, turn + Math.PI * 2 * k);
      c.stroke();
    }
    glow(c, MID, RING_Y, (RING_R + 60) * shrink, '110, 170, 255', 0.16 * k);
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
  function room(c) {
    const at = (name) => phase === name;
    const later = ['wait', 'forge', 'birth'].includes(phase);
    const waken = at('ready') ? 0 : at('enter') ? ease(since / 4) * 0.5 : at('runes') ? 0.5 + 0.5 * ease(since / 5) : 1;
    const molten = at('forge') ? clamp((since - 0.5) / 3.4) : at('birth') ? 1 : 0;

    c.save();
    const shake = at('forge') ? ease((since - 2) / 3) * 4 : at('birth') ? 5 * clamp(1 - since) : 0;
    c.translate(Math.sin(time * 61) * shake, Math.cos(time * 47) * shake);
    hall(c, waken);
    const lit = (from) => (later || at('runes') ? 1 : at('enter') ? ease((since - from) * 1.5) : 0);
    brazier(c, 190, lit(1.2));
    brazier(c, 770, lit(2.2));

    const gather = at('forge') ? ease((since - 3.9) / 1.6) : 0; // the runes sink in
    const turn = at('forge') ? since * since * 0.16 : at('wait') ? Math.sin(time * 0.4) * 0.08 : 0;
    const k = at('runes') ? ease((since - 4.3) / 1) : at('wait') ? 1 : at('forge') ? 1 - gather : 0;
    circleOfLight(c, k, turn, 1 - gather * 0.8);
    pedestal(c, waken, molten);

    const walk = at('ready') ? 0 : at('enter') ? ease(since / 3.6) : 1;
    const near = at('forge') ? ease(since / 0.8) : at('birth') ? 1 : 0;
    const x = mix(-60, 300, walk) + near * 66;
    const step = (at('enter') && since < 3.6) || (at('forge') && since < 0.8);
    drawFigure(c, x, FLOOR - (step ? Math.abs(Math.sin(time * 9)) * 4 : 0), { time, scale: 1.3, held: 'light', vx: step ? 200 : 0 });

    if (at('runes') || at('wait') || (at('forge') && gather < 1)) {
      for (let i = 0; i < 10; i++) {
        const t0 = at('runes') ? since - i * 0.38 : 9;
        if (t0 <= 0) continue;
        const flown = ease(t0 / 0.9);
        const [sx, sy] = seatOfRune(i, turn);
        let px = mix(x, sx, flown), py = mix(FLOOR - 70, sy, flown) - Math.sin(flown * Math.PI) * 70;
        px = mix(px, MID, gather);
        py = mix(py, BOWL, gather) + Math.sin(time * 2 + i) * 3 * (1 - gather);
        glow(c, px, py, 40, '150, 200, 255', 0.3 + 0.5 * clamp(1 - (t0 - 0.9) * 2) * (flown >= 1));
        drawRune(c, px, py, 17 * (1 - gather * 0.7), i);
      }
    }

    if (molten > 0.3) { // sparks rising off the fire
      for (let i = 0; i < 46; i++) {
        const p = (time * (0.25 + (i % 5) * 0.07) + i * 0.137) % 1;
        disc(c, MID + Math.sin(i * 2.7) * (20 + p * 120), BOWL + 20 - p * 260, 1 + (i % 3) * 0.6,
          `rgba(255, ${150 + (i % 4) * 25}, 80, ${Math.sin(p * Math.PI) * clamp(molten)})`);
      }
    }
    for (let i = 0; i < 30; i++) { // dust in the light
      const p = (time * 0.025 + i * 0.211) % 1;
      disc(c, MID + Math.sin(i * 1.9 + time * 0.2) * (30 + (i * 23) % 120), p * FLOOR, 1.2,
        `rgba(200, 215, 255, ${0.5 * Math.sin(p * Math.PI)})`);
    }

    if (at('birth')) {
      const rise = ease(since / 1.8);
      const y = mix(BOWL, 205, rise) + Math.sin(time * 1.6) * 5;
      for (let i = 0; i < 14; i++) { // rays from the newborn thing
        const a = (i / 14) * Math.PI * 2 + time * 0.2;
        c.fillStyle = `rgba(255, 190, 110, ${0.1 * rise})`;
        path(c, [[MID, y], [MID + Math.cos(a - 0.05) * 330, y + Math.sin(a - 0.05) * 330], [MID + Math.cos(a + 0.05) * 330, y + Math.sin(a + 0.05) * 330]]);
        c.fill();
      }
      drawEmberOrb(c, MID, y, mix(8, 30, rise), time);
    }
    c.restore();

    if (at('enter')) words(c, t('Ten memories have found their way home.'), 60, 26, '#ffe3a3', Math.min((since - 0.8) * 1.5, (4.4 - since) * 2), true);
    if (at('wait')) words(c, t('The old stone remembers them.'), 500, 22, '#cfe0ff', since * 1.5, true);
    if (at('birth')) {
      words(c, t('The Ember Orb'), 66, 40, '#ffc98a', (since - 1.4) * 1.5);
      words(c, t(HEAVY_STORY), 106, 21, '#f4ead2', (since - 2.4) * 1.2, true);
    }
    const flash = at('forge') ? clamp((since - 5.3) * 2) : at('birth') ? clamp(1 - since / 0.9) : 0;
    if (flash > 0) {
      c.fillStyle = `rgba(255, 236, 205, ${flash})`;
      c.fillRect(-700, -500, W + 1400, H + 1000);
    }
  }

  // The relic circle: the new orb flies to its seat beside the first.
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
      c.strokeStyle = i === 0 ? orbColour('body') : i === 1 && landed ? '#ff9a50' : 'rgba(130, 160, 205, 0.55)';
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

    const [bx, by] = seat(1);
    const flown = ease((since - 0.9) / 1.7);
    const where = (k) => [mix(MID, bx, k) - Math.sin(k * Math.PI) * 170, mix(cy - 130, by, k) + Math.sin(k * Math.PI) * 40];
    if (!landed) {
      for (let i = 10; i > 0 && flown > 0; i--) { // its tail of fire
        const [px, py] = where(clamp(flown - i * 0.022));
        disc(c, px, py, 16 - i, `rgba(255, ${120 + i * 6}, 50, ${0.45 - i * 0.04})`);
      }
      const [px, py] = where(flown);
      drawEmberOrb(c, px, py, mix(30, 16, flown), time);
    } else {
      const after = since - 2.6;
      for (const [delay, reach] of [[0, 130], [0.18, 90]]) {
        const k = clamp((after - delay) / 0.8);
        if (k > 0 && k < 1) {
          c.strokeStyle = `rgba(255, 190, 120, ${1 - k})`;
          c.lineWidth = 4 * (1 - k) + 1;
          c.beginPath();
          c.arc(bx, by, 30 + reach * k, 0, Math.PI * 2);
          c.stroke();
        }
      }
      for (let i = 0; i < 24; i++) {
        const k = clamp(after / 1.1), a = i * 2.4;
        if (k < 1) disc(c, bx + Math.cos(a) * k * (50 + (i % 5) * 18), by + Math.sin(a) * k * (50 + (i % 5) * 18), 2.5 * (1 - k), '#ffce90');
      }
      drawEmberOrb(c, bx, by, 16 + 7 * clamp(1 - after * 2), time);
      words(c, t('The Ember Orb'), 488, 28, '#ffc98a', after * 2);
      words(c, t('It takes its place beside your orb.'), 517, 18, '#cfe0ff', after * 1.5 - 0.4, true);
    }
  }

  // ---------- The room afterwards ----------
  // The room as it is walked through afterwards, the offering long made. It is
  // played as a level (main.js), so only its scenery is drawn here, between the
  // left and right edges of what is on screen.
  function wayOut(c, x, side, label) {
    const at = x + Math.sin(time * 4) * 6 * side, y = 300;
    c.fillStyle = '#ffe3a3';
    c.strokeStyle = '#111a2e';
    c.lineWidth = 4;
    c.lineJoin = 'round';
    path(c, [[at + 22 * side, y], [at - 2 * side, y - 22], [at - 2 * side, y - 9], [at - 22 * side, y - 9],
      [at - 22 * side, y + 9], [at - 2 * side, y + 9], [at - 2 * side, y + 22]]);
    c.stroke();
    c.fill();
    c.font = '18px Georgia, serif';
    c.textAlign = 'center';
    c.strokeText(label, x, y + 48);
    c.fillText(label, x, y + 48);
    c.textAlign = 'left';
  }

  function backdrop(c, seconds, left, right, top) {
    time = seconds;
    hall(c, 1);
    brazier(c, 190, 1);
    brazier(c, 770, 1);
    const turn = Math.sin(time * 0.4) * 0.08;
    circleOfLight(c, 1, turn);
    pedestal(c, 1, 1);
    for (let i = 0; i < 10; i++) {
      const [x, y] = seatOfRune(i, turn);
      const py = y + Math.sin(time * 2 + i) * 3;
      glow(c, x, py, 40, '150, 200, 255', 0.3);
      drawRune(c, x, py, 17, i);
    }
    for (let i = 0; i < 46; i++) { // sparks rising off the fire
      const p = (time * (0.25 + (i % 5) * 0.07) + i * 0.137) % 1;
      disc(c, MID + Math.sin(i * 2.7) * (20 + p * 120), BOWL + 20 - p * 260, 1 + (i % 3) * 0.6,
        `rgba(255, ${150 + (i % 4) * 25}, 80, ${Math.sin(p * Math.PI)})`);
    }
    for (let i = 0; i < 30; i++) { // dust in the light
      const p = (time * 0.025 + i * 0.211) % 1;
      disc(c, MID + Math.sin(i * 1.9 + time * 0.2) * (30 + (i * 23) % 120), p * FLOOR, 1.2,
        `rgba(200, 215, 255, ${0.5 * Math.sin(p * Math.PI)})`);
    }
    // The heart of the room: the Ember Orb, hanging in the middle of the circle.
    drawEmberOrb(c, MID, RING_Y + Math.sin(time * 1.6) * 4, 44, time);
    // On a phone the wheel sits close under the top: the name goes aside.
    if (document.body.classList.contains('touch')) {
      c.fillStyle = '#ffe3a3';
      c.font = '24px Georgia, serif';
      c.fillText(t('Relic Room'), left + 40, top + 34);
    } else words(c, t('Relic Room'), 30, 26, '#ffe3a3', 1);
    wayOut(c, left + 62, -1, t('Level {n}', { n: 10 }));
    wayOut(c, right - 62, 1, t('Level {n}', { n: 11 }));
  }

  // ---------- Running it ----------
  function enter(name) {
    phase = name;
    since = 0;
    heard = 0;
    const button = $('ceremony-go');
    button.hidden = true;
    button.textContent = t(name === 'ready' ? 'Enter the room' : name === 'wait' ? 'Touch the pedestal' : 'Continue');
    button.className = name === 'seat' ? 'low' : '';
    $('ceremony-skip').textContent = t('Skip');
    $('ceremony-skip').hidden = true; // no skipping, for now
    if (name === 'enter') sound.play('hall');
    if (name === 'forge') sound.play('forge');
    if (name === 'birth') sound.play('birth');
  }

  // Each phase moves on by itself, or waits for the player.
  function tick() {
    if (phase === 'enter' && since > 4.4) enter('runes');
    else if (phase === 'runes') {
      while (heard < 10 && since > heard * 0.38 + 0.8) sound.play('rune' + heard++);
      if (since > 5.5) enter('wait');
    } else if (phase === 'forge' && since > 5.8) enter('birth');
    else if (phase === 'seat' && since > 2.6 && !heard) {
      heard = 1;
      sound.play('seated');
    }
    const ready = phase === 'ready' || (phase === 'wait' && since > 0.4) ||
      (phase === 'birth' && since > 3.6) || (phase === 'seat' && since > 3.6);
    if ($('ceremony-go').hidden && ready) $('ceremony-go').hidden = false;
  }

  function next() {
    if ($('ceremony-go').hidden) return;
    if (phase === 'ready') enter('enter');
    else if (phase === 'wait') {
      if (keeping) earn(); // the offering is made
      enter('forge');
    }
    else if (phase === 'birth') enter('seat');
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

  function earn() {
    had = true;
    try { localStorage.setItem(SAVE, JSON.stringify({ two: true })); } catch {}
  }

  // `keep` lets the offering earn the relic; without it the room is only being looked at.
  function open({ then, keep = false, ready = false } = {}) {
    keeping = keep;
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
  if (new URLSearchParams(location.search).has('ceremony')) window.addEventListener('load', () => open({ ready: true }));

  return {
    open,
    backdrop,
    get active() { return !!phase; },
    earned: () => had,
    unlock: earn, // for testing: the Ember Orb without the offering
    forget() {
      had = false;
      try { localStorage.removeItem(SAVE); } catch {}
    },
  };
})();
