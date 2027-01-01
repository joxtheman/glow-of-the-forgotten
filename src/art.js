// All the art, drawn in code: scenery, level objects, the hero and the orb.
const art = (() => {
  let END;
  let sky, far, mid, ground, front, bushes, roof; // painted by load()
  let headroom = 0; // stonework painted above the level, for a tower
  let skyColors;
  const WIDE = 1800; // scenery is painted wide enough for the longest phone
  const DEEP = 500;  // and this far past the top and bottom of the level
  const lanterns = [];
  const SCENE = 1500; // the middle layer's ruins repeat this often
  const INK = '#111a2e';
  const W = 960, H = 540;
  let large = null;
  const HERO_SCALE = 1.15; // drawn a little taller than the 24x36 collision box
  const pose = { // remembers what changed, to start short animations
    grounded: true, vy: 0, landedAt: -1,
    orbState: 'held', thrownAt: -1, caughtAt: -1, aimX: 1, aimY: -0.4,
  };
  const THROW_TIME = 0.28, CATCH_TIME = 0.2;

  // Pictures painted ahead of time must be as fine as the screen, or they look
  // soft when the game is shown larger than 960 by 540. Phones keep the smaller
  // ones, to spare their memory.
  let res = 1;
  const wanted = () => (document.body.classList.contains('touch') ? 1
    : Math.max(1, Math.min(view.scale, 1.6)));
  let paintedSolids = []; // the level's stone as it was before anything moved

  // Draw once into a hidden canvas, then reuse it every frame. w and h are its
  // size in game units; the canvas itself has `fine` pixels to each of those.
  function layer(width, height, paint, fine = res) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(width * fine);
    c.height = Math.ceil(height * fine);
    c.w = c.width / fine;
    c.h = c.height / fine;
    const g = c.getContext('2d');
    g.scale(fine, fine);
    paint(g);
    return c;
  }
  const put = (g, c, x, y) => g.drawImage(c, x, y, c.w, c.h);
  // Repeatable "random" number from 0 to 1.
  const noise = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

  function shape(g, points, fill, stroke, width = 2) {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.lineJoin = 'round'; g.stroke(); }
  }
  function circle(g, x, y, r, fill, stroke, width = 2) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
  }
  function glow(g, x, y, r, rgb, strength) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(${rgb}, ${strength})`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function rune(g, x, y, kind, color) {
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.beginPath();
    if (kind === 0) { g.arc(x, y, 9, 0, Math.PI * 2); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.moveTo(x, y - 6); g.lineTo(x, y + 6); }
    if (kind === 1) { g.moveTo(x, y - 11); g.lineTo(x + 9, y); g.lineTo(x, y + 11); g.lineTo(x - 9, y); g.closePath(); }
    if (kind === 2) { g.moveTo(x - 9, y - 6); g.lineTo(x + 9, y - 6); g.lineTo(x, y + 9); g.closePath(); g.moveTo(x, y - 13); g.lineTo(x, y - 6); }
    g.stroke();
  }

  // A plate that wakes a wind: a slotted pale-blue grate. Held down it warms to
  // the wind's colour and breathes. Nothing labels it; the player finds out.
  function windPlate(g, s, time) {
    const [x, y, w, h] = s.rect;
    const cx = x + w / 2, on = s.pressed, top = on ? y + h - 3 : y;
    const color = on ? '#ffd2bd' : '#8fb4d6';
    if (on) glow(g, cx, y + h, w * 0.8, '255, 210, 189', 0.45);
    shape(g, [[x, top], [x + w, top], [x + w - 4, y + h], [x + 4, y + h]], color, INK);
    g.fillStyle = INK;
    for (let left = x + 9; left < x + w - 9; left += 9) g.fillRect(left, top + 1, 3, y + h - top - 2);
    if (on) {
      g.fillStyle = 'rgba(255, 240, 230, 0.8)';
      for (let i = 0; i < 4; i++) {
        const rise = (time * 34 + i * 11) % 26;
        g.fillRect(x + 8 + i * 14 + Math.sin(time * 3 + i) * 2, top - 6 - rise, 2, 6);
      }
    }
  }

  // Something that isn't there yet: its outline breathes and sheds rising motes,
  // so it can't be taken for part of the scenery.
  function unseen(g, x, y, w, h, rgb, time) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 3 + x);
    glow(g, x + w / 2, y + h / 2, Math.min(70, w * 0.7), rgb, 0.02 + 0.04 * pulse);
    g.save();
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w - 8, y + h); g.lineTo(x + 8, y + h);
    g.closePath();
    g.fillStyle = `rgba(${rgb}, ${0.01 + 0.03 * pulse})`;
    g.fill();
    g.strokeStyle = `rgba(${rgb}, ${0.12 + 0.16 * pulse})`;
    g.lineWidth = 2;
    g.setLineDash([7, 6]);
    g.lineDashOffset = -time * 14; // the dashes creep round it
    g.stroke();
    g.restore();
    for (let i = 0, n = Math.max(3, Math.round(w / 40)); i < n; i++) {
      const age = (time * 0.5 + i * 0.37) % 1; // rise and fade
      circle(g, x + ((i + 0.5) / n) * w + Math.sin(time * 2 + i * 4) * 5, y - age * 30, 2.2 - age,
             `rgba(${rgb}, ${0.28 * (1 - age)})`);
    }
  }

  // Uneven stones, cracks and chips, so big walls don't look flat. Each wall is
  // seeded by where it stands: the same every visit, never alike side by side.
  function weather(g, x, y, w, h) {
    let seed = (Math.imul(x | 0, 73856093) ^ Math.imul(y | 0, 19349663) ^ Math.imul(w | 0, 83492791)) >>> 0;
    const random = () => { // small seeded generator
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    g.save();
    g.beginPath();
    g.rect(x + 3, y + 26, w - 6, h - 26); // stay clear of the moss and the edges
    g.clip();
    g.lineCap = g.lineJoin = 'round';
    for (let row = y + 30; row < y + h; row += 68) {
      for (let col = x - random() * 60; col < x + w; col += 75 + random() * 60) {
        const px = col + random() * 60, py = row + random() * 50, pick = random();
        if (pick < 0.3) { // a stone set in the wall
          const rx = 8 + random() * 18, ry = rx * (0.45 + random() * 0.35);
          const points = [];
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * Math.PI * 2 + random() * 0.5, r = 0.7 + random() * 0.45;
            points.push([px + Math.cos(a) * rx * r, py + Math.sin(a) * ry * r]);
          }
          shape(g, points, random() < 0.5 ? 'rgba(255, 255, 255, 0.07)' : 'rgba(0, 0, 0, 0.13)', 'rgba(17, 26, 46, 0.6)', 2);
        } else if (pick < 0.6) { // a jagged crack, sometimes forked
          let cx = px, cy = py;
          const lean = random() * Math.PI * 2;
          g.strokeStyle = 'rgba(17, 26, 46, 0.7)';
          g.lineWidth = 1 + random() * 1.3;
          g.beginPath();
          g.moveTo(cx, cy);
          for (let i = 0, parts = 2 + Math.floor(random() * 3); i < parts; i++) {
            const a = lean + (random() - 0.5) * 1.6, len = 7 + random() * 15;
            cx += Math.cos(a) * len;
            cy += Math.sin(a) * len;
            g.lineTo(cx, cy);
            if (i === 1 && random() < 0.5) {
              g.lineTo(cx + Math.cos(a + 1.2) * len, cy + Math.sin(a + 1.2) * len);
              g.moveTo(cx, cy);
            }
          }
          g.stroke();
        } else if (pick < 0.75) { // a few chips
          for (let i = 0, n = 2 + Math.floor(random() * 4); i < n; i++) {
            circle(g, px + random() * 30 - 15, py + random() * 20 - 10, 1 + random() * 2.2, 'rgba(17, 26, 46, 0.45)');
          }
        }
      }
    }
    g.restore();
  }

  // Paint the scenery for the current level. Its theme may change the colours.
  function load(solids = level.solids) {
    res = wanted();
    paintedSolids = [...solids];
    body = layer(200, 200, () => {});
    outline = layer(200, 200, () => {});
    END = level.width;
    const t = {
      sky: ['#171d36', '#33566a', '#1d3342'], far: '#3d6072', window: '#31505f',
      stone: '#2c4a5e', line: '#1f3449', mark: '#6f9aa6',
      ground: ['#4b6d8a', '#2a405c'], moss: '#5c9a74', mossTop: '#d3f7b8',
      ...level.theme,
    };

  // ---------- Background, far to near ----------
  skyColors = t.sky;
  sky = layer(W, H, (g) => { // just the moon; the sky itself is filled each frame
    if (t.library) return; // no moon down here
    glow(g, 690, 120, 130, '190, 215, 220', 0.18);
    circle(g, 690, 120, 52, 'rgba(160, 190, 200, 0.28)');
    circle(g, 690, 120, 38, 'rgba(180, 208, 214, 0.3)');
  });

  // Distant ruins: flat, pale silhouettes.
  far = layer(WIDE + END * 0.2, H, (g) => {
    if (t.library) { // walls of shelves, lost in the water
      for (let x = -20, i = 0; x < g.canvas.width / res; i++) {
        const w = 90 + noise(i) * 70, top = 40 + noise(i + 40) * 170;
        g.fillStyle = t.far;
        g.fillRect(x, top, w, H - top);
        g.fillStyle = t.window;
        for (let y = top + 10; y < H; y += 34) {
          for (let bx = x + 7, n = 0; bx < x + w - 12; n++) {
            const bw = 5 + noise(i * 31 + n + y) * 7;
            const bh = 16 + noise(n * 7 + y) * 10;
            if (noise(n + y * 3 + i) > 0.18) g.fillRect(bx, y + 26 - bh, bw, bh);
            bx += bw + 2;
          }
        }
        x += w + 16 + noise(i + 7) * 60;
      }
      return;
    }
    for (let x = -20, i = 0; x < (g.canvas.width / res); i++) {
      const w = 55 + noise(i) * 70;
      const top = 150 + noise(i + 40) * 190;
      const points = i % 3 === 0
        ? [[x, H], [x, top + 45], [x + w / 2, top], [x + w, top + 45], [x + w, H]]
        : [[x, H], [x, top], [x + w * 0.35, top], [x + w * 0.4, top - 22], [x + w * 0.7, top - 6], [x + w, top - 6], [x + w, H]];
      shape(g, points, t.far);
      if (i % 2 === 0) {
        g.fillStyle = t.window;
        g.beginPath();
        g.arc(x + w / 2, top + 75, 11, Math.PI, 0);
        g.rect(x + w / 2 - 11, top + 74, 22, 45);
        g.fill();
      }
      x += w + 25 + noise(i + 7) * 80;
    }
  });

  // Middle distance: pillars and the great arch.
  mid = layer(WIDE + END * 0.45, H, (g) => {
    const { stone, line, mark } = t;
    const pillar = (x, top, w) => {
      shape(g, [[x, H], [x + 4, top], [x + w - 4, top], [x + w, H]], stone, line);
      shape(g, [[x - 8, top], [x - 6, top - 22], [x + w + 6, top - 24], [x + w + 8, top]], stone, line);
    };
    if (t.library) { // leaning bookcases, stacks of books and brass rails
      for (let x = 40, i = 0; x < g.canvas.width / res; i++) {
        const w = 70 + noise(i + 3) * 40, h = 190 + noise(i + 9) * 190;
        g.save();
        g.translate(x + w / 2, H);
        g.rotate((noise(i + 5) - 0.5) * 0.22);
        shape(g, [[-w / 2, 0], [-w / 2, -h], [w / 2, -h], [w / 2, 0]], stone, line);
        for (let y = -h + 12; y < -20; y += 38) {
          for (let bx = -w / 2 + 7, n = 0; bx < w / 2 - 12; n++) {
            const bh = 20 + noise(n + i * 11 - y) * 9;
            g.fillStyle = ['#1d4a48', '#2b3f4c', '#3a3540', '#24503c'][Math.floor(noise(n * 3 + i - y) * 4) % 4];
            g.fillRect(bx, y + 28 - bh, 7, bh);
            bx += 9;
          }
          g.fillStyle = 'rgba(201, 162, 92, 0.45)';
          g.fillRect(-w / 2 + 3, y + 28, w - 6, 3);
        }
        g.restore();
        x += w + 190 + noise(i + 13) * 180;
      }
      return;
    }
    for (let offset = 0; offset < (g.canvas.width / res); offset += SCENE) {
    g.save();
    g.translate(offset, 0);
    pillar(120, 190, 54);
    pillar(330, 290, 40);
    pillar(1120, 240, 62);
    pillar(1420, 180, 48);
    // Arch
    const cx = 760, cy = 220;
    pillar(cx - 150, cy, 62);
    pillar(cx + 90, cy, 62);
    g.beginPath();
    g.arc(cx, cy - 22, 152, Math.PI, 0);
    g.arc(cx, cy - 22, 90, 0, Math.PI, true);
    g.closePath();
    g.fillStyle = stone; g.fill();
    g.strokeStyle = line; g.lineWidth = 2; g.stroke();
    for (let a = 1; a < 7; a++) {
      const t = Math.PI + (a * Math.PI) / 7;
      g.beginPath();
      g.moveTo(cx + Math.cos(t) * 90, cy - 22 + Math.sin(t) * 90);
      g.lineTo(cx + Math.cos(t) * 152, cy - 22 + Math.sin(t) * 152);
      g.stroke();
    }
    [[cx - 119, 262, 0], [cx - 119, 320, 1], [cx - 119, 380, 2], [cx + 121, 262, 1], [cx + 121, 325, 2], [cx, 78, 2]]
      .forEach(([x, y, k]) => rune(g, x, y, k, mark));
    g.restore();
    }
  });

  // Lanterns hang on the middle layer and repeat with it.
  lanterns.length = 0;
  for (let offset = 0; !t.library && offset < WIDE + END * 0.45; offset += SCENE) {
    for (const [x, y] of [[190, 150], [640, 235], [880, 232], [1190, 200]]) lanterns.push([x + offset, y]);
  }

  // ---------- Ground: matches the collision rectangles exactly ----------
  const roomSolids = paintedSolids.filter(([x, , w]) => x >= 0 && x + w <= END);

  // Parts of a rectangle's top with nothing standing on them.
  function openTop([x, y, w]) {
    let spans = [[x, x + w]];
    for (const [ox, oy, ow, oh] of roomSolids) {
      if (!(oy < y && oy + oh >= y)) continue;
      spans = spans.flatMap(([a, b]) => [[a, Math.min(b, ox)], [Math.max(a, ox + ow), b]].filter(([p, q]) => q > p));
    }
    return spans;
  }

  headroom = level.climb ? level.climb.height + 80 : 0;
  const cellar = level.cellar;
  const depth = cellar ? cellar.bottom - H : 0; // how far a cellar goes under
  ground = layer(END, headroom + H + depth + DEEP, (g) => {
    g.translate(0, headroom);
    if (cellar) { // its back wall, up to street level: no city shows underground
      const wide = cellar.right - cellar.left;
      g.fillStyle = '#140d12';
      g.fillRect(cellar.left, 440, wide, cellar.bottom - 440); // dark in its pit too
      g.strokeStyle = 'rgba(255, 178, 122, 0.08)';
      g.lineWidth = 2;
      for (let y = 454, row = 0; y < cellar.floor; y += 34, row++) {
        for (let x = cellar.left + (row % 2) * 35; x < cellar.right - 70; x += 70) g.strokeRect(x, y, 70, 34);
      }
    }
    for (const [x, y, w, h] of roomSolids) {
      const under = cellar && x < cellar.right && x + w > cellar.left;
      const deep = y + h >= (under ? cellar.bottom : H); // stands on the bottom of the level
      const tall = deep ? h + DEEP : h;
      const grad = g.createLinearGradient(0, y, 0, y + h);
      grad.addColorStop(0, t.ground[0]);
      grad.addColorStop(1, t.ground[1]);
      g.fillStyle = grad;
      g.fillRect(x, y, w, tall);
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.strokeRect(x + 1.5, y + 1.5, w - 3, tall - 3);
      // Cracks between stone blocks
      g.lineWidth = 2;
      for (let bx = x + 50, i = x; bx < x + w - 20; bx += 70 + noise(i) * 50, i++) {
        const mid = y + h * (0.4 + noise(i + 3) * 0.2);
        g.beginPath();
        g.moveTo(bx, y + 12);
        g.lineTo(bx + 8 * noise(i + 1), mid);
        g.lineTo(bx - 40, mid + 6 * noise(i + 2));
        g.moveTo(bx + 8 * noise(i + 1), mid);
        g.lineTo(bx + 4, y + h + (deep ? noise(i + 11) * 55 : 0)); // each crack ends somewhere else
        g.stroke();
      }
      weather(g, x, y, w, deep ? H - y + 170 : h);
    }
    // Deeper down the stone is lost in the dark.
    for (const [x, y, w, h] of roomSolids) {
      if (y + h < H) continue;
      const dark = g.createLinearGradient(0, H + 10, 0, H + 190);
      dark.addColorStop(0, 'rgba(10, 14, 28, 0)');
      dark.addColorStop(1, 'rgba(10, 14, 28, 0.96)');
      g.fillStyle = dark;
      g.fillRect(x, H + 10, w, DEEP - 10);
    }
    // Moss on every open top, with drips
    for (const rect of roomSolids) {
      const y = rect[1];
      for (const [a, b] of openTop(rect)) {
        g.beginPath();
        g.moveTo(a, y);
        g.lineTo(b, y);
        g.lineTo(b, y + 9);
        for (let x = b, i = 0; x > a; i++) {
          const step = Math.min(x - a, 22 + noise(x) * 26);
          const drop = i % 2 ? 9 + noise(x + 5) * 14 : 6;
          g.quadraticCurveTo(x - step / 2, y + drop + 6, x - step, y + 9);
          x -= step;
        }
        g.closePath();
        g.fillStyle = t.moss; g.fill();
        g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
        g.fillStyle = t.mossTop;
        g.fillRect(a + 1, y, b - a - 2, 3);
        g.strokeStyle = '#8fbf8f'; g.lineWidth = 2;
        for (let x = a + 14; x < b - 20; x += 45 + noise(x) * 55) {
          g.beginPath();
          g.moveTo(x, y + 4); g.lineTo(x + 16, y + 3);
          g.moveTo(x + 4, y); g.lineTo(x + 1, y - 7);
          g.moveTo(x + 7, y); g.lineTo(x + 11, y - 6);
          g.stroke();
        }
      }
    }
  });

  // Above the cave ceiling: plain rock, with faint patches that never line up.
  roof = layer(WIDE + END * 1.15, DEEP, (g) => {
    g.fillStyle = '#0f1528';
    g.fillRect(0, 0, (g.canvas.width / res), DEEP);
    for (let i = 0; i < (g.canvas.width / res) / 25; i++) {
      glow(g, noise(i + 0.3) * (g.canvas.width / res), noise(i * 3 + 0.7) * (DEEP - 90), 30 + noise(i + 9) * 70, '40, 52, 88', 0.22);
    }
  }, 1);

  // ---------- Dark leaves framing the view ----------
  function leaf(g, x, y, angle, length) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(length / 2, -length * 0.3, length, 0);
    g.quadraticCurveTo(length / 2, length * 0.3, 0, 0);
    g.fill();
    g.restore();
  }
  bushes = layer(WIDE + END * 1.15, H, (g) => {
    g.fillStyle = '#0f1528';
    for (let x = 0, i = 0; x < (g.canvas.width / res); x += 430, i++) {
      for (let n = 0; n < 9; n++) { // kept low so it never hides the hero
        leaf(g, x + noise(i * 9 + n) * 90, H + 8, -Math.PI / 2 + (noise(n + i) - 0.5) * 2.2, 28 + noise(n * 3 + i) * 32);
      }
    }
  }, 1);
  front = layer(WIDE + END * 1.15, H, (g) => {
    g.fillStyle = g.strokeStyle = '#0f1528';
    for (let x = 0, i = 0; x < (g.canvas.width / res); x += 430, i++) {
      const vx = x + 230, len = 40 + noise(i + 2) * 22; // hanging vine, kept short
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(vx, 0);
      g.quadraticCurveTo(vx + 9, len / 2, vx, len);
      g.stroke();
      for (let n = 1; n <= 3; n++) leaf(g, vx + 3, (len * n) / 3, n % 2 ? 0.5 : 2.6, 17);
    }
    g.beginPath(); // ragged cave ceiling
    g.moveTo(0, 0);
    for (let x = 0; x <= (g.canvas.width / res); x += 60) g.lineTo(x, 8 + noise(x) * 30);
    g.lineTo((g.canvas.width / res), 0);
    g.fill();
  }, 1);

  }

  // Film grain, as in the concept.
  const grain = layer(W, H, (g) => {
    for (let i = 0; i < 14000; i++) {
      g.fillStyle = i % 2 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.09)';
      g.fillRect(noise(i) * W, noise(i + 0.5) * H, 1.5, 1.5);
    }
  });

  let body, outline; // the hero is drawn into one, its silhouette into the other

  // The ordinary orb passing through a fragment, which it cannot hold: the
  // fragment is shoved off and swings home, light ripples out from where they
  // met, a ghost of it slips loose, and golden motes drift up and fade.
  const STIR_TIME = 1.3;
  function drawStir(g, x, y, k, time, i) {
    const { dx, dy } = objects.glint, left = 1 - k;
    const swing = Math.sin(k * Math.PI * 5) * left * left * 17;
    const fx = x + dx * swing, fy = y + dy * swing;
    glow(g, x, y, 34 + 26 * k, '255, 215, 120', 0.75 * left);
    glow(g, x, y, 26, '175, 244, 255', Math.max(0, 0.8 - k * 4)); // the orb's touch
    g.save();
    for (let n = 0; n < 3; n++) { // gold, then the orb's own blue between
      const out = (k - n * 0.14) / 0.6;
      if (out <= 0 || out >= 1) continue;
      g.globalAlpha = (1 - out) * 0.9;
      circle(g, x, y, 12 + out * 46, null, n === 1 ? '#bff6ff' : '#ffdf8e', 3 * (1 - out) + 0.6);
    }
    g.globalAlpha = 0.5 * left; // the ghost
    g.translate(x - dx * k * 26, y - dy * k * 26 - k * 10);
    g.scale(1 + k * 0.9, 1 + k * 0.9);
    drawDrop(g, 0, 0, 13, time, i, { plain: true });
    g.restore();
    g.save();
    for (let n = 0; n < 14; n++) {
      const a = (n / 14) * Math.PI * 2 + i, far = 10 + (24 + (n % 3) * 9) * (1 - left * left * left);
      const mx = x + Math.cos(a) * far + Math.sin(time * 5 + n) * 3;
      const my = y + Math.sin(a) * far - k * k * (18 + (n % 4) * 6);
      const size = (3.4 - (n % 3) * 0.7) * left + 0.3;
      g.globalAlpha = Math.min(1, left * 1.6) * (0.65 + 0.35 * Math.sin(time * 17 + n * 2));
      g.fillStyle = n % 4 ? '#ffe39a' : '#dffaff';
      g.beginPath(); // a four-pointed glint
      g.moveTo(mx, my - size * 2);
      g.quadraticCurveTo(mx, my, mx + size * 2, my);
      g.quadraticCurveTo(mx, my, mx, my + size * 2);
      g.quadraticCurveTo(mx, my, mx - size * 2, my);
      g.quadraticCurveTo(mx, my, mx, my - size * 2);
      g.fill();
    }
    g.restore();
    drawDrop(g, fx, fy, 13 + 4 * Math.sin(Math.min(1, k * 4) * Math.PI), time, i);
  }

  return {
    heroScale: HERO_SCALE,
    load,
    // The window changed size enough that the pictures should be painted again.
    stale: () => Math.abs(wanted() - res) > 0.05,
    repaint: () => load(paintedSolids),

    enemies(ctx, time) {
      for (const f of enemies.fish) {
        const water = objects.tides.find((w) => f.x > w.x && f.x < w.x + w.w)?.surface ?? level.height;
        if (f.stirring) { // rings and bubbles where it is about to come up
          ctx.strokeStyle = 'rgba(220, 255, 250, 0.8)';
          ctx.lineWidth = 1.5;
          for (let i = 0; i < 2; i++) {
            const k = (time * 2 + i * 0.5) % 1;
            ctx.beginPath();
            ctx.ellipse(f.x, water, 6 + k * 20, 2 + k * 4, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          for (let i = 0; i < 3; i++) circle(ctx, f.x - 8 + i * 8, water - 4 - ((time * 40 + i * 9) % 16), 2, '#d9fbff');
        }
        if (!f.up) continue;
        const dazed = f.dazed > 0, y = f.y, x = f.x;
        const head = f.rising && !dazed ? -1 : 1; // nose up on the way up
        if (!dazed) glow(ctx, x, y, 30, '255, 130, 110', 0.35);
        shape(ctx, [[x - 11, y - head * 17], [x, y - head * 8], [x + 11, y - head * 17], [x, y - head * 13]], '#c2574a', INK);
        ctx.beginPath();
        ctx.ellipse(x, y + head * 2, 10, 17, 0, 0, Math.PI * 2);
        ctx.fillStyle = dazed ? '#5a6480' : '#3d6f74';
        ctx.fill();
        ctx.strokeStyle = dazed ? '#b9d8e0' : '#a5f0dc';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        for (const side of [-1, 1]) {
          if (dazed) {
            ctx.fillStyle = INK;
            ctx.fillRect(x + side * 4 - 2.5, y + head * 9, 5, 2);
          } else circle(ctx, x + side * 4, y + head * 9, 2.6, '#ffd27a', INK, 1);
        }
        shape(ctx, [[x - 6, y + head * 15], [x - 3, y + head * 21], [x, y + head * 16], [x + 3, y + head * 21], [x + 6, y + head * 15]], '#eafffa', INK);
      }

      for (const l of enemies.lurkers) {
        const x = l.x + LURKER_W / 2, y = l.y + LURKER_H;
        const awake = !l.lit && !(l.dazed > 0);
        // Its arm comes up when the hero is close, and as it takes a light.
        const reach = awake && ((time - (l.crushed ?? -9)) < 0.5 ||
          (Math.abs(player.x + player.w / 2 - x) < 90 && Math.abs(player.y + player.h - y) < 60));
        const fill = l.lit ? '#8b8794' : '#15101f', rim = l.lit ? INK : '#9a78d0';
        if (awake) glow(ctx, x, y - 12, 40, '122, 90, 176', reach ? 0.5 : 0.28);
        const creep = l.lit ? 0 : Math.sin(time * 7) * 2;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(l.facing || -1, 1);
        ctx.lineCap = ctx.lineJoin = 'round';
        for (const side of [1, -1]) {
          const up = reach && side > 0, far = side > 0 ? (up ? 17 : 7) : 2;
          const hx = side * (27 + far + creep), hy = up ? -12 : -2;
          for (const [colour, width] of [[rim, 6.4], [fill, 4]]) {
            ctx.beginPath();
            ctx.moveTo(side * 7, -20);
            ctx.lineTo(side * (22 + far * 0.4), up ? -30 : -20);
            ctx.lineTo(hx, hy);
            ctx.strokeStyle = colour;
            ctx.lineWidth = width;
            ctx.stroke();
          }
          for (const k of [-1, 0, 1]) shape(ctx, [[hx, hy], [hx + side * 7, hy + k * 3 + 2]], null, l.lit ? INK : '#d9c4ff', 1.5);
        }
        ctx.beginPath(); // the hump, hunched low, running out into a pool
        ctx.moveTo(-24, 0);
        ctx.quadraticCurveTo(-13, -2, -13, -15);
        ctx.quadraticCurveTo(-9, -33, 3, -30);
        ctx.quadraticCurveTo(14, -26, 13, -13);
        ctx.quadraticCurveTo(13, -2, 25, 0);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = rim;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        if (!l.lit) { // a split of a mouth and a cluster of eyes
          const open = reach ? 9 : 3;
          shape(ctx, [[-7, -13], [-3, -11], [0, -14], [3, -11], [6, -14], [10, -12], [6, -13 + open], [2, -10 + open], [-2, -13 + open], [-5, -10 + open]], '#4a1a6a', '#d9c4ff', 1);
          for (const [ex, ey, r] of [[0, -22, 2.2], [7, -21, 2.6], [4, -26, 1.3]]) {
            if (l.dazed > 0) { ctx.fillStyle = '#9a78d0'; ctx.fillRect(ex - r, ey, r * 2, 1.5); }
            else circle(ctx, ex, ey, reach ? r * 1.3 : r, reach ? '#ff6a6a' : '#d9b8ff');
          }
        }
        ctx.restore();
        const gulp = (time - (l.crushed ?? -9)) / 0.5; // swallowing a light
        if (gulp >= 0 && gulp < 1) {
          glow(ctx, x, y - 18, 30 + 46 * gulp, '122, 90, 176', 0.85 * (1 - gulp));
          ctx.strokeStyle = `rgba(190, 150, 255, ${1 - gulp})`;
          ctx.lineWidth = 3 * (1 - gulp) + 0.5;
          ctx.beginPath();
          ctx.arc(x, y - 18, 10 + 44 * gulp, 0, Math.PI * 2);
          ctx.stroke();
          for (let n = 0; n < 9; n++) { // shreds of it, drawn in
            const a = (n / 9) * Math.PI * 2 + gulp * 3, far = 40 * (1 - gulp) + 4;
            circle(ctx, x + Math.cos(a) * far, y - 18 + Math.sin(a) * far, 2.5 * (1 - gulp) + 0.5, n % 3 ? '#15101f' : '#ffd27a');
          }
        }
        if (l.lit) { // stone: cracked, eyes shut
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x - 2, y - 28); ctx.lineTo(x + 3, y - 18); ctx.lineTo(x - 3, y - 7);
          ctx.stroke();
        } else if (l.dazed > 0) { // circling sparks; they run out as it wakes
          for (let n = 0; n < Math.ceil(l.dazed); n++) {
            const turn = time * 5 + n * 2.1;
            circle(ctx, x + Math.cos(turn) * 13, y - 40 + Math.sin(turn) * 4, 2.5, '#ffd27a', INK, 1);
          }
        }
      }

      for (const r of enemies.rams) {
        if (r.state === 'dead') { // the pieces
          if (r.t < 0.2) glow(ctx, r.x + RAM_W / 2, r.floor - 14, 34 + r.t * 220, '255, 236, 200', 0.9 * (1 - r.t / 0.2));
          if (r.t < 2) {
            ctx.globalAlpha = Math.min(1, (2 - r.t) / 0.6);
            for (const b of r.bits) {
              const drop = Math.max(0, r.floor - 3 - b.y);
              const lands = (-b.vy + Math.sqrt(b.vy * b.vy + 2800 * drop)) / 1400;
              const t = Math.min(r.t, lands);
              const bx = b.x + b.vx * t, by = b.y + b.vy * t + 700 * t * t, a = b.turn + b.spin * t;
              if (b.kind === 'wool') circle(ctx, bx, by, b.size, '#4a5274', '#c9d4ee', 1.2);
              else {
                const corner = (turn, far) => [bx + Math.cos(a + turn) * b.size * far, by + Math.sin(a + turn) * b.size * far];
                shape(ctx, [corner(0, 1.5), corner(2.2, 1), corner(4.1, 0.9)], b.kind === 'horn' ? '#ffd27a' : '#2b3049', INK, 1.2);
              }
            }
            ctx.globalAlpha = 1;
          }
          continue;
        }
        const dazed = r.dazed > 0, x = r.x + RAM_W / 2, y = r.y + RAM_H;
        const d = r.dir, angry = !dazed && (r.state === 'wind' || r.state === 'charge');
        const wind = !dazed && r.state === 'wind', charge = !dazed && r.state === 'charge';
        const shake = wind ? Math.sin(time * 60) * 1.5 : 0;
        const rim = dazed ? '#b9d8e0' : '#c9d4ee', body = dazed ? '#5a6480' : '#2b3049';
        if (angry) glow(ctx, x + d * 4, y - 18, 46, '255, 90, 70', 0.5);
        else if (!dazed) glow(ctx, x, y - 16, 34, '190, 205, 255', 0.22);
        const low = charge ? 6 : wind ? 5 : dazed ? 3 : 0; // how far the head is down
        const gait = charge ? time * 28 : r.state === 'walk' && !dazed ? time * 7 : 0;
        const stroke = (points, colour, width) => {
          ctx.beginPath();
          points.forEach(([px, py], n) => (n ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
          ctx.strokeStyle = colour;
          ctx.lineWidth = width;
          ctx.stroke();
        };
        ctx.save();
        ctx.translate(x + shake, y);
        ctx.scale(d * 0.92, 0.92);
        ctx.translate(-5, 0); // the head reaches well forward, so the body sits back
        ctx.lineCap = ctx.lineJoin = 'round';
        [-15, -8, 7, 14].forEach((lx, n) => { // thick hooved legs; pawing, one scrapes
          const swing = Math.sin(gait + n * 1.8) * (charge ? 6 : 3);
          const paw = wind && n === 3 ? 6 + Math.sin(time * 14) * 5 : 0;
          const foot = [lx + swing + paw, paw ? -3 : 0];
          const leg = [[lx - 1, -13], [lx + swing * 0.4 + paw * 0.5, -6], foot];
          stroke(leg, rim, 6.2);
          stroke(leg, INK, 4);
          stroke([[foot[0] - 2, foot[1]], [foot[0] + 3, foot[1]]], '#8b93a6', 2.6);
        });
        // A great hump over the shoulders, falling away to the rump.
        ctx.beginPath();
        ctx.moveTo(-21, -13);
        ctx.quadraticCurveTo(-21, -23, -8, -25);
        ctx.quadraticCurveTo(3, -40, 15, -30);
        ctx.quadraticCurveTo(23, -22, 18, -12);
        ctx.quadraticCurveTo(2, -6, -21, -13);
        ctx.closePath();
        ctx.fillStyle = body;
        ctx.fill();
        ctx.strokeStyle = rim;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.beginPath(); // a shaggy mane, its locks streaming back in a charge
        ctx.moveTo(-7, -26);
        for (const [mx, my] of [[-3, -33], [3, -37], [10, -36], [16, -30]]) ctx.quadraticCurveTo(mx - (charge ? 9 : 4), my - 5, mx, my);
        ctx.quadraticCurveTo(12, -20, 8, -13);
        for (const [mx, my] of [[4, -20], [0, -15], [-2, -22], [-7, -26]]) ctx.lineTo(mx, my);
        ctx.fillStyle = dazed ? '#8b95ab' : '#4a5274';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.stroke();
        stroke([[-20, -18], [-27, angry ? -26 : -22]], rim, 2.4); // stub tail
        ctx.save(); // the head hangs low and forward, a wedge of bone
        ctx.translate(16, -22 + low);
        shape(ctx, [[-4, -7], [8, -5], [15, 4], [12, 10], [5, 9], [-4, 3]], body, rim, 1.8);
        shape(ctx, [[9, -3], [15, 4], [12, 8]], '#cfd6e6');
        if (dazed) {
          ctx.fillStyle = INK;
          ctx.fillRect(2, -1, 6, 2);
        } else {
          circle(ctx, 5, -0.5, angry ? 2.8 : 2.2, angry ? '#ff5a4a' : '#ffb13c');
          shape(ctx, [[-1, -6], [10, -1], [9, 0.5], [0, -3]], INK);
        }
        // A thick horn curled tight by the ear, its point thrust ahead.
        for (const [colour, width] of [[INK, 8.5], ['#ffd27a', 5.5]]) {
          ctx.beginPath();
          ctx.moveTo(4, -5);
          ctx.bezierCurveTo(-7, -12, -10, 5, 1, 6);
          ctx.quadraticCurveTo(10, 7, 14, 2);
          ctx.strokeStyle = colour;
          ctx.lineWidth = width;
          ctx.stroke();
        }
        shape(ctx, [[12, 0], [26, -5], [15, 5]], '#fff0c4', INK, 1);
        for (const [mx, my] of [[-3, -7], [-6, 1], [1, 6]]) stroke([[mx - 2, my - 2], [mx + 2, my + 2]], INK, 1.2);
        ctx.restore();
        if (wind) for (let n = 0; n < 3; n++) { // breath, and dust under the hoof
          const k = (time * 2 + n / 3) % 1;
          circle(ctx, 32 + k * 12, -9 - k * 6 + low, 2 + k * 3, `rgba(220, 225, 240, ${0.55 * (1 - k)})`);
          circle(ctx, 16 - k * 14, -2 - k * 5, 2 + k * 3, `rgba(190, 170, 150, ${0.6 * (1 - k)})`);
        }
        if (charge) for (let n = 0; n < 3; n++) stroke([[-28 - n * 3, -28 + n * 9], [-45 - n * 3, -28 + n * 9]], 'rgba(230, 235, 255, 0.5)', 1.6);
        ctx.restore();
        const hx = x + d * 30 + shake, hy = y - 15; // where the horn strikes
        const bump = (time - (r.bumped ?? -9)) / 0.3; // horns ringing off the golden light
        if (bump >= 0 && bump < 1) {
          glow(ctx, hx, hy, 16 + 20 * bump, '255, 214, 120', 0.9 * (1 - bump));
          for (let n = 0; n < 6; n++) {
            const a = (n / 6) * Math.PI * 2;
            circle(ctx, hx + Math.cos(a) * (6 + 22 * bump), hy + Math.sin(a) * (6 + 22 * bump), 2.4 * (1 - bump) + 0.3, '#ffe9a8');
          }
        }
        if (dazed) {
          for (let n = 0; n < Math.ceil(r.dazed / 2); n++) {
            const a = time * 5 + n * 2.1;
            circle(ctx, x + Math.cos(a) * 18, y - 42 + Math.sin(a) * 4, 2.2, '#d9fbff');
          }
        }
      }

      for (const s of enemies.spiders) {
        const dazed = s.dazed > 0;
        const x = s.x + (s.state === 'warn' ? Math.sin(time * 70) * 2.5 : 0), y = s.y;
        ctx.strokeStyle = 'rgba(220, 220, 240, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(s.x, 0);
        ctx.lineTo(x, y - 8);
        ctx.stroke();
        if (!dazed) glow(ctx, x, y, 28, '180, 110, 255', 0.4);
        const curl = s.state === 'fall' ? -5 : Math.sin(time * (s.state === 'up' ? 12 : 3) + s.x) * 2;
        for (const side of [-1, 1]) {
          for (let i = 0; i < 4; i++) {
            const lift = -7 + i * 5;
            shape(ctx, [[x + side * 7, y + lift * 0.4], [x + side * 17, y + lift - 6 + (i % 2 ? curl : -curl)], [x + side * 20, y + lift + 4]], null, '#0f0b18', 2.5);
          }
        }
        circle(ctx, x, y, 11, dazed ? '#5a6480' : '#2a1c3c', dazed ? '#b9d8e0' : '#b98cff', 1.5);
        for (const side of [-1, 1]) {
          if (dazed) {
            ctx.fillStyle = INK;
            ctx.fillRect(x + side * 4 - 2.5, y + 1, 5, 2);
          } else {
            circle(ctx, x + side * 4, y + 2, 2.6, s.state === 'wait' ? '#d9b8ff' : '#ff6a6a');
            circle(ctx, x + side * 7, y - 3, 1.4, '#d9b8ff');
          }
        }
      }

      for (const h of enemies.hoppers) {
        if (h.clasp) { // a heavy book on stubby legs, its iron clasp for teeth
          const x = h.x + HOPPER_W / 2, y = h.y + HOPPER_H, down = h.floor - y > 1;
          const stunned = h.dazed > 0;
          const gape = stunned ? 1 : down ? 11 : h.t > HOPPER_REST - 0.3 ? 8 : 3 + Math.sin(time * 4 + h.min) * 1.5;
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(h.dir, 1);
          for (const side of [-1, 1]) shape(ctx, [[side * 12 - 4, -6], [side * 12 + 4, -6], [side * 12 + 6, 0], [side * 12 - 4, 0]], INK);
          shape(ctx, [[-19, -10], [19, -10], [19, -4], [-19, -4]], '#4b2f28', '#c9a25c', 1.5); // lower board
          if (!stunned) shape(ctx, [[-13, -10], [18, -10], [18, -10 - gape], [-13, -10]], '#120b10');
          shape(ctx, [[-19, -12], [19, -12 - gape], [19, -22 - gape], [-19, -22]], stunned ? '#5a6480' : '#6e2f34', '#c9a25c', 1.5);
          for (let n = 0; n < 4; n++) { // iron teeth along the clasp
            const tx = 3 + n * 4.5, ty = -11 - gape * ((tx + 19) / 38);
            shape(ctx, [[tx - 2, ty], [tx, ty + Math.min(6, gape)], [tx + 2, ty]], '#cfd6e6');
          }
          shape(ctx, [[15, -24 - gape], [23, -24 - gape], [23, -3], [15, -3], [15, -8], [19, -8], [19, -19 - gape], [15, -19 - gape]], '#8b93a6', INK, 1.5);
          for (const ex of [-9, 2]) {
            const ey = -18 - gape * ((ex + 19) / 38);
            if (stunned) { ctx.fillStyle = INK; ctx.fillRect(ex - 3, ey, 6, 2); }
            else circle(ctx, ex, ey, 2.6, h.hunting ? '#ff6a4a' : '#ffd27a', INK, 1);
          }
          ctx.restore();
          if (stunned) {
            for (let i = 0; i < Math.ceil(h.dazed / 2); i++) circle(ctx, x + Math.cos(time * 5 + i * 2.1) * 17, y - 34 + Math.sin(time * 5 + i * 2.1) * 4, 2.2, '#d9fbff');
          }
          drawRebuff(ctx, h, x + h.dir * 20, y - 14, time);
          continue;
        }
        const dazed = h.dazed > 0;
        const air = h.y < h.floor - HOPPER_H - 1;
        const coil = !dazed && !air && h.t > HOPPER_REST - 0.3; // about to spring
        const x = h.x + HOPPER_W / 2, y = h.y + HOPPER_H;
        const rim = dazed ? '#b9d8e0' : '#ff9a5a', body = dazed ? '#5a6480' : '#4a2228';
        if (!dazed) glow(ctx, x, y - 16, coil ? 46 : 34, '255, 100, 40', coil ? 0.6 : 0.4);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(h.dir * 1.12, 1.12); // a touch larger than what can hurt
        ctx.lineCap = ctx.lineJoin = 'round';
        const sink = coil ? 5 : 0;
        const stroke = (points, colour, width) => {
          ctx.beginPath();
          points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
          ctx.strokeStyle = colour;
          ctx.lineWidth = width;
          ctx.stroke();
        };
        for (const fx of [6, 13]) { // its small fore legs
          const leg = [[fx, -11 + sink], [fx + 3, -5 + sink / 2], [fx + (air ? 7 : 2), air ? -1 : 0]];
          stroke(leg, rim, 3.6);
          stroke(leg, INK, 1.6);
        }
        shape(ctx, [[-19, -9 + sink], [-10, -19 + sink], [5, -22 + sink], [12, -17 + sink], [8, -8 + sink], [-8, -5 + sink]], body, rim, 1.8);
        // One great hind leg: a heavy thigh up to a knee above the back, a
        // thin shin down. In the air it is flung out behind.
        const knee = air ? [-25, -24] : [-24, coil ? -32 : -36], foot = air ? [-36, -2] : [-17, 0];
        const shin = [knee, foot, air ? [foot[0] - 4, foot[1] + 8] : [-7, 0]];
        stroke(shin, rim, 5.4);
        stroke(shin, INK, 2.8);
        shape(ctx, [[1, -15 + sink], knee, [knee[0] + 4, knee[1] + 9], [-8, -8 + sink]], dazed ? '#8b95ab' : '#8a3424', rim, 1.8);
        // Head, with feelers swept back and two hooked jaws.
        shape(ctx, [[10, -23 + sink], [21, -20 + sink], [23, -10 + sink], [14, -7 + sink], [9, -12 + sink]], body, rim, 1.8);
        ctx.strokeStyle = rim;
        ctx.lineWidth = 1.5;
        for (const k of [0, 5]) {
          ctx.beginPath();
          ctx.moveTo(15 - k, -22 + sink);
          ctx.quadraticCurveTo(4 - k, -46 + sink, -12 - k, -42 + sink + Math.sin(time * 6 + k) * 2);
          ctx.stroke();
        }
        const gape = dazed ? 0 : coil || air ? 6 : 2 + Math.sin(time * 4);
        for (const side of [-1, 1]) {
          shape(ctx, [[20, -9 + sink + side], [28, -9 + sink + side * (gape + 2)], [25, -9 + sink + side * 0.5]], '#fff4e0', INK, 0.9);
        }
        if (dazed) {
          ctx.fillStyle = INK;
          ctx.fillRect(13, -17, 7, 2);
        } else {
          circle(ctx, 17, -16 + sink, 3.6, coil ? '#ffffff' : '#ffd27a', INK, 0.8);
          stroke([[18, -18.5 + sink], [17, -13.5 + sink]], INK, 1.6);
          shape(ctx, [[11, -23 + sink], [23, -18 + sink], [22, -16 + sink], [12, -20 + sink]], INK);
        }
        ctx.restore();
        if (dazed) {
          for (let i = 0; i < Math.ceil(h.dazed / 2); i++) {
            const a = time * 5 + i * 2.1;
            circle(ctx, x + Math.cos(a) * 16, y - 44 + Math.sin(a) * 4, 2.2, '#d9fbff');
          }
        }
      }
      for (const b of enemies.magpies) {
        const flying = b.state !== 'perch' || Math.hypot(b.x - b.homeX, b.y - b.homeY) > 2;
        const shake = b.watch > 0.7 ? Math.sin(time * 40) * 1.5 : 0;
        const x = b.x + shake, y = b.y, d = b.facing;
        ctx.globalAlpha = b.dazed > 0 ? 0.55 : 1;
        if (!flying) { // its perch
          ctx.fillStyle = INK;
          ctx.fillRect(b.homeX - 24, b.homeY + 12, 48, 5);
        }
        shape(ctx, [[x - d * 8, y - 2], [x - d * 30, y + 4], [x - d * 8, y + 6]], '#1d2233', '#f4ecd8', 1.5); // tail
        circle(ctx, x, y + 2, 11, '#1d2233', '#f4ecd8', 1.5);
        circle(ctx, x + d * 2, y + 6, 6, '#f4ecd8');
        circle(ctx, x + d * 9, y - 7, 7, '#1d2233', '#f4ecd8', 1.5);
        shape(ctx, [[x + d * 14, y - 10], [x + d * 24, y - 6], [x + d * 14, y - 3]], '#e9b44c', INK);
        circle(ctx, x + d * 11, y - 8, 1.8, b.watch > 0.7 ? '#ff5a4a' : '#ffffff');
        const beat = flying ? Math.sin(time * 18) * 12 : 0;
        shape(ctx, [[x - 7, y], [x + 7, y], [x - d * 6, y - 8 - beat]], '#3b4f7a', '#f4ecd8', 1.5); // wing
        ctx.globalAlpha = 1;
        if (b.dazed > 0) {
          for (let i = 0; i < 3; i++) circle(ctx, x + Math.cos(time * 6 + i * 2.1) * 16, y - 20 + Math.sin(time * 6 + i * 2.1) * 4, 2, '#ffe3a3');
        } else if (b.watch > 0.7) { // about to swoop
          ctx.font = '700 22px system-ui, sans-serif';
          ctx.fillStyle = '#ffd25a';
          ctx.fillText('!', x - 3, y - 24);
        }
      }
      for (const m of enemies.moths) {
        if (m.swarm) { // lots of little ones, filling the column or the ball
          const count = 26;
          for (let y = m.y - m.half + 18; y <= m.y + m.half - 18; y += 30) glow(ctx, m.x, y, 34, '255, 190, 90', 0.3);
          glow(ctx, m.x, m.y, 34, '255, 190, 90', 0.3);
          for (let i = 0; i < count; i++) {
            const x = m.x + Math.sin(time * (2.3 + (i % 4) * 0.4) + i * 2.4) * 15;
            const y = m.y - m.half + ((i + 0.5) / count) * 2 * m.half + Math.sin(time * 5 + i) * 4;
            const beat = 0.4 + 0.6 * Math.abs(Math.sin(time * 16 + i));
            for (const side of [-1, 1]) {
              shape(ctx, [[x, y], [x + side * 8 * beat, y - 5], [x + side * 6 * beat, y + 4]], i % 3 ? '#e7bd6c' : '#b98548', INK, 1);
            }
            circle(ctx, x, y, 1.6, '#3b2a20');
          }
          continue;
        }
        const y = m.y + (m.lured ? 0 : Math.sin(time * 4 + m.min) * 2);
        const beat = 0.55 + 0.45 * Math.abs(Math.sin(time * (m.lured ? 22 : 11) + m.min));
        glow(ctx, m.x, y, 40, '255, 190, 90', 0.45);
        for (const side of [-1, 1]) {
          shape(ctx, [[m.x, y - 4], [m.x + side * 26 * beat, y - 20], [m.x + side * 22 * beat, y - 2]], '#d9a95a', INK);
          shape(ctx, [[m.x, y + 2], [m.x + side * 19 * beat, y + 4], [m.x + side * 12 * beat, y + 17]], '#a8743c', INK);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(m.x + side * 2, y - 10);
          ctx.quadraticCurveTo(m.x + side * 6, y - 20, m.x + side * 10, y - 19);
          ctx.stroke();
          circle(ctx, m.x + side * 3, y - 7, 1.8, '#ff5a4a');
        }
        shape(ctx, [[m.x - 5, y - 8], [m.x + 5, y - 8], [m.x + 3, y + 12], [m.x - 3, y + 12]], '#3b2a20', INK);
      }
      for (const m of enemies.mites) {
        const dazed = m.dazed > 0;
        // One that has seen the hero hops, stands up on its legs and stares.
        const alert = !dazed && m.hunting;
        const since = alert ? time - (m.spotted ?? -9) : 9;
        const hop = since < 0.35 ? Math.sin((since / 0.35) * Math.PI) * 11 : 0;
        const lift = alert ? 3 : 0;
        if (!dazed) glow(ctx, m.x + MITE_W / 2, m.y + MITE_H - 8, alert ? 40 : 30, m.iron ? '150, 175, 225' : '255, 60, 80', alert ? 0.5 : 0.32);
        ctx.save();
        ctx.translate(m.x + MITE_W / 2, m.y + MITE_H - hop);
        // Its head leads the way it walks: at the hero when it is after them.
        ctx.scale(m.dir * 1.12, 1.12); // a touch larger than what can hurt
        // An iron mite has a mite's shape, but a dark riveted shell: look twice.
        const shell = dazed ? '#5a6480' : m.iron ? '#3d424e' : '#a32a47';
        const rim = dazed ? '#b9d8e0' : m.iron ? '#8f9bb0' : '#ffb4bf';
        const limbs = (far) => { // jointed legs, knees out; curled under while dazed
          for (let i = -1; i <= 1; i++) {
            const step = dazed ? 0 : Math.sin(time * (alert ? 24 : 13) + i * 2.2 + far * 3) * 3.5;
            const hip = i * 7 - 2 + far * 4, knee = hip + i * 6 + (i ? 0 : -5);
            const up = dazed ? -5 : -13 - lift, foot = dazed ? hip + i * 2 : knee + i * 3 + step;
            ctx.beginPath();
            ctx.moveTo(hip, -8 - lift);
            ctx.lineTo(knee + step * 0.4, up);
            ctx.lineTo(foot, far * -1 - (dazed ? 0 : Math.max(0, step) * 0.6));
            ctx.lineJoin = ctx.lineCap = 'round';
            ctx.strokeStyle = far ? 'rgba(255, 190, 200, 0.35)' : rim; ctx.lineWidth = 4.2; ctx.stroke();
            ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
          }
        };
        limbs(1);
        ctx.translate(0, -lift);
        // Pincers: open and snapping, shut tight while dazed.
        const snap = dazed ? 0 : alert ? Math.abs(Math.sin(time * 13)) * 4 + 1 : Math.max(0, Math.sin(time * 3 + m.min)) * 2.5 + 1;
        for (const side of [-1, 1]) {
          const y = -9 + side * 3.5;
          shape(ctx, [[13, y - 2], [21, y + side * (snap + 1) - 1], [26, y + side * snap * 0.3 - side * 2], [20, y + side * snap + 1.5], [13, y + 2]],
            dazed ? '#8b95ab' : m.iron ? '#8f9bb0' : '#ffe0d0', INK, 1.2);
        }
        // The back: a low dome bristling with thorns.
        for (const [x, y, tx, ty] of [[-12, -15, -20, -23], [-5, -20, -9, -30], [3, -20, 3, -31]]) {
          shape(ctx, [[x - 4, y + 3], [tx, ty], [x + 4, y - 1]], shell, rim, 1.2);
        }
        ctx.beginPath();
        ctx.moveTo(-17, -5);
        ctx.quadraticCurveTo(-18, -21, -2, -22);
        ctx.quadraticCurveTo(12, -22, 16, -12);
        ctx.lineTo(14, -5); ctx.closePath();
        ctx.fillStyle = shell; ctx.fill();
        ctx.strokeStyle = rim; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.beginPath(); // the seam of its wing case
        ctx.moveTo(-14, -9); ctx.quadraticCurveTo(-5, -19, 6, -20);
        ctx.strokeStyle = 'rgba(10, 12, 26, 0.6)'; ctx.stroke();
        if (m.iron) {
          for (const [rx, ry] of [[-12, -10], [-9, -16], [-2, -18], [-7, -8], [0, -10]]) circle(ctx, rx, ry, 1.3, '#aeb8ca');
        }
        limbs(0);
        const eyes = [[5, -12.5, 0.8], [12, -11.5, 1]]; // two of them, the near one larger
        if (dazed) {
          ctx.fillStyle = INK;
          for (const [x, y, k] of eyes) ctx.fillRect(x - 3 * k, y, 6 * k, 2);
        } else {
          if (alert) glow(ctx, 9, -12, 19, '255, 190, 90', 0.9);
          for (const [x, y, k] of eyes) {
            circle(ctx, x, y, (alert ? 4 : 3.2) * k, alert ? '#fff6c8' : '#ffd27a', INK, 1.2);
            circle(ctx, x + 1.2 * k, y + 0.4, (alert ? 1.7 : 1.3) * k, INK);
          }
          // A lowered brow, so it never looks anything but cross.
          shape(ctx, [[0, -20], [10, -15], [17, -17], [16, -14], [10, -13], [1, -16.5]], INK);
          if (alert && since < 0.5) { // the flash of being seen
            ctx.globalAlpha = 1 - since / 0.5;
            circle(ctx, 9, -12, 6 + since * 34, null, '#ffd98a', 2);
            ctx.globalAlpha = 1;
          }
        }
        ctx.restore();
        if (m.iron) drawRebuff(ctx, m, m.x + MITE_W / 2 + m.dir * 17, m.y + 8, time);
        if (dazed) { // circling sparks; they run out as it wakes
          const sparks = Math.ceil(m.dazed / 2);
          for (let i = 0; i < sparks; i++) {
            const a = time * 5 + (i * Math.PI * 2) / sparks;
            circle(ctx, m.x + MITE_W / 2 + Math.cos(a) * 16, m.y - 6 + Math.sin(a) * 4, 2.2, '#d9fbff');
          }
        }
      }

      for (const s of enemies.shades) {
        if (s.gone) { // coming apart: a widening ring and scattering wisps
          const left = s.fade / SHADE_FADE, out = 1 - left;
          if (!left) continue;
          glow(ctx, s.x, s.y, 34 + out * 30, '190, 90, 255', 0.6 * left);
          circle(ctx, s.x, s.y, SHADE_R + out * 34, null, `rgba(233, 214, 255, ${left})`, 2);
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4 + out;
            circle(ctx, s.x + Math.cos(a) * out * 40, s.y + Math.sin(a) * out * 40 - out * 14, 1 + 4 * left, `rgba(201, 166, 255, ${left})`);
          }
          continue;
        }
        const weak = s.met, angry = s.lit && !weak; // trapped, it wilts
        const x = s.x + (angry ? Math.sin(time * 53 + s.homeX) * (s.shudder > 0 ? 4 : 1.6) : 0);
        const y = s.y + Math.sin(time * 3 + s.homeX) * 2;
        if (angry) { // the dark it drags behind it
          s.trail.forEach(([tx, ty], i) => {
            if (i % 3 === 2) circle(ctx, tx, ty + 3, SHADE_R * (1 - i / 15), `rgba(70, 20, 80, ${0.4 * (1 - i / 12)})`);
          });
        }
        if (s.met && orb.state === 'resting') { // the light it is drinking
          const dx = x - orb.x, dy = y - orb.y, far = Math.hypot(dx, dy) || 1;
          const bend = (k) => Math.sin(k * Math.PI) * Math.sin(time * 9 + k * 5) * 12;
          const at = (k) => [orb.x + dx * k - (dy / far) * bend(k), orb.y + dy * k + (dx / far) * bend(k)];
          ctx.strokeStyle = 'rgba(190, 240, 255, 0.45)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(orb.x, orb.y);
          for (let i = 1; i <= 10; i++) ctx.lineTo(...at(i / 10));
          ctx.stroke();
          for (let i = 0; i < 6; i++) { // motes drawn out of the orb into it
            const k = (time * 1.4 + i / 6) % 1;
            circle(ctx, ...at(k), 3.4 * (1 - k * 0.6), '#e6fbff');
          }
        }
        glow(ctx, x, y, weak ? 22 : angry ? 42 : 34, angry ? '255, 80, 160' : '190, 90, 255', weak ? 0.2 : 0.55);
        ctx.save();
        if (weak) { // smaller and fainter the more it has drunk, and dying of it
          const size = 0.85 - 0.3 * orb.drain;
          ctx.translate(x, y);
          ctx.scale(size, size);
          ctx.translate(-x, -y);
          ctx.globalAlpha *= 0.7 - 0.3 * orb.drain;
        }
        ctx.beginPath();
        ctx.arc(x, y - 2, SHADE_R, Math.PI, 0);
        for (let i = 0; i <= 4; i++) { // ragged, drifting hem
          const hx = x + SHADE_R - (i * SHADE_R) / 2;
          ctx.lineTo(hx, y + (i % 2 ? 8 : 17) + Math.sin(time * (angry ? 17 : 6) + i) * (angry ? 4 : 2));
        }
        ctx.closePath();
        ctx.fillStyle = weak ? '#3b3552' : angry ? '#2a0a26' : '#140c28'; ctx.fill();
        ctx.strokeStyle = angry ? '#ff8ac4' : '#c9a6ff'; ctx.lineWidth = 1.5; ctx.stroke();
        for (const side of [-1, 1]) {
          if (weak) shape(ctx, [[x + side * 2.5, y - 4], [x + side * 8, y - 1.5]], null, '#e6dcf5', 1.6); // drooping shut
          else if (!angry) circle(ctx, x + side * 5, y - 3, 2.4, '#f3e8ff');
          else shape(ctx, [[x + side * 9, y - 7], [x + side * 2, y - 2], [x + side * 7, y - 1]], '#ffe08a'); // slitted
        }
        if (angry) { // and its mouth, torn open
          shape(ctx, [[x - 6, y + 4], [x - 3, y + 2], [x, y + 5], [x + 3, y + 2], [x + 6, y + 4], [x, y + 9]], '#ff8ac4');
        }
        if (weak) shape(ctx, [[x - 4, y + 6], [x, y + 4], [x + 4, y + 6]], null, '#e6dcf5', 1.4);
        ctx.restore();
      }
    },

    // `up` is how far the view has risen; far things sink by less.
    back(ctx, camera, time, up = 0) {
      const air = ctx.createLinearGradient(0, 0, 0, H);
      skyColors.forEach((color, i) => air.addColorStop([0, 0.65, 1][i], color));
      ctx.fillStyle = air;
      ctx.fillRect(0, view.top, view.width, view.height);
      put(ctx, sky, (view.width - W) * 0.7, up * 0.08);
      put(ctx, far, -camera * 0.2, up * 0.2);
      put(ctx, mid, -camera * 0.45, up * 0.45);
      for (const [x, height] of lanterns) {
        const y = height + up * 0.45;
        const sx = x - camera * 0.45;
        if (sx < -50 || sx > view.width + 50) continue;
        glow(ctx, sx, y, 46, '255, 180, 90', 0.32 + Math.sin(time * 5 + x) * 0.04);
        ctx.fillStyle = INK;
        ctx.fillRect(sx - 1, y - 34, 2, 24);
        shape(ctx, [[sx - 8, y - 9], [sx + 8, y - 9], [sx + 6, y + 12], [sx - 6, y + 12]], '#f0a45a', INK);
        shape(ctx, [[sx - 11, y - 9], [sx, y - 17], [sx + 11, y - 9]], INK);
      }
      ctx.fillStyle = 'rgba(13, 18, 38, 0.38)'; // haze pushes the scenery back
      ctx.fillRect(0, view.top, view.width, view.height);
      waking.beyond(ctx, camera, up, time);
      const depth = ctx.createLinearGradient(0, 415 + up, 0, H + up);
      depth.addColorStop(0, 'rgba(4, 6, 14, 0)');
      depth.addColorStop(1, 'rgba(4, 6, 14, 0.92)');
      ctx.fillStyle = depth;
      ctx.fillRect(0, 415 + up, view.width, Math.max(0, view.top + view.height - 415 - up));
      put(ctx, ground, -camera, up - headroom);
    },

    frame(ctx, camera, up = 0) {
      if (view.top < 0) ctx.drawImage(roof, -camera * 1.15, 1 - DEEP);
      ctx.drawImage(front, -camera * 1.15, Math.max(0, view.top));
      // Only where the level ends at the screen's edge, or they would float on the stone.
      if (view.top + view.height <= H + 1 && footLeaves > 0) {
        ctx.globalAlpha = footLeaves;
        ctx.drawImage(bushes, -camera * 1.15, Math.max(0, up));
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = ctx.createPattern(grain, 'repeat');
      ctx.fillRect(0, view.top, view.width, view.height);
    },

    // Everything in the level that can change.
    objects(ctx, time) {
      // Spikes: iron thorns with hot tips, so they read as danger.
      for (const [x, y, w, h] of level.hazards) {
        glow(ctx, x + w / 2, y + h / 2, w, '255, 80, 60', 0.6 + 0.2 * Math.sin(time * 5));
        for (let left = x; left < x + w; left += 12) {
          shape(ctx, [[left, y + h], [left + 6, y - 3], [left + 12, y + h]], '#e0525a', '#ffe0d0', 1.5);
          shape(ctx, [[left + 4, y + 3], [left + 6, y - 3], [left + 8, y + 3]], '#fff0e0');
        }
      }

      // Crystals: each sleeps with a small heart of light beating inside. The
      // orb floods it, and the light drains away as its time runs out.
      for (const c of objects.crystals) {
        const on = c.left > 0;
        const full = on ? c.left / CRYSTAL_TIME : 0;
        const aimed = !on && (objects.aimedAt || []).some((p) => Math.hypot(p.x - c.x, p.y - c.y) < CRYSTAL_REACH);
        const t = time + c.x * 0.013; // no two beat together
        const beat = Math.pow(Math.max(0, Math.sin(t * 2.6)), 4) + 0.6 * Math.pow(Math.max(0, Math.sin(t * 2.6 - 0.9)), 4);
        const warn = on && c.left < 1.5 && Math.sin(time * 16) > 0; // about to go out
        const base = c.y + 12;
        // shards: [offset, height, half width, lean], the tall one last
        const shards = [[-15, 19, 5, -7], [14, 22, 5, 7], [-8, 29, 6, -3], [8, 26, 6, 3], [0, 40, 9, 0]];
        const outline = ([dx, tall, wide, lean]) => [
          [c.x + dx - wide, base], [c.x + dx - wide + lean * 0.7, base - tall * 0.7],
          [c.x + dx + lean, base - tall], [c.x + dx + wide + lean * 0.7, base - tall * 0.7], [c.x + dx + wide, base]];

        if (on) glow(ctx, c.x, c.y - 6, 58, '110, 255, 232', (warn ? 0.35 : 0.75) * Math.min(1, 0.35 + full));
        else glow(ctx, c.x, c.y - 6, aimed ? 48 : 30, '110, 255, 232', aimed ? 0.55 : 0.16 + 0.24 * beat);

        for (const shard of shards) {
          const [dx, tall, , lean] = shard, edge = outline(shard);
          shape(ctx, edge, aimed ? '#4f9ca2' : '#2f6670', null);
          ctx.save();
          ctx.beginPath();
          edge.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.clip();
          if (on) { // the light stands in it like water in a glass
            ctx.fillStyle = warn ? '#5fc7b8' : '#b6fff0';
            ctx.fillRect(c.x - 34, base - 42 * full - 2, 68, 42 * full + 2);
          }
          ctx.fillStyle = 'rgba(6, 30, 48, 0.3)'; // the shaded face
          ctx.fillRect(c.x + dx - 14 + lean * 0.5, base - tall - 2, 14, tall + 2);
          ctx.restore();
          shape(ctx, edge, null, INK, 1.5);
          ctx.strokeStyle = on ? '#ffffff' : 'rgba(190, 255, 244, 0.6)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(c.x + dx + lean * 0.3, base - 2);
          ctx.lineTo(c.x + dx + lean, base - tall + 1);
          ctx.stroke();
        }

        if (!on) { // the sleeping heart
          const r = 2.6 + beat * 2.4 + (aimed ? 1.5 : 0);
          glow(ctx, c.x, c.y - 4, r * 4, '190, 255, 244', 0.55 + 0.45 * Math.min(1, beat));
          circle(ctx, c.x, c.y - 4, r, '#eafffb');
        }

        // the rock that holds them
        shape(ctx, [[c.x - 23, base - 2], [c.x - 9, base - 5], [c.x + 10, base - 4], [c.x + 23, base - 1],
          [c.x + 13, base + 9], [c.x + 2, base + 13], [c.x - 12, base + 8]], '#3a3048', INK, 1.5);

        // now and then a glint on a tip
        const spark = (x, y, r) => shape(ctx, [[x, y - r], [x + 1.3, y - 1.3], [x + r, y], [x + 1.3, y + 1.3],
          [x, y + r], [x - 1.3, y + 1.3], [x - r, y], [x - 1.3, y - 1.3]], '#ffffff', null);
        const turn = Math.floor(t / 1.3), glint = Math.sin((t / 1.3 - turn) * Math.PI * 3);
        if (glint > 0 && t / 1.3 - turn < 0.34) {
          const [dx, tall, , lean] = shards[((turn % 5) + 5) % 5];
          spark(c.x + dx + lean, base - tall, 2 + 5 * glint);
        }

        if (on) {
          const since = CRYSTAL_TIME - c.left;
          if (since < 0.55) { // waking: a ring and a burst of sparks
            const k = since / 0.55;
            circle(ctx, c.x, c.y - 8, 14 + k * 62, null, 'rgba(190, 255, 244, ' + (1 - k) + ')', 3 * (1 - k) + 0.5);
            for (let n = 0; n < 9; n++) {
              const a = n * 0.7 + 0.3, far = 18 + k * (42 + (n % 3) * 12);
              spark(c.x + Math.cos(a) * far, c.y - 8 + Math.sin(a) * far, 5 * (1 - k));
            }
          }
          for (let n = 0; n < 4; n++) { // motes rising while it burns
            const rise = (time * 0.6 + n * 0.27) % 1;
            circle(ctx, c.x + Math.sin(n * 2.4 + rise * 4) * 18, base - 18 - rise * 40, 1.8,
              'rgba(200, 255, 244, ' + full * Math.sin(rise * Math.PI) + ')');
          }
        }
      }

      // Book presses: a screw from the ceiling and the iron block it drives.
      for (const p of objects.presses) {
        const [x, y, w, h] = p.body, mid = x + w / 2;
        const shake = p.phase === 'shake' ? Math.sin(time * 70) * 2 : p.warning ? Math.sin(time * 60) * 3 : 0;
        const flash = p.warning && Math.sin(time * 17) > 0; // the alarm, seen
        const ring = 1 - (clock - p.hitAt) / 0.5; // struck the thing that props it
        ctx.fillStyle = '#2a2420'; // the screw
        ctx.fillRect(mid - 9 + shake, -40, 18, y + 40);
        ctx.strokeStyle = '#7a6a55';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let at = y - 8; at > -30; at -= 12) {
          ctx.moveTo(mid - 9 + shake, at);
          ctx.lineTo(mid + 9 + shake, at - 6);
        }
        ctx.stroke();
        shape(ctx, [[x + shake, y], [x + w + shake, y], [x + w + shake, y + h], [x + shake, y + h]], '#4a4550', INK);
        ctx.fillStyle = '#635d6b';
        ctx.fillRect(x + 6 + shake, y + 8, w - 12, h - 34);
        ctx.fillStyle = '#d9a95a'; // brass plate and rivets
        ctx.fillRect(x + shake, y + h - 14, w, 6);
        for (const [dx, dy] of [[9, 12], [w - 9, 12], [9, h - 32], [w - 9, h - 32]]) circle(ctx, x + dx + shake, y + dy, 2.6, '#b9a070', INK, 1);
        ctx.fillStyle = INK; // the face that comes down
        ctx.fillRect(x - 3 + shake, y + h - 7, w + 6, 7);
        // Where it will land, marked on the floor, brighter as it is about to.
        const soon = p.phase === 'shake' || p.phase === 'fall' || flash;
        ctx.fillStyle = soon ? 'rgba(255, 110, 80, 0.8)' : 'rgba(255, 190, 120, 0.25)';
        ctx.fillRect(x, p.floor - 3, w, 3);
        // The cogwheel that drives it: turning as the block moves, and when it
        // is jammed stuck fast, hot and shuddering.
        const cy = Math.max(64, p.floor - p.up - h - 22), turn = p.jammed ? Math.sin(time * 34) * 0.07 : p.show * 0.06;
        const hot = flash ? '#ff3b30' : p.jammed ? '#ff8a4a' : '#8d7c63';
        if (p.jammed) glow(ctx, mid + 24, cy, flash ? 52 : 34, flash ? '255, 50, 40' : '255, 130, 60', 0.6 + 0.25 * Math.sin(time * 9));
        if (flash) glow(ctx, mid, y + h / 2, 70, '255, 50, 40', 0.55);
        ctx.fillStyle = hot;
        for (let n = 0; n < 8; n++) {
          const a = turn + (n / 8) * Math.PI * 2;
          circle(ctx, mid + 24 + Math.cos(a) * 15, cy + Math.sin(a) * 15, 3.6, hot, INK, 1);
        }
        circle(ctx, mid + 24, cy, 13, hot, INK, 2);
        circle(ctx, mid + 24, cy, 4, INK);
        if (p.jammed) { // held up on the Ember Orb's ember, plain to see
          const top = y + h, foot = p.floor - 30, ox = p.propX;
          glow(ctx, ox, (top + foot) / 2, 46, '255, 120, 60', 0.45);
          ctx.lineCap = 'round';
          for (const [off, wide, colour] of [[0, 9, 'rgba(255, 130, 60, 0.45)'], [-9, 3, '#ffb070'], [9, 3, '#ffb070']]) {
            ctx.strokeStyle = colour;
            ctx.lineWidth = wide;
            ctx.beginPath();
            ctx.moveTo(ox + off * 0.3, foot);
            for (let n = 1; n <= 5; n++) {
              ctx.lineTo(ox + off + Math.sin(time * 17 + n * 2.3 + off) * 4, foot + ((top - foot) * n) / 5);
            }
            ctx.stroke();
          }
          ctx.lineCap = 'butt';
          ctx.fillStyle = '#ffd9a0';
          ctx.fillRect(ox - 20, top - 1, 40, 4);
          for (let n = 0; n < 5; n++) { // sparks spat from where they meet
            const k = (time * 1.6 + n * 0.21) % 1, side = n % 2 ? 1 : -1;
            circle(ctx, ox + side * (8 + k * 34), top + 4 + k * k * 36, 2.2 * (1 - k) + 0.3, '#ffe9a8');
          }
        }
        if (ring > 0) {
          glow(ctx, mid, p.floor - 34, 20 + 40 * (1 - ring), '255, 214, 130', 0.9 * ring);
          for (let n = 0; n < 6; n++) circle(ctx, mid + Math.cos(n * 1.05) * 40 * (1 - ring), p.floor - 34 + Math.sin(n * 1.05) * 22 * (1 - ring), 2.5 * ring, '#ffe9a8');
        }
      }

      // Springs: a red plate on a coil.
      for (const [x, y, w] of level.springs) {
        // Trodden on, the coil flings its plate up, and shivers back to rest.
        const since = time - (objects.launched[x] ?? -9), mid = x + w / 2;
        const out = since >= 0 && since < 1 ? Math.exp(-since * 4.5) * Math.cos(since * 26) : 0;
        const up = out > 0 ? out * 30 : out * 6, top = y - up;
        if (since >= 0 && since < 0.5) { // the blast of it
          const k = since / 0.5, left = 1 - k;
          glow(ctx, mid, y - 8, 30 + 50 * k, '255, 190, 120', 0.8 * left);
          ctx.strokeStyle = `rgba(255, 226, 170, ${left})`;
          for (let n = 0; n < 2; n++) { // rings off the floor
            ctx.lineWidth = 3 * left + 0.5;
            ctx.beginPath();
            ctx.ellipse(mid, y, w * (0.45 + k * (0.9 + n * 0.5)), 5 + 9 * k, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          for (let n = 0; n < 7; n++) { // air rushing after whoever it threw
            const sx = x + 4 + (n * (w - 8)) / 6, high = 20 + (n % 3) * 16;
            ctx.lineWidth = 2.5 * left + 0.3;
            ctx.beginPath();
            ctx.moveTo(sx, y - 12 - k * 90);
            ctx.lineTo(sx, y - 12 - k * 90 - high * left);
            ctx.stroke();
          }
          for (let n = 0; n < 10; n++) { // and grit thrown sideways
            const side = n % 2 ? 1 : -1, far = (w / 2 + (n % 5) * 9) * (0.3 + k);
            circle(ctx, mid + side * far, y - 3 - Math.sin(k * Math.PI) * (6 + (n % 4) * 5), 3 * left + 0.4, '#d9c2ae');
          }
        }
        ctx.strokeStyle = '#cfd6e6';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let n = 0; n <= 6; n++) ctx.lineTo(mid + (n % 2 ? 14 : -14), y + 8 - n * (1.4 + up / 6));
        ctx.stroke();
        shape(ctx, [[x, top], [x + w, top], [x + w - 4, top - 6], [x + 4, top - 6]], since < 0.2 && since >= 0 ? '#ff8a5c' : '#d8563c', INK);
        ctx.fillStyle = '#ffd27a';
        ctx.fillRect(x + 8, top - 5, w - 16, 2);
      }
      // Still flying from a spring: the air streams off the hero's heels.
      if (player.sprung && player.vy < -120 && !player.dead) {
        const feet = player.y + player.h, fast = Math.min(1, -player.vy / 800);
        ctx.strokeStyle = `rgba(255, 232, 190, ${0.75 * fast})`;
        ctx.lineWidth = 2;
        for (let n = 0; n < 4; n++) {
          const sx = player.x + 3 + (n * (player.w - 6)) / 3, lag = 6 + ((time * 240 + n * 23) % 22);
          ctx.beginPath();
          ctx.moveTo(sx, feet + lag);
          ctx.lineTo(sx, feet + lag + 34 * fast);
          ctx.stroke();
        }
      }

      // Ice: a thick slab of bright glass, unlike the dull snow beside it, with
      // frozen drips, a sliding shine and glints. The golden light melts it
      // down to a wet film that drips and steams.
      level.ice.forEach(([x, y, w], n) => {
        const strip = (objects.meltOf === level.ice && objects.melt[n]) || [];
        const meltAt = (px) => { // smooth between one sliver and the next
          const at = Math.max(0, Math.min(strip.length - 1, (px - x) / 12 - 0.5));
          const i = Math.floor(at), a = strip[i] || 0, b = strip[i + 1] === undefined ? a : strip[i + 1];
          return a + (b - a) * (at - i);
        };
        const top = (px) => y - 3 + meltAt(px) * 3;
        const under = (px) => y + 13 - meltAt(px) * 10;
        const slab = () => {
          ctx.beginPath();
          for (let px = x; px < x + w; px += 6) ctx.lineTo(px, top(px));
          ctx.lineTo(x + w, top(x + w));
          ctx.lineTo(x + w, under(x + w));
          for (let px = x + w - 10; px > x + 6; px -= 22) { // drips
            const long = (6 + ((px * 7) % 11)) * (1 - meltAt(px));
            ctx.lineTo(px, under(px));
            ctx.lineTo(px - 5, under(px - 5) + long);
            ctx.lineTo(px - 10, under(px - 10));
          }
          ctx.lineTo(x, under(x));
          ctx.closePath();
        };
        const glass = ctx.createLinearGradient(0, y - 3, 0, y + 24);
        glass.addColorStop(0, '#e9ffff');
        glass.addColorStop(0.22, '#63e6ff');
        glass.addColorStop(1, '#1673c8');
        glow(ctx, x + w / 2, y + 4, 26, '90, 220, 255', 0.25);
        slab();
        ctx.fillStyle = glass;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.save();
        slab();
        ctx.clip();
        for (let px = x + 8; px < x + w; px += 46) { // streaks in the glass
          shape(ctx, [[px, y + 13], [px + 11, y - 3], [px + 18, y - 3], [px + 7, y + 13]], 'rgba(255, 255, 255, 0.45)');
        }
        const shine = x + ((time * 140 + x) % (w + 120)) - 60; // a gleam running along it
        shape(ctx, [[shine, y + 16], [shine + 16, y - 4], [shine + 34, y - 4], [shine + 18, y + 16]], 'rgba(255, 255, 255, 0.7)');
        for (let px = x; px < x + w; px += 6) { // the water takes the gold
          const m = meltAt(px + 3);
          if (m <= 0) continue;
          ctx.fillStyle = 'rgba(255, 184, 76, ' + m * 0.8 + ')';
          ctx.fillRect(px, y - 4, 6, 30);
        }
        ctx.restore();
        for (let px = x; px < x + w; px += 6) { // the bright edge, frost or water
          const m = meltAt(px + 3);
          ctx.fillStyle = m < 0.5 ? '#ffffff' : 'rgba(255, 236, 170, ' + (0.55 + 0.35 * Math.sin(time * 5 + px * 0.21)) + ')';
          ctx.fillRect(px, top(px + 3), Math.min(6, x + w - px), 2);
        }
        for (let px = x + 24; px < x + w - 12; px += 57) { // four-pointed glints
          const r = 6 * Math.max(0, Math.sin(time * 3 + px)) * (1 - meltAt(px));
          if (r > 1) shape(ctx, [[px, y - 3 - r], [px + 1.5, y - 4.5], [px + r, y - 3], [px + 1.5, y - 1.5], [px, y - 3 + r], [px - 1.5, y - 1.5], [px - r, y - 3], [px - 1.5, y - 4.5]], '#ffffff');
        }
        for (let px = x + 7, k = 0; px < x + w - 4; px += 17, k++) {
          const m = meltAt(px);
          if (m < 0.15) continue;
          // a drop swelling under the edge, then falling
          const fall = (time * (1.1 + (k % 3) * 0.25) + k * 0.37) % 1;
          const dy = under(px) + 2 + fall * fall * 34;
          ctx.fillStyle = 'rgba(170, 232, 255, ' + m * (1 - fall * fall) + ')';
          ctx.beginPath();
          ctx.ellipse(px, dy, 2, 2.4 + fall * 2, 0, 0, Math.PI * 2);
          ctx.fill();
          // and steam curling off the top
          if (k % 2) continue;
          const rise = (time * 0.7 + k * 0.29) % 1;
          ctx.fillStyle = 'rgba(255, 244, 222, ' + m * 0.4 * Math.sin(rise * Math.PI) + ')';
          ctx.beginPath();
          ctx.arc(px + Math.sin(rise * 6 + k) * 4, y - 5 - rise * 30, 2.5 + rise * 5, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Icicles, hanging from a lip of frost; they shiver before they drop.
      for (const i of objects.icicles) {
        ctx.fillStyle = '#dff4ff';
        ctx.fillRect(i.x - 13, i.y - 3, 26, 5);
        if (i.state === 'gone') {
          if (i.t < 0.18) glow(ctx, i.hit.x, i.hit.y, 26 + i.t * 190, '210, 244, 255', 0.9 * (1 - i.t / 0.18));
          if (i.t < 1.4) {
            const fade = Math.min(1, (1.4 - i.t) / 0.5);
            for (const b of i.bits) {
              // it flies until it lands, then lies where it fell
              const drop = Math.max(0, i.floor - 2 - b.y);
              const lands = (-b.vy + Math.sqrt(b.vy * b.vy + 3000 * drop)) / 1500;
              const t = Math.min(i.t, lands);
              const bx = b.x + b.vx * t, by = b.y + b.vy * t + 750 * t * t, a = b.turn + b.spin * t;
              const corner = (turn, far) => [bx + Math.cos(a + turn) * b.size * far, by + Math.sin(a + turn) * b.size * far];
              ctx.globalAlpha = fade;
              shape(ctx, [corner(0, 1.3), corner(2.3, 0.8), corner(4.2, 0.7)], b.size > 5 ? '#bfe6fb' : '#f2fdff', b.size > 5 ? INK : null);
              ctx.globalAlpha = 1;
            }
          }
          continue;
        }
        const shake = i.state === 'crack' ? Math.sin(time * 70) * 2 : 0;
        if (i.state !== 'hang') glow(ctx, i.x, i.top + 30, 30, '180, 230, 255', 0.5);
        shape(ctx, [[i.x - 10 + shake, i.top], [i.x + 10 + shake, i.top], [i.x + shake, i.top + ICICLE_LEN]], '#bfe6fb', INK);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.fillRect(i.x - 4 + shake, i.top + 4, 3, ICICLE_LEN * 0.45);
      }

      // Floats: planks lashed to barrels, riding the water.
      for (const f of objects.floats) {
        const [x, y, w, h] = f.rect;
        for (const at of [0.22, 0.78]) {
          circle(ctx, x + w * at, y + h - 2, 11, '#6b4a34', INK, 1.5);
          circle(ctx, x + w * at, y + h - 2, 4, '#3a2a20');
        }
        shape(ctx, [[x, y], [x + w, y], [x + w - 3, y + 10], [x + 3, y + 10]], '#8a6a48', INK);
        ctx.fillStyle = '#c9a06a';
        ctx.fillRect(x + 2, y + 1, w - 4, 3);
        ctx.fillStyle = INK;
        for (let px = x + 22; px < x + w - 8; px += 22) ctx.fillRect(px, y + 3, 1.5, 7);
      }

      // Water: see-through, with a moving line of foam along the top.
      for (const w of objects.tides) {
        const ripple = (x) => w.surface + Math.sin(x * 0.05 + time * 3) * 2.5;
        ctx.beginPath();
        ctx.moveTo(w.x, level.height + 20);
        for (let x = w.x; x < w.x + w.w; x += 16) ctx.lineTo(x, ripple(x));
        ctx.lineTo(w.x + w.w, ripple(w.x + w.w));
        ctx.lineTo(w.x + w.w, level.height + 20);
        ctx.closePath();
        ctx.fillStyle = 'rgba(46, 150, 170, 0.55)';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(w.x, ripple(w.x));
        for (let x = w.x + 16; x < w.x + w.w; x += 16) ctx.lineTo(x, ripple(x));
        ctx.lineTo(w.x + w.w, ripple(w.x + w.w));
        ctx.strokeStyle = 'rgba(200, 250, 245, 0.75)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Lifts: a brass deck on a rail, with a cog that turns as it travels.
      for (const m of objects.movers) {
        const [x, y, w, h] = m.rect;
        ctx.save();
        ctx.setLineDash([3, 9]);
        ctx.strokeStyle = 'rgba(232, 193, 112, 0.35)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(m.from[0] + w / 2, m.from[1] + h / 2);
        ctx.lineTo(m.to[0] + w / 2, m.to[1] + h / 2);
        ctx.stroke();
        ctx.restore();
        if (m.held) glow(ctx, x + w / 2, y + h / 2, w * 0.7, '255, 226, 150', 0.4);
        const turn = m.t * 3;
        for (let i = 0; i < 8; i++) {
          const a = turn + i * Math.PI / 4;
          circle(ctx, x + w / 2 + Math.cos(a) * 11, y + h + 2 + Math.sin(a) * 11, 3, '#8a6d3b');
        }
        circle(ctx, x + w / 2, y + h + 2, 10, '#a8854a', INK, 1.5);
        circle(ctx, x + w / 2, y + h + 2, 3, INK);
        shape(ctx, [[x, y], [x + w, y], [x + w - 7, y + h], [x + 7, y + h]], '#6b5640', INK);
        ctx.fillStyle = m.held ? '#fff0bd' : '#e8c170';
        ctx.fillRect(x + 2, y + 1, w - 4, 4);
        for (const at of [0.14, 0.86]) circle(ctx, x + w * at, y + 10, 2.2, '#e8c170');
      }

      // Blades: a chain from a gear, and a toothed wheel that cuts.
      for (const b of objects.blades) {
        ctx.save();
        ctx.setLineDash([7, 4]);
        ctx.strokeStyle = '#8d86a0';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.bx, b.by);
        ctx.stroke();
        ctx.restore();
        circle(ctx, b.x, b.y, 9, '#a8854a', INK, 1.5);
        circle(ctx, b.x, b.y, 3, INK);
        // red only for the one that no light will stop
        glow(ctx, b.bx, b.by, b.iron ? 40 : 34, b.iron ? '255, 90, 90' : b.held ? '255, 226, 150' : '150, 190, 255', b.iron ? 0.5 : 0.3);
        const spin = b.t * 7, teeth = [];
        for (let i = 0; i < 20; i++) {
          const a = spin + i * Math.PI / 10, r = i % 2 ? BLADE_R - 7 : BLADE_R + 1;
          teeth.push([b.bx + Math.cos(a) * r, b.by + Math.sin(a) * r]);
        }
        shape(ctx, teeth, b.iron ? '#8a2f34' : b.held ? '#e8d9a8' : '#cfd6e6', INK);
        circle(ctx, b.bx, b.by, 6, '#6b5640', INK, 1.5);
      }

      // Fire: an iron mouth in the floor, sparks to warn, then a pillar of flame.
      for (const f of objects.flames) {
        const mid = f.x + FLAME_W / 2;
        if (f.burning) {
          const high = f.stop ?? f.h; // cut short where it strikes the orb
          glow(ctx, mid, f.y - high * 0.4, Math.max(20, high * 0.55), '255, 130, 50', 0.45);
          [['#d8452c', 1], ['#ff8a35', 0.66], ['#ffe08a', 0.34]].forEach(([colour, k], layerAt) => {
            const half = (FLAME_W / 2 - 3) * (0.35 + 0.65 * k), tall = f.stop ?? f.h * (0.55 + 0.45 * k);
            const sway = Math.sin(time * 13 + f.x + layerAt * 2) * 5;
            ctx.beginPath();
            ctx.moveTo(mid - half, f.y);
            ctx.quadraticCurveTo(mid - half - 3 + sway, f.y - tall * 0.55, mid + sway, f.y - tall);
            ctx.quadraticCurveTo(mid + half + 3 + sway, f.y - tall * 0.55, mid + half, f.y);
            ctx.fillStyle = colour;
            ctx.fill();
          });
        }
        if (f.burning || f.warning) {
          for (let i = 0; i < 5; i++) {
            const up = (time * 1.8 + i * 0.21) % 1;
            circle(ctx, mid + Math.sin(i * 7 + time * 6) * 11, f.y - 4 - up * (f.warning ? 34 : f.stop ?? f.h), 2 * (1 - up) + 0.5, '#ffd08a');
          }
        }
        if (f.warning) glow(ctx, mid, f.y - 6, 30, '255, 150, 60', 0.5 + 0.3 * Math.sin(time * 22));
        shape(ctx, [[f.x - 4, f.y], [f.x, f.y - 7], [f.x + FLAME_W, f.y - 7], [f.x + FLAME_W + 4, f.y]], '#4a3b44', INK);
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = f.burning || f.warning ? '#ffb05a' : '#171014';
          ctx.fillRect(f.x + 4 + i * 8, f.y - 6, 4, 4);
        }
      }

      // Breaking ledges: cracked stone, shaking once stood on.
      for (const c of objects.crumbles) {
        const [x, y, w, h] = c.rect;
        if (c.gone > 0) { // only where it will be again
          ctx.save();
          ctx.setLineDash([5, 6]);
          ctx.strokeStyle = 'rgba(255, 178, 122, 0.3)';
          ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
          if (c.gone > CRUMBLE_GONE - 0.7) { // the pieces falling
            const fall = CRUMBLE_GONE - c.gone;
            for (let i = 0; i < 5; i++) {
              ctx.fillStyle = 'rgba(122, 90, 96, ' + (1 - fall / 0.7) + ')';
              ctx.fillRect(x + 6 + i * 17, y + fall * fall * 380 + (i % 3) * 9, 11, 8);
            }
          }
          ctx.restore();
          continue;
        }
        const shake = c.since === null ? 0 : Math.sin(time * 60) * 2;
        shape(ctx, [[x + shake, y], [x + w + shake, y], [x + w - 6 + shake, y + h], [x + 6 + shake, y + h]], '#7a5a60', INK);
        ctx.fillStyle = c.since === null ? '#ffb27a' : '#ff6a4a';
        ctx.fillRect(x + 2 + shake, y + 1, w - 4, 3);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (const at of [0.25, 0.55, 0.8]) {
          ctx.moveTo(x + w * at + shake, y + 2);
          ctx.lineTo(x + w * at - 6 + shake, y + h * 0.6);
          ctx.lineTo(x + w * at + 2 + shake, y + h - 1);
        }
        ctx.stroke();
      }

      // Hidden platforms: moonlit stone when lit, a faint glint when not.
      for (const p of objects.hidden) {
        const [x, y, w, h] = p.rect;
        if (p.lit) {
          const fading = p.left > 0; // only remembered now: it pales, and blinks before it goes
          const gold = fading || vault.has('lasting'); // golden light makes golden stone
          ctx.save();
          if (fading) {
            unseen(ctx, x, y, w, h, '255, 214, 130', time);
            const blink = p.left < 0.6 && Math.floor(p.left * 10) % 2 ? 0.45 : 1;
            ctx.globalAlpha *= (0.35 + 0.65 * Math.min(1, p.left / AFTERGLOW)) * blink;
          }
          glow(ctx, x + w / 2, y + h / 2, w * 0.7, gold ? '255, 214, 130' : '143, 227, 232', 0.3);
          shape(ctx, [[x, y], [x + w, y], [x + w - 8, y + h], [x + 8, y + h]], gold ? '#a98a4c' : '#4f8f9c', INK);
          ctx.fillStyle = gold ? '#ffe3a3' : '#bff6f6';
          ctx.fillRect(x + 2, y + 1, w - 4, 3);
          ctx.restore();
        } else {
          unseen(ctx, x, y, w, h, '191, 246, 246', time);
        }
      }

      // Shafts of rising air: streaks climbing while the wind blows.
      for (const v of objects.vents()) {
        const [x, y, w, h] = v.rect;
        const on = objects.windOn(v), foot = Math.min(y + h, level.height);
        if (on) {
          const air = ctx.createLinearGradient(0, y, 0, foot);
          air.addColorStop(0, 'rgba(255, 224, 210, 0)');
          air.addColorStop(1, 'rgba(255, 224, 210, 0.22)');
          ctx.fillStyle = air;
          ctx.fillRect(x, y, w, foot - y);
        }
        ctx.fillStyle = on ? 'rgba(255, 240, 230, 0.75)' : 'rgba(255, 240, 230, 0.16)';
        for (let i = 0; i < w / 14; i++) {
          const speed = on ? 180 + (i % 3) * 50 : 12;
          const rise = (time * speed + i * 97) % (foot - y);
          ctx.fillRect(x + 7 + i * 14 + Math.sin(time * 3 + i) * 3, foot - rise, 2, on ? 18 : 6);
        }
        for (let left = x + 6; left < x + w - 6; left += 16) { // grille
          shape(ctx, [[left, foot - 2], [left + 10, foot - 2], [left + 8, foot + 4], [left + 2, foot + 4]], on ? '#ffd2bd' : '#6b5a6a', INK);
        }
      }

      // Chimes and the bridges of sound they hold up.
      for (const c of objects.chimes) {
        const [x, y, w, h] = c.bridge ?? [0, 0, 0, 0]; // some only wake the wind
        const ringing = c.left > 0;
        const fading = ringing && c.left < 1.5 && Math.sin(time * 18) < 0;
        if (c.bridge) {
          const [from, , span] = c.deck; // the part that is there now
          if (c.span < 1) unseen(ctx, x, y, w - span, h, '255, 224, 150', time);
          if (c.span > 0) {
            ctx.save();
            ctx.globalAlpha = fading ? 0.35 : 1;
            glow(ctx, from + span / 2, y + 6, span * 0.55, '255, 214, 130', 0.25);
            ctx.beginPath(); // the planks stay put, and are uncovered or covered
            ctx.rect(from, y - 4, span + 2, h + 8);
            ctx.clip();
            for (let left = x; left < x + w; left += 40) {
              shape(ctx, [[left + 2, y], [left + 38, y], [left + 34, y + h], [left + 6, y + h]], '#e9c46a', INK);
            }
            ctx.restore();
            if (c.span < 1) { // a bright tip where it is growing or drawing back
              glow(ctx, from, y + h / 2, 26, '255, 244, 200', 0.9);
              ctx.fillStyle = '#fff6da';
              ctx.fillRect(from - 1, y - 2, 3, h + 4);
            }
          }
          if (ringing && !c.kept) { // a bridge given back has no time to show
            ctx.fillStyle = '#fff3cf';
            ctx.fillRect(x + (w * (1 - c.left / c.time)) / 2, y + h + 5, (w * c.left) / c.time, 3); // time left
          }
        }
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y - 90);
        ctx.lineTo(c.x, c.y - CHIME_R);
        ctx.stroke();
        const sway = !ringing ? 0 : c.kept ? Math.sin(time * 2.4) * 2 : Math.sin(time * 16) * 4 * (c.left / c.time);
        glow(ctx, c.x, c.y, ringing ? 60 : 30, '255, 214, 130', ringing ? 0.7 : 0.3);
        shape(ctx, [[c.x - 7 + sway, c.y - 18], [c.x + 7 + sway, c.y - 18], [c.x + 15 + sway, c.y + 12], [c.x - 15 + sway, c.y + 12]],
              ringing ? '#ffe9a8' : '#b9924a', INK);
        circle(ctx, c.x + sway * 1.8, c.y + 18, 4, ringing ? '#fff6da' : '#d9b56a', INK);
      }

      for (const door of objects.doors) {
        const s = objects.switches[door.switchIndex];
        const [x, y, w, h] = door.rect;
        const [sx, sy, sw, sh] = s.rect;

        // A carved groove shows which plate works which door.
        ctx.fillStyle = INK;
        ctx.fillRect(sx + sw, sy + sh + 14, x - sx - sw + w / 2, 6);
        ctx.fillStyle = s.pressed ? '#8fe3e8' : '#6b5a46';
        ctx.fillRect(sx + sw, sy + sh + 16, x - sx - sw + w / 2, 2);

        // The door slides up into the pillar, seen only inside its doorway.
        const free = door.fromBehind, lift = door.lift, top = y - lift;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - 3, y, w + 6, h + 3);
        ctx.clip();
        // Green when it will open for you without its plate.
        if (free) glow(ctx, x + w / 2, top + h / 2, 70, '120, 240, 170', 0.35);
        shape(ctx, [[x, top], [x + w, top], [x + w, top + h], [x, top + h]], free ? '#3f8f6d' : '#7d6248', INK, 3);
        ctx.fillStyle = free ? '#9ff0c4' : '#c79a5b';
        ctx.fillRect(x, top + 14, w, 5);
        ctx.fillRect(x, top + h - 9, w, 5);
        rune(ctx, x + w / 2, top + h / 2, 1, free ? '#e4fff0' : '#ffe3a3');
        ctx.restore();

        // Dust thrown out to both sides when it slams.
        const since = time - door.slammedAt;
        if (since < 0.8) {
          const age = since / 0.8, spread = 1 - (1 - age) ** 2;
          for (let i = 0; i < 14; i++) {
            const side = i % 2 ? 1 : -1, reach = 10 + ((i * 17) % 44);
            const px = x + w / 2 + side * (w / 2 + reach * spread);
            const py = y + h - 4 - spread * ((i * 7) % 20);
            circle(ctx, px, py, 3 + (i % 4) + 4 * spread, `rgba(198, 184, 160, ${0.6 * (1 - age)})`);
          }
        }
      }

      for (const s of objects.switches) {
        const [x, y, w, h] = s.rect;
        const i = objects.switches.indexOf(s);
        if (level.lampSeals.includes(i)) continue; // drawn as a lamp (library.js)
        if (level.vents.some((v) => v.plates?.includes(i))) { // wakes a wind, not a door
          windPlate(ctx, s, time);
          continue;
        }
        if (s.pressed) glow(ctx, x + w / 2, y + h, w * 0.8, '143, 227, 232', 0.45);
        const top = s.pressed ? y + h - 3 : y;
        shape(ctx, [[x + 5, top], [x + w - 5, top], [x + w, y + h], [x, y + h]],
              s.pressed ? '#8fe3e8' : s.still ? '#9a7ac8' : '#c79a5b', INK);
        if (s.still && !s.pressed) {
          glow(ctx, x + w / 2, y + 2, 26, '190, 150, 255', 0.5);
          rune(ctx, x + w / 2, y + 22, 0, '#d8c4ff');
        }
      }

      // Memory fragments still to be found: living drops of violet light.
      (level.fragments?.spots ?? []).forEach((spot, i) => {
        if (objects.hasFragment(i) || orb.cargo === i) return; // a carried one goes with the orb
        const { x, y } = objects.fragmentAt(i);
        const cy = y + Math.sin(time * 2 + i * 2) * 3;
        const stir = objects.glint?.i === i ? (time - objects.glint.at) / STIR_TIME : 1;
        if (stir >= 0 && stir < 1) drawStir(ctx, x, cy, stir, time, i);
        else drawDrop(ctx, x, cy, 13, time, i);
      });

    },

    // A checkpoint: a stone light shrine. Cold until touched, then it keeps a
    // flame, tall and bright for the one you will return to.
    lamp(ctx, x, y, active, litAt, time) {
      const cx = x + 12, reached = litAt !== undefined;
      if (active) {
        const beam = ctx.createLinearGradient(0, y - 170, 0, y - 50);
        beam.addColorStop(0, 'rgba(143, 227, 232, 0)');
        beam.addColorStop(1, 'rgba(143, 227, 232, 0.35)');
        ctx.fillStyle = beam;
        ctx.fillRect(cx - 12, y - 170, 24, 120);
        glow(ctx, cx, y - 56, 62, '143, 227, 232', 0.6 + 0.08 * Math.sin(time * 4));
      }
      const stone = reached ? '#8ea9bd' : '#5b6b80';
      shape(ctx, [[cx - 18, y], [cx - 14, y - 8], [cx + 14, y - 8], [cx + 18, y]], stone, INK);       // base
      shape(ctx, [[cx - 6, y - 8], [cx - 4, y - 36], [cx + 4, y - 36], [cx + 6, y - 8]], stone, INK); // pillar
      shape(ctx, [[cx - 17, y - 46], [cx + 17, y - 46], [cx + 9, y - 35], [cx - 9, y - 35]], stone, INK); // bowl
      if (reached) {
        const h = (active ? 30 : 14) + Math.sin(time * 9 + x) * (active ? 3 : 1);
        const w = active ? 11 : 6;
        const flame = (width, height, color) => {
          ctx.beginPath();
          ctx.moveTo(cx, y - 46 - height);
          ctx.quadraticCurveTo(cx + width, y - 46 - height * 0.35, cx, y - 45);
          ctx.quadraticCurveTo(cx - width, y - 46 - height * 0.35, cx, y - 46 - height);
          ctx.fillStyle = color;
          ctx.fill();
        };
        flame(w * 1.5, h, '#5fd0d8');
        flame(w * 0.8, h * 0.6, '#f2ffff');
      } else { // an empty, faintly beckoning ember
        circle(ctx, cx, y - 58, 7, null, `rgba(191, 246, 246, ${0.3 + 0.25 * Math.sin(time * 3)})`, 2);
      }

      const since = reached ? time - litAt : 9;
      if (active && since < 1.8) { // flare and announcement when first touched
        ctx.globalAlpha = Math.max(0, 1 - since / 0.7);
        circle(ctx, cx, y - 56, 12 + since * 90, null, '#d9fbff', 3);
        ctx.globalAlpha = Math.min(1, (1.8 - since) / 0.5);
        ctx.font = '600 17px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = INK;
        ctx.strokeText(t('Checkpoint saved'), cx, y - 100 - since * 14);
        ctx.fillStyle = '#d9fbff';
        ctx.fillText(t('Checkpoint saved'), cx, y - 100 - since * 14);
        ctx.textAlign = 'left';
        ctx.globalAlpha = 1;
      }
    },

    // The hero, feet on the bottom of the collision box. Poses: idle, run,
    // jump (rising), fall and a short squash on landing.
    // Going into a door or out of it (passage.js): the same keeper, seen from
    // behind or from the front.
    paintTurned(ctx, time, front) {
      const step = player.vx ? Math.sin(time * 11) : 0, bob = Math.abs(step) * 1.5;
      const sway = Math.sin(time * 5.5) * (player.vx ? 3 : 0.8);
      ctx.save();
      ctx.translate(player.x + player.w / 2, player.y + player.h);
      ctx.scale(HERO_SCALE, HERO_SCALE);
      ctx.lineJoin = ctx.lineCap = 'round';
      const part = (d, fill, line, width) => {
        const path = new Path2D(d);
        if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
        if (line) { ctx.strokeStyle = line; ctx.lineWidth = width; ctx.stroke(path); }
      };
      for (const [hip, lift] of [[-4.5, Math.max(0, step)], [4.5, Math.max(0, -step)]]) {
        part(`M ${hip} -8 L ${hip} ${-1 - lift * 4}`, null, INK, 5);
        part(`M ${hip - 1.5} ${-1 - lift * 4} L ${hip + 1.5} ${-1 - lift * 4}`, null, INK, 4);
      }
      ctx.translate(0, -bob);
      // The keeper's wick across the back, and the empty lamp on its hook.
      const wick = () => {
        part('M 13 -6 L -15 -52', null, INK, 5);
        part('M 13 -6 L -15 -52', null, '#8a6a42', 2.4);
        part('M -13.5 -49.5 L -17 -55', null, INK, 5.5);
        part('M -13.5 -49.5 L -17 -55', null, '#e8b86a', 2.8);
        const lx = -23 + sway * 0.6, ly = -50;
        const hook = `M -16 -53 Q -23 -59 ${lx} ${ly - 3}`;
        part(hook, null, INK, 3.6);
        part(hook, null, '#e8b86a', 1.8);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(sway * 0.05);
        const glass = 'M -3.4 1 Q -5.6 5.5 -3.4 10 L 3.4 10 Q 5.6 5.5 3.4 1 Z';
        part('M -4.5 -1.5 L 4.5 -1.5 L 3 1 L -3 1 Z', '#e8b86a', INK, 1.2);
        part(glass, '#10162a', INK, 2);
        part(glass, null, '#e8b86a', 0.9);
        part('M -4.5 10 L 4.5 10 L 3.8 12.5 L -3.8 12.5 Z', '#e8b86a', INK, 1.2);
        ctx.restore();
      };
      const arm = (side) => {
        const hx = side * 13, hy = -12 + side * step * 1.5;
        const limb = `M ${side * 6} -22 L ${hx} ${hy}`;
        part(limb, null, INK, 6.5);
        part(limb, null, '#424f80', 3.5);
        circle(ctx, hx, hy + 1, 3.2, '#1a2138', INK, 1.5);
        if (side !== (front ? -1 : 1)) return;
        // The blue thread, on the same wrist whichever way they are seen.
        ctx.shadowColor = 'rgba(150, 215, 255, 0.95)';
        ctx.shadowBlur = 5 * view.scale;
        part(`M ${hx - 3} ${hy - 3.5} L ${hx + 2.5} ${hy - 3}`, null, '#d2f0ff', 2.6);
        part(`M ${hx} ${hy - 3} q 3 2 ${2 + sway * 0.3} 6`, null, '#d2f0ff', 1.6);
        ctx.shadowBlur = 0;
      };
      if (front) { // the wick and cape are behind them
        wick();
        part(`M -10 -25 Q -19 -12 ${-17 + sway} -1 L ${17 + sway} -1 Q 19 -12 10 -25 Z`, '#8c3d24', INK, 2);
      }
      part('M -7 -25 L 7 -25 L 10 -6 L -10 -6 Z', '#34406a', INK, 2);
      for (let i = -6; i <= 6; i += 6) part(`M ${i} -12 L ${i + 2} -10 L ${i} -8 L ${i - 2} -10 Z`, '#e8b86a');
      arm(-1);
      arm(1);
      if (!front) {
        part(`M -9 -27 Q -16 -15 ${-15 + sway} -3 L ${-6 + sway} -6 L ${sway} -2 L ${7 + sway} -6 L ${15 + sway} -3 Q 16 -15 9 -27 Z`, '#b65530', INK, 2);
        part(`M -3 -22 Q -6 -13 ${-6 + sway} -7`, null, '#8c3d24', 1.5);
        part(`M 4 -22 Q 7 -13 ${7 + sway} -7`, null, '#8c3d24', 1.5);
        wick();
      }
      part('M -12 -27 C -18 -36 -15 -53 0 -54 C 15 -53 18 -36 12 -27 Q 0 -20 -12 -27 Z', '#d5703c', INK, 2);
      if (front) {
        ctx.beginPath();
        ctx.ellipse(0, -37, 9.5, 11, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#0a0f1f';
        ctx.fill();
        ctx.strokeStyle = '#e8b86a';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        for (const ex of [-3.6, 3.6]) {
          glow(ctx, ex, -37, 6, '150, 240, 255', 0.55);
          ctx.beginPath();
          ctx.ellipse(ex, -37, 1.8, time % 3.5 < 0.12 ? 1 : 2.6, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#e6fdff';
          ctx.fill();
        }
      } else { // the seam of the hood, and its point hanging
        part(`M 0 -53 Q 2 -40 ${sway * 0.3} -26`, null, '#8c3d24', 1.5);
        part(`M -6 -30 Q 0 -24 6 -30 Q 4 -20 ${sway * 0.4} -13 Q -4 -20 -6 -30 Z`, '#d5703c', INK, 2);
      }
      ctx.restore();
    },

    paintHero(ctx, time) {
      if (passage.view !== 'side') return this.paintTurned(ctx, time, passage.view === 'front');
      const { x, y, w, h, facing, vx, vy, grounded } = player;
      if (grounded && !pose.grounded && pose.vy > 250) pose.landedAt = time;
      pose.grounded = grounded;
      pose.vy = vy;
      const mine = orbs.active(); // whichever orb is in hand
      if (pose.orbState === 'held' && mine.state !== 'held') {
        const speed = Math.hypot(mine.vx, mine.vy) || 1;
        pose.thrownAt = time;
        pose.aimX = mine.vx / speed;
        pose.aimY = mine.vy / speed;
      }
      if (pose.orbState === 'returning' && mine.state === 'held') pose.caughtAt = time;
      pose.orbState = mine.state;
      if (gate.threw && gate.threw !== pose.threw) { // a fragment leaves the same hand
        pose.threw = gate.threw;
        const speed = Math.hypot(gate.threw.vx, gate.threw.vy) || 1;
        pose.thrownAt = time;
        pose.aimX = gate.threw.vx / speed;
        pose.aimY = gate.threw.vy / speed;
      }

      const clamp = (v) => Math.max(0, Math.min(1, v));
      const run = clamp(Math.abs(vx) / config.runSpeed);
      const rise = grounded ? 0 : clamp(-vy / 450);
      const fall = grounded ? 0 : clamp(vy / 500);
      const land = grounded ? clamp(1 - (time - pose.landedAt) / 0.16) : 0;
      const stride = grounded ? Math.sin(time * 13) * run : 0;
      const breathe = grounded ? Math.sin(time * 2.5) * 0.015 * (1 - run) : 0;
      const bob = Math.abs(stride) * 1.5;
      const wave = Math.sin(time * (3.5 + run * 7 + fall * 12)) * (1.5 + run * 2 + fall * 3);
      const mix = (a, b, t) => a + (b - a) * t;

      ctx.save();
      ctx.translate(x + w / 2, y + h);
      // Progress from 0 to 1 while throwing or catching, otherwise 1.
      const thrown = clamp((time - pose.thrownAt) / THROW_TIME);
      const caught = clamp((time - pose.caughtAt) / CATCH_TIME);
      const lunge = Math.sin(Math.PI * thrown);  // lean into the throw
      const recoil = Math.sin(Math.PI * caught);  // rock back on the catch
      ctx.rotate(facing * (0.24 * lunge - 0.18 * recoil));
      ctx.scale(
        facing * HERO_SCALE * (1 - 0.1 * rise - 0.05 * fall + 0.2 * land),
        HERO_SCALE * (1 + 0.13 * rise + 0.06 * fall - 0.2 * land + breathe));
      ctx.lineJoin = ctx.lineCap = 'round';

      // The keeper's wick, unlit, slung across the back.
      const rod = (width, colour, from, to) => {
        ctx.strokeStyle = colour; ctx.lineWidth = width;
        ctx.beginPath(); ctx.moveTo(from[0], from[1] - bob); ctx.lineTo(to[0], to[1] - bob); ctx.stroke();
      };
      rod(5, INK, [9, -5], [-23, -54]);
      rod(2.4, '#8a6a42', [9, -5], [-23, -54]);
      rod(5.5, INK, [-21.5, -51.7], [-25, -57]);
      rod(2.8, '#e8b86a', [-21.5, -51.7], [-25, -57]);

      // His lamp, empty: its flame is the orb. It hangs from a hook at the top
      // of the wick and swings; falling, it lifts clear of the hood.
      const lx = -33 - 5 * fall, ly = -55 - 6 * fall - bob;
      for (const [width, colour] of [[3.6, INK], [1.8, '#e8b86a']]) {
        ctx.strokeStyle = colour; ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(-23.5, -54.5 - bob);
        ctx.quadraticCurveTo(-28 - 3 * fall, -62 - 7 * fall - bob, lx, ly - 3);
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(Math.sin(time * 2.4) * 0.07 + 0.28 * run + 0.12 * stride + 0.35 * fall
        + land * Math.sin(time * 30) * 0.3);
      const part = (d, fill, line, width) => {
        const path = new Path2D(d);
        if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
        ctx.strokeStyle = line; ctx.lineWidth = width; ctx.stroke(path);
      };
      const GLASS = 'M -3.4 1 Q -5.6 5.5 -3.4 10 L 3.4 10 Q 5.6 5.5 3.4 1 Z';
      part('M -3 -1 Q 0 -6 3 -1', null, INK, 1.8);
      part('M -4.5 -1.5 L 4.5 -1.5 L 3 1 L -3 1 Z', '#e8b86a', INK, 1.2);
      part(GLASS, '#10162a', INK, 2);
      part(GLASS, null, '#e8b86a', 0.9);
      part('M 0 1 L 0 10', null, '#e8b86a', 0.8);
      part('M -4.5 10 L 4.5 10 L 3.8 12.5 L -3.8 12.5 Z', '#e8b86a', INK, 1.2);
      ctx.restore();

      // Long cape: the tip hangs when idle, streams back when running,
      // trails below on the way up and billows overhead on the way down.
      let tipX = mix(-20, -38, run), tipY = mix(-1, -13, run);
      tipX = mix(mix(tipX, -20, rise), -27, fall);
      tipY = mix(mix(tipY, 8, rise), -46, fall);
      tipY += wave;
      ctx.beginPath();
      ctx.moveTo(-2, -26);
      ctx.quadraticCurveTo(tipX * 0.75, mix(-23, -34, fall) + wave * 0.5, tipX, tipY);
      ctx.lineTo(tipX * 0.72, tipY * 0.6 - 4);                 // notch in the hem
      ctx.lineTo(tipX * 0.78, mix(tipY * 0.5 + 3, tipY * 0.5 - 2, fall));
      ctx.quadraticCurveTo(tipX * 0.35, -4 + wave * 0.4, 5, -10);
      ctx.closePath();
      ctx.fillStyle = '#b65530'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#8c3d24'; ctx.lineWidth = 1.5; // fold
      ctx.beginPath();
      ctx.moveTo(-4, -21);
      ctx.quadraticCurveTo(tipX * 0.5, mix(-16, -27, fall), tipX * 0.82, tipY * 0.85 - 2);
      ctx.stroke();

      // Legs: stride when running, knees tucked going up, dangling going down.
      const leg = (hipX, footX, footY) => {
        ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(hipX, -8);
        ctx.lineTo(footX, footY);
        ctx.lineTo(footX + 2.5, footY);
        ctx.stroke();
      };
      leg(-4, -4 + stride * 7 - 4 * rise - 2 * fall, -1 - Math.max(0, stride) * 3 - 1 * rise);
      leg(4, 4 - stride * 7 + 3 * rise + 2 * fall, -1 - Math.max(0, -stride) * 3 - 6 * rise - 1 * fall);

      ctx.translate(0, -bob);
      // Tunic with trim along the hem
      ctx.lineWidth = 2;
      shape(ctx, [[-7, -25], [7, -25], [10 + 2 * fall, -6 - 2 * fall], [-10 - 2 * fall, -6 - 2 * fall]], '#34406a', INK);
      for (let i = -6; i <= 6; i += 6) shape(ctx, [[i, -12], [i + 2, -10], [i, -8], [i - 2, -10]], '#e8b86a');

      // Hood: its point droops going up and lifts while falling.
      const pointY = -40 + 7 * rise - 13 * fall + wave * 0.3;
      ctx.beginPath();
      ctx.moveTo(-8, -24);
      ctx.quadraticCurveTo(-15, -30, -13, -37);
      ctx.quadraticCurveTo(-18, -40, -25 - run * 3, pointY);
      ctx.quadraticCurveTo(-14, -43, -11, -46);
      ctx.bezierCurveTo(-4, -57, 16, -54, 15, -37);
      ctx.bezierCurveTo(15, -24, 2, -21, -8, -24);
      ctx.closePath();
      ctx.fillStyle = '#d5703c'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();

      // Dark face with glowing eyes
      ctx.beginPath();
      ctx.ellipse(5.5, -36, 8.5, 11, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#0a0f1f'; ctx.fill();
      ctx.strokeStyle = '#e8b86a'; ctx.lineWidth = 1.2; ctx.stroke(); // hood trim
      const blink = time % 3.5 < 0.12 ? 0.4 : 1;
      const eyeY = -36 - 1.5 * rise + 1.5 * fall;
      const open = blink * (1 + 0.35 * fall - 0.3 * land); // wide falling, squint landing
      for (const ex of [4.5, 10]) {
        glow(ctx, ex, eyeY, 6, '150, 240, 255', 0.55);
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, 1.7, 2.6 * open, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#e6fdff'; ctx.fill();
      }

      // Arm: holds the orb, or swings free once it is thrown.
      const held = orbs.active().state === 'held' && !player.emptyHanded;
      let handX = held ? 16 : 8 + stride * 5 - 14 * rise + 4 * fall;
      let handY = held ? -12 : -13 - 4 * rise - 17 * fall;
      if (thrown < 1) {
        // Follow-through: the arm sweeps down past the direction of the throw.
        const angle = Math.atan2(pose.aimY, pose.aimX * facing) - 0.7 + 1.5 * (1 - (1 - thrown) ** 3);
        handX = 1 + Math.cos(angle) * 19;
        handY = -21 + Math.sin(angle) * 19;
        ctx.strokeStyle = `rgba(217, 251, 255, ${0.7 * (1 - thrown)})`; // swipe trail
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(1, -21, 21, angle - 1.1 * (1 - thrown), angle);
        ctx.stroke();
      }
      ctx.strokeStyle = INK; ctx.lineWidth = 6.5;
      ctx.beginPath(); ctx.moveTo(1, -21); ctx.lineTo(handX - 2, handY - 1); ctx.stroke();
      ctx.strokeStyle = '#424f80'; ctx.lineWidth = 3.5;
      ctx.stroke();
      circle(ctx, handX, handY, 3.2, '#1a2138', INK, 1.5);
      // A pale blue thread round the wrist, with one loose end.
      const reach = Math.hypot(handX - 1, handY + 21) || 1;
      const ux = (handX - 1) / reach, uy = (handY + 21) / reach;
      const wx = handX - ux * 4.6, wy = handY - uy * 4.6;
      // Bright enough to be matched with the one tied round the chime in Level 4.
      ctx.strokeStyle = '#d2f0ff'; ctx.lineWidth = 2.9;
      ctx.shadowColor = 'rgba(150, 215, 255, 0.95)';
      ctx.shadowBlur = 5 * view.scale;
      ctx.beginPath();
      ctx.moveTo(wx + uy * 2.4, wy - ux * 2.4);
      ctx.lineTo(wx - uy * 2.4, wy + ux * 2.4);
      ctx.stroke();
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(wx, wy + 1);
      ctx.quadraticCurveTo(wx - 2.5 - run * 2, wy + 2.5, wx - 2 - run * 3, wy + 5.5 - 2 * fall + wave * 0.25);
      ctx.stroke();
      ctx.shadowBlur = 0;
      if (held && caught < 1) { // ring of light as the orb lands in the hand
        circle(ctx, handX + 6, handY, 6 + 14 * caught, null, `rgba(217, 251, 255, ${1 - caught})`, 2);
      }
      ctx.restore();
    },

    // The hero drawn large, on finer canvases of their own, so it stays crisp.
    portrait(ctx, time, fine) {
      if (!large || large.fine !== fine) {
        large = { fine, body: layer(200, 200, () => {}, fine), outline: layer(200, 200, () => {}, fine) };
      }
      const usual = [body, outline];
      ({ body, outline } = large);
      this.hero(ctx, time);
      [body, outline] = usual;
    },

    hero(ctx, time) {
      const feetX = player.x + player.w / 2, feetY = player.y + player.h;
      const g = body.getContext('2d');
      g.clearRect(0, 0, body.w, body.h);
      g.save();
      g.translate(100 - feetX, 140 - feetY);
      this.paintHero(g, time);
      g.restore();

      const o = outline.getContext('2d');
      o.clearRect(0, 0, outline.w, outline.h);
      put(o, body, 0, 0);
      o.globalCompositeOperation = 'source-in';
      o.fillStyle = '#f4ecd8';
      o.fillRect(0, 0, outline.w, outline.h);
      o.globalCompositeOperation = 'source-over';

      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        put(ctx, outline, feetX - 100 + Math.cos(a) * 1.6, feetY - 140 + Math.sin(a) * 1.6);
      }
      put(ctx, body, feetX - 100, feetY - 140);
    },

    orb(ctx, x, y, r, time) {
      circle(ctx, x, y, r, orbColour('body'), orbColour('rim'));
      circle(ctx, x - r * 0.2, y - r * 0.2, r * 0.6, orbColour('shine'));
      // Drifting motes, until it has powers: then the circling lights count them.
      for (let i = 0; i < (vault.brightened() ? 0 : 5); i++) {
        const a = time * (0.5 + i * 0.13) + i * 2;
        const d = r + 10 + Math.sin(time * 1.7 + i) * 6;
        circle(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, 1.5, orbColour('mote', 0.8));
      }
    },
  };
})();

// The golden light flashing where a creature has just butted it. Canvas only,
// for turtles are drawn from another file.
function drawRebuff(g, c, x, y, time) {
  const k = (time - (c.bumped ?? -9)) / 0.3;
  if (!(k >= 0 && k < 1)) return;
  const r = 16 + 20 * k;
  const halo = g.createRadialGradient(x, y, 0, x, y, r);
  halo.addColorStop(0, `rgba(255, 214, 120, ${0.9 * (1 - k)})`);
  halo.addColorStop(1, 'rgba(255, 214, 120, 0)');
  g.fillStyle = halo;
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.fillStyle = '#ffe9a8';
  for (let n = 0; n < 6; n++) {
    const turn = (n / 6) * Math.PI * 2, far = 6 + 22 * k;
    g.beginPath();
    g.arc(x + Math.cos(turn) * far, y + Math.sin(turn) * far, 2.4 * (1 - k) + 0.3, 0, Math.PI * 2);
    g.fill();
  }
}
