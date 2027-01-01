// Level 14: the reading dome where the whole city sat. Its walls are cast behind
// the stone; Iri's stool floats up on the ink; at the top the view draws back
// over all of it; and at the door every seat but one is filled again.
const dome = (() => {
  const L = 3560, R = 4840, MID = 4200, HALF = (R - L) / 2;
  const SPRING = -420, CROWN = -800; // where the roof begins, and its top
  const GALLERIES = [-590, -440, -290, -140, 20, 180, 340];
  const PERCH = { x: 4480, y: -540, w: 200 }; // where he read
  const STAND = { x: 4660, y: -540 };         // the reading stand
  const HOME = { x: 3512, y: 440 };           // where she sets her stool down
  const SEAT = { x: 4497, y: -540 };          // where it settles
  const VOICE = { x: 8570, y: 280 };          // where the door's light comes from
  const HERS = { x: 8330, y: 438 };           // the one empty place
  const FLY = 1.3;
  // The pull-back: fade in, draw back, hold, return, fade out.
  const IN = 0.4, OUT = 1.7, HOLD = 2.8, BACK = 1.2, LOOK = IN + OUT + HOLD + BACK + 0.3;

  let placed = false, settled = false, flying = null, mode = 'none';
  let stoolAt = { ...HOME }, up = 0, waited = 0, vista = null, shown = false;

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const mix = (a, b, k) => a + (b - a) * k;
  const ease01 = (v) => { const k = clamp01(v); return k * k * (3 - 2 * k); };
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const here = () => !!level.dome && !level.relic && !level.testRoom;

  // ---------- Small things ----------
  function box(c, x, y, w, h, fill, edge, lw = 1.5) {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
    if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.strokeRect(x, y, w, h); }
  }
  function dot(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
  function line(c, pts, colour, lw = 2) {
    c.strokeStyle = colour; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  }
  // A soft light, painted once and stamped wherever it is wanted.
  const sprites = new Map();
  function light(c, x, y, r, rgb, a) {
    if (a <= 0.01) return;
    let pic = sprites.get(rgb);
    if (!pic) {
      pic = document.createElement('canvas');
      pic.width = pic.height = 64;
      const g = pic.getContext('2d'), fall = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      fall.addColorStop(0, `rgba(${rgb}, 1)`);
      fall.addColorStop(1, `rgba(${rgb}, 0)`);
      g.fillStyle = fall;
      g.fillRect(0, 0, 64, 64);
      sprites.set(rgb, pic);
    }
    const was = c.globalAlpha;
    c.globalAlpha = was * clamp01(a);
    c.drawImage(pic, x - r, y - r, r * 2, r * 2);
    c.globalAlpha = was;
  }

  // The hero's own light, which the room answers.
  function lights() {
    const list = [];
    if (!player.dead) list.push({ x: player.x + player.w / 2, y: player.y + player.h / 2, r: 130 });
    if (orb.state !== 'held' && orb.state !== 'broken') list.push({ x: orb.x, y: orb.y, r: 130 });
    return list;
  }
  const warmth = (x, y, from) => from.reduce((most, l) => Math.max(most, clamp01((l.r - Math.hypot(x - l.x, y - l.y)) / 50)), 0);

  // A small cushion on a gallery, empty. It is painted unlit with its wall,
  // and the light is laid over it live.
  function cushion(c, x, y) {
    box(c, x - 8, y - 4, 16, 4, '#241a2c');
    c.fillStyle = '#4a2c44';
    c.beginPath(); c.ellipse(x, y - 6, 9, 4, 0, 0, Math.PI * 2); c.fill();
  }
  function warm(c, x, y, lit) {
    if (lit <= 0.02) return;
    const was = c.globalAlpha;
    c.globalAlpha = was * clamp01(lit);
    c.fillStyle = '#c06a62';
    c.beginPath(); c.ellipse(x, y - 6, 9, 4, 0, 0, Math.PI * 2); c.fill();
    c.globalAlpha = was;
    light(c, x, y - 7, 17, '255, 200, 130', 0.55 * lit);
    line(c, [[x - 7, y - 8], [x + 7, y - 8]], `rgba(255, 217, 160, ${lit})`, 1.6);
  }

  function stool(c, x, y) { // y is where its feet stand
    line(c, [[x - 10, y], [x - 7, y - 15]], '#6b4a2c', 3.5);
    line(c, [[x + 10, y], [x + 7, y - 15]], '#6b4a2c', 3.5);
    line(c, [[x - 8.5, y - 6], [x + 8.5, y - 6]], '#6b4a2c', 2);
    box(c, x - 13, y - 19, 26, 5, '#8a6138', '#1b120c');
    c.fillStyle = '#c0505c'; c.beginPath(); c.ellipse(x, y - 20, 12, 4, 0, Math.PI, 0); c.fill();
    line(c, [[x - 11, y - 21], [x + 11, y - 21]], '#ffd9d0', 1);
  }

  function lectern(c, x, y) {
    box(c, x - 14, y - 5, 28, 5, '#8a6a46', '#140d08');
    box(c, x - 3, y - 44, 6, 40, '#6d5138', '#140d08');
    c.fillStyle = '#f2e6c4'; c.strokeStyle = '#3a2c1c'; c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x - 22, y - 52); c.quadraticCurveTo(x - 10, y - 58, x, y - 48); c.quadraticCurveTo(x + 10, y - 58, x + 22, y - 52);
    c.lineTo(x + 20, y - 42); c.quadraticCurveTo(x + 10, y - 48, x, y - 40); c.quadraticCurveTo(x - 10, y - 48, x - 20, y - 42);
    c.closePath(); c.fill(); c.stroke();
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) line(c, [[x + 4 * s, y - 44 - i * 3], [x + 16 * s, y - 48 - i * 3]], '#8a7a58', 1);
    light(c, x, y - 52, 40, '255, 225, 160', 0.35);
  }

  // A floor ring with a brass rail and the cushions along it. `bow` is how far
  // its two ends sit from its middle: a ring seen from inside a round room.
  function gallery(c, x0, x1, y, bow, seatsAt) {
    const mid = (x0 + x1) / 2, half = (x1 - x0) / 2;
    if (half <= 0) return;
    const at = (x) => y + bow * Math.pow((x - mid) / half, 2);
    const run = Array.from({ length: 25 }, (_, i) => x0 + ((x1 - x0) * i) / 24);
    const band = (dy, thick, fill) => {
      c.fillStyle = fill;
      c.beginPath();
      run.forEach((x, i) => (i ? c.lineTo(x, at(x) + dy) : c.moveTo(x, at(x) + dy)));
      for (let i = run.length - 1; i >= 0; i--) c.lineTo(run[i], at(run[i]) + dy + thick);
      c.closePath(); c.fill();
    };
    band(0, 11, '#2c4066');
    band(11, 5, 'rgba(6, 10, 24, 0.55)');
    for (let x = x0 + 16; x < x1 - 10; x += 31) {
      cushion(c, x, at(x));
      seatsAt.push([x, at(x)]);
    }
    line(c, run.map((x) => [x, at(x) - 17]), 'rgba(201, 162, 92, 0.5)', 2);
    for (let x = x0 + 31; x < x1; x += 62) line(c, [[x, at(x) - 17], [x, at(x)]], 'rgba(201, 162, 92, 0.35)', 1.5);
  }

  // ---------- The dome ----------
  const ledges = () => level.solids.filter(([x, , w, h]) => h === 16 && x > L && x + w < R);

  function shape(c) {
    c.beginPath();
    c.moveTo(L, 500); c.lineTo(L, SPRING);
    c.bezierCurveTo(L, CROWN + 60, MID - 330, CROWN, MID, CROWN);
    c.bezierCurveTo(MID + 330, CROWN, R, CROWN + 60, R, SPRING);
    c.lineTo(R, 500); c.closePath();
  }

  // The galleries curve as if seen from half way up.
  const EYE = -150;
  function paintRoom(c, seatsAt) {
    c.fillStyle = '#080d1c';
    c.fillRect(L, -1100, HALF * 2, 1600);
    c.save();
    const wall = c.createLinearGradient(0, CROWN, 0, 460);
    wall.addColorStop(0, '#2a4a7a'); wall.addColorStop(0.5, '#172a4c'); wall.addColorStop(1, '#0e1830');
    shape(c); c.fillStyle = wall; c.fill(); c.clip();
    light(c, MID, CROWN + 50, 420, '170, 215, 255', 0.3);
    // Tall arched windows, narrower as the wall turns away.
    c.fillStyle = 'rgba(100, 155, 220, 0.16)';
    for (let row = 0; row < 3; row++) {
      for (const a of [-1.08, -0.65, -0.22, 0.22, 0.65, 1.08]) {
        const x = MID + Math.sin(a) * HALF, y = -440 + row * 300, w = 30 * Math.cos(a);
        c.beginPath(); c.ellipse(x, y, w, 30, 0, Math.PI, 0); c.lineTo(x + w, y + 92); c.lineTo(x - w, y + 92); c.closePath(); c.fill();
      }
    }
    // Ribs from the round window down to the floor.
    for (const a of [-1.35, -0.87, -0.44, 0, 0.44, 0.87, 1.35]) {
      const k = Math.sin(a), foot = MID + k * HALF;
      c.strokeStyle = '#3a5a8c'; c.lineWidth = 8 + 12 * Math.cos(a);
      c.beginPath(); c.moveTo(MID + k * 44, CROWN + 44);
      c.bezierCurveTo(MID + k * 360, CROWN + 60, foot, SPRING - 170, foot, SPRING + 40);
      c.lineTo(foot, 460); c.stroke();
      c.strokeStyle = 'rgba(214, 176, 108, 0.6)'; c.lineWidth = 2.5; c.stroke();
    }
    // Dark towards the sides, pale in the middle: a round wall.
    const round = c.createLinearGradient(L, 0, R, 0);
    round.addColorStop(0, 'rgba(3, 6, 16, 0.72)'); round.addColorStop(0.5, 'rgba(3, 6, 16, 0)'); round.addColorStop(1, 'rgba(3, 6, 16, 0.72)');
    c.fillStyle = round; c.fillRect(L, -1100, HALF * 2, 1600);
    for (const y of GALLERIES) {
      const inset = y < SPRING ? Math.min(400, Math.pow((SPRING - y) / (SPRING - CROWN), 2) * 520) : 0;
      gallery(c, L + 10 + inset, R - 10 - inset, y, Math.max(-85, Math.min(60, (y - EYE) * 0.2)), seatsAt);
    }
    // Shafts of light from the window.
    c.fillStyle = 'rgba(170, 215, 255, 0.06)';
    for (const dx of [-280, 40, 320]) {
      c.beginPath(); c.moveTo(MID - 22, CROWN + 60); c.lineTo(MID + 22, CROWN + 60); c.lineTo(MID + dx + 90, 440); c.lineTo(MID + dx - 90, 440); c.closePath(); c.fill();
    }
    c.restore();
    shape(c); c.strokeStyle = '#3a5a8c'; c.lineWidth = 18; c.stroke();
    c.strokeStyle = 'rgba(214, 176, 108, 0.6)'; c.lineWidth = 3; c.stroke();
    dot(c, MID, CROWN + 44, 52, '#0b1124');
    dot(c, MID, CROWN + 44, 44, '#c8e6ff');
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      line(c, [[MID, CROWN + 44], [MID + Math.cos(a) * 44, CROWN + 44 + Math.sin(a) * 44]], '#3a5a8c', 3);
    }
    // The ledges he climbs are balconies, held on brackets.
    for (const [x, y, w] of ledges()) {
      for (const at of [x + 24, x + w - 24]) {
        c.fillStyle = '#3d5c8c'; c.strokeStyle = '#0b1220'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(at - 12, y + 12); c.lineTo(at + 12, y + 12);
        c.quadraticCurveTo(at + 2, y + 24, at, y + 52); c.quadraticCurveTo(at - 2, y + 24, at - 12, y + 12);
        c.fill(); c.stroke();
      }
    }
  }

  // ---------- The passage round it: vaults, and benches where people waited ----------
  const ARCH = 300;
  function paintArch(c, seatsAt) {
    c.fillStyle = 'rgba(16, 26, 52, 0.94)'; c.fillRect(0, -60, ARCH + 1, 520);
    c.fillStyle = '#1d3157';
    c.beginPath(); c.moveTo(22, 440); c.lineTo(22, 200); c.arc(ARCH / 2, 200, 128, Math.PI, 0); c.lineTo(278, 440); c.closePath(); c.fill();
    c.strokeStyle = '#34507e'; c.lineWidth = 12; c.stroke();
    c.strokeStyle = 'rgba(201, 162, 92, 0.4)'; c.lineWidth = 2; c.stroke();
    for (const y of [300, 350, 400]) gallery(c, 34 - (y - 300) / 8, 266 + (y - 300) / 8, y, 0, seatsAt);
    line(c, [[ARCH / 2, 74], [ARCH / 2, 146]], '#46618f', 1.5);
    box(c, ARCH / 2 - 8, 148, 16, 22, '#2a3a5c', '#0b1220');
    box(c, ARCH / 2 - 11, 145, 22, 4, '#6d5a3c', '#0b1220');
  }

  // The walls do not move, so each is painted once for this screen.
  const painted = new Map();
  function picture(name, x, y, w, h, paint) {
    const scale = Math.min(view.scale, 1.5);
    let p = painted.get(name);
    if (!p || p.scale !== scale) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(w * scale);
      canvas.height = Math.ceil(h * scale);
      const g = canvas.getContext('2d'), seatsAt = [];
      g.scale(scale, scale);
      g.translate(-x, -y);
      paint(g, seatsAt);
      p = { canvas, scale, x, y, w: canvas.width / scale, h: canvas.height / scale, seats: seatsAt };
      painted.set(name, p);
    }
    return p;
  }
  const hang = (c, p, dx = 0) => c.drawImage(p.canvas, p.x + dx, p.y, p.w, p.h);
  const theRoom = () => picture('room', L - 20, CROWN - 40, HALF * 2 + 40, 500 - (CROWN - 40), paintRoom);

  function passageway(c, from, to, near) {
    const arch = picture('arch', 0, -60, ARCH + 1, 520, paintArch);
    for (let i = Math.floor(from / ARCH); i * ARCH < to; i++) {
      const x = i * ARCH, mid = x + ARCH / 2;
      if (x >= L && x + ARCH <= R) continue;
      hang(c, arch, x);
      for (const [sx, sy] of arch.seats) warm(c, x + sx, sy, warmth(x + sx, sy, near));
      // What was carried down here and left: a folded blanket, a basket.
      const what = hash(i * 3 + 1);
      if (what < 0.25) {
        box(c, mid - 44, 342, 30, 8, '#6a4a6e', '#140d1c');
        box(c, mid - 40, 336, 24, 6, '#7d5a72', '#140d1c');
      } else if (what < 0.45) {
        box(c, mid + 30, 384, 22, 16, '#8a6a46', '#140d08');
        line(c, [[mid + 32, 384], [mid + 41, 374], [mid + 50, 384]], '#8a6a46', 2.5);
      }
      // A lamp hangs in every arch, and wakes as the light comes by.
      const wake = warmth(mid, 250, near.map((l) => ({ x: l.x, y: l.y, r: l.r + 90 })));
      if (wake > 0) {
        light(c, mid, 160, 70, '255, 205, 130', 0.5 * wake);
        c.globalAlpha = wake;
        box(c, mid - 8, 148, 16, 22, '#f2c677', '#0b1220');
        c.globalAlpha = 1;
      }
    }
  }

  // ---------- The door: every seat filled but one ----------
  // Hunched until the light reaches them, then sitting up to it.
  function listener(c, x, y, k, n) {
    const s = hash(n) < 0.3 ? 0.76 : 1, rose = k * 11 * s;
    const body = ['#2a3a5e', '#3a2f52', '#2d4456', '#453248'][Math.floor(hash(n + 7) * 4)];
    c.fillStyle = body; c.strokeStyle = '#0a1020'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(x - 15 * s, y);
    c.quadraticCurveTo(x - 13 * s, y - 20 * s - rose, x + (1 - k) * 4, y - 22 * s - rose);
    c.quadraticCurveTo(x + 14 * s, y - 18 * s - rose, x + 15 * s, y);
    c.closePath(); c.fill(); c.stroke();
    const hx = x + (1 - k) * 8 + k * 2, hy = y - (24 * s + rose + k * 3) + (1 - k) * 5;
    dot(c, hx, hy, 8.5 * s, '#0a1020');
    dot(c, hx, hy, 7.5 * s, k > 0.4 ? '#c89a7c' : '#4a5676');
    c.fillStyle = hash(n + 3) < 0.5 ? '#2b1e22' : '#6d5138';
    c.beginPath(); c.arc(hx - 1, hy - 2 * s, 8 * s, Math.PI * 0.95, Math.PI * 1.95); c.fill();
    if (k > 0.4) {
      for (const dx of [1.5, 5.5]) dot(c, hx + dx * s, hy - 0.5, 1.2, '#1a1020');
      line(c, [[hx + 7.5 * s, hy - 5 * s], [hx + 8 * s, hy + 3 * s]], `rgba(255, 220, 150, ${k})`, 2);
      line(c, [[x + 13 * s, y - 16 * s - rose], [x + 15 * s, y - 3]], `rgba(255, 215, 140, ${0.8 * k})`, 2);
    }
  }

  // Only those on the move are drawn afresh; the rest are stamped from a
  // picture of someone who looks the same.
  function seated(c, x, y, k, n) {
    if (k > 0 && k < 1) { listener(c, x, y, k, n); return; }
    const look = `${hash(n) < 0.3}|${Math.floor(hash(n + 7) * 4)}|${hash(n + 3) < 0.5}|${k}`;
    const p = picture(look, -26, -62, 52, 66, (g) => listener(g, 0, 0, k, n));
    c.drawImage(p.canvas, x + p.x, y + p.y, p.w, p.h);
  }

  // `t` is how long the door has been open.
  function seats(c, t) {
    const alpha = ease01(t / 0.9) * (1 - ease01((t - 7.6) / 1.4));
    if (alpha <= 0) return;
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = 'rgba(12, 20, 44, 0.93)'; c.fillRect(7600, -120, 1300, 600);
    light(c, 8700, 200, 620, '255, 205, 130', 0.3);
    for (const row of [4, 3, 2, 1, 0]) { // back rows first
      const y = 428 - row * 66, off = row % 2 ? 29 : 0;
      box(c, 7600, y, 1300, 12, '#223660', '#0a1020');
      line(c, [[7600, y], [8900, y]], 'rgba(201, 162, 92, 0.35)', 1.5);
      for (let i = 0; i < 24; i++) {
        const x = 7640 + i * 54 + off;
        if (row === 0 && Math.abs(x - HERS.x) < 85) continue;
        const far = Math.hypot(x - VOICE.x, y - 25 - VOICE.y);
        seated(c, x, y, ease01((t - 0.9 - far / 200 - hash(i * 13 + row) * 0.4) / 0.6), i * 31 + row);
      }
    }
    // The light of his voice, going out from where he stands.
    const carry = ease01((t - 0.5) / 2.2);
    for (let i = 0; i < 4; i++) {
      c.strokeStyle = `rgba(255, 224, 160, ${(0.26 - i * 0.045) * carry})`; c.lineWidth = 7 - i; c.lineCap = 'round';
      c.beginPath(); c.moveTo(VOICE.x, VOICE.y);
      c.bezierCurveTo(8480 - i * 70, 240 - i * 10, 8420 - i * 120, 90 + i * 26, 8150 - i * 130, 60 + i * 34);
      c.stroke();
    }
    // Hers, in a shaft of its own.
    const beam = c.createLinearGradient(0, 150, 0, HERS.y);
    beam.addColorStop(0, 'rgba(200, 235, 255, 0)'); beam.addColorStop(1, 'rgba(200, 235, 255, 0.3)');
    c.fillStyle = beam;
    c.beginPath(); c.moveTo(HERS.x - 12, 150); c.lineTo(HERS.x + 12, 150); c.lineTo(HERS.x + 46, 440); c.lineTo(HERS.x - 46, 440); c.closePath(); c.fill();
    light(c, HERS.x, HERS.y - 18, 64, '200, 235, 255', 0.75);
    stool(c, HERS.x, HERS.y + 2);
    c.restore();
  }

  // ---------- The stool ----------
  const inked = () => !!deep.flood && deep.flood.surface < HOME.y - 1;

  function moveStool(dt) {
    if (!placed) { mode = 'none'; return; }
    if (flying) {
      flying.t += dt;
      const k = ease01(flying.t / FLY);
      stoolAt = { x: mix(flying.x, SEAT.x, k), y: mix(flying.y, SEAT.y, k) - Math.sin(k * Math.PI) * 60 };
      mode = 'fly';
      if (k >= 1) { flying = null; settled = true; }
      return;
    }
    if (settled) { stoolAt = { ...SEAT }; mode = 'settled'; return; }
    if (!inked()) { stoolAt = { ...HOME }; mode = 'floor'; return; }
    // On the ink, drifting to stay just under him.
    const want = Math.max(3640, Math.min(4740, player.x + player.w / 2 - 70));
    stoolAt = { x: stoolAt.x + (want - stoolAt.x) * Math.min(1, dt * 1.3), y: deep.flood.surface + Math.sin(clock * 2) * 2 + 4 };
    mode = 'float';
  }

  // Up where he read: the shrine has had its say, and he is standing there.
  const onPerch = () => !player.dead && player.grounded && Math.abs(player.y + player.h - PERCH.y) < 3
    && player.x + player.w > PERCH.x && player.x < PERCH.x + PERCH.w;

  function arrive(dt) {
    // He has to have stopped: it never takes the screen from him mid-run.
    if (!onPerch() || Math.abs(player.vx) > 20 || shrine.drawing || shrine.returnAt !== null) { waited = 0; return; }
    if ((waited += dt) < 0.8) return;
    if (placed && !settled && !flying) flying = { t: 0, x: stoolAt.x, y: stoolAt.y };
    if (!shown && !objects.revisit && !objects.doorOpened(level.index)) {
      shown = true;
      vista = { t: 0 };
      sound.bell(0);
    }
  }

  // ---------- The pull-back ----------
  function pull(c, camera) {
    const t = vista.t;
    const k = t < IN + OUT ? ease01((t - IN * 0.5) / (OUT + IN * 0.5))
      : t < IN + OUT + HOLD ? 1 : 1 - ease01((t - IN - OUT - HOLD) / BACK);
    const alpha = Math.min(ease01(t / IN), 1 - ease01((t - (LOOK - 0.35)) / 0.35));
    const middle = view.top + view.height / 2;
    const whole = Math.min(view.width / 1400, view.height / 1320);
    const s = Math.pow(whole, k);
    const cx = mix(camera + view.width / 2, MID, k), cy = mix(middle - up, -180, k);
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = '#05070f';
    c.fillRect(0, view.top, view.width, view.height);
    c.translate(view.width / 2, middle);
    c.scale(s, s);
    c.translate(-cx, -cy);
    // Each seat takes light as his reaches it.
    const px = player.x + player.w / 2, py = player.y + player.h / 2;
    const reach = Math.max(0, t - IN - 0.3) * 760;
    const walls = theRoom();
    hang(c, walls);
    for (const [x, y] of walls.seats) warm(c, x, y, clamp01((reach - Math.hypot(x - px, y - py)) / 90));
    light(c, px, py, 200 + Math.min(reach, 560), '255, 214, 150', 0.34);
    for (const [x, y, w, h] of ledges()) box(c, x, y, w, h, '#33486a', '#bcd8f0', 2);
    box(c, L - 20, 440, HALF * 2 + 40, 60, '#141e30', '#2f5a7a', 2);
    if (inked()) box(c, L, deep.flood.surface, HALF * 2, 440 - deep.flood.surface, 'rgba(14, 8, 30, 0.9)', 'rgba(150, 120, 255, 0.7)', 3);
    lectern(c, STAND.x, STAND.y);
    if (mode !== 'none') stool(c, stoolAt.x, stoolAt.y);
    light(c, px, py, 44, '190, 235, 255', 0.9);
    art.hero(c, clock);
    c.restore();
  }

  return {
    here,
    stool,
    // `gone`: the level has been passed before, so her stool is already there.
    reset(gone) {
      placed = !!gone;
      settled = shown = false;
      flying = vista = null;
      waited = 0;
      mode = 'none';
      stoolAt = { ...HOME };
      painted.clear(); // the walls are let go with the level
    },
    place() { placed = true; },
    get looking() { return !!vista; },
    // A key or a tap after the first moment brings the view home.
    hurry() {
      if (vista && vista.t > 1.2 && vista.t < IN + OUT + HOLD) vista.t = IN + OUT + HOLD;
    },

    update(dt) {
      if (!here()) { vista = null; return; }
      if (vista) {
        vista.t += dt;
        if (vista.t >= LOOK || player.dead) vista = null;
      } else arrive(dt);
      moveStool(dt);
    },

    // Behind the stone. `door` is how long the door has stood open, or null.
    wall(c, camera, rise, door) {
      up = rise;
      const near = lights();
      passageway(c, camera - ARCH, camera + view.width + ARCH, near);
      if (camera + view.width > L && camera < R) {
        const walls = theRoom();
        hang(c, walls);
        for (const [x, y] of walls.seats) {
          if (near.some((l) => Math.abs(x - l.x) < l.r)) warm(c, x, y, warmth(x, y, near));
        }
      }
      if (door !== null) seats(c, door);
    },

    // What stands on the ledges and the floor, behind the hero.
    fixtures(c) {
      if (!here()) return;
      lectern(c, STAND.x, STAND.y);
      if (mode === 'floor' || mode === 'settled') stool(c, stoolAt.x, stoolAt.y);
    },

    // Her stool on the ink or in the air, drawn over both.
    afloat(c, time) {
      if (!here() || (mode !== 'float' && mode !== 'fly')) return;
      const { x, y } = stoolAt;
      light(c, x, y - 12, 44, '190, 230, 255', 0.55);
      c.save();
      c.translate(x, y);
      c.rotate(Math.sin(time * 1.7) * 0.09);
      stool(c, 0, 2);
      c.restore();
      if (mode !== 'float') return;
      for (const [r, a] of [[20, 0.5], [30, 0.25]]) {
        c.strokeStyle = `rgba(160, 200, 240, ${a})`;
        c.lineWidth = 1.5;
        c.beginPath();
        c.ellipse(x, y + 1, r, 4, 0, 0, Math.PI * 2);
        c.stroke();
      }
    },

    // Over everything, in screen space.
    vista(c, camera) { if (vista) pull(c, camera); },
  };
})();
