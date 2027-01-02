// A prototype, in Level 1 only: the city has forgotten itself and stands grey,
// its people turned to stone. The hero starts with empty hands, follows a
// little girl made of light to the orb, and when the door opens the view goes
// back down the whole road as it wakes.
const waking = (() => {
  const FOUND = 'glow-found-orb';
  const ORB = { x: 1230, y: 420 };   // where it waits
  // The glide back down the road: seconds after the door stands open.
  const SET_OUT = 0.7, OUT = 7.5, REST = 2.6, BACK = 1.8;
  const END = SET_OUT + OUT + REST + BACK;
  // Townsfolk, standing where they were when the city forgot.
  // Each has one thing left of what they forgot.
  const PEOPLE = [
    { x: 1180, name: 'Oren', line: 'I teach someone to light these. Who?' },
    { x: 2560, name: 'Tilde', line: 'White flowers. Who wears them?' },
    { x: 4105, name: 'Bruno', line: 'One small loaf extra. Every morning.' },
    { x: 5000, name: 'Mara', line: 'I keep a lamp in the window. I don\'t know why.' },
    { x: 5370, name: 'Nela', line: 'I fold boats. They\'re for somebody.' },
  ];
  // Level 2: three who were reading when the city forgot. Each sits where they
  // were until the door opens; then they read together on the last ledge.
  const READERS = [
    { x: 300, y: 440, tall: 62, name: 'Boy', title: 'A boy', line: 'Keeper? I lost my place.', seat: 5250 },
    { x: 1350, y: 440, tall: 78, name: 'Woman', title: 'An old woman', line: 'I learned my letters old. Who was so patient?', seat: 5342 },
    { x: 5385, y: 300, tall: 62, name: 'Girl', title: 'A girl', line: 'Stay till the end? It\'s dark down here.', seat: 5385 },
  ];
  const HER_SEAT = 5432, LEDGE = 300;
  const TALL_STAND = 2200; // the stand someone needed a crate to see over
  // Level 1's hints: each belongs to one stretch of the road, known by where
  // its sign stands. One shows at a time.
  const AREA = {
    40: [0, 300], 470: [390, 640], 1130: [1090, 1440], 1500: [1440, 1990], 2020: [1990, 2400],
    2440: [2400, 3080], 3090: [3080, 3720], 3970: [3900, 4420], 4700: [4660, 5090], 5220: [5200, 5560],
  };
  const EARLY = [40, 470];  // those that make sense before the orb is found
  const SLACK = 60;         // a step or two over the line changes nothing
  // How far along the road each lesson is proven learnt. From then on that hint
  // is gone, however often the hero walks back.
  const LEARNT = {
    40: 300, 470: 700, 1130: 1460, 1500: 1990, 2020: 2440,
    2440: 2740, 3090: 3740, 3970: 4960, 4700: 5140, 5220: 5450,
  };
  // Level 2's, the same way.
  const AREA_2 = {
    40: [0, 300], 500: [400, 900], 1360: [1250, 2370], 2480: [2390, 2900],
    3660: [3450, 4040], 4830: [4760, 5200],
  };
  const LEARNT_2 = { 40: 420, 500: 1000, 1360: 2430, 2480: 3200, 3660: 4770, 4830: 5220 };
  // From Level 3 on the stretch is read off the signs themselves: it begins a
  // little before the stone and ends before the next one, and the lesson counts
  // as learnt a few steps past its end. Every level follows the same rules.
  const BEFORE = 140, AFTER = 480, PAST = 160;
  let measured = { of: null, areas: {}, proof: {} };
  function stretches() {
    if (measured.of === level.signs) return measured;
    const xs = [...new Set(level.signs.map((s) => s.x))].sort((a, b) => a - b);
    measured = { of: level.signs, areas: {}, proof: {} };
    xs.forEach((x, i) => {
      const next = xs[i + 1] ?? Infinity;
      const end = Math.max(x + 200, Math.min(x + AFTER, next - BEFORE - 10));
      measured.areas[x] = [x <= 100 ? 0 : x - BEFORE, end];
      measured.proof[x] = end + PAST;
    });
    return measured;
  }
  const FOUNTAIN = { x: 5150, y: 440 };
  // Chalk on the stone, under the road: a child's drawings.
  const CHALK = [{ x: 180, art: 'home' }, { x: 1290, art: 'gift' }, { x: 2500, art: 'sky' }, { x: 4060, art: 'lamps' }, { x: 5080, art: 'one' }];
  // Where the little girl shows herself, just ahead: her feet.
  const GLIMPSES = [{ x: 390, y: 400 }, { x: 1230, y: 406 }, { x: 2350, y: 270 }, { x: 3550, y: 345 }, { x: 4640, y: 350 }];

  let active = false, orbless = false, woken = false, began = false;
  let foundAt = -Infinity, seen = [], rung = 0, burst = false;
  let lit = [], far = 0, thrown = false;
  // The hint on show (where its sign stands) and how solid it is.
  let hint = null, hintAlpha = 0;
  // Who is speaking, for how much longer and how solidly; who has been heard;
  // and whose stone the orb was already resting on.
  const SAY = 4;
  let voice = { i: -1, left: 0, alpha: 0 }, heard = [], shone = [];

  const here = () => level.index === 0 && !level.relic && !level.testRoom;
  const found = () => { try { return !!localStorage.getItem(FOUND); } catch { return false; } };
  let got = false; // picked up in this visit, even where nothing can be saved

  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (v) => { const k = clamp(v); return k * k * (3 - 2 * k); };
  const mix = (a, b, k) => a + (b - a) * k;
  const noise = (n) => { const v = Math.sin(n * 91.7 + 13.1) * 4375.5; return v - Math.floor(v); };

  const origin = () => ({ x: gate.x + 100, y: gate.floor - 100 });
  const opened = () => active && !woken && gate.state === 'open' && !gate.quiet;
  const touring = () => opened() && gate.openFor < END;

  // How far the colour has come from the door, in pixels.
  function radius() {
    if (woken || (gate.state === 'open' && gate.quiet)) return 1e6;
    if (!opened()) return 0;
    const t = gate.openFor;
    if (t >= END) return 1e6;
    return Math.min(t, SET_OUT) * 260 + ease((t - SET_OUT) / OUT) * (level.width + 200);
  }
  const reached = (x, y) => { const o = origin(); return Math.hypot(x - o.x, y - o.y) < radius(); };
  // How fully something there has woken, 0 to 1.
  const wakeAt = (x, y) => clamp((radius() - Math.hypot(x - origin().x, y - origin().y)) / 240);

  function lamp() {
    if (!active || orbless || player.dead || orb.state === 'broken') return null;
    if (orb.state === 'held') return { x: player.x + player.w / 2, y: player.y + player.h / 2, r: 85, rests: false };
    return { x: orb.x, y: orb.y, r: orb.state === 'resting' ? lightRadius() * 1.15 : 75, rests: orb.state === 'resting' };
  }
  const lampOn = (x, y) => { const l = lamp(); return l && l.rests ? clamp((l.r - Math.hypot(x - l.x, y - l.y)) / 45) : 0; };

  // ---------- Small drawing helpers ----------
  function disc(c, x, y, r, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function oval(c, x, y, rx, ry, fill, turn = 0) {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
    c.fill();
  }
  function glow(c, x, y, r, rgb, alpha) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    disc(c, x, y, r, g);
  }
  // A shape from a path written as SVG, which keeps the art readable.
  function path(c, d, fill, stroke, width = 1) {
    const p = new Path2D(d);
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.lineCap = c.lineJoin = 'round'; c.stroke(p); }
  }
  // A spare canvas, so a figure can be drawn whole and then faded or greyed.
  function sheet(w, h, fine = 4) {
    const canvas = document.createElement('canvas');
    canvas.width = w * fine;
    canvas.height = h * fine;
    return { canvas, w, h, fine, ctx: canvas.getContext('2d') };
  }
  function fresh(s) {
    s.ctx.setTransform(1, 0, 0, 1, 0, 0);
    s.ctx.globalCompositeOperation = 'source-over';
    s.ctx.clearRect(0, 0, s.canvas.width, s.canvas.height);
    s.ctx.setTransform(s.fine, 0, 0, s.fine, (s.w / 2) * s.fine, (s.h - 6) * s.fine); // feet at (0, 0)
    return s.ctx;
  }
  const put = (c, s, x, y) => c.drawImage(s.canvas, x - s.w / 2, y - (s.h - 6), s.w, s.h);

  // ---------- The little sister ----------
  // Drawn as a real child is built: a head about a sixth of her height, small
  // eyes under soft lids, hair in strands, and light and shade on her skin.
  const ghost = sheet(110, 110, 8);
  const shading = (c, x0, y0, x1, y1, ...stops) => {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((colour, i) => g.addColorStop(i / (stops.length - 1), colour));
    return g;
  };
  function strands(c, n, from, to, colour, width, sway) {
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1), drift = sway * (0.6 + noise(i + 3));
      const at = (p) => [mix(p[0][0], p[1][0], k), mix(p[0][1], p[1][1], k)];
      const [a, b, m, e] = [at(from), at(to[0]), at(to[1]), at(to[2])];
      c.strokeStyle = colour;
      c.lineWidth = width * (0.6 + noise(i) * 0.8);
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.bezierCurveTo(b[0], b[1], m[0] + drift * 0.5, m[1], e[0] + drift, e[1] + noise(i + 9) * 5 - 2.5);
      c.stroke();
    }
  }
  function paintGirl(time) {
    const c = fresh(ghost);
    const sway = Math.sin(time * 1.7) * 2.2, lift = Math.sin(time * 2.3 + 1);
    c.lineCap = c.lineJoin = 'round';
    // Long hair behind her, lifting though there is no wind.
    path(c, `M 0 -65 C -8 -64 -8 -55 -9 -49 C -11 -42 -15 -38 ${-19 + sway} -33 C -13 -34 -11 -33 ${-13 + sway} -29 C -7 -34 -5 -39 -4 -46 L 6 -49 C 8 -55 8 -65 0 -65 Z`,
      shading(c, 0, -65, -14, -30, '#54719a', '#7c9cc4', 'rgba(150, 185, 220, 0.3)'));
    strands(c, 16, [[-3, -64], [2, -62]], [[[-10, -60], [-6, -50]], [[-7, -44], [-5, -40]], [[-20, -31], [-9, -33]]], 'rgba(205, 228, 248, 0.55)', 0.35, sway);
    // Slender legs, the knees just showing, and bare feet.
    for (const [hip, knee, foot] of [[-2.6, -2.9, -3.4], [2.4, 3, 3.2]]) {
      path(c, `M ${hip - 1.9} -20 C ${knee - 1.9} -13 ${knee - 1.6} -11 ${knee - 1.5} -9.5 C ${knee - 1.8} -6 ${foot - 1} -4 ${foot - 0.9} -1.8 C ${foot - 1.2} 0 ${foot} 0.4 ${foot + 2.6} 0.2 C ${foot + 3.6} -0.4 ${foot + 2} -1.4 ${foot + 1} -2 C ${foot + 0.9} -4.5 ${knee + 1.6} -6.5 ${knee + 1.4} -9.5 C ${knee + 1.7} -12 ${hip + 2.1} -15 ${hip + 1.9} -20 Z`,
        shading(c, hip - 2, 0, hip + 2, 0, '#9dbbd8', '#dcebf6', '#b4cde4'));
    }
    // A simple summer dress: close at the shoulders, falling in folds.
    const hem = `C ${-12 + sway} -16 ${-10 + sway} -17 -6.5 ${-14.5 + lift} Q -3 -17.5 0 ${-14 - lift} Q 3.5 -17.5 7 -15 Q 10 -17.5 ${12 + sway * 0.5} -16`;
    path(c, `M -6.2 -48.4 C -5.8 -44 -4.6 -40 -4.6 -36.5 C -7 -30 -9 -23 ${-12.5 + sway} -17 ${hem} C 9 -24 7 -31 4.8 -36.5 C 5 -40 6 -44 6.4 -48.2 C 3 -50.6 -3 -50.6 -6.2 -48.4 Z`,
      shading(c, -12, 0, 12, 0, '#8fb0d2', '#e6f2fb', '#bcd5ec', '#eef7ff', '#9cbbda'));
    for (const [x0, x1, x2, dark] of [[-3, -6, -8.5, 1], [-0.5, -1.5, -2, 0], [2, 3, 4.5, 1], [3.6, 6.5, 9, 0]]) {
      path(c, `M ${x0} -35.5 C ${x1} -29 ${x1} -23 ${x2 + sway * 0.6} -16`, null, dark ? 'rgba(84, 120, 160, 0.55)' : 'rgba(255, 255, 255, 0.7)', dark ? 1.1 : 0.7);
    }
    path(c, 'M -4.8 -37.4 Q 0 -35.4 5 -37.4 L 4.9 -35.6 Q 0 -33.6 -4.7 -35.6 Z', '#7597bd'); // sash
    path(c, `M -4 -35.5 C -7 -32 -7.5 -28 ${-9 + sway} -24 M -3 -35.4 C -4 -31 -4 -28 ${-5 + sway} -25`, null, '#7597bd', 0.9);
    // Neck, with the shadow of her chin on it.
    path(c, 'M -1.3 -54 L -1.5 -49.6 Q 0.6 -47.8 2.8 -49.6 L 2.5 -54 Z', shading(c, 0, -54, 0, -49, '#8fabc9', '#d6e7f4'));
    path(c, 'M -2.8 -49.9 Q 0.6 -46.6 4 -49.9', null, '#f4fbff', 0.9); // collar
    // Her face, turned a little aside; a child's, so a touch large and round.
    c.save();
    c.translate(1, -53);
    c.scale(1.12, 1.06);
    c.translate(-1, 53);
    const face = 'M -3.7 -59.5 C -4 -54.6 -1.4 -52.4 1.8 -52.2 C 4.6 -52.6 5.9 -55 5.8 -58 C 6.2 -62.5 4 -65 0.8 -65 C -2.2 -65 -3.5 -62.5 -3.6 -59.5 Z';
    path(c, face, shading(c, -4, -62, 6, -54, '#a9c4de', '#e8f4fc', '#dbeaf6'));
    for (const [x, wide] of [[0.1, 1.35], [3.9, 1.05]]) {
      oval(c, x, -58.5, wide + 0.55, 1.05, 'rgba(110, 140, 180, 0.28)'); // the socket
      path(c, `M ${x - wide} -58.2 Q ${x} -59.25 ${x + wide} -58.3 Q ${x} -57.5 ${x - wide} -58.2 Z`, '#f2f9ff');
      disc(c, x + 0.15, -58.3, 0.66, '#2e4568');
      disc(c, x + 0.32, -58.52, 0.17, '#ffffff');
      path(c, `M ${x - wide - 0.2} -58.2 Q ${x} -59.45 ${x + wide + 0.15} -58.35`, null, '#3c567c', 0.42);
      path(c, `M ${x - wide - 0.1} -60.2 Q ${x} -60.9 ${x + wide} -60.25`, null, 'rgba(80, 108, 146, 0.65)', 0.35);
    }
    path(c, 'M 2.3 -58 C 2.5 -56.9 3.3 -56.3 3 -55.9 Q 2.4 -55.6 1.8 -55.9', null, 'rgba(95, 125, 165, 0.75)', 0.35);
    path(c, 'M 0.7 -54.5 Q 1.6 -55.1 2.3 -54.75 Q 3 -55.05 3.7 -54.55 Q 2.3 -54.05 0.7 -54.5 Z', '#93b0d0');
    for (const x of [-1.6, 4.4]) oval(c, x, -55.8, 1.3, 0.9, 'rgba(150, 170, 215, 0.3)');
    // Hair over her brow and down past one shoulder.
    path(c, 'M 1.6 -65.6 C -2 -65.8 -5 -63 -4.9 -58 C -5 -54 -6 -50 -7 -46 C -4.6 -48 -3.2 -52 -3.2 -57 C -2.6 -61 -0.4 -63 1.6 -63.6 C 2.8 -61.6 4.6 -60.8 5.8 -59 C 6.8 -63 5 -65.6 1.6 -65.6 Z',
      shading(c, -2, -66, -6, -46, '#6c89b2', '#8aa8cd', '#a9c6e2'));
    strands(c, 11, [[0.6, -65], [2.2, -64.6]], [[[-5, -64.5], [-1, -63]], [[-4, -57], [-2.6, -59]], [[-8.5, -46], [-3.4, -52]]], 'rgba(215, 235, 252, 0.6)', 0.3, sway * 0.4);
    strands(c, 5, [[2, -64.8], [3.2, -64.6]], [[[5, -64], [4.6, -63]], [[6, -61], [6, -59]], [[6.4, -54], [6.2, -52]]], 'rgba(120, 148, 188, 0.85)', 0.45, sway * 0.4);
    c.restore();
    // Her arms, bare below short sleeves, cupping the light to her chest.
    for (const [shoulder, elbow, wrist] of [[[-5.8, -47.5], [-8.2, -38.5], [1, -39.6]], [[6, -47.3], [8.4, -39.5], [5, -40.2]]]) {
      const d = `M ${shoulder} Q ${elbow[0] * 1.05} ${elbow[1] - 4} ${elbow} Q ${(elbow[0] + wrist[0]) / 2} ${elbow[1] + 1.2} ${wrist}`;
      path(c, d, null, '#8aa9cb', 2.5);
      path(c, d, null, '#dfeefa', 1.7);
      const side = Math.sign(shoulder[0]), [x, y] = shoulder; // a short sleeve
      path(c, `M ${x - side * 2} ${y - 1} Q ${x + side * 1.6} ${y - 0.8} ${x + side * 2.1} ${y + 3.6} L ${x - side * 0.4} ${y + 4.2} Z`, '#d3e6f6', '#9cbbda', 0.3);
    }
    for (const [x, turn] of [[1.8, 0.45], [4.4, -0.45]]) { // hands, with their fingers
      oval(c, x, -39.4, 1.5, 1.05, '#e6f3fd', turn);
      path(c, `M ${x - 0.9} -39 L ${x + 0.9} ${-39 + turn} M ${x - 0.7} -38.4 L ${x + 0.8} ${-38.4 + turn}`, null, '#90adcc', 0.25);
    }
    // She thins to nothing towards her feet.
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = shading(c, 0, -26, 0, 2, 'rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.3)', 'rgba(0, 0, 0, 0.93)');
    c.fillRect(-50, -26, 100, 40);
  }

  // `facing` turns her to look; y is where her feet would be.
  function girl(c, x, y, alpha, time, facing = -1) {
    if (alpha <= 0) return;
    paintGirl(time);
    c.save();
    c.translate(x, y + Math.sin(time * 2.1) * 3 - 4);
    glow(c, 0, -34, 62, '160, 205, 255', 0.34 * clamp(alpha));
    c.scale(facing * 1.12, 1.12);
    c.shadowColor = 'rgba(190, 228, 255, 0.95)';
    c.shadowBlur = 14 * view.scale;
    c.globalAlpha = clamp(alpha) * 0.84;
    put(c, ghost, 0, 0);
    c.shadowBlur = 0;
    c.globalAlpha = clamp(alpha);
    glow(c, 3, -41, 9, '255, 240, 200', 0.75);
    disc(c, 3, -41, 1.5 + Math.sin(time * 6) * 0.2, '#fffdf2');
    for (let i = 0; i < 9; i++) { // motes coming off her
      const p = (time * 0.35 + i / 9) % 1;
      disc(c, Math.sin(i * 2.7 + time) * (10 + p * 12) - p * 14, -4 - p * 52, 1.5 * (1 - p), `rgba(220, 240, 255, ${1 - p})`);
    }
    c.restore();
  }

  // ---------- The townsfolk ----------
  const folk = sheet(100, 110);
  const stoneRim = sheet(100, 110); // the dark line round someone still stone
  const LINE = '#1a1f33';
  function head(c, x, y, skin, eyes) {
    path(c, `M ${x - 3} ${y + 7} L ${x - 3} ${y + 13} L ${x + 3} ${y + 13} L ${x + 3} ${y + 7} Z`, skin);
    oval(c, x, y, 8.4, 9.4, skin);
    c.strokeStyle = LINE;
    c.lineWidth = 0.9;
    c.stroke();
    for (const dx of [-3, 3.2]) {
      if (eyes) {
        disc(c, x + dx, y - 0.6, 1.25, LINE);
        disc(c, x + dx + 0.4, y - 1, 0.4, '#fff');
      } else path(c, `M ${x + dx - 1.6} ${y - 0.4} Q ${x + dx} ${y + 0.8} ${x + dx + 1.6} ${y - 0.4}`, null, LINE, 0.9);
      path(c, `M ${x + dx - 1.8} ${y - 3.6} Q ${x + dx} ${y - 4.6} ${x + dx + 1.8} ${y - 3.6}`, null, '#6b4a3c', 0.8);
      oval(c, x + dx * 1.45, y + 2.6, 1.8, 1.1, 'rgba(220, 110, 100, 0.35)');
    }
    path(c, `M ${x + 0.4} ${y} Q ${x + 1.6} ${y + 2.4} ${x - 0.2} ${y + 2.8}`, null, 'rgba(120, 70, 50, 0.7)', 0.7);
    path(c, eyes ? `M ${x - 2.6} ${y + 4.8} Q ${x} ${y + 7} ${x + 2.8} ${y + 4.8}` : `M ${x - 2} ${y + 5.6} L ${x + 2} ${y + 5.6}`, null, '#7a3b38', 1);
  }
  function legs(c, trousers, shoe, top) {
    for (const x of [-5.5, 5.5]) {
      path(c, `M ${x - 3.4} ${top} L ${x - 2.8} -3 L ${x + 2.8} -3 L ${x + 3.4} ${top} Z`, trousers, LINE);
      path(c, `M ${x - 3.4} -4 Q ${x + 1} -5.5 ${x + 6} -2 L ${x + 6} 0 L ${x - 3.4} 0 Z`, shoe, LINE);
    }
  }
  // An arm from the shoulder, through the elbow, to a hand.
  function arm(c, sleeve, skin, [sx, sy], [ex, ey], [hx, hy]) {
    path(c, `M ${sx} ${sy} Q ${ex} ${ey} ${hx} ${hy}`, null, LINE, 6.6);
    path(c, `M ${sx} ${sy} Q ${ex} ${ey} ${hx} ${hy}`, null, sleeve, 5);
    disc(c, hx, hy, 2.7, skin);
  }
  // The free arm: at rest, or up and waving by as much as `k`.
  function freeArm(c, sleeve, skin, [sx, sy], rest, k, time) {
    const hand = [mix(rest[0], 18 + Math.sin(time * 8) * 4, k), mix(rest[1], -54, k)];
    const elbow = [mix((sx + rest[0]) / 2 + 3, 19, k), mix((sy + rest[1]) / 2, -38, k)];
    arm(c, sleeve, skin, [sx, sy], elbow, hand);
  }

  // A book held open, a page going over when `turn` is between 0 and 1.
  function openBook(c, x, y, turn) {
    path(c, `M ${x - 13} ${y - 3} Q ${x - 6} ${y - 7} ${x} ${y - 2} Q ${x + 6} ${y - 7} ${x + 13} ${y - 3} L ${x + 13} ${y + 7} Q ${x + 6} ${y + 3} ${x} ${y + 8} Q ${x - 6} ${y + 3} ${x - 13} ${y + 7} Z`, '#f2e6c4', LINE, 1.1);
    path(c, `M ${x} ${y - 2} L ${x} ${y + 8} M ${x - 10} ${y - 1} L ${x - 3} ${y} M ${x + 3} ${y} L ${x + 10} ${y - 1} M ${x - 10} ${y + 2} L ${x - 3} ${y + 3} M ${x + 3} ${y + 3} L ${x + 10} ${y + 2}`, null, '#6b5c3c', 0.8);
    if (turn > 0 && turn < 1) {
      const a = Math.PI * turn;
      path(c, `M ${x} ${y - 2} Q ${x + Math.cos(a) * 7} ${y - 7 - Math.sin(a) * 10} ${x + Math.cos(a) * 12} ${y - 3 - Math.sin(a) * 8}`, null, '#fff6da', 1.8);
    }
  }

  // Each is drawn with feet at (0, 0), facing out; `w` is how much they wave.
  const FOLK = {
    Boy(c, eyes, turn) { // on a stone step, a finger under the line
      path(c, 'M -16 0 L 16 0 L 16 -10 L -16 -10 Z', '#57507a', LINE);
      path(c, 'M -9 -12 L -13 -1 L -6 -1 L -3 -11 Z M 9 -12 L 13 -1 L 6 -1 L 3 -11 Z', '#5a4a40', LINE);
      path(c, 'M -9 -34 Q 0 -38 9 -34 L 10 -11 L -10 -11 Z', '#4f7f9f', LINE);
      head(c, 0, -45, '#e8b48c', eyes);
      path(c, 'M -9 -46 Q -10 -57 0 -56 Q 11 -57 9 -46 Q 5 -52 0 -50 Q -5 -48 -9 -46 Z', '#6b4128', LINE);
      openBook(c, 0, -23, turn);
      arm(c, '#4f7f9f', '#e8b48c', [-9, -31], [-16, -22], [-12, -18]);
      arm(c, '#4f7f9f', '#e8b48c', [9, -31], [15, -19], [4, -21]);
    },
    Woman(c, eyes, turn) { // shawl, grey hair, a book held with care
      legs(c, '#4a4350', '#2b2320', -8);
      path(c, 'M -10 -48 Q 0 -53 10 -48 L 16 -4 Q 0 0 -16 -4 Z', '#6c5a8c', LINE);
      path(c, 'M -13 -52 Q 0 -60 13 -52 L 6 -36 L 0 -30 L -6 -36 Z', '#a4677a', LINE);
      head(c, 0, -62, '#d9a585', eyes);
      disc(c, 0, -75, 5, '#cfcbc4');
      path(c, 'M -9 -62 Q -11 -74 0 -73 Q 11 -74 9 -62 Q 6 -69 0 -68 Q -6 -69 -9 -62 Z', '#cfcbc4', LINE);
      for (const x of [-3, 3.2]) { c.strokeStyle = '#8a6a2c'; c.lineWidth = 0.8; c.beginPath(); c.arc(x, -62.6, 2.8, 0, Math.PI * 2); c.stroke(); }
      openBook(c, 0, -35, turn);
      arm(c, '#6c5a8c', '#d9a585', [-10, -45], [-20, -34], [-12, -29]);
      arm(c, '#6c5a8c', '#d9a585', [10, -45], [20, -34], [12, -29]);
    },
    Girl(c, eyes, turn) { // hugging a shut book, until there is someone to read it with
      legs(c, '#f0c4a2', '#7a3b38', -12);
      path(c, 'M -7 -33 Q 0 -36 7 -33 L 13 -10 Q 0 -6 -13 -10 Z', '#4e8f6a', LINE);
      head(c, 0, -44, '#c98e6c', eyes);
      path(c, 'M -9 -43 Q -12 -56 0 -55 Q 12 -56 9 -43 L 11 -30 Q 7 -34 7 -44 Q 2 -52 -7 -46 L -7 -34 Q -10 -32 -11 -30 Z', '#2f2522', LINE);
      if (turn > 0) openBook(c, 0, -26, turn);
      else {
        path(c, 'M -8 -33 L 8 -33 L 8 -18 L -8 -18 Z', '#a8495f', LINE);
        path(c, 'M -5 -33 L -5 -18', null, '#f2e6c4', 1.4);
      }
      arm(c, '#4e8f6a', '#c98e6c', [-7, -30], [-16, -22], [-1, -21]);
      arm(c, '#4e8f6a', '#c98e6c', [7, -30], [16, -23], [3, -24]);
    },
    Oren(c, eyes, w, time) { // the old lamp keeper: hat, long coat, cane and lantern
      const coat = '#5b6248', skin = '#c98f6e', brass = '#b8863c';
      path(c, 'M -19 -36 L -21 0', null, LINE, 3.6);
      path(c, 'M -19 -36 L -21 0', null, '#8a6a45', 2);
      for (const x of [-7, 7]) {
        path(c, `M ${x - 4} -30 L ${x - 3.6} -16 L ${x + 3.6} -16 L ${x + 4} -30 Z`, '#3d3430', LINE);
        path(c, `M ${x - 4.6} -19 L ${x + 4.6} -19 L ${x + 4} -4 L ${x + 8} -2 L ${x + 8} 0 L ${x - 4.4} 0 Z`, '#6b4a30', LINE);
        path(c, `M ${x - 4.6} -15 L ${x + 4.6} -15`, null, '#8a6440', 1.4);
      }
      path(c, 'M -12 -58 Q 0 -63 12 -58 L 19 -13 L 6 -11 L 3 -44 L -3 -44 L -6 -11 L -19 -13 Z', coat, LINE);
      path(c, 'M -6 -56 L 6 -56 L 5 -28 L -5 -28 Z', '#7a5c3e', LINE);
      path(c, 'M -9 -30 L 9 -30', null, '#3a2a1e', 3);
      path(c, 'M -2 -32 L 2 -32 L 2 -28 L -2 -28 Z', null, '#e8b86a', 1);
      for (const y of [-44, -38]) disc(c, 0, y, 1.1, '#e8b86a');
      path(c, 'M -12 -58 L -4 -44 L -5 -58 Z M 12 -58 L 4 -44 L 5 -58 Z', '#6f765a', LINE);
      arm(c, coat, skin, [-10, -55], [-20, -50], [-19, -36]);
      // Head, beard and the wide weather hat.
      disc(c, 0, -68, 9.5, skin);
      for (const x of [-3.4, 3.4]) {
        if (eyes) disc(c, x, -69, 1.2, LINE);
        else path(c, `M ${x - 1.7} -69 Q ${x} -67.6 ${x + 1.7} -69`, null, LINE, 0.9);
        path(c, `M ${x - 2.6} -72.6 Q ${x} -74 ${x + 2.6} -72`, null, '#f1efe8', 2);
      }
      disc(c, 0, -65.5, 2, '#b9785a');
      path(c, 'M -10 -67 Q -13 -53 -6 -49 Q -3 -44 0 -47 Q 3 -44 6 -49 Q 13 -53 10 -67 Q 6 -61 2.5 -63.5 Q 0 -60.5 -2.5 -63.5 Q -6 -61 -10 -67 Z', '#e8e6e0', LINE, 1);
      path(c, 'M -4 -56 Q -3 -52 -4 -50 M 4 -56 Q 3 -52 4 -50 M 0 -57 L 0 -51', null, '#bdbab2', 0.8);
      path(c, 'M -10 -74 Q -10 -86 0 -86 Q 10 -86 10 -74 Z', '#8d7c3a', LINE);
      path(c, 'M -17 -71 Q -10 -77 0 -76.5 Q 10 -77 17 -71 Q 8 -73.5 0 -73 Q -8 -73.5 -17 -71 Z', '#a5924a', LINE);
      path(c, 'M -9.6 -77.5 Q 0 -80 9.6 -77.5', null, '#5e5226', 2);
      // The lantern arm: held out, and raised high to whoever woke him.
      const up = -w * (12 + Math.sin(time * 4) * 3);
      arm(c, coat, skin, [10, -55], [21, -48 + up * 0.5], [28.5, -60.5 + up]);
      c.save();
      c.translate(0, up);
      if (eyes) {
        const g = c.createRadialGradient(29, -42, 0, 29, -42, 20);
        g.addColorStop(0, 'rgba(255, 196, 96, 0.7)');
        g.addColorStop(1, 'rgba(255, 180, 80, 0)');
        c.fillStyle = g;
        c.fillRect(9, -62, 40, 40);
      }
      path(c, 'M 23 -52 Q 29 -63 35 -52', null, LINE, 1.4);
      path(c, 'M 24 -52 L 34 -52 L 32 -48 L 26 -48 Z', brass, LINE);
      path(c, 'M 25 -48 Q 21 -42 25 -35 L 33 -35 Q 37 -42 33 -48 Z', eyes ? '#ffd77a' : '#5d6474', LINE);
      if (eyes) path(c, 'M 29 -46 Q 32.5 -40 29 -37.5 Q 25.5 -40 29 -46 Z', '#fff5cf');
      path(c, 'M 27 -48 Q 25 -41.5 27 -35 M 31 -48 Q 33 -41.5 31 -35', null, '#8a6428', 0.9);
      path(c, 'M 23 -35 L 35 -35 L 34 -31 L 24 -31 Z', brass, LINE);
      c.restore();
    },
    Tilde(c, eyes, w, time) { // on her way back from the flower stall
      legs(c, '#8a5f4a', '#3b2b26', -12);
      path(c, 'M -9 -44 Q 0 -48 9 -44 L 7 -30 Q 14 -18 17 -8 Q 0 -3 -17 -8 Q -14 -18 -7 -30 Z', '#a8495f', LINE);
      path(c, 'M -5 -28 L -9 -9 M 3 -28 L 5 -7', null, '#7d3146', 1.2);
      head(c, 0, -55, '#f0c4a2', eyes);
      path(c, 'M -10 -52 Q -13 -68 0 -68 Q 13 -68 10 -52 Q 9 -61 3 -62 Q -5 -60 -8 -58 Z', '#e8c069', LINE);
      path(c, 'M -8.6 -58 Q -6 -63 -1 -62 M 8.6 -58 Q 8 -62 4 -62.5', null, '#7a4a2c', 2);
      path(c, 'M -10 -45 Q 0 -39 10 -45 L 6 -36 L 0 -31 L -6 -36 Z', '#3f7f7a', LINE);
      arm(c, '#a8495f', '#f0c4a2', [-9, -42], [-17, -33], [-12, -25]);
      path(c, 'M -20 -23 Q -13 -34 -6 -23', null, '#7a5a34', 1.8);
      path(c, 'M -21 -23 L -5 -23 L -8 -12 L -18 -12 Z', '#b88a4e', LINE);
      path(c, 'M -19 -19 L -7 -19 M -18 -16 L -8 -16', null, '#7a5a34', 0.9);
      for (const [x, y, hue] of [[-17, -25, '#f2a3b8'], [-13, -27, '#fff0a8'], [-9, -25, '#b9c8ff']]) disc(c, x, y, 2.6, hue);
      freeArm(c, '#a8495f', '#f0c4a2', [9, -42], [11, -25], w, time);
    },
    Bruno(c, eyes, w, time) { // the baker
      legs(c, '#4a4350', '#2b2320', -18);
      path(c, 'M -13 -45 Q 0 -51 13 -45 Q 18 -30 14 -14 Q 0 -10 -14 -14 Q -18 -30 -13 -45 Z', '#b56a43', LINE);
      path(c, 'M -8 -40 L 8 -40 L 11 -12 Q 0 -9 -11 -12 Z', '#efe8da', LINE);
      path(c, 'M -8 -40 L -11 -47 M 8 -40 L 11 -47 M -10 -29 L 10 -29', null, '#c9bfae', 1.4);
      arm(c, '#b56a43', '#e8b48c', [-12, -42], [-20, -28], [-8, -27]);
      head(c, 0, -58, '#e8b48c', eyes);
      path(c, 'M -5 -54.5 Q -2.5 -57.5 0 -55 Q 2.5 -57.5 5.4 -54.5 Q 2.5 -53.4 0 -54.2 Q -2.5 -53.4 -5 -54.5 Z', '#5c3a28');
      path(c, 'M -9 -65 Q -16 -70 -9 -76 Q -8 -83 0 -80 Q 9 -83 10 -76 Q 16 -70 9 -65 Z', '#f6f2ea', LINE);
      oval(c, -2, -26, 12, 5.4, '#d9a05a', -0.18);
      path(c, 'M -8 -28 L -5 -24 M -2 -29 L 1 -25 M 4 -30 L 7 -26', null, '#a86f34', 1.2);
      freeArm(c, '#b56a43', '#e8b48c', [12, -42], [9, -24], w, time);
    },
    Mara(c, eyes, w, time) { // who kept a lantern lit
      legs(c, '#31405c', '#2b2320', -12);
      path(c, 'M -13 -50 Q -16 -35 -9 -33 Q -14 -46 -6 -62 Z M 13 -50 Q 15 -35 9 -33 Q 14 -46 6 -62 Z', '#5b3524');
      path(c, 'M -9 -46 Q 0 -50 9 -46 L 7 -32 L 15 -7 Q 0 -3 -15 -7 L -7 -32 Z', '#3f7a78', LINE);
      path(c, 'M -7 -32 L 7 -32 M -12 -13 Q 0 -9 12 -13', null, '#e0b45c', 1.6);
      head(c, 0, -58, '#c98e6c', eyes);
      disc(c, 0, -71, 5, '#5b3524');
      path(c, 'M -9 -56 Q -12 -70 0 -69 Q 12 -70 9 -56 Q 6 -65 0 -63 Q -5 -59 -9 -56 Z', '#5b3524', LINE);
      arm(c, '#3f7a78', '#c98e6c', [-9, -44], [-16, -35], [-16, -28]);
      path(c, 'M -16 -28 L -16 -24', null, LINE, 1);
      if (eyes) glow(c, -16, -18, 16, '255, 200, 110', 0.75);
      path(c, 'M -20 -23 L -12 -23 L -13 -13 L -19 -13 Z', eyes ? '#ffd77a' : '#8a8f9c', LINE);
      path(c, 'M -21 -23 L -16 -27 L -11 -23 Z', '#4a3a2c', LINE);
      freeArm(c, '#3f7a78', '#c98e6c', [9, -44], [10, -26], w, time);
    },
    Nela(c, eyes, w, time) { // a friend of the little girl's, still holding a paper boat
      legs(c, '#f0c4a2', '#7a3b38', -12);
      path(c, 'M -7 -32 Q 0 -35 7 -32 L 12 -9 Q 0 -5 -12 -9 Z', '#e0a53f', LINE);
      path(c, 'M -9 -16 Q 0 -13 9 -16', null, '#a86f22', 1.4);
      arm(c, '#e0a53f', '#f0c4a2', [-7, -29], [-13, -23], [-5, -19]);
      for (const side of [-1, 1]) {
        oval(c, side * 11.5, -37, 3.4, 7, '#3d2a22', -side * 0.45);
        disc(c, side * 9.4, -42, 2, '#d9556a');
      }
      head(c, 0, -43, '#f0c4a2', eyes);
      path(c, 'M -9 -43 Q -11 -55 0 -54 Q 11 -55 9 -43 Q 7 -50 2 -49 Q -2 -46 -6 -48 Z', '#3d2a22', LINE);
      path(c, 'M -10 -20 L 6 -20 L 2 -14 L -6 -14 Z M -5 -20 L -2 -27 L 1 -20 Z', '#f4f1e6', LINE, 0.8);
      freeArm(c, '#e0a53f', '#f0c4a2', [7, -29], [6, -18], w, time);
    },
  };

  // Stone keeps the light and shade of what it was, so a face, a book and a
  // hat can still be told apart; only the colour is gone.
  function petrify(f, k) {
    if (k >= 1) return;
    const copy = stoneRim.ctx, { width, height } = folk.canvas;
    copy.setTransform(1, 0, 0, 1, 0, 0);
    copy.globalCompositeOperation = 'copy';
    copy.drawImage(folk.canvas, 0, 0);
    copy.globalCompositeOperation = 'source-over';
    f.save();
    f.setTransform(1, 0, 0, 1, 0, 0);
    f.globalCompositeOperation = 'color';
    f.globalAlpha = 1 - k;
    f.fillStyle = 'rgb(122, 134, 164)';
    f.fillRect(0, 0, width, height);
    f.globalAlpha = 1;
    f.globalCompositeOperation = 'destination-in';
    f.drawImage(stoneRim.canvas, 0, 0);
    f.restore();
    f.globalCompositeOperation = 'source-atop';
    f.fillStyle = `rgba(160, 170, 196, ${0.4 * (1 - k)})`;
    f.fillRect(-50, -104, 100, 120);
    f.strokeStyle = `rgba(30, 34, 48, ${0.7 * (1 - k)})`;
    f.lineWidth = 0.7;
    f.stroke(new Path2D('M -6 -40 L -2 -33 L -5 -26 L 0 -19 M 7 -30 L 3 -24 L 6 -18 M -3 -8 L 1 -13'));
  }

  function person(c, { x, y = 440, name }, i, time, made) {
    // Awake once the door is open, or for as long as the orb rests by them.
    const city = made ?? wakeAt(x, y - 40), k = Math.max(city, lit[i] ?? 0), awake = k > 0.35;
    // They wave for a while at whoever woke the city.
    // A reader has no hand to spare: theirs turns a page, all of them at once.
    const greet = made !== undefined ? (city < 1 ? 0 : (time % 3.2) / 0.8)
      : city <= 0.35 || woken ? 0 : city < 1 ? clamp((city - 0.5) * 2) : clamp(Math.sin(time * 0.5 + x) * 3);
    const f = fresh(folk);
    f.save();
    f.translate(0, awake ? Math.sin(time * 2 + x) * 0.5 : 0);
    FOLK[name](f, awake, greet, time);
    f.restore();
    petrify(f, k); // turned to stone, until the colour reaches them
    oval(c, x, y, 19, 3.5, 'rgba(0, 0, 0, 0.35)'); // shadow under their feet
    if (awake) glow(c, x, y - 36, 56, '255, 205, 130', 0.3 * k);
    if (k < 1) { // stands clear of the grey road: pale air behind, a dark edge
      glow(c, x, y - 35, 52, '190, 205, 240', 0.2 * (1 - k));
      const e = fresh(stoneRim);
      e.setTransform(1, 0, 0, 1, 0, 0);
      e.drawImage(folk.canvas, 0, 0);
      e.globalCompositeOperation = 'source-in';
      e.fillStyle = '#141828';
      e.fillRect(0, 0, stoneRim.canvas.width, stoneRim.canvas.height);
      c.save();
      c.globalAlpha *= 1 - k;
      for (const [dx, dy] of [[-1.6, 0], [1.6, 0], [0, -1.6], [-1.1, -1.1], [1.1, -1.1]]) put(c, stoneRim, x + dx, y + dy);
      c.restore();
    }
    put(c, folk, x, y);
  }

  // Where the readers are: at their own places, or gathered once the door gives.
  const gathered = () => reading() && (read || gate.state === 'open');
  const readers = () => (gathered() ? READERS.map((r) => ({ ...r, x: r.seat, y: LEDGE })) : READERS);
  const sleepers = () => (level.index === 1 ? readers() : PEOPLE);
  // How awake the opened door has made them.
  const together = () => (!gathered() ? 0 : read || gate.quiet ? 1 : clamp((gate.openFor - 0.3) / 1.2));

  // A sleeper wakes and speaks when the orb comes to rest on them, not merely
  // near: each new throw that lands there brings the words again.
  const TALL = { Oren: 90, Nela: 60 };
  const resting = (p) => !orbless && !player.dead && orb.state === 'resting'
    && Math.abs(orb.x - p.x) < 28 && orb.y < (p.y ?? 440) + 8 && orb.y > (p.y ?? 440) - (p.tall ?? TALL[p.name] ?? 76) - 8;
  // The orb resting on a sleeper wakes them; each new throw that reaches them
  // brings their words back. One already lying there does not, however often
  // you jump on it.
  function listen() {
    sleepers().forEach((p, i) => {
      const under = resting(p);
      if (under && lit[i] < 0.02) sound.bell(i);
      lit[i] = clamp(lit[i] + (under ? STEP * 1.6 : -STEP * 0.9));
      if (under && !shone[i]) {
        voice = { i, left: SAY, alpha: voice.i === i ? voice.alpha : 0 };
        heard[i] = true;
      }
      shone[i] = under;
    });
    talk();
  }
  function talk() {
    const mid = player.x + player.w / 2;
    // The words never stand in the hero's way, and wait until there is room.
    const p = sleepers()[voice.i], floor = p?.y ?? 440;
    const covering = p && Math.abs(p.x - mid) < 135 && player.y < floor - 82 && player.y + player.h > floor - 178;
    if (!covering) voice.left = Math.max(0, voice.left - STEP);
    // Gone before it was read: they will say it next time. A throw can wake
    // them from as far as the orb flies, so only going beyond that counts.
    if (p && voice.left > 0 && Math.abs(p.x - mid) > config.throwRange + 60) {
      if (voice.left > SAY - 1.5) heard[voice.i] = false;
      voice.left = 0;
      voice.i = -1;
    }
    const wanted = voice.left > 0 && !covering && !touring() ? 1 : 0;
    voice.alpha = clamp(voice.alpha + (wanted ? STEP * 4 : -STEP * 6));
  }

  // Whatever waits for light calls for it with one slow warm heartbeat, stronger
  // as the light comes near or is aimed at it, and then sparks that leave the
  // orb for it. The stone people, the little bells, windows and pipes all do.
  const carried = () => (orb.state === 'broken' || player.dead ? null
    : orb.state === 'held' ? { x: player.x + player.w / 2, y: player.y + player.h / 2 } : orb);
  function heartbeat(c, x, y, l, quiet, time) {
    const near = clamp((190 - Math.hypot(x - l.x, y - l.y)) / 90) * quiet;
    const aimed = input.aiming && input.mouse && orb.state === 'held'
      && Math.hypot(input.mouse.x + cameraX() - x, input.mouse.y - Math.round(rise) - y) < 60;
    const call = Math.max(near, aimed ? 0.85 : 0, 0.45 * quiet);
    if (call <= 0) return;
    const beat = Math.max(0, Math.sin(time * 4.2)) ** 3;
    c.save();
    c.globalCompositeOperation = 'lighter';
    const r = 20 + 16 * beat, g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255, 196, 96, ${(0.45 + 0.4 * beat) * call})`);
    g.addColorStop(1, 'rgba(255, 170, 70, 0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    for (let n = 0; near > 0 && n < 7; n++) {
      const u = (time * 0.55 + n / 7) % 1;
      const sx = l.x + (x - l.x) * u, sy = l.y + (y - l.y) * u - Math.sin(u * Math.PI) * (18 + (n % 3) * 9);
      c.fillStyle = `rgba(255, 224, 150, ${Math.sin(u * Math.PI) * near})`;
      c.beginPath();
      c.arc(sx, sy, 2.2, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  function stir(c, { x, y: floor = 440, tall }, i, time) {
    const l = level.index === 1 ? carried() : lamp();
    if (!l || orbless || heard[i] || touring() || wakeAt(x, floor - 40) > 0) return;
    const y = floor - (i === 0 && !tall ? 42 : 29); // Oren stands taller
    heartbeat(c, x, y, l, 1 - (lit[i] ?? 0), time);
  }

  // The things of Levels 3 to 5 call until they have answered a light once.
  function beckon(c, time) {
    const [spots, glowing, dx, dy] = gardens() ? [BELLS, bells, 0, 6] : stairs() ? [PANES, panes, 0, 0]
      : works() ? [PIPES, pipes, 4, -40] : [];
    const l = carried();
    if (!spots) return;
    spots.forEach(([x, y], i) => {
      if (glowing[i] > 0) replied[i] = true;
      if (l && !replied[i] && gate.state !== 'open') heartbeat(c, x + dx, y + dy, l, 1, time);
    });
  }

  // What a sleeper says: a small warm bubble, one at a time.
  function speech(c) {
    const who = sleepers()[voice.i];
    if (!who || voice.alpha <= 0) return;
    const above = who.tall ? who.y - who.tall - 14 : who.name === 'Nela' ? 368 : who.name === 'Oren' ? 336 : 348;
    plate(c, [who.title ? t(who.title) : who.name, t(who.line)], who.x, above, voice.alpha, true);
  }

  // Words broken into lines of much the same length, so that one is never
  // left by itself at the end.
  function wrapped(c, text) {
    const words = text.split(' ');
    const fill = (width) => {
      const rows = [];
      for (const word of words) {
        const row = rows.at(-1);
        if (row && c.measureText(row + ' ' + word).width <= width) rows[rows.length - 1] = row + ' ' + word;
        else rows.push(word);
      }
      return rows;
    };
    const lines = fill(210).length;
    // The narrowest setting that needs no more lines than the widest one.
    let narrow = 60, wide = 210;
    while (wide - narrow > 2) {
      const mid = (narrow + wide) / 2;
      if (fill(mid).length > lines) narrow = mid; else wide = mid;
    }
    return fill(wide);
  }

  // Words in a frame: warm for a voice, cut stone for a hint. (x, y) is the
  // middle of its lower edge.
  function plate(c, lines, x, y, alpha, voice, hint) {
    c.save();
    c.globalAlpha = alpha;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const body = voice ? 'italic 15px Georgia, serif' : '15px Georgia, serif';
    const rows = [];
    c.font = body;
    for (const [i, text] of lines.entries()) {
      if (voice && !i) { rows.push({ text, name: true }); continue; }
      for (const row of wrapped(c, text)) rows.push({ text: row });
    }
    const wide = Math.max(...rows.map((r) => c.measureText(r.text).width)) + 26, tall = rows.length * 19 + 14;
    let left = x - wide / 2;
    const top = y - tall;
    // A hint never leaves the screen while it is wanted, and keeps clear of
    // the arrow back at the start of a level.
    if (hint) {
      const eye = cameraX() + view.safeLeft, edge = level.index && cameraX() === 0 ? 44 : 8;
      left = Math.max(eye + edge, Math.min(left, cameraX() + view.width - wide - 8));
      x = left + wide / 2;
    }
    c.beginPath();
    c.moveTo(left + 9, top);
    c.arcTo(left + wide, top, left + wide, y, 9);
    c.arcTo(left + wide, y, left, y, 9);
    if (voice) { c.lineTo(x + 7, y); c.lineTo(x, y + 8); c.lineTo(x - 7, y); }
    c.arcTo(left, y, left, top, 9);
    c.arcTo(left, top, left + wide, top, 9);
    c.closePath();
    // A voice sits in a solid bubble; a hint is faint stone the scene shows through.
    c.fillStyle = voice ? 'rgba(52, 34, 30, 0.93)' : 'rgba(30, 36, 56, 0.38)';
    c.fill();
    c.lineWidth = 1.5;
    c.strokeStyle = voice ? '#e0b45c' : 'rgba(150, 160, 190, 0.45)';
    c.stroke();
    rows.forEach((r, i) => {
      c.font = r.name ? 'bold 12px Georgia, serif' : body;
      c.fillStyle = r.name ? '#e0b45c' : voice ? '#ffeccb' : '#e9e4d2';
      if (!voice) { c.shadowColor = 'rgba(8, 10, 22, 0.95)'; c.shadowBlur = 4 * view.scale; } // readable over anything
      c.fillText(r.text, x, top + 17 + i * 19);
    });
    c.restore();
  }

  // Which hint belongs to where the hero is. The one on show keeps its place
  // until they are well outside its area, or have gone far past it for good.
  function steer() {
    const mid = player.x + player.w / 2;
    if (player.grounded && !player.dead) far = Math.max(far, mid);
    const second = level.index === 1;
    const { areas, proof } = second ? { areas: AREA_2, proof: LEARNT_2 }
      : level.index ? stretches() : { areas: AREA, proof: LEARNT };
    const learnt = (at) => far >= proof[at] && !(!level.index && at === 1130 && !heard.some(Boolean));
    const fits = (at, slack) => at !== null && mid >= areas[at][0] - slack && mid <= areas[at][1] + slack
      && !learnt(at) && (!orbless || EARLY.includes(at));
    let wanted = hint;
    if (!fits(hint, SLACK)) wanted = Object.keys(areas).map(Number).find((at) => fits(at, 0)) ?? null;
    if (wanted !== hint) {
      // The old one fades right out before the next comes in.
      hintAlpha = clamp(hintAlpha - STEP * 5);
      if (hintAlpha === 0) hint = wanted;
    } else hintAlpha = clamp(hintAlpha + (hint === null ? -1 : 1) * STEP * 4);
  }

  // The one hint, its lines together on one stone.
  function hints(c) {
    if (touring() || voice.alpha > 0.05 || maps.watching || printing.watching || nursery.watching) return; // one voice at a time
    // A level once passed has nothing left to teach.
    if (level.index ? objects.doorOpened(level.index) : woken) return;
    if (hint === null || hintAlpha <= 0) return;
    if (level.index) {
      // Lines that share a sign are one sentence. They wait while she is there.
      const signs = level.signs.filter((sign) => sign.x === hint);
      // It waits while you stand and listen to her; walk on and it is there.
      const listening = word && !word.done && (player.x + player.w / 2 < 160 || (spot().seat && word.age > 0));
      const seen = hintAlpha * (listening ? 1 - presence() : 1);
      if (signs.length && seen > 0) {
        plate(c, [signs.map((sign) => t((menu.touch && sign.touch) || sign.text)).join(' ')], hint + 90, Math.max(...signs.map((sign) => sign.y)) + 6, seen, false, true);
      }
      return;
    }
    // How to throw is told on a stone only until the first throw.
    const throwing = level.signs.find((s) => s.text.startsWith('Click to throw'));
    const lesson = thrown ? [] : [t((menu.touch && throwing.touch) || throwing.text)];
    // The first sleeper's stone stays until someone is woken: walking or
    // jumping about never trades it for another.
    if (hint === 1130 && !heard.some(Boolean)) {
      plate(c, [t('Something stirs in the stone. Rest your light upon it.'), ...lesson], PEOPLE[0].x, 330, hintAlpha, false, true);
      return;
    }
    const signs = level.signs.filter((sign) => sign.x === hint && sign !== throwing);
    if (!signs.length) return;
    const lines = [signs.map((sign) => t((menu.touch && sign.touch) || sign.text)).join(' ')];
    if (hint === 1130) lines.push(...lesson);
    plate(c, lines, hint + 90, Math.max(...signs.map((sign) => sign.y)) + 6, hintAlpha, false, true);
  }

  // ---------- Chalk drawings ----------
  // Lines are wobbly and laid twice, as a small hand with a stick of chalk does.
  function stroke(c, points, colour, seed) {
    for (let pass = 0; pass < 2; pass++) {
      c.strokeStyle = colour;
      c.lineWidth = pass ? 0.8 : 1.9;
      c.globalAlpha = pass ? 0.55 : 0.85;
      c.beginPath();
      let n = seed + pass * 31;
      points.forEach(([x, y], i) => {
        const jx = (noise(n++) - 0.5) * 1.8, jy = (noise(n++) - 0.5) * 1.8;
        if (!i) return c.moveTo(x + jx, y + jy);
        const [px, py] = points[i - 1];
        c.quadraticCurveTo((px + x) / 2 + (noise(n++) - 0.5) * 3.4, (py + y) / 2 + (noise(n++) - 0.5) * 3.4, x + jx, y + jy);
      });
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  const ring = (x, y, r, from = 0, to = Math.PI * 2) =>
    Array.from({ length: 11 }, (_, i) => [x + Math.cos(mix(from, to, i / 10)) * r, y + Math.sin(mix(from, to, i / 10)) * r]);

  function child(c, x, y, tall, colour, seed, dress) {
    const neck = y - tall + 11;
    stroke(c, ring(x, y - tall + 5, 5.5), colour, seed);
    for (const dx of [-2, 2]) stroke(c, [[x + dx, y - tall + 4], [x + dx, y - tall + 5]], colour, seed + 3 + dx);
    stroke(c, ring(x, y - tall + 6, 2.6, 0.5, 2.6), colour, seed + 7);
    if (dress) {
      stroke(c, [[x, neck], [x - 8, y - 9], [x + 8, y - 9], [x, neck]], colour, seed + 9);
      for (const side of [-1, 1]) stroke(c, [[x + side * 4, y - tall + 2], [x + side * 10, y - tall + 9]], colour, seed + 11 + side);
      stroke(c, [[x - 3, y - 9], [x - 4, y]], colour, seed + 13);
      stroke(c, [[x + 3, y - 9], [x + 4, y]], colour, seed + 15);
    } else {
      stroke(c, [[x, neck], [x, y - 10]], colour, seed + 9);
      stroke(c, [[x - 6, y], [x, y - 10], [x + 6, y]], colour, seed + 13);
    }
  }

  function chalk(c, { x, art }) {
    const k = Math.max(wakeAt(x, 480), lampOn(x, 480)), y = 505;
    const tone = (rgb) => {
      const [r, g, b] = rgb;
      return `rgb(${mix(212, r, k) | 0}, ${mix(216, g, k) | 0}, ${mix(228, b, k) | 0})`;
    };
    const white = tone([255, 250, 235]), pink = tone([255, 140, 170]), blue = tone([120, 200, 255]);
    const gold = tone([255, 214, 90]), green = tone([140, 225, 140]);
    const hands = (a, b, high, seed) => stroke(c, [[a, y - high], [(a + b) / 2, y - high + 3], [b, y - high]], white, seed);
    const rays = (sx, sy, r, n, seed) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        stroke(c, [[sx + Math.cos(a) * (r + 3), sy + Math.sin(a) * (r + 3)], [sx + Math.cos(a) * (r + 8), sy + Math.sin(a) * (r + 8)]], gold, seed + i);
      }
    };
    c.save();
    c.lineCap = c.lineJoin = 'round';
    c.translate(x, 0);
    stroke(c, [[-58, y + 2], [-18, y], [22, y + 3], [58, y + 1]], green, 5);
    if (art === 'home') { // the two of them, and where they lived
      stroke(c, [[-52, y], [-52, y - 28], [-18, y - 28], [-18, y]], white, 11);
      stroke(c, [[-56, y - 27], [-35, y - 46], [-14, y - 27]], pink, 12);
      stroke(c, [[-40, y], [-40, y - 14], [-31, y - 14], [-31, y]], blue, 13);
      stroke(c, ring(-25, y - 20, 3.5), gold, 14);
      child(c, 8, y, 36, blue, 20, false);
      child(c, 32, y, 28, pink, 40, true);
      hands(8, 32, 20, 60);
      stroke(c, ring(48, y - 44, 6), gold, 70);
      rays(48, y - 44, 6, 8, 71);
    } else if (art === 'gift') { // she holds out a light to him
      child(c, -30, y, 30, pink, 100, true);
      child(c, 28, y, 38, blue, 120, false);
      stroke(c, ring(-2, y - 24, 7), gold, 140);
      rays(-2, y - 24, 7, 7, 141);
      stroke(c, [[-30, y - 20], [-12, y - 23]], white, 150);
      stroke(c, [[28, y - 22], [9, y - 24]], white, 151);
    } else if (art === 'sky') { // the moon, stars and a kite
      stroke(c, ring(-34, y - 32, 12, 0.9, 5.4), gold, 200);
      stroke(c, ring(-28, y - 32, 9, 1.3, 5), gold, 201);
      for (const [i, sx, sy] of [[0, -8, 44], [1, 8, 30], [2, -16, 16]]) {
        stroke(c, [[sx - 4, y - sy], [sx + 4, y - sy]], white, 210 + i);
        stroke(c, [[sx, y - sy - 4], [sx, y - sy + 4]], white, 220 + i);
      }
      stroke(c, [[34, y - 50], [46, y - 36], [34, y - 22], [22, y - 36], [34, y - 50], [34, y - 22]], pink, 230);
      stroke(c, [[34, y - 22], [26, y - 14], [36, y - 8], [24, y - 1]], blue, 231);
    } else if (art === 'lamps') { // someone tall with a long taper, lighting them
      for (const [i, lx] of [[0, -44], [1, 40]]) {
        stroke(c, [[lx, y], [lx, y - 36]], blue, 300 + i);
        stroke(c, [[lx - 5, y - 36], [lx + 5, y - 36], [lx + 4, y - 46], [lx - 4, y - 46], [lx - 5, y - 36]], gold, 310 + i);
      }
      child(c, 0, y, 42, white, 320, false);
      stroke(c, [[0, y - 22], [18, y - 34], [38, y - 44]], white, 340);
      child(c, -18, y, 24, pink, 360, true);
    } else { // one of the two is only half there
      child(c, -12, y, 36, blue, 400, false);
      c.setLineDash([2.5, 4]);
      child(c, 16, y, 28, pink, 420, true);
      hands(-12, 16, 20, 440);
      c.setLineDash([]);
      stroke(c, [[38, y - 40], [42, y - 45], [46, y - 40], [38, y - 30], [30, y - 40], [34, y - 45], [38, y - 40]], pink, 450);
    }
    c.restore();
  }

  // ---------- The waking world ----------
  function fountain(c, time) {
    const { x, y } = FOUNTAIN, runs = reached(x, y - 30);
    c.save();
    c.translate(x, y);
    const stone = runs ? '#97a0bd' : '#5a5e6a', dark = runs ? '#6b7392' : '#474b56';
    path(c, 'M -36 -16 L 36 -16 L 30 0 L -30 0 Z', stone, LINE, 2);
    path(c, 'M -40 -20 L 40 -20 L 40 -15 L -40 -15 Z', stone, LINE, 1.6);
    path(c, 'M -5 -20 Q -9 -34 -4 -46 L 4 -46 Q 9 -34 5 -20 Z', dark, LINE, 1.6);
    path(c, 'M -18 -52 L 18 -52 Q 12 -43 0 -43 Q -12 -43 -18 -52 Z', stone, LINE, 1.6);
    path(c, 'M -20 -8 Q -10 -4 0 -8 Q 10 -4 20 -8', null, dark, 1.6);
    if (runs) {
      glow(c, 0, -40, 68, '150, 225, 255', 0.3);
      for (let i = 0; i < 34; i++) {
        const p = (time * 0.9 + i / 34) % 1, side = i % 2 ? 1 : -1, far = 16 + (i % 3) * 7;
        disc(c, side * p * far, -58 - Math.sin(p * Math.PI) * 24 + p * p * 40, 1.8, `rgba(200, 242, 255, ${1 - p * 0.6})`);
      }
      path(c, 'M -37 -18 L 37 -18', null, 'rgba(140, 220, 255, 0.9)', 3);
    }
    c.restore();
  }

  // Flowers come up along the tops of the road behind the colour.
  function flowers(c, camera, time) {
    let n = 0;
    for (const [x, y, w, h] of level.solids) {
      if (y < 100 || h < 30 || w < 60) continue;
      for (let at = x + 14; at < x + w - 10; at += 31) {
        n++;
        const fx = at + noise(n) * 16;
        if (fx < camera - 20 || fx > camera + view.width + 20) continue;
        const k = ease(wakeAt(fx, y));
        if (k <= 0 || noise(n + 7) < 0.25) continue;
        const tall = (7 + noise(n + 1) * 11) * k, bend = Math.sin(time * 1.6 + n) * 2;
        c.strokeStyle = '#4f9b63';
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(fx, y);
        c.quadraticCurveTo(fx - 2, y - tall * 0.6, fx + bend, y - tall);
        c.stroke();
        const colour = ['#ff9db8', '#ffd86b', '#a9bcff', '#fff4e0'][n % 4];
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2 + n;
          disc(c, fx + bend + Math.cos(a) * 2.6 * k, y - tall + Math.sin(a) * 2.6 * k, 2.1 * k, colour);
        }
        disc(c, fx + bend, y - tall, 1.4 * k, '#c9741f');
      }
    }
  }

  // Paper lanterns that rise from each of them once they remember.
  function lanterns(c, time) {
    c.save();
    for (const [n, p] of PEOPLE.entries()) {
      const k = wakeAt(p.x, 400);
      if (k <= 0) continue;
      for (let i = 0; i < 3; i++) {
        const up = (time * (0.045 + 0.012 * i) + noise(n * 3 + i)) % 1;
        const x = p.x + (i - 1) * 34 + Math.sin(time * 0.8 + n + i * 2) * 9, y = 360 - up * 340;
        c.globalAlpha = k * Math.sin(up * Math.PI);
        glow(c, x, y, 17, '255, 185, 100', 0.55);
        path(c, `M ${x - 5} ${y - 6} Q ${x} ${y - 10} ${x + 5} ${y - 6} L ${x + 3.4} ${y + 5} L ${x - 3.4} ${y + 5} Z`, '#ffc46b', '#c9741f', 0.8);
        disc(c, x, y + 2, 1.6, '#fff6d8');
      }
    }
    c.restore();
  }

  // The grey lies over sky, roofs and stone; colour opens in it from the door.
  function edge(c, r, time) {
    const o = origin(), bumps = 140;
    for (let i = 0; i <= bumps; i++) {
      const a = (i / bumps) * Math.PI * 2;
      const at = Math.max(0, r + Math.sin(a * 23 + time * 4) * 7 + Math.sin(a * 11 - time * 2.5) * 10);
      c[i ? 'lineTo' : 'moveTo'](o.x + Math.cos(a) * at, o.y + Math.sin(a) * at);
    }
    c.closePath();
  }
  function veil(c, camera, up, time) {
    const r = radius(), o = origin();
    if (r > level.width + 600) return;
    const x = camera - 4, y = view.top - up - 4, w = view.width + 8, h = view.height + 8;
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    if (r > 0) edge(c, r, time);
    c.clip('evenodd');
    const l = r > 0 ? null : lamp();
    const grey = (rgb, alpha) => {
      if (!l) return `rgba(${rgb}, ${alpha})`;
      const g = c.createRadialGradient(l.x, l.y, l.r * 0.45, l.x, l.y, l.r * 1.15);
      g.addColorStop(0, `rgba(${rgb}, 0)`);
      g.addColorStop(1, `rgba(${rgb}, ${alpha})`);
      return g;
    };
    c.globalCompositeOperation = 'saturation';
    c.fillStyle = grey('128, 128, 128', 0.94);
    c.fillRect(x, y, w, h);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = grey('14, 18, 34', 0.24);
    c.fillRect(x, y, w, h);
    c.restore();
    if (r <= 0) return;
    c.save(); // the bright edge of the waking
    c.globalCompositeOperation = 'lighter';
    for (const [width, colour] of [[46, 'rgba(255, 190, 110, 0.07)'], [18, 'rgba(255, 214, 140, 0.18)'], [3, 'rgba(255, 244, 214, 0.8)']]) {
      c.strokeStyle = colour;
      c.lineWidth = width;
      c.beginPath();
      edge(c, r, time);
      c.stroke();
    }
    for (let i = 0; i < 90; i++) { // sparks thrown off it
      const sy = -60 + noise(i) * 620, dy = sy - o.y;
      if (Math.abs(dy) >= r) continue;
      const p = (time * 0.8 + noise(i + 3)) % 1;
      const sx = o.x - Math.sqrt(r * r - dy * dy) + p * 90 + Math.sin(i + time * 3) * 8;
      disc(c, sx, sy - p * 36, 2.4 * (1 - p), `rgba(255, 232, 170, ${1 - p})`);
    }
    c.restore();
  }

  // ---------- The door ----------
  // A moth of light: the memories the door was keeping.
  function moth(c, x, y, size, flap, alpha) {
    c.globalAlpha = alpha;
    glow(c, x, y, size * 4, '255, 214, 130', 0.45);
    const open = 0.25 + Math.abs(Math.sin(flap)) * 0.75;
    for (const side of [-1, 1]) {
      oval(c, x + side * size * 0.8 * open, y - size * 0.35, size * open, size * 0.75, '#ffe6a8', side * 0.5);
      oval(c, x + side * size * 0.55 * open, y + size * 0.45, size * 0.65 * open, size * 0.45, '#ffc978', -side * 0.4);
    }
    oval(c, x, y, size * 0.18, size * 0.75, '#fffdf2');
    c.globalAlpha = 1;
  }

  function doorMagic(c, time) {
    if (gate.state !== 'opening' && !opened()) return;
    // The lantern has its moment first; the rest wakes a second before the door
    // gives.
    const early = GATE_WAKE - 1;
    const t = (gate.state === 'opening' ? gate.t : GATE_WAKE + GATE_SWING + gate.openFor) - early;
    if (t <= 0) return;
    const middle = gate.x + GATE_WIDTH / 2, mid = gate.floor - gate.height * 0.52;
    const fade = clamp(1 - (t - 1 - GATE_SWING - 2) / 1.5);
    c.save();
    c.globalCompositeOperation = 'lighter';
    if (fade > 0) {
      // Old letters wake one by one around the arch, and begin to turn.
      const letters = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊ';
      c.font = '17px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (let i = 0; i < 16; i++) {
        const lit = ease((t - 0.5 - i * 0.14) / 0.4) * fade;
        if (lit <= 0) continue;
        const a = (i / 16) * Math.PI * 2 + Math.max(0, t - 2.6) * 0.5, far = 138 + Math.sin(time * 2 + i) * 4;
        const x = middle + Math.cos(a) * far, y = mid + Math.sin(a) * far * 0.92;
        glow(c, x, y, 17, '255, 205, 110', 0.5 * lit);
        c.fillStyle = `rgba(255, 240, 195, ${lit})`;
        c.fillText(letters[i], x, y);
      }
      // Two rings drawn round it, turning against each other.
      for (const [far, way] of [[122, 1], [156, -1]]) {
        c.strokeStyle = `rgba(255, 220, 150, ${0.45 * ease((t - 1) / 1.5) * fade})`;
        c.lineWidth = 1.5;
        c.setLineDash([26, 10, 4, 10]);
        c.lineDashOffset = time * 22 * way;
        c.beginPath();
        c.ellipse(middle, mid, far, far * 0.92, 0, 0, Math.PI * 2);
        c.stroke();
      }
      c.setLineDash([]);
      // Everything loose is drawn in towards the door before it gives.
      if (t < 1 + GATE_SWING) {
        for (let i = 0; i < 46; i++) {
          const p = (t * 0.55 + noise(i)) % 1, a = noise(i + 5) * Math.PI * 2, far = (1 - p) * 300;
          disc(c, middle + Math.cos(a) * far, mid + Math.sin(a) * far * 0.7, 1 + p * 1.8, `rgba(190, 236, 255, ${p})`);
        }
      }
    }
    // Then it gives: a burst of light, and great beams.
    const since = t - 1 - GATE_SWING * 0.55;
    if (since > 0 && since < 3.4) {
      const power = Math.min(1, since / 0.5) * clamp((3.4 - since) / 2);
      glow(c, middle, mid, 130 + since * 190, '255, 238, 200', 0.85 * power);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + since * 0.22 * (i % 2 ? 1 : -1), far = 420, wide = 0.05 + noise(i) * 0.05;
        const beam = c.createRadialGradient(middle, mid, 10, middle, mid, far);
        beam.addColorStop(0, `rgba(255, 244, 205, ${0.5 * power})`);
        beam.addColorStop(1, 'rgba(255, 214, 140, 0)');
        c.fillStyle = beam;
        c.beginPath();
        c.moveTo(middle, mid);
        c.arc(middle, mid, far, a - wide, a + wide);
        c.fill();
      }
      for (let i = 0; i < 2; i++) {
        const k = (since - i * 0.35) / 1.4;
        if (k <= 0 || k >= 1) continue;
        c.strokeStyle = `rgba(255, 244, 214, ${1 - k})`;
        c.lineWidth = 10 * (1 - k) + 1;
        c.beginPath();
        c.arc(middle, mid, k * 520, 0, Math.PI * 2);
        c.stroke();
      }
    }
    c.restore();
  }

  // The flock flies just ahead of the colour, all the way down the road.
  function flock(c, time) {
    if (!touring()) return;
    const t = gate.openFor, o = origin(), r = radius();
    c.save();
    for (let i = 0; i < 70; i++) {
      const out = ease((t - i * 0.022) / 1.1);
      if (out <= 0) continue;
      const lead = -70 + noise(i) * 300;
      const x = mix(o.x, o.x - r - lead, out) + Math.sin(time * 1.7 + i) * 22;
      const high = 90 + noise(i + 9) * 300 + Math.sin(time * 2.3 + i * 1.3) * 24;
      const y = mix(o.y, high, out) - Math.max(0, t - SET_OUT - OUT) * (30 + noise(i + 2) * 70);
      moth(c, x, y, 2.6 + noise(i + 4) * 3, time * 11 + i, clamp((END - t) / 1.5));
    }
    c.restore();
  }

  // ---------- Her words, in the levels after the first ----------
  // She waits near the start, before anything that can hurt, and speaks once:
  // in her own hand, pale blue, written as it is said. In the gardens she rings
  // the first chime too, so its bridge is seen before it is needed.
  const WORDS = {
    // In the archive she sits down with a book and pats the stone beside her.
    1: { x: 492, y: 400, line: 'Glim?', write: 1, stay: 9, sits: true },
    2: { x: 215, y: 440, line: 'Listen. That one\'s mine.', write: 0.6, stay: 6, rings: 1.9 },
    // On the stair she rides the first wind, up and up again, reaching for the
    // chime tied over it.
    3: { x: 655, y: 440, line: 'Higher, Glim!', write: 1.9, stay: 7.5, rides: true },
    // In the foundry she reaches for the first fire, and it bites.
    4: { x: 270, y: 440, line: 'Ow! Sing, Glim.', write: 0, stay: 11, burns: true },
    // At the harbor she kneels at the water's edge and sets a boat on the tide.
    5: { x: 655, y: 440, line: 'Light mine, Glim.', write: 2.6, stay: 11, kneels: true },
    // In the gallery she is far down the road, her hand to a pane of ice, and
    // waits until the hero gets there.
    6: { x: 6818, y: 440, line: 'Don\'t melt it yet.', write: 2.2, stay: 10, presses: true },
    // By the clocktower door she counts the bells on her fingers, and stays to
    // see whether the open door brings seven.
    8: { x: 8110, y: 300, line: 'Is it seven yet?', write: 3.9, counts: true },
    // In the mine she stands at the edge of the first pit, over the two eyes,
    // and says back what her brother told her about the dark.
    9: { x: 862, y: 440, line: 'It\'s only waiting for a lamp.', write: 1.2, stay: 10, near: true, faces: 1 },
    // In the binding room she is at the first press with an armful of pages.
    11: { x: 1722, y: 440, line: 'So it won\'t come apart.', write: 0.4, binds: true },
    // In the catalogue she weighs the first plate with a book, hides a note in
    // the drawer that slides out, and takes the book away again.
    12: { x: 760, y: 440, line: 'Act surprised, Glim.', drawers: true },
    // At the sluice of the dome she is too light to hold it. She sets her stool
    // down by the way in and asks him to keep it for her.
    13: { x: 3405, y: 440, line: 'Save my seat, Glim.', seat: true },
  };
  // Where her feet are, this long after she appears: up and over toward the
  // chime, down, and up again.
  const ride = (age) => {
    const path = [[0, 655, 440], [0.7, 655, 440], [1.9, 602, 250], [3, 606, 264], [3.9, 650, 360],
      [5, 598, 244], [6.1, 602, 258], [9, 602, 258]];
    let k = path.findIndex(([at]) => at > age);
    if (k <= 0) k = path.length - 1;
    const [t0, x0, y0] = path[k - 1], [t1, x1, y1] = path[k], done = ease((age - t0) / (t1 - t0));
    return { x: mix(x0, x1, done), y: mix(y0, y1, done) };
  };
  // Creeping up to the fire, and then the hop back from it.
  const reach = (age, burnt) => {
    if (!burnt) return { x: mix(270, 310, ease((age - 0.8) / 1.2)), y: 440 };
    const k = clamp((age - burnt) / 0.35);
    return { x: mix(310, 252, ease(k)), y: 440 - Math.sin(k * Math.PI) * 22 };
  };
  // She cries out when the real fire next flares, and a pipe answers her.
  function burn() {
    const fire = objects.flames[0];
    if (!word.burnt && word.age > 1.8 && ((fire?.burning && !word.blazing) || word.age > 6)) {
      word.burnt = word.age;
      word.sung = 0;
    }
    word.blazing = !!fire?.burning;
    if (word.burnt && word.sung < 4 && word.age > word.burnt + 1.5 + word.sung * 0.55) {
      sound.play('pipe' + word.sung++);
      pipes[0] = 1;
    }
  }
  const RINGS_FOR = 2.6; // shorter than a thrown orb's song: hers is to be heard
  let word = null; // { age, leaving, rung, done } while she is there to be seen
  const spot = () => {
    const her = WORDS[level.index];
    if (her?.burns) return { ...her, ...reach(word?.age ?? 0, word?.burnt ?? 0) };
    return her?.rides ? { ...her, ...ride(word?.age ?? 0) } : her;
  };
  const owed = () => !!spot() && !level.relic && !level.testRoom && !objects.revisit && !objects.doorOpened(level.index);
  const presence = () => (!word || word.done ? 0 : clamp(word.age / 0.8) * (word.leaving === null ? 1 : clamp(1 - word.leaving / 1.4)));

  // Her bridge never drops whoever is standing on it.
  function holdBridge() {
    const chime = objects.chimes[0];
    if (!word?.rung || !chime?.deck || chime.left <= 0) return;
    const [x, y, w] = chime.deck;
    if (!player.dead && Math.abs(player.y + player.h - y) < 3 && player.x + player.w > x && player.x < x + w) {
      chime.left = Math.max(chime.left, 0.5);
    }
  }

  function meet() {
    holdBridge();
    if (!word || word.done || titleTime !== null) return;
    const her = spot(), waits = her?.counts && word.age > 0; // she outstays the door
    if (!owed() && !waits) { word.done = true; return; }
    if ((her.presses || her.counts || her.near || her.binds || her.seat) && word.age === 0 && Math.abs(player.x - her.x) > (her.binds ? 420 : her.seat ? 330 : 260)) return;
    if (word.age === 0) sound.bell(0);
    word.age += STEP;
    if (her.burns) burn();
    if (her.binds) { atPress(); return; }
    if (her.drawers) { atDrawer(); return; }
    if (her.seat) { atSluice(); return; }
    if (her.rings && !word.rung && word.age >= her.rings) {
      word.rung = true;
      const chime = objects.chimes[0];
      if (chime && chime.left <= 0) {
        chime.left = RINGS_FOR;
        chime.strikes++;
      }
    }
    if (word.leaving !== null) {
      if ((word.leaving += STEP) > 1.4) word.done = true;
      return;
    }
    // Long enough to read; then she goes, sooner if the hero or the light reach her.
    const near = Math.abs(player.x + player.w / 2 - her.x) < 70;
    const touched = orb.state !== 'held' && Math.hypot(orb.x - her.x, orb.y - (her.y - 35)) < 45;
    // In the foundry she stays for her tune: nothing sends her off before it.
    const done = her.counts ? gate.state === 'open' && gate.openFor > 4.5 : her.burns ? word.burnt && word.age > word.burnt + 4.4 : word.age > her.stay || (word.age > (her.presses ? 6 : her.sits ? 4.5 : 2.8) && (near || touched));
    if (done) word.leaving = 0;
  }

  // Her, sitting on a ledge with a book in her lap; her feet hang out of sight.
  // When she is asking for company she pats the stone beside her.
  function seated(c, x, y, alpha, time, pats) {
    if (alpha <= 0) return;
    c.save();
    c.beginPath();
    c.rect(x - 90, y - 140, 180, 143);
    c.clip();
    girl(c, x, y + 22, alpha, time);
    c.restore();
    c.save();
    c.globalAlpha = clamp(alpha);
    openBook(c, x - 3, y - 12, (time % 3.2) / 0.8);
    if (pats) {
      const beat = (time % 1.5) / 1.5, down = beat < 0.35 ? Math.sin((beat / 0.35) * Math.PI) : 1;
      path(c, `M ${x + 8} ${y - 22} Q ${x + 18} ${y - 20} ${x + 22} ${y - 3 - 9 * (1 - down)}`, null, 'rgba(225, 240, 252, 0.9)', 2.4);
      disc(c, x + 22, y - 3 - 9 * (1 - down), 2.4, '#e6f3fd');
      if (beat > 0.18 && beat < 0.7) {
        const k = (beat - 0.18) / 0.52;
        c.strokeStyle = `rgba(200, 232, 255, ${(1 - k) * 0.9})`;
        c.lineWidth = 1.4;
        c.beginPath();
        c.ellipse(x + 23, y, 5 + k * 13, 2 + k * 3, 0, 0, Math.PI * 2);
        c.stroke();
      }
    }
    c.restore();
  }

  function firstWord(c, time) {
    if (!word || word.done || word.age === 0) return;
    const seen = presence(), her = spot();
    // She looks to the hero, then turns to her chime and sends a spark to it.
    const chime = her.rings ? objects.chimes[0] : null;
    const sent = chime ? (word.age - (her.rings - 0.6)) / 0.6 : -1;
    if (her.sits) seated(c, her.x, her.y, seen, time, true);
    else if (her.kneels) {
      c.save();
      c.beginPath();
      c.rect(her.x - 60, her.y - 140, 120, 141);
      c.clip();
      girl(c, her.x, her.y + 16, seen, time, 1);
      c.restore();
    } else if (her.binds) herAtPress(c, her, seen, time);
    else if (her.drawers) herAtDrawer(c, her, seen, time);
    else if (her.seat) herAtSluice(c, her, seen, time);
    else if (her.presses) {
      girl(c, her.x, her.y, seen, time, 1);
      c.save(); // her arm, up to the ice
      c.globalAlpha = seen * clamp((word.age - 0.8) / 0.6);
      path(c, `M ${her.x + 5} ${her.y - 38} Q ${her.x + 16} ${her.y - 40} ${PANE.x - 10} ${PANE.y - 50}`, null, '#e6f3fd', 3);
      c.restore();
    } else girl(c, her.x, her.y, seen, time, her.faces ?? ((sent > 0 && sent < 2.5) || (her.burns && !word.burnt) ? 1 : -1));
    if (her.burns && word.burnt) glow(c, her.x - 6, her.y - 42, 9, '255, 120, 60', seen * (0.55 + 0.35 * Math.sin(time * 9))); // the sore finger
    if (sent > 0 && sent < 1) {
      const sx = mix(her.x + 4, chime.x, sent), sy = mix(her.y - 45, chime.y, sent) - Math.sin(sent * Math.PI) * 40;
      glow(c, sx, sy, 16, '190, 230, 255', 0.9);
      disc(c, sx, sy, 2.6, '#f4fbff');
    }
    if (her.counts) counted(c, her, seen);
    const text = t(her.line);
    const from = her.burns ? (word.burnt ? word.burnt + 0.35 : Infinity)
      : her.drawers || her.seat ? (word.stage === 'say' ? word.since + 0.2 : Infinity) : her.write;
    const written = ease((word.age - from) / 1.1);
    if (written <= 0) return;
    c.save();
    c.globalAlpha = seen;
    c.font = handwriting(text, 27);
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    // On the stair the words stand to her other side, clear of the chime.
    const wide = c.measureText(text).width, x = her.x - wide / 2 + (her.rides ? 140 : her.binds ? -64 : 6), y = her.y - (her.rides ? 62 : her.presses || her.drawers || her.seat ? 150 : her.binds ? 98 : 92);
    c.beginPath();
    c.rect(x - 8, y - 40, (wide + 18) * written, 58);
    c.clip();
    c.shadowColor = 'rgba(120, 205, 255, 0.95)';
    c.shadowBlur = 10 * view.scale;
    c.fillStyle = '#d8f1ff';
    c.fillText(text, x, y);
    c.restore();
  }

  // Her handwriting. Segoe Script draws ć, č and đ wrongly, so words that have
  // one are written in Segoe Print.
  const handwriting = (text, size) => (/[čćđČĆĐ]/.test(text)
    ? `italic ${size - 2}px "Segoe Print", "Bradley Hand", cursive`
    : `italic ${size}px "Segoe Script", "Bradley Hand", "Snell Roundhand", cursive`);

  function counted(c, her, seen) {
    c.save();
    c.font = handwriting(['four', 'five', 'six'].map(t).join(), 20);
    c.textAlign = 'center';
    c.fillStyle = '#d8f1ff';
    c.shadowColor = 'rgba(120, 205, 255, 0.95)';
    c.shadowBlur = 10 * view.scale;
    ['four', 'five', 'six'].forEach((number, i) => {
      c.globalAlpha = seen * clamp((word.age - 0.6 - i * 0.9) / 0.4) * (1 - clamp((word.age - 3.6) / 0.5));
      c.fillText(t(number), her.x - 52 + i * 52, her.y - 88 - i * 12);
    });
    c.restore();
  }

  // ---------- Level 2: the reading lamps ----------
  // Where the city sat down to read. Each stand is dark until a resting light is
  // beside it; when the door opens they all take light again, nearest first.
  const STANDS = [[230, 440], [880, 440], [1400, 440], [2200, 440], [2720, 440], [3520, 440],
    [3960, 440], [4640, 440], [4940, 440], [5110, 440], [5300, 300]];
  const WAKES = 4.3; // seconds from the open door until the last one burns
  let glows = [], read = false; // how brightly each burns; whether passed before
  let touched = []; // bells a resting orb is beside now

  const reading = () => level.index === 1 && !level.relic && !level.testRoom;
  const relighting = () => reading() && !read && gate.state === 'open' && !gate.quiet;

  function tend() {
    if (!reading()) return;
    const order = STANDS.map((_, i) => i).sort((a, b) => STANDS[b][0] - STANDS[a][0]); // from the door
    order.forEach((i, rank) => {
      const [x, y] = STANDS[i];
      const beside = orb.state === 'resting' && Math.hypot(orb.x - x, orb.y - (y - 45)) < lightRadius() * 1.15;
      const awake = read || (gate.state === 'open' && gate.quiet) || (relighting() && gate.openFor > 0.5 + rank * 0.3);
      const before = glows[i];
      glows[i] = clamp(before + (awake || beside ? STEP * 2.2 : -STEP * 1.6));
    });
  }

  // A lectern with an open book, and a small brass lamp bent over its pages.
  function stand(c, [x, y], i, time, lit = glows[i] ?? 0) {
    const k = ease(lit);
    c.save();
    c.translate(x, y);
    const up = x === TALL_STAND ? 28 : 0;
    path(c, `M -11 0 L 11 0 L 8 -5 L -8 -5 Z M -4 -5 L 4 -5 L 3 ${-30 - up} L -3 ${-30 - up} Z`, '#2b2547', '#1a1630', 1);
    if (up) { // and before it, a crate worn by two small feet
      path(c, 'M -46 0 L -13 0 L -13 -26 L -46 -26 Z', '#8a6138', '#1a1630', 1.6);
      path(c, 'M -46 -17 L -13 -17 M -46 -9 L -13 -9', null, '#5c3f24', 1.4);
      path(c, 'M -43 -3 L -16 -23', null, '#a87c4a', 3);
      for (const [nx, ny] of [[-43, -23], [-16, -23], [-43, -3], [-16, -3]]) disc(c, nx, ny, 1.2, '#2b2320');
      path(c, 'M -39 -26 q 4 -2.5 8 0 M -27 -26 q 4 -2.5 8 0', null, '#e6d6ac', 1.6);
      c.translate(0, -up);
    }
    path(c, 'M -19 -30 L 19 -34 L 20 -30 L -18 -26 Z', '#4a3a55', '#1a1630', 1);
    // The book: two pages, one of them lifting when the lamp is lit.
    const page = k > 0.02 ? '#f2e6c4' : '#8d87a3';
    path(c, 'M -16 -32 Q -8 -37 0 -33 L 0 -30 Q -8 -33 -16 -29 Z', page, '#1a1630', 0.8);
    path(c, 'M 0 -33 Q 8 -39 16 -35 L 16 -32 Q 8 -35 0 -30 Z', page, '#1a1630', 0.8);
    if (k > 0.02) {
      const turn = (time * 0.35 + i * 0.29) % 1;
      if (turn < 0.3) {
        const a = Math.PI * (turn / 0.3);
        path(c, `M 0 -32 Q ${Math.cos(a) * 8} ${-36 - Math.sin(a) * 12} ${Math.cos(a) * 14} ${-33 - Math.sin(a) * 9}`, null, `rgba(255, 244, 214, ${k})`, 1.4);
      }
    }
    // The lamp: a curved stem and a green glass shade.
    path(c, 'M 17 -32 C 25 -44 22 -62 6 -60', null, '#1a1630', 3.6);
    path(c, 'M 17 -32 C 25 -44 22 -62 6 -60', null, k > 0.02 ? '#c9a55c' : '#6d6488', 1.8);
    if (k > 0) {
      c.globalCompositeOperation = 'lighter';
      const g = c.createLinearGradient(0, -55, 0, -28);
      g.addColorStop(0, `rgba(255, 214, 130, ${0.5 * k})`);
      g.addColorStop(1, 'rgba(255, 190, 90, 0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-5, -55); c.lineTo(11, -57); c.lineTo(22, -30); c.lineTo(-20, -28);
      c.fill();
      glow(c, 3, -55, 46, '255, 200, 110', 0.34 * k);
      for (let m = 0; m < 4; m++) { // a word or two, rising off the page
        const p = (time * 0.22 + m / 4 + i * 0.13) % 1;
        disc(c, -9 + m * 6 + Math.sin(time + m * 2) * 3, -36 - p * 38, 1.3 * (1 - p), `rgba(255, 232, 170, ${(1 - p) * k})`);
      }
      c.globalCompositeOperation = 'source-over';
    }
    path(c, 'M -6 -54 Q 3 -67 12 -56 Z', k > 0.4 ? '#7fd6a2' : '#3f4f63', '#1a1630', 1.2);
    if (k > 0) disc(c, 3, -55, 2.6, `rgba(255, 244, 205, ${k})`);
    c.restore();
  }

  // ---------- Level 3: the chimes ----------
  // Little bells hang all through the gardens, silent. When the door opens they
  // sound one after another, from the door back to the start, and the great
  // chimes answer: their bridges return, and this time they stay.
  const BELLS = [[300, 236], [1180, 214], [2120, 224], [3140, 210], [3620, 246],
    [4420, 196], [4980, 184], [5110, 214], [5240, 178]];
  const GREAT = [3.1, 1.8, 0.5, 1.2]; // when each great chime answers (the last is the tower's)
  let bells = [], answered = [], replied = [];

  const gardens = () => level.index === 2 && !level.relic && !level.testRoom;
  const ringingBack = () => gardens() && !read && gate.state === 'open' && !gate.quiet;

  function peal() {
    if (!gardens()) return;
    const whole = read || (gate.state === 'open' && gate.quiet);
    BELLS.forEach(([x, y], i) => {
      const beside = orb.state === 'resting' && Math.hypot(orb.x - x, orb.y - y) < lightRadius();
      const awake = whole || (ringingBack() && gate.openFor > 0.3 + (BELLS.length - 1 - i) * 0.4);
      const before = bells[i];
      bells[i] = clamp(before + (awake || beside ? STEP * 2.5 : -STEP * 1.6));
      // Each has its own note; a light brought close draws it out too.
      if ((beside && !touched[i]) || (!beside && !whole && before === 0 && bells[i] > 0)) sound.bell(i);
      touched[i] = beside;
    });
    objects.chimes.forEach((chime, i) => {
      if (!whole && !(ringingBack() && gate.openFor > GREAT[i])) return;
      if (!whole && !answered[i]) chime.strikes++;
      answered[i] = chime.kept = true;
      chime.left = chime.time;
    });
  }

  // A small bell on its cord, with a slip of paper to catch the wind.
  function littleBell(c, [x, y], i, time) {
    const k = ease(bells[i] ?? 0), sway = Math.sin(time * (1.3 + k * 2.4) + i * 2) * (1.5 + k * 3);
    c.save();
    path(c, `M ${x} ${y - 70} Q ${x} ${y - 36} ${x + sway} ${y - 9}`, null, '#14262b', 1.4);
    if (k > 0) glow(c, x + sway, y, 34, '255, 214, 130', 0.5 * k);
    c.translate(x + sway, y - 9);
    c.rotate(-sway * 0.04);
    path(c, 'M -3 0 Q -8 2 -8 12 L -10 15 L 10 15 L 8 12 Q 8 2 3 0 Z', k > 0.4 ? '#ffe3a0' : '#4f6a62', '#14262b', 1.3);
    disc(c, 0, 17.5, 2.2, k > 0.4 ? '#fff6da' : '#3d544e');
    path(c, `M 0 19 L ${sway * 0.5} 25`, null, '#14262b', 0.9);
    path(c, `M ${sway * 0.5 - 3} 25 L ${sway * 0.5 + 3} 25 L ${sway + 3} 38 L ${sway - 3} 38 Z`,
      k > 0.4 ? '#f4ead0' : '#6d8079', '#14262b', 0.8);
    c.restore();
  }

  // ---------- Level 4: the wind stair ----------
  // One chime is tied too high for anyone to reach, its mouth bound shut with a
  // pale blue thread. It will not sound until much later in the story.
  const TIED = { x: 548, y: 172 }; // beside the wind, and above any jump
  // Windows in the stone of the stair, dark. A resting light finds someone home;
  // when the door opens they light up one by one, from the top down.
  const PANES = [[160, 488], [430, 488], [770, 300], [900, 372], [1200, 488], [1720, 488], [2680, 488],
    [3120, 488], [4080, 488], [4340, 488], [4620, 488], [4970, 330], [5090, 262], [5220, 346], [5320, 276]];
  let panes = [], kindled = false;

  const stairs = () => level.index === 3 && !level.relic && !level.testRoom;
  const windowing = () => stairs() && !read && gate.state === 'open' && !gate.quiet;

  function light() {
    if (!stairs()) return;
    const whole = read || (gate.state === 'open' && gate.quiet);
    if (windowing() && !kindled) { kindled = true; sound.play('kindle'); }
    PANES.forEach(([x, y], i) => {
      const beside = orb.state === 'resting' && Math.hypot(orb.x - x, orb.y - y) < lightRadius() * 1.25;
      const awake = whole || (windowing() && gate.openFor > 0.4 + (PANES.length - 1 - i) * 0.24);
      const before = panes[i] ?? 0;
      panes[i] = clamp(before + (awake || beside ? STEP * 2.4 : -STEP * 1.4));
      if (windowing() && before === 0 && panes[i] > 0) sound.bell(PANES.length - 1 - i);
    });
  }

  function pane(c, [x, y], i) {
    const k = ease(panes[i] ?? 0);
    c.save();
    c.translate(x, y);
    if (k > 0) glow(c, 0, 0, 46, '255, 196, 110', 0.42 * k);
    const arch = 'M -13 20 L -13 -8 Q -13 -22 0 -22 Q 13 -22 13 -8 L 13 20 Z';
    path(c, arch, '#241a2c', null);
    if (k > 0) {
      c.globalAlpha = k;
      path(c, arch, '#ffd489', null);
      // Someone at the sill, in every other one.
      if (i % 2) path(c, 'M -6 20 Q -6 8 0 7 Q 6 8 6 20 Z M 0 -3 a 4.5 4.5 0 1 0 0.1 0 Z', '#8a5a4e', null);
      c.globalAlpha = 1;
    }
    path(c, arch, null, '#1b1322', 2.2);
    path(c, 'M 0 -22 L 0 20 M -13 -1 L 13 -1', null, '#1b1322', 1.4);
    path(c, 'M -16 20 L 16 20 L 14 25 L -14 25 Z', '#6b5366', '#1b1322', 1.2);
    c.restore();
  }

  function tiedChime(c, time) {
    const { x, y } = TIED;
    // It trembles when a light comes close, and stays silent.
    const near = !orbless && orb.state !== 'held' && Math.hypot(orb.x - x, orb.y - y) < 80;
    const sway = near ? Math.sin(time * 13) * 3.5 : Math.sin(time * 1.6) * 2.5;
    c.save();
    path(c, `M ${x} -40 Q ${x} ${y - 40} ${x + sway} ${y - 12}`, null, '#1c1422', 1.6);
    glow(c, x + sway, y, near ? 44 : 26, '190, 230, 255', near ? 0.5 : 0.22);
    c.translate(x + sway, y - 12);
    c.rotate(-sway * 0.03);
    path(c, 'M -4 0 Q -11 3 -11 17 L -14 21 L 14 21 L 11 17 Q 11 3 4 0 Z', '#c9b27a', '#1c1422', 1.5);
    disc(c, 0, 24, 2.6, '#8d7a50');
    // The thread, wound round its mouth, with two ends loose in the wind.
    path(c, 'M -12 16 L 12 13 M -12 19 L 12 17', null, '#bfe9ff', 2);
    path(c, `M 11 15 q 8 ${2 + sway} 13 ${9 + sway} M 11 15 q 5 7 ${6 + sway} 17`, null, '#bfe9ff', 1.3);
    c.restore();
  }

  // ---------- Level 5: the foundry ----------
  // Copper pipes stand along the works. Each still holds one note of the song
  // he sang her; a resting light draws it out. When the door opens they give
  // the whole song back, from the door to the start, and the furnace catches.
  const PIPES = [[180, 440], [720, 440], [1110, 440], [1880, 440], [2700, 440], [3700, 440],
    [4390, 760], [5500, 760], [6150, 440], [7370, 440], [8140, 440], [8750, 440]];
  const PRINT = { x: 372, y: 474 };
  const FURNACE = { x: 9040, y: 300 }; // on the last ledge, beside the way out
  let pipes = [], drawn = [], sung = [], furnace = 0;

  const works = () => level.index === 4 && !level.relic && !level.testRoom;
  const firing = () => works() && !read && gate.state === 'open' && !gate.quiet;

  function forge() {
    if (!works()) return;
    const whole = read || (gate.state === 'open' && gate.quiet);
    PIPES.forEach(([x, y], i) => {
      const rank = PIPES.length - 1 - i; // its place in the song, sung from the door
      const beside = orb.state === 'resting' && Math.hypot(orb.x - x, orb.y - (y - 45)) < lightRadius();
      const waking = firing() && gate.openFor > 0.4 + rank * 0.34;
      if ((beside && !drawn[i]) || (waking && !sung[i])) {
        sound.play('pipe' + rank);
        pipes[i] = 1;
      }
      drawn[i] = beside;
      sung[i] = waking;
      pipes[i] = Math.max(whole || waking || beside ? 0.6 : 0, (pipes[i] ?? 0) - STEP * 0.7);
    });
    furnace = clamp(furnace + (whole || (firing() && gate.openFor > 2.6) ? STEP * 1.2 : -STEP));
  }

  function pipe(c, [x, y], i, time) {
    const k = clamp(pipes[i] ?? 0);
    c.save();
    c.translate(x, y);
    const metal = k > 0.05 ? '#d98a4e' : '#7a4a40';
    path(c, 'M -8 0 L -8 -44 Q -8 -56 4 -58 L 4 -44 Q 6 -44 6 -40 L 6 0 Z', metal, '#1f1215', 1.6);
    path(c, 'M 2 -62 Q 16 -64 18 -52 L 18 -40 Q 16 -30 2 -40 Z', metal, '#1f1215', 1.6);
    oval(c, 17, -46, 3.4, 9, '#1f1215');
    for (const h of [-10, -34]) path(c, `M -10 ${h} L 8 ${h}`, null, '#e8b07a', 2.2);
    if (k > 0) {
      glow(c, 18, -46, 34, '255, 180, 100', 0.55 * k);
      c.strokeStyle = `rgba(255, 224, 180, ${k})`;
      c.lineWidth = 1.4;
      for (let n = 0; n < 2; n++) { // notes leaving its mouth
        const p = (time * 0.6 + n * 0.5 + i * 0.17) % 1, nx = 24 + p * 26, ny = -48 - p * 34 + Math.sin(p * 9) * 4;
        c.globalAlpha = (1 - p) * k;
        disc(c, nx, ny, 3, '#ffe0b4');
        c.beginPath(); c.moveTo(nx + 3, ny); c.lineTo(nx + 3, ny - 11); c.lineTo(nx + 8, ny - 8); c.stroke();
      }
    }
    c.restore();
  }

  // Her fingerprint in the soot, small, by the first fire.
  function print(c, time) {
    const { x, y } = PRINT;
    const near = orb.state === 'resting' && Math.hypot(orb.x - x, orb.y - y) < lightRadius() * 1.4;
    c.save();
    c.translate(x, y);
    c.rotate(-0.25);
    oval(c, 0, 0, 11, 14, 'rgba(20, 8, 8, 0.55)');
    c.strokeStyle = near || read ? `rgba(255, 160, 90, ${0.75 + 0.25 * Math.sin(time * 5)})` : 'rgba(214, 130, 90, 0.6)';
    c.lineWidth = 1.2;
    for (let r = 2; r <= 9; r += 2.3) {
      c.beginPath();
      c.ellipse(0, 1, r * 0.8, r * 1.1, 0, Math.PI * (0.85 + r * 0.02), Math.PI * (2.5 - r * 0.03));
      c.stroke();
    }
    c.restore();
  }

  function greatFire(c, time) {
    const { x, y } = FURNACE;
    c.save();
    c.translate(x, y);
    const mouth = 'M -56 -8 L -56 -68 Q -56 -112 0 -112 Q 56 -112 56 -68 L 56 -8 Z';
    path(c, mouth, '#160b0d', null);
    if (furnace > 0) {
      glow(c, 0, -52, 190, '255, 130, 50', 0.5 * furnace);
      c.save();
      c.clip(new Path2D(mouth));
      for (let n = 0; n < 9; n++) {
        const fx = -48 + n * 12, tall = (38 + noise(n) * 34 + Math.sin(time * 9 + n * 2) * 12) * furnace;
        path(c, `M ${fx - 11} -8 Q ${fx - 8} ${-8 - tall * 0.5} ${fx + Math.sin(time * 6 + n) * 5} ${-8 - tall} Q ${fx + 9} ${-8 - tall * 0.5} ${fx + 11} -8 Z`,
          n % 2 ? '#ffb347' : '#ff7a2e', null);
      }
      c.restore();
    }
    for (let bar = -40; bar <= 40; bar += 16) path(c, `M ${bar} -8 L ${bar} -${bar * bar > 900 ? 92 : 108}`, null, '#2a1a1c', 3);
    path(c, mouth, null, '#8a5a48', 7);
    path(c, mouth, null, '#1f1215', 2);
    path(c, 'M -68 0 L 68 0 L 62 -9 L -62 -9 Z', '#6b4a48', '#1f1215', 1.5);
    c.restore();
  }

  // ---------- Level 6: the old harbor ----------
  // She has set her own boat on the tide. Others wait dark on the stone: a
  // light rested beside one gives it a spark, and it slides into the water and
  // floats. When the door opens the harbor lamps light, from the door back.
  // Each boat: where it waits, where it floats, and which tide carries it.
  const BOATS = [[470, 440, 760, 0], [1440, 440, 1300, 0], [2060, 440, 2150, 1],
    [3560, 440, 3660, 2], [5270, 440, 5340, 4], [6540, 440, 6640, 3]];
  const LAMPS = [[560, 440], [1560, 440], [2560, 300], [3180, 440], [4330, 440], [5050, 440],
    [6080, 440], [7300, 440], [7500, 300], [7640, 300]];
  let boats = [], lamps = [], herBoat = 0;

  const harbor = () => level.index === 5 && !level.relic && !level.testRoom;
  const landing = () => harbor() && !read && gate.state === 'open' && !gate.quiet;

  // How long after the door opens a lamp catches: the one by the door first.
  const catches = (i) => 0.4 + (LAMPS.length - 1 - i) * 0.35;

  function sail() {
    if (!harbor()) return;
    const whole = read || (gate.state === 'open' && gate.quiet);
    // Hers stays on the water once set down, long after she has gone.
    if (herBoat > 0 || (word && !word.done && word.age > 1.2)) herBoat += STEP;
    BOATS.forEach(([x, y], i) => {
      // One left dark takes light with the lamp nearest it, and sails.
      const near = LAMPS.reduce((best, [lx], n) => (Math.abs(lx - x) < Math.abs(LAMPS[best][0] - x) ? n : best), 0);
      if (boats[i] !== null) boats[i] += STEP;
      else if (whole || (landing() && gate.openFor > catches(near))) boats[i] = whole ? 9 : 0;
      else if (orb.state === 'resting' && Math.hypot(orb.x - x, orb.y - (y - 10)) < lightRadius()) {
        boats[i] = 0;
        sound.play('kindle');
      }
    });
    LAMPS.forEach((_, i) => {
      const rank = LAMPS.length - 1 - i; // the one by the door comes first
      const lit = whole || (landing() && gate.openFor > catches(i));
      if (lit && !whole && !lamps[i]) sound.bell(rank);
      lamps[i] = clamp((lamps[i] ?? 0) + (lit ? STEP * 2 : -STEP * 2));
    });
  }

  // A folded paper boat, its keel at (x, y).
  function paperBoat(c, x, y, spark, time, tilt = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    if (spark) glow(c, 0, -10, 44, '255, 210, 130', 0.55 * spark);
    const paper = spark ? '#fff3d6' : '#8f9cab', fold = spark ? '#e8cf9e' : '#6e7c8d';
    path(c, 'M -3 -9 L 1 -23 L 8 -9 Z', paper, '#111a2e', 1.2);
    path(c, 'M -18 -10 L 18 -10 L 10 0 L -10 0 Z', paper, '#111a2e', 1.2);
    path(c, 'M -18 -10 L -4 -10 L -10 0 Z', fold, '#111a2e', 1.2);
    path(c, 'M 18 -10 L 4 -10 L 10 0 Z', fold, '#111a2e', 1.2);
    if (spark) {
      glow(c, 2, -15, 11, '255, 236, 170', spark);
      disc(c, 2, -15, 2.6 + Math.sin(time * 7) * 0.6, '#fffbe8');
    }
    c.restore();
  }

  function harborLamp(c, [x, y], i) {
    const k = ease(lamps[i] ?? 0);
    c.save();
    c.translate(x, y);
    path(c, 'M -3 0 L -2 -86 L 2 -86 L 3 0 Z', '#1d3038', '#111a2e', 1.2);
    path(c, 'M -2 -82 L 14 -90 L 16 -86 L -2 -76 Z', '#1d3038', '#111a2e', 1.2);
    if (k > 0) glow(c, 14, -72, 90, '255, 196, 100', 0.55 * k);
    path(c, 'M 7 -84 L 21 -84 L 18 -64 L 10 -64 Z', k > 0.4 ? '#ffd98a' : '#33484f', '#111a2e', 1.2);
    path(c, 'M 5 -84 L 23 -84 L 14 -92 Z', '#1d3038', '#111a2e', 1.2);
    c.restore();
  }

  // On the stone: the lamps, and the boats still dark and calling.
  function quay(c, time) {
    LAMPS.forEach((at, i) => harborLamp(c, at, i));
    const l = carried();
    BOATS.forEach(([x, y], i) => {
      if (boats[i] !== null) return;
      paperBoat(c, x, y, 0, time);
      if (l && gate.state !== 'open') heartbeat(c, x, y - 10, l, 1, time);
    });
  }

  // On the water, drawn over it: they ride their tide up and down.
  function afloat(c, time) {
    const surface = (tide) => objects.tides[tide].surface + 3;
    const rock = (x) => Math.sin(time * 2 + x) * 0.08;
    BOATS.forEach(([x, y, to, tide], i) => {
      if (boats[i] === null) return;
      const k = clamp((boats[i] - 0.5) / 1.1); // a spark, then a hop off the stone
      paperBoat(c, mix(x, to, k) + (k === 1 ? Math.sin(time * 0.7 + x) * 14 : 0),
        mix(y, surface(tide), k) - Math.sin(k * Math.PI) * 55,
        Math.max(clamp(boats[i] / 0.5), 0.05), time, k === 1 ? rock(x) : 0);
    });
    if (herBoat > 0) {
      const { x, y } = WORDS[5], k = clamp(herBoat / 1.2);
      paperBoat(c, x + 18 + 92 * k + Math.sin(time * 0.7) * 10, mix(y - 24, surface(0), k), 1, time, k === 1 ? rock(x) : 0);
    }
  }

  // ---------- Level 7: the frozen gallery ----------
  // He carved it so that summer could visit. Four carvings stand clear and
  // colourless: a light rested beside one fills it with summer, without melting
  // it. Her small hand stays in the ice. At the door a dark window opens on a
  // summer day, and the carvings still clear fill with it.
  const PANE = { x: 6852, y: 440 };
  const CARVINGS = [['flower', 210, 440], ['bird', 1500, 440], ['butterfly', 3450, 440], ['fish', 7560, 440]];
  // Each shape: what is drawn, and the colour summer gives it (none: a bare line).
  const SHAPES = {
    flower: [['M -2 -22 L 2 -22 L 2 0 L -2 0 Z M 0 -10 Q 14 -18 18 -8 Q 8 -4 0 -10 Z', '#4f9a54'],
      ['M 0 -44 Q 8 -60 14 -44 Q 28 -40 16 -32 Q 18 -18 4 -26 Q -8 -14 -12 -28 Q -28 -34 -14 -42 Q -10 -58 0 -44 Z', '#e8607a'],
      ['M -6 -36 a 6 6 0 1 0 12 0 a 6 6 0 1 0 -12 0 Z', '#ffd45a']],
    bird: [['M -3 -14 L -3 0 M 5 -14 L 5 0', null],
      ['M -24 -30 L -10 -30 Q -4 -46 10 -42 Q 20 -38 16 -28 Q 10 -12 -6 -14 Q -14 -18 -24 -30 Z', '#3f7fd0'],
      ['M -6 -28 Q 4 -34 10 -24 Q 2 -18 -6 -28 Z', '#8fc0f0'], ['M 16 -36 L 27 -33 L 16 -29 Z', '#f0a030'],
      ['M 8 -36 a 2 2 0 1 0 4 0 a 2 2 0 1 0 -4 0 Z', '#111a2e']],
    butterfly: [['M 0 0 L 0 -22', null],
      ['M 0 -36 Q -26 -62 -26 -42 Q -26 -30 -2 -32 Z M 0 -36 Q 26 -62 26 -42 Q 26 -30 2 -32 Z', '#f08c3a'],
      ['M -2 -30 Q -24 -28 -18 -16 Q -8 -10 0 -26 Z M 2 -30 Q 24 -28 18 -16 Q 8 -10 0 -26 Z', '#ffc65a'],
      ['M -2 -44 Q 0 -48 2 -44 L 2 -22 L -2 -22 Z M -1 -46 L -8 -56 M 1 -46 L 8 -56', '#3a2a22']],
    fish: [['M -12 0 L 12 0 L 6 -8 L -6 -8 Z', null],
      ['M -16 -28 Q -2 -50 18 -34 Q 24 -28 18 -22 Q -2 -6 -16 -28 L -28 -16 L -25 -28 L -28 -40 Z', '#2fb0a0'],
      ['M -2 -38 Q 6 -28 -2 -18', null], ['M 9 -31 a 2.2 2.2 0 1 0 4.4 0 a 2.2 2.2 0 1 0 -4.4 0 Z', '#111a2e']],
  };
  let carved = [], summer = 0, handprint = 0;

  const gallery = () => level.index === 6 && !level.relic && !level.testRoom;
  const thawing = () => gallery() && !read && gate.state === 'open' && !gate.quiet;

  function carve() {
    if (!gallery()) return;
    const whole = read || (gate.state === 'open' && gate.quiet);
    // The print stays once she has made it.
    if (word && !word.done && word.age > 1.4) handprint = clamp(handprint + STEP * 1.6);
    CARVINGS.forEach(([, x, y], i) => {
      if (carved[i] !== null) { carved[i] += STEP; return; }
      const beside = orb.state === 'resting' && Math.hypot(orb.x - x, orb.y - (y - 34)) < lightRadius();
      if (whole) carved[i] = 9;
      else if (beside || (thawing() && gate.openFor > 0.6 + i * 0.3)) { carved[i] = 0; sound.bell(i); }
    });
    summer = clamp(summer + (whole || (thawing() && gate.openFor > 0.6) ? STEP * 0.5 : -STEP));
  }

  function carving(c, [kind, x, y], i, time) {
    const k = carved[i] === null ? 0 : clamp(carved[i] / 1.2);
    c.save();
    c.translate(x, y);
    path(c, 'M -16 0 L 16 0 L 12 -7 L -12 -7 Z', '#6d86ac', '#1a2338', 1.4);
    c.translate(0, -5);
    if (k) glow(c, 0, -30, 58, '255, 214, 130', 0.45 * k);
    for (const [d, colour] of SHAPES[kind]) { // clear ice first
      path(c, d, colour ? 'rgba(190, 230, 255, 0.34)' : null, '#cfeeff', 1.6);
      if (k && colour) { // the colour rises through it, from the foot
        c.save();
        c.beginPath();
        c.rect(-34, 6 - 72 * k, 68, 72 * k);
        c.clip();
        path(c, d, colour, '#eafaff', 1.4);
        c.restore();
      }
    }
    c.globalAlpha = 0.5 + 0.5 * Math.sin(time * 2 + x);
    path(c, 'M -9 -44 L -9 -36 M -13 -40 L -5 -40', null, '#ffffff', 1.2);
    c.restore();
  }

  function icePane(c, time) {
    c.save();
    c.translate(PANE.x, PANE.y);
    path(c, 'M -26 0 L -28 -112 L -12 -132 L 14 -126 L 28 -104 L 24 0 Z', 'rgba(170, 215, 250, 0.38)', '#dff4ff', 2);
    path(c, 'M -18 -104 L -6 -118 M -20 -86 L 2 -114 M 8 -20 L 18 -34', null, 'rgba(255, 255, 255, 0.7)', 1.6);
    if (handprint > 0) {
      c.globalAlpha = handprint;
      glow(c, -8, -54, 22, '255, 232, 190', 0.5 + 0.15 * Math.sin(time * 2));
      oval(c, -8, -50, 5.5, 6.5, '#f6fdff');
      for (const [x, y, turn] of [[-15, -55, -0.8], [-12, -61, -0.35], [-7, -63, 0], [-2, -60, 0.35]]) {
        oval(c, x, y, 1.7, 4, '#f6fdff', turn);
      }
    }
    c.restore();
  }

  function summerWindow(c, time) {
    const k = ease(summer);
    const arch = 'M -46 0 L -46 -76 Q -46 -122 0 -122 Q 46 -122 46 -76 L 46 0 Z';
    c.save();
    c.translate(gate.x - 190, gate.floor - 60);
    if (k > 0) glow(c, 0, -64, 190, '255, 220, 140', 0.5 * k);
    path(c, arch, '#1c2944', null);
    if (k > 0) {
      c.save();
      c.globalAlpha = k;
      c.clip(new Path2D(arch));
      c.fillStyle = '#8fd4f5';
      c.fillRect(-46, -122, 92, 122);
      disc(c, 25, -92, 11, '#ffe27a');
      path(c, 'M -46 -30 Q -20 -58 8 -32 Q 28 -48 46 -34 L 46 0 L -46 0 Z', '#79c25a', null);
      path(c, 'M -22 -10 L -19 -46 L -25 -46 Z', '#7a5236', '#7a5236', 3);
      for (const [x, y, r] of [[-32, -52, 13], [-18, -62, 15], [-8, -49, 11]]) disc(c, x, y, r, '#3f9a4c');
      for (let i = 0; i < 6; i++) disc(c, -6 + i * 9, -8 - (i % 3) * 6, 3, i % 2 ? '#ff8aa0' : '#fff2b0');
      for (let i = 0; i < 3; i++) { // birds crossing it
        const x = ((time * 16 + i * 31) % 96) - 48, y = -98 + i * 9 + Math.sin(time * 3 + i) * 3;
        path(c, `M ${x - 5} ${y - 3} Q ${x - 2} ${y - 5} ${x} ${y} Q ${x + 2} ${y - 5} ${x + 5} ${y - 3}`, null, '#25405c', 1.4);
      }
      c.restore();
    }
    path(c, 'M 0 -122 L 0 0 M -46 -62 L 46 -62', null, '#33486c', 3);
    path(c, arch, null, '#9fb8da', 5);
    path(c, 'M -54 0 L 54 0 L 50 8 L -50 8 Z', '#6d86ac', '#1a2338', 1.4);
    c.restore();
  }

  function gallerySights(c, time) {
    summerWindow(c, time);
    icePane(c, time);
    const l = carried();
    CARVINGS.forEach((at, i) => {
      carving(c, at, i, time);
      if (l && carved[i] === null && gate.state !== 'open') heartbeat(c, at[1], at[2] - 34, l, 1, time);
    });
  }

  // ---------- Level 8: the collapse ----------
  // Nobody can stop here, so nothing waits to be lit and nobody speaks. On
  // three quiet stretches of floor the hero's shadow falls on the wall with a
  // smaller one holding its hand. At the door the fallen street stands again.
  const STRETCHES = [[300, 940], [1950, 2380], [5930, 6340]]; // no pit, spring or ram
  const HIS = new Path2D('M -6 -96 Q 26 -96 28 -68 Q 30 -50 16 -44 L 22 -20 L 16 -18 L 14 0 L 5 0 L 2 -16 L -4 -16 L -7 0 L -16 0 L -16 -18 L -30 -16 Q -20 -30 -20 -44 Q -32 -56 -26 -72 L -44 -84 Q -22 -96 -6 -96 Z');
  const STAFF = new Path2D('M -18 -46 L -34 -104 Q -36 -116 -48 -112 L -48 -104');
  const LAMP = new Path2D('M -56 -104 L -40 -104 L -42 -86 L -54 -86 Z');
  const HERS = new Path2D('M 0 -62 a 10 10 0 1 1 0.1 0 Z M -9 -58 Q -20 -44 -18 -30 L -9 -40 L -16 -6 L -6 -8 L -8 0 L -2 0 L 0 -8 L 2 0 L 8 0 L 6 -8 L 15 -6 L 7 -44 L 5 -53 Z');
  let told = [], pair = { at: -1, shown: 0, alpha: 0, step: 0, x: 0 }, rose = [];

  const collapse = () => level.index === 7 && !level.relic && !level.testRoom;
  // How far each house has risen, the one by the door first.
  const risen = (n) => (read || (gate.state === 'open' && gate.quiet) ? 1
    : gate.state === 'open' ? clamp((gate.openFor - 0.3 - n * 0.4) / 1.1) : 0);

  function flee() {
    if (!collapse()) return;
    for (let n = 0; n < 9; n++) {
      if (risen(n) > 0 && !rose[n] && !read && !gate.quiet) sound.bell(n);
      rose[n] = risen(n) > 0;
    }
    const mid = player.x + player.w / 2, moved = Math.abs(player.x - pair.x) > 0.3;
    pair.x = player.x;
    if (moved) pair.step += STEP * 11;
    const here = STRETCHES.findIndex(([a, b]) => mid > a && mid < b);
    const may = !read && !objects.revisit && gate.state !== 'open' && !player.dead;
    if (may && moved && here >= 0 && pair.at < 0 && !told[here]) { pair.at = here; pair.shown = 0; }
    if (pair.at >= 0) pair.shown += STEP;
    const on = may && pair.at >= 0 && here === pair.at && pair.shown < 3.2;
    pair.alpha = clamp(pair.alpha + (on ? STEP * 2.5 : -STEP * 1.4));
    if (pair.at >= 0 && !on && pair.alpha === 0) { told[pair.at] = true; pair.at = -1; }
  }

  function shadows(c) {
    const { alpha, step } = pair;
    const x = player.x + player.w / 2 - 128, floor = player.y + player.h;
    c.save();
    glow(c, x + 14, floor - 62, 150, '255, 170, 90', 0.42 * alpha); // light on the wall to cast them on
    c.globalAlpha = 0.62 * alpha;
    c.fillStyle = c.strokeStyle = '#170a0e';
    c.save();
    c.translate(x, floor - Math.abs(Math.sin(step)) * 3);
    c.fill(HIS);
    c.fill(LAMP);
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.stroke(STAFF);
    c.restore();
    c.translate(x + 60, floor - Math.abs(Math.sin(step + 1.4)) * 5);
    c.fill(HERS);
    c.lineWidth = 4;
    c.beginPath(); // the held hands
    c.moveTo(-40, -36);
    c.quadraticCurveTo(-22, -20, -7, -38);
    c.stroke();
    c.restore();
  }

  // The street standing up again, from the door back, its windows lighting.
  function street(c, time) {
    for (let n = 0; n < 9; n++) {
      const k = risen(n);
      if (k <= 0) continue;
      const x = gate.x - 130 - n * 150, up = 1 - Math.pow(1 - k, 3);
      const w = 104 + noise(n) * 30, top = 540 - (210 + noise(n + 3) * 100) * up;
      c.save();
      path(c, `M ${x - w / 2} 540 L ${x - w / 2} ${top} L ${x} ${top - 46} L ${x + w / 2} ${top} L ${x + w / 2} 540`, '#6b3f36', '#2a1618', 2);
      for (let row = 0; row < 3; row++) {
        for (const side of [-1, 1]) {
          const wx = x + side * w * 0.22, wy = top + 26 + row * 52, lit = clamp((k - 0.6 - row * 0.1) / 0.2);
          if (lit > 0) glow(c, wx, wy + 12, 30, '255, 196, 110', 0.5 * lit);
          path(c, `M ${wx - 9} ${wy + 26} L ${wx - 9} ${wy + 8} Q ${wx - 9} ${wy - 1} ${wx} ${wy - 1} Q ${wx + 9} ${wy - 1} ${wx + 9} ${wy + 8} L ${wx + 9} ${wy + 26} Z`,
            lit > 0.4 ? '#ffd489' : '#2e1a1e', null);
        }
      }
      if (k < 1) for (let i = 0; i < 8; i++) { // dust where it rises
        const p = (time * 1.4 + noise(i + n)) % 1;
        disc(c, x - w / 2 + noise(i * 7 + n) * w, top + 10 - p * 30, 3 + p * 5, `rgba(230, 190, 150, ${(1 - p) * (1 - k)})`);
      }
      c.restore();
    }
  }

  // ---------- Level 9: the clocktower ----------
  // Every clock stopped one minute before seven. A light rested under one winds
  // it: the gears turn and the thin hand climbs toward twelve, shakes there and
  // falls back. At the door every gear in the tower turns, and no bell rings.
  const CLOCKS = [[440, 270], [5680, 240], [8150, 102]];
  // The gears of the door: how far back from it, how high, how large.
  const GEARS = [[150, 190, 74], [290, 300, 46], [420, 130, 58], [610, 270, 92], [830, 170, 50], [990, 330, 66], [1150, 200, 84]];
  const FACE = 62;
  let clocks = [];

  const clocktower = () => level.index === 8 && !level.relic && !level.testRoom;
  const turned = () => read || (gate.state === 'open' && gate.quiet);

  function wind() {
    if (!clocktower()) return;
    CLOCKS.forEach(([x, y], i) => {
      const k = clocks[i];
      const beside = orb.state === 'resting' && Math.abs(orb.x - x) < 130 && orb.y > y - 120 && orb.y < y + 210;
      const lit = beside || gate.state === 'open' || read;
      if (lit) {
        k.on = true;
        k.run += STEP;
      }
      if (turned()) k.warm = 1;
      else if (k.on) k.warm = clamp(k.warm + STEP * 1.6);
    });
  }

  function gear(c, x, y, r, angle, colour) {
    const teeth = Math.max(8, Math.round(r / 4));
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.beginPath();
    for (let i = 0; i < teeth * 4; i++) {
      const a = (i / (teeth * 4)) * Math.PI * 2, d = i % 4 < 2 ? r : r - Math.min(9, r * 0.2);
      c.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    c.closePath();
    c.fillStyle = colour;
    c.fill();
    c.strokeStyle = '#17121c';
    c.lineWidth = 2;
    c.stroke();
    disc(c, 0, 0, r * 0.52, '#2a2436');
    c.fillStyle = colour;
    for (let i = 0; i < 3; i++) {
      c.rotate(Math.PI / 3);
      c.fillRect(-r * 0.55, -2.5, r * 1.1, 5);
    }
    disc(c, 0, 0, r * 0.16, colour);
    c.restore();
  }

  // turns: how far round the dial, from twelve.
  function clockHand(c, turns, length, width, colour) {
    const a = turns * Math.PI * 2 - Math.PI / 2;
    path(c, `M ${-Math.cos(a) * length * 0.18} ${-Math.sin(a) * length * 0.18} L ${Math.cos(a) * length} ${Math.sin(a) * length}`, null, colour, width);
  }

  function clockFace(c, [x, y], k, time) {
    c.save();
    c.translate(x, y);
    if (!k.on) glow(c, 0, 0, FACE * 2.1, '255, 178, 100', 0.5 * (Math.max(0, Math.sin(time * 4.2)) ** 3 + 0.25));
    if (k.warm) glow(c, 0, 0, FACE * 2.4, '255, 206, 120', 0.45 * k.warm);
    const awake = k.warm > 0.5, metal = awake ? '#c99a4c' : '#5f536a';
    gear(c, -FACE * 0.94, FACE * 0.6, FACE * 0.5, k.run * 1.4, metal);
    gear(c, FACE * 0.98, -FACE * 0.44, FACE * 0.38, -k.run * 1.9, metal);
    disc(c, 0, 0, FACE + 7, '#6e5a3c');
    disc(c, 0, 0, FACE, awake ? '#f6e4bd' : '#9b93a8');
    for (let i = 0; i < 12; i++) {
      c.save();
      c.rotate((i / 12) * Math.PI * 2);
      c.fillStyle = '#2a2232';
      c.fillRect(-1.5, -FACE + 5, 3, i === 7 ? 15 : 9);
      c.restore();
    }
    clockHand(c, (6 + 59 / 60) / 12, FACE * 0.52, 6, '#1c1626');
    clockHand(c, 59 / 60, FACE * 0.8, 4, '#1c1626');
    if (k.warm) { // climbing, shaking at the top, falling back
      const p = (k.run * 0.36) % 1;
      const at = p < 0.75 ? 0.8 + 0.188 * (p / 0.75) : p < 0.9 ? 0.988 + Math.sin(time * 40) * 0.006 : 0.988 - 0.188 * ((p - 0.9) / 0.1);
      clockHand(c, at, FACE * 0.84, 2, '#c0392b');
    }
    disc(c, 0, 0, 5, '#6e5a3c');
    c.restore();
  }

  function tower(c, time) {
    GEARS.forEach(([back, y, r], i) => {
      const k = turned() ? 1 : gate.state === 'open' ? clamp((gate.openFor - 0.3 - i * 0.35) / 0.8) : 0;
      if (!k) return;
      c.save();
      c.globalAlpha = k;
      glow(c, gate.x - back, y, r * 1.9, '255, 200, 110', 0.28);
      gear(c, gate.x - back, y, r, (i % 2 ? -1 : 1) * Math.floor(time * 2) * (6 / r), '#a67e42');
      c.restore();
    });
    const l = carried();
    CLOCKS.forEach((at, i) => {
      clockFace(c, at, clocks[i], time);
      if (l && !clocks[i].on) heartbeat(c, at[0], at[1], l, 1, time);
    });
  }

  // ---------- Level 10: the black mine ----------
  // Two pale eyes look up from the pits; they close when the light comes near
  // and never do anything more. Stone miners wake beside a resting light, but
  // their lamps stay dark, so that the lurkers are as dangerous as ever, until
  // the door opens: then every lamp burns, and a whole crew far up the shaft.
  const MINERS = [[430, 440, 1], [1900, 440, -1], [3760, 440, 1], [5300, 440, -1], [6480, 440, 1], [7180, 300, 1]];
  const EYES = [[960, 478], [3290, 478], [6100, 478]];
  let miners = [], lids = []; // how far each has woken; how far each pair is shut

  const mine = () => level.index === 9 && !level.relic && !level.testRoom;
  // Seconds of lamplight: from the open door, or long ago in a level passed.
  const lampsFor = () => (read || (gate.state === 'open' && gate.quiet) ? 99 : gate.state === 'open' ? gate.openFor : 0);
  const burning = (i) => clamp((lampsFor() - 0.3 - (MINERS.length - 1 - i) * 0.4) / 0.6);

  function delve() {
    if (!mine()) return;
    MINERS.forEach(([x, y], i) => {
      const beside = orb.state === 'resting' && Math.hypot(orb.x - x, orb.y - (y - 40)) < lightRadius();
      if (read || (gate.state === 'open' && gate.quiet)) miners[i] = 1;
      else if (miners[i] || beside) miners[i] = clamp(miners[i] + STEP * 1.4);
    });
    const l = carried();
    EYES.forEach(([x, y], i) => {
      const near = gate.state !== 'open' && l && Math.hypot(l.x - x, l.y - y) < 170;
      lids[i] = clamp(lids[i] + (near ? STEP * 2.5 : -STEP * 0.8));
    });
  }

  // Head bowed until the light wakes him.
  function miner(c, i, lamp) {
    const [x, y, face] = MINERS[i], k = miners[i], line = '#15111c';
    c.save();
    c.translate(x, y);
    c.scale(face, 1);
    path(c, 'M 18 0 L 30 -46', null, '#7d6a54', 4); // the pick
    path(c, 'M 20 -46 Q 31 -54 42 -44', null, '#9aa0b4', 4);
    path(c, 'M -14 0 L -12 -24 Q -16 -46 0 -50 Q 18 -48 14 -24 L 15 0 L 5 0 L 2 -14 L -3 -14 L -6 0 Z', '#8b8599', line, 2);
    path(c, 'M 8 -36 Q 20 -32 24 -28', null, '#8b8599', 7);
    c.translate(0, -52);
    c.rotate((1 - k) * 0.42);
    path(c, 'M -10 0 a 10 10 0 1 0 20 0 a 10 10 0 1 0 -20 0 Z', '#a7a1b4', line, 2);
    path(c, 'M -13 -4 Q -12 -19 1 -19 Q 13 -18 14 -4 Z', '#6e6478', line, 2);
    path(c, 'M 9 -13 a 4 4 0 1 0 8 0 a 4 4 0 1 0 -8 0 Z', lamp ? '#ffe2a0' : '#3a3444', line, 2);
    if (k > 0.3) {
      c.fillStyle = `rgba(255, 226, 160, ${k})`;
      for (const ex of [1, 7]) c.fillRect(ex, -1, 3, 2.5);
    } else path(c, 'M 0 1 L 4 1 M 6 1 L 10 1', null, '#3a3444', 1.4);
    c.restore();
  }

  // The rest of the crew, far off: ledges up the shaft, lit from the deepest.
  function shaft(c, time) {
    for (let row = 0; row < 6; row++) {
      const small = 1 - row * 0.11;
      for (let i = 0; i < 9; i++) {
        const n = row * 9 + i;
        const k = clamp((lampsFor() - 0.5 - row * 0.45 - noise(n) * 0.5) / 0.5);
        if (!k) continue;
        c.save();
        c.translate(gate.x - 150 - i * 108 - noise(n + 40) * 60, 392 - row * 66 + noise(n + 80) * 18);
        c.scale(small, small);
        c.globalAlpha = k * (0.9 - row * 0.07);
        path(c, 'M -26 22 L 26 22', null, '#4a3f55', 3);
        path(c, 'M -6 22 L -5 8 Q -8 -2 0 -3 Q 9 -2 6 8 L 7 22 Z', '#5d5468', null);
        disc(c, 0, -8, 5, '#6d647a');
        const flick = 0.85 + 0.15 * Math.sin(time * 5 + n);
        glow(c, 3, -13, 30, '255, 185, 95', 0.5 * flick);
        glow(c, 3, -13, 7, '255, 240, 200', flick);
        c.restore();
      }
    }
  }

  // All that shows above the dark.
  function mineLights(c, time) {
    EYES.forEach(([x, y], i) => {
      const blink = Math.sin(time * 0.7 + i * 2) > 0.985 ? 0.15 : 1;
      const open = (1 - lids[i]) * blink;
      if (open < 0.05) return;
      for (const side of [-15, 15]) {
        glow(c, x + side, y, 22, '170, 215, 255', 0.5 * open);
        c.fillStyle = '#eaf6ff';
        c.beginPath();
        c.ellipse(x + side, y, 7, 4.2 * open, side < 0 ? 0.18 : -0.18, 0, Math.PI * 2);
        c.fill();
      }
    });
    if (lampsFor()) shaft(c, time);
    const l = carried();
    MINERS.forEach(([x, y, face], i) => {
      const lx = x + face * 13, ly = y - 65, lit = burning(i);
      if (lit) {
        glow(c, lx, ly, 130, '255, 190, 100', 0.38 * lit);
        c.save();
        c.globalAlpha = lit;
        miner(c, i, true);
        c.restore();
        glow(c, lx, ly, 20, '255, 236, 190', 0.95 * lit);
      } else if (l && !miners[i]) heartbeat(c, lx, ly, l, 1, time); // an ember, calling
    });
  }

  // ---------- Level 11: the sunken stacks ----------
  // She shows that heavy things break old boards. Four children's slates lie
  // wet along the stacks: a resting light dries one and shows the first word a
  // child learned, the last of them hers, written backwards. At the door the
  // reading lamps take light from the door back, and she says why.
  const LECTERNS = [[900, 440], [1720, 440], [2350, 440], [3150, 440], [4420, 440], [5060, 440], [6880, 440], [7680, 440]];
  const SLATES = [[2520, 440], [4190, 440], [5560, 440], [7975, 300]]; // the last is hers
  const HERS_AT = { x: 8042, y: 300 };
  const DROP = { x: 1350, y: 440 };       // on the first cracked floor
  const LEFT_BOOK = { x: 3368, y: 440 };  // at the edge of the ink
  const TURNS = [0.7, 3.1, 4.3];          // when a page goes over: a reader's pace
  // Chalk letters as a small hand makes them, in a box 10 wide and 14 tall.
  const LETTERS = {
    H: [[[0, 0], [0, 14]], [[10, 0], [10, 14]], [[0, 7], [10, 7]]],
    O: [[[5, 0], [1, 3], [0, 8], [2, 13], [6, 14], [10, 10], [9, 3], [5, 0]]],
    M: [[[0, 14], [0, 0], [5, 8], [10, 0], [10, 14]]],
    E: [[[10, 0], [0, 0], [0, 14], [10, 14]], [[0, 7], [7, 7]]],
    D: [[[0, 0], [0, 14]], [[0, 0], [5, 0.5], [8.6, 3], [10, 7], [8.6, 11], [5, 13.5], [0, 14]]],
  };
  let dried = [], deskLamps = [], drop = null, turning = null;

  const stacks = () => level.index === 10 && !level.relic && !level.testRoom;
  const kindling = () => stacks() && !read && gate.state === 'open' && !gate.quiet;

  function study() {
    if (!stacks()) return;
    const whole = read || (gate.state === 'open' && gate.quiet);
    SLATES.forEach(([x, y], i) => {
      if (dried[i] !== null) { dried[i] += STEP; return; }
      const beside = orb.state === 'resting' && Math.hypot(orb.x - x, orb.y - (y - 36)) < lightRadius();
      if (whole) dried[i] = 9;
      else if (beside || (kindling() && gate.openFor > 0.4 + (SLATES.length - 1 - i) * 0.5)) { dried[i] = 0; sound.bell(i); }
    });
    LECTERNS.forEach(([x, y], i) => {
      const beside = orb.state === 'resting' && Math.hypot(orb.x - x, orb.y - (y - 45)) < lightRadius() * 1.15;
      const lit = whole || (kindling() && gate.openFor > 0.5 + (LECTERNS.length - 1 - i) * 0.4);
      if (lit && !whole && !deskLamps[i]) sound.bell(LECTERNS.length - 1 - i);
      deskLamps[i] = clamp((deskLamps[i] ?? 0) + (lit || beside ? STEP * 2.2 : -STEP * 1.6));
    });
    if (whole || player.dead) return;
    const mid = player.x + player.w / 2, shut = gate.state === 'shut' && !objects.revisit;
    // Her book, too big for her, comes down on the boards as the hero arrives.
    const broken = heavy.broken.includes(level.weak[0]);
    if (!drop && shut && !broken && mid > 960 && mid < 1290) drop = { age: 0, landed: false };
    if (drop) {
      drop.age += STEP;
      if (broken) drop.age = Math.max(drop.age, 3.6); // the floor is gone: so is she
      if (!drop.landed && drop.age >= 1.75 && !broken) {
        drop.landed = true;
        sound.play('slam');
        debris.burst(DROP.x - 36, DROP.y - 6, 72, 10);
      }
    }
    // And by the ink, something goes on reading.
    if (!turning && shut && Math.abs(mid - LEFT_BOOK.x) < 270) turning = { age: 0 };
    if (turning) {
      const before = turning.age;
      turning.age += STEP;
      if (TURNS.some((at) => before < at && turning.age >= at)) sound.play('page');
    }
  }

  // A child's slate, propped on two books. `k` runs from wet to written.
  function slate(c, [x, y], i, time) {
    const k = dried[i] === null ? 0 : clamp(dried[i] / 2);
    const hers = i === SLATES.length - 1, dry = clamp(k / 0.35);
    c.save();
    c.translate(x, y);
    path(c, 'M -30 0 L 26 0 L 26 -7 L -30 -7 Z', '#5d2f3c', '#111a2e', 1.4);
    path(c, 'M -24 -7 L 30 -7 L 30 -13 L -24 -13 Z', '#2f5a63', '#111a2e', 1.4);
    if (k) glow(c, 0, -40, 78, hers ? '150, 210, 255' : '255, 214, 130', 0.4 * dry);
    path(c, 'M -42 -66 L 42 -66 L 42 -12 L -42 -12 Z', '#8a6138', '#1b120c', 2);
    path(c, 'M -36 -60 L 36 -60 L 36 -18 L -36 -18 Z', '#1d2c33', '#1b120c', 1);
    c.globalAlpha = dry; // drying, the stone pales
    path(c, 'M -36 -60 L 36 -60 L 36 -18 L -36 -18 Z', '#3b4854', null);
    c.globalAlpha = 1 - dry;
    path(c, 'M -28 -56 L -10 -36 M -20 -58 L -8 -45 M 16 -34 L 28 -22', null, 'rgba(170, 220, 235, 0.45)', 2);
    for (let n = 0; n < 3; n++) { // water still running off it
      const p = (time * 0.6 + n * 0.37 + i * 0.21) % 1;
      disc(c, -26 + n * 25, -12 + p * 12, 1.8 * (1 - p), '#a8dcea');
    }
    c.globalAlpha = 1;
    chalked(c, t('HOME'), i, clamp((k - 0.3) / 0.7), hers);
    c.restore();
  }

  // The word in chalk, stroke after stroke; hers goes the wrong way round.
  function chalked(c, word, seed, k, backwards) {
    if (k <= 0) return;
    const strokes = [], size = word.length > 3 ? 1.25 : 1.4, step = 13;
    const left = -(word.length * step - 3) / 2;
    [...word].forEach((letter, n) => {
      for (const line of LETTERS[letter] ?? []) {
        strokes.push(line.map(([px, py], m) => [
          (left + n * step + px + (noise(seed * 31 + n * 7 + m) - 0.5) * 2.2) * size,
          -39 + (py - 7 + (noise(seed * 17 + n * 11 + m * 3) - 0.5) * 2.2 + (noise(seed * 5 + n) - 0.5) * 3) * size,
        ]));
      }
    });
    const total = strokes.reduce((sum, line) => sum + line.length - 1, 0);
    let spend = total * k;
    c.save();
    if (backwards) c.scale(-1, 1);
    c.strokeStyle = backwards ? '#cdeaff' : '#f6efdc';
    c.lineWidth = 2.6;
    c.lineCap = c.lineJoin = 'round';
    for (const line of strokes) {
      if (spend <= 0) break;
      c.beginPath();
      c.moveTo(...line[0]);
      for (let m = 1; m < line.length && spend > 0; m++, spend--) {
        const part = Math.min(1, spend), [ax, ay] = line[m - 1], [bx, by] = line[m];
        c.lineTo(mix(ax, bx, part), mix(ay, by, part));
      }
      c.stroke();
    }
    c.restore();
  }

  // The open book left at the edge. Its pages go over with nobody there.
  function leftBook(c) {
    const age = turning?.age ?? 0;
    const at = TURNS.find((from) => age >= from && age < from + 0.9);
    c.save();
    c.translate(LEFT_BOOK.x, LEFT_BOOK.y);
    path(c, 'M -34 0 L 0 -5 L 34 0 L 34 3 L -34 3 Z', '#3a2233', '#111a2e', 1.4);
    path(c, 'M -31 -2 Q -16 -15 0 -7 L 0 -3 Q -16 -9 -31 0 Z', '#d6d8c4', '#1b2a2c', 1);
    path(c, 'M 0 -7 Q 16 -15 31 -2 L 31 0 Q 16 -9 0 -3 Z', '#d6d8c4', '#1b2a2c', 1);
    if (at !== undefined) { // a leaf going from right to left, unhurried
      const a = Math.PI * ((age - at) / 0.9);
      glow(c, 0, -14, 40, '170, 215, 255', 0.3 * Math.sin(a));
      path(c, `M 0 -6 Q ${Math.cos(a) * 14} ${-14 - Math.sin(a) * 26} ${Math.cos(a) * 30} ${-3 - Math.sin(a) * 30} L ${Math.cos(a) * 22} ${-1 - Math.sin(a) * 20} Q ${Math.cos(a) * 10} ${-9 - Math.sin(a) * 16} 0 -3 Z`, '#eef0dc', '#1b2a2c', 1);
    }
    c.restore();
  }

  // Rings on the ink under it, one set for each page.
  function inkStirs(c) {
    if (!turning) return;
    for (const from of TURNS) {
      const k = (turning.age - from - 0.5) / 1.6;
      if (k <= 0 || k >= 1) continue;
      c.strokeStyle = `rgba(170, 215, 255, ${0.75 * (1 - k)})`;
      c.lineWidth = 1.6;
      c.beginPath();
      c.ellipse(LEFT_BOOK.x + 52, 464, 8 + k * 38, 2 + k * 5, 0, 0, Math.PI * 2);
      c.stroke();
    }
  }

  // Her, struggling with a book, and letting go.
  function herBook(c, time) {
    if (!drop || drop.age > 4.6) return;
    const age = drop.age, seen = clamp(age / 0.5) * clamp((4.6 - age) / 0.9);
    const fall = clamp((age - 1.4) / 0.35);
    const x = DROP.x + (fall ? 22 * clamp((age - 1.75) / 0.4) : 0);
    const hop = age > 1.75 && age < 2.15 ? Math.sin((age - 1.75) / 0.4 * Math.PI) * 14 : 0;
    girl(c, x, DROP.y - hop, seen, time, -1);
    c.save();
    c.globalAlpha = seen;
    const heave = fall ? 0 : Math.sin(age * 9) * 2.5 * clamp(1.4 - age);
    const bx = DROP.x - 8 * fall, by = mix(DROP.y - 78 + heave, DROP.y - 12, fall * fall);
    if (!fall) { // both arms up under it
      path(c, `M ${x - 6} ${DROP.y - 40} L ${bx - 18} ${by + 10} M ${x + 6} ${DROP.y - 40} L ${bx + 18} ${by + 10}`, null, '#e6f3fd', 3);
    }
    c.translate(bx, by);
    c.rotate(fall ? 0.06 * (1 - fall) : Math.sin(age * 7) * 0.08);
    glow(c, 0, 0, 44, '190, 230, 255', 0.35);
    path(c, 'M -28 -11 L 28 -11 L 28 12 L -28 12 Z', '#7a3b47', '#111a2e', 2);
    path(c, 'M -24 6 L 28 6 L 28 10 L -24 10 Z', '#e8dcb8', null);
    path(c, 'M -18 -11 L -18 12 M 18 -11 L 18 12', null, '#d9a95a', 3);
    c.restore();
    const k = (age - 1.75) / 0.9; // the boards answer
    if (drop.landed && k < 1) {
      c.save();
      c.globalAlpha = 1 - k;
      path(c, `M ${DROP.x - 44} 442 L ${DROP.x - 20} 447 L ${DROP.x - 8} 441 L ${DROP.x + 6} 451 L ${DROP.x + 20} 443 L ${DROP.x + 44} 448`, null, '#ffe2a0', 2.6);
      c.restore();
    }
  }

  // At the door, by her own slate, once the memory has been read out: one
  // voice at a time.
  function whyBackwards(c, time) {
    if (!kindling()) return;
    const seen = clamp((gate.openFor - 5.8) / 0.6) * clamp((10.6 - gate.openFor) / 0.8);
    if (seen <= 0) return;
    girl(c, HERS_AT.x, HERS_AT.y, seen, time, player.x + player.w / 2 < HERS_AT.x ? -1 : 1);
    const text = t('They\'re only looking back, Glim.'), written = ease((gate.openFor - 6.6) / 1.3);
    if (written <= 0) return;
    c.save();
    c.globalAlpha = seen;
    c.font = handwriting(text, 27);
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    const wide = c.measureText(text).width, x = HERS_AT.x - wide / 2 - 40, y = HERS_AT.y - 100;
    c.beginPath();
    c.rect(x - 8, y - 40, (wide + 18) * written, 58);
    c.clip();
    c.shadowColor = 'rgba(120, 205, 255, 0.95)';
    c.shadowBlur = 10 * view.scale;
    c.fillStyle = '#d8f1ff';
    c.fillText(text, x, y);
    c.restore();
  }

  function stacksSights(c, time) {
    LECTERNS.forEach((at, i) => stand(c, at, i, time, deskLamps[i] ?? 0));
    leftBook(c);
    const l = carried();
    SLATES.forEach((at, i) => {
      slate(c, at, i, time);
      if (l && dried[i] === null && gate.state !== 'open') heartbeat(c, at[0], at[1] - 39, l, 1, time);
    });
  }

  // ---------- Level 13: the card catalogue ----------
  const hall = () => !!level.catalogue && !level.relic && !level.testRoom;
  const cataloguing = () => hall() && !read && gate.state === 'open' && !gate.quiet;
  const HURRY = 540; // come this close and she snatches her book back
  const PLATE_BOOK = { x: 624, y: 434 }, IN_ARMS = { x: 710, y: 425 }; // under her chin

  // Book to the plate, up to the drawer with her note, down, and the book away.
  // Then her words, and she stays until they have been seen.
  function atDrawer() {
    if (word.leaving !== null) {
      if ((word.leaving += STEP) > 1.4) word.done = true;
      return;
    }
    const her = spot(), held = word.age - (word.since ?? 0);
    const close = !player.dead && player.x + player.w / 2 > HURRY;
    const to = (stage) => { word.stage = stage; word.since = word.age; };
    if (!word.stage) to(close ? 'say' : 'carry');
    else if (word.stage === 'carry') {
      if (close) to('say');
      else if (held > 0.8) to('tuck');
    } else if (word.stage === 'tuck' || word.stage === 'back') {
      if (close) { // snapped shut before it can be used
        const d = deep.drawers[0];
        Object.assign(d, { k: 0, unfold: 0 });
        d.rect[0] = d.x + d.w;
        d.rect[2] = 0;
        setSolid(d.rect, false);
        sound.play('rattle');
        to('take');
      } else if (word.stage === 'tuck' && held > 1.9) to('back');
      else if (word.stage === 'back' && held > 0.5) to('take');
    } else if (word.stage === 'take') {
      if (held > 0.4) to('say');
    } else {
      word.tucked = true;
      const inView = !player.dead && cameraX() < her.x - 200 && cameraX() + view.width > her.x + 70;
      if (inView && held > 1.3) word.seen = (word.seen ?? 0) + STEP; // written out by then
      if (word.seen > 3.5) word.leaving = 0;
    }
  }

  function herAtDrawer(c, her, seen, time) {
    const held = word.age - (word.since ?? 0), stage = word.stage;
    let x = her.x, y = her.y, faces = -1, book = IN_ARMS, note = null;
    if (stage === 'carry') {
      const k = ease((held - 0.15) / 0.6);
      x = 712;
      book = { x: mix(664, PLATE_BOOK.x, k), y: mix(IN_ARMS.y, PLATE_BOOK.y, k) };
    } else if (stage === 'tuck') {
      const up = ease((held - 0.3) / 0.5), into = ease((held - 1.1) / 0.6);
      x = mix(712, 752, up);
      y = mix(440, 374, up);
      faces = 1;
      book = PLATE_BOOK;
      if (into < 1) note = { x: mix(x + 20, 806, into), y: mix(y - 42, 334, into) };
    } else if (stage === 'back') {
      const down = ease(held / 0.5);
      x = mix(752, her.x, down);
      y = mix(374, her.y, down);
      book = PLATE_BOOK;
    } else if (stage === 'take') {
      const k = ease(held / 0.35);
      book = { x: mix(PLATE_BOOK.x, IN_ARMS.x, k), y: mix(PLATE_BOOK.y, IN_ARMS.y, k) };
    }
    girl(c, x, y, seen, time, faces);
    c.save();
    c.globalAlpha = seen;
    const hand = note || (book !== PLATE_BOOK ? { x: book.x + 40, y: book.y - 8 } : null);
    if (hand) {
      path(c, `M ${x + faces * 4} ${y - 38} Q ${(x + hand.x) / 2} ${y - 34} ${hand.x} ${hand.y}`, null, '#e6f3fd', 3);
      disc(c, hand.x, hand.y, 2.4, '#e6f3fd');
    }
    catalogue.book(c, book.x, book.y);
    if (note) path(c, `M ${note.x - 8} ${note.y - 6} L ${note.x + 8} ${note.y - 6} L ${note.x + 8} ${note.y + 6} L ${note.x - 8} ${note.y + 6} Z M ${note.x - 8} ${note.y - 6} L ${note.x} ${note.y + 1} L ${note.x + 8} ${note.y - 6}`, '#f1e6c6', '#7a6844', 1);
    c.restore();
  }

  // The wall answers the light; at the door it opens.
  function browse() {
    if (!hall()) return;
    catalogue.update();
    if (!cataloguing()) return;
    for (const [at, name] of [[0.4, 'rattle'], [0.9, 'page'], [1.7, 'page'], [2.5, 'page'], [7.4, 'rattle']]) {
      if (gate.openFor >= at && gate.openFor - STEP < at) sound.play(name);
    }
  }

  // ---------- Level 14: the reading dome ----------
  const filling = () => dome.here() && !read && gate.state === 'open' && !gate.quiet;
  const ASIDE = 3448, BY_THE_WAY = 3478; // off the plate, and by her stool
  const GONE_BY = 3452; // past here, she has no time to show him

  // She jumps on the sluice and it does not move, looks from his ember to the
  // plate, carries her stool to the way in and sets it down. Then her words, and
  // she stays until they have been seen.
  function atSluice() {
    if (word.leaving !== null) {
      if ((word.leaving += STEP) > 1.4) word.done = true;
      return;
    }
    const her = spot(), held = word.age - (word.since ?? 0);
    const past = !player.dead && player.x + player.w / 2 > GONE_BY;
    const weighed = !!objects.switches[0]?.pressed;
    const to = (stage) => { word.stage = stage; word.since = word.age; word.looked ||= stage === 'look'; };
    const hurry = () => { dome.place(); to('say'); };
    if (!word.stage) { if (past) hurry(); else to('jump'); }
    else if (word.stage === 'jump' || word.stage === 'look') {
      if (past) hurry();
      else if (word.stage === 'jump' && held > 1.8) to(weighed ? 'walk' : 'look');
      else if (word.stage === 'look' && (held > 2.6 || weighed)) to('walk');
    } else if (word.stage === 'walk') {
      if (past) hurry();
      else if (held > 0.9) { dome.place(); to('set'); }
    } else if (word.stage === 'set') {
      if (held > 0.4) to('say');
    } else {
      const inView = !player.dead && cameraX() < her.x - 140 && cameraX() + view.width > her.x + 100;
      if (inView && held > 1.3) word.seen = (word.seen ?? 0) + STEP; // written out by then
      if (word.seen > 3.5 || (!inView && held > 2.5)) word.leaving = 0;
    }
  }

  function herAtSluice(c, her, seen, time) {
    const held = word.age - (word.since ?? 0), stage = word.stage;
    const toHim = (x) => (player.x + player.w / 2 < x ? -1 : 1);
    let x = BY_THE_WAY, y = her.y, faces = toHim(x);
    if (stage === 'jump') {
      x = her.x;
      y = her.y - Math.abs(Math.sin((held * Math.PI) / 0.6)) * 34;
      faces = -1;
    } else if (stage === 'look') {
      x = mix(her.x, ASIDE, ease(held / 0.4));
      faces = toHim(x);
    } else if (stage === 'walk') {
      x = mix(word.looked ? ASIDE : her.x, BY_THE_WAY, ease(held / 0.9));
      faces = 1;
    } else if (stage === 'set') faces = 1;
    girl(c, x, y, seen, time, faces);
    c.save();
    c.globalAlpha = seen;
    if (stage === 'jump') {
      // Each landing: a puff, and a plate that has not given at all.
      const land = (held % 0.6) / 0.6;
      if (held > 0.6 && land < 0.4) {
        for (const side of [-1, 1]) path(c, `M ${x + side * (20 + land * 20)} 436 L ${x + side * (30 + land * 26)} 430`, null, `rgba(216, 241, 255, ${1 - land / 0.4})`, 2);
      }
    } else if (stage === 'look') {
      // From her eyes to his ember, and from the ember to where it should go.
      const ember = heavy.state === 'held' ? orb.hand() : { x: heavy.x, y: heavy.y };
      c.setLineDash([3, 7]);
      c.globalAlpha = seen * clamp((held - 0.4) / 0.4);
      path(c, `M ${x + faces * 8} ${y - 44} L ${ember.x} ${ember.y}`, null, 'rgba(216, 241, 255, 0.9)', 2);
      c.setLineDash([]);
      glow(c, ember.x, ember.y, 30, '255, 170, 90', 0.55 * seen * clamp((held - 0.7) / 0.4));
      const shown = clamp((held - 1.1) / 0.8);
      for (let i = 1; i <= 9; i++) {
        const k = i / 10;
        if (k > shown) break;
        c.globalAlpha = seen * (0.9 - 0.3 * Math.sin(time * 6 - i));
        disc(c, mix(ember.x, her.x, k), mix(ember.y, her.y - 8, k) - Math.sin(k * Math.PI) * 62, 2.8, '#ffb36b');
      }
    } else if (stage === 'walk') {
      path(c, `M ${x + faces * 4} ${y - 38} Q ${x + 12} ${y - 30} ${x + 18} ${y - 26}`, null, '#e6f3fd', 3);
      c.translate(x + 22, y - 12);
      c.scale(0.9, 0.9);
      dome.stool(c, 0, 0);
    }
    c.restore();
  }

  // At the door the seats fill: a page turns, and a bell as they look up.
  function gathering() {
    if (!filling()) return;
    if (gate.openFor >= 0.4 && gate.openFor - STEP < 0.4) sound.play('page');
    if (gate.openFor >= 2.6 && gate.openFor - STEP < 2.6) sound.bell(2);
  }

  // ---------- Level 12: the binding room ----------
  // She slips her loose pages under a press and pulls them out neat, so that
  // they will not come apart. Four sewing frames wait for light, the last of
  // them hers. Her spool sits by the door. At the door a blue thread sews the
  // drifting pages into books, slips through a crack, and is tugged from below.
  const FRAMES = [[1945, 440], [4060, 440], [5800, 440], [8550, 300]]; // the last is hers
  const SHELVES = [[8430, 212], [8030, 252], [7650, 222], [7205, 258], [6800, 228]]; // from the door back
  const SPOOL = { x: 8660, y: 300 };
  const CRACK = { x: 8295, y: 440 };
  const THREAD_FROM = { x: 8802, y: 236 };
  const PAGES_AT = { x: 1772, y: 440 };  // under the first press
  const TUG = 6.8;                       // the memory has been read by then
  let sewn = [], shelved = [], spool = { spin: 0, lit: 0, turned: false }, tugged = false;

  const binding = () => level.index === 11 && !level.relic && !level.testRoom;
  const stitching = () => binding() && !read && gate.state === 'open' && !gate.quiet;

  function bind() {
    if (!binding()) return;
    const whole = read || (gate.state === 'open' && gate.quiet);
    const beside = (x, y) => orb.state === 'resting' && Math.hypot(orb.x - x, orb.y - y) < lightRadius();
    FRAMES.forEach(([x, y], i) => {
      if (sewn[i] !== null) { sewn[i] += STEP; return; }
      if (whole) sewn[i] = 9;
      else if (beside(x, y - 34) || (stitching() && gate.openFor > 0.4 + (FRAMES.length - 1 - i) * 0.45)) { sewn[i] = 0; sound.bell(i); }
    });
    SHELVES.forEach((_, i) => {
      if (whole) shelved[i] = 1;
      else if (stitching() && gate.openFor > 0.6 + i * 0.5) {
        if (!shelved[i]) sound.play('page');
        shelved[i] = clamp(shelved[i] + STEP * 1.1);
      }
    });
    const turning = beside(SPOOL.x, SPOOL.y - 30) && !player.dead;
    if (turning) { spool.turned = true; spool.spin += STEP * 5; }
    spool.lit = clamp(spool.lit + (turning ? STEP * 1.6 : -STEP * 0.8));
    if (stitching() && !tugged && gate.openFor >= TUG) {
      tugged = true;
      sound.play('thud');
      debris.burst(CRACK.x - 14, CRACK.y - 6, 28, 5);
    }
  }

  // Her at the first press: pages in, hand back, wait for the blow, pages out.
  // Her words come as she does, and she stays until they have been seen.
  function atPress() {
    const press = objects.presses[0], her = spot();
    if (word.leaving !== null) {
      if ((word.leaving += STEP) > 1.4) word.done = true;
      return;
    }
    const inView = !player.dead && cameraX() < her.x - 200 && cameraX() + view.width > her.x + 70;
    if (inView && word.age > 1.5) word.seen = (word.seen ?? 0) + STEP; // written out by then
    const held = word.age - (word.since ?? 0);
    const to = (stage) => { word.stage = stage; word.since = word.age; };
    const struck = press.phase === 'fall' || press.phase === 'down';
    if (!word.stage) {
      // As soon as the block is up, with time left to get her hand back.
      const lifted = (press.phase === 'wait' && press.t < 1.6) || (press.phase === 'rise' && press.low > 90);
      if ((word.age > 0.6 && lifted) || word.age > 6) to('put');
    } else if (word.stage === 'put') {
      if (held > 0.55 || struck) to('snatch');
    } else if (word.stage === 'snatch') {
      if (held > 0.22) to('watch');
    } else if (word.stage === 'watch') {
      if (press.phase === 'down') word.pressed = true;
      if ((word.pressed && !struck && press.low > 70) || held > 8) to('take');
    } else if (word.stage === 'take') {
      if (held > 0.8) { to('hug'); sound.play('page'); }
    } else if (held > 1.8 && word.seen > 3.5) word.leaving = 0;
  }

  // Her pages: ragged and every which way, or one neat little stack.
  function leaves(c, x, y, neat, time) {
    c.save();
    c.translate(x, y);
    for (let n = 0; n < 5; n++) {
      c.save();
      if (neat) c.translate(0, -n * 2.4);
      else {
        c.translate((noise(n * 7 + 2) - 0.5) * 12, -n * 2.6 + Math.sin(time * 5 + n * 1.7) * 1.2);
        c.rotate((noise(n * 11 + 5) - 0.5) * 0.7);
      }
      path(c, 'M -13 -1.6 L 13 -1.6 L 13 1.6 L -13 1.6 Z', n % 2 ? '#f4ecd2' : '#e3d7b4', '#3a2c1c', 0.9);
      c.restore();
    }
    if (neat) path(c, 'M -13 -11 L -13 1.6', null, '#9fd4ff', 2.2);
    c.restore();
  }

  // Where her hand is, and where her pages are, at this moment of it.
  function pressing(her) {
    const held = word.age - (word.since ?? 0);
    const chest = { x: her.x + 16, y: her.y - 31 }, under = { x: PAGES_AT.x - 14, y: PAGES_AT.y - 6 };
    const between = (a, b, k) => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) });
    if (!word.stage) return { hand: chest, pages: 'loose' };
    if (word.stage === 'put') return { hand: between(chest, under, ease(held / 0.55)), pages: 'loose' };
    if (word.stage === 'snatch') return { hand: between(under, chest, ease(held / 0.22)), pages: 'under' };
    if (word.stage === 'watch') return { hand: { x: her.x + 12, y: her.y - 30 }, pages: 'under' };
    if (word.stage === 'take') {
      return held < 0.35 ? { hand: between(chest, under, ease(held / 0.35)), pages: 'under' }
        : { hand: between(under, chest, ease((held - 0.35) / 0.45)), pages: 'neat' };
    }
    return { hand: { x: her.x + 9, y: her.y - 33 }, pages: 'neat' };
  }

  function herAtPress(c, her, seen, time) {
    c.save();
    c.beginPath();
    c.rect(her.x - 60, her.y - 140, 130, 141);
    c.clip();
    girl(c, her.x, her.y + 16, seen, time, 1);
    c.restore();
    const { hand, pages } = pressing(her);
    c.save();
    c.globalAlpha = seen;
    path(c, `M ${her.x + 4} ${her.y - 38} Q ${(her.x + hand.x) / 2 + 6} ${Math.max(her.y - 36, hand.y - 8)} ${hand.x} ${hand.y}`, null, '#e6f3fd', 3);
    disc(c, hand.x, hand.y, 2.4, '#e6f3fd');
    if (pages === 'loose') leaves(c, hand.x + 8, hand.y + 2, false, time);
    if (pages === 'neat') leaves(c, hand.x + 6, hand.y + 5, true, time);
    c.restore();
  }

  // A sewing frame with a book block on it. Light runs a blue thread through
  // it and the covers close.
  function frame(c, [x, y], i, time) {
    const age = sewn[i], k = age === null ? 0 : clamp(age / 2.2), hers = i === FRAMES.length - 1;
    const shut = clamp((k - 0.75) / 0.25), opens = hers ? clamp((age - 2.5) / 0.8) : 0;
    c.save();
    c.translate(x, y);
    if (k) glow(c, 0, -30, 70, hers ? '150, 210, 255' : '255, 214, 130', 0.4 * k);
    c.save();
    if (hers) c.scale(0.8, 0.8);
    path(c, 'M -38 0 L 38 0 L 38 -8 L -38 -8 Z', '#6b4a2c', '#1b120c', 2);
    path(c, 'M -33 -8 L -27 -8 L -27 -62 L -33 -62 Z M 27 -8 L 33 -8 L 33 -62 L 27 -62 Z', '#8a6138', '#1b120c', 1.6);
    path(c, 'M -38 -68 L 38 -68 L 38 -60 L -38 -60 Z', '#a8784a', '#1b120c', 1.8);
    path(c, 'M -12 -60 L -12 -8 M 0 -60 L 0 -8 M 12 -60 L 12 -8', null, 'rgba(236, 226, 196, 0.6)', 1);
    for (let n = 0; n < 6; n++) { // the folded sheets, slipping until sewn
      const slip = (noise(i * 13 + n * 5) - 0.5) * 13 * (1 - k), yy = -10 - n * 4;
      path(c, `M ${-22 + slip} ${yy} L ${22 + slip} ${yy} L ${22 + slip} ${yy - 3.2} L ${-22 + slip} ${yy - 3.2} Z`, n % 2 ? '#f4ecd2' : '#e3d7b4', '#3a2c1c', 0.8);
    }
    if (k > 0) { // the thread, going round each cord on its way up
      const stitches = [];
      for (let n = 0; n < 6; n++) {
        const xs = n % 2 ? [17, 12, 0, -12, -17] : [-17, -12, 0, 12, 17];
        for (const px of xs) {
          const off = hers ? (noise(n * 19 + px) - 0.5) * 7 : 0;
          stitches.push([px + off, -11.6 - n * 4 + off * 0.6]);
        }
      }
      const upto = (stitches.length - 1) * clamp(k / 0.8);
      c.save();
      c.shadowColor = 'rgba(140, 210, 255, 0.95)';
      c.shadowBlur = 6 * view.scale;
      c.strokeStyle = '#a9dcff';
      c.lineWidth = 1.7;
      c.beginPath();
      c.moveTo(...stitches[0]);
      let [ex, ey] = stitches[0];
      for (let n = 1; n <= Math.ceil(upto); n++) {
        const part = Math.min(1, upto - (n - 1)), [ax, ay] = stitches[n - 1], [bx, by] = stitches[n];
        c.lineTo(ex = mix(ax, bx, part), ey = mix(ay, by, part));
      }
      c.stroke();
      if (k < 0.8) disc(c, ex, ey, 2.4, '#f4fbff'); // the needle
      c.restore();
    }
    if (shut > 0) { // the covers, closed on it
      c.globalAlpha = shut;
      path(c, 'M -25 -8 L 25 -8 L 25 -36 L -25 -36 Z', hers ? '#2f5a63' : '#7a3b47', '#111a2e', 1.8);
      path(c, 'M -19 -8 L -19 -36', null, '#d9a95a', 2);
      for (let n = 0; n < 3; n++) {
        const yy = -14 - n * 8, off = hers ? (noise(n + 41) - 0.5) * 6 : 0;
        path(c, `M ${-24} ${yy + off} L ${-14} ${yy - off}`, null, '#a9dcff', 2.2);
      }
      c.globalAlpha = 1;
    }
    c.restore();
    if (opens > 0) herDrawing(c, opens);
    c.restore();
  }

  // Her book falls open on her drawing of him, taller than the doors.
  function herDrawing(c, k) {
    c.save();
    c.translate(0, -66);
    c.scale(ease(k), 1);
    glow(c, 0, -30, 66, '180, 220, 255', 0.45 * k);
    path(c, 'M -36 0 Q -18 -7 0 0 Q 18 -7 36 0 L 36 -60 Q 18 -67 0 -60 Q -18 -67 -36 -60 Z', '#f6efdc', '#1b2a2c', 1.6);
    path(c, 'M 0 0 L 0 -60', null, '#8a7a55', 1.2);
    c.globalAlpha = clamp(k * 2 - 0.8);
    path(c, 'M -28 -6 L -28 -20 Q -22 -27 -16 -20 L -16 -6 Z', null, '#8a4a38', 1.8); // a door
    disc(c, -19, -13, 1.1, '#8a4a38');
    path(c, 'M -33 -5 L 33 -5', null, '#5f8a4a', 1.6);
    // Him: the hood up at the top of the page, the legs all the way down.
    path(c, 'M 5 -46 Q 3 -58 13 -58 Q 23 -58 21 -46 Q 13 -41 5 -46 Z', null, '#c96a2a', 2);
    for (const px of [10, 16]) disc(c, px, -49, 1.4, '#2e4568');
    path(c, 'M 8 -43 L 5 -22 L 21 -22 L 18 -43 M 9 -22 L 8 -5 M 17 -22 L 18 -5', null, '#3f5c9a', 2);
    path(c, 'M 19 -36 L 29 -46 L 29 -57', null, '#7a5a30', 1.8);
    glow(c, 29, -58, 9, '255, 196, 80', 0.9);
    disc(c, 29, -58, 2.6, '#e8a020');
    c.restore();
  }

  // A shelf on the wall: loose pages drift by it until they are sewn into books.
  function shelf(c, [x, y], i, time) {
    const k = shelved[i] ?? 0, gathered = ease(k);
    c.save();
    c.translate(x, y);
    if (k) glow(c, 0, -18, 66, '150, 210, 255', 0.3 * Math.sin(Math.min(1, k) * Math.PI) + 0.1 * k);
    path(c, 'M -40 0 L 40 0 L 40 6 L -40 6 Z', '#8a6138', '#1b120c', 1.6);
    path(c, 'M -30 6 L -30 16 L -22 6 M 30 6 L 30 16 L 22 6', null, '#6b4a2c', 2.4);
    const books = [['#7a3b47', 28], ['#2f5a63', 34], ['#6a5230', 25], ['#4d4470', 31]];
    books.forEach(([colour, tall], n) => {
      const bx = -30 + n * 16;
      for (let m = 0; m < 2; m++) { // two loose leaves for each book
        if (gathered >= 1) break;
        const seed = i * 31 + n * 7 + m;
        const dx = (noise(seed) - 0.5) * 110 + Math.sin(time * 0.7 + seed) * 9;
        const dy = -30 - noise(seed + 3) * 70 + Math.cos(time * 0.9 + seed) * 7;
        c.save();
        c.translate(mix(dx, bx + 6, gathered), mix(dy, -tall / 2, gathered));
        c.rotate(mix(Math.sin(time * 0.8 + seed) * 0.9, Math.PI / 2, gathered));
        c.globalAlpha = 0.85;
        path(c, 'M -7 -5 L 7 -5 L 7 5 L -7 5 Z', '#e8dcb8', '#3a2c1c', 0.8);
        c.restore();
      }
      const up = clamp((k - 0.6) / 0.4);
      if (up <= 0) return;
      c.globalAlpha = up;
      path(c, `M ${bx} 0 L ${bx + 12} 0 L ${bx + 12} ${-tall} L ${bx} ${-tall} Z`, colour, '#111a2e', 1.4);
      for (const at of [6, tall - 7]) path(c, `M ${bx + 2} ${-at} L ${bx + 10} ${-at - 2}`, null, '#a9dcff', 1.6);
      c.globalAlpha = 1;
    });
    c.restore();
  }

  function blue(c, points, upto, alpha, width = 1.8) {
    if (upto <= 0 || alpha <= 0) return;
    c.save();
    c.globalAlpha = alpha;
    c.shadowColor = 'rgba(130, 205, 255, 0.95)';
    c.shadowBlur = 8 * view.scale;
    c.strokeStyle = '#b4e0ff';
    c.lineWidth = width;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(...points[0]);
    const end = (points.length - 1) * clamp(upto);
    let tip = points[0];
    for (let n = 1; n <= Math.ceil(end); n++) {
      const part = Math.min(1, end - (n - 1)), [ax, ay] = points[n - 1], [bx, by] = points[n];
      c.lineTo(...(tip = [mix(ax, bx, part), mix(ay, by, part)]));
    }
    c.stroke();
    if (upto < 1) disc(c, tip[0], tip[1], 2.8, '#f4fbff');
    c.restore();
  }

  // A thread hung between two places, as points along its sag.
  function sag([ax, ay], [bx, by], drop, n = 18) {
    return Array.from({ length: n + 1 }, (_, i) => {
      const k = i / n;
      return [mix(ax, bx, k), mix(ay, by, k) + Math.sin(k * Math.PI) * drop];
    });
  }

  // From the door back along the wall, past every shelf.
  function wallThread(c) {
    const k = read || gate.quiet ? 1 : stitching() ? clamp((gate.openFor - 0.3) / (SHELVES.length * 0.5)) : 0;
    if (k <= 0 || gate.state !== 'open') return;
    const stops = [[THREAD_FROM.x, THREAD_FROM.y], ...SHELVES.map(([x, y]) => [x, y + 10])];
    const points = stops.slice(1).flatMap((to, i) => sag(stops[i], to, 26));
    blue(c, points, k, read || gate.quiet ? 0.5 : 0.9);
  }

  // Its other end: down from the first shelf and through the crack in the floor.
  function crackThread(c, time) {
    const done = read || gate.quiet;
    c.save();
    c.translate(CRACK.x, CRACK.y);
    path(c, 'M -20 0 L -9 3 L -4 12 L 0 4 L 3 17 L 8 3 L 21 0 Z', '#0a0806', '#0a0806', 1.4);
    path(c, 'M -20 0 L -31 2 M 21 0 L 33 1 M 3 17 L 1 27', null, '#0a0806', 1.4);
    c.restore();
    if (gate.state !== 'open') return;
    const t = gate.openFor;
    const k = done ? 1 : stitching() ? clamp((t - 3.4) / 1.6) : 0;
    if (k <= 0) return;
    const pull = done ? 0 : Math.sin(clamp((t - TUG) / 0.7) * Math.PI); // something has hold of it
    const [sx, sy] = SHELVES[0];
    blue(c, sag([sx, sy + 10 + pull * 22], [CRACK.x, CRACK.y + 8], 34 * (1 - pull)), k, done ? 0.5 : 0.95, 1.8 + pull);
    if (pull > 0) glow(c, CRACK.x, CRACK.y + 6, 46 + pull * 24, '150, 215, 255', 0.75 * pull);
  }

  // Her spool on its bench. Light turns it, and his own thread answers.
  function bobbin(c, time) {
    const { x, y } = SPOOL;
    c.save();
    c.translate(x, y);
    if (spool.lit) glow(c, 0, -30, 60, '150, 210, 255', 0.6 * spool.lit);
    path(c, 'M -22 0 L -18 0 L -18 -16 L -22 -16 Z M 18 0 L 22 0 L 22 -16 L 18 -16 Z', '#5a3d24', '#1b120c', 1.4);
    path(c, 'M -28 -16 L 28 -16 L 28 -21 L -28 -21 Z', '#8a6138', '#1b120c', 1.6);
    path(c, 'M -13 -21 L 13 -21 L 13 -25 L -13 -25 Z', '#b08150', '#1b120c', 1.4);
    path(c, 'M -10 -25 Q -13 -34 -10 -43 L 10 -43 Q 13 -34 10 -25 Z', '#8fc4ee', '#1b2a3c', 1.4);
    c.save();
    c.beginPath();
    c.rect(-11, -43, 22, 18);
    c.clip();
    for (let n = -2; n < 5; n++) { // the winding, going round
      const at = -11 + ((n * 6 + spool.spin * 7) % 36 + 36) % 36 - 6;
      path(c, `M ${at - 5} -25 L ${at + 5} -43`, null, '#d8f1ff', 1.3);
    }
    c.restore();
    path(c, 'M -13 -43 L 13 -43 L 13 -47 L -13 -47 Z', '#b08150', '#1b120c', 1.4);
    path(c, 'M 10 -30 Q 24 -26 20 -18 Q 18 -8 27 -1', null, '#b4e0ff', 1.5); // its loose end
    c.restore();
  }

  function bindingSights(c, time) {
    wallThread(c);
    SHELVES.forEach((at, i) => shelf(c, at, i, time));
    const l = carried();
    FRAMES.forEach((at, i) => {
      frame(c, at, i, time);
      if (l && sewn[i] === null && gate.state !== 'open') heartbeat(c, at[0], at[1] - 34, l, 1, time);
    });
    bobbin(c, time);
    if (l && !spool.turned && !read && gate.state !== 'open') heartbeat(c, SPOOL.x, SPOOL.y - 34, l, 1, time);
    // Her pages, while they lie where the press comes down on them.
    if (word && !word.done && spot()?.binds && pressing(spot()).pages === 'under') {
      c.save();
      c.globalAlpha = presence();
      leaves(c, PAGES_AT.x, PAGES_AT.y - 2, word.pressed, time);
      c.restore();
    }
  }

  // Over the floor and the walls: the crack, and motes from spool to wrist.
  function bindingOver(c, time) {
    crackThread(c, time);
    if (spool.lit <= 0 || player.dead) return;
    const hx = player.x + player.w / 2, hy = player.y + player.h - 14;
    c.save();
    c.globalAlpha = spool.lit;
    for (let n = 0; n < 6; n++) {
      const u = (time * 0.5 + n / 6) % 1;
      disc(c, mix(SPOOL.x, hx, u), mix(SPOOL.y - 34, hy, u) - Math.sin(u * Math.PI) * 26, 2 * Math.sin(u * Math.PI), '#d8f1ff');
    }
    glow(c, hx, hy, 20, '170, 220, 255', 0.6);
    c.restore();
  }

  return {
    girl, // the chapter openings remember her too

    // How brightly the thread round his wrist is answering her spool.
    thread: () => (binding() ? spool.lit : 0),

    // The lamps along the harbour that have caught.
    street: () => (!harbor() ? [] : LAMPS.map(([x, y], i) => ({ x: x + 14, y: y - 72, lit: ease(lamps[i] ?? 0) })).filter((l) => l.lit > 0.05)),

    // The mine's lamps that are burning, and whether any is.
    lamps: () => (!mine() ? [] : MINERS.map(([x, y, face], i) => ({ x: x + face * 13, y: y - 65, lit: burning(i) })).filter((m) => m.lit)),
    lamplit: () => mine() && lampsFor() > 0.3,

    // Called when the dark has been laid over the mine.
    inDark(c, camera, up, time) {
      if (!mine()) return;
      c.save();
      c.translate(-camera, up);
      mineLights(c, time);
      firstWord(c, time);
      c.restore();
    },

    // Behind the stone itself: what is cast on the far wall, or stands there.
    beyond(c, camera, up, time) {
      if (!collapse() && !clocktower() && !hall() && !dome.here() && !archive.here()) return;
      c.save();
      c.translate(-camera, up);
      if (archive.here()) archive.wall(c, camera);
      else if (dome.here()) dome.wall(c, camera, up, filling() ? gate.openFor : null);
      else if (hall()) catalogue.wall(c, camera, up, cataloguing() ? gate.openFor : null);
      else if (clocktower()) tower(c, time);
      else {
        street(c, time);
        if (pair.alpha > 0) shadows(c);
      }
      c.restore();
    },
    // Bare signs keep quiet while she is there: one voice at a time.
    signsShown: () => 1 - presence(),
    get orbless() { return orbless; },
    // Whether the hero has ever come by the orb: found here, or gone past it.
    get hasOrb() { return got || found() || objects.furthest() > 0 || savedLevel() > 0; },
    get touring() { return touring(); },

    load() {
      active = here();
      word = WORDS[level.index] ? { age: 0, leaving: null, rung: false, done: false } : null;
      read = level.index >= 1 && level.index <= 15 && objects.doorOpened(level.index);
      boats = BOATS.map(() => (read ? 9 : null));
      lamps = LAMPS.map(() => (read ? 1 : 0));
      herBoat = read ? 9 : 0;
      carved = CARVINGS.map(() => (read ? 9 : null));
      summer = handprint = read ? 1 : 0;
      told = [];
      rose = [];
      clocks = CLOCKS.map(() => ({ run: 0, warm: 0, on: false }));
      miners = MINERS.map(() => 0);
      dried = SLATES.map(() => (read ? 9 : null));
      deskLamps = LECTERNS.map(() => (read ? 1 : 0));
      drop = turning = null;
      sewn = FRAMES.map(() => (read ? 9 : null));
      shelved = SHELVES.map(() => (read ? 1 : 0));
      spool = { spin: 0, lit: 0, turned: false };
      tugged = false;
      catalogue.reset();
      dome.reset(read);
      archive.reset(read);
      lids = EYES.map(() => 0);
      pair = { at: -1, shown: 0, alpha: 0, step: 0, x: 0 };
      pipes = PIPES.map(() => (read ? 0.6 : 0));
      drawn = [];
      sung = [];
      furnace = read ? 1 : 0;
      panes = PANES.map(() => (read ? 1 : 0));
      kindled = false;
      bells = BELLS.map(() => (read ? 1 : 0));
      answered = [];
      replied = [];
      touched = [];
      glows = STANDS.map(() => (read ? 1 : 0));
      woken = active && objects.doorOpened(0);
      orbless = active && !woken && !found();
      began = orbless;
      burst = false;
      rung = 0;
      far = 0;
      thrown = false;
      lit = sleepers().map(() => 0);
      hint = null;
      hintAlpha = 0;
      far = 0;
      heard = sleepers().map(() => false);
      shone = sleepers().map(() => false);
      voice = { i: -1, left: 0, alpha: 0 };
      foundAt = -Infinity;
      seen = GLIMPSES.map(() => null);
      if (orbless) player.emptyHanded = true;
    },

    forget() {
      got = false;
      try { localStorage.removeItem(FOUND); } catch {}
    },

    // How long after its door opens the road takes to finish waking. The way
    // out stays shut until then; it cannot be hurried.
    get lasts() { return opened() ? END : relighting() || ringingBack() || windowing() || firing() ? WAKES : kindling() || stitching() || cataloguing() || filling() ? 9 : inkwells.lasts || maps.lasts || printing.lasts || lamp.lasts || archive.lasts; },

    // Her book, lying on the catalogue's first plate.
    weighs: (i) => i === 0 && hall() && !!word && !word.done && (word.stage === 'tuck' || word.stage === 'back'),
    // The first drawer holds no note until she has put one there.
    noteHidden: (d) => d.plate === 0 && hall() && !!word && !word.done && !word.tucked,

    // Where the view goes during the glide; null leaves it with the hero.
    camera(mine) {
      if (!touring()) return maps.camera(mine) ?? printing.camera(mine) ?? nursery.camera(mine) ?? inkwells.camera(mine) ?? archive.camera(mine);
      const t = gate.openFor, far = level.width - view.width;
      const ahead = Math.max(0, Math.min(far, origin().x - radius() - view.width * 0.3));
      if (t < SET_OUT) return mine;
      if (t < SET_OUT + OUT) return Math.round(mix(mine, ahead, ease((t - SET_OUT) / 1.2)));
      return Math.round(mix(0, mine, ease((t - SET_OUT - OUT - REST) / BACK)));
    },

    // Level 1 sets its own hints in stone (see hints), in place of bare words.
    hides() { return active || (!level.relic && !level.testRoom); },
    // The stone on show, for the dark to draw again over itself.
    hint: (c) => hints(c),

    update() {
      meet();
      tend();
      peal();
      light();
      forge();
      sail();
      carve();
      flee();
      wind();
      delve();
      study();
      bind();
      browse();
      gathering();
      archive.update(STEP);
      if (level.index && !level.relic && !level.testRoom && !player.dead) steer();
      if (reading() && !player.dead) listen();
      if (!active || player.dead) return;
      // The door gives, and then each of them is heard as they wake.
      if (opened()) {
        if (!burst) { burst = true; sound.play('reveal'); }
        const awake = PEOPLE.filter((p) => wakeAt(p.x, 400) > 0.35).length;
        if (awake > rung) sound.bell(rung++);
      }
      const mx = player.x + player.w / 2, my = player.y + player.h / 2;
      far = Math.max(far, mx);
      if (!orbless && orb.state !== 'held') thrown = true;
      listen();
      steer();
      if (orbless && Math.hypot(mx - ORB.x, my - ORB.y) < 34) {
        orbless = false;
        foundAt = clock;
        got = true;
        player.emptyHanded = false;
        input.clear();
        try { localStorage.setItem(FOUND, '1'); } catch {}
        sound.play('reveal');
      }
      if (woken || gate.state !== 'shut') return;
      GLIMPSES.forEach((g, i) => {
        const s = seen[i];
        const far = g.x - mx;
        if (!s && far > 60 && far < 420) {
          seen[i] = { at: clock, gone: null };
          sound.bell(i);
        } else if (s && s.gone === null) {
          // She slips away when you come near, or your light touches her.
          const touched = !orbless && orb.state !== 'held' && Math.hypot(orb.x - g.x, orb.y - (g.y - 35)) < 45;
          if (touched || Math.abs(far) < 150 || clock - s.at > 6) s.gone = clock;
        }
      });
    },

    // Behind everything that lives: the grey, and what stands in it.
    under(c, camera, up, time) {
      if (reading()) {
        STANDS.forEach((at, i) => stand(c, at, i, time));
        const woke = together();
        readers().forEach((p, i) => person(c, p, i, time, woke));
      }
      if (gardens()) BELLS.forEach((at, i) => littleBell(c, at, i, time));
      if (stairs()) {
        PANES.forEach((at, i) => pane(c, at, i));
        tiedChime(c, time);
      }
      if (works()) {
        greatFire(c, time);
        print(c, time);
        PIPES.forEach((at, i) => pipe(c, at, i, time));
      }
      beckon(c, time);
      if (harbor()) quay(c, time);
      if (gallery()) gallerySights(c, time);
      if (mine()) MINERS.forEach((_, i) => miner(c, i, false));
      if (stacks()) stacksSights(c, time);
      if (binding()) bindingSights(c, time);
      if (!active) return;
      if (!woken) veil(c, camera, up, time);
      for (const mark of CHALK) chalk(c, mark);
      flowers(c, camera, time);
      PEOPLE.forEach((p, i) => person(c, p, i, time));
      fountain(c, time);
    },

    over(c, time) {
      if (harbor()) afloat(c, time);
      if (stacks()) { inkStirs(c); herBook(c, time); whyBackwards(c, time); }
      if (binding()) bindingOver(c, time);
      archive.over(c, time);
      if (cataloguing()) catalogue.cards(c, gate.openFor, time);
      if (!level.dark) firstWord(c, time); // in the dark she is drawn above it
      if (level.index && !level.testRoom) hints(c);
      if (reading()) {
        if (!gathered()) READERS.forEach((p, i) => stir(c, p, i, time));
        speech(c);
        // When the door gives, she sits down at the end of their row.
        if (!read && gate.state === 'open' && !gate.quiet) seated(c, HER_SEAT, LEDGE, clamp((gate.openFor - 1.4) / 1), time, false);
      }
      if (!active) return;
      if (orbless) {
        const y = ORB.y + Math.sin(time * 2) * 3;
        glow(c, ORB.x, y, 70 + Math.sin(time * 3) * 8, '143, 227, 232', 0.55);
        disc(c, ORB.x, y, 9, orbColour('body'));
        disc(c, ORB.x - 3, y - 3, 3, orbColour('shine'));
      }
      const k = (clock - foundAt) / 1.2;
      if (k >= 0 && k < 1) {
        c.strokeStyle = `rgba(190, 246, 246, ${1 - k})`;
        c.lineWidth = 2 + 6 * (1 - k);
        c.beginPath();
        c.arc(ORB.x, ORB.y, 12 + 220 * k, 0, Math.PI * 2);
        c.stroke();
      }
      lanterns(c, time);
      PEOPLE.forEach((p, i) => stir(c, p, i, time));
      hints(c);
      speech(c);
      if (woken) return;
      doorMagic(c, time);
      flock(c, time);
      GLIMPSES.forEach((g, i) => {
        const s = seen[i];
        if (!s || gate.state !== 'shut') return;
        const leave = s.gone === null ? 0 : (clock - s.gone) / 1.1;
        if (leave >= 1) return;
        const come = Math.min(1, (clock - s.at) / 0.8);
        // She looks back to see she is followed, then turns and drifts away.
        girl(c, g.x + leave * leave * 150, g.y - leave * 70, come * (1 - leave), time, leave > 0.15 ? 1 : -1);
      });
      if (!opened()) return;
      const t = gate.openFor;
      // She is at the start of the road to see the colour arrive,
      girl(c, 330, 440, Math.min(t - SET_OUT - OUT + 2, (SET_OUT + OUT + REST - t) / 0.7), time, 1);
      // and by the door once more when the view comes home.
      girl(c, gate.x - 70, gate.floor, Math.min((t - END + 0.6) / 0.8, (END + 4 - t) / 1.2), time, player.x + player.w / 2 < gate.x - 70 ? -1 : 1);
    },

    // The words for the moment the orb is found.
    words() {
      const a = messageFade(clock - foundAt);
      return a > 0 ? [t('It remembers your hand.'), a] : null;
    },
  };
})();

// How the hero is drawn outside the levels: empty-handed until the orb is found.
const orbInHand = () => (waking.hasOrb ? 'light' : 'none');
