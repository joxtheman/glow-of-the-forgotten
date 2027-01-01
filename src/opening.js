// The way into chapter two: six shots and a title card, shown once, the first
// time Level 11 is played. A tap, a click or Space moves on. `?scene` shows it
// again without saving anything.
const opening = (() => {
  const SAVE = 'orbbound-opening';
  const W = 960, H = 540;
  const CARD = 6; // the title card comes after the shots
  const HOLD = [6, 5.5, 6, 6, 6, 6.5, 4.5]; // seconds before each moves on by itself
  const LINES = [
    'Some memories do not drift.',
    'They sink.',
    'Beneath the road, the city kept all it wrote.',
    'Here they learned their letters by your light.',
    'One of them always sat closest.',
    'Something has been reading in the dark.',
  ];
  const asked = new URLSearchParams(location.search);
  const $ = (id) => document.getElementById(id);

  let seen = asked.has('l11') || asked.has('orbs');
  try { seen ||= !!localStorage.getItem(SAVE); } catch {}
  if (asked.has('scene')) seen = false;

  let shown = false; // seen to its end once, so the menu offers it again
  try { shown = !!localStorage.getItem(SAVE); } catch {}
  let replaying = false;

  let shot = null, since = 0, time = 0, last = 0, noteAt = 0, note = 0, cued = false;

  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (v) => { const k = clamp(v); return k * k * (3 - 2 * k); };
  const mix = (a, b, k) => a + (b - a) * k;
  const noise = (n) => { const v = Math.sin(n * 91.7 + 13.1) * 4375.5; return v - Math.floor(v); };

  function disc(c, x, y, r, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function glow(c, x, y, r, rgb, alpha) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    disc(c, x, y, r, g);
  }
  function wash(c, top, bottom) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    c.fillStyle = g;
    c.fillRect(-20, -20, W + 40, H + 40);
  }
  function lightOrb(c, x, y, r) {
    glow(c, x, y, r * 6, '160, 230, 240', 0.45);
    disc(c, x, y, r, orbColour('body'));
  }
  function leaf(c, x, y, size, turn, alpha) {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.fillStyle = `rgba(220, 228, 205, ${alpha})`;
    c.fillRect(-size / 2, -size * 0.35, size * (0.4 + 0.6 * Math.abs(Math.cos(turn * 2))), size * 0.7);
    c.restore();
  }
  // ---------- What the places are made of ----------
  const rgba = (rgb, a) => `rgba(${rgb}, ${a})`;
  function fill(c, d, colour) {
    c.fillStyle = colour;
    c.fill(new Path2D(d));
  }
  function down(c, y0, y1, stops) {
    const g = c.createLinearGradient(0, y0, 0, y1);
    stops.forEach(([at, colour]) => g.addColorStop(at, colour));
    return g;
  }
  function across(c, x0, x1, stops) {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    stops.forEach(([at, colour]) => g.addColorStop(at, colour));
    return g;
  }
  function shade(c, strength, x = 480, y = 280, near = 220, far = 590) {
    const g = c.createRadialGradient(x, y, near, x, y, far);
    g.addColorStop(0, 'rgba(1, 7, 11, 0)');
    g.addColorStop(1, `rgba(1, 7, 11, ${strength})`);
    c.fillStyle = g;
    c.fillRect(-60, -60, W + 120, H + 120);
  }
  // Flagstones running away from the eye.
  function floor(c, top, near, far, line) {
    c.fillStyle = down(c, top, H, [[0, near], [1, far]]);
    c.fillRect(-60, top, W + 120, H - top + 60);
    c.strokeStyle = line;
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0, y = top, step = 20; y < H + 20; i++, y += step, step *= 1.45) { c.moveTo(-60, y); c.lineTo(W + 60, y); }
    for (let i = -8; i <= 8; i++) { c.moveTo(480 + i * 70, top); c.lineTo(480 + i * 210, H + 20); }
    c.stroke();
  }

  // A case full of books, painted once and then only placed.
  const cases = new Map();
  const CASE_W = 108, CASE_H = 440;
  function caseSprite(seed) {
    let sprite = cases.get(seed);
    if (sprite) return sprite;
    sprite = document.createElement('canvas');
    sprite.width = CASE_W * 2;
    sprite.height = CASE_H * 2;
    const c = sprite.getContext('2d');
    c.scale(2, 2);
    c.fillStyle = '#0c2226';
    c.fillRect(8, 8, 92, CASE_H - 8);
    const colours = ['#7a3b47', '#2f7670', '#8a7038', '#43527f', '#5d4a6e'];
    for (let base = 50; base < CASE_H; base += 39) {
      for (let at = 14, n = 0; at < 90; n++) {
        const w = 5 + noise(seed + n * 3 + base) * 7, tall = 20 + noise(seed + base + n) * 13;
        const lean = noise(seed + n + base * 2) > 0.88 ? 0.24 : 0;
        c.save();
        c.translate(at, base);
        c.rotate(lean);
        c.fillStyle = colours[Math.floor(noise(seed * 3 + n + base) * 5) % 5];
        c.fillRect(0, -tall, w - 1, tall);
        c.fillStyle = 'rgba(255, 224, 160, 0.45)';
        c.fillRect(1, -tall + 4, w - 3, 1.5);
        c.restore();
        at += w + (lean ? 6 : 0);
      }
      c.fillStyle = '#6e5630';
      c.fillRect(8, base, 92, 4);
    }
    c.fillStyle = '#1b3a40';
    c.fillRect(0, 0, CASE_W, 12);
    cases.set(seed, sprite);
    return sprite;
  }
  // Its top at (x, top), x its middle; cut off at `tall`.
  function bookcase(c, x, top, tall, seed, alpha = 1) {
    c.globalAlpha = alpha;
    c.drawImage(caseSprite(seed), 0, 0, CASE_W * 2, tall * 2, x - CASE_W / 2, top, CASE_W, tall);
    c.globalAlpha = 1;
  }

  function arch(c, x, base, w, h) {
    c.beginPath();
    c.moveTo(x - w / 2, base);
    c.lineTo(x - w / 2, base - h + w / 2);
    c.quadraticCurveTo(x - w / 2, base - h, x, base - h - w * 0.12);
    c.quadraticCurveTo(x + w / 2, base - h, x + w / 2, base - h + w / 2);
    c.lineTo(x + w / 2, base);
    c.closePath();
  }
  // A tall window on the sea: the drowned roofs, fish going by.
  function seaWindow(c, x, base, w, h) {
    arch(c, x, base, w, h);
    c.save();
    c.fillStyle = down(c, base - h, base, [[0, '#4fb3b0'], [0.45, '#14606a'], [1, '#062a33']]);
    c.fill();
    c.clip();
    glow(c, x - w * 0.13, base - h, w, '190, 255, 235', 0.4);
    c.fillStyle = 'rgba(3, 26, 32, 0.75)';
    for (let i = 0; i < 9; i++) {
      const bx = x - w * 0.6 + i * w * 0.147, bw = w * 0.12, tall = h * (0.1 + noise(x + i) * 0.26);
      c.fillRect(bx, base - tall, bw, tall);
      c.beginPath();
      c.moveTo(bx - 3, base - tall);
      c.lineTo(bx + bw / 2, base - tall - h * 0.075);
      c.lineTo(bx + bw + 3, base - tall);
      c.fill();
    }
    for (let i = 0; i < 5; i++) {
      const fx = x - w * 0.67 + ((time * (9 + i * 3) + noise(x + i * 7) * 300) % (w * 1.34));
      const fy = base - h * 0.84 + noise(i + x) * h * 0.48 + Math.sin(time + i) * 5;
      c.beginPath();
      c.ellipse(fx, fy, 9, 3.4, 0, 0, Math.PI * 2);
      c.moveTo(fx - 8, fy);
      c.lineTo(fx - 15, fy - 5);
      c.lineTo(fx - 15, fy + 5);
      c.fill();
    }
    c.restore();
    arch(c, x, base, w, h);
    c.strokeStyle = '#1b3a40';
    c.lineWidth = 12;
    c.stroke();
    c.strokeStyle = 'rgba(214, 178, 106, 0.55)';
    c.lineWidth = 2;
    c.stroke();
    c.strokeStyle = '#0d262c';
    c.lineWidth = 4;
    c.beginPath();
    for (const dx of [-w / 6, w / 6]) { c.moveTo(x + dx, base - h - 2); c.lineTo(x + dx, base); }
    for (const k of [0.69, 0.35]) { c.moveTo(x - w / 2, base - h * k); c.lineTo(x + w / 2, base - h * k); }
    c.stroke();
  }
  // Light falling through water, slowly swinging.
  function beams(c, xs, top, foot, alpha = 0.17) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    xs.forEach((x, i) => {
      const sway = Math.sin(time * 0.5 + i * 2) * 26;
      c.fillStyle = down(c, top, foot, [[0, `rgba(120, 220, 205, ${alpha})`], [1, 'rgba(120, 220, 205, 0)']]);
      c.beginPath();
      c.moveTo(x - 40, top);
      c.lineTo(x + 40, top);
      c.lineTo(x + 170 + sway, foot);
      c.lineTo(x + sway - 10, foot);
      c.fill();
    });
    c.restore();
  }
  function pages(c, count, alpha, size = 9) {
    for (let i = 0; i < count; i++) {
      leaf(c, (noise(i) * W + time * 8) % W, (noise(i + 8) * H + time * 12) % H, size, time * 0.5 + i, alpha);
    }
  }
  function sparks(c, count, x, y, wide, high, alpha) {
    for (let i = 0; i < count; i++) {
      const p = (time * (0.2 + noise(i) * 0.25) + noise(i + 2)) % 1;
      disc(c, x + (noise(i + 4) - 0.5) * wide + Math.sin(time + i) * 8, y - p * high, 2.2 * (1 - p), `rgba(255, ${150 + Math.floor(noise(i) * 80)}, 80, ${(1 - p) * alpha})`);
    }
  }

  // A child as the city remembers one: light in a child's shape, bent to a page.
  // The body goes behind the desk; the arm and the head lean over it.
  function child(c, x, y, s, seed, wake, front) {
    if (wake <= 0.01) return;
    const bob = Math.sin(time * 1.4 + seed) * 1.1, girlish = seed % 2;
    c.save();
    c.translate(x, y);
    c.scale(s * 1.12, s * 1.12);
    c.globalAlpha = wake;
    const body = down(c, -84, 4, [[0, 'rgba(232, 251, 255, 0.97)'], [0.55, 'rgba(150, 214, 250, 0.88)'], [1, 'rgba(110, 180, 240, 0.1)']]);
    c.lineCap = c.lineJoin = 'round';
    if (!front) {
      glow(c, 6, -40, 60, '130, 215, 255', 0.3);
      fill(c, girlish ? 'M -6 -50 C -17 -44 -19 -24 -24 0 L 14 0 C 13 -18 14 -38 9 -48 C 5 -53 -1 -53 -6 -50 Z'
        : 'M -6 -50 C -15 -44 -17 -24 -16 -2 L 12 -2 C 12 -20 14 -38 9 -48 C 5 -53 -1 -53 -6 -50 Z', body);
      c.restore();
      return;
    }
    c.strokeStyle = 'rgba(190, 232, 255, 0.97)';
    c.lineWidth = 5.5;
    c.beginPath();
    c.moveTo(0, -45);
    c.quadraticCurveTo(4, -30, 24 + Math.sin(time * 1.1 + seed) * 2.5, -35);
    c.stroke();
    c.translate(7, -59 + bob); // the head, low over the page
    c.rotate(0.3);
    const skin = 'rgba(178, 226, 253, 0.97)';
    fill(c, 'M -5 6 L 4 8 L 2 14 L -6 12 Z', skin);
    disc(c, 0, -2, 11.5, skin);
    fill(c, girlish ? 'M 12 -6 C 10 -19 -13 -20 -13 -2 C -13 8 -17 14 -23 16 C -12 18 -5 12 -5 3 C -3 -7 4 -8 12 -6 Z'
      : 'M 12 -6 C 11 -19 -12 -20 -13 -2 C -13 3 -11 7 -8 8 C -8 -1 -5 -5 0 -6 C 3 -9 6 -5 12 -6 Z', 'rgba(245, 253, 255, 0.98)');
    c.fillStyle = 'rgba(25, 75, 120, 0.8)';
    c.beginPath();
    c.ellipse(6.5, 0, 1.3, 1.9, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  // A school desk with its open book; `lit` is how much light falls on the page.
  function desk(c, x, y, s, lit) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.fillStyle = '#2a1d14';
    for (const dx of [-42, 36]) c.fillRect(dx, -28, 7, 34);
    fill(c, 'M -50 -36 L 52 -36 L 58 -27 L -56 -27 Z', down(c, -36, -27, [[0, '#8a6238'], [1, '#553a22']]));
    c.fillStyle = '#3a2718';
    c.fillRect(-56, -27, 114, 4);
    fill(c, 'M 8 -38 Q 20 -45 30 -38 Q 40 -45 52 -38 L 50 -32 Q 40 -38 30 -32 Q 20 -38 10 -32 Z', `rgba(246, 240, 214, ${0.55 + 0.45 * lit})`);
    c.strokeStyle = 'rgba(70, 70, 90, 0.6)';
    c.lineWidth = 0.8;
    c.beginPath();
    for (const dx of [14, 36]) for (const dy of [-39, -36]) { c.moveTo(dx, dy); c.lineTo(dx + 10, dy - 0.5); }
    c.stroke();
    if (lit) glow(c, 30, -40, 34, '200, 240, 255', 0.4 * lit);
    c.restore();
  }

  // ---------- The shots ----------
  // 1: on the road outside the Lamp House the new orb drags the hand down.
  function doorstep(c) {
    const crack = ease((since - 2.4) / 2.6), pull = ease((since - 0.6) / 3.5);
    wash(c, '#070a1c', '#222a52');
    for (let i = 0; i < 60; i++) {
      disc(c, noise(i + 31) * W, noise(i + 57) * 250, 0.6 + noise(i) * 1.1, `rgba(210, 225, 255, ${0.25 + 0.4 * Math.abs(Math.sin(time * 1.3 + i))})`);
    }
    for (let i = 0; i < 12; i++) { // the sleeping town behind
      const x = -40 + i * 92, tall = 120 + noise(i + 5) * 110;
      fill(c, `M ${x} 440 L ${x} ${440 - tall} L ${x + 46} ${400 - tall} L ${x + 92} ${440 - tall} L ${x + 92} 440 Z`, '#121833');
    }
    // The house they have just left, its lamps still burning.
    c.fillStyle = across(c, 560, 890, [[0, '#333a5e'], [0.5, '#434a72'], [1, '#262c4c']]);
    c.fillRect(580, 196, 290, 244);
    c.strokeStyle = 'rgba(10, 12, 28, 0.5)';
    c.lineWidth = 2;
    for (let row = 0, y = 222; y < 440; row++, y += 28) {
      c.beginPath();
      c.moveTo(580, y);
      c.lineTo(870, y);
      for (let x = 600 + (row % 2) * 24; x < 870; x += 48) { c.moveTo(x, y - 28); c.lineTo(x, y); }
      c.stroke();
    }
    fill(c, 'M 556 204 L 725 92 L 894 204 L 878 214 L 725 114 L 572 214 Z', '#6a3f48');
    fill(c, 'M 580 206 L 725 112 L 870 206 Z', '#2c3356');
    fill(c, 'M 800 150 L 800 100 L 828 100 L 828 168 Z', '#3a4066');
    for (let i = 0; i < 4; i++) { // smoke
      const p = (time * 0.12 + i / 4) % 1;
      disc(c, 814 + Math.sin(p * 5 + i) * 14, 94 - p * 80, 7 + p * 16, `rgba(150, 160, 200, ${0.22 * (1 - p)})`);
    }
    glow(c, 662, 304, 190, '255, 190, 100', 0.42);
    fill(c, 'M 610 372 L 610 284 Q 610 244 662 244 Q 714 244 714 284 L 714 372 Z', down(c, 244, 372, [[0, '#ffd98e'], [1, '#d98c40']]));
    // Seen through it: a long coat and a very short one, with a little scarf.
    fill(c, 'M 632 284 Q 642 276 652 284 L 660 346 L 624 346 Z', '#6b3c34');
    fill(c, 'M 676 312 Q 683 306 690 312 L 697 346 L 669 346 Z', '#3f5a72');
    fill(c, 'M 677 312 L 691 312 L 690 318 L 682 318 L 682 332 L 677 332 Z', '#b0495a');
    for (const x of [642, 683]) disc(c, x, x === 642 ? 278 : 308, 2.4, '#3a2418');
    c.strokeStyle = '#4a2f26';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(662, 244);
    c.lineTo(662, 372);
    c.moveTo(610, 372);
    c.lineTo(610, 284);
    c.quadraticCurveTo(610, 244, 662, 244);
    c.quadraticCurveTo(714, 244, 714, 284);
    c.lineTo(714, 372);
    c.stroke();
    fill(c, 'M 598 372 L 726 372 L 722 382 L 602 382 Z', '#5a6294');
    // The door, left ajar behind them.
    fill(c, 'M 758 440 L 758 328 Q 758 296 792 296 Q 826 296 826 328 L 826 440 Z', '#ffcf82');
    fill(c, 'M 758 440 L 758 328 Q 758 298 786 297 L 810 306 L 810 434 Z', '#5a3a2c');
    disc(c, 801, 372, 3.5, '#e0bd74');
    glow(c, 818, 420, 90, '255, 190, 100', 0.3);
    fill(c, 'M 810 440 L 826 440 L 870 486 L 772 486 Z', 'rgba(255, 196, 110, 0.16)');
    fill(c, 'M 783 268 L 801 268 L 797 290 L 787 290 Z', '#ffe2a0');
    fill(c, 'M 779 268 L 805 268 L 792 258 Z', '#20263f');
    glow(c, 792, 279, 46, '255, 200, 110', 0.55);
    // A street lamp nobody has lit.
    c.fillStyle = '#161b34';
    c.fillRect(148, 236, 7, 204);
    fill(c, 'M 136 214 L 167 214 L 161 240 L 142 240 Z', '#2c3354');
    fill(c, 'M 132 214 L 171 214 L 151 198 Z', '#161b34');
    // Cobbles.
    c.fillStyle = down(c, 440, H, [[0, '#3a4270'], [1, '#141830']]);
    c.fillRect(-60, 440, W + 120, H - 380);
    for (let row = 0; row < 6; row++) {
      for (let i = -2; i < 24; i++) {
        const x = i * 46 + (row % 2) * 23 + noise(i + row * 13) * 6;
        c.fillStyle = `rgba(150, 165, 220, ${0.1 + noise(i * 3 + row) * 0.1})`;
        c.beginPath();
        c.ellipse(x, 450 + row * 18, 19, 6.5 + row, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
    // The road gives.
    glow(c, 480, 450, 230, '255, 120, 45', 0.5 * crack);
    c.lineCap = c.lineJoin = 'round';
    for (const [width, colour] of [[11, `rgba(255, 110, 40, ${0.28 * crack})`], [4, '#ff9a50'], [1.4, '#fff0c0']]) {
      if (!crack) break;
      c.strokeStyle = colour;
      c.lineWidth = width;
      for (const [dx, dy, len] of [[-1, 0.3, 230], [1, 0.25, 250], [-0.5, 0.9, 150], [0.6, 0.8, 170], [-0.8, 0.7, 120]]) {
        c.beginPath();
        c.moveTo(480, 442);
        for (let i = 1; i <= 5; i++) {
          const k = (i / 5) * crack;
          c.lineTo(480 + dx * len * k + (noise(i + len) - 0.5) * 20, 442 + dy * len * k * 0.45 + noise(i * 3 + len) * 9);
        }
        c.stroke();
      }
    }
    sparks(c, 40, 480, 446, 340, 170, crack);
    for (let i = 0; i < 18; i++) { // stones of the road, jumping
      const p = (time * (0.9 + noise(i)) + noise(i + 3)) % 1;
      c.fillStyle = `rgba(120, 134, 180, ${0.9 * crack * (1 - p)})`;
      c.fillRect(250 + noise(i + 7) * 460, 446 - Math.sin(p * Math.PI) * (10 + noise(i) * 30), 5, 4);
    }
    drawFigure(c, 440 + pull * 8, 440, { time, scale: 1.7, turn: pull * 0.3, drop: pull * 9 });
    shade(c, 0.75);
  }

  // 2: the fall, and the light orb slipping away upward.
  function fall(c) {
    wash(c, '#141a3a', '#04262e');
    // The walls of the old city rushing up on either side.
    for (const [side, speed, tone, reach] of [[0, 190, '#111b33', 250], [1, 190, '#111b33', 250], [0, 330, '#1d2a4a', 140], [1, 330, '#1d2a4a', 140]]) {
      const rise = (time * speed) % 54, turned = Math.floor((time * speed) / 54);
      for (let row = -1; row < 12; row++) {
        const n = row + turned, y = row * 54 - rise;
        const out = reach * (0.55 + noise(n * 3 + side + speed) * 0.45);
        const x = side ? W - out : 0;
        c.fillStyle = tone;
        c.fillRect(x, y, out, 50);
        c.fillStyle = 'rgba(150, 190, 230, 0.14)';
        c.fillRect(x, y, out, 3);
        c.fillStyle = 'rgba(2, 6, 14, 0.4)';
        for (let at = 40 + noise(n) * 50; at < out; at += 90) c.fillRect(x + at, y + 3, 4, 47);
        if (noise(n + speed + side) > 0.86) { // a window that once was lit
          arch(c, side ? x + 46 : out - 46, y + 46, 26, 34);
          c.fillStyle = '#05101c';
          c.fill();
        }
      }
    }
    const away = ease(since / 4.5);
    glow(c, 500, -30, 240 * (1 - away * 0.6), '170, 200, 255', 0.5);
    fill(c, `M ${430 + away * 40} -20 L ${470 + away * 20} ${34 - away * 30} L 505 ${14 - away * 14} L ${548 - away * 20} ${40 - away * 36} L ${585 - away * 40} -20 Z`, `rgba(215, 232, 255, ${0.75 - away * 0.4})`);
    c.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const x = noise(i) * W;
      const y = H - ((time * (420 + noise(i + 3) * 400) + noise(i + 5) * 900) % (H + 160));
      c.strokeStyle = `rgba(180, 220, 230, ${0.08 + noise(i + 9) * 0.14})`;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x, y + 40 + noise(i + 1) * 60);
      c.stroke();
    }
    for (let i = 0; i < 11; i++) { // pieces of the floor
      const x = 210 + noise(i + 20) * 540, y = H - ((time * (150 + noise(i) * 120) + i * 131) % (H + 100));
      const r = 9 + noise(i + 2) * 15;
      c.save();
      c.translate(x, y);
      c.rotate(time * (noise(i) - 0.5) * 3);
      fill(c, `M ${-r} ${-r * 0.4} L ${-r * 0.2} ${-r * 0.8} L ${r} ${-r * 0.3} L ${r * 0.7} ${r * 0.6} L ${-r * 0.6} ${r * 0.7} Z`, '#2b3456');
      fill(c, `M ${-r} ${-r * 0.4} L ${-r * 0.2} ${-r * 0.8} L ${r} ${-r * 0.3} L 0 ${-r * 0.1} Z`, '#48558a');
      c.strokeStyle = 'rgba(255, 150, 80, 0.7)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(-r * 0.6, r * 0.7);
      c.lineTo(r * 0.7, r * 0.6);
      c.stroke();
      c.restore();
    }
    for (let i = 8; i > 0; i--) disc(c, 500 + away * 150 - i * away * 7, mix(300, 40, away) + i * away * 16, 9 - i * 0.8, `rgba(160, 230, 240, ${0.3 - i * 0.03})`);
    lightOrb(c, 500 + away * 150, mix(300, 40, away), mix(10, 4, away));
    const y = mix(270, 330, ease(since / 5.5)) + Math.sin(time * 3) * 5;
    glow(c, 440, y, 170, '255, 140, 60', 0.2);
    sparks(c, 16, 440, y - 10, 60, 150, 0.8);
    drawFigure(c, 440, y + 40, { time, scale: 1.9, turn: 0.5 + Math.sin(time * 1.3) * 0.25, vy: 420, grounded: false });
    shade(c, 0.7);
  }

  // 3: only ember light, and shelves taller than houses sliding past.
  function shelves(c) {
    wash(c, '#03141a', '#05262f');
    const drop = since * 90;
    seaWindow(c, 480, 620 - (drop * 0.35) % 200, 200, 460);
    beams(c, [480], 0, H, 0.12);
    // Far cases, slow and dim; near ones quicker, lit by what you carry.
    for (const [xs, speed, alpha] of [[[190, 300, 660, 770], 0.55, 0.45], [[20, 122, 838, 940], 1.2, 1]]) {
      xs.forEach((x, i) => {
        const offset = (drop * speed + noise(x) * 440) % 440;
        for (let k = 0; k < 3; k++) bookcase(c, x, k * 440 - offset, CASE_H, (i + k * 3) % 7, alpha);
        const gallery = ((noise(x + 3) * 700 - drop * speed) % 700 + 700) % 700 - 80; // a walkway going by
        c.globalAlpha = alpha;
        c.fillStyle = '#4a3a22';
        c.fillRect(x - 60, gallery, 120, 9);
        c.fillStyle = 'rgba(214, 178, 106, 0.55)';
        c.fillRect(x - 60, gallery - 30, 120, 3);
        for (let at = -56; at <= 56; at += 16) c.fillRect(x + at, gallery - 30, 2.5, 30);
        c.globalAlpha = 1;
      });
    }
    glow(c, 470, 280, 280, '255, 140, 60', 0.26);
    for (let i = 0; i < 26; i++) {
      const y = H + 40 - ((time * (70 + noise(i) * 90) + noise(i + 4) * 700) % (H + 90));
      leaf(c, noise(i + 2) * W, y, 12 + noise(i + 6) * 14, time * (0.6 + noise(i)) + i, 0.45);
    }
    sparks(c, 14, 470, 300, 50, 160, 0.8);
    drawFigure(c, 470, 302 + Math.sin(time * 2) * 6, { time, scale: 1.7, turn: 0.2, vy: 120, grounded: false });
    shade(c, 0.9, 480, 270, 140, 560);
  }

  // 4: the reading room. You walk among the desks, and as your light reaches
  // each one, the child who sat there is remembered.
  function benches(c) {
    wash(c, '#04141b', '#0a2b31');
    for (const [x, seed] of [[30, 0], [320, 1], [640, 2], [930, 3]]) bookcase(c, x, 32, 286, seed);
    for (const x of [175, 480, 785]) seaWindow(c, x, 318, 150, 270);
    beams(c, [175, 480, 785], 80, 510);
    floor(c, 318, '#123238', '#081b20', 'rgba(160, 220, 215, 0.1)');
    const walk = 70 + since * 100;
    const wake = (x) => ease((walk - x + 170) / 140);
    let seed = 1;
    for (const [y, s, xs] of [[356, 0.62, [130, 265, 400, 560, 695, 830]], [414, 0.9, [90, 290, 500, 720, 900]], [500, 1.22, [200, 520, 830]]]) {
      if (y === 500) { // you pass between the rows
        glow(c, walk + 34, 420, 150, '255, 150, 70', 0.28);
        drawFigure(c, walk, 446, { time, scale: 1.55, vx: 120 });
      }
      for (const x of xs) {
        const lit = wake(x);
        seed++;
        child(c, x - 32 * s, y, s, seed, lit, false);
        desk(c, x, y, s, lit);
        child(c, x - 32 * s, y, s, seed, lit, true);
        if (s > 0.8 && lit > 0.5) for (let i = 0; i < 3; i++) { // letters rising off the page
          const up = (time * 0.35 + noise(seed + i) + i / 3) % 1;
          c.save();
          c.globalAlpha = Math.sin(up * Math.PI) * lit;
          c.fillStyle = '#dff6ff';
          c.font = `${13 * s}px Georgia, serif`;
          c.fillText('abeimos'[(seed + i * 3) % 7], x + (18 + i * 12) * s + Math.sin(up * 6 + i) * 6, y - (44 + up * 70) * s);
          c.restore();
        }
      }
    }
    pages(c, 16, 0.22);
    shade(c, 0.82);
  }

  // 5: one desk, closest to the great lamp, and who sat at it.
  function closest(c) {
    const near = ease(since / 5), lit = ease((since - 1.2) / 2), there = ease((since - 2) / 2);
    wash(c, '#03151b', '#092a2e');
    c.save();
    c.translate(480, 300);
    c.scale(1 + near * 0.18, 1 + near * 0.18);
    c.translate(-480, -300);
    for (const [x, seed] of [[50, 4], [165, 5], [795, 6], [910, 0]]) bookcase(c, x, 0, 330, seed);
    for (const x of [305, 655]) seaWindow(c, x, 330, 130, 290);
    seaWindow(c, 480, 330, 180, 320);
    beams(c, [305, 655], 60, 500, 0.12);
    floor(c, 330, '#123238', '#071a1f', 'rgba(160, 220, 215, 0.1)');
    for (const [x, y, s] of [[170, 372, 0.7], [790, 372, 0.7], [90, 440, 1], [870, 440, 1]]) desk(c, x, y, s, 0);
    // The great lamp, and its light coming on.
    c.fillStyle = `rgba(255, 214, 130, ${0.14 * lit})`;
    c.beginPath();
    c.moveTo(452, 160);
    c.lineTo(508, 160);
    c.lineTo(660, 460);
    c.lineTo(300, 460);
    c.fill();
    c.strokeStyle = '#b08a48';
    c.lineWidth = 2.5;
    for (let y = -20; y < 112; y += 13) { c.beginPath(); c.ellipse(480, y, 4, 8, 0, 0, Math.PI * 2); c.stroke(); }
    disc(c, 480, 164, 13, `rgba(255, 242, 196, ${0.25 + 0.75 * lit})`);
    fill(c, 'M 418 162 Q 424 112 480 106 Q 536 112 542 162 Q 480 148 418 162 Z', down(c, 106, 162, [[0, '#3f8a70'], [1, '#1f4c40']]));
    c.fillStyle = '#d9b46a';
    c.fillRect(470, 100, 20, 9);
    c.strokeStyle = '#d9b46a';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(418, 162);
    c.quadraticCurveTo(480, 148, 542, 162);
    c.stroke();
    glow(c, 480, 170, 150, '255, 214, 130', 0.45 * lit);
    glow(c, 480, 430, 170, '255, 214, 130', 0.2 * lit);
    // The little girl of light, at her place.
    c.save();
    c.beginPath();
    c.rect(300, 180, 320, 210);
    c.clip();
    c.translate(455, 480);
    c.scale(2.3, 2.3);
    waking.girl(c, 0, 0, there, time, 1);
    c.restore();
    desk(c, 480, 456, 1.9, lit);
    c.save(); // a slip of paper left on it, a child's first letters, some backwards
    c.translate(446, 388);
    c.rotate(-0.06);
    c.fillStyle = '#eee4c2';
    c.fillRect(-30, -8, 60, 15);
    c.fillStyle = '#3a3a58';
    c.font = 'italic 14px Georgia, serif';
    c.textAlign = 'center';
    const name = [...(t('Glim?') === 'Glim?' ? 'Glim' : 'Sjajko')];
    const gap = name.length > 4 ? 9 : 12; // the longer name writes closer
    name.forEach((letter, i) => {
      c.save();
      c.translate((i - (name.length - 1) / 2) * gap, 4);
      c.scale(i === 0 || i === 3 ? -1 : 1, 1); // some of them backwards
      c.fillText(letter, 0, 0);
      c.restore();
    });
    c.restore();
    c.restore();
    sparks(c, 14, 480, 300, 200, 130, 0.35 * lit);
    pages(c, 12, 0.18);
    shade(c, 0.85);
  }

  // 6: landed, and something far off opens its eyes.
  function eyes(c) {
    wash(c, '#020d11', '#062026');
    seaWindow(c, 700, 440, 190, 350);
    beams(c, [700], 90, 520, 0.1);
    for (const [x, top, seed, lean] of [[40, 90, 1, 0], [145, 130, 2, 0], [380, 200, 3, -0.12], [500, 150, 4, 0.05], [880, 110, 5, 0], [975, 90, 6, 0]]) {
      c.save();
      c.translate(x, 440);
      c.rotate(lean);
      bookcase(c, 0, top - 440, 440 - top, seed, 0.7);
      c.restore();
    }
    floor(c, 440, '#0e3036', '#041216', 'rgba(140, 220, 215, 0.12)');
    const colours = ['#7a3b47', '#2f7670', '#8a7038', '#43527f', '#5d4a6e'];
    for (let i = 0; i < 46; i++) { // books lying where they fell
      const x = (i % 3 === 0 ? 40 : i % 3 === 1 ? 420 : 860) + (noise(i + 1) - 0.5) * 170;
      c.save();
      c.translate(x, 442 - noise(i + 5) * 16 * (1 - Math.abs(noise(i + 1) - 0.5) * 2));
      c.rotate((noise(i + 9) - 0.5) * 0.9);
      c.fillStyle = colours[i % 5];
      c.fillRect(-13, -4, 26, 8);
      c.fillStyle = 'rgba(235, 228, 200, 0.6)';
      c.fillRect(-11, 1, 22, 2);
      c.restore();
    }
    c.strokeStyle = 'rgba(150, 230, 225, 0.22)'; // still water on the floor
    c.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) {
      const p = (time * 0.25 + i / 9) % 1;
      c.globalAlpha = 1 - p;
      c.beginPath();
      c.ellipse(120 + noise(i) * 700, 455 + noise(i + 4) * 30, 8 + p * 46, 2 + p * 9, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.globalAlpha = 1;
    const dust = clamp(since / 1.2);
    for (let i = 0; i < 14; i++) {
      if (dust < 1) disc(c, 260 + (i - 7) * 14 * (0.3 + dust), 436 - Math.sin(dust * 2.6) * noise(i) * 34, 4 * (1 - dust), 'rgba(160, 190, 180, 0.6)');
    }
    glow(c, 260, 410, 170, '255, 140, 60', 0.26);
    drawFigure(c, 250, 440, { time, scale: 1.7 });
    // What has been reading: a heap of dark and paper that draws itself up.
    const stir = ease((since - 1.4) / 2.5);
    c.save();
    c.translate(700, 444);
    c.scale(1.35, 1.35);
    c.translate(-700, -444);
    glow(c, 700, 410, 130, '40, 10, 70', 0.7);
    for (const [grow, colour] of [[1.18, 'rgba(34, 18, 62, 0.55)'], [1, '#12082a'], [0.7, '#07030f']]) {
      c.fillStyle = colour;
      for (let i = 0; i < 9; i++) {
        const tall = (16 + noise(i + 2) * 52 + (4 - Math.abs(i - 4)) * 9) * stir * grow + 10;
        c.beginPath();
        c.ellipse(700 + (i - 4) * 25, 442, (22 + noise(i) * 20) * grow, tall + Math.sin(time * 2 + i) * 4 * stir, Math.sin(time + i) * 0.08, Math.PI, Math.PI * 2);
        c.fill();
      }
    }
    for (let i = 0; i < 9; i++) { // pages that cling to it
      const a = noise(i + 30) * Math.PI;
      leaf(c, 700 - Math.cos(a) * (40 + noise(i) * 70), 438 - Math.sin(a) * (20 + noise(i + 2) * 66) * stir, 11, noise(i) * 6 + Math.sin(time + i) * 0.2, 0.3 * stir);
    }
    c.strokeStyle = 'rgba(18, 8, 42, 0.9)';
    c.lineCap = 'round';
    for (let i = 0; i < 4; i++) { // ink creeping along the floor
      c.lineWidth = 7 - i;
      c.beginPath();
      c.moveTo(620 + i * 12, 442);
      c.quadraticCurveTo(560 - i * 30, 450 + i * 7, 620 - (90 + i * 45) * stir, 446 + i * 9 + Math.sin(time * 2 + i) * 3);
      c.stroke();
    }
    const open = ease((since - 3.2) / 0.35) * (since > 5 && since < 5.15 ? 0.1 : 1);
    for (const x of [680, 722]) {
      glow(c, x, 378, 34, '200, 220, 255', 0.5 * open);
      c.fillStyle = '#d9e8ff';
      c.beginPath();
      c.ellipse(x, 378, 8, 10 * open + 0.01, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    const turn = clamp((since - 4) / 0.8);
    if (turn > 0 && turn < 1) leaf(c, 630 - turn * 50, 420 - Math.sin(turn * Math.PI) * 30, 26, turn * 3.1, 0.7);
    pages(c, 10, 0.18);
    shade(c, 0.85);
  }

  function card(c) {
    wash(c, '#03141a', '#0a3236');
    c.save();
    c.globalAlpha = 0.4;
    for (const [x, seed] of [[40, 1], [150, 2], [810, 3], [920, 4]]) bookcase(c, x, 60, 440, seed, 0.4);
    seaWindow(c, 480, 470, 340, 420);
    c.restore();
    beams(c, [430, 530], 40, H, 0.14);
    shade(c, 0.9, 480, 270, 130, 540);
    for (let i = 0; i < 22; i++) {
      leaf(c, noise(i) * W, H + 20 - ((time * (18 + noise(i + 3) * 26) + noise(i + 5) * 600) % (H + 50)), 12, time * 0.4 + i, 0.2);
    }
    const k = ease(since / 1.1);
    glow(c, 480, 270, 320, '201, 162, 92', 0.14 * k);
    c.fillStyle = across(c, 260, 700, [[0, rgba('217, 169, 90', 0)], [0.5, rgba('217, 169, 90', k)], [1, rgba('217, 169, 90', 0)]]);
    c.fillRect(480 - 220 * k, 296, 440 * k, 2);
    fill(c, 'M 480 289 L 488 297 L 480 305 L 472 297 Z', `rgba(255, 220, 150, ${k})`);
    write(c, t('Chapter II').toUpperCase(), 218, 24, '#d9b46a', k);
    write(c, t('The Drowned Library'), 262, 52, '#f4ecd8', ease((since - 0.4) / 1.1));
    glow(c, 480, 348, 70, '255, 140, 60', 0.3 * k);
    drawEmberOrb(c, 480, 348, 10, time);
  }

  function write(c, text, y, size, colour, alpha, italic = false) {
    if (alpha <= 0) return;
    c.save();
    c.globalAlpha = clamp(alpha);
    c.font = `${italic ? 'italic ' : ''}${size}px Georgia, serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.shadowColor = 'rgba(0, 0, 0, 0.95)';
    c.shadowBlur = 8;
    c.fillStyle = colour;
    c.fillText(text, W / 2, y);
    c.restore();
  }

  const SHOTS = [doorstep, fall, shelves, benches, closest, eyes, card];
  // What is heard as each begins: the ambience under it, and a sound.
  const CUES = [['cave', 'crumble'], ['hush', 'gust'], ['library', 'page'], ['library', null], ['library', 'rune4'], ['library', 'thud'], ['library', 'seated']];

  // ---------- Running it ----------
  function enter(n) {
    shot = n;
    since = 0;
    cued = false;
  }

  function next() {
    if (shot === null || since < 0.6) return;
    if (shot === CARD) close();
    else enter(shot + 1);
  }

  function draw() {
    const canvas = $('opening-canvas'), dpr = window.devicePixelRatio || 1;
    const wide = Math.round(canvas.clientWidth * dpr), tall = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== wide || canvas.height !== tall) { canvas.width = wide; canvas.height = tall; }
    const c = canvas.getContext('2d');
    const k = Math.min(wide / W, tall / H);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#02060a';
    c.fillRect(0, 0, wide, tall);
    c.setTransform(k, 0, 0, k, (wide - W * k) / 2, (tall - H * k) / 2);
    c.save();
    c.beginPath();
    c.rect(0, 0, W, H);
    c.clip();
    c.save();
    if (shot === 0 && since > 3.6) c.translate((noise(time * 60) - 0.5) * 9, (noise(time * 47) - 0.5) * 7);
    SHOTS[shot](c);
    c.restore();
    // Each shot comes out of the dark and goes back into it.
    const dim = 1 - Math.min(clamp(since / 0.7), clamp((HOLD[shot] - since) / 0.6));
    c.fillStyle = `rgba(2, 6, 10, ${dim})`;
    c.fillRect(0, 0, W, H);
    if (shot < CARD) {
      write(c, t(LINES[shot]), 494, 26, '#f4ecd8', Math.min((since - 0.8) / 0.8, (HOLD[shot] - since) / 0.5), true);
      write(c, '▸', 522, 16, '#8fb8b8', (since - 2) * 0.6 * (0.7 + 0.3 * Math.sin(time * 4)));
    }
    c.restore();
  }

  function frame(now) {
    if (shot === null) return;
    const step = document.body.classList.contains('touch') && innerHeight > innerWidth
      ? 0 // wait for the phone to be turned
      : Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    since += step;
    time += step;
    if (!cued && step) {
      cued = true;
      const [mood, effect] = CUES[shot];
      sound.mood(mood);
      if (effect) sound.play(effect);
      noteAt = time + 1;
    }
    if (shot >= 2 && time > noteAt) { // the bells of the place
      noteAt = time + 1.6;
      sound.bell(note++);
    }
    if (since >= HOLD[shot]) {
      if (shot === CARD) return close();
      enter(shot + 1);
    }
    draw();
    requestAnimationFrame(frame);
  }

  function start() {
    if (!replaying) {
      seen = true;
      try { localStorage.setItem(SAVE, '1'); } catch {}
    }
    $('opening').hidden = false;
    document.activeElement?.blur();
    input.clear();
    time = note = 0;
    enter(0);
    last = performance.now();
    requestAnimationFrame(frame);
  }

  function close() {
    shot = null;
    $('opening').hidden = true;
    sound.mood(null);
    input.clear();
    if (replaying) return void (replaying = false); // the menu is still there beneath
    shown = true;
    showTitle(true); // and Level 11 begins
  }

  // Waits for Level 11 to be in play, with nothing else on the screen.
  function watch() {
    if (!seen && shot === null && level.index === 10 && !level.testRoom && !menu.paused) start();
    requestAnimationFrame(watch);
  }

  window.addEventListener('load', () => {
    $('opening').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      next();
    });
    requestAnimationFrame(watch);
  });
  window.addEventListener('keydown', (e) => {
    if (shot !== null && replaying && e.code === 'Escape') {
      e.stopImmediatePropagation();
      return close();
    }
    if (shot === null || !['Space', 'Enter'].includes(e.code)) return;
    e.preventDefault();
    if (!e.repeat) next();
  });

  return {
    get active() { return shot !== null; },
    watched: () => shown,
    replay() {
      if (shot !== null) return;
      replaying = true;
      start();
    },
    // For testing: taken as already watched.
    unlock() {
      seen = shown = true;
      try { localStorage.setItem(SAVE, '1'); } catch {}
    },
    forget() {
      seen = shown = false;
      try { localStorage.removeItem(SAVE); } catch {}
    },
  };
})();
