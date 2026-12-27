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
  function bookcase(c, x, y, w, h, seed, dim) {
    c.fillStyle = `rgb(${24 - dim}, ${48 - dim}, ${50 - dim})`;
    c.fillRect(x, y, w, h);
    const colours = ['#6d3440', '#2f6a66', '#7d6434', '#3c4a72'];
    for (let row = 0; row * 40 + 34 < h; row++) {
      const base = y + row * 40 + 34;
      for (let at = x + 6, n = 0; at < x + w - 10; at += 10, n++) {
        const tall = 20 + noise(seed + row * 17 + n) * 10;
        c.globalAlpha = 0.75 - dim / 40;
        c.fillStyle = colours[Math.floor(noise(seed + n * 5 + row) * 4) % 4];
        c.fillRect(at, base - tall, 8, tall);
      }
      c.globalAlpha = 1;
      c.fillStyle = 'rgba(201, 162, 92, 0.45)';
      c.fillRect(x, base, w, 3);
    }
  }

  // ---------- The shots ----------
  // 1: in the ceremony hall the new orb drags the hand down.
  function hall(c) {
    wash(c, '#0b0d1e', '#1d2440');
    for (const x of [110, 270, 690, 850]) {
      c.fillStyle = '#222a48';
      c.fillRect(x - 28, 60, 56, 380);
      c.fillStyle = '#2d365a';
      c.fillRect(x - 40, 60, 80, 18);
    }
    c.fillStyle = '#313a5e';
    c.fillRect(-20, 440, W + 40, 120);
    c.fillStyle = '#3d4872'; // the pedestal, spent
    c.fillRect(640, 372, 70, 68);
    c.fillRect(624, 358, 102, 16);
    const pull = ease((since - 0.6) / 3.5);
    drawFigure(c, 440 + pull * 8, 440, { time, scale: 1.7, turn: pull * 0.3, drop: pull * 9 });
    const crack = ease((since - 2.4) / 2.6);
    c.strokeStyle = '#ff9a50';
    c.lineWidth = 2.5;
    for (const [dx, dy, len] of [[-1, 0.3, 190], [1, 0.25, 210], [-0.5, 0.9, 110], [0.6, 0.8, 130]]) {
      c.beginPath();
      c.moveTo(480, 441);
      for (let i = 1; i <= 4; i++) {
        const k = (i / 4) * crack;
        c.lineTo(480 + dx * len * k + (noise(i + len) - 0.5) * 18, 441 + dy * len * k * 0.5 + noise(i * 3 + len) * 8);
      }
      c.stroke();
    }
    glow(c, 480, 440, 170, '255, 130, 50', 0.35 * crack);
  }

  // 2: the fall, and the light orb slipping away upward.
  function fall(c) {
    wash(c, '#141a3a', '#062a30');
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
    for (let i = 0; i < 9; i++) { // pieces of the floor
      const x = 180 + noise(i + 20) * 600, y = H - ((time * (150 + noise(i) * 120) + i * 131) % (H + 100));
      c.save();
      c.translate(x, y);
      c.rotate(time * (noise(i) - 0.5) * 3);
      c.fillStyle = '#2b3456';
      c.fillRect(-14, -10, 28 * (0.5 + noise(i + 2)), 18);
      c.restore();
    }
    const away = ease(since / 4.5);
    for (let i = 8; i > 0; i--) disc(c, 500 + away * 150 - i * away * 7, mix(300, 40, away) + i * away * 16, 9 - i * 0.8, `rgba(160, 230, 240, ${0.3 - i * 0.03})`);
    lightOrb(c, 500 + away * 150, mix(300, 40, away), mix(10, 4, away));
    const y = mix(270, 330, ease(since / 5.5)) + Math.sin(time * 3) * 5;
    drawFigure(c, 440, y + 40, { time, scale: 1.9, turn: 0.5 + Math.sin(time * 1.3) * 0.25, vy: 420, grounded: false });
  }

  // 3: only ember light, and shelves taller than houses sliding past.
  function shelves(c) {
    wash(c, '#03141a', '#04222a');
    const drop = since * 90;
    for (let i = 0; i < 10; i++) {
      const x = i * 108 - 40 + (i % 2) * 14, w = 92;
      const offset = (drop * (i % 3 === 0 ? 1.25 : 0.9) + noise(i) * 400) % 400;
      for (let k = 0; k < 3; k++) bookcase(c, x, k * 400 - offset - 200, w, 370, i * 31 + k, i % 3 ? 8 : 0);
    }
    const dark = c.createRadialGradient(480, 270, 60, 480, 270, 430);
    dark.addColorStop(0, 'rgba(2, 10, 14, 0)');
    dark.addColorStop(1, 'rgba(2, 10, 14, 0.94)');
    c.fillStyle = dark;
    c.fillRect(-20, -20, W + 40, H + 40);
    for (let i = 0; i < 26; i++) {
      const y = H + 40 - ((time * (70 + noise(i) * 90) + noise(i + 4) * 700) % (H + 90));
      leaf(c, noise(i + 2) * W, y, 12 + noise(i + 6) * 14, time * (0.6 + noise(i)) + i, 0.4);
    }
    glow(c, 480, 270, 180, '255, 140, 60', 0.25);
    drawFigure(c, 470, 302 + Math.sin(time * 2) * 6, { time, scale: 1.7, turn: 0.2, vy: 120, grounded: false });
  }

  function bench(c, x, y, s) {
    c.fillStyle = '#4a3524';
    c.fillRect(x - 34 * s, y - 20 * s, 68 * s, 8 * s); // the desk
    c.fillRect(x - 30 * s, y - 12 * s, 5 * s, 22 * s);
    c.fillRect(x + 25 * s, y - 12 * s, 5 * s, 22 * s);
    c.fillRect(x - 24 * s, y + 2 * s, 48 * s, 6 * s);  // and its little seat
    c.strokeStyle = '#8a6a3c'; // the dead lamp over it
    c.lineWidth = 2 * s;
    c.beginPath();
    c.moveTo(x, y - 90 * s);
    c.lineTo(x, y - 62 * s);
    c.stroke();
    c.fillStyle = '#1d3a36';
    c.beginPath();
    c.moveTo(x - 13 * s, y - 52 * s);
    c.quadraticCurveTo(x, y - 72 * s, x + 13 * s, y - 52 * s);
    c.fill();
  }

  // 4: the reading room, row behind row.
  function benches(c) {
    wash(c, '#041a20', '#0c3236');
    for (let i = 0; i < 9; i++) bookcase(c, i * 118 - 30, 40, 92, 200, i * 7, 10);
    c.fillStyle = '#0a2428';
    c.fillRect(-20, 240, W + 40, H);
    const drift = since * 9;
    for (const [y, s, gap] of [[282, 0.55, 90], [342, 0.8, 128], [424, 1.15, 180]]) {
      for (let x = -60; x < W + 160; x += gap) bench(c, x + (y % 70) - drift * s, y, s);
    }
    for (let i = 0; i < 14; i++) {
      leaf(c, (noise(i) * W + time * 8) % W, (noise(i + 8) * H + time * 12) % H, 9, time * 0.5 + i, 0.25);
    }
    const walk = 90 + since * 26; // you, passing among them
    glow(c, walk + 30, 420, 110, '255, 140, 60', 0.22);
    drawFigure(c, walk, 440, { time, scale: 1.7, vx: 120 });
  }

  // 5: one bench, closest to the great lamp.
  function closest(c) {
    const near = ease(since / 5);
    wash(c, '#03151b', '#092a2e');
    c.save();
    c.translate(480, 300);
    c.scale(1 + near * 0.18, 1 + near * 0.18);
    c.translate(-480, -300);
    for (let i = 0; i < 9; i++) bookcase(c, i * 118 - 30, 20, 92, 250, i * 13, 12);
    c.fillStyle = '#092126';
    c.fillRect(-60, 270, W + 120, H);
    const lit = ease((since - 1.2) / 2);
    c.fillStyle = `rgba(255, 214, 130, ${0.13 * lit})`;
    c.beginPath();
    c.moveTo(455, 190);
    c.lineTo(505, 190);
    c.lineTo(640, 450);
    c.lineTo(320, 450);
    c.fill();
    c.strokeStyle = '#b08a48';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(480, -20);
    c.lineTo(480, 150);
    c.stroke();
    c.fillStyle = '#2f6a56';
    c.beginPath();
    c.moveTo(420, 194);
    c.quadraticCurveTo(480, 110, 540, 194);
    c.fill();
    disc(c, 480, 196, 10, `rgba(255, 242, 196, ${0.25 + 0.75 * lit})`);
    glow(c, 480, 200, 110, '255, 214, 130', 0.45 * lit);
    bench(c, 480, 420, 2);
    for (const x of [200, 760]) bench(c, x, 392, 1.4);
    c.save(); // a slip of paper left on it, a child's first letters
    c.translate(462, 374);
    c.rotate(-0.08);
    c.fillStyle = '#e6dcb8';
    c.fillRect(-18, -5, 36, 10);
    c.strokeStyle = '#3a3a48';
    c.lineWidth = 1.2;
    c.beginPath();
    for (let x = -13; x < 12; x += 7) { c.moveTo(x, 2); c.lineTo(x + 2, -3); c.lineTo(x + 4, 2); }
    c.stroke();
    c.restore();
    c.restore();
  }

  // 6: landed, and something far off opens its eyes.
  function eyes(c) {
    wash(c, '#020d11', '#062026');
    for (let i = 0; i < 9; i++) bookcase(c, i * 118 - 30, 90 + (i % 3) * 30, 92, 360, i * 19, 14);
    c.fillStyle = '#0b262a';
    c.fillRect(-20, 440, W + 40, 120);
    c.fillStyle = '#2f6a66';
    c.fillRect(-20, 440, W + 40, 4);
    const dust = clamp(since / 1.2);
    for (let i = 0; i < 14; i++) {
      if (dust < 1) disc(c, 260 + (i - 7) * 14 * (0.3 + dust), 436 - Math.sin(dust * 2.6) * noise(i) * 34, 4 * (1 - dust), 'rgba(160, 190, 180, 0.6)');
    }
    glow(c, 260, 410, 150, '255, 140, 60', 0.22);
    drawFigure(c, 250, 440, { time, scale: 1.7 });
    const stir = ease((since - 1.4) / 2.5);
    c.fillStyle = '#12082a';
    for (let i = 0; i < 7; i++) {
      c.beginPath();
      c.ellipse(700 + (i - 3) * 30, 440, 26 + noise(i) * 20, (14 + noise(i + 2) * 46) * stir + Math.sin(time * 2 + i) * 4 * stir, 0, Math.PI, Math.PI * 2);
      c.fill();
    }
    const open = ease((since - 3.2) / 0.35) * (since > 5 && since < 5.15 ? 0.1 : 1); // and blinks
    for (const x of [680, 722]) {
      glow(c, x, 392, 30, '200, 220, 255', 0.45 * open);
      c.fillStyle = '#d9e8ff';
      c.beginPath();
      c.ellipse(x, 392, 8, 10 * open + 0.01, 0, 0, Math.PI * 2);
      c.fill();
    }
    const turn = clamp((since - 4) / 0.8); // a page turns beside it
    if (turn > 0 && turn < 1) leaf(c, 640 - turn * 50, 420 - Math.sin(turn * Math.PI) * 30, 26, turn * 3.1, 0.7);
  }

  function card(c) {
    wash(c, '#03141a', '#0a3236');
    for (let i = 0; i < 22; i++) {
      leaf(c, noise(i) * W, H + 20 - ((time * (18 + noise(i + 3) * 26) + noise(i + 5) * 600) % (H + 50)), 12, time * 0.4 + i, 0.18);
    }
    const k = ease(since / 1.1);
    glow(c, 480, 270, 320, '201, 162, 92', 0.14 * k);
    c.fillStyle = `rgba(217, 169, 90, ${k})`;
    c.fillRect(480 - 190 * k, 296, 380 * k, 2);
    write(c, t('Chapter II').toUpperCase(), 218, 24, '#d9b46a', k);
    write(c, t('The Drowned Library'), 262, 52, '#f4ecd8', ease((since - 0.4) / 1.1));
    drawEmberOrb(c, 480, 340, 10, time);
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

  const SHOTS = [hall, fall, shelves, benches, closest, eyes, card];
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
