// The goodbye page: the hero rests by a reading lamp in the drowned library,
// the orbs beside them, while loose pages drift down. The still parts are painted
// once for each window size; only what moves is drawn again every frame.
(() => {
  const screen = document.getElementById('menu');
  const canvas = document.getElementById('menu-canvas');
  const c = canvas.getContext('2d');
  const TAU = Math.PI * 2;
  const noise = (n) => { const v = Math.sin(n * 91.7) * 43758.5453; return v - Math.floor(v); };
  let W = 0, H = 0, dpr = 1, still = null, at = null;

  function glow(g, x, y, r, colour, clear) {
    const fill = g.createRadialGradient(x, y, 0, x, y, r);
    fill.addColorStop(0, colour);
    fill.addColorStop(1, clear);
    g.fillStyle = fill;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function box(g, x, y, w, h, fill, line) {
    g.fillStyle = fill;
    g.fillRect(x, y, w, h);
    if (!line) return;
    g.strokeStyle = line;
    g.lineWidth = 2;
    g.strokeRect(x, y, w, h);
  }

  // A tall case of books, leaning a little, its foot somewhere under the ink.
  function bookcase(g, x, top, wide, lean, tone, n) {
    const [wood, shelf, books] = tone, tall = H - top + 40, rowH = Math.max(14, wide * 0.3);
    g.save();
    g.translate(x + wide / 2, H);
    g.rotate(lean);
    g.translate(-wide / 2, -tall);
    box(g, 0, 0, wide, tall, wood, 'rgba(4, 10, 18, 0.7)');
    for (let y = rowH, row = 0; y < tall; y += rowH, row++) {
      for (let px = 4, i = 0; px < wide - 8; i++) {
        const w = 3 + noise(n + row * 17 + i) * 4, h = rowH * (0.5 + noise(n + i * 3 + row) * 0.3);
        if (noise(n + row * 5 + i * 11) > 0.13) box(g, px, y - h, w, h, books[Math.floor(noise(n + i + row * 7) * books.length)]);
        px += w + 1;
      }
      box(g, 0, y, wide, 3, shelf);
    }
    g.restore();
  }

  // A book lying flat: cover, the edge of its pages and a brass band.
  function book(g, x, y, w, h, cover) {
    box(g, x, y - h, w, h, cover, '#10121f');
    box(g, x + w * 0.12, y - h + 2, w * 0.86, h - 4, '#d9cfae');
    box(g, x, y - h, w * 0.14, h, cover, '#10121f');
    box(g, x + w * 0.3, y - h, 2, h, '#d9a95a');
  }

  function paint() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const wide = W / H >= 1.1; // the words stand to the right of the hero
    const s = Math.max(1.1, Math.min(2.3, H / 270, W / 430));
    const x = W * (wide ? 0.2 : 0.3), floor = H * (wide ? 0.76 : 0.9);
    at = { s, x, floor, edge: x + 138 * s, lamp: [x - 34 * s, floor - 92 * s], ink: floor + 22 * s };

    still = document.createElement('canvas');
    still.width = canvas.width;
    still.height = canvas.height;
    const g = still.getContext('2d');
    g.scale(dpr, dpr);
    const water = g.createLinearGradient(0, 0, 0, H);
    water.addColorStop(0, '#08101f');
    water.addColorStop(0.5, '#14303f');
    water.addColorStop(0.85, '#1b3b47');
    water.addColorStop(1, '#0a1322');
    g.fillStyle = water;
    g.fillRect(0, 0, W, H);

    const u = Math.min(W, H * 1.8) / 100;
    // Farthest first: pale cases lost in the deep, then nearer and darker ones.
    for (const [tall, gap, size, seed, tone] of [
      [0.82, 3, 9, 3, ['#1a3b4b', '#214655', ['#1f4453', '#245061', '#1c3d4c']]],
      [0.6, 8, 11, 57, ['#13293a', '#1d3a49', ['#3a3f4a', '#2b4a52', '#45353f', '#2f3b55']]],
    ]) {
      for (let px = -u * 3, i = seed; px < W; i++) {
        const w = u * (size + noise(i) * 5);
        bookcase(g, px, H * (1 - tall * (0.5 + noise(i + 9) * 0.5)), w, (noise(i + 4) - 0.5) * 0.09, tone, i);
        px += w + u * gap * (0.4 + noise(i + 2));
      }
    }
    for (const [px, deep] of [[0.04, 0.2], [0.44, 0.3], [0.9, 0.14]]) { // broken stone hanging from above
      const w = u * 6, left = W * px, low = H * deep;
      box(g, left, -4, w, low, '#14263a', '#081220');
      box(g, left - 4, low - 4, w + 8, 9, '#8a6f45', '#2a2010');
    }
    if (wide) { // a hush behind the words
      g.save();
      g.translate(W * 0.74, H * 0.5);
      g.scale(1.25, 1);
      glow(g, 0, 0, H * 0.46, 'rgba(6, 11, 24, 0.85)', 'rgba(6, 11, 24, 0)');
      g.restore();
    }

    // The stone floor where the hero rests, ending above the ink.
    const rock = g.createLinearGradient(0, floor, 0, H);
    rock.addColorStop(0, '#34585c');
    rock.addColorStop(0.4, '#1f3844');
    rock.addColorStop(1, '#0a1220');
    g.fillStyle = rock;
    g.beginPath();
    g.moveTo(0, floor);
    g.lineTo(at.edge, floor);
    g.lineTo(at.edge - 6 * s, floor + 30 * s);
    g.lineTo(at.edge - 18 * s, H);
    g.lineTo(0, H);
    g.fill();
    g.strokeStyle = '#081018';
    g.lineWidth = 3;
    g.stroke();
    g.beginPath(); // the joints of the slabs
    for (let px = 40 * s; px < at.edge - 20; px += 58 * s) {
      g.moveTo(px, floor + 8);
      g.lineTo(px - 5 + noise(px) * 10, floor + 26 * s + noise(px + 1) * 20);
    }
    g.lineWidth = 2;
    g.stroke();
    box(g, 0, floor - 3, at.edge + 2, 7, '#4f8a78');
    box(g, 0, floor - 3, at.edge + 2, 2, '#e6d9a0');

    // The books the hero sits on, and a few others left about.
    book(g, x - 19 * s, floor - 3, 40 * s, 8 * s, '#3f5b78');
    book(g, x - 15 * s, floor - 3 - 8 * s, 34 * s, 8 * s, '#7a2f3c');
    book(g, x - 68 * s, floor - 3, 26 * s, 6 * s, '#4c6a4a');
    book(g, x - 65 * s, floor - 3 - 6 * s, 22 * s, 6 * s, '#6a4a70');

    // The reading lamp: a brass stand reaching over the hero.
    const [lx, ly] = at.lamp, foot = x - 52 * s;
    g.strokeStyle = '#c9a45c';
    g.lineWidth = 3 * s;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(foot, floor - 4);
    g.lineTo(foot, ly - 4 * s);
    g.quadraticCurveTo(foot, ly - 24 * s, lx, ly - 14 * s);
    g.lineTo(lx, ly - 8 * s);
    g.stroke();
    box(g, foot - 9 * s, floor - 7, 18 * s, 4 + 2 * s, '#c9a45c', '#3a2a12');
    g.fillStyle = '#3f8a80';
    g.strokeStyle = '#e8c87a';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(lx - 17 * s, ly + 2 * s);
    g.quadraticCurveTo(lx - 11 * s, ly - 11 * s, lx, ly - 11 * s);
    g.quadraticCurveTo(lx + 11 * s, ly - 11 * s, lx + 17 * s, ly + 2 * s);
    g.closePath();
    g.fill();
    g.stroke();

    const hush = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.max(W, H) * 0.75);
    hush.addColorStop(0, 'rgba(4, 6, 16, 0)');
    hush.addColorStop(1, 'rgba(4, 6, 16, 0.6)');
    g.fillStyle = hush;
    g.fillRect(0, 0, W, H);
  }

  // A loose page, turning as it sinks.
  function page(x, y, size, turn, flat, alpha) {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.scale(1, flat);
    c.fillStyle = `rgba(226, 216, 184, ${alpha})`;
    c.fillRect(-size, -size * 0.65, size * 2, size * 1.3);
    c.fillStyle = `rgba(80, 70, 70, ${alpha * 0.6})`;
    for (let i = -1; i <= 1; i++) c.fillRect(-size * 0.65, i * size * 0.32, size * (i > 0 ? 0.8 : 1.3), 1);
    c.restore();
  }

  // The sleeve and hand: on the knee, and now and then raised to wave.
  function arm(x, feet, k, time) {
    const swing = Math.sin(time * 9) * 3.5 * k;
    const mix = (a, b) => a + (b - a) * k;
    const hand = [x + mix(13, 19) + swing, feet + mix(-11, -37)];
    c.lineCap = 'round';
    for (const [colour, width] of [['#101426', 7], ['#34406a', 4]]) {
      c.strokeStyle = colour;
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(x + 5, feet - 21);
      c.quadraticCurveTo(x + mix(13, 18), feet + mix(-19, -20), hand[0], hand[1]);
      c.stroke();
    }
    c.fillStyle = '#e8b86a';
    c.strokeStyle = '#101426';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(hand[0], hand[1], 3, 0, TAU);
    c.fill();
    c.stroke();
  }

  function frame(ms) {
    requestAnimationFrame(frame);
    if (screen.hidden || !screen.classList.contains('farewell')) return;
    if (W !== window.innerWidth || H !== window.innerHeight || !still) paint();
    const time = ms / 1000;
    const { s, x, floor, edge, ink: level, lamp: [lx, ly] } = at;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(still, 0, 0);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);

    // The ink, lapping below the stone.
    const ripple = (px) => level + Math.sin(px * 0.035 + time * 1.4) * 2.5 + Math.sin(px * 0.011 - time * 0.8) * 2;
    c.beginPath();
    c.moveTo(edge - 8 * s, H);
    for (let px = edge - 8 * s; px <= W + 12; px += 12) c.lineTo(px, ripple(px));
    c.lineTo(W + 12, H);
    c.fillStyle = '#170f34';
    c.fill();
    c.strokeStyle = 'rgba(150, 120, 255, 0.55)';
    c.lineWidth = 2;
    c.beginPath();
    for (let px = edge - 8 * s; px <= W + 12; px += 12) c.lineTo(px, ripple(px));
    c.stroke();

    // The lamp's warm light, breathing like a small fire.
    const flicker = 0.9 + 0.1 * Math.sin(time * 6.3) * Math.sin(time * 2.7);
    glow(c, lx, ly + 24 * s, 150 * s, `rgba(255, 196, 110, ${0.3 * flicker})`, 'rgba(255, 196, 110, 0)');
    glow(c, lx, ly + 6 * s, 24 * s, `rgba(255, 225, 160, ${0.8 * flicker})`, 'rgba(255, 210, 130, 0)');
    c.fillStyle = '#fff2cc';
    c.beginPath();
    c.arc(lx, ly + 5 * s, 3.5 * s, 0, TAU);
    c.fill();

    // The hero, sitting: the figure down to the hem, then legs over the books.
    const seat = floor - 3 - 16 * s;
    c.save();
    c.beginPath();
    c.rect(x - 90 * s, seat - 90 * s, 180 * s, 90 * s);
    c.clip();
    drawFigure(c, x, seat + 6 * s, { time, scale: s, held: 'none', fine: s * dpr });
    c.restore();
    c.strokeStyle = '#101426';
    c.lineWidth = 4.5 * s;
    c.lineCap = c.lineJoin = 'round';
    for (const [hip, knee, swing] of [[-3, 9, 0], [4, 17, 1]]) {
      const kick = Math.sin(time * 1.6 + swing * 2) * 1.2;
      c.beginPath();
      c.moveTo(x + hip * s, seat - 2 * s);
      c.lineTo(x + knee * s, seat - s);
      c.lineTo(x + (knee + 2 + kick) * s, seat + 11 * s);
      c.lineTo(x + (knee + 5 + kick) * s, seat + 11 * s);
      c.stroke();
    }
    const beat = time % 7; // a wave every few seconds
    const raised = Math.max(0, Math.min(1, beat / 0.35, (2.4 - beat) / 0.35));
    c.save();
    c.translate(x, seat + 6 * s);
    c.scale(s, s);
    arm(0, 0, raised * raised * (3 - 2 * raised), time);
    c.restore();

    // The light orb hovering near, and the Heavy Orb at rest.
    const bob = Math.sin(time * 1.5), ox = x + 40 * s, oy = floor - (52 + bob * 4) * s;
    glow(c, ox, oy, (40 + bob * 5) * s, orbColour('halo', 0.34), orbColour('halo', 0));
    art.orb(c, ox, oy, 8 * s, time);
    glow(c, x + 62 * s, floor - 12 * s, 30 * s, 'rgba(255, 140, 80, 0.25)', 'rgba(255, 140, 80, 0)');
    drawEmberOrb(c, x + 62 * s, floor - 3 - 10 * s, 10 * s, time);

    // The turtle, asleep at the far end.
    c.save();
    c.translate(x + 106 * s, floor - 3);
    c.scale(s, s * (1 + 0.04 * Math.sin(time * 1.8)));
    ink.drawInkling(c, { x: -INKLING_W / 2, floor: 0, dir: -1, dazed: 0, asleep: true, range: [0], clackedAt: -9 }, time);
    c.restore();
    c.fillStyle = 'rgba(200, 220, 255, 0.8)';
    for (let i = 0; i < 3; i++) {
      const p = (time * 0.35 + i / 3) % 1;
      c.globalAlpha = Math.sin(p * Math.PI);
      c.font = `italic ${(6 + p * 7) * s}px Georgia, serif`;
      c.fillText('z', x + (96 + p * 16 + Math.sin(p * 6) * 3) * s, floor - (30 + p * 34) * s);
    }
    c.globalAlpha = 1;

    for (let i = 0; i < 22; i++) { // loose pages drifting down
      const p = (time * (0.018 + noise(i) * 0.022) + noise(i + 7)) % 1;
      const px = noise(i + 3) * W + Math.sin(time * 0.5 + i) * 26;
      page(px, p * (H + 30) - 15, (3 + noise(i + 5) * 4) * s * 0.8, Math.sin(time * 0.7 + i * 2) * 0.9,
           0.35 + 0.65 * Math.abs(Math.sin(time * 0.9 + i)), 0.25 + noise(i + 1) * 0.45);
    }
    for (let i = 0; i < 20; i++) { // sparks in the lamp's warmth
      const p = (time * (0.08 + noise(i + 41) * 0.08) + noise(i + 13)) % 1;
      c.fillStyle = `rgba(255, 205, 130, ${0.6 * Math.sin(p * Math.PI)})`;
      c.beginPath();
      c.arc(x + (noise(i + 19) - 0.55) * 150 * s + Math.sin(time + i) * 6, floor - p * 100 * s, 0.6 + noise(i + 29) * 1.2, 0, TAU);
      c.fill();
    }
  }
  requestAnimationFrame(frame);
})();
