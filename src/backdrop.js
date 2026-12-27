// The living picture behind the main menu: a moonlit ruin, and the hero at the
// edge of it with the orb in hand. The still parts are painted once for each
// window size; only what moves is drawn again every frame.
(() => {
  const screen = document.getElementById('menu');
  const canvas = document.getElementById('menu-canvas');
  const c = canvas.getContext('2d');
  const TAU = Math.PI * 2;
  const noise = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  let W = 0, H = 0, dpr = 1, still = null, at = null;

  function glow(g, x, y, r, rgb, alpha) {
    const fill = g.createRadialGradient(x, y, 0, x, y, r);
    fill.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    fill.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = fill;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function disc(g, x, y, r, fill) {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }

  let lamps = []; // flames that flicker: [x, y, size]

  // A pointed window, dark or with a light still burning behind it.
  function pane(g, x, y, w, h, lit, shade) {
    const shape = () => {
      g.beginPath();
      g.moveTo(x, y + h);
      g.lineTo(x, y + w * 0.6);
      g.quadraticCurveTo(x, y, x + w / 2, y - w * 0.15);
      g.quadraticCurveTo(x + w, y, x + w, y + w * 0.6);
      g.lineTo(x + w, y + h);
      g.closePath();
    };
    if (lit) glow(g, x + w / 2, y + h / 2, h * 1.6, '255, 190, 110', 0.2);
    shape();
    g.fillStyle = lit ? 'rgba(255, 205, 130, 0.72)' : shade;
    g.fill();
    g.strokeStyle = 'rgba(150, 190, 225, 0.14)';
    g.lineWidth = 1.5;
    g.stroke();
    if (lit) { // the bars across it
      g.strokeStyle = 'rgba(30, 20, 30, 0.6)';
      g.beginPath();
      g.moveTo(x + w / 2, y);
      g.lineTo(x + w / 2, y + h);
      g.moveTo(x, y + h * 0.55);
      g.lineTo(x + w, y + h * 0.55);
      g.stroke();
    }
  }

  // One old tower: courses of stone, ledges, windows and whatever roof it has left.
  function tower(g, x, base, w, h, tone, n) {
    const [face, side, line, rim] = tone, top = base - h;
    g.fillStyle = face;
    g.fillRect(x, top, w, H - top);
    g.fillStyle = side; // the side turned from the moon
    g.fillRect(x + w * 0.68, top, w * 0.32, H - top);
    g.fillStyle = rim; // and the one it catches
    g.fillRect(x, top, 2, H - top);

    const roof = Math.floor(noise(n + 2) * 4);
    g.fillStyle = face;
    g.beginPath();
    if (roof === 0) { // a steep spire with a finial
      g.moveTo(x - w * 0.08, top);
      g.lineTo(x + w * 0.5, top - w * 1.25);
      g.lineTo(x + w * 1.08, top);
      g.fill();
      g.fillRect(x + w * 0.485, top - w * 1.5, w * 0.03, w * 0.3);
      disc(g, x + w * 0.5, top - w * 1.52, w * 0.05, rim);
    } else if (roof === 1) { // a dome with a bite out of it
      g.moveTo(x, top);
      g.bezierCurveTo(x, top - w * 0.75, x + w * 0.45, top - w * 0.8, x + w * 0.55, top - w * 0.58);
      g.lineTo(x + w * 0.66, top - w * 0.34);
      g.lineTo(x + w * 0.8, top - w * 0.44);
      g.quadraticCurveTo(x + w, top - w * 0.3, x + w, top);
      g.fill();
    } else if (roof === 2) { // battlements, some fallen
      for (let i = 0; i < 4; i++) {
        if (noise(n + i * 3) < 0.25) continue;
        g.fillRect(x + (w / 4) * i + 1, top - w * 0.16, w * 0.15, w * 0.17);
      }
    } else { // snapped off
      g.moveTo(x, top);
      g.lineTo(x + w * 0.15, top - w * 0.35);
      g.lineTo(x + w * 0.3, top - w * 0.18);
      g.lineTo(x + w * 0.52, top - w * 0.46);
      g.lineTo(x + w * 0.64, top - w * 0.08);
      g.lineTo(x + w * 0.85, top - w * 0.2);
      g.lineTo(x + w, top);
      g.fill();
    }

    g.strokeStyle = line; // the joints of the stone
    g.lineWidth = 1;
    g.beginPath();
    const course = Math.max(9, w * 0.17);
    for (let y = top + course, row = 0; y < H; y += course, row++) {
      g.moveTo(x, y);
      g.lineTo(x + w, y);
      for (let px = x + (row % 2 ? w * 0.18 : w * 0.38); px < x + w; px += w * 0.4) {
        g.moveTo(px, y - course);
        g.lineTo(px, y);
      }
    }
    g.stroke();

    const floor = w * 0.95, ww = w * 0.2;
    for (let y = top + w * 0.3, k = 0; y < base - floor * 0.4; y += floor, k++) {
      g.fillStyle = side; // a ledge between the storeys
      g.fillRect(x - w * 0.05, y + floor * 0.72, w * 1.1, Math.max(3, w * 0.07));
      g.fillStyle = rim;
      g.fillRect(x - w * 0.05, y + floor * 0.72, w * 1.1, 1.5);
      for (const [j, at] of [0.18, 0.56].entries()) {
        const lit = noise(n * 7 + k * 3 + j) > 0.86;
        pane(g, x + w * at, y, ww, w * 0.42, lit, line);
      }
    }
  }

  function row(g, base, tall, tone, seed, gap) {
    const u = Math.min(W, H * 1.8) / 100;
    for (let x = -u * 2, i = seed; x < W; i++) {
      const w = u * (4.5 + noise(i) * 5);
      tower(g, x, base, w, H * tall * (0.3 + noise(i + 9) * 0.7), tone, i);
      x += w + u * (gap + noise(i + 1) * gap * 2);
    }
  }

  // A long bridge on many arches, broken in one place.
  function bridge(g, y, colour, rim) {
    const span = Math.min(W, H * 1.8) / 11;
    for (let x = -span * 0.3, i = 0; x < W; x += span, i++) {
      if (i === 7) continue; // the fallen one
      g.fillStyle = colour;
      g.beginPath();
      g.moveTo(x, H);
      g.lineTo(x, y);
      g.lineTo(x + span, y);
      g.lineTo(x + span, H);
      g.lineTo(x + span * 0.86, H);
      g.lineTo(x + span * 0.86, y + span * 0.62);
      g.arc(x + span * 0.5, y + span * 0.62, span * 0.36, 0, Math.PI, true);
      g.lineTo(x + span * 0.14, H);
      g.fill();
      g.fillStyle = rim;
      g.fillRect(x, y, span, 2);
      g.fillStyle = colour;
      for (let p = 0.1; p < 1; p += 0.2) g.fillRect(x + span * p, y - span * 0.1, span * 0.05, span * 0.1);
      g.fillRect(x, y - span * 0.13, span, span * 0.035);
    }
  }

  // A vine that hangs from (x, y), leaf by leaf.
  function vine(g, x, y, length, n) {
    g.strokeStyle = '#2f5a4c';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, y);
    const bend = (noise(n) - 0.5) * length * 0.5;
    g.quadraticCurveTo(x + bend, y + length * 0.5, x + bend * 0.4, y + length);
    g.stroke();
    for (let i = 1; i < length / 9; i++) {
      const p = (i * 9) / length, px = x + 2 * (1 - p) * p * bend + p * p * bend * 0.4, py = y + length * p;
      g.fillStyle = noise(n + i) > 0.5 ? '#3f7560' : '#5c9a74';
      g.beginPath();
      g.ellipse(px + (i % 2 ? 4 : -4), py, 4.5, 2.2, i % 2 ? 0.6 : -0.6, 0, TAU);
      g.fill();
    }
  }

  // A great broken arch standing round the moon, stone by stone.
  function arch(g, x, y, r, floor) {
    const inner = r * 0.87, outer = r * 1.13;
    const stone = (from, to, n) => {
      g.beginPath();
      g.arc(x, y, outer, from * Math.PI, to * Math.PI);
      g.arc(x, y, inner, to * Math.PI, from * Math.PI, true);
      g.closePath();
      g.fillStyle = ['#22355a', '#1d2f50', '#263b62'][n % 3];
      g.fill();
      g.strokeStyle = '#0b1227';
      g.lineWidth = 2.5;
      g.stroke();
    };
    let n = 0;
    for (let a = 1; a < 1.77; a += 0.11) stone(a, Math.min(1.78, a + 0.11), n++);
    stone(1.83, 1.87, 1); // a stone that has not quite fallen yet
    for (const [side, start] of [[-1, y], [1, y + r * 0.95]]) {
      const left = side < 0 ? x - outer : x + inner, wide = outer - inner;
      const course = wide * 0.62;
      for (let py = start, i = 0; py < floor; py += course, i++) {
        g.fillStyle = ['#22355a', '#1d2f50', '#263b62'][(i + side + 3) % 3];
        g.fillRect(left, py, wide, course);
        g.strokeStyle = '#0b1227';
        g.lineWidth = 2.5;
        g.strokeRect(left, py, wide, course);
        g.beginPath(); // a joint across every other stone
        g.moveTo(left + wide * (i % 2 ? 0.35 : 0.65), py);
        g.lineTo(left + wide * (i % 2 ? 0.35 : 0.65), py + course);
        g.stroke();
      }
      if (side > 0) { // the other side has lost its head
        g.fillStyle = '#22355a';
        g.beginPath();
        g.moveTo(left, start + 1);
        g.lineTo(left + wide * 0.2, start - wide * 0.5);
        g.lineTo(left + wide * 0.55, start - wide * 0.15);
        g.lineTo(left + wide * 0.8, start - wide * 0.35);
        g.lineTo(left + wide, start + 1);
        g.fill();
        g.stroke();
        vine(g, left + wide * 0.3, start, r * 0.3, 33);
        continue;
      }
      g.fillStyle = '#2c4470'; // the capital the arch springs from
      g.fillRect(left - wide * 0.18, start - 4, wide * 1.36, wide * 0.26);
      g.fillStyle = 'rgba(170, 210, 240, 0.25)';
      g.fillRect(left - wide * 0.18, start - 4, wide * 1.36, 2);
    }
    g.strokeStyle = 'rgba(170, 215, 245, 0.3)'; // moonlight along its inside
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x - inner, floor);
    g.lineTo(x - inner, y);
    g.arc(x, y, inner, Math.PI, Math.PI * 1.77);
    g.stroke();
    g.strokeStyle = 'rgba(150, 230, 240, 0.55)'; // old carvings, still faintly lit
    g.lineWidth = 2;
    g.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (1.055 + i * 0.13);
      g.save();
      g.translate(x + Math.cos(a) * r, y + Math.sin(a) * r);
      g.rotate(a + Math.PI / 2);
      const k = r * 0.045;
      g.beginPath();
      g.moveTo(0, -k);
      g.lineTo(0, k);
      g.moveTo(0, -k + (i % 3) * k * 0.5);
      g.lineTo(i % 2 ? k * 0.7 : -k * 0.7, 0);
      if (i % 4 > 1) {
        g.moveTo(0, k * 0.2);
        g.lineTo(i % 2 ? -k * 0.7 : k * 0.7, k * 0.8);
      }
      g.stroke();
      g.restore();
    }
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (1.12 + i * 0.075 + noise(i) * 0.03);
      vine(g, x + Math.cos(a) * inner, y + Math.sin(a) * inner, r * (0.12 + noise(i + 4) * 0.3), i);
    }
    const hx = x + Math.cos(Math.PI * 1.7) * inner, hy = y + Math.sin(Math.PI * 1.7) * inner;
    g.strokeStyle = '#0b1227';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(hx, hy);
    g.lineTo(hx, hy + r * 0.4);
    g.stroke();
    lamps.push([hx, hy + r * 0.46, r * 0.06]); // a lantern left hanging
  }

  // Columns that have fallen, and their stumps, along the foot of the picture.
  function rubble(g) {
    const u = Math.min(W, H * 1.8) / 100;
    for (let i = 0; i < 12; i++) {
      const x = noise(i + 61) * W, w = u * (2 + noise(i + 3) * 2), h = H * (0.03 + noise(i + 8) * 0.11);
      g.fillStyle = '#0a1126';
      g.fillRect(x, H - h, w, h);
      g.fillRect(x - w * 0.18, H - h, w * 1.36, w * 0.2);
      g.fillStyle = 'rgba(150, 195, 230, 0.16)';
      g.fillRect(x - w * 0.18, H - h, w * 1.36, 1.5);
      g.strokeStyle = '#050916';
      g.lineWidth = 1.5;
      g.beginPath();
      for (let p = 0.25; p < 1; p += 0.25) {
        g.moveTo(x + w * p, H - h + w * 0.2);
        g.lineTo(x + w * p, H);
      }
      g.stroke();
    }
  }

  // The rock the hero stands on, coming in from the left.
  function ledge(g, edge, top) {
    const rock = g.createLinearGradient(0, top, 0, H);
    rock.addColorStop(0, '#3a557a');
    rock.addColorStop(0.35, '#25385a');
    rock.addColorStop(1, '#0a0f20');
    g.fillStyle = rock;
    g.beginPath();
    g.moveTo(0, top);
    g.lineTo(edge, top);
    g.lineTo(edge - 8, top + (H - top) * 0.3);
    g.lineTo(edge - 34, top + (H - top) * 0.45);
    g.lineTo(edge - 26, H);
    g.lineTo(0, H);
    g.fill();
    g.strokeStyle = '#0b1022'; // a dark edge, to lift it off the towers
    g.lineWidth = 4;
    g.lineJoin = 'round';
    g.stroke();
    g.strokeStyle = 'rgba(8, 12, 26, 0.7)';
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 1; i < 6; i++) {
      const x = (edge / 6) * i + noise(i) * 20;
      g.moveTo(x, top + 8);
      g.lineTo(x - 6 + noise(i + 2) * 12, top + 24 + noise(i + 5) * 40);
    }
    g.stroke();
    g.fillStyle = 'rgba(150, 195, 235, 0.09)'; // faces of the rock that catch the moon
    for (let i = 0; i < 9; i++) {
      const x = noise(i + 31) * (edge - 50), y = top + 16 + noise(i + 17) * (H - top) * 0.7;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 20 + noise(i) * 30, y - 6);
      g.lineTo(x + 26 + noise(i + 2) * 20, y + 12 + noise(i + 4) * 16);
      g.fill();
    }
    for (let i = 0; i < 4; i++) vine(g, edge - 6 - i * 17 - noise(i) * 9, top + 5, 24 + noise(i + 12) * 56, i + 20);
    g.fillStyle = '#4f8a6a'; // moss
    g.beginPath();
    g.roundRect(-10, top - 4, edge + 13, 10, 5);
    g.fill();
    g.strokeStyle = '#c9efae';
    g.lineWidth = 2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, top - 3);
    g.lineTo(edge - 2, top - 3);
    for (let i = 0; i < edge / 26; i++) {
      const x = i * 26 + noise(i) * 14;
      g.moveTo(x, top - 4);
      g.lineTo(x - 3, top - 9 - noise(i + 1) * 4);
      g.moveTo(x, top - 4);
      g.lineTo(x + 3, top - 8);
    }
    g.stroke();
  }

  function paint() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const wide = W / H >= 1.1; // the menu stands to the right of the hero
    const scale = Math.max(1.1, Math.min(2.1, H / 290, W / 450));
    at = {
      scale,
      x: W * (wide ? 0.2 : 0.14),
      floor: H * (wide ? 0.76 : 0.9),
      moonX: W * (wide ? 0.23 : 0.5),
      moonY: H * 0.4,
      r: Math.min(W * 0.17, H * 0.27),
    };

    still = document.createElement('canvas');
    still.width = canvas.width;
    still.height = canvas.height;
    const g = still.getContext('2d');
    g.scale(dpr, dpr);
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#080c1f');
    sky.addColorStop(0.55, '#16294a');
    sky.addColorStop(0.8, '#254a5e');
    sky.addColorStop(1, '#0b1224');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    lamps = [];
    glow(g, at.moonX, at.moonY, at.r * 2.4, '150, 200, 235', 0.3);
    disc(g, at.moonX, at.moonY, at.r * 0.5, '#cfe6ee');
    for (const [dx, dy, r] of [[-0.16, -0.1, 0.1], [0.14, 0.06, 0.14], [-0.06, 0.2, 0.07]]) {
      disc(g, at.moonX + dx * at.r, at.moonY + dy * at.r, r * at.r, 'rgba(110, 150, 180, 0.28)');
    }
    for (let i = 0; i < 5; i++) { // thin cloud across the sky and the moon
      g.save();
      g.translate(at.moonX + (noise(i + 2) - 0.35) * W * 0.7, at.moonY + (noise(i + 6) - 0.5) * at.r * 1.3);
      g.scale(7, 0.45);
      glow(g, 0, 0, at.r * (0.22 + noise(i) * 0.2), '120, 160, 200', 0.16);
      g.restore();
    }
    // Farthest first, each row darker and clearer than the one behind it.
    row(g, H * 0.66, 0.24, ['#203a5c', '#1c3454', 'rgba(12, 26, 50, 0.45)', 'rgba(160, 200, 235, 0.14)'], 3, 0.7);
    bridge(g, H * 0.67, '#1b3050', 'rgba(160, 200, 235, 0.2)');
    row(g, H * 0.83, 0.25, ['#16274a', '#111f3d', 'rgba(6, 12, 30, 0.6)', 'rgba(150, 190, 230, 0.2)'], 41, 2.2);
    arch(g, at.moonX, at.moonY, at.r, H);
    row(g, H * 0.99, 0.15, ['#0d1730', '#091126', 'rgba(3, 7, 20, 0.7)', 'rgba(140, 180, 220, 0.16)'], 77, 3.4);
    rubble(g);
    if (W / H >= 1.1) { // a hush behind the choices, so they read clearly
      g.save();
      g.translate(W * 0.74, H * 0.52);
      g.scale(1.25, 1);
      glow(g, 0, 0, H * 0.42, '7, 11, 28', 0.82);
      g.restore();
    }
    ledge(g, at.x + 34 * scale, at.floor);
    const hush = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.max(W, H) * 0.75);
    hush.addColorStop(0, 'rgba(4, 6, 16, 0)');
    hush.addColorStop(1, 'rgba(4, 6, 16, 0.6)');
    g.fillStyle = hush;
    g.fillRect(0, 0, W, H);
  }

  function frame(ms) {
    requestAnimationFrame(frame);
    if (screen.hidden || !screen.classList.contains('scenic')) return;
    if (W !== window.innerWidth || H !== window.innerHeight) paint();
    const time = ms / 1000;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(still, 0, 0);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);

    for (let i = 0; i < 40; i++) { // stars
      const twinkle = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * (0.6 + noise(i)) + i));
      disc(c, noise(i + 11) * W, noise(i + 23) * H * 0.42, 0.6 + noise(i + 5), `rgba(215, 235, 255, ${twinkle})`);
    }
    for (let i = 0; i < 4; i++) { // mist drifting between the towers
      const x = ((noise(i) + time * (0.008 + i * 0.003)) % 1.4 - 0.2) * W;
      c.save();
      c.translate(x, H * (0.74 + i * 0.06));
      c.scale(3.2, 0.5);
      glow(c, 0, 0, H * 0.14, '130, 190, 210', 0.13);
      c.restore();
    }

    for (const [x, y, r] of lamps) {
      const flicker = 0.8 + 0.2 * Math.sin(time * 7 + x) * Math.sin(time * 3.1);
      glow(c, x, y, r * 8, '255, 185, 100', 0.3 * flicker);
      c.fillStyle = '#0b1227';
      c.fillRect(x - r, y - r * 1.5, r * 2, r * 0.45);
      c.fillRect(x - r * 0.8, y + r * 0.9, r * 1.6, r * 0.4);
      disc(c, x, y, r * 0.8, 'rgba(255, 200, 120, 0.9)');
      disc(c, x, y + r * 0.1, r * 0.4 * flicker, '#fff2cc');
    }

    const s = at.scale;
    const bob = Math.sin(time * 1.7);
    glow(c, at.x + 18 * s, at.floor - 20 * s, 70 * s, '140, 225, 240', 0.14 + 0.04 * bob);
    drawFigure(c, at.x, at.floor - 2, { time, scale: s, held: 'light', fine: s * dpr });

    for (let i = 0; i < 3; i++) { // memories circling the orb, never landing
      const a = time * 0.45 + (i * TAU) / 3;
      drawDrop(c, at.x + 14 * s + Math.cos(a) * 34 * s, at.floor - 34 * s + Math.sin(a) * 13 * s, 2.6 * s, time, i, { plain: true });
    }
    for (let i = 0; i < 46; i++) { // motes rising
      const p = (time * (0.025 + noise(i) * 0.035) + noise(i + 7)) % 1;
      const x = noise(i + 3) * W + Math.sin(time * 0.6 + i) * 16;
      disc(c, x, H * (1 - p), 0.8 + noise(i + 9) * 1.4, `rgba(160, 232, 240, ${0.5 * Math.sin(p * Math.PI)})`);
    }
  }
  requestAnimationFrame(frame);
})();
