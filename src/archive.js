// Level 15: the sealed archive. Chained cabinets stand behind the stone, and
// their seals crack where his light comes. Iri drops her big book on the three
// planks, and stays by the hole once they are gone. Two pale eyes wait wherever
// there is a way down. At the door her own little book is let out of its case,
// and something comes up for it.
const archive = (() => {
  const COL = 188, CAB = 132, TOPS = [130, 182, 234], CEIL = -640;
  // Where there is no ground: under the planks, under the second scales, the ink.
  const PITS = [[1020, 1120], [5600, 6040], [6800, 7000]];
  const EYES = [
    { y: 468, lo: 1048, hi: 1092, size: 0.8, near: 120, planks: true }, // above the shard
    { y: 516, lo: 5640, hi: 5990, size: 1, near: 170 },
    { y: 486, lo: 6850, hi: 6950, size: 0.9, near: 170 },
  ];
  const DROP = 1076;  // where she stands to drop her book
  const SIT = 1134;   // and where she sits, by the hole
  const CASE = 8712;  // her book's case, on its stand by the way up
  const CRACK = 8748; // where the floor opens for it
  const SCENE = 11;   // how long the door's scene runs
  const LINE = 'Read it slowly.';

  let seals = new Map(), gone = false, drop = null, eyes = [];

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const mix = (a, b, k) => a + (b - a) * k;
  const ease01 = (v) => { const k = clamp01(v); return k * k * (3 - 2 * k); };
  const span = (t, from, to) => ease01((t - from) / (to - from)); // 0 before, 1 after
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const here = () => !!level.archive && !level.relic && !level.testRoom;
  const words = () => t(LINE); // (inside the scene, t is the time)
  // Seconds of the door's scene: null before it, and long past in a level passed.
  const scene = () => (gone || (gate.state === 'open' && gate.quiet) ? 99 : gate.state === 'open' ? gate.openFor : null);
  const planksGone = () => level.weak.filter((r) => heavy.broken.includes(r)).length;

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

  // The hero and a thrown light: what the seals and the eyes answer.
  function lights() {
    const list = [];
    if (!player.dead) list.push({ x: player.x + player.w / 2, y: player.y + player.h / 2 });
    if (!orbs.lost && orb.state !== 'held' && orb.state !== 'broken') list.push({ x: orb.x, y: orb.y });
    return list;
  }

  // ---------- The wall of the archive ----------
  function seal(c, x, y, broken) {
    c.beginPath();
    for (let i = 0; i <= 20; i++) {
      const a = (i / 20) * Math.PI * 2, r = 15 + Math.sin(i * 2.6) * 2.2;
      c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    c.closePath();
    c.fillStyle = broken ? '#8a2c2c' : '#b63636'; c.fill();
    c.strokeStyle = '#2a0a0a'; c.lineWidth = 2; c.stroke();
    drawRune(c, x, y, 8, level.index, { lit: broken ? 1 : 0.25 });
    if (broken) {
      light(c, x, y, 34, '255, 210, 130', 0.75);
      line(c, [[x - 5, y - 19], [x + 3, y - 7], [x - 4, y + 3], [x + 4, y + 18]], '#fff0c8', 2.4);
    }
  }
  function chain(c, x0, y0, x1, y1, sag) {
    const n = Math.max(2, Math.floor(Math.hypot(x1 - x0, y1 - y0) / 9));
    c.strokeStyle = '#8c7f86'; c.lineWidth = 2;
    for (let i = 0; i <= n; i++) {
      const k = i / n, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * sag;
      c.beginPath(); c.ellipse(x, y, i % 2 ? 5 : 3, i % 2 ? 2.4 : 4.6, Math.atan2(y1 - y0, x1 - x0), 0, Math.PI * 2); c.stroke();
    }
  }
  // One stretch of wall, its high shelves, and the chain hanging down it.
  function column(c, top, kind) {
    box(c, 0, CEIL, COL + 1, 440 - CEIL, '#190a10');
    line(c, [[4, CEIL], [4, 440]], 'rgba(224, 176, 96, 0.16)', 3);
    for (let y = top - 106; y > CEIL - 40; y -= 46) {
      box(c, 22, y, 144, 34, '#241016', '#0c0406', 2);
      for (let k = 0; k < 7; k++) {
        const n = kind * 31 + y + k;
        if (hash(n) < 0.7) box(c, 30 + k * 19, y + 6 + hash(n + 1) * 6, 13, 26 - hash(n + 1) * 6, ['#5a2c30', '#4a2a3a', '#5a4030'][k % 3]);
      }
    }
    chain(c, 10, CEIL, 24, top - 16, 10);
  }
  function cabinet(c, top, broken) {
    const x = 28, w = CAB, h = 440 - top;
    box(c, x, top, w, h, '#2a1218', '#0c0406', 3);
    box(c, x - 6, top - 10, w + 12, 10, '#5a2c30', '#0c0406', 2);
    const open = broken ? 7 : 0;
    if (broken) { // a sliver of light, and paper showing
      box(c, x + w / 2 - open, top + 10, open * 2, h - 20, '#f2c98a');
      light(c, x + w / 2, top + h / 2, 60, '255, 200, 130', 0.4);
    }
    for (const s of [0, 1]) {
      const dx = x + 8 + s * (w / 2 - 8) + (s ? open : -open), dw = w / 2 - 8;
      box(c, dx, top + 10, dw, h - 20, '#45212a', '#14060a', 2);
      for (let row = 0; row * 62 + 22 < h - 60; row++) box(c, dx + 9, top + 20 + row * 62, dw - 18, 46, '#3a1a22', '#6d3a36', 1.5);
    }
    if (broken) {
      c.save(); c.translate(x + w / 2 + 2, top + h * 0.72); c.rotate(0.5); box(c, -3, -8, 18, 13, '#f2e6c4', '#6d5a3c', 1); c.restore();
      chain(c, x + 6, top + h * 0.3, x + 26, top + h * 0.78, 22);
      chain(c, x + w - 6, top + h * 0.3, x + w - 22, top + h * 0.72, 18);
    } else {
      chain(c, x + 4, top + h * 0.28, x + w - 4, top + h * 0.6, 7);
      chain(c, x + w - 4, top + h * 0.28, x + 4, top + h * 0.6, 7);
    }
    seal(c, x + w / 2, top + h * 0.44 + (broken ? 6 : 0), broken);
  }

  // Nothing of the wall moves, so each kind is painted once for this screen.
  const painted = new Map();
  function picture(name, x, y, w, h, paint) {
    const scale = Math.min(view.scale, 1.5);
    let p = painted.get(name);
    if (!p || p.scale !== scale) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(w * scale);
      canvas.height = Math.ceil(h * scale);
      const g = canvas.getContext('2d');
      g.scale(scale, scale);
      g.translate(-x, -y);
      paint(g);
      p = { canvas, scale, x, y, w: canvas.width / scale, h: canvas.height / scale };
      painted.set(name, p);
    }
    return p;
  }
  const hang = (c, p, dx) => c.drawImage(p.canvas, p.x + dx, p.y, p.w, p.h);
  const columnPic = (k, kind) => picture(`column ${k} ${kind}`, 0, CEIL, COL + 1, 440 - CEIL, (g) => column(g, TOPS[k], kind));
  const cabinetPic = (k, broken) => picture(`cabinet ${k} ${broken}`, 16, TOPS[k] - 16, CAB + 24, 456 - TOPS[k], (g) => cabinet(g, TOPS[k], broken));

  // Below the floor, where there is none: more floors, going down.
  function pits(c, from, to) {
    for (const [x0, x1] of PITS) {
      if (x1 < from || x0 > to) continue;
      const fall = c.createLinearGradient(0, 440, 0, 545);
      fall.addColorStop(0, '#1c0a10'); fall.addColorStop(1, '#030103');
      box(c, x0, 440, x1 - x0, 140, fall);
      for (const [y, inset] of [[486, 10], [512, 22], [530, 34]]) {
        if (inset * 2 >= x1 - x0 - 20) continue;
        box(c, x0 + inset, y, x1 - x0 - inset * 2, 5, `rgba(120, 62, 60, ${0.75 - inset / 60})`);
      }
    }
  }

  // ---------- The eyes ----------
  function pair(c, x, y, open, size) {
    if (open < 0.05) return;
    for (const side of [-15, 15]) {
      light(c, x + side * size, y, 24 * size, '170, 215, 255', 0.55 * open);
      c.fillStyle = '#eaf6ff';
      c.beginPath();
      c.ellipse(x + side * size, y, 7 * size, 4.2 * open * size, side < 0 ? 0.18 : -0.18, 0, Math.PI * 2);
      c.fill();
    }
  }
  function watch(dt) {
    const near = lights(), hero = player.x + player.w / 2;
    EYES.forEach((e, i) => {
      const s = eyes[i];
      s.x += (Math.max(e.lo, Math.min(e.hi, hero)) - s.x) * Math.min(1, dt * 1.6);
      const lit = near.some((l) => Math.hypot(l.x - s.x, l.y - e.y) < e.near);
      s.lid = clamp01(s.lid + dt * (lit ? 2.5 : -0.8));
    });
  }

  // ---------- Iri at the planks ----------
  // Her big book, the one from the stacks.
  function bigBook(c, x, y, tilt) {
    c.save(); c.translate(x, y); c.rotate(tilt);
    light(c, 0, 0, 44, '190, 230, 255', 0.35);
    box(c, -28, -11, 56, 23, '#7a3b47', '#111a2e', 2);
    box(c, -24, 6, 52, 4, '#e8dcb8');
    line(c, [[-18, -11], [-18, 12]], '#d9a95a', 3); line(c, [[18, -11], [18, 12]], '#d9a95a', 3);
    c.restore();
  }

  function atPlanks(dt) {
    if (!drop) {
      if (gone || objects.revisit || objects.doorOpened(level.index) || player.dead) return;
      if (Math.abs(player.x + player.w / 2 - DROP) > 330) return;
      drop = { t: 0, sat: null };
      sound.play('page');
    }
    const was = drop.t;
    drop.t += dt;
    if (was < 1.75 && drop.t >= 1.75 && !planksGone()) sound.play('thud');
    if (drop.sat === null && planksGone() === level.weak.length) drop.sat = drop.t;
  }

  function herAtPlanks(c, time) {
    const t = drop.t, seen = clamp01(t / 0.5), hero = player.x + player.w / 2;
    const toHim = (x) => (hero < x ? -1 : 1);
    const plank = level.weak[0], broken = heavy.broken.includes(plank);
    const fall = clamp01((t - 1.4) / 0.35);

    // The book: over her head, then on the boards, then down with them.
    if (t < 1.4) {
      const heave = Math.sin(t * 9) * 2.5 * clamp01(1.4 - t);
      c.save(); c.globalAlpha = seen;
      line(c, [[DROP - 6, 400], [DROP - 18, 372 + heave]], '#e6f3fd', 3);
      line(c, [[DROP + 6, 400], [DROP + 18, 372 + heave]], '#e6f3fd', 3);
      bigBook(c, DROP, 362 + heave, Math.sin(t * 7) * 0.08);
      c.restore();
    } else {
      const since = drop.sat === null ? -1 : t - drop.sat;
      const sink = broken ? clamp01(since < 0 ? 0.5 : since / 0.6) : 0;
      if (sink < 1) {
        c.save(); c.globalAlpha = 1 - sink;
        bigBook(c, DROP - 16, mix(362, 429, fall * fall) + sink * 70, -0.08 * fall - sink);
        c.restore();
      }
      if (t >= 1.75 && !broken) { // only the top one, and only splintered
        const x = DROP - 16;
        line(c, [[x - 34, 442], [x - 16, 449], [x - 2, 441], [x + 12, 453], [x + 28, 444], [x + 56, 450]], '#ffe2a0', 2.4);
      }
    }

    if (drop.sat !== null && t >= 1.75) { // she sits by the hole and goes no further
      const k = clamp01((t - drop.sat - 0.5) / 0.7);
      if (k < 1) {
        waking.girl(c, mix(SIT + 14, SIT, k), 440, seen * (1 - k), time, -1);
      }
      if (k > 0) {
        c.save();
        c.beginPath(); c.rect(SIT - 60, 300, 120, 141); c.clip();
        waking.girl(c, SIT + 4, 462, seen * k, time, -1);
        c.restore();
        c.save(); c.globalAlpha = seen * k; // arms round her knees
        line(c, [[SIT - 3, 424], [SIT - 13, 432], [SIT - 1, 437]], '#e6f3fd', 3);
        c.restore();
      }
      return;
    }

    // Off the boards, and then she looks from his ember to them.
    const hop = clamp01((t - 1.9) / 0.5);
    const x = mix(DROP, SIT + 14, ease01(hop));
    const y = 440 - Math.sin(hop * Math.PI) * 22;
    waking.girl(c, x, y, seen, time, t < 2.4 ? -1 : toHim(x));
    const look = span(t, 2.6, 3.0) * (1 - span(t, 5.4, 6.0));
    if (look <= 0 || player.dead) return;
    const ember = heavy.state === 'held' ? orb.hand() : { x: heavy.x, y: heavy.y };
    c.save();
    c.globalAlpha = look;
    c.setLineDash([3, 7]);
    line(c, [[x - 10, y - 44], [ember.x, ember.y]], 'rgba(216, 241, 255, 0.9)', 2);
    c.setLineDash([]);
    light(c, ember.x, ember.y, 30, '255, 170, 90', 0.55);
    const shown = span(t, 3.4, 4.4);
    for (let i = 1; i <= 8; i++) { // and the way it should go
      const k = i / 9;
      if (k > shown) break;
      dot(c, mix(ember.x, DROP - 16, k), mix(ember.y, 434, k) - Math.sin(k * Math.PI) * 58, 2.8, '#ffb36b');
    }
    c.restore();
  }

  // ---------- Her book, and what comes for it ----------
  function stand(c, x, y) {
    box(c, x - 22, y - 6, 44, 6, '#6d4a4e', '#140608');
    box(c, x - 8, y - 34, 16, 28, '#5a3438', '#140608');
    box(c, x - 30, y - 40, 60, 8, '#7a545a', '#140608');
  }
  function shutCase(c, x, y, cracked) {
    box(c, x - 25, y - 76, 50, 36, '#3a1c22', '#0c0406', 2.5);
    box(c, x - 27, y - 82, 54, 8, '#5a2c30', '#0c0406', 2);
    chain(c, x - 25, y - 74, x + 25, y - 44, 3); chain(c, x + 25, y - 74, x - 25, y - 44, 3);
    seal(c, x, y - 59, cracked);
  }
  function openCase(c, x, y, swing) {
    box(c, x - 27, y - 46, 54, 7, '#3a1c22', '#0c0406', 2);
    c.save(); c.translate(x - 27, y - 45); c.rotate(-2 * swing); box(c, 0, -4, 54, 7, '#5a2c30', '#0c0406', 2); c.restore();
    chain(c, x - 30, y - 36, x - 36, y - 2, 6); chain(c, x + 30, y - 36, x + 40, y - 2, -6);
    for (const [dx, r] of [[-34, 0.4], [36, -0.7]]) {
      c.save(); c.translate(x + dx, y - 5); c.rotate(r * swing); box(c, -7, -4, 13, 8, '#b63636', '#2a0a0a', 1.2); c.restore();
    }
  }

  // Her little stitched book, its foot at (x, y); `open` is 0 shut to 1 open.
  function hers(c, x, y, open) {
    c.save(); c.translate(x, y); c.scale(0.25 + 0.75 * open, 1);
    for (const side of [-1, 1]) {
      c.fillStyle = '#f4ead0'; c.strokeStyle = '#4a3620'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(0, -4); c.quadraticCurveTo(side * 14, -12, side * 30, -7);
      c.lineTo(side * 28, -34); c.quadraticCurveTo(side * 13, -40, 0, -32); c.closePath(); c.fill(); c.stroke();
    }
    for (let i = 0; i < 5; i++) line(c, [[-3, -29 + i * 6], [3, -26 + i * 6]], '#4f8fe0', 1.6); // her blue thread
    // Him, as she drew him; and across from him a line too faint to read.
    dot(c, -16, -23, 5.5, '#d9783a'); dot(c, -18, -23, 1, '#fff'); dot(c, -14, -23, 1, '#fff');
    line(c, [[-21, -16], [-16, -19], [-11, -16]], '#d9783a', 2); dot(c, -7, -18, 3, '#7fd8f0');
    for (let i = 0; i < 2; i++) {
      for (let k = 0; k < 5; k++) line(c, [[7 + k * 4.2, -26 + i * 6], [9.2 + k * 4.2, -27 + i * 6 + hash(k + i * 9) * 2]], 'rgba(90, 74, 138, 0.55)', 1);
    }
    c.restore();
  }

  // Writing that cannot be made out yet: her looped hand, back to front, faint
  // and broken off here and there.
  function faint(c, x, y, alpha, time) {
    if (alpha <= 0) return;
    c.save();
    c.strokeStyle = '#d8f1ff'; c.lineWidth = 1.3; c.lineCap = 'round';
    [[3, 4, 3], [4, 2, 3]].forEach((words, row) => {
      let at = x + 58 - row * 6; // written right to left
      const base = y + row * 19;
      words.forEach((letters, w) => {
        c.globalAlpha = alpha * (0.4 + 0.14 * Math.sin(time * 2.1 + row * 2 + w * 1.7));
        c.beginPath();
        c.moveTo(at, base);
        for (let i = 0; i < letters; i++) {
          const n = row * 50 + w * 10 + i, tall = hash(n) < 0.25 ? 12 : 5 + hash(n + 1) * 2, wide = 8 + hash(n + 2) * 3;
          if (hash(n + 3) < 0.16) { at -= wide; c.moveTo(at, base); continue; } // a letter lost
          c.bezierCurveTo(at - wide - 3, base + 1, at - wide + 3, base - tall * 1.5, at - wide * 0.5, base - tall);
          c.bezierCurveTo(at - wide + 1, base - tall * 0.6, at - wide * 0.6, base, at - wide, base);
          at -= wide;
        }
        c.stroke();
        at -= 9;
      });
    });
    c.restore();
  }

  // A tapering limb through the given points.
  function limb(c, pts, from, to, colour) {
    const at = (k) => {
      let p = pts;
      while (p.length > 1) p = p.slice(1).map((q, i) => [mix(p[i][0], q[0], k), mix(p[i][1], q[1], k)]);
      return p[0];
    };
    let last = at(0);
    for (let i = 1; i <= 18; i++) {
      const next = at(i / 18);
      line(c, [last, next], colour, mix(from, to, (i - 1) / 18));
      last = next;
    }
  }
  // Long and thin, and careful: the palm under the book, four fingers folded up
  // over its front edge, the thumb up its side. `grip` is how far they close.
  function hand(c, root, [px, py], grip) {
    const wrist = [px + 30, py + 14];
    const draw = (extra, colour) => {
      limb(c, [root, [root[0] + 14, mix(root[1], wrist[1], 0.5)], [wrist[0] + 14, wrist[1] + 22], wrist], 16 + extra, 10 + extra, colour);
      limb(c, [wrist, [px + 8, py + 10], [px - 22, py + 6]], 12 + extra, 10 + extra, colour);
      limb(c, [wrist, [px + 46, py - 6], [px + 38 + (1 - grip) * 12, py - 30], [px + 24 + (1 - grip) * 18, py - 36]], 8 + extra, 2 + extra, colour);
      [[-24, 13], [-12, 17], [0, 16], [12, 12]].forEach(([dx, tall]) => {
        const open = 1 - grip;
        limb(c, [[px + dx + 6, py + 8], [px + dx - 10 - open * 8, py + 2], [px + dx - 5 - open * 16, py - tall * (0.4 + 0.6 * grip)]], 5.5 + extra, 1.6 + extra, colour);
      });
    };
    draw(3, '#9a7ae0');
    draw(0, '#0d0716');
  }

  // The floor opening for it, `wide` from 0 to 1.
  function crack(c, x, wide) {
    if (wide <= 0.02) return;
    const edge = [[-62, 441], [-40, 446], [-26, 440], [-8, 452], [10, 445], [24, 456], [40, 443], [62, 441]];
    light(c, x, 452, 70 * wide, '150, 120, 255', 0.5 * wide);
    c.fillStyle = '#05020a'; c.beginPath(); c.moveTo(x - 62 * wide, 440);
    for (const [dx, y] of edge) c.lineTo(x + dx * wide, 440 + (y - 436) * wide);
    for (const [dx, d] of [[44, 466], [16, 484], [-14, 478], [-42, 462]]) c.lineTo(x + dx * wide, 440 + (d - 440) * wide);
    c.closePath(); c.fill();
    line(c, edge.map(([dx, y]) => [x + dx * wide, y]), '#8a6ad0', 1.6);
  }
  const gape = (t) => span(t, 3.2, 3.9) * (1 - span(t, 7.5, 8.3));

  // The book and the hand, over everything that stands on the floor.
  function taking(c, t, time) {
    const rise = span(t, 1.7, 2.5), up = span(t, 3.8, 5), down = span(t, 5.9, 7.5);
    const book = mix(400, 384, rise) + down * 130;
    faint(c, CASE, 320, span(t, 2.4, 3) * (1 - span(t, 4.4, 5.2)), time);
    c.save();
    c.beginPath(); c.rect(CASE - 160, 200, 320, book > 402 ? 266 : 300); c.clip();
    if (t >= 1.35 && down < 1) {
      light(c, CASE, book - 20, 60, '190, 230, 255', 0.45 * (1 - down));
      hers(c, CASE, book, rise);
    }
    if (up > 0 && down < 1) {
      const palm = t < 5.9 ? mix(506, 382, up) : 382 + down * 130;
      hand(c, [CASE + 64, 520], [CASE, palm], span(t, 5, 5.5));
    }
    c.restore();
  }

  // She followed him after all, and does not try to stop it.
  function herAtCase(c, t, time) {
    if (t < 2.4 || gone) return;
    const seen = span(t, 2.4, 3), kneel = span(t, 7.2, 7.8);
    const x = mix(8566, 8668, span(t, 2.6, 4));
    if (kneel < 1) waking.girl(c, x, 440, seen * (1 - kneel), time, 1);
    if (kneel > 0) {
      c.save();
      c.beginPath(); c.rect(x - 70, 300, 140, 141); c.clip();
      waking.girl(c, x, 456, seen * kneel, time, 1);
      c.restore();
      c.save(); c.globalAlpha = kneel;
      line(c, [[x + 5, 420], [x + 17, 430], [x + 24, 439]], '#e6f3fd', 3); // her finger on the floor
      c.restore();
    }
    const written = span(t, 7.9, 9);
    if (written <= 0) return;
    const text = words();
    c.save();
    c.font = /[čćđČĆĐ]/.test(text) ? 'italic 25px "Segoe Print", "Bradley Hand", cursive'
      : 'italic 27px "Segoe Script", "Bradley Hand", "Snell Roundhand", cursive';
    const wide = c.measureText(text).width, left = 8760 - wide / 2; // clear of the switch door
    c.beginPath(); c.rect(left - 8, 300, (wide + 18) * written, 70); c.clip();
    c.shadowColor = 'rgba(120, 205, 255, 0.95)';
    c.shadowBlur = 10 * view.scale;
    c.fillStyle = '#d8f1ff';
    c.fillText(text, left, 346);
    c.restore();
  }

  // The sounds of it, each once.
  function sounds(dt) {
    const t = gate.openFor;
    for (const [at, name] of [[0.8, 'rattle'], [1.35, 'page'], [3.2, 'crumble'], [5.1, 'page'], [8.4, 'page']]) {
      if (t >= at && t - dt < at) sound.play(name);
    }
    if (t >= 7.9 && t - dt < 7.9) sound.bell(0);
  }

  const playing = () => here() && !gone && gate.state === 'open' && !gate.quiet;

  return {
    here,
    // `passed`: the level has been passed before, so the case is long empty.
    reset(passed) {
      gone = !!passed;
      seals = new Map();
      drop = null;
      eyes = EYES.map((e) => ({ x: (e.lo + e.hi) / 2, lid: 0 }));
      painted.clear(); // the walls are let go with the level
    },
    // How long the door's scene holds the way out shut.
    get lasts() { return playing() ? SCENE : 0; },

    // The view goes back far enough to hold the case while it happens.
    camera(mine) {
      if (!playing() || gate.openFor >= SCENE) return null;
      const t = gate.openFor, k = span(t, 0.2, 1.3) * (1 - span(t, SCENE - 1.2, SCENE));
      return Math.round(mix(mine, Math.min(mine, CASE - 190), k));
    },

    update(dt) {
      if (!here()) return;
      for (const l of lights()) {
        for (let i = Math.floor((l.x - 150) / COL); i * COL < l.x + 150; i++) {
          if (!seals.has(i) && Math.abs(i * COL + 94 - l.x) < 150) seals.set(i, 0);
        }
      }
      for (const [i, k] of seals) if (k < 1) seals.set(i, Math.min(1, k + dt * 1.6));
      watch(dt);
      atPlanks(dt);
      if (playing()) sounds(dt);
    },

    // Behind the stone.
    wall(c, camera) {
      const from = camera - COL, to = camera + view.width + COL;
      pits(c, from, to);
      for (let i = Math.floor(from / COL); i * COL < to; i++) {
        const x = i * COL, k = Math.floor(hash(i) * 3), broken = gone ? 1 : seals.get(i) ?? 0;
        hang(c, columnPic(k, i & 1), x);
        if (broken < 1) hang(c, cabinetPic(k, false), x);
        if (broken <= 0) continue;
        c.globalAlpha = broken;
        hang(c, cabinetPic(k, true), x);
        c.globalAlpha = 1;
        if (broken < 1) light(c, x + 94, TOPS[k] + (440 - TOPS[k]) * 0.44, 70, '255, 220, 150', Math.sin(broken * Math.PI));
      }
    },

    // What stands on the floor, behind the hero.
    fixtures(c) {
      if (!here()) return;
      const t = scene() ?? -1;
      stand(c, CASE, 440);
      if (t < 1.35) shutCase(c, CASE, 440, t >= 0.8);
      else openCase(c, CASE, 440, span(t, 1.35, 1.75));
      const wide = gape(t);
      crack(c, CRACK, wide);
      pair(c, CRACK - 16, 470, span(t, 3.6, 4) * (1 - span(t, 7.4, 7.9)), 0.75);
    },

    // Iri, her books and the hand.
    over(c, time) {
      if (!here()) return;
      if (drop && !gone) herAtPlanks(c, time);
      const t = scene();
      if (t === null || gone || t === 99) return;
      taking(c, t, time);
      herAtCase(c, t, time);
    },

    // The eyes, over the ink.
    afloat(c) {
      if (!here()) return;
      EYES.forEach((e, i) => {
        if (e.planks && planksGone() < level.weak.length) return;
        const s = eyes[i];
        if (s) pair(c, s.x, e.y, 1 - s.lid, e.size);
      });
    },
  };
})();
