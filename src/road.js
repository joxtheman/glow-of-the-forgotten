// The level map: each chapter is a road of ten lamps, lit as their doors are
// opened. Chapter one climbs through the city, chapter two goes through the
// drowned library, and what has no name yet lies in mist. The lamps are pressed
// as buttons laid over this picture; menu.js says how each one stands.
const road = (() => {
  const W = 960, H = 540;
  // Along the foot of the picture, round a bend, and back above.
  const LAMPS = [[150, 424], [300, 440], [450, 418], [600, 438], [762, 416],
    [794, 292], [650, 262], [500, 286], [350, 260], [214, 284]];
  const DOOR = [86, 270];
  const WAY = 'M 20 470 C 120 420 220 468 320 442 C 420 414 470 414 540 432 C 640 456 700 424 782 416 C 900 404 900 312 796 294 C 720 280 700 256 636 264 C 560 274 540 292 470 284 C 400 276 400 252 330 262 C 250 274 250 296 170 282 C 130 274 110 270 86 272';
  const noise = (n) => { const v = Math.sin(n * 91.7 + 13.1) * 4375.5; return v - Math.floor(v); };
  const way = new Path2D(WAY);
  // How the chapter on show stands: lamps of { open, lit }, the hero's lamp and
  // the chosen one (or -1), and the fragments found at the chosen one.
  const state = { chapter: 0, lamps: [], hero: -1, picked: -1, found: 0, total: 0 };

  // The waking moment: the first time the road is seen after a new door, your
  // light climbs into that level's lamp, and you walk on to the next one.
  const SEEN = 'orbbound-road';
  const CATCH = 1.7; // seconds in, when the lamp takes the light
  let seen = [], waking = null, measure = null;
  const keepSeen = () => { try { localStorage.setItem(SEEN, JSON.stringify(seen)); } catch {} };

  // Where you stand at a lamp, or at the chapter's door (10), and which way.
  function stand(i) {
    if (i === 10) return { x: DOOR[0] + 30, y: DOOR[1] + 6, facing: -1 };
    const facing = i >= 5 ? -1 : 1;
    return { x: LAMPS[i][0] - 36 * facing, y: LAMPS[i][1] + 4, facing };
  }
  // How far along the road a place is.
  function along({ x, y }) {
    let best = 0, near = Infinity;
    for (let d = 0, end = measure.getTotalLength(); d <= end; d += 4) {
      const p = measure.getPointAtLength(d), gap = Math.hypot(p.x - x, p.y - y + 4);
      if (gap < near) { near = gap; best = d; }
    }
    return best;
  }

  // Looks for a door opened since the road was last seen, and starts on it.
  function notice(time) {
    seen = seen.filter((i) => objects.doorOpened(i));
    const first = state.chapter * 10;
    const fresh = state.lamps.map((l, i) => i).filter((i) => state.lamps[i].lit && !seen.includes(first + i));
    if (!fresh.length) return;
    seen.push(...fresh.map((i) => first + i));
    keepSeen();
    const i = fresh[fresh.length - 1], next = i + 1;
    waking = { i, chapter: state.chapter, began: time, caught: false, walk: null, open: next < 10 && !!state.lamps[next]?.open };
    // You walk only if the next lamp, or past the last one the door, is where
    // you are going.
    if (state.hero === next) {
      const from = stand(i), to = stand(next), a = along(from), b = along(to);
      const off = (place, d) => { const p = measure.getPointAtLength(d); return [place.x - p.x, place.y - p.y]; };
      waking.walk = { from, to, a, b, start: off(from, a), end: off(to, b), time: Math.min(2.8, Math.max(1.4, Math.abs(b - a) / 100)) };
    }
    count(-1);
  }
  // The rune tally, one short until the lamp has caught.
  function count(more) {
    const [had, total] = haul.count(state.chapter).rune;
    const number = document.querySelector('#haul b');
    if (number) number.textContent = had + more + ' / ' + total;
  }
  function settle() {
    if (!waking) return;
    const { i, open, chapter } = waking;
    waking = null;
    if (chapter !== state.chapter || !state.lamps[i]) return;
    state.lamps[i].lit = true;
    if (open) state.lamps[i + 1].open = true;
    count(0);
  }
  // Holds the lamp dark until the light reaches it.
  function hold(time) {
    if (waking && waking.chapter !== state.chapter) waking = null;
    if (!waking) return;
    const { i } = waking, s = time - waking.began, caught = s >= CATCH;
    state.lamps[i].lit = caught;
    if (waking.open) state.lamps[i + 1].open = caught;
    if (caught && !waking.caught) {
      waking.caught = true;
      sound.play('chime');
    }
    count(caught ? 0 : -1);
    if (s > (waking.walk ? 2.6 + waking.walk.time : 2.9)) settle();
  }
  // The light on its way up, the ring it sends out, and you on the road.
  function moment(c, time) {
    const { i, walk } = waking, s = time - waking.began;
    const [x, y] = LAMPS[i], head = y - 66;
    if (s > 0.8 && s < CATCH) {
      const k = (s - 0.8) / (CATCH - 0.8), e = k * k * (3 - 2 * k);
      const sx = walk ? walk.from.x + 26 * walk.from.facing : x, sy = walk ? walk.from.y - 22 : y - 8;
      for (let n = 0; n < 7; n++) {
        const q = Math.max(0, e - n * 0.045);
        glowAt(c, sx + (x - sx) * q - Math.sin(q * Math.PI) * 34, sy + (head - sy) * q - Math.sin(q * Math.PI) * 30, 26 - n * 3, '150, 235, 240', 0.8 - n * 0.1);
      }
    }
    if (s >= CATCH && s < 2.9) {
      const k = (s - CATCH) / 1.2;
      glowAt(c, x, head, 70 + k * 110, '255, 200, 110', 0.6 * (1 - k));
      c.strokeStyle = `rgba(255, 226, 160, ${0.8 * (1 - k)})`;
      c.lineWidth = 3 * (1 - k) + 0.5;
      c.beginPath();
      c.arc(x, head, 12 + k * 150, 0, Math.PI * 2);
      c.stroke();
    }
    if (!walk) return;
    const gone = Math.max(0, Math.min(1, (s - 2.5) / walk.time)), moving = gone > 0 && gone < 1;
    const d = walk.a + (walk.b - walk.a) * gone, p = measure.getPointAtLength(d);
    const ahead = measure.getPointAtLength(d + Math.sign(walk.b - walk.a) * 3);
    drawFigure(c, p.x + walk.start[0] * (1 - gone) + walk.end[0] * gone, p.y + walk.start[1] * (1 - gone) + walk.end[1] * gone, {
      time, scale: 1.25, held: 'light', vx: moving ? 150 : 0,
      facing: moving ? (ahead.x < p.x ? -1 : 1) : gone ? walk.to.facing : walk.from.facing,
    });
  }

  function disc(c, x, y, r, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function write(c, text, x, y, size, colour) {
    c.font = `${size}px Georgia, serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = colour;
    c.fillText(text, x, y);
  }
  function sky(c, top, foot) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top);
    g.addColorStop(1, foot);
    c.fillStyle = g;
    c.fillRect(-1000, -600, W + 2000, H + 1200);
  }
  function pave(c, layers) {
    c.lineCap = 'round';
    for (const [width, colour, dashes = []] of layers) {
      c.strokeStyle = colour;
      c.lineWidth = width;
      c.setLineDash(dashes);
      c.stroke(way);
    }
    c.setLineDash([]);
  }
  // The stretch already walked is warm: the lower road up to the hero, and the
  // upper one from the bend.
  function walked(c) {
    const lit = state.lamps.filter((l) => l.lit).length;
    const to = Math.max(lit, waking?.walk ? 0 : Math.min(10, state.hero + 1));
    if (!to) return;
    c.save();
    c.beginPath();
    c.rect(-60, 340, 60 + (to > 5 ? W + 120 : LAMPS[to - 1][0]), 220);
    if (to > 5) c.rect(LAMPS[to - 1][0], 180, W, 160);
    c.clip();
    pave(c, [[24, 'rgba(255, 196, 100, 0.22)']]);
    c.restore();
  }
  // Whether a lit lamp stands near enough to wake what is at (x, y).
  const woken = (x, y) => state.lamps.some((l, i) => l.lit && Math.abs(LAMPS[i][0] - x) < 80 && Math.abs(LAMPS[i][1] - y) < 60);

  function city(c, time) {
    sky(c, '#070a1c', '#1a2348');
    for (let i = 0; i < 70; i++) disc(c, noise(i) * W, noise(i + 4) * 200, 0.6 + noise(i + 9), `rgba(220, 230, 255, ${0.25 + 0.35 * Math.sin(time + i)})`);
    glowAt(c, 850, 92, 90, '200, 220, 255', 0.3);
    disc(c, 850, 92, 34, '#d8e6f4');
    for (const [base, tone, wide, seed] of [[252, '#131a38', 54, 3], [400, '#0f1530', 66, 11]]) {
      for (let x = -370, i = 0; x < W + 360; x += wide, i++) {
        const tall = 34 + noise(i + seed) * 66;
        c.fillStyle = tone;
        c.fillRect(x, base - tall, wide - 6, tall);
        c.beginPath();
        c.moveTo(x - 4, base - tall);
        c.lineTo(x + wide / 2 - 3, base - tall - 16 - noise(i) * 16);
        c.lineTo(x + wide - 2, base - tall);
        c.fill();
        const awake = woken(x + wide / 2, base);
        for (let w = 0; w < 3; w++) {
          const wx = x + 8 + (w % 2) * (wide - 30), wy = base - tall + 10 + w * 18;
          if (wy > base - 14) continue;
          const on = awake && noise(i * 5 + w + seed) > 0.35;
          c.fillStyle = on ? `rgba(255, 206, 112, ${0.75 + 0.2 * Math.sin(time * 2 + i + w)})` : 'rgba(90, 108, 160, 0.22)';
          c.fillRect(wx, wy, 7, 10);
        }
      }
    }
    pave(c, [[30, '#0a0f24'], [24, '#2c365e'], [2, 'rgba(160, 180, 230, 0.18)', [10, 12]]]);
    walked(c);
  }

  // The bookcases of the library, painted once.
  let shelves = null;
  function library(c, time) {
    sky(c, '#03141c', '#0a3038');
    if (!shelves) {
      shelves = document.createElement('canvas');
      shelves.width = 1700 * 2;
      shelves.height = H * 2;
      const s = shelves.getContext('2d');
      s.scale(2, 2);
      s.translate(370, 0);
      const colours = ['#7a3b47', '#2f7670', '#8a7038', '#43527f', '#5d4a6e'];
      for (const [base, high, seed, dim] of [[252, 120, 5, 0.45], [400, 112, 40, 0.6]]) {
        for (let x = -370, i = 0; x < W + 360; x += 112, i++) {
          const tall = high - noise(i + seed) * 30;
          s.globalAlpha = dim;
          s.fillStyle = '#0d2a30';
          s.fillRect(x, base - tall, 92, tall);
          for (let row = base - 4; row > base - tall + 24; row -= 30) {
            for (let at = x + 6, n = 0; at < x + 84; n++) {
              const w = 4 + noise(seed + n * 3 + row + i) * 6, h = 14 + noise(seed + row + n + i) * 10;
              s.fillStyle = colours[Math.floor(noise(seed * 3 + n + row + i) * 5) % 5];
              s.fillRect(at, row - h, w - 1, h);
              at += w;
            }
            s.fillStyle = '#6e5630';
            s.fillRect(x, row, 92, 3);
          }
          s.fillStyle = '#1b3a40';
          s.fillRect(x - 6, base - tall - 7, 104, 8);
        }
      }
      s.globalAlpha = 1;
    }
    glowAt(c, 700, -40, 380, '120, 230, 215', 0.28);
    c.drawImage(shelves, -370, 0, 1700, H);
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const [i, x] of [220, 520, 800].entries()) { // light through the water
      const sway = Math.sin(time * 0.5 + i * 2) * 24;
      const g = c.createLinearGradient(0, 0, 0, 470);
      g.addColorStop(0, 'rgba(120, 220, 205, 0.14)');
      g.addColorStop(1, 'rgba(120, 220, 205, 0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - 30, -20);
      c.lineTo(x + 30, -20);
      c.lineTo(x + 130 + sway, 470);
      c.lineTo(x + sway, 470);
      c.fill();
    }
    c.restore();
    c.fillStyle = 'rgba(3, 20, 26, 0.55)';
    for (let i = 0; i < 9; i++) { // fish
      const x = ((time * (8 + i * 2) + noise(i) * 1200) % 1200) - 120, y = 30 + noise(i + 3) * 170 + Math.sin(time + i) * 5;
      c.beginPath();
      c.ellipse(x, y, 8, 3, 0, 0, Math.PI * 2);
      c.moveTo(x - 7, y);
      c.lineTo(x - 13, y - 4);
      c.lineTo(x - 13, y + 4);
      c.fill();
    }
    pave(c, [[32, '#031216'], [26, '#5a4128'], [26, 'rgba(20, 12, 6, 0.55)', [3, 17]], [2, 'rgba(214, 178, 106, 0.35)', [1, 39]]]);
    walked(c);
    for (let i = 0; i < 18; i++) { // loose pages
      const x = (noise(i) * W + time * 8) % W, y = (noise(i + 8) * H + time * 11) % H;
      c.save();
      c.translate(x, y);
      c.rotate(time * 0.5 + i);
      c.fillStyle = 'rgba(220, 228, 205, 0.25)';
      c.fillRect(-5, -3, 10, 7);
      c.restore();
    }
  }

  function mist(c, time) {
    sky(c, '#070914', '#171b30');
    for (let i = 0; i < 7; i++) {
      glowAt(c, ((time * (4 + i) + noise(i) * 1200) % 1300) - 170, 190 + noise(i + 5) * 290, 130 + noise(i + 2) * 90, '140, 155, 200', 0.11);
    }
    pave(c, [[28, '#0a0d1c'], [22, '#252b46']]);
  }

  // A street lamp, or in the library a reading lamp on its desk.
  function lamp(c, i, time) {
    const [x, y] = LAMPS[i], { open = false, lit = false } = state.lamps[i] || {};
    const reading = state.chapter === 1;
    const headY = y - 66, chosen = i === state.picked;
    if (chosen) {
      c.strokeStyle = 'rgba(255, 225, 160, 0.9)';
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(x, y, 30 + Math.sin(time * 3) * 2, 11, 0, 0, Math.PI * 2);
      c.stroke();
    }
    if (lit) {
      glowAt(c, x, headY, 58 + Math.sin(time * 2 + i) * 4, '255, 190, 90', 0.55);
      glowAt(c, x, y, 40, '255, 190, 90', 0.3);
    }
    c.fillStyle = open ? '#6e5630' : '#3a4468';
    if (reading) {
      c.fillRect(x - 24, y - 24, 48, 7);
      for (const dx of [-20, 15]) c.fillRect(x + dx, y - 17, 5, 19);
      c.fillRect(x - 2, headY + 6, 4, y - 24 - headY - 6);
      c.fillRect(x - 9, y - 27, 18, 4);
      const shade = new Path2D(`M ${x - 19} ${headY + 8} Q ${x - 15} ${headY - 16} ${x} ${headY - 18} Q ${x + 15} ${headY - 16} ${x + 19} ${headY + 8} Q ${x} ${headY + 1} ${x - 19} ${headY + 8} Z`);
      c.fillStyle = lit ? '#3f9a78' : open ? '#22503f' : '#1b2140';
      c.fill(shade);
      c.strokeStyle = open ? '#d9b46a' : '#4a557e';
      c.lineWidth = 1.5;
      c.stroke(shade);
      if (lit) disc(c, x, headY + 9, 6 + Math.sin(time * 5 + i) * 0.5, '#fff3c8');
      else if (open) disc(c, x, headY + 9, 3 + Math.sin(time * 5) * 0.8, '#ffb45a');
    } else {
      c.fillRect(x - 3, headY + 12, 6, y - headY - 12);
      c.fillRect(x - 10, y - 4, 20, 6);
      c.beginPath();
      c.moveTo(x - 14, headY - 10);
      c.lineTo(x, headY - 22);
      c.lineTo(x + 14, headY - 10);
      c.fill();
      c.fillRect(x - 9, headY + 12, 18, 4);
      const glass = new Path2D(`M ${x - 11} ${headY - 10} L ${x + 11} ${headY - 10} L ${x + 8} ${headY + 12} L ${x - 8} ${headY + 12} Z`);
      c.fillStyle = lit ? '#ffd98a' : '#1b2140';
      c.fill(glass);
      c.strokeStyle = open ? '#d9b46a' : '#4a557e';
      c.lineWidth = 1.5;
      c.stroke(glass);
      if (lit) disc(c, x, headY + 1 + Math.sin(time * 7 + i), 4.5, '#fffdf0');
      else if (open) disc(c, x, headY + 4, 2.6 + Math.sin(time * 5), '#ffb45a'); // waiting for you
    }
    c.beginPath();
    c.roundRect(x - 18, y + 11, 36, 23, 11.5);
    c.fillStyle = '#141a36';
    c.fill();
    c.strokeStyle = chosen ? '#ffe3a3' : open ? '#a9894f' : '#3a4468';
    c.lineWidth = 1.5;
    c.stroke();
    write(c, String(state.chapter * 10 + i + 1), x, y + 23, 14, open ? '#f4ecd8' : '#7884ac');
  }

  // Where the chapter ends: a door ringed by its runes, lit as they are won.
  function door(c, time) {
    const [x, y] = DOOR, lit = state.lamps.filter((l) => l.lit).length;
    for (const [half, top, colour] of [[34, 112, '#2a335a'], [24, 92, '#0a0e22']]) {
      c.fillStyle = colour;
      c.beginPath();
      c.moveTo(x - half, y);
      c.lineTo(x - half, y - (top - 50));
      c.quadraticCurveTo(x, y - top, x + half, y - (top - 50));
      c.lineTo(x + half, y);
      c.fill();
    }
    glowAt(c, x, y - 46, 30 + Math.sin(time) * 3, '170, 150, 255', 0.3);
    for (let n = 0; n < 10; n++) {
      const a = Math.PI + (n / 9) * Math.PI;
      c.globalAlpha = n < lit ? 1 : 0.22; // the ones still to be won are faint
      drawRune(c, x + Math.cos(a) * 46, y - 56 + Math.sin(a) * 46, 7, state.chapter * 10 + n, { lit: n < lit ? 1 : 0 });
      c.globalAlpha = 1;
    }
  }

  let canvas = null, stage = null, drops = null;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!canvas.offsetParent) return settle();
    const time = now / 1000, dpr = window.devicePixelRatio || 1;
    const vw = canvas.clientWidth, vh = canvas.clientHeight;
    const k = Math.min(vw / W, vh / H);
    stage.style.setProperty('--k', k);
    stage.classList.toggle('small', k < 0.75);
    if (canvas.width !== Math.round(vw * dpr) || canvas.height !== Math.round(vh * dpr)) {
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
    }
    const c = canvas.getContext('2d');
    c.setTransform(k * dpr, 0, 0, k * dpr, (vw - W * k) / 2 * dpr, (vh - H * k) / 2 * dpr);
    if (!waking) notice(time);
    hold(time);
    ([city, library][state.chapter] || mist)(c, time);
    door(c, time);
    for (let i = 9; i >= 0; i--) lamp(c, i, time);
    if (state.hero >= 0 && !waking?.walk) { // you, beside the lamp you have come to
      const { x, y, facing } = stand(state.hero);
      drawFigure(c, x, y, { time, scale: 1.25, held: orbInHand(), facing });
    }
    if (waking) moment(c, time);
    // The fragments of the chosen level, on its card.
    const d = drops.getContext('2d');
    d.clearRect(0, 0, drops.width, drops.height);
    d.save();
    d.scale(drops.width / 110, drops.height / 50);
    for (let n = 0; n < state.total; n++) {
      if (n < state.found) drawDrop(d, 25 + n * 30, 26, 8, time, n);
      else disc(d, 25 + n * 30, 26, 6, 'rgba(120, 135, 180, 0.3)');
    }
    d.restore();
  }

  window.addEventListener('load', () => {
    canvas = document.getElementById('road-canvas');
    stage = document.getElementById('road-stage');
    drops = document.getElementById('road-drops');
    measure = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    measure.setAttribute('d', WAY);
    // A game already under way has seen its lit lamps: only new ones wake.
    try { seen = JSON.parse(localStorage.getItem(SEEN)); } catch { seen = null; }
    if (!Array.isArray(seen)) {
      seen = LEVELS.map((_, i) => i).filter((i) => objects.doorOpened(i));
      keepSeen();
    }
    // A press anywhere ends the moment, and still does what it was for.
    document.getElementById('menu-levels').addEventListener('pointerdown', settle, true);
    requestAnimationFrame(frame);
  });

  return { state, lamps: LAMPS };
})();
