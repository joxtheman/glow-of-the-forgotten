// Level 20: the Great Lamp, a tower with the library's own lamp standing up the
// middle of it. Iri gives back the letter she kept, the ember weighs the
// shutters open, his own light takes the wick, and the print is turned the right
// way round. (The wells, press, Glutton, children and Divider are their own.)
const lamp = (() => {
  const SCENE = 9;      // how long the last door's scene runs
  const STUCK = 150;    // seconds on one floor before she offers her help
  const GIVE = 4.2;     // how long she takes to give the letter back
  const HEAD = { w: 190, tall: 330 }; // the lamp itself, on the top gallery

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const mix = (a, b, k) => a + (b - a) * k;
  const ease = (v) => { const k = clamp01(v); return k * k * (3 - 2 * k); };
  const span = (t, from, to) => ease((t - from) / (to - from));
  const here = () => !!level.lamp && !level.relic;

  let stairs = [], lit = false, litAt = -99, open = 0, give = null, read = false;
  let floor = -1, onFloor = 0, asked = null, waited = [];

  const top = () => level.storeys[4];
  const shutters = () => !!objects.switches[level.lamp.shutters]?.pressed;
  const floorNow = () => (player.grounded ? storeyOf(player.y + player.h) : floor);
  const onTop = () => !player.dead && player.grounded && storeyOf(player.y + player.h) === 4;
  const given = () => read || (!!give && give.t >= 3);

  // ---------- The wick and the stair of light ----------
  function wick(dt) {
    open = clamp01(open + (lit || shutters() ? dt : -dt) * 1.6);
    const w = level.lamp.wick;
    if (!lit && given() && open > 0.9 && orb.state === 'resting' && Math.hypot(orb.x - w.x, orb.y - w.y) < 44) {
      lit = true;
      litAt = clock;
      sound.play('reveal');
    }
    // Nothing of the stair is made inside him.
    if (lit) for (const rect of stairs) if (!level.solids.includes(rect) && !playerOverlaps(rect)) setSolid(rect, true);
  }

  // ---------- The ink lying on the third gallery ----------
  function inked() {
    for (const [x, y, w] of level.lamp.ink) {
      const middle = player.x + player.w / 2, feet = player.y + player.h;
      if (!player.dead && middle > x && middle < x + w && feet > y - 6 && feet < y + 10 && player.grounded && !player.walking) {
        ink.splash(middle, y);
        player.hurt();
      }
      if (heavy.state === 'resting' && heavy.x > x && heavy.x < x + w && Math.abs(heavy.y + heavy.r - y) < 5) {
        ink.splash(heavy.x, y);
        heavy.shatter();
      }
    }
  }

  // ---------- Iri ----------
  function letter(dt) {
    if (!give) {
      if (read || !onTop() || player.x + player.w / 2 < 760) return;
      give = { t: 0 };
      sound.play('shimmer');
      return;
    }
    const was = give.t;
    give.t += dt;
    if (was < 1.6 && give.t >= 1.6) sound.play('page');
    if (was < 3 && give.t >= 3) sound.play('clack');
  }

  // ---------- Her help, only if asked ----------
  function stuck(dt) {
    const now = player.dead ? floor : floorNow();
    if (now !== floor) { floor = now; asked = null; }
    else if (floor >= 0) waited[floor] = (waited[floor] ?? 0) + dt;
    onFloor = floor >= 0 ? waited[floor] ?? 0 : 0;
    if (asked && (asked.t += dt) > 8) { asked = null; onFloor = waited[floor] = 0; }
  }

  // What she would do next on this floor: [x, y, whether with the Ember Orb].
  function next() {
    const F = level.storeys;
    if (floor === 0) return [760, 430, true];
    if (floor === 1) {
      const glutton = inkwells.state.gluttons[0], bed = printing.state.rooms[0]?.print ?? {};
      if (bed.a !== 1) return [1660, F[1] - 10, true];
      if (bed.d !== 3) return (printing.state.rooms[0].bed.d ?? 0) === 3 ? [1390, F[1] - 10, true] : [1610, F[1] - 10, true];
      return [glutton.x, level.gluttons[0].carry, false];
    }
    if (floor === 2) {
      const now = nursery.state;
      if (!now.jacks[0]?.[1]) return [700, F[2] - 36, true];
      // The third child's way leads only to a fragment: she never points there.
      const i = now.rooms[0].kids.findIndex(([mode], k) => k < 2 && mode === 'shade');
      if (i < 0) { const [gx, gy, gw] = level.nursery.rooms[0].goal; return [gx + gw / 2, gy - 18]; }
      const say = level.nursery.rooms[0].kids[i].say;
      return [say[0], say[1] - 18];
    }
    if (floor === 3) {
      const walker = maps.state.dividers[0];
      return walker > 900 ? [Math.max(850, walker - 300), F[3] - 260, false] : [1120, F[3] - 10, true];
    }
    return shutters() || lit ? [level.lamp.wick.x, level.lamp.wick.y, false] : [825, top() - 10, true];
  }

  // ---------- The last door ----------
  const scene = () => (gate.state !== 'open' ? null : read || gate.quiet ? 99 : gate.openFor);
  const playing = () => here() && !read && gate.state === 'open' && !gate.quiet;

  // ---------- Drawing ----------
  function glow(c, x, y, r, rgb, a) {
    if (a <= 0.01) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb}, ${clamp01(a)})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function line(c, pts, colour, width) {
    c.strokeStyle = colour; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  }
  function box(c, x, y, w, h, fill, edge, lw = 2) {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
    if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.strokeRect(x, y, w, h); }
  }
  function disc(c, x, y, r, fill, edge, lw = 2) {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.stroke(); }
  }
  // The heights now on the screen, a little beyond.
  const view_ = () => [view.top - Math.round(rise) - 60, view.top + view.height - Math.round(rise) + 60];
  const inSight = (y0, y1) => { const [a, b] = view_(); return y1 > a && y0 < b; };

  // The great stem of the lamp, up the middle of the tower, behind everything.
  function stem(c, time) {
    const x = level.lamp.x, from = top(), to = 540, shine = lit ? span(clock - litAt, 0, 2) : 0;
    const [a, b] = view_();
    const y0 = Math.max(from, a), y1 = Math.min(to, b);
    if (y1 <= y0) return;
    const glass = c.createLinearGradient(x - 120, 0, x + 120, 0);
    const heart = mix(0.07, 0.3, shine);
    glass.addColorStop(0, 'rgba(150, 190, 220, 0.04)');
    glass.addColorStop(0.5, `rgba(255, 214, 140, ${heart + 0.02 * Math.sin(time * 1.3)})`);
    glass.addColorStop(1, 'rgba(150, 190, 220, 0.04)');
    box(c, x - 120, y0, 240, y1 - y0, glass);
    for (const way of [-120, -62, 62, 120]) line(c, [[x + way, y0], [x + way, y1]], 'rgba(190, 150, 90, 0.28)', way % 120 ? 3 : 7);
    for (let y = to - 95; y > from; y -= 95) if (y > y0 - 20 && y < y1 + 20) line(c, [[x - 124, y], [x + 124, y]], 'rgba(190, 150, 90, 0.22)', 5);
    for (let i = 0; i < 40; i++) { // motes of old light, going up
      const p = (time * 0.012 + i * 0.137) % 1, y = mix(to, from, p);
      if (y > y0 && y < y1) disc(c, x + Math.sin(i * 7.3 + time * 0.4) * 88, y, 1.4, `rgba(255, 226, 160, ${mix(0.25, 0.8, shine)})`);
    }
  }

  // A brass rail along the back of each gallery and balcony.
  function rails(c) {
    for (const [x, y, w, h] of level.solids) {
      if (w < 130 || h > 30 || !inSight(y - 40, y)) continue;
      line(c, [[x + 6, y - 30], [x + w - 6, y - 30]], 'rgba(196, 160, 96, 0.4)', 3);
      for (let bx = x + 14; bx < x + w - 6; bx += 44) line(c, [[bx, y - 30], [bx, y]], 'rgba(196, 160, 96, 0.3)', 2);
    }
  }

  // Falling ink, floor by floor.
  function rain(c, time) {
    const [a, b] = view_();
    for (const [x, high, w, bottom] of level.drips) {
      for (let i = 30; i < w; i += 92) {
        const sx = x + i + Math.sin(i * 1.7) * 18;
        if (sx < cameraX() - 20 || sx > cameraX() + view.width + 20) continue;
        for (let n = 0; n < 9; n++) {
          const p = (time * 0.2 + n / 9 + i * 0.013) % 1, sy = mix(Math.max(high, top() - 420), bottom - 20, p);
          if (sy > a && sy < b) line(c, [[sx, sy], [sx, sy + 12]], 'rgba(170, 140, 255, 0.34)', 2);
        }
      }
    }
  }

  function pool(c, [x, y, w], time) {
    if (!inSight(y - 20, y + 10)) return;
    c.fillStyle = '#140c2c';
    c.beginPath();
    c.moveTo(x, y);
    for (let i = 0; i <= w; i += 20) c.lineTo(x + i, y - 5 - Math.sin(time * 2 + (x + i) * 0.07) * 2);
    c.lineTo(x + w, y);
    c.closePath();
    c.fill();
    line(c, [[x + 4, y - 5], [x + w - 4, y - 5]], 'rgba(170, 140, 255, 0.75)', 1.5);
    for (let i = 0; i < w / 60; i++) {
      const p = (time * 0.5 + i * 0.41) % 1;
      disc(c, x + 30 + i * 60, y - 5 - p * 9, 2.2 * (1 - p), `rgba(190, 165, 255, ${1 - p})`);
    }
  }

  // The sheet from the Printing Hall, hung below the lamp, one letter short.
  function sheet(c) {
    const x = level.lamp.sheet, y = top();
    if (!inSight(y - 240, y)) return;
    for (const way of [-66, 66]) line(c, [[x + way, y - 240], [x + way, y - 196]], '#5a4426', 3);
    box(c, x - 74, y - 196, 148, 96, 'rgba(230, 218, 184, 0.92)', '#6a5c3c', 2);
    // Printed backwards: two tall letters, and between them the one she kept.
    const stroke = (pts) => line(c, pts, '#1d1826', 7);
    for (const way of [-44, 44]) {
      stroke([[x + way, y - 178], [x + way, y - 118]]);
      for (const at of [y - 178, y - 118]) line(c, [[x + way - 9, at], [x + way + 9, at]], '#1d1826', 4);
    }
    const set = read ? 1 : give ? span(give.t, 2.4, 3) : 0;
    if (set < 1) {
      c.save();
      c.setLineDash([5, 6]);
      c.strokeStyle = 'rgba(80, 66, 44, 0.75)';
      c.lineWidth = 2;
      c.strokeRect(x - 19, y - 184, 38, 72);
      c.restore();
    }
    if (set > 0) { // an R, seen from behind
      c.save();
      c.globalAlpha = set;
      stroke([[x + 12, y - 178], [x + 12, y - 118]]);
      stroke([[x + 12, y - 178], [x - 6, y - 178], [x - 14, y - 163], [x - 6, y - 148], [x + 12, y - 148]]);
      stroke([[x - 2, y - 148], [x - 15, y - 118]]);
      c.restore();
    }
  }

  // The lamp itself: foot, glass, four brass shutters and the wick inside.
  function head(c, time) {
    const x = level.lamp.x, y = top(), w = HEAD.w / 2, tall = HEAD.tall;
    if (!inSight(y - tall - 60, y)) return;
    const shine = lit ? span(clock - litAt, 0, 1.6) : 0;
    glow(c, x, y - 160, 520, '255, 214, 140', 0.6 * shine);
    const shape = () => {
      c.beginPath();
      c.moveTo(x - w * 0.55, y - 30);
      c.bezierCurveTo(x - w * 1.25, y - 100, x - w * 1.1, y - tall + 40, x - w * 0.45, y - tall + 20);
      c.lineTo(x + w * 0.45, y - tall + 20);
      c.bezierCurveTo(x + w * 1.1, y - tall + 40, x + w * 1.25, y - 100, x + w * 0.55, y - 30);
      c.closePath();
    };
    shape();
    c.fillStyle = `rgba(${shine > 0.3 ? '255, 228, 170' : '150, 190, 220'}, ${mix(0.12, 0.45, shine)})`;
    c.fill();
    c.strokeStyle = '#c9a25c';
    c.lineWidth = 4;
    c.stroke();
    // The wick, and a flame once it has taken.
    const wx = level.lamp.wick.x, wy = level.lamp.wick.y;
    line(c, [[wx, y - 30], [wx, wy + 14]], '#8a7440', 5);
    disc(c, wx, wy + 14, 7, '#3a2a18', '#c9a25c');
    if (lit) {
      const f = 1 + 0.08 * Math.sin(time * 7) + 0.05 * Math.sin(time * 13);
      glow(c, wx, wy - 14, 90, '255, 200, 110', 0.9 * shine);
      for (const [r, colour] of [[26, '#ffb347'], [17, '#ffe08a'], [8, '#fffbe8']]) {
        c.fillStyle = colour;
        c.beginPath();
        c.moveTo(wx - r * 0.7, wy + 6);
        c.quadraticCurveTo(wx - r, wy - r, wx + Math.sin(time * 5) * 3, wy - r * 2.4 * f * shine - 4);
        c.quadraticCurveTo(wx + r, wy - r, wx + r * 0.7, wy + 6);
        c.closePath();
        c.fill();
      }
    } else if (open > 0.5) {
      glow(c, wx, wy, 40, '190, 235, 255', 0.45 + 0.25 * Math.sin(time * 4)); // it wants a light
    }
    // The shutters, closed over the glass until there is weight on their plate.
    if (open < 0.99) {
      c.save();
      shape();
      c.clip();
      for (let i = 0; i < 4; i++) {
        const left = x - w * 1.2 + i * w * 0.6, wide = w * 0.6 * (1 - open);
        box(c, left, y - tall + 20, wide, tall - 50, '#6d5330', '#241808', 2);
        for (let k = 1; k < 5; k++) line(c, [[left + 3, y - tall + 20 + k * 56], [left + Math.max(3, wide - 3), y - tall + 20 + k * 56]], '#c9a25c', 2);
      }
      c.restore();
    }
    box(c, x - w * 0.7, y - 32, w * 1.4, 32, '#8a6a34', '#241808');
    box(c, x - w * 0.55, y - tall - 4, w * 1.1, 24, '#8a6a34', '#241808');
    line(c, [[x, y - tall - 4], [x, y - tall - 44]], '#8a6a34', 8);
    disc(c, x, y - tall - 52, 11, '#c9a25c', '#241808');
  }

  // The shutters' plate, and the chain from it to the lamp.
  function plate(c) {
    const s = objects.switches[level.lamp.shutters];
    if (!s || !inSight(s.rect[1] - 60, s.rect[1] + 20)) return;
    const [x, y, w, h] = s.rect, down = s.pressed ? 4 : 0;
    line(c, [[x + w, y + h + 16], [level.lamp.x - 60, y + h + 16], [level.lamp.x - 60, y + h]], s.pressed ? '#ffe2a0' : 'rgba(168, 130, 60, 0.7)', s.pressed ? 3 : 2);
    box(c, x - 4, y + h - 3, w + 8, 4, '#2a2418');
    box(c, x, y + down, w, h - down, s.pressed ? '#ffb070' : '#b85a2c', '#2a1008', 1.5);
  }

  function stair(c, time) {
    for (const [x, y, w, h] of stairs) {
      if (!inSight(y - 30, y + 30)) continue;
      const k = lit ? span(clock - litAt, 0.4, 1.8) : 0;
      if (k <= 0) { // where it will be, if anything lets it down
        c.save();
        c.setLineDash([3, 10]);
        line(c, [[x, y + 1], [x + w, y + 1]], 'rgba(255, 226, 160, 0.28)', 2);
        c.restore();
        continue;
      }
      c.save();
      c.globalAlpha = k;
      glow(c, x + w / 2, y + 4, w, '255, 220, 140', 0.6 + 0.15 * Math.sin(time * 3 + x));
      box(c, x, y, w, h * 0.7, '#ffe6ac', '#c9892a', 1.5);
      c.restore();
    }
  }

  // Her, by the sheet, with the block she kept. It goes to his hand, and from
  // his hand to the gap.
  function herLetter(c, time) {
    const t = give.t, shown = span(t, 0, 0.6) * (1 - span(t, GIVE - 0.7, GIVE));
    const x = level.lamp.sheet - 150, y = top();
    if (shown > 0) waking.girl(c, x, y, shown, time, 1);
    if (t < 3) {
      const hand = orb.hand();
      const from = [x + 20, y - 24], gap = [level.lamp.sheet, y - 148];
      const a = span(t, 0.9, 1.6), b = span(t, 2.4, 3);
      const px = mix(mix(from[0], hand.x, a), gap[0], b), py = mix(mix(from[1], hand.y - 10, a), gap[1], b) - Math.sin(b * Math.PI) * 30;
      c.save();
      c.globalAlpha = span(t, 0.2, 0.8);
      glow(c, px, py, 26, '190, 230, 255', 0.7);
      box(c, px - 9, py - 9, 18, 18, '#dcc794', '#2a1c08', 1.5);
      line(c, [[px + 4, py - 5], [px + 4, py + 5]], '#1d1826', 2.5);
      line(c, [[px + 4, py - 5], [px - 3, py - 5], [px - 4, py - 1], [px + 4, py]], '#1d1826', 2.5);
      line(c, [[px, py], [px - 4, py + 5]], '#1d1826', 2.5);
      c.restore();
    }
    c.save();
    c.globalAlpha = shown;
    inkwells.write(c, t_('I kept it.'), x - 10, y - 110, span(t, 0.6, 1.8), '#d8f1ff', 'rgba(120, 205, 255, 0.95)');
    c.restore();
  }

  // What the light shows once the print is turned round: her name, her face, and
  // the two promises kept, the card on the bench and the house on the map.
  function shown_(c, time) {
    const y = top(), x = level.lamp.x, k = read ? 1 : clock - litAt;
    if (!inSight(y - 420, y)) return;
    const name = read ? 1 : span(k, 1.2, 2.6), card = read ? 1 : span(k, 3, 4.6), home = read ? 1 : span(k, 4.4, 5.6);
    if (name > 0) { // her face in the light, and under it her name the right way round
      c.save();
      c.globalAlpha = 0.75 * name;
      glow(c, x - 230, y - 300, 96, '255, 226, 170', 0.9);
      c.translate(x - 230, y - 238);
      c.scale(2.4, 2.4);
      waking.girl(c, 0, 12, 0.85 * name, time, 1);
      c.restore();
      c.save();
      c.globalAlpha = name;
      c.font = 'bold 62px Georgia, serif';
      c.textAlign = 'center';
      c.fillStyle = '#fff4d6';
      c.shadowColor = 'rgba(255, 200, 110, 0.95)';
      c.shadowBlur = 16 * view.scale;
      c.fillText('IRI', x - 232, y - 190);
      c.restore();
    }
    if (card > 0) { // the bench with the paper boat, its card filled at last
      const bx = x + 190, by = y - 250;
      c.save();
      c.globalAlpha = card;
      glow(c, bx, by, 76, '255, 214, 140', 0.7);
      box(c, bx - 30, by + 22, 60, 7, '#9a6a3a', '#2c1808', 1.5);
      for (const way of [-24, 20]) box(c, bx + way, by + 29, 4, 12, '#6a4326');
      box(c, bx - 24, by - 26, 48, 36, '#efe3c4', '#6a4326', 1.5);
      c.fillStyle = '#f4f0e4';
      c.beginPath(); c.moveTo(bx - 11, by - 12); c.lineTo(bx + 11, by - 12); c.lineTo(bx + 6, by - 7); c.lineTo(bx - 6, by - 7); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(bx, by - 22); c.lineTo(bx + 6, by - 12); c.lineTo(bx - 6, by - 12); c.closePath(); c.fill();
      inkwells.write(c, 'Iri', bx, by + 7, span(card, 0.35, 1), '#2f9a5a', 'rgba(90, 220, 130, 0.9)');
      c.restore();
    }
    if (home > 0) { // and on the great map, the circled house lights
      const mx = x + 215, my = y - 140;
      c.save();
      c.globalAlpha = home;
      box(c, mx - 40, my - 28, 80, 56, '#e8d8a8', '#7a5e34', 1.5);
      line(c, [[mx - 34, my + 14], [mx - 10, my + 4], [mx + 12, my + 12], [mx + 34, my - 2]], 'rgba(122, 94, 52, 0.6)', 1.5);
      glow(c, mx, my - 2, 30, '255, 190, 80', 0.9 + 0.1 * Math.sin(time * 4));
      c.fillStyle = '#8a3a2a';
      c.beginPath(); c.moveTo(mx - 9, my + 8); c.lineTo(mx - 9, my - 3); c.lineTo(mx, my - 12); c.lineTo(mx + 9, my - 3); c.lineTo(mx + 9, my + 8); c.closePath(); c.fill();
      box(c, mx - 3, my - 1, 6, 6, '#ffe2a0');
      disc(c, mx, my - 2, 18, null, '#b8463a', 2);
      c.restore();
    }
  }

  // Far below, something looks up at the sound of the name, and a page turns.
  function below(c, at) {
    const seen = span(at, 2.4, 3.2) * (1 - span(at, 5.6, 6.4));
    if (seen <= 0) return;
    const x = 1500, y = level.storeys[3] - 70, up = span(at, 3.2, 3.9);
    c.save();
    c.globalAlpha = seen;
    c.fillStyle = 'rgba(8, 6, 16, 0.85)';
    c.beginPath(); c.ellipse(x, y + 14, 120, 62, 0, 0, Math.PI * 2); c.fill();
    for (const way of [-1, 1]) {
      glow(c, x + way * 26, y - up * 10, 30, '200, 225, 255', 0.8);
      c.fillStyle = '#eef8ff';
      c.beginPath(); c.ellipse(x + way * 26, y - up * 10, 11, mix(1.5, 7, up), 0, 0, Math.PI * 2); c.fill();
    }
    const turn = span(at, 4.4, 5.4), px = x - 190, py = y + 20;
    box(c, px - 34, py, 68, 7, '#d8ccac');
    c.fillStyle = '#efe6cc';
    c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(turn * Math.PI) * 32, py - Math.sin(turn * Math.PI) * 30 - 2); c.lineTo(px, py + 4); c.closePath(); c.fill();
    c.restore();
  }

  function herHelp(c, time) {
    const [tx, ty, ember] = next();
    const at = asked.t, shown = span(at, 0, 0.5) * (1 - span(at, 7, 8)), drawn = span(at, 0.6, 2);
    const feet = player.y + player.h, mx = player.x + player.w / 2;
    waking.girl(c, mx - 46, feet, shown, time, 1);
    const from = ember === undefined ? { x: mx, y: feet - 20 } : ember ? (heavy.state === 'held' ? orb.hand() : heavy) : (orb.state === 'held' ? orb.hand() : orb);
    const colour = ember === undefined ? '#ffd97a' : ember ? '#ffb36b' : '#bfeaff';
    c.save();
    c.globalAlpha = shown;
    for (let i = 1; i <= 14; i++) {
      const k = i / 15;
      if (k > drawn) break;
      disc(c, mix(from.x, tx, k), mix(from.y, ty, k) - Math.sin(k * Math.PI) * 60, 3, colour);
    }
    disc(c, tx, ty, 18 + Math.sin(time * 4) * 2, null, colour, 2.5);
    c.restore();
  }

  const t_ = (text) => t(text); // (inside the scenes, t is the time)

  return {
    here,
    ask() { if (floor >= 0) asked = { t: 0 }; },
    get wantsHelp() { return here() && floor >= 0 && onFloor > STUCK && !asked; },
    get lasts() { return playing() ? SCENE : 0; },
    // At the last door the view goes down the tower and back.
    lift(target) {
      if (!playing()) return target;
      const at = gate.openFor;
      return mix(target, 440 - level.storeys[3], span(at, 1.4, 2.6) * (1 - span(at, 6, 7.4)));
    },

    load() {
      for (const rect of stairs) setSolid(rect, false);
      stairs = [];
      lit = false;
      litAt = -99;
      open = 0;
      give = asked = null;
      waited = [];
      floor = -1;
      onFloor = 0;
      if (!level.lamp) return;
      read = objects.doorOpened(level.index);
      stairs = level.lamp.stairs.map((r) => [...r]);
      if (read) { // lit once, it stays lit
        lit = true;
        open = 1;
        for (const rect of stairs) setSolid(rect, true);
      }
    },
    // At the start and after a death. A lamp once lit is not put out.
    reset() {
      asked = null;
      if (give && give.t < 3) give = null;
    },
    update(dt) {
      if (!here()) return;
      wick(dt);
      inked();
      letter(dt);
      stuck(dt);
    },

    // The lamp's stem and the galleries, behind everything that is picked up.
    under(c, time) {
      if (!here()) return;
      stem(c, time);
      rails(c);
      for (const b of level.blades) line(c, [[b.x, b.y], [b.x, b.y - 420]], 'rgba(150, 134, 104, 0.4)', 4); // what it hangs by
      head(c, time);
      sheet(c);
    },
    fixtures(c, time) {
      if (!here()) return;
      plate(c);
      stair(c, time);
      for (const p of level.lamp.ink) pool(c, p, time);
      rain(c, time);
    },
    over(c, time) {
      if (!here()) return;
      if (lit) shown_(c, time);
      if (give && give.t < GIVE) herLetter(c, time);
      if (asked) herHelp(c, time);
      const at = scene();
      if (at !== null && at !== 99) below(c, at);
    },

    // For trying things out from the console.
    get state() { return { lit, open: +open.toFixed(2), give: give && +give.t.toFixed(1), floor, stairs: stairs.filter((r) => level.solids.includes(r)).length }; },
  };
})();
