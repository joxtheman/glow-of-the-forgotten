// Level 17: the map room. Floors of map paper fold over on brass hinges and carry
// what lies on them to the same distance on the other side. The Dividers walk
// to a light that hangs in the air. Three rooms end in a door in the back wall.
// Iri folds a map so that home is near, and at the last door the city's name
// comes back in faded ink. (The Glutton and her button are inkwells.js.)
const maps = (() => {
  const TURN = 1.15;        // seconds for a floor to fold over
  const HIGH = 0.5;         // how high its end swings, for each step of its length
  const THICK = 14;
  const STEPPING = 70;      // the Dividers' pace
  const SIGHT = 1000;       // how far off they mind a light
  const HANGS = 170;        // and how high above the floor it must be
  const OPEN_FOR = 0.8;     // a back-wall door stands open this long before it takes him
  const SCENE = 10;         // how long the last door's scene runs
  const STUCK = 150;        // seconds in one room before she offers her help
  const LESSON = 6.4;       // how long she shows what the Dividers do
  const LEFT_ALONE = 7;     // seconds with both lights in his hands before they go home
  const SWING = 1.6;        // and the one great stride that takes them there

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const mix = (a, b, k) => a + (b - a) * k;
  const ease = (v) => { const k = clamp01(v); return k * k * (3 - 2 * k); };
  const span = (t, from, to) => ease((t - from) / (to - from));
  const here = () => !!level.maps && !level.relic;

  let leaves = [], dividers = [], doors = [], sketches = [];
  let busy = null;          // going through a door in the back wall
  let drawer = 0;           // how far the map drawer is out
  let pulled = false;       // whether it has been opened
  let read = false;         // whether the level has been passed before
  let folding = null;       // her, folding home nearer
  let looked = null;        // the view going over to a far lock, once each
  let sawLock = false, sawLamp = false;
  let pan = 0;              // the view gone after the Ember Orb as it is carried
  let lesson = null;        // her showing, once, what the Dividers do
  let taught = false;
  let little = 0;           // how far out the small drawer of that showing is
  let room = -1, inRoom = 0, asked = null, waited = [];

  // ---------- The folding floors ----------
  const sideOf = (f) => (f.k === 0 ? f.dir : -f.dir); // which side of the hinge it lies on, when flat
  const where = (f, d, k = f.k) => {
    const a = Math.PI * ease(k);
    return { x: f.hx + f.dir * d * Math.cos(a), y: f.y - d * Math.sin(a) * HIGH };
  };
  const spanOf = (f) => (sideOf(f) > 0 ? f.hx : f.hx - f.len);
  const lies = (f, x, slack = 0) => {
    const d = (x - f.hx) * sideOf(f);
    return d >= -slack && d <= f.len + slack ? Math.max(0, Math.min(f.len, d)) : null;
  };

  function makeLeaves() {
    for (const f of leaves) setSolid(f.rect, false);
    leaves = (level.leaves ?? []).map((l) => ({ ...l, k: 0, moving: false, wait: 0, riders: [],
      rect: [l.dir > 0 ? l.hx : l.hx - l.len, l.y, l.len, THICK] }));
    for (const f of leaves) setSolid(f.rect, true);
  }

  // Whatever lies on a floor as it starts to fold goes over with it.
  function gather(f) {
    f.riders = [];
    if (!player.dead && player.grounded && Math.abs(player.y + player.h - f.y) < 3) {
      const d = lies(f, player.x + player.w / 2, player.w / 2 - 2);
      if (d !== null) f.riders.push({ hero: true, d });
    }
    if (heavy.state === 'resting' && Math.abs(heavy.y + heavy.r - f.y) < 5) {
      const d = lies(f, heavy.x, 8);
      if (d !== null) f.riders.push({ body: heavy, d });
    }
    if (orb.state === 'resting' && Math.abs(orb.y + orb.r - f.y) < 5) {
      const d = lies(f, orb.x, 8);
      if (d !== null) f.riders.push({ body: orb, d });
    }
    for (const walker of dividers) {
      const d = !walker.swing && Math.abs(walker.y - f.y) < 3 ? lies(f, walker.x) : null;
      if (d !== null) { walker.ride = true; f.riders.push({ walker, d }); }
    }
  }

  function carry(f) {
    for (const r of f.riders) {
      const at = where(f, r.d);
      if (r.hero) {
        if (player.dead) continue;
        player.x = at.x - player.w / 2;
        player.y = at.y - player.h;
        player.vx = player.vy = 0;
        player.peak = at.y;
        player.grounded = true;
      } else if (r.walker) {
        r.walker.x = at.x;
        r.walker.y = at.y;
      } else if (r.body.state === 'resting') {
        r.body.x = at.x;
        r.body.y = at.y - r.body.r;
      }
    }
  }

  function fold(f, dt) {
    if (f.cut) { // left where there is no way on or back: it folds over for him
      const mid = player.x + player.w / 2;
      const alone = f.k === 0 && !f.moving && !player.dead && player.grounded &&
        Math.abs(player.y + player.h - f.y) < 3 && mid >= f.cut[0] && mid <= f.cut[1];
      f.alone = alone ? (f.alone ?? 0) + dt : 0;
      if (f.alone > 1) f.fetch = true;
      // One that stays waits until he is over and off it, then goes home.
      if (f.fetch && f.stays && mid < f.stays) { f.fetch = false; f.hold = 0.9; }
    }
    const want = f.fetch || objects.switches[f.seal]?.pressed ? 1 : 0;
    if (f.k === want && !f.moving) {
      f.wait = 0;
      setSolid(f.rect, f.rect && (!playerOverlaps(f.rect) || level.solids.includes(f.rect)));
      return;
    }
    if (!f.moving) {
      // A moment before it swings back, so that a seal left for a step is not lost.
      if ((f.wait += dt) < (want ? 0.08 : f.hold ?? 0.35)) return;
      f.hold = undefined;
      gather(f);
      setSolid(f.rect, false);
      f.moving = true;
      sound.play('page');
    }
    f.k = want ? Math.min(1, f.k + dt / TURN) : Math.max(0, f.k - dt / TURN);
    carry(f);
    if (f.k === want) {
      f.moving = false;
      if (f.fetch && want && !f.stays) { f.fetch = false; f.hold = 0.9; } // a moment, then back with him
      for (const r of f.riders) if (r.walker) r.walker.ride = false;
      f.riders = [];
      f.rect[0] = spanOf(f);
      setSolid(f.rect, !playerOverlaps(f.rect));
      sound.play('thud');
    }
  }

  const rides = (body) => leaves.some((f) => f.riders.some((r) => r.body === body));
  const carried = () => leaves.some((f) => f.riders.some((r) => r.hero));

  // ---------- The Dividers ----------
  const makeDividers = () => {
    dividers = (level.dividers ?? []).map((d) => ({ ...d, home: d.x, y: d.floor, dazed: 0, walked: 0, ride: false, hitBy: -1, moving: false, idle: 0, swing: null }));
  };
  const bears = (x, y) => level.solids.some(([sx, sy, sw]) => x >= sx && x <= sx + sw && Math.abs(sy - y) < 2);

  function stalk(d, dt) {
    d.moving = false;
    d.dazed = Math.max(0, d.dazed - dt);
    const empty = orb.state === 'held' && heavy.state === 'held';
    d.idle = empty && !d.ride && !d.swing && Math.abs(d.x - d.home) > 20 ? d.idle + dt : 0;
    if (d.idle > LEFT_ALONE) { d.swing = { t: 0, from: d.x }; d.idle = 0; sound.play('clack'); }
    if (d.swing) { // right over whatever lies between, ink and all
      d.swing.t += dt;
      const k = clamp01(d.swing.t / SWING);
      d.x = mix(d.swing.from, d.home, ease(k));
      d.y = d.floor - Math.sin(k * Math.PI) * 150;
      if (k === 1) { d.swing = null; sound.play('thud'); }
    } else if (!d.ride && !d.dazed && orb.state === 'resting' && orb.y < d.y - HANGS && Math.abs(orb.x - d.x) < SIGHT) {
      const want = Math.max(d.range[0], Math.min(d.range[1], orb.x));
      const step = Math.min(STEPPING * dt, Math.abs(want - d.x)), way = Math.sign(want - d.x);
      if (step > 0.2 && bears(d.x + way * (step + 30), d.y)) {
        const was = Math.floor(d.walked / 34);
        d.x += way * step;
        d.walked += step;
        d.moving = true;
        if (Math.floor(d.walked / 34) !== was && Math.abs(d.x - player.x) < 700) sound.play('clack');
      }
    }
    // Brass all over: a thrown light breaks on it, and a shielded one glances off.
    const meets = (body) => body.x > d.x - 30 && body.x < d.x + 30 && body.y > d.y - 218 + (d.duck ?? 0) && body.y < d.y - 10;
    if (orb.state === 'flying' && meets(orb)) {
      if (vault.has('shield')) { orb.vx = -orb.vx * 0.4; orb.x += Math.sign(orb.vx) * 6; orb.goal = null; }
      else orb.shatter();
    }
    // The Ember Orb makes it sag.
    if (heavy.state === 'flying' && d.hitBy !== heavy.throws && meets(heavy)) {
      d.hitBy = heavy.throws;
      d.dazed = 2.5;
      heavy.vx *= -0.3;
      sound.play('slam');
    }
    // And it treads on whatever lies in its way.
    if (d.moving && heavy.state === 'resting' && Math.abs(heavy.x - d.x) < 46 && heavy.y > d.y - 60) heavy.shatter();
    // Under a floor of paper it goes bent, and is the shorter for it.
    const over = leaves.find((f) => !f.moving && f.y < d.y && d.y - f.y < 240 && lies(f, d.x, 40) !== null);
    // (It unbends no quicker than paper lifts whoever is standing on it.)
    const bent = over ? Math.max(0, 225 - (d.y - over.y)) : 0, was = d.duck ?? 0;
    d.duck = was + Math.max(-170 * dt, Math.min(260 * dt, bent - was));
    const tall = 205 - d.duck;
    if (playerOverlaps([d.x - 40, d.y - tall, 80, tall])) player.hurt();
  }

  const stoodOn = ([x, y, w, h], still) => dividers.some((d) => !d.ride && !(still && d.moving) &&
    Math.abs(d.x - (x + w / 2)) < w / 2 + 8 && Math.abs(d.y - (y + h)) < 6);

  // How a seal of this room is pressed; undefined leaves it to the ordinary rules.
  function press(i, rect, weighed) {
    if (!here()) return undefined;
    if (level.weightSeals.includes(i)) return weighed || playerOverlaps(rect); // a light weighs nothing
    if (level.orbSeals.includes(i)) return orb.state === 'resting' && touches(orb, ...rect); // hooded: no room for him
    if (i === level.drawer?.seal) return stoodOn(rect, true); // only something that tall, and not in passing
    return level.heavyPlates.includes(i) ? weighed || stoodOn(rect) : undefined;
  }

  // The fragment in the map drawer is not to be had while it is shut.
  const shut = (i) => here() && !!level.drawer && i === level.drawer.fragment && drawer < 0.8;

  // ---------- What they do, shown once ----------
  // As he first comes in she hangs a little light, and the Dividers walk to it
  // and stand on a marked plate, whose line opens a little drawer.
  function teach(dt) {
    const L = level.lesson;
    if (!L) return;
    little = clamp01(little + (stoodOn([L.x - 30, L.floor - 8, 60, 8], true) ? dt : -dt) * 2.5);
    const d = dividers[0];
    if (!lesson) {
      const mid = player.x + player.w / 2;
      if (taught || busy || player.dead || !player.grounded || mid < L.room[0] || mid > L.room[1]) return;
      lesson = { t: 0 };
      taught = true;
      Object.assign(d, { x: L.from, walked: 0, moving: false });
      little = 0;
      sound.play('shimmer');
      return;
    }
    const was = lesson.t;
    lesson.t += dt;
    const x = mix(L.from, L.x, clamp01((lesson.t - 1.8) / 2));
    d.moving = x !== d.x;
    if (d.moving) {
      const step = Math.floor(d.walked / 34);
      d.walked += Math.abs(x - d.x);
      d.x = x;
      if (Math.floor(d.walked / 34) !== step) sound.play('clack');
    }
    if (was < 1 && lesson.t >= 1) sound.play('kindle');
    if (was < 3.9 && lesson.t >= 3.9) sound.play('reveal');
    if (lesson.t >= LESSON) lesson = null;
  }

  // ---------- The doors in the back wall ----------
  // Each has a twin on the far side, never locked, so that nothing left behind
  // is lost. A twin takes him only once he stands still in it.
  function makeDoors() {
    const there = (level.passages ?? []).map((p) => ({ ...p, open: 0, k: 0, still: 0, armed: true }));
    const again = there.map((p) => ({ x: p.to.x, y: p.to.y, to: { x: p.x, y: p.y }, seals: [], back: true, open: 0, k: 1, still: 0, armed: true }));
    doors = [...there, ...again];
    busy = null;
  }
  const inDoor = (p) => Math.abs(player.x + player.w / 2 - p.x) < 30 && Math.abs(player.y + player.h - p.y) < 3;

  function doorways(dt) {
    for (const p of doors) {
      const open = p.used || p.seals.every((i) => objects.switches[i]?.pressed);
      if (open && !p.open && !p.back) sound.play('gate');
      p.open = open ? p.open + dt : 0;
      p.k = clamp01(p.k + (open ? dt : -dt) * 2.5);
      const inside = !player.dead && inDoor(p);
      if (!inside) p.armed = true; // he has to step out before it takes him again
      p.still = inside && !input.direction && Math.abs(player.vx) < 20 ? p.still + dt : 0;
      if (!busy && inside && p.armed && p.open > OPEN_FOR && player.grounded && !carried() && (!p.back || p.still > 0.6)) {
        busy = { t: 0, door: p, through: false };
        p.used = true;
        sound.play('page');
      }
    }
    if (!busy) return;
    busy.t += dt;
    if (!busy.through && busy.t >= 0.45) {
      busy.through = true;
      const { x, y } = busy.door.to;
      Object.assign(player, { x: x - player.w / 2, y: y - player.h, vx: 0, vy: 0, peak: y, grounded: true, footing: null, facing: 1 });
      orb.reset(); // both lights come through with him
      heavy.reset();
      makeDividers(); // and the Dividers have walked home, ready to be led again
      for (const p of doors) if (inDoor(p)) { p.armed = false; p.still = 0; }
      const lamp = level.checkpoints.find((c) => Math.abs(c.x + 12 - x) < 80 && Math.abs(c.y - y) < 40);
      if (lamp) {
        player.checkpoint = lamp;
        if (!player.lit.has(lamp)) player.lit.set(lamp, clock);
        spot.keep();
      }
    }
    if (busy.t >= 0.95) busy = null;
  }

  // ---------- Iri, and what she drew ----------
  function atFold(dt) {
    if (!folding) {
      if (read || folding === false || player.dead || player.x < 220 || player.x > 900) return;
      folding = { t: 0 };
    }
    folding.t += dt;
    if (folding.gone === undefined && folding.t > 6.5 && player.x > 760) folding.gone = folding.t;
  }

  function find() {
    const lights = [];
    if (!player.dead) lights.push({ x: player.x + player.w / 2, y: player.y });
    if (orb.state === 'resting') lights.push(orb);
    for (const s of sketches) {
      if (s.at === null && lights.some((l) => Math.abs(l.x - s.x) < 140 && Math.abs(l.y - s.y) < 170)) {
        s.at = clock;
        sound.play('shimmer');
      }
    }
  }

  // ---------- The camera and her help ----------
  function watch(dt) {
    const still = !looked && !read && !player.dead && player.grounded;
    if (still && !sawLock && player.x > 2660 && player.x < 2990) { // the lock over the ink
      looked = { t: 0, right: 4060 };
      sawLock = true;
    }
    if (still && !sawLamp && player.x > 7620 && Math.abs(player.y + player.h - 80) < 3) { // and the far lamp
      looked = { t: 0, right: 8850 };
      sawLamp = true;
    }
    if (looked && (looked.t += dt) > 3.6) looked = null;
    const far = leaves[1];
    const after = !!far && (far.riders.some((r) => r.body === heavy) ||
      (far.k === 1 && heavy.state === 'resting' && heavy.x > far.hx + 300));
    pan += ((after ? 1 : 0) - pan) * Math.min(1, dt * 3.5);
  }

  function camera(mine) {
    if (!here()) return null;
    const most = level.width - view.width;
    if (lesson) {
      const k = span(lesson.t, 0, 0.9) * (1 - span(lesson.t, 5.4, LESSON));
      const to = Math.max(mine, Math.min(level.lesson.right - view.width, most));
      return Math.round(mix(mine, to, k));
    }
    if (pan > 0.01) {
      const to = Math.max(mine, Math.min(heavy.x - view.width + 170, most));
      return Math.round(mix(mine, to, pan));
    }
    if (!looked) return null;
    const k = span(looked.t, 0, 0.8) * (1 - span(looked.t, 2.6, 3.6));
    const to = Math.max(mine, Math.min(looked.right - view.width, most));
    return Math.round(mix(mine, to, k));
  }

  const ROOMS = [
    { from: 900, to: 1700, say: [1030, 424] },
    { from: 2660, to: 4100, say: [2870, 424] },
    { from: 4150, to: 5600, say: [4350, 424] },
    { from: 6900, to: 8850, say: [7100, 424] },
  ];
  function stuck(dt) {
    const now = ROOMS.findIndex((r) => player.x > r.from && player.x < r.to);
    if (now !== room) { room = now; asked = null; }
    else if (room >= 0) waited[room] = (waited[room] ?? 0) + dt;
    inRoom = room >= 0 ? waited[room] ?? 0 : 0;
    if (asked && (asked.t += dt) > 8) { asked = null; inRoom = waited[room] = 0; }
  }

  // ---------- The last door ----------
  const scene = () => (gate.state !== 'open' ? null : read || gate.quiet ? 99 : gate.openFor);
  const playing = () => here() && !read && gate.state === 'open' && !gate.quiet;
  function sounds(dt) {
    const t = gate.openFor;
    for (const [at, name] of [[0.6, 'kindle'], [1.6, 'kindle'], [3.6, 'reveal'], [6.4, 'memory']]) {
      if (t >= at && t - dt < at) sound.play(name);
    }
  }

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
  const seen = (x, wide = 300) => x > cameraX() - wide && x < cameraX() + view.width + wide;

  // A girl in crayon, as she drew herself.
  function crayon(c, x, y, k, a = 1) {
    c.save();
    c.globalAlpha *= a;
    disc(c, x, y - 27 * k, 6.5 * k, null, '#e0604c', 2.4 * k);
    line(c, [[x, y - 20 * k], [x - 10 * k, y - 2 * k], [x + 10 * k, y - 2 * k], [x, y - 20 * k]], '#e0604c', 2.4 * k);
    line(c, [[x - 4 * k, y - 2 * k], [x - 5 * k, y + 8 * k]], '#e0604c', 2.4 * k);
    line(c, [[x + 4 * k, y - 2 * k], [x + 5 * k, y + 8 * k]], '#e0604c', 2.4 * k);
    line(c, [[x - 5 * k, y - 15 * k], [x - 12 * k, y - 9 * k]], '#e0604c', 2 * k);
    line(c, [[x + 5 * k, y - 15 * k], [x + 12 * k, y - 20 * k]], '#e0604c', 2 * k);
    c.restore();
  }

  function house(c, x, y, k, colour) {
    line(c, [[x - 11 * k, y], [x - 11 * k, y - 13 * k], [x, y - 22 * k], [x + 11 * k, y - 13 * k], [x + 11 * k, y], [x - 11 * k, y]], colour, 2);
  }

  // A sheet pinned to the back wall, with its streets. `lit` is 0 when dark.
  function sheet(c, x, y, w, h, seed, lit = 0) {
    box(c, x, y, w, h, `rgba(214, 192, 140, ${0.12 + 0.72 * lit})`, `rgba(120, 94, 52, ${0.45 + 0.4 * lit})`);
    for (let n = 0; n < 3; n++) {
      const sy = y + h * (0.25 + 0.25 * n) + Math.sin(seed * 7 + n) * h * 0.08;
      c.strokeStyle = `rgba(110, 86, 52, ${0.3 + 0.5 * lit})`;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x + 8, sy);
      c.bezierCurveTo(x + w * 0.3, sy - 18 - (n * seed) % 14, x + w * 0.65, sy + 20, x + w - 8, sy - 6);
      c.stroke();
    }
    for (const [px, py] of [[x + 6, y + 6], [x + w - 6, y + 6]]) disc(c, px, py, 3, '#c79a4a');
  }

  const WALL = [[150, 170, 150, 110], [640, 130, 120, 90], [1190, 150, 170, 120], [1860, 120, 140, 180], [2290, 160, 130, 100],
    [3080, 110, 190, 130], [4330, 70, 150, 100], [4900, 100, 180, 130], [5420, 150, 130, 95], [6140, 120, 160, 130], [6620, 170, 120, 90]];

  function walls(c) {
    WALL.forEach(([x, y, w, h], i) => { if (seen(x + w / 2)) sheet(c, x, y, w, h, i + 1); });
    for (const s of sketches) {
      if (s.at === null || !seen(s.x)) continue;
      const k = clamp01((clock - s.at) / 0.8);
      glow(c, s.x, s.y - 14, 40, '255, 225, 170', 0.35 * k);
      crayon(c, s.x, s.y, 0.9, k);
    }
    // Halfway: a very tall boy, a very small girl, and a lamp bigger than both.
    if (seen(5860)) {
      const near = clamp01((260 - Math.abs(player.x - 5860)) / 120);
      sheet(c, 5780, 190, 170, 140, 5, 0.35 + 0.55 * near);
      line(c, [[5830, 236], [5830, 286]], '#3a5aa8', 3);
      disc(c, 5830, 224, 10, null, '#3a5aa8', 3);
      line(c, [[5830, 286], [5818, 318]], '#3a5aa8', 3);
      line(c, [[5830, 286], [5842, 318]], '#3a5aa8', 3);
      line(c, [[5830, 252], [5862, 290]], '#3a5aa8', 3);
      crayon(c, 5872, 310, 0.8);
      disc(c, 5912, 246, 24, `rgba(255, 210, 110, ${0.45 + 0.35 * near})`, '#c8862a', 3);
      line(c, [[5912, 270], [5912, 320]], '#c8862a', 3);
    }
  }

  function leaf(c, f) {
    const end = where(f, f.len);
    // The dotted way its end will go, drawn on the wall like a road on a map.
    c.save();
    c.setLineDash([3, 14]);
    c.strokeStyle = 'rgba(226, 204, 150, 0.4)';
    c.lineWidth = 2.5;
    c.beginPath();
    c.ellipse(f.hx, f.y, f.len, f.len * HIGH, 0, Math.PI, Math.PI * 2);
    c.stroke();
    c.restore();
    if (f.post === false) line(c, [[f.hx - 20, f.y + 30], [f.hx, f.y + 8], [f.hx + 20, f.y + 30]], '#7a6236', 5); // a bracket
    else if (f.y < 430) line(c, [[f.hx, 540], [f.hx, f.y + 6]], '#7a6236', 6); // its post
    c.save();
    c.translate(f.hx, f.y);
    c.rotate(Math.atan2(end.y - f.y, end.x - f.hx));
    const long = Math.hypot(end.x - f.hx, end.y - f.y);
    box(c, 0, f.dir > 0 && ease(f.k) < 0.5 || f.dir < 0 && ease(f.k) >= 0.5 ? 0 : -THICK, long, THICK, '#d9c593', '#5a4526');
    const mid = (f.dir > 0 && ease(f.k) < 0.5 || f.dir < 0 && ease(f.k) >= 0.5 ? 1 : -1) * THICK / 2;
    c.setLineDash([16, 9]);
    line(c, [[8, mid], [long - 8, mid]], '#8a6e42', 2);
    c.setLineDash([]);
    for (let d = 46; d < long - 10; d += 70) disc(c, d, mid, 3, '#b0503c');
    box(c, long - 8, mid - 9, 8, 18, '#c79a4a', '#4a3612', 1.5);
    c.restore();
    disc(c, f.hx, f.y + 5, 9, '#c79a4a', '#4a3612');
    disc(c, f.hx, f.y + 5, 3, '#4a3612');
    // A groove in the brass leads to its seal.
    const s = objects.switches[f.seal];
    if (!s) return;
    const [x, y, w, h] = s.rect, foot = f.y > 430 ? f.y + 24 : y + h + 12;
    line(c, [[f.hx, f.y + 12], [f.hx, foot], [x + w / 2, foot], [x + w / 2, y + h + 2]], s.pressed ? '#ffe2a0' : 'rgba(168, 130, 60, 0.6)', s.pressed ? 3 : 2);
  }

  // The numbers along the long floor and over the ink beyond, mirrored.
  function marks(c) {
    const f = leaves[1];
    if (!f || !seen(f.hx, 700)) return;
    c.font = 'bold 17px Georgia, serif';
    c.textAlign = 'center';
    for (let n = 1; n <= 6; n++) {
      for (const x of [f.hx - 90 * n, f.hx + 90 * n]) {
        line(c, [[x, f.y + 18], [x, f.y + 34]], '#e2cc96', 2.5);
        c.fillStyle = n === 6 ? '#ffb89a' : '#e2cc96';
        c.fillText(n, x, f.y + 52);
      }
    }
    // The post the lock stands on.
    const [x, y, w] = objects.switches[2].rect;
    box(c, x + w / 2 - 6, y + 18, 12, 6, '#c79a4a');
  }

  function seals(c) {
    for (const i of level.weightSeals) { // a step of stone, with a foot cut in it
      const s = objects.switches[i];
      const [x, y, w, h] = s.rect, down = s.pressed ? 4 : 0;
      box(c, x - 4, y + h - 3, w + 8, 4, '#2a2418');
      box(c, x, y + down, w, h - down, s.pressed ? '#e8dcbc' : '#a89c80', '#2a2418', 1.5);
      c.fillStyle = 'rgba(60, 50, 34, 0.75)';
      c.beginPath(); c.ellipse(x + w / 2 - 3, y + 4 + down / 2, 8, 2.4, 0, 0, Math.PI * 2); c.fill();
      for (let n = 0; n < 4; n++) disc(c, x + w / 2 + 8 + (n % 2), y + 1.5 + down / 2 + n * 1.6, 1.2, 'rgba(60, 50, 34, 0.75)');
    }
    for (const i of level.orbSeals) { // a hooded niche, dry under the ink
      const s = objects.switches[i];
      const [x, y, w, h] = s.rect;
      box(c, x - 4, y - 30, w + 8, h + 30, 'rgba(20, 16, 10, 0.75)');
      if (s.pressed) glow(c, x + w / 2, y - 4, 44, '143, 227, 232', 0.55);
      box(c, x, y + 2, w, h - 2, s.pressed ? '#8fe3e8' : '#8fb7d9', '#1a2430', 1.5);
      line(c, [[x - 7, y + h], [x - 7, y - 30], [x + w / 2, y - 44], [x + w + 7, y - 30], [x + w + 7, y - 22]], '#c9a25c', 4);
    }
    for (const i of [0, 7, 9]) { // the ember's niches under the rain wear the same hood
      const s = objects.switches[i];
      if (!s || i === 0) continue;
      const [x, y, w, h] = s.rect;
      line(c, [[x - 9, y + h], [x - 9, y - 34], [x + w / 2, y - 48], [x + w + 9, y - 34], [x + w + 9, y - 26]], '#c9a25c', 4);
    }
  }

  // A brass line let into the floor, from a plate to what it opens.
  function channel(c, pts, on) {
    line(c, pts, '#1c1206', 7);
    line(c, pts, on ? '#ffe2a0' : '#a8823c', on ? 3.5 : 2.5);
    if (!on) return;
    const lengths = pts.slice(1).map(([x, y], i) => Math.hypot(x - pts[i][0], y - pts[i][1]));
    let at = (clock * 190) % lengths.reduce((a, b) => a + b, 0);
    let i = 0;
    while (i < lengths.length - 1 && at > lengths[i]) at -= lengths[i++];
    const k = clamp01(at / lengths[i]);
    const x = mix(pts[i][0], pts[i + 1][0], k), y = mix(pts[i][1], pts[i + 1][1], k);
    glow(c, x, y, 16, '255, 220, 140', 0.9);
    disc(c, x, y, 3.5, '#fff6d8');
  }

  // The Dividers' own sign: two legs and a head.
  function emblem(c, x, y, on) {
    disc(c, x, y, 10, on ? '#7a5a22' : '#2a1c08', '#c9a25c', 2);
    line(c, [[x - 5, y + 6], [x, y - 4], [x + 5, y + 6]], '#ffe2a0', 2);
    disc(c, x, y - 5, 2.4, '#ffe2a0');
  }

  // A plate they can be led to: a hole for each needle, and their sign under it.
  function marked(c, cx, floor, on) {
    for (const way of [-1, 1]) {
      c.beginPath();
      c.ellipse(cx + way * 40, floor + 2, 7, 3, 0, 0, Math.PI * 2);
      c.fillStyle = '#0c0804';
      c.fill();
      c.strokeStyle = on ? '#ffe2a0' : '#d6ae57';
      c.lineWidth = 2;
      c.stroke();
    }
    emblem(c, cx, floor + 19, on);
  }

  function needlePlates(c) {
    for (const i of level.compassPlates ?? []) {
      const s = objects.switches[i];
      const [x, y, w, h] = s.rect;
      if (seen(x)) marked(c, x + w / 2, y + h, s.pressed);
    }
  }

  // The small drawer and plate she shows it with.
  function lessonPlate(c) {
    const L = level.lesson;
    if (!L || !seen(L.x, 400)) return;
    const on = little > 0, down = on ? 4 : 0;
    const [dx, dy] = L.drawer;
    channel(c, [[L.x, L.floor], [L.x, L.floor + 32], [dx, L.floor + 32], [dx, dy + 18]], on);
    box(c, dx - 24, dy - 18, 48, 36, '#4a3620', '#1c1206', 2.5);
    for (const way of [-1, 1]) line(c, [[dx + way * 24, dy - 9], [dx + way * 24, dy - 18], [dx + way * 15, dy - 18]], '#d9ae57', 3);
    const out = ease(little) * 14;
    if (out > 1) {
      box(c, dx - 18, dy - 12, 36, 22, '#150e06');
      glow(c, dx, dy - 4, 56, '255, 210, 120', 0.9 * little);
      crayon(c, dx, dy - 2, 0.45, little);
    }
    box(c, dx - 18, dy - 10 + out, 36, 20, '#7a5a34', '#1c1206');
    disc(c, dx, dy + out, 3, '#e6d3a3');
    box(c, L.x - 36, L.floor - 4, 72, 4, '#3a2026');
    box(c, L.x - 30, L.floor - 8 + down, 60, 8 - down, on ? '#ffb070' : '#b85a2c');
    marked(c, L.x, L.floor, on);
  }

  // The map chest, drawn before what lies in it: three drawers cornered in
  // brass, and a little glass in the middle one where the gold shows through.
  function chest(c) {
    const d = level.drawer;
    if (!d || !seen(d.x)) return;
    const s = objects.switches[d.seal];
    const [x, y, w, h] = s.rect, cx = x + w / 2;
    const x0 = d.x, top = d.y - 34;
    const held = !objects.hasFragment(d.fragment);
    channel(c, [[cx, y + h], [cx, y + h + 32], [x0, y + h + 32], [x0, top + 92]], s.pressed || pulled);
    box(c, x, y + (s.pressed ? 4 : 0), w, h - (s.pressed ? 4 : 0), s.pressed ? '#e0b060' : '#9a7040', '#2a1c08', 1.5);
    for (const way of [-1, 1]) {
      line(c, [[x0 + way * 36, top + 90], [x0 + way * 40, y + h]], '#1c1206', 8);
      line(c, [[x0 + way * 36, top + 90], [x0 + way * 40, y + h]], '#6b4a28', 4);
    }
    box(c, x0 - 46, top, 92, 92, '#5c4022', '#1c1206', 3);
    box(c, x0 - 51, top - 7, 102, 9, '#8a6840', '#1c1206', 2);
    box(c, x0 - 38, top + 8, 76, 21, '#7a5a34', '#1c1206');
    for (const way of [-1, 1]) disc(c, x0 + way * 24, top + 18.5, 3, '#e6d3a3', '#4a3612', 1);
    emblem(c, x0, top + 18.5, s.pressed || pulled);
    box(c, x0 - 38, top + 77, 76, 12, '#7a5a34', '#1c1206');
    line(c, [[x0 - 9, top + 83], [x0 + 9, top + 83]], '#e6d3a3', 3);
    const out = ease(drawer) * 30;
    if (out > 1) box(c, x0 - 38, top + 33, 76, 40, '#150e06');
    box(c, x0 - 38, top + 33 + out, 76, 40, '#8a6840', '#1c1206');
    const pulse = 0.75 + 0.25 * Math.sin(clock * 3);
    if (held && drawer < 0.8) {
      glow(c, x0, top + 53 + out, 52, '255, 200, 100', 0.55 * pulse);
      disc(c, x0, top + 53 + out, 14, '#2a1c08', '#d9ae57', 3);
      disc(c, x0, top + 53 + out, 11, `rgba(255, 196, 90, ${0.45 * pulse})`);
      c.fillStyle = '#fff0c0';
      c.beginPath();
      [[0, -9], [6, -1], [1, 9], [-6, 2]].forEach(([px, py], n) => c[n ? 'lineTo' : 'moveTo'](x0 + px, top + 53 + out + py));
      c.closePath();
      c.fill();
      line(c, [[x0 - 36, top + 33 + out], [x0 + 36, top + 33 + out]], `rgba(255, 214, 130, ${0.8 * pulse})`, 2);
    } else line(c, [[x0 - 9, top + 66 + out], [x0 + 9, top + 66 + out]], '#e6d3a3', 3);
    for (const [px, py, sx, sy] of [[-46, 0, 1, 1], [46, 0, -1, 1], [-46, 92, 1, -1], [46, 92, -1, -1]]) {
      line(c, [[x0 + px, top + py + sy * 14], [x0 + px, top + py], [x0 + px + sx * 14, top + py]], '#d9ae57', 4);
      disc(c, x0 + px + sx * 4, top + py + sy * 4, 1.6, '#fff0c0');
    }
  }

  function door(c, p, time) {
    if (!seen(p.x)) return;
    const { x, y, k } = p, w = 58, h = 84;
    const arch = () => {
      c.beginPath();
      c.moveTo(x - w / 2, y);
      c.lineTo(x - w / 2, y - h + w / 2);
      c.arc(x, y - h + w / 2, w / 2, Math.PI, 0);
      c.lineTo(x + w / 2, y);
      c.closePath();
    };
    arch();
    c.fillStyle = '#1c1408';
    c.fill();
    if (k > 0) {
      glow(c, x, y - 40, 90, '255, 214, 140', 0.6 * k);
      arch();
      c.fillStyle = `rgba(255, 226, 166, ${0.85 * k})`;
      c.fill();
    }
    const leafWide = (w / 2) * (1 - 0.85 * ease(k));
    for (const way of [-1, 1]) box(c, way < 0 ? x - w / 2 : x + w / 2 - leafWide, y - h + w / 2, leafWide, h - w / 2, '#5c4228', '#1c1206', 1.5);
    arch();
    c.strokeStyle = '#c9a25c';
    c.lineWidth = 4;
    c.stroke();
    // A small lamp over it for each lock, lit as that one is answered.
    p.seals.forEach((i, n) => { // (a twin has no locks)
      const lx = x + (n - (p.seals.length - 1) / 2) * 18, on = p.used || objects.switches[i]?.pressed;
      if (on) glow(c, lx, y - h - 14, 22, '255, 200, 120', 0.8);
      disc(c, lx, y - h - 14, 5, on ? '#ffd890' : '#2c2416', '#c9a25c', 1.5);
    });
  }

  // The posts and brackets that hold the lamp out over the ink, and the niche shelf.
  function frames(c) {
    const s = level.lampSeals.length && objects.switches[level.lampSeals[0]];
    if (s && seen(s.rect[0])) {
      const [x, y, w] = s.rect;
      line(c, [[x + w / 2, 540], [x + w / 2, y + 26]], '#5c4a2c', 7);
    }
    const niche = objects.switches[9]; // the niche out over the stair, on its post
    if (niche) line(c, [[niche.rect[0] + niche.rect[2] / 2, 540], [niche.rect[0] + niche.rect[2] / 2, niche.rect[1] + 16]], '#5c4a2c', 5);
  }

  function rain(c, time) {
    for (const [x, high, w, bottom] of level.drips) {
      const top = Math.max(high, -260);
      for (let i = 30; i < w; i += 64) {
        const sx = x + i + Math.sin(i * 1.7) * 14;
        if (!seen(sx, 20)) continue;
        line(c, [[sx, top], [sx, bottom - 12]], 'rgba(120, 90, 220, 0.14)', 5);
        for (let n = 0; n < 4; n++) {
          const p = (time * 0.45 + n / 4 + i * 0.013) % 1, sy = mix(top, bottom - 20, p);
          line(c, [[sx, sy], [sx, sy + 13]], 'rgba(170, 140, 255, 0.5)', 2.5);
        }
      }
    }
  }

  function walker(c, d, time) {
    if (!seen(d.x)) return;
    const { x, y } = d, sag = Math.max(d.dazed ? 26 : 0, d.duck ?? 0);
    const lift = d.moving ? Math.sin((d.walked / 34) * Math.PI) * 11 : 0;
    const top = y - 190 + sag - Math.abs(lift) * 0.3;
    for (const way of [-1, 1]) {
      const fx = x + way * (40 + sag * 0.5), fy = y - Math.max(0, lift * way);
      const knee = [x + way * 10, top];
      line(c, [knee, [fx, fy - 34]], '#3a2a0e', 13);
      line(c, [knee, [fx, fy - 34]], '#d6ae57', 8);
      line(c, [[x + way * 13, top + 10], [fx - way * 5, fy - 44]], 'rgba(255, 240, 200, 0.7)', 2);
      // The needle: black steel, drawn to a red point.
      c.fillStyle = '#14121a';
      c.strokeStyle = '#c8c4d8';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(fx - 7, fy - 36);
      c.lineTo(fx + 7, fy - 36);
      c.lineTo(fx + way * 2, fy);
      c.closePath();
      c.fill();
      c.stroke();
      disc(c, fx + way * 2, fy - 2, 2.5, '#ff6a4a');
      for (let n = 1; n < 4; n++) { // burrs down each leg
        const bx = mix(knee[0], fx, n / 4), by = mix(knee[1], fy - 34, n / 4);
        line(c, [[bx, by], [bx + way * 11, by - 7]], '#e8e0c8', 2);
      }
    }
    line(c, [[x - 24, top + 92 + sag * 0.5], [x + 24, top + 92 + sag * 0.5]], '#b08a3c', 5); // the crossbar
    disc(c, x, top + 92 + sag * 0.5, 7, '#d6ae57', '#3a2a0e');
    for (let i = 0; i < 10; i++) { // a toothed wheel for a head, ticking round
      const a = i * (Math.PI / 5) + Math.floor(time * 3) * 0.2;
      line(c, [[x + Math.cos(a) * 16, top + Math.sin(a) * 16], [x + Math.cos(a) * 25, top + Math.sin(a) * 25]], '#d6ae57', 4);
    }
    disc(c, x, top, 17, '#d6ae57', '#3a2a0e', 2.5);
    disc(c, x, top, 6, d.dazed ? '#3a2a0e' : '#ff8a5a');
    line(c, [[x, top - 20], [x, top - 40]], '#b08a3c', 7);
    disc(c, x, top - 43, 6, '#d6ae57', '#3a2a0e');
  }

  // She kneels by a small map, sets her boat on one corner and folds it over.
  function herFold(c, time) {
    const t = folding.t, shown = span(t, 0, 0.6) * (folding.gone === undefined ? 1 : 1 - span(t, folding.gone, folding.gone + 0.8));
    if (shown <= 0) return;
    const x = 470, floor = 440, k = span(t, 1.6, 3);
    c.save();
    c.globalAlpha = shown;
    sheet(c, x + 16, floor - 66, 150, 64, 3, 0.85);
    disc(c, x + 44, floor - 42, 11, '#ffd27a', '#a86a1a', 2.5); // the great lamp
    house(c, x + 140, floor - 18, 0.9, '#8a3a2a');
    // The corner with her house comes over, and her boat rides on it.
    const cx = mix(x + 140, x + 62, k), cy = mix(floor - 26, floor - 38, k) - Math.sin(k * Math.PI) * 60;
    if (k > 0) {
      c.fillStyle = '#e8d8a8';
      c.strokeStyle = '#7a5e34';
      c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(x + 166, floor - 66); c.lineTo(x + 166, floor - 2); c.lineTo(cx, cy + 8); c.closePath(); c.fill(); c.stroke();
    }
    c.fillStyle = '#f4f0e4';
    c.strokeStyle = '#5a5a72';
    c.beginPath(); c.moveTo(cx - 13, cy); c.lineTo(cx + 13, cy); c.lineTo(cx + 7, cy + 7); c.lineTo(cx - 7, cy + 7); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(cx, cy - 13); c.lineTo(cx + 7, cy); c.lineTo(cx - 7, cy); c.closePath(); c.fill(); c.stroke();
    c.restore();
    waking.girl(c, x - 6, floor, shown, time, 1);
    c.save();
    c.globalAlpha = shown;
    inkwells.write(c, t_('Now you\'re not far.'), x + 70, floor - 110, span(t, 3.4, 5), '#d8f1ff', 'rgba(120, 205, 255, 0.95)');
    c.restore();
  }

  // She hangs a little light of her own, high over the marked plate.
  function herLesson(c, time) {
    const L = level.lesson, t = lesson.t;
    const shown = span(t, 0.3, 0.9) * (1 - span(t, 5.4, 6.2));
    if (shown <= 0) return;
    waking.girl(c, L.girl, L.floor, shown, time, 1);
    const k = span(t, 1, 1.7);
    c.save();
    c.globalAlpha = shown;
    if (t >= 1) {
      const x = mix(L.girl + 14, L.x, k), y = mix(L.floor - 46, L.floor - 250, k) - Math.sin(k * Math.PI) * 30;
      glow(c, x, y, 60, '255, 214, 140', 0.8);
      disc(c, x, y, 8, '#fff2c8', '#ffb347', 2.5);
    }
    inkwells.write(c, t_('Hang a light, and it walks there.'), L.x - 60, L.floor - 292, span(t, 1.8, 3.2), '#d8f1ff', 'rgba(120, 205, 255, 0.95)');
    c.restore();
  }

  // The great map by the last door: every one lights, the Lamp House is ringed
  // in red, and faded ink comes back across its top.
  const GREAT = { x: 9040, y: 162, w: 420, h: 190 };
  function greatMap(c, time) {
    if (!seen(GREAT.x + GREAT.w / 2, 500)) return;
    const t = scene();
    const lit = (n) => (t === null ? 0 : span(t, 0.5 + n * 0.45, 1.1 + n * 0.45));
    const { x, y, w, h } = GREAT;
    [[x - 110, y + 10], [x - 96, y + 130], [x + w + 24, y - 6], [x + w + 40, y + 112]].forEach(([sx, sy], i) => {
      sheet(c, sx, sy, 80, 96, i + 2, lit(i));
      if (lit(i) > 0) crayon(c, sx + 40, sy + 74, 1.1, lit(i));
    });
    const own = lit(4);
    sheet(c, x, y, w, h, 9, own);
    for (const [hx, hy] of [[60, 80], [130, 150], [175, 72], [330, 90], [372, 158], [96, 176], [300, 174]]) {
      house(c, x + hx, y + hy, 1, `rgba(90, 70, 44, ${0.4 + 0.6 * own})`);
    }
    if (own > 0) crayon(c, x + 110, y + 112, 1.1, own);
    const red = t === null ? 0 : span(t, 3.6, 4.6);
    house(c, x + 238, y + 136, 1.25, `rgba(90, 70, 44, ${0.4 + 0.6 * own})`);
    if (red > 0) {
      box(c, x + 234, y + 122, 9, 9, `rgba(255, 178, 60, ${red})`);
      glow(c, x + 238, y + 126, 26, '255, 190, 90', 0.7 * red);
      c.strokeStyle = '#b8352a';
      c.lineWidth = 4;
      c.beginPath();
      c.ellipse(x + 238, y + 124, 30, 27, -0.2, -1.4, -1.4 + Math.PI * 2.08 * red);
      c.stroke();
    }
    const name = t === null ? 0 : span(t, 6.4, 8.4);
    c.save();
    c.beginPath(); c.rect(x, y, w * name, 52); c.clip();
    c.font = '34px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#3a2814';
    const word = t_('VELL').split('').join('  ');
    c.fillText(word, x + w / 2, y + 30);
    c.restore();
  }

  // The dotted way of the Ember Orb to where she would lay it.
  function herHelp(c, time) {
    const r = ROOMS[room];
    if (!r) return;
    const t = asked.t, shown = span(t, 0, 0.5) * (1 - span(t, 7, 8)), drawn = span(t, 0.6, 2);
    const feet = player.y + player.h, mx = player.x + player.w / 2;
    waking.girl(c, mx - 46, feet, shown, time, 1);
    const from = heavy.state === 'held' ? orb.hand() : heavy, to = { x: r.say[0], y: r.say[1] };
    c.save();
    c.globalAlpha = shown;
    for (let i = 1; i <= 14; i++) {
      const k = i / 15;
      if (k > drawn) break;
      disc(c, mix(from.x, to.x, k), mix(from.y, to.y, k) - Math.sin(k * Math.PI) * 70, 3, '#ffb36b');
    }
    glow(c, to.x, to.y + 10, 40, '255, 170, 90', 0.6 * drawn);
    c.restore();
  }

  const t_ = (text) => t(text); // (inside the scenes, t is the time)

  return {
    here,
    press,
    shut,
    rides,
    camera,
    ask() { if (room >= 0) asked = { t: 0 }; },
    get watching() { return here() && !!lesson; },
    // A jump or a throw cuts her showing short.
    hurry() {
      if (!lesson || lesson.t < 0.9 || lesson.t > 5.4) return;
      lesson.t = 5.4;
      Object.assign(dividers[0], { x: level.lesson.x, moving: false });
    },
    get wantsHelp() { return room >= 0 && inRoom > STUCK && !asked; },
    get riding() { return !level.relic && carried(); },
    get busy() { return here() && !!busy; },
    get lasts() { return playing() ? SCENE : 0; },

    // Made when the level is: after its ground is painted.
    load() {
      for (const f of leaves) setSolid(f.rect, false);
      leaves = [];
      dividers = [];
      doors = [];
      folding = looked = asked = lesson = null;
      sawLock = sawLamp = pulled = taught = false;
      drawer = pan = inRoom = little = 0;
      waited = [];
      room = -1;
      if (!level.maps) {
        if (level.leaves.length) makeLeaves(); // floors that fold, in another level
        if (level.dividers.length) makeDividers();
        return;
      }
      read = objects.doorOpened(level.index);
      taught = read; // a level once passed has taught what it had to
      sketches = level.sketches.map(([x, y]) => ({ x, y, at: null }));
      makeLeaves();
      makeDividers();
      makeDoors();
    },
    // At the start and after a death.
    reset() {
      if (!here()) {
        if (level.leaves.length) makeLeaves();
        if (level.dividers.length) makeDividers();
        return;
      }
      makeLeaves();
      makeDividers();
      makeDoors();
      looked = asked = lesson = null;
      pulled = false;
      drawer = pan = little = 0;
    },
    // Before the hero moves, so that what carries him has already gone.
    update(dt) {
      if (!level.relic) for (const f of leaves) fold(f, dt);
      if (!here()) {
        if (!level.relic) for (const d of dividers) stalk(d, dt);
        return;
      }
      if (!lesson) for (const d of dividers) stalk(d, dt);
      teach(dt);
      doorways(dt);
      if (level.drawer && !pulled && objects.switches[level.drawer.seal]?.pressed) {
        pulled = true;
        sound.play('reveal');
      }
      drawer = clamp01(drawer + (pulled ? dt : -dt) * 2);
      atFold(dt);
      find();
      watch(dt);
      stuck(dt);
      if (playing()) sounds(dt);
    },

    // The maps on the wall and the chest, behind everything that is picked up.
    under(c, time) {
      if (!here()) return;
      walls(c);
      greatMap(c, time);
      chest(c);
    },
    // The floors and the doors, behind the hero.
    fixtures(c, time) {
      if (!here()) {
        for (const f of leaves) if (seen(f.hx, f.len + 60)) leaf(c, f);
        return;
      }
      frames(c);
      for (const p of doors) door(c, p, time);
      marks(c);
      seals(c);
      for (const f of leaves) if (seen(f.hx, f.len + 60)) leaf(c, f);
      lessonPlate(c);
      needlePlates(c);
      rain(c, time);
    },

    // The creature and Iri, before him.
    over(c, time) {
      if (level.relic) return;
      for (const d of dividers) walker(c, d, time);
      if (!here()) return;
      if (folding) herFold(c, time);
      if (lesson) herLesson(c, time);
      if (asked) herHelp(c, time);
      const t = scene();
      if (t !== null && t !== 99) {
        const shown = span(t, 4, 4.6) * (1 - span(t, SCENE - 0.8, SCENE));
        if (shown > 0) waking.girl(c, 9500, 335, shown, time, -1);
      }
    },

    // Going through a door, everything goes dark for a breath.
    veil(c) {
      if (!here() || !busy) return;
      const a = busy.t < 0.45 ? span(busy.t, 0, 0.4) : 1 - span(busy.t, 0.5, 0.95);
      c.fillStyle = `rgba(8, 6, 4, ${a})`;
      c.fillRect(cameraX() - 100, -1200, view.width + 200, 2400);
    },

    // For trying things out from the console.
    get state() {
      return { leaves: leaves.map((f) => +f.k.toFixed(2)), dividers: dividers.map((d) => Math.round(d.x)), doors: doors.map((p) => +p.k.toFixed(1)), drawer: +drawer.toFixed(1), busy: !!busy, room };
    },
  };
})();
