// The way into the game: four shots, shown once, before a new player's first
// step on Level 1. A tap, a click or Space moves on; Skip or Escape ends it.
// Nothing in it says who the hero is, or what happened that night.
const intro = (() => {
  const SAVE = 'glow-intro';
  const HOLD = [9, 7.5, 6.5, 7.5]; // seconds before each moves on by itself
  const LINES = [
    'Each evening, the lamps woke one by one.',
    'Then came a night the city could not bear to remember.',
    'Those who stayed turned to stone, waiting.',
    'One light wakes.',
  ];
  // What is heard: the ambience under each shot, and sounds at their moments.
  const CUES = [
    { mood: 'hush', at: [[0.5, 'bell'], [1.8, 'bell'], [2.8, 'kindle'], [3.5, 'bell'], [4.4, 'bell'], [5.2, 'kindle'], [6, 'bell'], [7.2, 'bell']] },
    { mood: 'hush', at: [[0.2, 'gust'], [1.4, 'crumble'], [2.2, 'snuff'], [3.2, 'wail'], [4.1, 'snuff'], [5.2, 'thud']] },
    { mood: 'cave', at: [[0.6, 'bell'], [2.6, 'bell'], [4.8, 'bell']] },
    { mood: 'cave', at: [[0.2, 'awaken'], [3, 'shimmer'], [4.4, 'bell']] },
  ];
  const $ = (id) => document.getElementById(id);

  // Someone already on the road is not shown the way into it.
  let seen = false, shown = false;
  try {
    shown = !!localStorage.getItem(SAVE);
    seen = shown || !!localStorage.getItem('orbbound-spot') || Number(localStorage.getItem('orbbound-level')) > 0
      || Number(localStorage.getItem('orbbound-unlocked')) > 0;
    shown = seen;
  } catch {}
  let replaying = false;
  let shot = null, since = 0, time = 0, last = 0, cue = 0, note = 0, leaving = 0;

  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (v) => { const k = clamp(v); return k * k * (3 - 2 * k); };
  const mix = (a, b, k) => a + (b - a) * k;
  const W = 960, H = 540;
  const rnd = (n) => { const v = Math.sin(n * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };
  const disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  const glow = (c, x, y, r, rgb, a) => {
    if (a <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb}, ${a})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    disc(c, x, y, r, g);
  };
  const path = (c, d, f, s, w = 2) => {
    const p = new Path2D(d);
    if (f) { c.fillStyle = f; c.fill(p); }
    if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(p); }
  };
  const wash = (c, stops) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    stops.forEach(([at, colour]) => g.addColorStop(at, colour));
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  };
  function stars(c, n, time, a) {
    for (let i = 0; i < n; i++) disc(c, rnd(i) * W, rnd(i + 9) * 250, 0.7 + rnd(i + 3), `rgba(225, 235, 255, ${a * (0.4 + 0.6 * Math.abs(Math.sin(time * 0.8 + i)))})`);
  }
  function moon(c, x, y, r) {
    glow(c, x, y, r * 3.6, '180, 205, 255', 0.3);
    disc(c, x, y, r, '#e3ecfb');
    disc(c, x - r * 0.3, y - r * 0.2, r * 0.22, 'rgba(150, 170, 210, 0.35)');
    disc(c, x + r * 0.28, y + r * 0.3, r * 0.16, 'rgba(150, 170, 210, 0.3)');
  }
  // A row of gabled houses; `lit(x)` says how awake the windows at x are.
  function houses(c, base, tall, tone, seed, lit, wide = 86) {
    for (let i = -1; i * wide < W + wide; i++) {
      const w = wide * (0.85 + rnd(i + seed) * 0.35), x = i * wide, h = tall * (0.55 + rnd(i * 3 + seed) * 0.6);
      const roof = 22 + rnd(i + seed * 2) * 34;
      path(c, `M ${x} ${H} L ${x} ${base - h} L ${x + w / 2} ${base - h - roof} L ${x + w} ${base - h} L ${x + w} ${H} Z`, tone, 'rgba(4, 7, 18, 0.5)');
      path(c, `M ${x} ${base - h} L ${x + w / 2} ${base - h - roof} L ${x + w} ${base - h}`, null, 'rgba(170, 195, 255, 0.16)');
      if (rnd(i + seed + 5) > 0.6) { c.fillStyle = tone; c.fillRect(x + w * 0.68, base - h - roof * 0.9, 10, 26); }
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 2; col++) {
          const wx = x + w * (0.22 + col * 0.38), wy = base - h + 14 + row * 30;
          if (wy > base - 16 || rnd(i * 7 + row * 3 + col + seed) < 0.3) continue;
          const k = lit(wx) * (rnd(i + row + col * 5 + seed) > 0.25 ? 1 : 0);
          if (k > 0.05) glow(c, wx + 7, wy + 10, 24, '255, 190, 100', 0.28 * k);
          path(c, `M ${wx} ${wy + 19} L ${wx} ${wy + 6} Q ${wx + 7} ${wy - 5} ${wx + 14} ${wy + 6} L ${wx + 14} ${wy + 19} Z`,
            k > 0.05 ? `rgba(255, ${196 + rnd(wx) * 30}, 120, ${0.55 + 0.45 * k})` : 'rgba(10, 14, 32, 0.7)');
        }
      }
    }
  }
  function tower(c, x, base, lit) {
    path(c, `M ${x - 34} ${base} L ${x - 30} ${base - 250} L ${x + 30} ${base - 250} L ${x + 34} ${base} Z`, '#232a52', '#0a0e22');
    path(c, `M ${x - 40} ${base - 250} L ${x} ${base - 326} L ${x + 40} ${base - 250} Z`, '#2d3566', '#0a0e22');
    glow(c, x, base - 214, 70, '255, 215, 140', 0.4 * lit);
    disc(c, x, base - 214, 22, lit > 0.3 ? '#ffe9b4' : '#3a4266');
    path(c, `M ${x} ${base - 214} L ${x} ${base - 231} M ${x} ${base - 214} L ${x + 12} ${base - 208}`, null, '#1b1c38', 3);
  }
  function lamp(c, x, y, s, lit, time) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    path(c, 'M -5 0 L 5 0 L 2.5 -92 L -2.5 -92 Z', '#2b2a3e', '#0d0c18');
    path(c, 'M -12 0 L 12 0 L 8 -9 L -8 -9 Z', '#35334a', '#0d0c18');
    if (lit) {
      glow(c, 0, -108, 92, '255, 196, 105', 0.5 * lit * (0.92 + 0.08 * Math.sin(time * 5 + x)));
      glow(c, 0, 2, 54, '255, 190, 100', 0.3 * lit);
    }
    path(c, 'M -11 -94 L -15 -120 L 15 -120 L 11 -94 Z', lit > 0.1 ? '#ffd98a' : '#1d2038', '#0d0c18', 2.5);
    path(c, 'M -19 -120 L 0 -135 L 19 -120 Z', '#4a3f4e', '#0d0c18');
    if (lit > 0.1) disc(c, 0, -106, 4.5, '#fffbe8');
    c.restore();
  }
  function street(c, top, near, far) {
    const g = c.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, far);
    g.addColorStop(1, near);
    c.fillStyle = g;
    c.fillRect(0, top, W, H - top);
    for (let row = 0, y = top + 6; y < H; row++, y += 9 + row * 3) {
      const w = 26 + row * 9;
      for (let x = -w + (row % 2) * w / 2; x < W; x += w) {
        c.strokeStyle = 'rgba(6, 9, 22, 0.45)';
        c.lineWidth = 1.5;
        c.beginPath();
        c.ellipse(x + w / 2, y + 4, w * 0.45, 3 + row * 1.2, 0, 0, Math.PI * 2);
        c.stroke();
      }
    }
  }
  function vignette(c, a) {
    const g = c.createRadialGradient(480, 290, 200, 480, 290, 620);
    g.addColorStop(0, 'rgba(2, 4, 12, 0)');
    g.addColorStop(1, `rgba(2, 4, 12, ${a})`);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }

  // A townsperson held in stone, lit from the left by the moon.
  function statue(c, x, y, s, kind) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    const stone = c.createLinearGradient(-30, 0, 30, 0);
    stone.addColorStop(0, '#aab3c9');
    stone.addColorStop(0.45, '#737c96');
    stone.addColorStop(1, '#3f4660');
    const edge = '#1c2136';
    c.fillStyle = 'rgba(2, 4, 12, 0.5)';
    c.beginPath();
    c.ellipse(4, 1, 38, 6, 0, 0, Math.PI * 2);
    c.fill();
    if (kind === 'keeper') { // the old lamp keeper: wide hat, long coat, cane, dark lantern
      path(c, 'M -22 0 C -20 -40 -18 -70 -12 -84 L 12 -84 C 20 -68 24 -34 24 0 Z', stone, edge);
      path(c, 'M -9 -86 C -12 -62 -4 -52 2 -50 C 8 -58 11 -70 9 -86 Z', '#9aa3ba', edge);
      disc(c, 0, -94, 12, stone);
      path(c, 'M -28 -100 Q 0 -112 28 -100 Q 0 -95 -28 -100 Z M -13 -103 Q -12 -122 0 -122 Q 12 -122 13 -103 Z', stone, edge);
      path(c, 'M 20 -62 L 32 0', null, '#565e78', 4);
      path(c, 'M -16 -66 L -32 -56 L -32 -44 M -40 -44 L -24 -44 L -27 -24 L -37 -24 Z', '#3f4660', edge);
    } else if (kind === 'child') { // a little one with a paper boat
      path(c, 'M -15 0 L -10 -34 L 10 -34 L 16 0 Z', stone, edge);
      disc(c, 0, -46, 13, stone);
      path(c, 'M -13 -48 C -14 -64 14 -64 13 -48 C 6 -55 -5 -55 -13 -48 Z M -13 -46 L -19 -34 L -11 -38 Z', '#8a93ac', edge);
      path(c, 'M -2 -24 L 24 -24 L 18 -16 L 4 -16 Z M 6 -24 L 11 -36 L 16 -24', '#c2cadd', edge, 1.5);
    } else { // a woman with a basket, turned to look up
      path(c, 'M -24 0 C -16 -34 -14 -60 -9 -70 L 9 -70 C 15 -56 18 -30 26 0 Z', stone, edge);
      disc(c, -1, -82, 11.5, stone);
      path(c, 'M -13 -84 C -10 -100 14 -98 13 -80 C 18 -72 14 -66 8 -68 C 10 -82 -2 -90 -13 -84 Z', '#8a93ac', edge);
      path(c, 'M 10 -46 Q 28 -50 30 -34 L 14 -30 Z M 13 -46 Q 22 -64 29 -44', '#6a738e', edge);
    }
    const head = kind === 'keeper' ? [0, -93, 12] : kind === 'child' ? [0, -45, 13] : [-1, -81, 11.5];
    const [hx, hy, hr] = head;
    // shut eyes and a quiet mouth
    path(c, 'M ' + (hx - 6) + ' ' + hy + ' q 2.5 2.4 5 0 M ' + (hx + 2) + ' ' + hy + ' q 2.5 2.4 5 0 M ' + (hx - 2) + ' ' + (hy + 6) + ' q 2.5 1.2 5 0', null, 'rgba(24, 28, 52, 0.85)', 1.1);
    path(c, 'M ' + (hx + 1) + ' ' + (hy + 1) + ' l 1.5 3', null, 'rgba(40, 46, 74, 0.6)', 1);
    const folds = kind === 'keeper' ? 'M -13 -48 Q -15 -24 -16 -3 M -2 -46 Q -1 -22 -3 -2 M 10 -50 Q 14 -26 14 -3 M -12 -66 Q -18 -56 -22 -50'
      : kind === 'child' ? 'M -6 -26 L -9 -3 M 4 -16 L 6 -2 M -7 -32 Q 0 -28 7 -32'
        : 'M -10 -44 Q -13 -22 -16 -3 M 0 -40 Q 0 -20 -2 -2 M 9 -44 Q 12 -24 15 -3 M -8 -52 Q 2 -46 11 -54';
    path(c, folds, null, 'rgba(28, 34, 62, 0.7)', 1.5);
    c.save();
    c.translate(-1.3, 0);
    path(c, folds, null, 'rgba(205, 218, 248, 0.35)', 0.8);
    c.restore();
    // the moon catches the near side
    path(c, 'M ' + (hx - hr + 1) + ' ' + (hy + 4) + ' A ' + hr + ' ' + hr + ' 0 0 1 ' + (hx + 2) + ' ' + (hy - hr + 1), null, 'rgba(226, 236, 255, 0.95)', 1.6);
    path(c, kind === 'keeper' ? 'M -20 -3 C -19 -40 -17 -68 -12 -82' : kind === 'child' ? 'M -13 -3 L -9 -32' : 'M -22 -3 C -16 -32 -13 -58 -9 -68', null, 'rgba(215, 228, 255, 0.85)', 1.6);
    for (let i = 0; i < 46; i++) disc(c, (rnd(i + kind.length) - 0.5) * 30, -rnd(i + 90) * (kind === 'child' ? 34 : 70) - 2, 0.6 + rnd(i) * 0.7, i % 3 ? 'rgba(36, 42, 68, 0.35)' : 'rgba(220, 230, 255, 0.28)');
    for (let i = 0; i < 12; i++) disc(c, (rnd(i + 60) - 0.5) * 34, -rnd(i + 61) * 9, 1.5 + rnd(i + 62) * 2.6, i % 2 ? '#3d6654' : '#4e7c64');
    path(c, 'M -8 -30 L -2 -44 L -9 -56 M -2 -44 L 6 -48', null, 'rgba(18, 22, 42, 0.7)', 1.2);
    c.restore();
  }

  function mist(c, y, time, rgb, a) {
    for (let i = 0; i < 9; i++) {
      c.save();
      c.translate(((i * 150 + time * (6 + i % 3 * 4)) % (W + 300)) - 150, y + rnd(i) * 30);
      c.scale(3.2, 0.55);
      glow(c, 0, 0, 58, rgb, a);
      c.restore();
    }
  }
  function vine(c, x, y, n, time) {
    for (let i = 0; i < n; i++) {
      const sway = Math.sin(time * 1.2 + i * 0.5 + x) * 3;
      c.fillStyle = i % 2 ? '#3f7560' : '#569072';
      c.beginPath();
      c.ellipse(x + (i % 2 ? 7 : -5) + sway, y + i * 9, 8, 3.6, i % 2 ? 0.7 : -0.7, 0, Math.PI * 2);
      c.fill();
    }
  }
  function cord(c, x0, y0, x1, y1, time) {
    path(c, `M ${x0} ${y0} Q ${(x0 + x1) / 2} ${(y0 + y1) / 2 + 44} ${x1} ${y1}`, null, '#1a1a34', 2);
    for (let i = 1; i < 12; i++) {
      const k = i / 12, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k + 88 * k * (1 - k);
      path(c, `M ${x - 8} ${y} L ${x + 8} ${y} L ${x + Math.sin(time * 2 + i) * 3} ${y + 18} Z`, ['#c2574a', '#e0b45c', '#5a86b8'][i % 3]);
    }
  }
  // Townsfolk going by at dusk: dark against the lit street.
  function walker(c, x, y, s, time, seed, lampPole) {
    const step = Math.sin(time * 3 + seed) * 5;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    path(c, `M -4 -14 L ${-6 - step} 0 M 4 -14 L ${6 + step} 0`, null, '#141228', 5);
    path(c, 'M -13 -12 C -10 -36 -8 -44 0 -46 C 9 -44 11 -36 14 -12 Z', '#1c1a38', 'rgba(255, 190, 110, 0.6)', 1.4);
    disc(c, 0, -55, 9, '#1c1a38');
    if (lampPole) {
      path(c, 'M 10 -24 L 26 -84', null, '#141228', 3);
      glow(c, 27, -87, 30, '255, 205, 120', 0.8);
      disc(c, 27, -87, 4, '#fff1c4');
    }
    c.restore();
  }

  const archway = (c, time) => {
      // The broken arch he wakes beneath.
      path(c, 'M 120 500 L 120 230 C 126 60 440 60 456 220 L 412 232 C 396 112 172 112 168 236 L 168 500 Z', '#1b2342', '#05071a', 3);
      for (let i = 0; i < 9; i++) {
        const a = Math.PI + 0.2 + i * 0.3;
        path(c, `M ${288 + Math.cos(a) * 124} ${225 + Math.sin(a) * 122} L ${288 + Math.cos(a) * 166} ${225 + Math.sin(a) * 160}`, null, '#05071a', 2);
      }
      for (let i = 0; i <= 10; i++) { // its stones, each with a carving
        const a = Math.PI + 0.12 + i * 0.27, x = 288 + Math.cos(a) * 144, y = 228 + Math.sin(a) * 140;
        c.save();
        c.translate(x, y);
        c.rotate(a + Math.PI / 2);
        path(c, 'M -18 -22 L 18 -22 L 14 22 L -14 22 Z', '#232d55', '#05071a', 2.5);
        c.strokeStyle = `rgba(175, 215, 255, ${0.25 + 0.2 * Math.sin(time * 1.5 + i)})`;
        c.lineWidth = 1.6;
        c.beginPath();
        for (const stroke of RUNE_GLYPHS[i % 10]) stroke.forEach(([px, py], n) => c[n ? 'lineTo' : 'moveTo'](px * 9, py * 9));
        c.stroke();
        c.restore();
      }
      for (let y = 250; y < 490; y += 34) path(c, `M 120 ${y} L 168 ${y}`, null, '#05071a', 2.5);
      for (const [x, y, n] of [[136, 210, 16], [190, 130, 8], [352, 118, 10], [430, 210, 6]]) vine(c, x, y, n, time);
  };

  // ---------- Depth: what lies far off and what stands close ----------
  function hills(c, base, tone, seed) {
    c.fillStyle = tone;
    c.beginPath();
    c.moveTo(0, H);
    for (let x = 0; x <= W; x += 60) c.lineTo(x, base - 26 - rnd(x + seed) * 70);
    c.lineTo(W, H);
    c.fill();
  }
  function farCity(c, base, tone, seed, lit) {
    for (let x = -20, i = 0; x < W; i++) {
      const w = 22 + rnd(i + seed) * 26, h = 22 + rnd(i * 3 + seed) * 62;
      path(c, 'M ' + x + ' ' + H + ' L ' + x + ' ' + (base - h) + ' L ' + (x + w / 2) + ' ' + (base - h - 14 - rnd(i) * 26) + ' L ' + (x + w) + ' ' + (base - h) + ' L ' + (x + w) + ' ' + H + ' Z', tone);
      if (lit) for (let n = 0; n < 3; n++) if (rnd(i + n * 7 + seed) < lit(x)) { c.fillStyle = 'rgba(255, 205, 130, 0.8)'; c.fillRect(x + 5 + rnd(n + i) * (w - 12), base - h + 8 + n * 14, 3, 5); }
      x += w;
    }
  }
  function smoke(c, x, y, time, a) {
    for (let i = 0; i < 6; i++) {
      const p = (time * 0.12 + i / 6) % 1;
      glow(c, x + Math.sin(p * 5 + x) * 12 + p * 34, y - p * 90, 9 + p * 22, '150, 150, 190', a * (1 - p));
    }
  }
  function rays(c, x, y, rgb, a, time) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const sway = Math.sin(time * 0.3 + i) * 20, at = x + i * 70 - 120;
      const g = c.createLinearGradient(x, y, at, H);
      g.addColorStop(0, 'rgba(' + rgb + ', ' + a + ')');
      g.addColorStop(1, 'rgba(' + rgb + ', 0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - 8, y);
      c.lineTo(x + 8, y);
      c.lineTo(at + 90 + sway, H);
      c.lineTo(at + 40 + sway, H);
      c.fill();
    }
    c.restore();
  }
  // Dark shapes close to the eye, framing the picture.
  function rail(c, tone) {
    path(c, 'M -10 512 L 250 522 L 250 530 L -10 522 Z M 710 524 L 970 510 L 970 520 L 710 532 Z', tone);
    for (const x of [14, 62, 110, 158, 206, 752, 800, 848, 896, 944]) {
      path(c, 'M ' + x + ' 540 L ' + x + ' 506 L ' + (x + 7) + ' 506 L ' + (x + 7) + ' 540 Z', tone);
      disc(c, x + 3.5, 503, 6, tone);
    }
  }
  function stall(c, x, y, s, cloth, goods) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    path(c, 'M -46 0 L -46 -62 M 46 0 L 46 -62', null, '#15132c', 5);
    path(c, 'M -46 -28 L 46 -28 L 42 -8 L -42 -8 Z', '#2b2442', '#0d0c18');
    for (let i = 0; i < 9; i++) disc(c, -34 + i * 8.5, -31 - (i % 2) * 4, 5, goods[i % goods.length]);
    for (let i = 0; i < 6; i++) path(c, 'M ' + (-54 + i * 18) + ' -74 L ' + (-36 + i * 18) + ' -74 L ' + (-36 + i * 18) + ' -58 Q ' + (-45 + i * 18) + ' -50 ' + (-54 + i * 18) + ' -58 Z', cloth[i % 2], '#0d0c18', 1.5);
    c.restore();
  }
  // A townsperson, warm by dusk or caught half way into stone.
  function folk(c, x, y, s, time, seed, coat, o = {}) {
    const step = o.still ? 6 : Math.sin(time * 3 + seed) * 6;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.fillStyle = 'rgba(3, 4, 14, 0.45)';
    c.beginPath();
    c.ellipse(0, 1, 18, 3.5, 0, 0, Math.PI * 2);
    c.fill();
    path(c, 'M -4 -14 L ' + (-6 - step) + ' 0 M 4 -14 L ' + (6 + step) + ' 0', null, '#171430', 5);
    path(c, 'M -14 -12 C -11 -36 -9 -45 0 -47 C 9 -45 12 -36 15 -12 Q 0 -7 -14 -12 Z', coat, '#100e24', 1.6);
    path(c, 'M -13 -13 C -10 -35 -8 -43 -1 -46', null, o.rim || 'rgba(255, 196, 120, 0.75)', 1.8);
    disc(c, 0, -55, 9.5, o.skin || '#d9a07a');
    path(c, 'M -10 -56 C -10 -70 11 -70 10 -55 C 4 -61 -4 -62 -10 -56 Z', o.hair || '#3a2433');
    if (o.reach) path(c, 'M 6 -38 Q 20 -50 22 -72 M -7 -38 Q -18 -44 -20 -62', null, o.reach, 4.5);
    if (o.pole) {
      path(c, 'M 11 -26 L 28 -88', null, '#171430', 3);
      glow(c, 29, -91, 34, '255, 205, 120', 0.85);
      disc(c, 29, -91, 4.5, '#fff1c4');
    }
    c.restore();
  }
  function cracks(c, x, y, spread, seed, tone) {
    for (let i = 0; i < 7; i++) {
      let px = x, py = y;
      c.beginPath();
      c.moveTo(px, py);
      for (let n = 0; n < 5; n++) {
        px += (-1 + rnd(i * 9 + n + seed) * 0.7) * spread / 5;
        py += (rnd(i * 5 + n * 3 + seed) - 0.5) * 16 + (i - 3) * 2.5;
        c.lineTo(px, py);
      }
      c.strokeStyle = tone;
      c.lineWidth = 1.6;
      c.stroke();
    }
  }
  // A stream of light drawn up out of the city.
  function stream(c, x, y, tx, ty, time, seed) {
    const bend = (rnd(seed) - 0.5) * 220;
    const at = (k) => [x + (tx - x) * k + Math.sin(k * Math.PI) * bend, y + (ty - y) * k * k];
    const head = (time * (0.12 + rnd(seed + 1) * 0.08) + rnd(seed + 2)) % 1;
    for (let i = 0; i < 16; i++) {
      const k = head - i * 0.022;
      if (k < 0) break;
      const [px, py] = at(k);
      glow(c, px, py, 9 - i * 0.45, '255, 214, 140', (0.9 - i * 0.055) * Math.sin(Math.min(1, head * 1.3) * Math.PI));
    }
    const [hx, hy] = at(head);
    disc(c, hx, hy, 2, 'rgba(255, 248, 225, ' + Math.sin(head * Math.PI) + ')');
  }

  const SHOTS = [
    (c, time, since) => {
      wash(c, [[0, '#121c52'], [0.4, '#40397a'], [0.62, '#b0606e'], [0.76, '#ffb568'], [1, '#2b2346']]);
      stars(c, 40, time, 0.6);
      glow(c, 560, 400, 460, '255, 170, 100', 0.35);
      moon(c, 812, 88, 32);
      hills(c, 372, '#564a82', 2);
      farCity(c, 372, '#463d74', 5, () => 0.55);
      for (let i = 0; i < 7; i++) { // birds going home
        const x = 420 + i * 34 + (time * 9) % 120, y = 120 + rnd(i) * 60 + Math.sin(time * 4 + i) * 3;
        path(c, 'M ' + (x - 7) + ' ' + (y - 3) + ' Q ' + (x - 3) + ' ' + (y - 6) + ' ' + x + ' ' + y + ' Q ' + (x + 3) + ' ' + (y - 6) + ' ' + (x + 7) + ' ' + (y - 3), null, '#1c1a40', 1.8);
      }
      houses(c, 390, 118, '#2e2b58', 3, () => 0.9, 74);
      for (const [x, y] of [[96, 252], [452, 262], [668, 250], [884, 244]]) smoke(c, x, y, time, 0.28);
      tower(c, 250, 392, 1);
      rays(c, 250, 178, '255, 210, 140', 0.07, time);
      houses(c, 438, 94, '#1f2146', 11, () => 1, 104);
      street(c, 430, '#17193a', '#54406a');
      cord(c, -10, 252, 216, 220, time);
      cord(c, 284, 216, 660, 266, time);
      cord(c, 640, 262, 975, 232, time);
      stall(c, 800, 478, 1.05, ['#c2574a', '#ecd9b0'], ['#e0a04c', '#c2574a', '#8fb06a']);
      stall(c, 66, 488, 1.2, ['#4f7fae', '#ecd9b0'], ['#d9c27a', '#b9704e']);
      [[160, 1.25], [345, 1.05], [500, 0.86], [622, 0.72], [722, 0.62], [908, 1.1]].forEach(([x, s], i) => {
        const on = clamp((since - 2.3) * 1.3 - i * 0.75), y = 440 + s * 62;
        lamp(c, x, y, s, on, time);
        glow(c, x, y + 26, 20 * s, '255, 200, 120', 0.45 * on);
      });
      folk(c, 210, 510, 1.55, time, 5, '#34406e', { pole: true });
      folk(c, 405, 494, 1.35, time, 1, '#8c4a58');
      folk(c, 450, 496, 0.85, time, 3, '#c59048');
      folk(c, 660, 476, 1.05, time, 2, '#3f6b62');
      folk(c, 566, 506, 1.4, time, 7, '#5a477e');
      for (let i = 0; i < 40; i++) {
        const p = (time * 0.05 + rnd(i)) % 1;
        glow(c, rnd(i + 2) * W + Math.sin(time + i) * 10, 515 - p * 340, 6, '255, 222, 150', 0.65 * Math.sin(p * Math.PI));
      }
      mist(c, 392, time, '255, 190, 140', 0.11);
      rail(c, '#0f0d24');
      vignette(c, 0.5);
    },
    (c, time, since) => {
      const front = mix(1150, 330, ease((since - 0.7) / 5)), dx = front - 455;
      wash(c, [[0, '#0a0f30'], [0.55, '#25346a'], [0.8, '#4a5684']]);
      stars(c, 60, time, 0.6);
      moon(c, 812, 88, 32);
      hills(c, 372, '#232c5c', 2);
      // The sea, far off, climbing behind the farthest roofs once the ground shakes.
      {
        const rise = ease((since - 1.4) / 4.6), level = mix(360, 258, rise);
        const edge = (x) => level + Math.sin(x * 0.018 + time * 1.1) * 2.5 + Math.sin(x * 0.047 - time * 1.7) * 1.5;
        const line = () => { c.beginPath(); c.moveTo(0, edge(0)); for (let x = 16; x <= W + 16; x += 16) c.lineTo(x, edge(x)); };
        line();
        c.lineTo(W, 440);
        c.lineTo(0, 440);
        const water = c.createLinearGradient(0, level, 0, level + 110);
        water.addColorStop(0, '#1e3562');
        water.addColorStop(1, '#0c1634');
        c.fillStyle = water;
        c.fill();
        line();
        c.strokeStyle = 'rgba(170, 205, 255, 0.24)';
        c.lineWidth = 1.2;
        c.stroke();
        for (let i = 0; i < 34; i++) { // the moon on it
          const x = 812 + (rnd(i + 70) - 0.5) * (30 + i * 5), y = level + 5 + i * 2.4;
          c.fillStyle = `rgba(200, 222, 255, ${0.22 * Math.max(0, Math.sin(time * 2 + i * 2.3)) * rise})`;
          c.fillRect(x, y, 5 + rnd(i) * 9, 1.4);
        }
      }
      const warm = (x) => clamp((front + 15 - x) / 200);
      farCity(c, 372, '#1c2450', 5, (x) => warm(x) * 0.55);
      houses(c, 390, 118, '#222a58', 3, warm, 74);
      tower(c, 250, 392, 0.6);
      houses(c, 438, 94, '#19204a', 11, warm, 104);
      street(c, 430, '#10142e', '#38426e');
      // The stillness coming: everything it passes turns grey and cold.
      c.save();
      c.globalCompositeOperation = 'saturation';
      let g = c.createLinearGradient(front - 70, 0, front + 70, 0);
      g.addColorStop(0, 'rgba(128, 128, 128, 0)');
      g.addColorStop(1, 'rgba(128, 128, 128, 0.95)');
      c.fillStyle = g;
      c.fillRect(front - 70, 0, W, H);
      c.restore();
      g = c.createLinearGradient(front - 110, 0, W, 0);
      g.addColorStop(0, 'rgba(150, 180, 255, 0)');
      g.addColorStop(0.25, 'rgba(140, 170, 235, 0.14)');
      g.addColorStop(1, 'rgba(24, 30, 66, 0.34)');
      c.fillStyle = g;
      c.fillRect(front - 110, 0, W, H);
      if (front < 760) cracks(c, 930, 478, 250, 4, 'rgba(190, 215, 255, 0.3)');
      if (front < 560) cracks(c, 700, 522, 170, 9, 'rgba(190, 215, 255, 0.25)');
      // The dark itself: a wall of cloud rolling over the roofs.
      for (let i = 0; i < 46; i++) {
        const k = rnd(i + 2), x = 620 + rnd(i) * 420 - k * 60 + Math.sin(time * 0.35 + i) * 22 + dx;
        const y = -30 + k * (x - dx - 520) * 0.82 + Math.cos(time * 0.3 + i) * 10, r = 46 + rnd(i + 5) * 76;
        glow(c, x - 10, y + 12, r * 1.15, '96, 118, 200', 0.16);
        glow(c, x, y, r, '5, 6, 22', 0.9);
      }
      for (let i = 0; i < 6; i++) { // wisps running ahead of it
        const y = 70 + i * 46, x = 700 - i * 8 + Math.sin(time * 0.6 + i * 2) * 24 + dx;
        c.save();
        c.translate(x, y);
        c.rotate(-0.18);
        c.scale(3.2, 0.7);
        glow(c, 0, 0, 40, '6, 8, 28', 0.42);
        c.restore();
      }
      for (let i = 0; i < 30; i++) { // the lamps' last sparks, going out
        const x = 560 + rnd(i + 30) * 380, y = 200 + rnd(i + 31) * 260, k = Math.max(0, Math.sin(time * 2 + i * 1.7));
        glow(c, x, y, 5, '255, 190, 110', 0.5 * k);
      }
      [[190, 1.25], [352, 1.05], [540, 0.86], [690, 0.72], [905, 1.1]].forEach(([x, s]) => lamp(c, x, 440 + s * 62, s, clamp((front - x + 40) / 90), time));
      // Each walks on until it is near, throws up their hands, and is stone.
      for (const [x, y, s, seed, coat, grey] of [[270, 506, 1.5, 5, '#34406e', '#77809c'], [415, 498, 1.3, 1, '#8c4a58', '#77809c'], [458, 500, 0.85, 3, '#c59048', '#8d8a96'], [610, 500, 1.35, 2, '#3f6b62', '#77809c'], [790, 490, 1.15, 7, '#5a477e', '#636c8a']]) {
        const near = front - x, stone = near < 30;
        const o = stone ? { still: true, skin: '#9aa2ba', hair: '#5a617c', rim: '#cfe0ff', reach: near > -400 ? grey : null } : near < 170 ? { still: true, reach: coat } : {};
        folk(c, x, y, s, time, seed, stone ? grey : coat, o);
      }
      for (let i = 0; i < 22; i++) stream(c, 40 + rnd(i) * 780, 330 + rnd(i + 3) * 150, 330 + rnd(i + 5) * 140, -40, time, i * 7);
      glow(c, 400, 0, 260, '255, 214, 140', 0.22);
      rail(c, '#080a1c');
      vignette(c, 0.6);
    },
    (c, time) => {
      wash(c, [[0, '#0b1236'], [0.5, '#27376e'], [0.78, '#5666a0']]);
      stars(c, 56, time, 0.75);
      glow(c, 170, 100, 420, '170, 200, 255', 0.22);
      moon(c, 170, 100, 46);
      hills(c, 350, '#2b3768', 8);
      farCity(c, 356, '#232e5c', 17);
      houses(c, 366, 120, '#1f2954', 21, () => 0, 96);
      tower(c, 560, 384, 0);
      houses(c, 420, 80, '#161d42', 33, () => 0, 150);
      street(c, 400, '#141a38', '#46548a');
      rays(c, 170, 100, '165, 195, 255', 0.09, time);
      // What the evening left behind.
      cord(c, -10, 210, 330, 470, 0);
      cord(c, 700, 452, 975, 190, 0);
      stall(c, 838, 470, 1.25, ['#77809c', '#aab3c9'], ['#8a93ac', '#6a738e']);
      lamp(c, 752, 476, 1.6, 0, time);
      mist(c, 404, time, '160, 190, 250', 0.18);
      for (const [x, y, s, k] of [[478, 432, 0.7, 2], [560, 440, 0.6, 5]]) folk(c, x, y, s, 0, k, '#4a5480', { still: true, skin: '#626c96', hair: '#343c66', rim: '#9fb8f0' });
      statue(c, 662, 478, 1.55, 'woman');
      statue(c, 262, 500, 2.15, 'keeper');
      statue(c, 462, 494, 1.85, 'child');
      glow(c, 376, 512, 22, '150, 180, 240', 0.25);
      disc(c, 376, 504, 11, '#7d86a4');
      path(c, 'M 366 501 Q 376 508 387 501', null, '#2b3152', 1.6);
      path(c, 'M 369 498 Q 372 494 377 493', null, '#dbe6ff', 1.6);
      for (const [x, y, k] of [[228, 408, 1], [292, 446, 2], [690, 418, 3], [446, 466, 4]]) cracks(c, x + 24, y, 46, k, 'rgba(18, 22, 42, 0.6)');
      for (const [x, y, n] of [[752, 292, 10], [236, 330, 3], [224, 476, 3], [300, 498, 3], [508, 492, 3], [640, 462, 2]]) vine(c, x, y, n, time);
      for (let i = 0; i < 26; i++) { // grass between the cobbles
        const x = rnd(i + 40) * W, y = 470 + rnd(i + 41) * 66, sway = Math.sin(time + i) * 2;
        path(c, 'M ' + x + ' ' + y + ' q ' + (-2 + sway) + ' -9 ' + (-5 + sway) + ' -12 M ' + x + ' ' + y + ' q ' + sway + ' -10 ' + (1 + sway) + ' -15 M ' + x + ' ' + y + ' q ' + (3 + sway) + ' -8 ' + (6 + sway) + ' -10', null, '#48705f', 1.6);
      }
      mist(c, 505, time, '175, 200, 255', 0.14);
      for (let i = 0; i < 60; i++) {
        const p = (time * 0.025 + rnd(i)) % 1;
        disc(c, rnd(i + 6) * W, p * H, 1.2, 'rgba(210, 225, 255, ' + 0.45 * Math.sin(p * Math.PI) + ')');
      }
      rail(c, '#0a0d22');
      vignette(c, 0.6);
    },
    (c, time, since) => {
      const wake = ease((since - 0.3) / 1.8), there = ease((since - 2.1) / 1.2);
      wash(c, [[0, '#050818'], [0.6, '#131c46'], [1, '#0a0e24']]);
      stars(c, 60, time, 0.55);
      moon(c, 812, 88, 28);
      hills(c, 356, '#111939', 12);
      farCity(c, 362, '#0f1634', 23);
      houses(c, 374, 134, '#111739', 41, () => 0, 110);
      tower(c, 640, 396, 0);
      mist(c, 392, time, '120, 160, 240', 0.15);
      street(c, 418, '#080a18', '#222b56');
      statue(c, 560, 436, 0.55, 'keeper');
      statue(c, 884, 446, 0.6, 'woman');
      archway(c, time);
      const breathe = (0.85 + 0.15 * Math.sin(time * 2.2)) * wake;
      glow(c, 300, 420, 270, '255, 186, 96', 0.34 * breathe);
      rays(c, 300, 300, '255, 196, 110', 0.05, time);
      c.fillStyle = 'rgba(0, 0, 0, 0.45)';
      c.beginPath();
      c.ellipse(304, 488, 66, 9, 0, 0, Math.PI * 2);
      c.fill();
      for (let i = 0; i < 6; i++) glow(c, 312 + Math.sin(time * 2 + i) * (3 + i * 2), 497 + i * 6, 22 - i * 2, '255, 196, 110', 0.34 - i * 0.045); // in the wet stones
      drawFigure(c, 300, 488, { time, scale: 3, held: 'none', fine: 4 });
      c.fillStyle = `rgba(3, 5, 16, ${0.5 * (1 - wake)})`;
      c.fillRect(0, 0, W, H);
      for (const [x, y, r] of [[96, 500, 20], [134, 510, 11], [492, 506, 16], [462, 514, 8]]) path(c, 'M ' + (x - r) + ' ' + y + ' L ' + (x - r * 0.4) + ' ' + (y - r) + ' L ' + (x + r * 0.7) + ' ' + (y - r * 0.6) + ' L ' + (x + r) + ' ' + y + ' Z', '#27325e', '#05071a', 2);
      glow(c, 760, 420, 170, '160, 205, 255', 0.26 * there);
      c.save();
      c.translate(760, 462);
      c.scale(1.45, 1.45);
      waking.girl(c, 0, 0, 0.8 * there, time, -1);
      c.restore();
      for (let i = 0; i < 16; i++) {
        const k = (i / 16 + time * 0.09) % 1;
        if (k > (since - 2.8) / 2) continue;
        const x = 390 + k * 340, y = 440 - Math.sin(k * Math.PI) * 52 + Math.sin(time * 2 + i) * 6;
        glow(c, x, y, 10, '190, 225, 255', 0.85 * Math.sin(k * Math.PI));
        glow(c, x, 500 - k * 16, 6, '150, 195, 255', 0.3 * Math.sin(k * Math.PI));
      }
      mist(c, 492, time, '110, 150, 220', 0.14);
      rail(c, '#04060f');
      vignette(c, 0.62);
    },
  ];

  // ---------- Running it ----------
  function enter(n) {
    shot = n;
    since = 0;
    cue = 0;
    sound.mood(CUES[n].mood);
  }

  function next() {
    if (shot === null || since < 0.6) return;
    if (shot === SHOTS.length - 1) close(true);
    else enter(shot + 1);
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

  // What lies above the first picture while the eye is still up there.
  function sky(c, up) {
    const g = c.createLinearGradient(0, up - 10, 0, up + 120);
    g.addColorStop(0, 'rgba(13, 20, 62, 1)');
    g.addColorStop(1, 'rgba(13, 20, 62, 0)');
    c.fillStyle = '#0d143e';
    c.fillRect(0, 0, W, up - 9);
    c.fillStyle = g;
    c.fillRect(0, up - 10, W, 130);
    for (let i = 0; i < 90; i++) {
      const y = rnd(i + 70) * 420 - 330 + up;
      if (y > up + 60) continue;
      disc(c, rnd(i + 71) * W, y, 0.6 + rnd(i + 72) * 1.4, `rgba(225, 235, 255, ${0.25 + 0.6 * Math.abs(Math.sin(time * 0.8 + i))})`);
    }
  }

  function draw() {
    const canvas = $('intro-canvas'), dpr = Math.min(2, window.devicePixelRatio || 1);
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
    // The eye draws slowly nearer; on the night of it, the ground shakes.
    const near = 1 + 0.06 * ease(since / HOLD[shot]);
    c.translate(W / 2, H * 0.72);
    c.scale(near, near);
    c.translate(-W / 2, -H * 0.72);
    if (shot === 1 && since > 1.4 && since < 3.4) c.translate((rnd(time * 60) - 0.5) * 7, (rnd(time * 47) - 0.5) * 5);
    // The first opens on the sky and looks down to the city.
    const up = shot === 0 ? 330 * (1 - ease((since - 0.5) / 3)) : 0;
    c.translate(0, up);
    SHOTS[shot](c, time, since);
    c.restore();
    if (up > 0) sky(c, up);
    const under = c.createLinearGradient(0, 440, 0, H);
    under.addColorStop(0, 'rgba(2, 4, 12, 0)');
    under.addColorStop(1, 'rgba(2, 4, 12, 0.85)');
    c.fillStyle = under;
    c.fillRect(0, 440, W, H - 440);
    // Each shot comes out of the dark and goes back into it.
    // The very first comes up slowly, and the very last goes down slowly.
    const dim = 1 - Math.min(clamp(since / (shot === 0 ? 1.6 : 0.8)), clamp((HOLD[shot] - since) / (shot === SHOTS.length - 1 ? 1.5 : 0.6)));
    c.fillStyle = `rgba(2, 4, 12, ${dim})`;
    c.fillRect(0, 0, W, H);
    write(c, t(LINES[shot]), 500, 26, '#f4ecd8', Math.min((since - (shot === 0 ? 3 : 0.8)) / 0.8, (HOLD[shot] - since) / (shot === SHOTS.length - 1 ? 1.2 : 0.5)), true);
    write(c, '▸', 527, 16, '#8fb8b8', (since - (shot === 0 ? 4.5 : 2.5)) * 0.6 * (0.7 + 0.3 * Math.sin(time * 4)));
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
    const due = CUES[shot].at[cue];
    if (due && since >= due[0]) {
      cue++;
      if (due[1] === 'bell') sound.bell(note++);
      else sound.play(due[1]);
    }
    if (since >= HOLD[shot]) {
      if (shot === SHOTS.length - 1) return close();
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
    clearTimeout(leaving);
    $('intro').className = replaying ? 'soft' : ''; // from the menu it has no veil to come out of
    $('intro').hidden = false;
    $('intro-skip').textContent = t('Skip');
    document.activeElement?.blur();
    input.clear();
    time = note = 0;
    enter(0);
    last = performance.now();
    requestAnimationFrame(frame);
  }

  // It lets go of the screen gently, and quickly if someone is in a hurry.
  function close(quick = false) {
    shot = null;
    $('intro').className = quick ? 'leaving quick' : 'leaving';
    leaving = setTimeout(() => ($('intro').hidden = true), quick ? 500 : 1500);
    sound.mood(null);
    input.clear();
    if (replaying) return void (replaying = false); // the menu is still there beneath
    shown = true;
    showTitle(); // and Level 1 begins, coming up from under the film
  }

  // Waits for Level 1 to be in play, with nothing else on the screen.
  function watch() {
    if (!seen && shot === null && level.index === 0 && !level.relic && !level.testRoom && !menu.paused) start();
    requestAnimationFrame(watch);
  }

  window.addEventListener('load', () => {
    $('intro').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      next();
    });
    $('intro-skip').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (shot !== null) close(true);
    });
    requestAnimationFrame(watch);
  });
  window.addEventListener('keydown', (e) => {
    if (shot === null) return;
    if (e.code === 'Escape') {
      e.stopImmediatePropagation();
      return close(true);
    }
    if (!['Space', 'Enter'].includes(e.code)) return;
    e.preventDefault();
    if (!e.repeat) next();
  });

  return {
    get active() { return shot !== null; },
    // Whether going into this level will play it first.
    due: (index) => !seen && index === 0,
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
