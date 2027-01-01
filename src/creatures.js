// What the creatures look like. Each is dangerous in its own way: the mite
// prickles, the Clasp alone has jaws, the shade asks for quiet. Only drawing is
// here; what they do, and what hurts, is in enemies.js and chapter2.js.
const creatureArt = (() => {
  const INK = '#111a2e';

  const paths = new Map(); // the shapes that never change are read once
  const kept = (d) => paths.get(d) ?? paths.set(d, new Path2D(d)).get(d);
  function paint(c, path, colour, edge, width = 1.4) {
    if (colour) { c.fillStyle = colour; c.fill(path); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(path); }
  }
  const fill = (c, d, colour, edge, width) => paint(c, new Path2D(d), colour, edge, width);
  function line(c, d, colour, width) {
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.stroke(new Path2D(d));
  }
  function oval(c, x, y, rx, ry, colour, turn = 0, edge, width = 1.2) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
    if (colour) { c.fillStyle = colour; c.fill(); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(); }
  }
  function glow(c, x, y, r, rgb, strength) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb}, ${strength})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Circling sparks, fewer as it comes round.
  function sparks(c, x, y, wide, count, time, colour = '#d9fbff') {
    for (let i = 0; i < count; i++) {
      const a = time * 5 + (i * Math.PI * 2) / Math.max(3, count);
      oval(c, x + Math.cos(a) * wide, y + Math.sin(a) * 4, 2.2, 2.2, colour);
    }
  }
  // Draws `what` about a creature's place, at the size it has in the world.
  function at(c, x, y, size, facing, what) {
    c.save();
    c.translate(x, y);
    c.scale(size * facing, size);
    c.lineCap = c.lineJoin = 'round';
    what();
    c.restore();
  }
  const heroX = () => player.x + player.w / 2;

  // ---------- Mite: prickly ----------
  function mite(c, m, time) {
    const x = m.x + MITE_W / 2, dazed = m.dazed > 0;
    // One that has seen the hero hops, stands up on its legs and bristles.
    const alert = !dazed && m.hunting;
    const since = alert ? time - (m.spotted ?? -9) : 9;
    const hop = since < 0.35 ? Math.sin((since / 0.35) * Math.PI) * 11 : 0;
    const lift = alert ? 3 : 0;
    if (!dazed) glow(c, x, m.y + MITE_H - 8, alert ? 40 : 30, m.iron ? '150, 175, 225' : '255, 60, 80', alert ? 0.5 : 0.32);
    // An iron mite has a mite's shape, but in riveted steel: look twice.
    const [spine, edge, tip, body, spot] = dazed ? ['#6d6a80', '#2c2a3a', '#b9b8c8', '#4e4b5e', '#8b889c']
      : m.iron ? ['#8f9bb0', INK, '#eef3fc', '#3d424e', '#c3ccdd']
        : ['#c7405a', '#3a0d1c', '#ffd9c4', '#7c1f37', '#e8788a'];
    at(c, x, m.y + MITE_H - hop, 1.12, 1, () => {
      const step = dazed ? 0 : Math.sin(time * (alert ? 24 : 12) + m.min) * 2.5;
      for (const [hip, k] of [[-8, 1], [0, -1], [8, 1]]) line(c, `M ${hip} ${-6 - lift} L ${hip + step * k} 0`, edge, 3.4);
      c.translate(alert ? Math.sin(time * 40) * 1.2 : 0, -lift);
      const reach = alert ? 1.18 : dazed ? 0.72 : 1 + Math.sin(time * 3 + m.min) * 0.04;
      for (let n = 0; n < 17; n++) {
        // Its bristles sweep back from the way it is walking.
        const a = Math.PI * (0.92 + (n / 16) * 1.16) + (dazed ? (n < 8 ? -0.25 : 0.25) : -m.dir * 0.17);
        const long = (n % 2 ? 18 : 22) * reach;
        const to = (turn, far) => `${Math.cos(a + turn) * far} ${-12 + Math.sin(a + turn) * far * (dazed ? 0.55 : 0.88)}`;
        fill(c, `M ${to(-0.17, 9)} L ${to(0, long)} L ${to(0.17, 9)} Z`, spine, edge, 0.8);
        line(c, `M ${to(0, long * 0.72)} L ${to(0, long)}`, tip, 1.3);
      }
      oval(c, 0, -12, 11, 9.5, body, 0, edge);
      for (const [sx, sy] of [[-4, -15], [3, -12], [-1, -8], [6, -16]]) oval(c, sx, sy, m.iron ? 1.7 : 1.4, m.iron ? 1.7 : 1.4, spot);
      if (alert && since < 0.5) { // the flash of being seen
        c.globalAlpha = 1 - since / 0.5;
        oval(c, 0, -12, 6 + since * 34, 6 + since * 34, null, 0, '#ffd98a', 2);
        c.globalAlpha = 1;
      }
    });
    if (m.iron) drawRebuff(c, m, x + m.dir * 17, m.y + 8, time);
    if (dazed) sparks(c, x, m.y - 6, 16, Math.ceil(m.dazed / 2), time);
  }

  // ---------- Clasp: the only jaws there are ----------
  function clasp(c, h, time) {
    const x = h.x + HOPPER_W / 2, y = h.y + HOPPER_H;
    const stunned = h.dazed > 0, air = h.floor - y > 1;
    const gape = stunned ? 0.06 : air ? 0.55 : h.t > HOPPER_REST - 0.3 ? 0.44
      : h.hunting ? 0.16 + 0.28 * Math.abs(Math.sin(time * 7)) : 0.28 + 0.09 * Math.sin(time * 3 + h.min);
    at(c, x, y, 0.85, h.dir, () => {
      const iron = '#c3ccdd', leather = stunned ? '#545067' : '#7a3038';
      const hx = -18, hy = -10, cos = Math.cos(gape), sin = Math.sin(gape);
      const up = (px, py) => `${hx + px * cos + py * sin} ${hy - px * sin + py * cos}`; // on the upper cover
      if (!stunned) fill(c, `M ${hx} ${hy} L ${up(37, 2)} L 20 -8 Z`, '#14070c');
      fill(c, 'M -19 -10 L 21 -8 L 21 -1 L -18 -1 Z', leather, '#c9a25c', 1.3);
      fill(c, 'M -15 -10 L 19 -8.4 L 19 -5.4 L -15 -6.6 Z', '#efe3c0');
      for (let n = 0; n < 3; n++) fill(c, `M ${-6 + n * 8} ${-9.5 + n * 0.4} L ${-3 + n * 8} ${-17 + n * 0.4} L ${n * 8} ${-9 + n * 0.4} Z`, iron, '#39415a', 0.8);
      for (let n = 0; n < 4; n++) fill(c, `M ${up(14 + n * 6.4, 0)} L ${up(17 + n * 6.4, 9.5)} L ${up(20 + n * 6.4, 0)} Z`, iron, '#39415a', 0.8);
      fill(c, `M ${up(1, 1)} L ${up(1, -10)} L ${up(42, -8)} L ${up(42, 0.5)} Z`, leather, '#c9a25c', 1.4);
      fill(c, `M ${up(5, 0)} L ${up(40, 0)} L ${up(40, 2.5)} L ${up(5, 2.5)} Z`, '#efe3c0');
      line(c, `M ${up(8, -7.5)} L ${up(34, -6.5)} M ${up(8, -3)} L ${up(34, -2.4)}`, '#c9a25c', 1);
      fill(c, `M ${up(38, -11)} L ${up(46, -10)} L ${up(46, 8)} L ${up(40, 8)} L ${up(40, 4)} L ${up(42.5, 4)} L ${up(42.5, -6)} L ${up(38, -6)} Z`, '#8b93a6', '#1f2436', 1);
      fill(c, 'M -22 -13 Q -27 -6 -20 0 L -16 -1 L -16 -11 Z', '#4b2026', '#c9a25c', 1);
    });
    if (stunned) sparks(c, x, y - 34, 17, Math.ceil(h.dazed / 2), time);
    drawRebuff(c, h, x + h.dir * 20, y - 14, time);
  }

  // ---------- Spider: patient ----------
  function spider(c, s, time) {
    const dazed = s.dazed > 0, dropping = !dazed && ['warn', 'fall', 'hang'].includes(s.state);
    const x = s.x + (s.state === 'warn' ? Math.sin(time * 70) * 2.5 : 0), y = s.y;
    line(c, `M ${s.x} 0 L ${x} ${y - 8}`, 'rgba(226, 228, 244, 0.55)', 1);
    if (!dazed) glow(c, x, y, 30, '160, 230, 80', 0.3);
    const legs = [[[14, -47], [25, -18]], [[23, -38], [31, -7]], [[15, -23], [19, -1]], [[8, -12], [7, -4]]];
    at(c, x, y + 25.5 * 0.68, 0.68, 1, () => {
      for (const side of [-1, 1]) {
        legs.forEach(([knee, foot], n) => {
          // Waiting, one foot taps; climbing back, they work the thread.
          const tap = dazed || dropping ? 0 : s.state === 'up' ? Math.sin(time * 12 + n * 2 + side) * 3
            : side > 0 && n === 2 ? Math.max(0, Math.sin(time * 5 + s.x)) * 6 : 0;
          const k = dazed ? [knee[0] * 0.55, knee[1] * 0.55 - 12] : [knee[0] * (dropping ? 0.85 : 1), knee[1] - (dropping ? 5 : 0)];
          const f = dazed ? [2 + n * 2, -16 + n * 4] : [foot[0] * (dropping ? 0.72 : 1), foot[1] - tap];
          const d = `M ${side * 2.5} ${-28 + n * 2.5} L ${side * k[0]} ${k[1]} L ${side * f[0]} ${f[1]}`;
          line(c, d, dazed ? '#8b889c' : '#a6d94a', 3.2);
          line(c, d, '#10200a', 1.9);
          oval(c, side * k[0], k[1], 1.6, 1.6, dazed ? '#b9b8c8' : '#e4ff7a');
        });
      }
      const shell = dazed ? '#55604f' : '#17290d', edge = dazed ? '#8b889c' : '#a6d94a';
      oval(c, 0, -30, 7, 9, shell, 0, edge, 1.2);
      fill(c, 'M -3.5 -35 L 3.5 -35 L 0 -30 Z M -3.5 -25 L 3.5 -25 L 0 -30 Z', dazed ? '#b9b8c8' : '#e4ff7a');
      oval(c, 0, -19, 3.8, 4, shell, 0, edge);
      line(c, 'M -2 -16 L -3 -12 M 2 -16 L 3 -12', dazed ? '#b9b8c8' : '#e4ff7a', 1.3);
    });
    if (dazed) sparks(c, x, y - 20, 13, Math.ceil(s.dazed / 2), time);
  }

  // ---------- Pike: from below ----------
  const FIN = '#d0603a', FIN_DAZED = '#7d7890';
  function pike(c, f, time) {
    const dazed = f.dazed > 0, x = f.x, y = f.y;
    if (!dazed) glow(c, x, y, 30, '255, 130, 110', 0.28);
    const size = 0.54;
    at(c, x, y + (dazed ? 18 : 36) * size, size, f.face ?? 1, () => {
      if (dazed) { c.translate(-2, -18); c.scale(1, -1); c.rotate(1.08); c.translate(3, 33); } // on its side, belly up
      else if (!f.rising) { c.translate(0, -36); c.scale(1, -1); c.translate(0, 36); }     // the far side of the leap: nose first
      const flick = dazed ? 0 : Math.sin(time * 13) * 2.5;
      const P = [[-17, -11], [-19, -36], [-8, -54], [11, -62]]; // the bend of its back, tail to head
      const on = (t) => [0, 1].map((i) => (1 - t) ** 3 * P[0][i] + 3 * (1 - t) ** 2 * t * P[1][i] + 3 * (1 - t) * t * t * P[2][i] + t ** 3 * P[3][i]);
      const across = (t) => { // towards the back, the outside of the bend
        const a = on(Math.max(0, t - 0.02)), b = on(Math.min(1, t + 0.02)), dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
        return [dy / d, -dx / d];
      };
      const wide = (t) => 2.6 + 8.4 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.04)) ** 1.3;
      const spot = (t, far) => { const p = on(t), n = across(t); return [p[0] + n[0] * far, p[1] + n[1] * far]; };
      const side = (t, k) => spot(t, wide(t) * k).join(' ');
      const out = (t, far) => spot(t, far).join(' ');
      const fin = dazed ? FIN_DAZED : FIN;
      fill(c, `M -17 -11 L ${-31 + flick} -3 Q -22 -2 -16 -4 Q -14 5 ${-9 + flick} 9 L -12 -10 Z`, fin, '#4a1d12', 1.2);
      fill(c, `M ${side(0.22, 1)} L ${out(0.24, 20)} L ${side(0.44, 1)} Z`, fin, '#4a1d12', 1.2);
      fill(c, `M ${side(0.26, -1)} L ${out(0.2, -17)} L ${side(0.4, -1)} Z`, fin, '#4a1d12', 1.2);
      const ts = Array.from({ length: 17 }, (_, n) => n / 16), belly = ts.slice(1, 15);
      fill(c, `M ${ts.map((t) => side(t, 1)).join(' L ')} L 36 -71 L ${ts.slice().reverse().map((t) => side(t, -1)).join(' L ')} Z`, dazed ? '#6a667c' : '#4f8a6c', '#0f2a22', 1.6);
      fill(c, `M ${belly.map((t) => side(t, -0.9)).join(' L ')} L ${belly.slice().reverse().map((t) => side(t, -0.15)).join(' L ')} Z`, dazed ? '#a9a6ba' : '#e3ecc8');
      for (let n = 0; n < 7; n++) {
        const t = 0.14 + n * 0.095, [sx, sy] = spot(t, wide(t) * (n % 2 ? 0.55 : 0.2));
        oval(c, sx, sy, 2.4, 1.4, dazed ? '#9b98ac' : '#e6efb8', -0.9);
      }
      line(c, `M ${side(0.74, 0.85)} Q ${out(0.69, 0)} ${side(0.74, -0.85)}`, '#0f2a22', 1.4); // the gill
      line(c, `M ${side(0.9, -0.15)} L 34 -70.4`, '#0f2a22', 1.2); // the closed needle of its jaws
      fill(c, `M ${side(0.68, -0.8)} L ${out(0.52, -18)} L ${side(0.6, -1)} Z`, fin, '#4a1d12', 1.1);
      const [ex, ey] = spot(0.9, 1.6);
      oval(c, ex, ey, 3.8, 3.8, dazed ? '#c9c7d6' : '#f1cf4a', 0, '#0f2a22', 1);
      if (dazed) line(c, `M ${ex - 2} ${ey - 2} l 4 4 m 0 -4 l -4 4`, '#15121f', 1.3);
      else oval(c, ex + 0.5, ey, 1.8, 1.8, '#101014');
    });
    if (dazed) sparks(c, x, y - 24, 13, Math.ceil(f.dazed / 2), time);
  }

  // ---------- Magpie: greedy ----------
  function magpie(c, b, time) {
    const dazed = b.dazed > 0;
    const flying = !dazed && (b.state !== 'perch' || Math.hypot(b.x - b.homeX, b.y - b.homeY) > 2);
    const watching = b.watch > 0.7;
    const x = b.x + (watching ? Math.sin(time * 40) * 1.5 : 0), d = b.facing;
    const size = 0.72, feet = b.y + 12;
    if (!flying && b.x === b.homeX && b.y === b.homeY) { // its perch
      c.fillStyle = INK;
      c.fillRect(b.homeX - 24, b.homeY + 12, 48, 5);
    }
    const head = dazed ? [5, -29] : flying ? [23, -31] : [15, -37];
    const flap = flying ? Math.sin(time * 18) * 11 : 0;
    // Its one eye never leaves the light, or whoever carries it.
    const prey = orb.state === 'held' ? [heroX(), player.y] : [orb.x, orb.y];
    at(c, x, feet, size, d, () => {
      c.translate(2, 0);
      if (!flying) line(c, 'M -2 -13 L -3 -1 L 3 -1 M 6 -15 L 8 -1 L 13 -1', '#d9b46a', 2);
      fill(c, 'M -10 -20 L -39 -3 L -34 3 L -4 -12 Z', '#176b6e', '#f4ecd8', 1.4);
      line(c, 'M -12 -17 L -34 -2', '#7fd8c8', 1.4);
      oval(c, -3, -21, 13.5, 9.5, '#121a31', -0.45, '#f4ecd8', 1.6);
      oval(c, 2, -17, 7.5, 5.6, '#f4ecd8', -0.5);
      fill(c, `M -2 -26 Q ${head[0] - 11} ${head[1] - 2} ${head[0] - 3} ${head[1] - 5} L ${head[0] + 3} ${head[1] + 4} Q ${head[0] - 6} ${head[1] + 7} 7 -19 Z`, '#121a31');
      oval(c, head[0], head[1], 7.4, 6.8, '#121a31', 0, '#f4ecd8', 1.5);
      fill(c, `M ${head[0] + 4} ${head[1] - 4.5} L ${head[0] + 18} ${head[1] + 1} Q ${head[0] + 20} ${head[1] + 5} ${head[0] + 16} ${head[1] + 6} L ${head[0] + 14} ${head[1] + 3} L ${head[0] + 4} ${head[1] + 3} Z`, '#d9b46a', '#3a2a10', 1);
      fill(c, `M -1 -27 L -23 ${-40 + flap} L -15 ${-27 + flap * 0.4} L -20 ${-26 + flap * 0.4} L -9 -17 Z`, '#24407a', '#f4ecd8', 1.4);
      fill(c, `M -5 -26 L -16 ${-34 + flap * 0.7} L -10 -22 Z`, '#f4ecd8');
      const eye = [head[0] + 1.5, head[1] - 1];
      if (dazed) {
        line(c, `M ${eye[0] - 3} ${eye[1]} Q ${eye[0]} ${eye[1] + 2.5} ${eye[0] + 3} ${eye[1]}`, '#f4ecd8', 1.6);
        return;
      }
      const a = Math.atan2(prey[1] - (feet + eye[1] * size), (prey[0] - (x + (eye[0] + 2) * size * d)) * d);
      oval(c, eye[0], eye[1], 4.4, 4.4, watching ? '#ff9a7a' : '#ffffff', 0, '#121a31', 1);
      oval(c, eye[0] + Math.cos(a) * 1.8, eye[1] + Math.sin(a) * 1.8, watching || flying ? 1.4 : 2.2, watching || flying ? 2.8 : 2.2, '#0a0a12');
    });
    if (dazed) sparks(c, x, b.y - 22, 16, 3, time, '#ffe3a3');
    else if (watching) { // about to swoop
      c.font = '700 22px system-ui, sans-serif';
      c.fillStyle = '#ffd25a';
      c.fillText('!', x - 3, b.y - 30);
    }
  }

  // ---------- Moths: smothering ----------
  const UPPER = 'M 1 -2 Q 6 -12 13 -9 Q 12 -2 2 1 Z', LOWER = 'M 1 1 Q 10 1 8 8 Q 3 9 1 4 Z';
  function wings(c, x, y, size, turn, beat, n) {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.scale(size, size);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side * beat, 1);
      paint(c, kept(UPPER), n % 3 ? '#e7bd6c' : '#f4dfae', '#4a3018', 1);
      paint(c, kept(LOWER), '#b98548', '#4a3018', 1);
      c.restore();
    }
    oval(c, 0, 0, 1.5, 5, '#3b2a20');
    c.restore();
  }
  // One creature, but never one moth. [across, down, size] about its middle.
  const CLOUD = [[0, 0, 1.1], [-13, -10, 0.85], [12, -12, 0.95], [-17, 6, 0.95], [16, 7, 0.8], [-6, 15, 0.75], [7, 17, 0.85],
    [2, -19, 0.7], [-22, -5, 0.6], [22, -4, 0.65], [19, -17, 0.5], [-18, -18, 0.55], [-19, 16, 0.5], [18, 18, 0.55]];
  function moths(c, m, time) {
    if (m.swarm) { // lots of little ones, filling the column or the ball
      for (let y = m.y - m.half + 18; y <= m.y + m.half - 18; y += 30) glow(c, m.x, y, 34, '255, 190, 90', 0.3);
      glow(c, m.x, m.y, 34, '255, 190, 90', 0.3);
      for (let i = 0; i < 26; i++) {
        const x = m.x + Math.sin(time * (2.3 + (i % 4) * 0.4) + i * 2.4) * 13;
        const y = m.y - m.half + ((i + 0.5) / 26) * 2 * m.half + Math.sin(time * 5 + i) * 4;
        wings(c, x, y, 0.68, Math.sin(i * 2.7 + time) * 0.4, 0.35 + 0.65 * Math.abs(Math.sin(time * 16 + i)), i);
      }
      return;
    }
    const y = m.y + (m.lured ? 0 : Math.sin(time * 4 + m.min) * 2);
    const roused = !m.lured && Math.abs(heroX() - m.x) < 150, speed = roused ? 2.4 : m.lured ? 1.6 : 1;
    glow(c, m.x, y, 40, '255, 190, 90', 0.34);
    CLOUD.forEach(([dx, dy, size], n) => {
      let px = dx * (roused ? 0.8 : 0.9), py = dy * (roused ? 0.8 : 0.9);
      if (m.lured) { // crowding round the light
        const a = n * 2.4 + time * 1.4, r = 7 + (n % 3) * 5;
        px = Math.cos(a) * r;
        py = Math.sin(a) * r;
      }
      px += Math.sin(time * (2.1 + (n % 4) * 0.3) * speed + n + m.min) * 3;
      py += Math.cos(time * (2.6 + (n % 3) * 0.4) * speed + n * 2) * 2.6;
      wings(c, m.x + px, y + py, size * 0.92, Math.sin(n * 2.7 + time) * 0.4, 0.35 + 0.65 * Math.abs(Math.sin(time * 17 * speed + n)), n);
    });
  }

  // ---------- Silverfish: many ----------
  const SLIVER = 'M 14 0 Q 9 -7 -2 -4.5 L -15 0 L -2 4.5 Q 9 7 14 0 Z';
  function silver(c, f, time) {
    const stunned = f.dazed > 0, i = deep.silver.indexOf(f);
    const quick = Math.abs(heroX() - f.x - FISH_W / 2) < SILVER_SIGHT ? 2 : 1;
    const wave = stunned ? 0 : Math.sin(time * 7 * quick - i * 1.4); // the line of them ripples
    const size = 0.94;
    c.save();
    c.translate(f.x + FISH_W / 2, f.y + FISH_H - 7 * size + wave * 1.4);
    c.scale(f.dir * size, stunned ? -size : size);
    c.rotate(wave * 0.08);
    c.lineCap = c.lineJoin = 'round';
    line(c, `M 12 -2 Q 20 -15 ${27 + wave * 2} -12 M 12 1 Q 22 -3 ${27 - wave * 2} 4 M -12 0 L -22 ${-7 + wave * 2} M -12 0 L -25 ${wave} M -12 0 L -22 ${7 - wave * 2}`, '#dbe6f2', 1.1);
    for (let n = -1; n <= 1; n++) line(c, `M ${n * 6} 2 L ${n * 6 + Math.sin(time * 22 * quick + n * 2 + i) * 3} 7`, '#9fb0c6', 1.4);
    paint(c, kept(SLIVER), stunned ? '#6b6a80' : '#b9c8da', '#33405a', 1.3);
    paint(c, kept('M 6 -5 Q 3 0 6 5 M 0 -4.6 Q -3 0 0 4.6 M -6 -3 Q -8 0 -6 3'), null, '#5d6e8c', 1);
    paint(c, kept('M 11 -3 Q 2 -4 -10 -1'), null, 'rgba(255, 255, 255, 0.85)', 1);
    c.restore();
    if (stunned) sparks(c, f.x + FISH_W / 2, f.y - 8, 10, Math.ceil(f.dazed / 2), time);
  }

  // ---------- Lurker: grabbing ----------
  // `reach`: its arms are up for the hero, or for a light. Under a crystal or
  // the miners' lamps it is stone.
  function lurker(c, l, time, reach) {
    const x = l.x + LURKER_W / 2, y = l.y + LURKER_H;
    const stone = l.lit, down = stone || l.dazed > 0;
    const [body, edge, claw, crease] = stone ? ['#8b8794', INK, INK, '#5f5b68'] : ['#2b1a0f', '#c28c55', '#f2d5a2', '#5c3b22'];
    if (!down) glow(c, x, y - 18, 42, '255, 176, 74', reach ? 0.34 : 0.18);
    const creep = down ? 0 : Math.sin(time * (l.roused ? 9 : 3) + l.x / 40) * 2;
    at(c, x, y, 0.8, 1, () => {
      if (!down && l.roused) c.transform(1, 0, -0.08 * l.facing, 1, 0, 0); // leaning the way it goes
      for (const side of [-1, 1]) {
        const d = down ? `M ${side * 6} -34 Q ${side * 20} -30 ${side * 24} -6 Q ${side * 30} -1 ${side * 44} -2`
          : reach ? `M ${side * 6} -36 Q ${side * 34} ${-70 + creep} ${side * 38} -38 Q ${side * 40} -24 ${side * (46 + creep)} -20`
            : `M ${side * 6} -36 Q ${side * 30} -56 ${side * 33} -28 Q ${side * 35} -8 ${side * (43 + creep)} -3`;
        line(c, d, edge, 7);
        line(c, d, body, 4);
        const tip = down ? [side * 44, -2] : reach ? [side * (46 + creep), -20] : [side * (43 + creep), -3];
        for (const k of [-4, 1, 6]) line(c, `M ${tip[0]} ${tip[1]} q ${side * 6} ${k * 0.4} ${side * 9} ${Math.min(k, 2) + (reach && !down ? 5 : 0)}`, claw, 1.8);
      }
      fill(c, 'M -10 0 Q -16 -24 -8 -39 Q 0 -49 8 -39 Q 16 -24 10 0 Z', body, edge, 2);
      line(c, 'M -5 -38 Q -9 -22 -6 -4 M 5 -38 Q 9 -22 6 -4', crease, 1.4);
      oval(c, 0, -22, 7, 8, stone ? '#4d4956' : '#08040e');
      if (!stone) { // the light it swallowed
        const beat = l.dazed > 0 ? 0.25 : 0.75 + 0.25 * Math.sin(time * (l.roused ? 10 : 3.5));
        glow(c, 0, -22, 19, '255, 176, 74', 0.8 * beat);
        oval(c, 0, -22, 3.6 * beat + 1, 3.6 * beat + 1, '#ffe6b0');
      }
      for (const ry of [-26, -22, -18]) line(c, `M -7.5 ${ry} Q 0 ${ry + 2.5} 7.5 ${ry}`, body, 1.5); // ribs over it
      if (stone) line(c, 'M -2 -44 L 4 -32 L -3 -14 L 1 -4', INK, 1.8); // cracked
    });
    if (!stone && l.dazed > 0) sparks(c, x, y - 44, 13, Math.ceil(l.dazed), time, '#ffd27a');
  }

  // ---------- Shade: hush ----------
  // `weak`: trapped in a light. `angry`: beside itself.
  function shade(c, s, x, y, time, weak, angry) {
    const size = 0.57, facing = Math.sign(heroX() - x) || 1;
    const edge = weak ? '#c9a6ff' : angry ? '#ff8ac4' : '#8f9dff';
    const deepest = weak ? '#3b3552' : angry ? '#2a0a26' : '#0d0a26';
    at(c, x, y + 34 * size, size, facing, () => {
      c.translate(0, weak ? 0 : -3);
      if (angry) c.transform(1, 0, -0.2 - Math.sin(time * 4 + s.homeX) * 0.03, 1.08, 0, 0); // bending over the hero
      const g = c.createLinearGradient(0, -70, 0, 0);
      g.addColorStop(0, deepest);
      g.addColorStop(1, angry ? 'rgba(90, 20, 80, 0.35)' : 'rgba(40, 36, 110, 0.35)');
      const sway = Math.sin(time * (angry ? 17 : 6) + s.homeX) * (angry ? 3 : 1.4);
      fill(c, `M 0 -70 C 12 -70 14 -56 11 -46 C 15 -28 11 -12 ${7 + sway} 2 C 4 -4 2 -2 ${sway * 0.5} 3 C -3 -4 -6 -2 ${-9 + sway} 1 C -13 -16 -15 -32 -10 -46 C -13 -58 -11 -70 0 -70 Z`, g, edge, 2);
      for (const ex of [0, 8]) {
        if (weak) line(c, `M ${ex - 2.6} -57 L ${ex + 2.6} -55.5`, '#e6dcf5', 1.8);
        else oval(c, ex, -57, 2.4, angry ? 3.4 : 2.4, angry ? '#ffe08a' : '#f6f8ff');
      }
      // The finger stands where its mouth would be. Trapped, it droops.
      const d = weak ? 'M -6 -38 Q 12 -24 15 -10 L 16 -2' : 'M -6 -36 Q 10 -22 18 -32 Q 16 -38 7 -41 L 6 -54';
      line(c, d, edge, 5.4);
      line(c, d, deepest, 2.6);
      if (!weak) line(c, 'M 7 -41 q 5 -2 7 1 M 7 -38.5 q 5 -1 6 3', edge, 1.6);
    });
  }

  // ---------- Blank: you, in paper, with nobody in the hood ----------
  const SHEET = 4, WIDE = 110, TALL = 90, HX = 55, HY = 78; // the sheet it is cut from, about the hero's feet
  let cutout = null;
  function paperHero() {
    if (cutout) return cutout;
    const sheet = () => {
      const o = document.createElement('canvas');
      o.width = WIDE * SHEET;
      o.height = TALL * SHEET;
      return [o, o.getContext('2d', { willReadFrequently: true })];
    };
    const [shadow, sg] = sheet(), [doll, dg] = sheet();
    sg.scale(SHEET, SHEET);
    drawFigure(sg, HX, HY, { time: 0, facing: 1, held: 'none' });
    const img = sg.getImageData(0, 0, shadow.width, shadow.height), p = img.data;
    const out = dg.createImageData(doll.width, doll.height), q = out.data;
    for (let i = 0; i < p.length; i += 4) {
      const solid = p[i + 3] > 200;
      const light = Math.min(1, (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / 150);
      q[i] = 96 + 148 * light; q[i + 1] = 92 + 149 * light; q[i + 2] = 84 + 144 * light; q[i + 3] = solid ? 255 : 0;
      p[i] = p[i + 1] = p[i + 2] = 0; p[i + 3] = solid ? 255 : 0;
    }
    sg.putImageData(img, 0, 0);
    dg.putImageData(out, 0, 0);
    dg.scale(SHEET, SHEET);
    dg.translate(HX, HY);
    oval(dg, 8.5, -41, 10.5, 11.5, '#06100f', 0, '#8d8a80', 1.6); // nobody
    dg.globalCompositeOperation = 'destination-out';
    line(dg, 'M -30 -27 L -18 -31 L -8 -24 L 4 -30 L 14 -23 L 28 -27', '#000', 2.6); // torn across
    cutout = { shadow, doll };
    return cutout;
  }
  // `shy`: kept out by a light. `rush`: coming for the hero.
  function blank(c, b, time, shy, rush) {
    const { shadow, doll } = paperHero();
    const size = 0.56, facing = Math.sign(heroX() - b.x) || 1;
    const blit = (image, dx = 0, dy = 0) => c.drawImage(image, dx - HX, dy - HY, WIDE, TALL);
    at(c, b.x + 4 * size * facing, b.y + 32 * size + Math.sin(time * 2 + b.homeX) * 2, size, facing, () => {
      if (shy) { // folded over at the tear
        c.save(); c.beginPath(); c.rect(-60, -26, 120, 40); c.clip(); blit(doll); c.restore();
        c.translate(-4, -26); c.rotate(1.2 + Math.sin(time * 9 + b.homeX) * 0.06); c.translate(4, 26);
        c.beginPath(); c.rect(-60, -90, 120, 64); c.clip();
        blit(doll);
        return;
      }
      c.rotate(rush ? 0.12 : Math.sin(time * 1.8 + b.homeX) * 0.04);
      // Paper turns: it shows its thin edge as it comes.
      if (rush) c.scale(0.35 + 0.65 * Math.abs(Math.cos(time * 5 + b.homeX)), 1);
      c.globalAlpha = 0.55;
      blit(shadow, -2.4, 0.4); // its thickness
      c.globalAlpha = 1;
      blit(doll);
    });
  }

  // ---------- Dread Shade: huge ----------
  // The light dims round it; a peaked hood, two eyes, and smoke off its shoulders.
  function dread(c, d, x, y, time) {
    const staggered = d.stagger > 0, roused = !staggered && (d.held > 0 || d.seen);
    const size = 0.64;
    at(c, x, y + 55 * size, size, 1, () => {
      const dim = c.createRadialGradient(0, -60, 20, 0, -60, roused ? 104 : 88);
      dim.addColorStop(0, `rgba(0, 0, 0, ${staggered ? 0.3 : 0.72})`);
      dim.addColorStop(1, 'rgba(0, 0, 0, 0)');
      oval(c, 0, -60, 108, 108, dim);
      const w = (n) => Math.sin(time * (roused ? 7 : 3) + n * 1.9) * (staggered ? 1 : 4);
      c.scale(1, roused ? 1.06 : staggered ? 0.9 : 1);
      for (const side of [-1, 1]) { // the smoke, behind
        for (const [sx, sy, ex, ey, n] of [[22, -72, 50, -104, 0], [28, -54, 58, -68, 1], [30, -36, 52, -36, 2]]) {
          const tip = [ex + w(n + side), ey + w(n + 2) * 0.6];
          fill(c, `M ${side * sx} ${sy + 9} C ${side * (sx + 24)} ${sy + 6} ${side * (tip[0] - 16)} ${tip[1] + 10} ${side * tip[0]} ${tip[1]} C ${side * (tip[0] - 8)} ${tip[1] + 2} ${side * (sx + 14)} ${sy - 6} ${side * (sx - 6)} ${sy - 10} Z`, '#1c0b26', '#8a3f8f', 1.6);
        }
      }
      fill(c, `M -40 0 C -30 -20 -34 -44 -28 -62 C -30 -76 -22 -82 -19 -86 C -22 -104 -8 -116 ${10 + w(4) * 0.5} -124 C 6 -114 22 -104 19 -86 C 22 -82 30 -76 28 -62 C 34 -44 30 -20 40 0 L 27 -9 L 20 2 L 10 -11 L 1 1 L -9 -11 L -19 2 L -27 -9 Z`, '#0b0612', '#b055b0', 2.4);
      line(c, 'M -19 -86 C -8 -66 8 -66 19 -86 M -24 -60 C -20 -40 -24 -26 -27 -12 M 24 -60 C 20 -40 24 -26 27 -12 M -8 -56 L -10 -18 M 8 -56 L 10 -18', '#4a1c58', 2.6);
      fill(c, 'M 0 -108 C 13 -102 16 -88 10 -76 Q 0 -68 -10 -76 C -16 -88 -13 -102 0 -108 Z', '#000000', '#7a2f80', 2);
      c.shadowColor = '#ff3b30'; // eyes and nothing else
      c.shadowBlur = staggered ? 4 : 12;
      for (const ex of [-5.5, 5.5]) {
        oval(c, ex, -91, roused ? 4.4 : 3.9, staggered ? 1 : roused ? 3.1 : 2.7, staggered ? '#a8574c' : '#ff5a40', ex > 0 ? -0.4 : 0.4);
      }
      c.shadowBlur = 0;
    });
  }

  return { mite, clasp, spider, pike, magpie, moths, silver, lurker, shade, blank, dread };
})();
