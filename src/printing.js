// Level 18: the printing hall. The Ember Orb on a key lifts its block a notch;
// on a press seal it brings the press down, and the paper across the room takes
// the print, backwards: every lifted block comes out as a ledge. The Corrector
// strikes out whatever was inked last. Between the rooms ride paper lifts, and
// on the long road a guillotine cuts the paper bridge to the high way.
const printing = (() => {
  const LEDGE = 72, NOTCH = 90, THICK = 14;
  const FALL = 0.35, FLY = 0.5;     // the press coming down, the ink crossing
  const SCUTTLE = 190, PROWL = 100; // the Corrector, to a mistake and after him
  const STRIKE = 0.7;               // how long it takes to strike one out
  const LESSON = 6.8;               // how long she shows what the press does
  const LIFT = 170, STILL = 0.6;    // a paper lift's pace, and the pause before it goes
  const STUCK = 150;                // seconds in one room before she offers her help
  const SCENE = 8;                  // how long the last door's scene runs

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const mix = (a, b, k) => a + (b - a) * k;
  const ease = (v) => { const k = clamp01(v); return k * k * (3 - 2 * k); };
  const span = (at, from, to) => ease((at - from) / (to - from));
  const here = () => !!level.printing && !level.relic;

  let rooms = [], lifts = [], cutter = null;
  let lesson = null, taught = false, read = false;
  let looked = null;        // the view going over to the paper
  let landed = null;        // the last landing of the Ember Orb taken note of
  let stood = new Set();    // the pedals under him
  let room = -1, inRoom = 0, asked = null, waited = [];

  // ---------- The type bed and the paper ----------
  function makeRooms() {
    for (const r of rooms) for (const rect of r.rects) setSolid(rect, false);
    rooms = (level.printing?.rooms ?? []).map((r) => ({
      ...r, bed: {}, print: null, rects: [], last: null, struck: null, due: null,
      crab: r.home ? { x: r.home, mode: 'home', what: null, target: r.home, t: 0, dazed: 0, hitBy: -1, moving: false, walked: 0 } : null,
    }));
    landed = heavy.landedAt;
    stood = new Set();
  }

  // Where a thing stands on the paper.
  const onPaper = (r, id) => (id === 'box' ? r.box : id === 'cap' ? r.cap + 12 : r.cols[id]);
  const floorOf = (r) => r.floor ?? 440; // a press may stand on an upper floor

  function printed(r) {
    const out = [];
    if (!r.print) return out;
    for (const [id, cx] of Object.entries(r.cols)) {
      const n = r.print[id] ?? 0;
      if (n && r.struck !== id) out.push({ id, rect: [cx - LEDGE / 2, floorOf(r) - NOTCH * n, LEDGE, THICK] });
    }
    if (r.box && r.struck !== 'box') out.push({ id: 'box', rect: [r.box - 34, 122, 68, 60] });
    // The great capital runs from the ceiling: there is no way over it.
    if (r.cap && r.struck !== 'cap') out.push({ id: 'cap', rect: [r.cap, -600, 24, 862] }); // its foot clears a head jumping from the floor
    return out;
  }

  function rebuild(r) {
    const want = printed(r).map((p) => p.rect);
    const same = (a, b) => a.every((v, i) => v === b[i]);
    for (const rect of r.rects) {
      if (want.some((w) => same(w, rect))) continue;
      setSolid(rect, false);
      // Whatever lay on it falls.
      if (heavy.state === 'resting' && Math.abs(heavy.y + heavy.r - rect[1]) < 5 && heavy.x > rect[0] - 8 && heavy.x < rect[0] + rect[2] + 8) {
        Object.assign(heavy, { state: 'flying', vx: 0, vy: 0, r: ORB_FLY_RADIUS });
      }
    }
    r.rects = want.map((w) => r.rects.find((rect) => same(w, rect)) ?? w);
  }

  function strike(r, id) {
    if (id in r.cols) r.bed[id] = ((r.bed[id] ?? 0) + 1) % 4; // from the third notch it drops home
    r.last = id;
    sound.play('clack');
  }

  function pull(r, watch = true) {
    if (r.due) return;
    r.due = { t: 0, bed: { ...r.bed } };
    sound.play('slam');
    if (watch) looked = { t: 0, right: r.right, hold: r.crab && r.last ? 4.2 : 2 };
  }

  // The ember come to rest: which key or press seal it lies on.
  function landing() {
    if (heavy.state !== 'resting' || heavy.landedAt === landed) return;
    landed = heavy.landedAt;
    const feet = heavy.y + heavy.r;
    let best = null;
    for (const r of rooms) {
      for (const k of [...r.keys.filter((key) => !key.tread), ...r.press]) {
        const far = Math.abs(heavy.x - k.x);
        if (far < 46 && Math.abs(feet - k.y) < 10 && (!best || far < best.far)) best = { r, k, far };
      }
    }
    if (!best) return;
    if (best.k.id) strike(best.r, best.k.id);
    else pull(best.r);
  }

  // A pedal under a cage: only a foot can reach it.
  function treading() {
    for (const r of rooms) {
      for (const k of r.keys) {
        if (!k.tread) continue;
        const on = !!objects.switches[k.seal]?.pressed;
        if (on && !stood.has(k.seal)) strike(r, k.id);
        if (on) stood.add(k.seal);
        else stood.delete(k.seal);
      }
    }
  }

  function presswork(r, dt) {
    if (r.due) {
      r.due.t += dt;
      if (r.due.t >= FALL + FLY) {
        r.print = r.due.bed;
        r.struck = null;
        r.due = null;
        rebuild(r);
        sound.play('page');
        const c = r.crab;
        if (c && r.last) Object.assign(c, { mode: 'go', what: r.last, target: onPaper(r, r.last), t: 0 });
      }
    }
    // Nothing is printed inside him: it waits until he is clear.
    for (const rect of r.rects) if (!level.solids.includes(rect) && !playerOverlaps(rect)) setSolid(rect, true);
  }

  // ---------- The Corrector ----------
  function scuttle(r, dt) {
    const c = r.crab;
    if (!c) return;
    c.moving = false;
    c.dazed = Math.max(0, c.dazed - dt);
    const body = [c.x - 24, 400, 48, 40];
    // Armoured: a thrown light breaks on it, a shielded one glances off.
    deflect(...body, 'clack');
    if (heavy.state === 'flying' && c.hitBy !== heavy.throws && touches(heavy, ...body)) {
      c.hitBy = heavy.throws;
      c.dazed = 2.5;
      heavy.vx *= -0.3;
      sound.play('slam');
    }
    const barred = orb.state === 'resting' && touches(orb, c.x - 34, 392, 68, 48);
    if (barred && !vault.has('shield')) orb.shatter();

    const mid = player.x + player.w / 2, [from, to] = r.ground;
    const prey = c.mode === 'home' && !player.dead && mid > from && mid < to && player.y + player.h > 400;
    const goal = c.mode === 'go' ? c.target : c.mode === 'strike' ? c.x : prey ? mid : r.home;
    if (!c.dazed && !(barred && vault.has('shield'))) {
      const pace = (c.mode === 'go' ? SCUTTLE : PROWL) * dt;
      const step = Math.sign(goal - c.x) * Math.min(pace, Math.abs(goal - c.x));
      if (Math.abs(step) > 0.2) {
        c.x += step;
        c.walked += Math.abs(step);
        c.moving = true;
        c.facing = Math.sign(step);
      }
      if (c.mode === 'go' && Math.abs(c.x - c.target) < 1) {
        c.mode = 'strike';
        c.t = 0;
        sound.play('clack');
      } else if (c.mode === 'strike' && (c.t += dt) > STRIKE) {
        r.struck = c.what;
        c.mode = 'home';
        rebuild(r);
        sound.play('page');
      }
    }
    if (!c.dazed && playerOverlaps([c.x - 20, 410, 40, 30])) player.hurt();
  }

  // ---------- The paper lifts ----------
  function makeLifts() {
    for (const l of lifts) setSolid(l.rect, false);
    lifts = (level.printing?.lifts ?? []).map((l) => ({ ...l, rect: [l.x, 440, l.w, THICK], want: 440, still: 0, wait: 0, armed: false }));
    for (const l of lifts) setSolid(l.rect, true);
  }

  function ride(l, dt) {
    const y = l.rect[1], feet = player.y + player.h, mid = player.x + player.w / 2;
    const on = !player.dead && player.grounded && Math.abs(feet - y) < 3 && mid > l.x && mid < l.x + l.w;
    if (l.pan) l.want = objects.switches[level.printing.pan]?.pressed ? l.high : 440;
    else {
      // It takes only one who walks onto it, not one who drops on it from above.
      if (!on && player.grounded && feet > 436) l.armed = true;
      if (!on && player.grounded && feet < 420) l.armed = false;
      l.still = on && !input.direction && Math.abs(player.vx) < 20 ? l.still + dt : 0;
      if (l.still > STILL && l.armed && y === 440) { l.want = l.high; l.armed = false; sound.play('gate'); }
      l.wait = y === l.high && !on ? l.wait + dt : 0;
      if (l.wait > 1.5) l.want = 440;
    }
    const step = Math.sign(l.want - y) * Math.min(LIFT * dt, Math.abs(l.want - y));
    if (!step) return;
    // Coming down, it waits for one who stands under it.
    if (step > 0 && !on && playerOverlaps([l.x, y + step, l.w, THICK])) return;
    l.rect[1] = y + step;
    if (on) {
      player.y = l.rect[1] - player.h;
      player.vy = 0;
      player.peak = l.rect[1];
    }
    if (heavy.state === 'resting' && Math.abs(heavy.y + heavy.r - y) < 5 && heavy.x > l.x && heavy.x < l.x + l.w) heavy.y += step;
  }

  // ---------- The paper guillotine ----------
  function makeCutter() {
    if (cutter) setSolid(cutter.rect, false);
    const g = level.printing?.cutter;
    cutter = g ? { ...g, t: 0, k: 0, by: g.top, held: false, rect: [g.x, g.y, 0, THICK] } : null;
  }
  function chop(dt) {
    const g = cutter;
    if (!g) return;
    const head = () => [g.x - 12, g.by - 8, 40, 62];
    g.held = orb.state === 'resting' && vault.has('shield') && touches(orb, ...head());
    if (!g.held) g.t = (g.t + dt) % 2.6;
    const low = g.y - 46;
    const was = g.by;
    g.by = g.t < 1.7 ? g.top : g.t < 1.9 ? mix(g.top, low, (g.t - 1.7) / 0.2) : g.t < 2.15 ? low : mix(low, g.top, (g.t - 2.15) / 0.45);
    if (was < low && g.by === low && Math.abs(player.x - g.x) < 600) sound.play('thud');
    if (!vault.has('shield') && ['flying', 'resting', 'returning'].includes(orb.state) && touches(orb, g.x - 8, g.by, 26, 46)) orb.shatter();
    if (!g.held && g.by >= was && g.t >= 1.7 && g.t < 2.15 && playerOverlaps([g.x - 4, g.by + 8, 16, 38])) player.hurt();
    const k = clamp01(g.k + (g.held ? dt : -dt / 1.2));
    if (k === g.k) return;
    if (!g.k && k) sound.play('page');
    g.k = k;
    g.rect[2] = (g.to - g.x) * k;
    setSolid(g.rect, k > 0 && !playerOverlaps(g.rect));
  }

  // ---------- What the press does, shown once ----------
  // She pushes up one block and hangs on the press bar, and a ledge comes out at
  // the far end of the paper.
  function teach(dt) {
    const L = level.printing.lesson;
    if (!L) return;
    const r = rooms[0];
    if (!lesson) {
      const mid = player.x + player.w / 2;
      if (taught || player.dead || !player.grounded || mid < L.from || mid > L.to) return;
      lesson = { t: 0 };
      taught = true;
      sound.play('shimmer');
      return;
    }
    const was = lesson.t;
    lesson.t += dt;
    if (was < 1.2 && lesson.t >= 1.2) strike(r, L.key);
    if (was < 2.7 && lesson.t >= 2.7) pull(r, false);
    if (was < 4 && lesson.t >= 4) sound.play('reveal');
    if (lesson.t >= LESSON) lesson = null;
  }

  // ---------- The camera and her help ----------
  const ROOMS = [
    { from: 60, to: 1164, say: [380, 424] },
    { from: 1300, to: 2304, say: [1690, 424] },
    { from: 2440, to: 3718, say: [2550, 424] },
    { from: 5460, to: 6660, say: [5960, 244] },
    { from: 6860, to: 7600, say: [7420, 424] },
  ];
  function stuck(dt) {
    if (level.lamp) return; // the tower has its own
    const now = ROOMS.findIndex((r) => player.x > r.from && player.x < r.to);
    if (now !== room) { room = now; asked = null; }
    else if (room >= 0) waited[room] = (waited[room] ?? 0) + dt;
    inRoom = room >= 0 ? waited[room] ?? 0 : 0;
    if (asked && (asked.t += dt) > 8) { asked = null; inRoom = waited[room] = 0; }
  }

  function camera(mine) {
    if (!here()) return null;
    const most = level.width - view.width;
    const over = (right) => Math.max(mine, Math.min(right - view.width, most));
    if (lesson) {
      const k = span(lesson.t, 2.1, 2.9) * (1 - span(lesson.t, LESSON - 0.9, LESSON));
      return Math.round(mix(mine, over(level.printing.lesson.right), k));
    }
    if (!looked) return null;
    const k = span(looked.t, 0, 0.6) * (1 - span(looked.t, looked.hold, looked.hold + 0.8));
    return Math.round(mix(mine, over(looked.right), k));
  }

  // ---------- The last door ----------
  const scene = () => (gate.state !== 'open' ? null : read || gate.quiet ? 99 : gate.openFor);
  const playing = () => here() && level.printing.sheet !== undefined && !read && gate.state === 'open' && !gate.quiet;
  function sounds(dt) {
    const at = gate.openFor;
    for (const [when, name] of [[0.8, 'slam'], [1.6, 'page'], [2.4, 'page'], [6, 'memory']]) {
      if (at >= when && at - dt < when) sound.play(name);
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
  function shape(c, pts, fill) {
    c.fillStyle = fill;
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
  }
  const seen = (x, wide = 300) => x > cameraX() - wide && x < cameraX() + view.width + wide;

  // The sign a key and its print share.
  function mark(c, id, x, y, colour) {
    if (id === 'a' || id === 'p') disc(c, x, y, 7, colour);
    else if (id === 'b' || id === 'q') shape(c, [[x, y - 8], [x + 8, y + 6], [x - 8, y + 6]], colour);
    else if (id === 'c') box(c, x - 6, y - 6, 12, 12, colour);
    else if (id === 'd') shape(c, [[x, y - 9], [x + 8, y], [x, y + 9], [x - 8, y]], colour);
    else if (id === 'box') { line(c, [[x - 7, y - 7], [x + 7, y + 7]], colour, 3.5); line(c, [[x + 7, y - 7], [x - 7, y + 7]], colour, 3.5); }
    else { // the great capital, a letter seen from behind
      line(c, [[x + 5, y - 9], [x + 5, y + 9]], colour, 3.5);
      line(c, [[x + 5, y - 9], [x - 3, y - 9], [x - 6, y - 4], [x - 3, y + 1], [x + 5, y + 1]], colour, 3.5);
      line(c, [[x - 1, y + 1], [x - 6, y + 9]], colour, 3.5);
    }
  }

  const drop = (c, x, y) => { // red ink: this one was inked last
    shape(c, [[x, y - 9], [x + 5, y - 1], [x - 5, y - 1]], '#d8463a');
    disc(c, x, y, 5, '#d8463a');
  };

  // A sheet hung up to dry, with one of her drawings the wrong way round.
  function hung(c, x, y, kind, ink = 1) {
    line(c, [[x - 44, y - 6], [x, y + 2], [x + 44, y - 6]], 'rgba(160, 145, 115, 0.5)', 1.5);
    box(c, x - 26, y, 52, 64, 'rgba(214, 200, 164, 0.5)', 'rgba(90, 76, 52, 0.6)', 1.5);
    for (const way of [-1, 1]) box(c, x + way * 18 - 3, y - 5, 6, 10, '#8a6a42');
    c.save();
    c.globalAlpha *= 0.75 * ink;
    const red = '#b8463a';
    if (kind === 0) { // a house, its door and chimney on the wrong sides
      line(c, [[x - 14, y + 52], [x - 14, y + 30], [x, y + 16], [x + 14, y + 30], [x + 14, y + 52], [x - 14, y + 52]], red, 2);
      line(c, [[x - 9, y + 25], [x - 9, y + 15]], red, 2);
      line(c, [[x - 9, y + 52], [x - 9, y + 40], [x - 2, y + 40], [x - 2, y + 52]], red, 2);
    } else if (kind === 1) { // herself, waving with the wrong hand
      disc(c, x, y + 20, 7, null, red, 2);
      line(c, [[x, y + 27], [x - 11, y + 45], [x + 11, y + 45], [x, y + 27]], red, 2);
      line(c, [[x - 5, y + 45], [x - 5, y + 55]], red, 2);
      line(c, [[x + 5, y + 45], [x + 5, y + 55]], red, 2);
      line(c, [[x - 5, y + 33], [x - 15, y + 24]], red, 2);
    } else { // two letters she could never get round
      line(c, [[x + 12, y + 16], [x + 12, y + 44], [x - 2, y + 44]], red, 3);
      line(c, [[x - 6, y + 20], [x - 16, y + 20], [x - 16, y + 34], [x - 6, y + 34], [x - 6, y + 20], [x - 6, y + 52]], red, 3);
    }
    c.restore();
  }

  function walls(c) {
    level.printing.hung.forEach(([x, y], i) => { if (seen(x)) hung(c, x, y, i % 3); });
  }

  // The paper of one room, with what the press has put on it.
  // The paper lies under all its columns; a column far from the rest has its own.
  function paper(c, r) {
    const xs = [...Object.values(r.cols), r.box, r.cap].filter((v) => v !== undefined);
    const floor = floorOf(r);
    for (const [from, to] of r.sheets ?? [[Math.min(...xs) - 60, Math.max(...xs) + 60]]) sheetOf(c, floor, from, to);
    for (const p of printed(r)) block(c, p);
    struckOut(c, r, floor);
  }
  function sheetOf(c, floor, from, to) {
    if (!seen((from + to) / 2, (to - from) / 2 + 100)) return;
    box(c, from, floor - 328, to - from, 328, 'rgba(220, 208, 172, 0.13)', 'rgba(190, 168, 120, 0.35)', 1.5);
    for (const end of [floor - 336, floor - 4]) {
      box(c, from - 10, end, to - from + 20, 9, '#7a5a34', '#2a1c08', 1);
      for (const x of [from - 10, to + 10]) disc(c, x, end + 4.5, 7, '#b08d57', '#2a1c08', 1.5);
    }
    c.save();
    c.setLineDash([3, 10]);
    for (const y of [floor - 90, floor - 180, floor - 270]) line(c, [[from + 6, y], [to - 6, y]], 'rgba(230, 214, 170, 0.35)', 1.5);
    c.restore();
  }
  function block(c, p) {
      const [x, y, w, h] = p.rect;
      if (p.id === 'box') {
        box(c, x, y, w, h, '#15121c', '#d9cfb4');
        mark(c, 'box', x + w / 2, y + h / 2, '#d9cfb4');
      } else if (p.id === 'cap') {
        box(c, x, 40, w, 222, '#15121c', '#d9cfb4');
        for (const end of [40, 252]) box(c, x - 9, end, w + 18, 10, '#15121c', '#d9cfb4', 1.5);
        line(c, [[x + w / 2, -600], [x + w / 2, 40]], '#15121c', 12); // the rod it hangs from
        mark(c, 'cap', x + w / 2, 150, '#d9cfb4');
      } else {
        box(c, x, y, w, h, '#efe6cc', '#6a5c3c', 1.5);
        box(c, x + 2, y + h - 5, w - 4, 4, '#1a1522');
        mark(c, p.id, x + w / 2, y + 30, '#efe6cc');
      }
  }
  // Where it has struck one out.
  function struckOut(c, r, floor) {
    if (r.print && r.struck) {
      const id = r.struck, x = onPaper(r, id);
      const y = id === 'box' ? 152 : id === 'cap' ? 150 : floor - NOTCH * (r.print[id] ?? 0) + 7;
      const h = id === 'cap' ? 120 : id === 'box' ? 30 : 10;
      if (id in r.cols && !r.print[id]) return;
      line(c, [[x - 34, y - h], [x + 34, y + h]], '#d8463a', 4);
      line(c, [[x + 34, y - h], [x - 34, y + h]], '#d8463a', 4);
      line(c, [[x - 36, y], [x + 36, y - 3]], '#d8463a', 3);
    }
  }

  // The type: a key in the floor, and its block on a rail above head height.
  function type(c, r) {
    for (const k of r.keys) {
      if (!seen(k.x, 80)) continue;
      const jammed = !(k.id in r.cols), n = r.bed[k.id] ?? 0;
      const down = objects.switches[k.seal]?.pressed ? 3 : 0;
      box(c, k.x - 26, k.y - 3, 52, 5, '#241a10');
      box(c, k.x - 22, k.y - 9 + down, 44, 9 - down, jammed ? '#8a4a2c' : '#c79a4a', '#2a1c08', 1.5);
      const top = k.y - 104 - (jammed ? 0 : n * 22);
      if (!jammed) {
        line(c, [[k.x, k.y - 40], [k.x, k.y - 150]], 'rgba(176, 141, 87, 0.45)', 4); // its rail
        for (let i = 0; i < 4; i++) line(c, [[k.x - 6, k.y - 80 - i * 22], [k.x + 6, k.y - 80 - i * 22]], 'rgba(176, 141, 87, 0.6)', 2);
      }
      box(c, k.x - 17, top, 34, 30, jammed ? '#9c6f4a' : '#dcc794', '#2a1c08', 2);
      mark(c, k.id, k.x, top + 15, jammed ? '#2a1408' : '#2b2118');
      if (jammed) for (const [dx, dy] of [[-12, 5], [12, 5], [-12, 25], [12, 25]]) disc(c, k.x + dx, top + dy, 2, '#5a2c18'); // rusted fast
      if (r.last === k.id && r.crab) drop(c, k.x + 22, top + 2);
      if (k.tread) { // caged: an ember would only rattle off it
        for (let i = -2; i <= 2; i++) line(c, [[k.x + i * 14, k.y - 142], [k.x + i * 14, k.y - 108]], '#c9a266', 2);
        c.strokeStyle = '#c9a266'; c.lineWidth = 5;
        c.beginPath(); c.ellipse(k.x, k.y - 108, 32, 38, 0, Math.PI, Math.PI * 2); c.stroke();
      }
    }
  }

  // The hand press: two posts, a screw, and a plate that slams down.
  function press(c, r, p) {
    if (!seen(p.x, 80)) return;
    const at = r.due ? r.due.t : 99;
    const down = at < FALL ? ease(at / FALL) : at < FALL + 0.3 ? 1 : at < FALL + 0.6 ? 1 - ease((at - FALL - 0.3) / 0.3) : 0;
    const y = p.y;
    for (const way of [-1, 1]) line(c, [[p.x + way * 32, y], [p.x + way * 32, y - 118]], '#5a4426', 7);
    line(c, [[p.x - 36, y - 118], [p.x + 36, y - 118]], '#7a5a34', 11);
    const plate = y - 84 + down * 68;
    line(c, [[p.x, y - 118], [p.x, plate]], '#b08d57', 6);
    box(c, p.x - 24, plate, 48, 11, '#b08d57', '#2a1c08', 1.5);
    line(c, [[p.x - 30, y - 128], [p.x + 30, y - 128]], '#d9ae57', 4); // the bar she hangs on
    for (const way of [-1, 1]) disc(c, p.x + way * 30, y - 128, 5, '#d9ae57');
    const pressed = objects.switches[p.seal]?.pressed;
    box(c, p.x - 24, y - 8 + (pressed ? 4 : 0), 48, 8 - (pressed ? 4 : 0), pressed ? '#ffb070' : '#9a3a28', '#2a0c08', 1.5);
    disc(c, p.x, y + 13, 10, '#2a1c08', '#d9ae57', 2);
    for (let n = 0; n < 4; n++) {
      const a = (n / 4) * Math.PI * 2;
      line(c, [[p.x, y + 13], [p.x + Math.cos(a) * 8, y + 13 + Math.sin(a) * 8]], '#d9ae57', 1.5);
    }
  }

  // The ink on its way from each lifted block to where it will stand.
  function flying(c, r) {
    if (!r.due || r.due.t < FALL) return;
    const floor = floorOf(r);
    const k = clamp01((r.due.t - FALL) / FLY);
    for (const key of r.keys) {
      const n = r.due.bed[key.id] ?? 0;
      if (!(key.id in r.cols) || !n) continue;
      const from = { x: key.x, y: key.y - 89 - n * 22 }, to = { x: r.cols[key.id], y: floor - NOTCH * n };
      const at = (j) => ({ x: mix(from.x, to.x, j), y: mix(from.y, to.y, j) - Math.sin(j * Math.PI) * 90 });
      for (let i = 0; i < 6; i++) {
        const p = at(clamp01(k - i * 0.03));
        disc(c, p.x, p.y, 7 - i, `rgba(26, 20, 40, ${0.9 - i * 0.12})`);
      }
      const p = at(k);
      glow(c, p.x, p.y, 22, '190, 160, 255', 0.6);
      mark(c, key.id, p.x, p.y, '#efe6cc');
    }
  }

  function lift(c, l) {
    if (!seen(l.x, 120)) return;
    const [x, y, w] = l.rect;
    for (const px of [x + 4, x + w - 4]) line(c, [[px, -600], [px, y + 4]], 'rgba(190, 168, 120, 0.55)', 2);
    box(c, x, y, w, 6, '#efe6cc', '#6a5c3c', 1);
    box(c, x + 3, y + 6, w - 6, 8, '#b08d57', '#2a1c08', 1);
    for (const px of [x + 4, x + w - 4]) disc(c, px, y + 2, 4, '#d9ae57', '#2a1c08', 1);
  }

  // The counterweight and its pan.
  function counter(c) {
    const s = objects.switches[level.printing.pan], l = lifts.find((q) => q.pan);
    if (!s || !l || !seen(s.rect[0], 300)) return;
    const [x, y, w, h] = s.rect, cx = x + w / 2;
    const up = (440 - l.rect[1]) / (440 - l.high);
    line(c, [[cx, y + h + 20], [l.x + 4, y + h + 20], [l.x + 4, y + h]], s.pressed ? '#ffe2a0' : '#a8823c', s.pressed ? 3 : 2);
    line(c, [[cx, y + h], [cx, y + h + 20]], s.pressed ? '#ffe2a0' : '#a8823c', s.pressed ? 3 : 2);
    line(c, [[l.x + l.w + 20, -600], [l.x + l.w + 20, 60 + (1 - up) * 20]], '#8f866f', 2);
    box(c, l.x + l.w + 6, 60 + (1 - up) * 20 + up * 300, 28, 40, '#5a4426', '#2a1c08');
    box(c, x - 4, y + h - 3, w + 8, 4, '#3a2026');
    box(c, x, y + (s.pressed ? 4 : 0), w, h - (s.pressed ? 4 : 0), s.pressed ? '#ffb070' : '#b85a2c');
  }

  function guillotine(c) {
    const g = cutter;
    if (!g || !seen(g.x, 700)) return;
    // The roll the paper bridge comes off, and the way it will lie.
    c.save();
    c.setLineDash([3, 12]);
    line(c, [[g.x, g.y + 7], [g.to, g.y + 7]], 'rgba(230, 214, 170, 0.4)', 2);
    c.restore();
    if (g.k > 0) {
      const w = (g.to - g.x) * g.k;
      box(c, g.x, g.y, w, 10, '#efe6cc', '#6a5c3c', 1);
      for (let x = g.x + 30; x < g.x + w - 10; x += 48) line(c, [[x, g.y + 3], [x + 18, g.y + 3]], '#8a7c5c', 1.5);
    }
    disc(c, g.x - 16, g.y + 14, 13 - 4 * g.k, '#efe6cc', '#6a5c3c');
    disc(c, g.x - 16, g.y + 14, 3, '#6a5c3c');
    for (const px of [g.x - 9, g.x + 17]) line(c, [[px, g.top - 40], [px, g.y + 4]], '#5a4426', 6);
    line(c, [[g.x - 13, g.top - 40], [g.x + 21, g.top - 40]], '#7a5a34', 10);
    line(c, [[g.x + 4, g.top - 40], [g.x + 4, g.by]], '#8f866f', 2);
    if (g.held) glow(c, g.x + 4, g.by + 22, 60, '143, 227, 232', 0.6);
    shape(c, [[g.x - 6, g.by], [g.x + 14, g.by], [g.x + 14, g.by + 46], [g.x - 6, g.by + 24]], '#aab2bd');
    line(c, [[g.x - 6, g.by + 24], [g.x + 14, g.by + 46]], '#eef3f8', 2.5);
  }

  function rain(c, time) {
    for (const [x, high, w, bottom] of level.drips) {
      const top = Math.max(high, -260);
      for (let i = 30; i < w; i += 78) {
        const sx = x + i + Math.sin(i * 1.7) * 16;
        if (!seen(sx, 20)) continue;
        for (let n = 0; n < 3; n++) {
          const p = (time * 0.4 + n / 3 + i * 0.013) % 1, sy = mix(top, bottom - 20, p);
          line(c, [[sx, sy], [sx, sy + 12]], 'rgba(170, 140, 255, 0.36)', 2);
        }
      }
    }
  }

  // Low brass, a hooked tail, and a pen nib wet with red for a sting.
  function crab(c, r, time) {
    const q = r.crab;
    if (!q || !seen(q.x, 80)) return;
    const dir = q.facing ?? -1, y = 440, sag = q.dazed ? 5 : 0;
    const striking = q.mode === 'strike' ? Math.sin(Math.min(1, q.t / STRIKE) * Math.PI) : 0;
    c.save();
    c.translate(q.x, y);
    c.scale(dir, 1);
    for (let n = 0; n < 4; n++) {
      const x = -18 + n * 11, lift = q.moving ? Math.max(0, Math.sin(q.walked / 7 + n * 2.1)) * 5 : 0;
      line(c, [[x, -14 + sag], [x + (n < 2 ? -8 : 8), -9 + sag - lift], [x + (n < 2 ? -11 : 11), -lift]], '#6e5226', 3);
    }
    shape(c, [[-24, -12 + sag], [-16, -27 + sag], [12, -28 + sag], [24, -14 + sag], [12, -8 + sag], [-16, -8 + sag]], '#b8893e');
    for (const x of [-10, 0, 10]) line(c, [[x, -26 + sag], [x + 2, -10 + sag]], '#6e5226', 1.5);
    for (const way of [0, 7]) line(c, [[20, -15 + sag], [31, -22 + sag - way], [38, -17 + sag - way]], '#c79a4a', 4); // claws
    const tip = { x: 16 + striking * 14, y: -58 + sag + striking * 40 };
    line(c, [[-20, -18 + sag], [-34, -36 + sag], [-26, -56 + sag], [-6, -64 + sag], [tip.x - 8, tip.y - 6]], '#b8893e', 7);
    shape(c, [[tip.x - 12, tip.y - 12], [tip.x + 12, tip.y + 4], [tip.x - 6, tip.y + 2]], '#e4e0d4');
    shape(c, [[tip.x + 12, tip.y + 4], [tip.x + 1, tip.y - 3], [tip.x - 1, tip.y + 3]], '#d8463a');
    if (!q.dazed) {
      for (const x of [14, 20]) { disc(c, x, -20, 2.4, '#ff6a4a'); }
      glow(c, 18, -20, 13, '255, 90, 60', 0.6 + 0.2 * Math.sin(time * 6));
    }
    c.restore();
    if (q.dazed) for (let n = 0; n < 3; n++) {
      const a = time * 5 + n * 2.09;
      disc(c, q.x + Math.cos(a) * 16, y - 72 + Math.sin(a) * 5, 2.4, '#ffd9a0');
    }
  }

  // Her, showing it.
  function herLesson(c, time) {
    const L = level.printing.lesson, at = lesson.t;
    const shown = span(at, 0.3, 0.9) * (1 - span(at, LESSON - 0.8, LESSON - 0.1));
    if (shown <= 0) return;
    const key = rooms[0].keys.find((k) => k.id === L.key), seal = rooms[0].press[0];
    const k = span(at, 1.7, 2.3);
    const x = mix(key.x + 24, seal.x + 24, k);
    const hang = at > 2.4 && at < 3.4 ? Math.sin(Math.min(1, (at - 2.4) / 0.5) * Math.PI / 2) * 26 : 0;
    waking.girl(c, x, 440 - hang, shown, time, at < 1.7 ? -1 : at < 3.4 ? -1 : 1);
    c.save();
    c.globalAlpha = shown;
    const words = t('Backwards. Like my letters.');
    inkwells.write(c, words, level.printing.lesson.say, 250, span(at, 4, 5.3), '#d8f1ff', 'rgba(120, 205, 255, 0.95)');
    c.restore();
  }

  function herHelp(c, time) {
    const r = ROOMS[room];
    if (!r) return;
    const at = asked.t, shown = span(at, 0, 0.5) * (1 - span(at, 7, 8)), drawn = span(at, 0.6, 2);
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

  // The great press's last sheet: one word, backwards, with a letter missing.
  function greatSheet(c, time) {
    const x = level.printing.sheet;
    if (x === undefined || !seen(x, 300)) return;
    for (const px of [x - 130, x + 130]) line(c, [[px, -600], [px, 150]], '#5a4426', 5);
    box(c, x - 140, 150, 280, 130, 'rgba(226, 214, 180, 0.85)', '#6a5c3c', 2);
    for (const way of [-1, 1]) {
      const lx = x + way * 84;
      line(c, [[lx, 180], [lx, 250]], '#1d1826', 13);
      for (const y of [180, 250]) line(c, [[lx - 18, y], [lx + 18, y]], '#1d1826', 7);
    }
    c.save();
    c.setLineDash([6, 7]);
    c.strokeStyle = 'rgba(80, 66, 44, 0.75)';
    c.lineWidth = 2;
    c.strokeRect(x - 28, 176, 56, 78);
    c.restore();
    const t0 = scene();
    // She keeps the block behind her back, and will not give it yet.
    if (t0 === null) {
      const gx = x + 180;
      waking.girl(c, gx, 440, 0.95, time, -1);
      box(c, gx + 9, 414, 15, 15, '#dcc794', '#2a1c08', 1.5);
    }
  }

  // Every sheet by the door prints at once as it opens.
  function doorSheets(c) {
    if (level.printing.sheet === undefined) return;
    const at = scene(), x = level.memory.rect[0];
    const ink = at === null ? 0 : span(at, 0.8, 1.2);
    [-460, -370, -280, -190, 150].forEach((dx, i) => {
      if (seen(x + dx)) hung(c, x + dx, 40 + (i % 2) * 24, (i + 1) % 3, ink);
    });
  }

  return {
    press(i, rect, weighed) {
      if (!here()) return undefined;
      const tread = level.printing.rooms.some((r) => r.keys.some((k) => k.tread && k.seal === i));
      return tread ? player.grounded && playerOverlaps(rect) : weighed;
    },
    // The fragment behind the black box is not to be had while it is printed.
    shut(i) {
      if (!here() || i !== level.printing.hidden?.fragment) return false;
      const r = rooms[level.printing.hidden.room];
      return !!r?.print && r.struck !== 'box';
    },
    camera,
    ask() { if (room >= 0) asked = { t: 0 }; },
    get watching() { return here() && !!lesson; },
    // A jump or a throw cuts her showing short; the print still happens.
    hurry() {
      if (!lesson || lesson.t < 0.4) return;
      const r = rooms[0];
      if (lesson.t < 1.2) strike(r, level.printing.lesson.key);
      if (lesson.t < 2.7) pull(r, false);
      lesson = null;
    },
    get wantsHelp() { return room >= 0 && inRoom > STUCK && !asked; },
    get lasts() { return playing() ? SCENE : 0; },
    // How far the view looks up, for one standing on the paper loft.
    rise() {
      if (!here()) return 0;
      const feet = player.y + player.h;
      return feet < 130 ? 60 + Math.max(0, view.top) * 0.8 : 0;
    },

    load() {
      for (const r of rooms) for (const rect of r.rects) setSolid(rect, false);
      for (const l of lifts) setSolid(l.rect, false);
      if (cutter) setSolid(cutter.rect, false);
      rooms = [];
      lifts = [];
      cutter = null;
      lesson = looked = asked = null;
      taught = false;
      waited = [];
      room = -1;
      inRoom = 0;
      if (!level.printing) return;
      read = objects.doorOpened(level.index);
      taught = read; // a level once passed has taught what it had to
      makeRooms();
      makeLifts();
      makeCutter();
    },
    // At the start and after a death.
    reset() {
      if (!here()) return;
      makeRooms();
      makeLifts();
      makeCutter();
      lesson = looked = asked = null;
    },
    // Before the hero moves, so that what carries him has already gone.
    update(dt) {
      if (!here()) return;
      for (const l of lifts) ride(l, dt);
      landing();
      treading();
      for (const r of rooms) { presswork(r, dt); scuttle(r, dt); }
      chop(dt);
      teach(dt);
      if (looked && (looked.t += dt) > looked.hold + 0.8) looked = null;
      stuck(dt);
      if (playing()) sounds(dt);
    },

    // The paper and the sheets, behind everything that is picked up.
    under(c, time) {
      if (!here()) return;
      walls(c);
      doorSheets(c);
      greatSheet(c, time);
      for (const r of rooms) paper(c, r);
    },
    // The machines, behind the hero.
    fixtures(c, time) {
      if (!here()) return;
      for (const r of rooms) {
        for (const p of r.press) press(c, r, p);
        type(c, r);
      }
      for (const l of lifts) lift(c, l);
      counter(c);
      guillotine(c);
      if (!level.lamp) rain(c, time);
    },
    // The creature and Iri, before him.
    over(c, time) {
      if (!here()) return;
      for (const r of rooms) { crab(c, r, time); flying(c, r); }
      if (lesson) herLesson(c, time);
      if (asked) herHelp(c, time);
      const at = scene();
      if (level.printing.sheet !== undefined && at !== null && at !== 99) {
        const shown = span(at, 2, 2.6) * (1 - span(at, SCENE - 0.8, SCENE));
        if (shown > 0) waking.girl(c, level.memory.rect[0] - 240, 200, shown, time, 1);
      }
    },

    // For trying things out from the console.
    get state() {
      return {
        rooms: rooms.map((r) => ({ bed: { ...r.bed }, print: r.print && { ...r.print }, last: r.last, struck: r.struck, crab: r.crab && [Math.round(r.crab.x), r.crab.mode] })),
        lifts: lifts.map((l) => Math.round(l.rect[1])), bridge: cutter && +cutter.k.toFixed(2), lesson: lesson && +lesson.t.toFixed(1), room,
      };
    },
  };
})();
