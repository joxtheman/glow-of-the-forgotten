// The card catalogue: how Level 13's hall of small drawers is drawn, and the
// look of every working drawer. The story that happens there is in waking.js.
const catalogue = (() => {
  const PERIOD = 980, CABINET = 196, TALL = 560; // five cabinets, then they repeat
  const HERS = { x: 8168, y: 368, w: 60, h: 44 }; // the one drawer that never opens
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (v) => { const k = clamp(v); return k * k * (3 - 2 * k); };
  const INK = '#150f16';

  const box = (c, x, y, w, h, fill, edge = INK, lw = 1.5) => {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
    if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.strokeRect(x, y, w, h); }
  };
  const dot = (c, x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const line = (c, points, colour, lw = 2) => {
    c.strokeStyle = colour;
    c.lineWidth = lw;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  };
  const glow = (c, x, y, r, rgb, a) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb}, ${a})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const flower = (c, x, y, s) => {
    line(c, [[x, y], [x - 3 * s, y + 13 * s]], '#6f9a5c', 2 * s);
    for (let i = 0; i < 6; i++) dot(c, x + Math.cos(i * 1.05) * 4.6 * s, y + Math.sin(i * 1.05) * 4.6 * s, 3.2 * s, '#f6f1e6');
    dot(c, x, y, 2.4 * s, '#f0c860');
  };

  // One drawer front: a card in a brass holder, stamped red, and a knob.
  // Hers has no stamp, and the writing on it has run in the water.
  function front(c, x, y, w, h, o = {}) {
    box(c, x, y, w, h, o.fill || '#3a2933', '#1c131b', 1.5);
    const cw = w * 0.56, ch = h * 0.34, cx = x + (w - cw) / 2, cy = y + h * 0.16;
    box(c, cx - 2, cy - 2, cw + 4, ch + 4, '#8d6f42', null);
    box(c, cx, cy, cw, ch, o.bright ? '#e9dcb8' : '#a99a7e', null);
    if (o.hers) {
      const wavy = (dy, colour, lw) => line(c, [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]
        .map((q, i) => [cx + cw * q, cy + ch * (0.5 + dy) + (i % 2 ? -1 : 1) * ch * 0.1]), colour, lw);
      wavy(0, 'rgba(70, 66, 100, 0.22)', ch * 0.4);
      wavy(0.04, 'rgba(60, 50, 60, 0.45)', Math.max(0.8, ch * 0.08));
      for (const [q, len] of [[0.28, 0.42], [0.55, 0.3], [0.72, 0.5]]) {
        line(c, [[cx + cw * q, cy + ch * 0.55], [cx + cw * q, cy + ch * (0.55 + len * 0.8)]], 'rgba(70, 66, 100, 0.35)', Math.max(0.8, ch * 0.09));
      }
    } else {
      line(c, [[cx + cw * 0.1, cy + ch * 0.55], [cx + cw * 0.6, cy + ch * 0.55]], '#4a3b30', Math.max(1, ch * 0.16));
      dot(c, cx + cw * 0.82, cy + ch * 0.52, ch * 0.28, o.bright ? '#c0503f' : '#8f4238');
    }
    dot(c, x + w / 2, y + h * 0.74, Math.max(2, h * 0.1), '#b8924e');
  }

  // ---------- The hall behind the road ----------
  const turn = (i) => ((i % 5) + 5) % 5;
  const topOf = (i) => 44 + Math.floor(hash(turn(i)) * 4) * 30;
  // Every small drawer between two places, where it is and its own number.
  function each(from, to, take) {
    for (let i = Math.floor(from / CABINET); i * CABINET < to; i++) {
      for (let r = 0, y = topOf(i) + 7; y + 30 < 536; r++, y += 32) {
        for (let k = 0; k < 4; k++) {
          const x = i * CABINET + 7 + k * 41.5;
          if (x + 38 > from && x < to) take(x, y, i * 97 + r * 7 + k, turn(i) * 97 + r * 7 + k);
        }
      }
    }
  }

  // The still part is painted once and reused: hundreds of drawers a frame
  // would be too much for a phone.
  let tile = null, painted = 0;
  function paintTile() {
    painted = view.scale;
    tile = document.createElement('canvas');
    tile.width = Math.ceil(PERIOD * painted);
    tile.height = Math.ceil(TALL * painted);
    const c = tile.getContext('2d');
    c.setTransform(painted, 0, 0, painted, 0, 0);
    c.fillStyle = 'rgba(18, 12, 22, 0.45)';
    c.fillRect(0, 0, PERIOD, TALL);
    for (let i = 0; i < 5; i++) {
      const x = i * CABINET, top = topOf(i), w = 178;
      box(c, x - 4, top - 14, w + 8, 14, '#47333a');
      box(c, x, top, w, TALL - top, '#271c27');
    }
    each(0, PERIOD, (x, y, n, same) => front(c, x, y, 38, 28, { fill: hash(same) > 0.5 ? '#35262f' : '#3b2a33' }));
    for (let i = 0; i < 5; i++) {
      if (hash(i + 31) <= 0.62) continue; // a rolling ladder on its rail
      const x = i * CABINET, top = topOf(i), lx = x + 30 + hash(i + 2) * 90;
      line(c, [[x, top + 34], [x + 178, top + 34]], '#8d6f42', 3);
      line(c, [[lx, top + 34], [lx - 22, 440]], '#6d5138', 5);
      line(c, [[lx + 26, top + 34], [lx + 4, 440]], '#6d5138', 5);
      for (let y = top + 60; y < 430; y += 26) {
        const s = ((y - top - 34) / (406 - top)) * 22;
        line(c, [[lx - s, y], [lx + 26 - s, y]], '#6d5138', 3);
      }
    }
    c.fillStyle = 'rgba(22, 15, 30, 0.5)'; // far off and quiet, behind what can be stood on
    c.fillRect(0, 0, PERIOD, TALL);
  }

  // ---------- What answers the light ----------
  let rattled = -9, beside = false;
  const shivered = new Map();
  const lit = () => (orb.state === 'broken' || player.dead ? null
    : orb.state === 'held' ? { x: player.x + player.w / 2, y: player.y + player.h / 2 } : orb);

  // Her neighbours knock in their runners as the light comes; a few others only
  // shiver the first time it passes. Hers does neither.
  function update() {
    const l = lit();
    const near = !!l && Math.hypot(l.x - (HERS.x + HERS.w / 2), l.y - (HERS.y + HERS.h / 2)) < 150;
    if (near && !beside) {
      rattled = clock;
      sound.play('rattle');
    }
    beside = near;
    if (!l) return;
    each(l.x - 90, l.x + 90, (x, y, n) => {
      if (hash(n + 13) < 0.06 && !shivered.has(n) && Math.hypot(x + 19 - l.x, y + 14 - l.y) < 90) shivered.set(n, clock);
    });
  }

  const besideHers = (x, y) => y > 356 && y < 420 && ((x + 19 > HERS.x - 70 && x + 38 < HERS.x - 12) || (x > HERS.x + HERS.w + 12 && x < HERS.x + HERS.w + 70));

  // `door` is how long the level's door has been opening, or null.
  function wall(c, camera, up, door) {
    if (!tile || painted !== view.scale) paintTile();
    const from = camera - 60, to = camera + view.width + 60, roof = view.top - up - 20;
    if (roof < 0) { // the climb takes the view above the cabinets
      c.fillStyle = 'rgba(20, 14, 26, 0.7)';
      c.fillRect(from, roof, to - from, -roof);
    }
    for (let x = Math.floor(from / PERIOD) * PERIOD; x < to; x += PERIOD) c.drawImage(tile, x, 0, PERIOD, TALL);
    const knock = 1 - (clock - rattled) / 1.4;
    each(from, to, (x, y, n) => {
      if (door !== null) { // the door gives, and they open one after another
        const out = opening(x, door);
        if (out > 0 && hash(n + 5) < 0.4 && y > 130 && y < 420) { // clear of the level's name
          box(c, x + 2, y + 2, 34, 8 + out * 8, '#241922');
          for (let q = 0; q < 4; q++) box(c, x + 6 + q * 7, y - 5 * out, 6, 9, '#d8c9a2', '#6b5a3c', 0.8);
          front(c, x - 1, y + 10 * out, 40, 28, { fill: '#433039' });
          return;
        }
      }
      if (knock > 0 && besideHers(x, y)) {
        const j = Math.sin(clock * 42 + n) * 2.4 * knock;
        box(c, x + 2, y + 2, 34, 10, '#241922');
        front(c, x - 1 + j, y + 6 * knock, 40, 28, { fill: '#4a3440', bright: true });
        for (const s of [-1, 1]) line(c, [[x + 19 + 24 * s, y + 6], [x + 19 + 30 * s, y + 3]], `rgba(255, 232, 180, ${knock})`, 2);
        return;
      }
      const t = clock - (shivered.get(n) ?? -9);
      if (t < 0.5) front(c, x + Math.sin(t * 48) * 2 * (1 - t / 0.5), y + 3 * Math.sin(t * 6.3), 38, 28, { fill: '#433039' });
    });
    if (HERS.x + 100 > from && HERS.x - 40 < to) { // hers: a cabinet of its own
      box(c, HERS.x - 14, HERS.y - 22, HERS.w + 28, 12, '#5a414a');
      box(c, HERS.x - 10, HERS.y - 10, HERS.w + 20, 82, '#2f212c');
      front(c, HERS.x, HERS.y, HERS.w, HERS.h, { fill: '#46323d', hers: true });
      flower(c, HERS.x + HERS.w / 2 + 9, HERS.y + HERS.h * 0.68, 0.9);
    }
  }

  // The blocks you climb are cabinets too, brighter, with a brass ledge on top.
  function face(c, x, y, w, h) {
    const camera = cameraX();
    if (x > camera + view.width + 20 || x + w < camera - 20) return;
    box(c, x - 4, y + 6, w + 8, h - 6, 'rgba(8, 5, 10, 0.5)', null);
    box(c, x + 1.5, y + 10, w - 3, h - 10, '#3a2830', '#0f0a10', 3);
    const cols = Math.floor((w - 8) / 48), cw = (w - 8) / cols;
    for (let r = 0; y + 18 + r * 34 + 30 <= y + h; r++) {
      for (let k = 0; k < cols; k++) front(c, x + 4 + k * cw + 2, y + 18 + r * 34, cw - 4, 30, { fill: '#5a4048', bright: true });
    }
    box(c, x, y, w, 11, '#8a6a46', '#0f0a10', 2);
    box(c, x, y, w, 3, '#f0d9a0', null);
  }

  // ---------- Her drawings, in crayon, in a square of 100 ----------
  const DOODLE = {
    frog(c) {
      c.fillStyle = '#5c9e4c';
      c.beginPath();
      c.ellipse(50, 62, 27, 20, 0, 0, 7);
      c.fill();
      for (const x of [36, 64]) { dot(c, x, 41, 10, '#5c9e4c'); dot(c, x, 40, 6, '#fff'); dot(c, x + 1, 41, 3, '#222'); }
      line(c, [[34, 64], [50, 74], [66, 64]], '#234a1c', 3.5);
      for (const s of [-1, 1]) line(c, [[50 + 22 * s, 72], [50 + 40 * s, 64], [50 + 34 * s, 86], [50 + 44 * s, 88]], '#5c9e4c', 5);
      for (const y of [18, 26]) line(c, [[10, y + 8], [22, y]], '#d09a30', 3);
    },
    monster(c) { // herself, pulling a face
      dot(c, 50, 52, 27, '#e8b98c');
      for (const s of [-1, 1]) line(c, [[50 + 22 * s, 36], [50 + 38 * s, 24], [50 + 42 * s, 38]], '#7a4a2a', 7);
      line(c, [[26, 38], [40, 26], [54, 30], [72, 34]], '#7a4a2a', 8);
      for (const x of [40, 60]) { dot(c, x, 46, 7, '#fff'); dot(c, x + (x < 50 ? 3 : -3), 47, 3, '#222'); }
      line(c, [[32, 62], [50, 70], [68, 62]], '#8b2c2c', 4);
      c.fillStyle = '#d5607a';
      c.beginPath();
      c.ellipse(50, 76, 8, 11, 0, 0, 7);
      c.fill();
      for (const s of [-1, 1]) line(c, [[50 + 42 * s, 82], [50 + 28 * s, 68], [50 + 19 * s, 63]], '#e8b98c', 6);
    },
    surprised(c) { // him, as she hoped he would be
      line(c, [[50, 44], [50, 76]], '#3f5f9c', 9);
      line(c, [[50, 74], [38, 94]], '#3b3b4a', 6);
      line(c, [[50, 74], [62, 94]], '#3b3b4a', 6);
      line(c, [[50, 54], [30, 44], [24, 26]], '#3f5f9c', 5);
      line(c, [[50, 54], [70, 44], [76, 26]], '#3f5f9c', 5);
      dot(c, 24, 24, 5, '#e8b98c');
      dot(c, 76, 24, 5, '#e8b98c');
      dot(c, 50, 30, 18, '#e8b98c');
      line(c, [[34, 18], [44, 10], [62, 12], [68, 22]], '#6b3f22', 7);
      for (const x of [43, 57]) { dot(c, x, 27, 4.5, '#fff'); dot(c, x, 27, 2, '#222'); line(c, [[x - 5, 19], [x + 5, 17]], '#6b3f22', 2); }
      dot(c, 50, 39, 7, '#6a2222'); // the round mouth
      for (const [x, y, dx] of [[8, 14, 8], [92, 14, -8]]) { line(c, [[x, y], [x + dx, y + 5]], '#d09a30', 3); line(c, [[x, y + 14], [x + dx, y + 14]], '#d09a30', 3); }
    },
    boat(c) { line(c, [[20, 62], [80, 62], [68, 82], [32, 82], [20, 62]], '#8a5a34', 6); line(c, [[50, 62], [50, 18], [76, 54], [50, 54]], '#3f6f9c', 5); },
    kite(c) { line(c, [[50, 10], [76, 40], [50, 66], [24, 40], [50, 10], [50, 66]], '#c0503f', 5); line(c, [[50, 66], [40, 80], [58, 88], [46, 96]], '#3f5f9c', 4); },
    cat(c) {
      dot(c, 50, 58, 24, '#d08a3c');
      line(c, [[30, 44], [30, 22], [46, 36]], '#d08a3c', 7);
      line(c, [[70, 44], [70, 22], [54, 36]], '#d08a3c', 7);
      dot(c, 42, 54, 4, '#222');
      dot(c, 58, 54, 4, '#222');
      line(c, [[20, 66], [40, 68]], '#222', 2);
      line(c, [[60, 68], [80, 66]], '#222', 2);
    },
    sun(c) {
      dot(c, 50, 50, 20, '#e0a830');
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        line(c, [[50 + 28 * Math.cos(a), 50 + 28 * Math.sin(a)], [50 + 42 * Math.cos(a), 50 + 42 * Math.sin(a)]], '#e0a830', 5);
      }
    },
    flower(c) {
      line(c, [[50, 90], [50, 48]], '#5c9e4c', 5);
      for (let i = 0; i < 6; i++) dot(c, 50 + Math.cos(i * 1.05) * 17, 38 + Math.sin(i * 1.05) * 17, 11, '#c86a9a');
      dot(c, 50, 38, 9, '#e0a830');
    },
  };

  // A leaf of paper with a drawing on it; a card of the catalogue is stamped.
  function paper(c, x, y, w, h, kind, tilt = 0, stamp = false) {
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    box(c, -w / 2, -h / 2, w, h, '#f1e6c6', '#7a6844', 1);
    line(c, [[0, -h / 2 + 2], [0, h / 2 - 2]], 'rgba(120, 100, 60, 0.28)', 0.8);
    const s = (Math.min(w, h) * 0.9) / 100;
    c.save();
    c.scale(s, s);
    c.translate(-50, -50);
    DOODLE[kind](c);
    c.restore();
    if (stamp) dot(c, w / 2 - w * 0.13, h / 2 - h * 0.15, w * 0.08, 'rgba(190, 66, 52, 0.9)');
    c.restore();
  }

  // ---------- A working drawer, in any level ----------
  // Shut, it is a front in the wall with a faint line to where it will reach.
  function drawer(c, d) {
    const left = d.side === 'left', out = left ? 1 : -1; // which way it slides
    const slot = left ? d.x : d.x + d.w;
    c.setLineDash([5, 7]);
    c.strokeStyle = 'rgba(224, 189, 116, 0.35)';
    c.lineWidth = 1.5;
    c.strokeRect(d.x, d.y, d.w, 16);
    c.setLineDash([]);
    box(c, slot - 7 + out * -3, d.y - 10, 14, 42, '#6b4a2c');
    const [x, y, w] = d.rect;
    if (w < 6) {
      dot(c, slot + out * 4, d.y + 10, 4, '#e0bd74');
      return;
    }
    const end = left ? x + w : x; // the front you pull it by
    for (let q = x + 12; q < x + w - 18; q += 13) box(c, q, y - 6 + hash(q) * 3, 9, 10, '#d8c9a2', '#6b5a3c', 0.8);
    box(c, x, y, w, 19, '#6b4a2c');
    box(c, x, y, w, 4, '#e0bd74', null);
    line(c, [[x + 10, y + 11], [x + w - 10, y + 11]], '#3b2717', 2);
    box(c, end - (left ? 7 : 6), y - 3, 13, 27, '#7d5833');
    dot(c, end + out * 8, y + 10, 5, '#f0d089');
    if (d.unfold > 0) { // her note opens as the drawer comes out
      const k = ease(d.unfold), mx = x + w / 2, my = y - 6 - 20 * k;
      glow(c, mx, my, 42, '255, 232, 180', 0.4 * k);
      paper(c, mx, my, 40, 34 * Math.max(0.15, k), d.note, -0.08);
    }
  }

  // ---------- The door ----------
  // The wave runs from the door back, and later closes the same way.
  const opening = (x, t) => clamp((t - 0.4 - (gate.x - x) / 500) / 0.3) * clamp((7.4 + (gate.x - x) / 900 - t) / 0.4);
  const CARDS = ['boat', 'kite', 'cat', 'sun', 'flower', 'frog'];
  // A card for every child rises, hangs in the air, and goes home.
  function cards(c, t, time) {
    for (let i = 0; i < 22; i++) {
      const x = 8130 + hash(i + 3) * 780, y = 158 + hash(i + 11) * 170;
      const from = { x: x + (hash(i + 19) - 0.5) * 60, y: 340 + hash(i + 23) * 60 };
      const up = ease((t - 0.6 - (gate.x - from.x) / 500 - hash(i + 29) * 0.5) / 1.3);
      const home = ease((t - 6.3 - (gate.x - from.x) / 900 - hash(i + 31) * 0.3) / 1.1);
      const k = up * (1 - home);
      if (k <= 0.02) continue;
      const px = from.x + (x - from.x) * k, py = from.y + (y - from.y) * k + Math.sin(time * 1.6 + i) * 4 * k;
      c.save();
      c.globalAlpha = clamp(k * 4);
      glow(c, px, py, 34, '255, 232, 180', 0.34 * k);
      paper(c, px, py, 38 * (0.5 + 0.5 * k), 30 * (0.5 + 0.5 * k), CARDS[i % CARDS.length],
        (hash(i + 7) - 0.5) * 0.9 + Math.sin(time * 1.3 + i) * 0.06, true);
      c.restore();
    }
  }

  // Her dictionary, heavy enough to weigh a plate.
  function book(c, x, bottom) {
    box(c, x, bottom - 20, 52, 20, '#7c3440');
    box(c, x + 4, bottom - 16, 46, 12, '#e9dcb8', null);
    box(c, x, bottom - 22, 52, 5, '#93404c');
    box(c, x, bottom - 5, 52, 5, '#93404c');
  }

  function reset() {
    rattled = -9;
    beside = false;
    shivered.clear();
  }

  return { reset, update, wall, face, drawer, cards, book };
})();
