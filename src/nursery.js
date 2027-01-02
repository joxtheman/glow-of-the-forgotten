// Level 19: the children's wing. A Shade with a bench of its own in the room is
// not sent up in light when it is named: it is a child again, walks straight home
// from that spot, and where the child has walked there is floor. A school bell
// puts them back if that has left no way on. The Jacks are here too.
const nursery = (() => {
  const PACE = 170;                // how fast a child walks home
  const SLOPE = 0.8;               // any steeper and the way cannot be climbed
  const SIGHT = 130, CHEST = 30;   // how near wakes a Jack; how high its chest is
  const RISE = 210;                // how high the bare spring throws him
  const NOTICE = 2.5;              // how long before the bell sees there is no way on
  const LESSON = 5.6;              // how long her walk takes to show
  const STUCK = 150;               // seconds in one room before she offers her help

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const mix = (a, b, k) => a + (b - a) * k;
  const ease = (v) => { const k = clamp01(v); return k * k * (3 - 2 * k); };
  const span = (at, from, to) => ease((at - from) / (to - from));
  const here = () => !!level.nursery && !level.relic;

  let rooms = [], jacks = [], springs = [], chests = [];
  let demo = null, read = false, sitting = 0;
  let job = null;               // the bell, looking for a way on, a little each frame
  let room = -1, inRoom = 0, asked = null, waited = [];

  // ---------- The children ----------
  function hide(i) {
    const s = enemies.shades[i];
    if (s) Object.assign(s, { gone: true, fade: 0 });
  }
  function revive(i) {
    const s = enemies.shades[i];
    if (s) Object.assign(s, { x: s.homeX, y: s.homeY, gone: false, fade: 0, met: false, saw: false, lit: false, shudder: 0, fury: 0, trail: [] });
  }

  function makeRooms(keep) {
    rooms = (level.nursery?.rooms ?? []).map((r, n) => {
      const old = keep ? rooms[n] : null;
      // A room behind him keeps its ways, but only good ones: one on its way back
      // or too steep is a Shade again, and the bell looks over the rest anew.
      if (old?.passed) {
        for (const k of old.kids) {
          if (k.mode === 'shade') continue;
          if (k.mode === 'refused' || k.mode === 'fading' || k.walk.steep) {
            k.mode = 'shade';
            k.walk = null;
            continue;
          }
          k.walk.k = 1;
          k.mode = 'home';
          hide(k.shade);
        }
        return Object.assign(old, { stuck: null, rung: -9, check: true, newest: null });
      }
      return { ...r, passed: false, check: false, newest: null, stuck: null, rung: -9, kids: r.kids.map((k) => ({ ...k, mode: 'shade', walk: null, t: 0 })) };
    });
    job = null;
  }

  // Where along the way home stone is met, if it is: no floor is made through it.
  function stone(from, to) {
    const n = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 6) || 1;
    for (let i = 0; i <= n; i++) {
      const x = mix(from[0], to[0], i / n), y = mix(from[1], to[1], i / n);
      if (Math.abs(x - to[0]) < 24) continue; // what the bench itself stands on
      // A way may graze the lip of a ledge, but not run on into the stone.
      if (level.solids.some(([sx, sy, sw, sh]) => x > sx + 2 && x < sx + sw - 2 && y - 30 > sy + 2 && y - 30 < sy + sh - 2)) return i / n;
    }
    return null;
  }

  // Naming Light has touched a Shade. True if it had a bench here to walk to.
  function name(s) {
    if (!here() || !vault.has('banish')) return false;
    const i = enemies.shades.indexOf(s);
    for (const r of rooms) {
      for (const k of r.kids) {
        if (k.shade !== i || k.mode !== 'shade') continue;
        // A child with a `from` knows its own way home: wherever the light finds
        // it, it goes to that place first and lays its way from there.
        const from = k.from ?? [s.x, s.y + 18], to = k.to ?? k.bench;
        const stop = stone(from, to);
        k.walk = { x1: from[0], y1: from[1], x2: to[0], y2: to[1], k: 0, stop, steep: Math.abs(to[1] - from[1]) > SLOPE * Math.abs(to[0] - from[0]) };
        if (k.from) k.walk.came = { x: s.x, y: s.y, at: clock };
        k.mode = stop === null ? 'walking' : 'refused';
        k.t = 0;
        r.stuck = null;
        hide(i);
        sound.play('reveal');
        return true;
      }
    }
    return false;
  }

  // The floors that can be stood on now.
  function floors() {
    const out = [];
    for (const r of rooms) {
      for (const k of r.kids) {
        if ((k.mode === 'walking' || k.mode === 'home') && k.walk && !k.walk.steep) out.push(k.walk);
      }
    }
    const d = level.nursery.demo;
    if (d && demo && demo.k > 0) out.push({ x1: d.x1, y1: d.y, x2: d.x2, y2: d.y, k: demo.k });
    return out;
  }

  const lineY = (f, x) => f.y1 + (f.y2 - f.y1) * clamp01((x - f.x1) / (f.x2 - f.x1 || 1));

  // Called as the hero comes down (player.js): a child's way holds him like a floor.
  function stand(dy, feetBefore) {
    if (!here()) return;
    if (dy < 0) { player.walking = false; return; }
    const mid = player.x + player.w / 2, feet = player.y + player.h;
    let best = null;
    for (const f of floors()) {
      const end = mix(f.x1, f.x2, f.k);
      if (mid < Math.min(f.x1, end) - 4 || mid > Math.max(f.x1, end) + 4) continue;
      const y = lineY(f, mid);
      // On stone already, he only steps up onto a way that rises just there.
      const holds = player.grounded ? y < feet && y >= feet - 10
        : feetBefore <= y + 10 && feet >= y - (player.walking ? 7 : 0);
      if (holds && (best === null || y < best)) best = y;
    }
    player.walking = best !== null;
    if (best === null) return;
    player.y = best - player.h;
    player.vy = 0;
    player.grounded = true;
  }

  // ---------- The school bell ----------
  // Is there a way to the room's far side on foot, with the floors as they are?
  // The same running and jumping as the hero's, tried from everywhere he can get.
  function* flood(r) {
    const W = player.w, H = player.h, STEP = 8, DT = 1 / 60;
    const G = (2 * config.jumpHeight) / config.timeToApex ** 2, JUMP = -(2 * config.jumpHeight) / config.timeToApex;
    const walks = r.kids.filter((k) => k.mode === 'home' && !k.walk.steep).map((k) => ({ ...k.walk, kid: k }));
    const solids = level.solids.filter(([x, , w]) => x + w > r.from - 200 && x < r.to + 100);
    const hit = (x, y) => solids.some(([sx, sy, sw, sh]) => x < sx + sw && x + W > sx && y < sy + sh && y + H > sy);
    const under = (x, feet, prefer) => {
      const mid = x + W / 2;
      const on = (w) => mid >= Math.min(w.x1, w.x2) && mid <= Math.max(w.x1, w.x2) && Math.abs(lineY(w, mid) - feet) < 9;
      if (prefer >= 0 && on(walks[prefer])) return { walk: prefer, feet: lineY(walks[prefer], mid) };
      for (const [sx, sy, sw] of solids) if (x < sx + sw && x + W > sx && Math.abs(sy - feet) < (prefer >= 0 ? 15 : 9)) return { walk: -1, feet: sy };
      for (let i = 0; i < walks.length; i++) if (on(walks[i])) return { walk: i, feet: lineY(walks[i], mid) };
      return null;
    };
    const fly = (x, y, vy, dir, from, to, hold) => {
      let vx = 0;
      for (let f = 0; f < 150; f++) {
        const want = (f >= from && f < to ? dir : 0) * config.runSpeed, step = config.airAccel * DT;
        vx = vx < want ? Math.min(vx + step, want) : Math.max(vx - step, want);
        vy = Math.min(vy + G * (vy > 0 ? config.fallGravity : f > hold ? config.releaseGravity : 1) * DT, config.maxFallSpeed);
        const px = x;
        x += vx * DT;
        for (const [sx, sy, sw, sh] of solids) if (x < sx + sw && x + W > sx && y < sy + sh && y + H > sy) { x = vx > 0 ? sx - W : sx + sw; vx = 0; }
        const was = y + H;
        y += vy * DT;
        for (const [sx, sy, sw, sh] of solids) {
          if (!(x < sx + sw && x + W > sx && y < sy + sh && y + H > sy)) continue;
          if (vy > 0) return { x, feet: sy, walk: -1 };
          y = sy + sh;
          vy = 0;
        }
        if (vy > 0) {
          const mid = x + W / 2;
          for (let i = 0; i < walks.length; i++) {
            const w = walks[i];
            if (mid < Math.min(w.x1, w.x2) || mid > Math.max(w.x1, w.x2)) continue;
            const ly = lineY(w, mid);
            if (was <= lineY(w, px + W / 2) + 6 && y + H >= ly) return { x, feet: ly, walk: i };
          }
        }
        if (y > level.height + 100) return null;
      }
      return null;
    };
    const seen = new Set(), queue = [], reached = new Set();
    const add = (p) => {
      if (!p || p.x < r.from - 200 || p.x > r.to + 100) return;
      const key = `${p.walk}:${Math.round(p.x / STEP)}:${Math.round(p.feet / 12)}`;
      if (!seen.has(key)) { seen.add(key); queue.push(p); }
    };
    add({ x: r.start[0], feet: r.start[1], walk: -1 });
    if (!player.dead && player.grounded && !player.walking && player.x > r.from && player.x < r.to) add({ x: player.x, feet: player.y + H, walk: -1 });
    const [gx, gy, gw] = r.goal;
    let done = 0, goal = false;
    while (queue.length && done < 5000) {
      const p = queue.pop(), y = p.feet - H;
      if (p.walk >= 0) reached.add(walks[p.walk].kid);
      else if (p.x + W > gx && p.x < gx + gw && Math.abs(p.feet - gy) < 2) goal = true; // and on, to find every way
      for (const d of [-1, 1]) {
        const nx = p.x + d * STEP, on = under(nx, p.feet, p.walk);
        if (on) {
          // Only a ledge just above the feet is stepped up onto; anything else stops him.
          const y0 = on.feet - H - 0.5;
          if (!solids.some(([sx, sy, sw, sh]) => nx < sx + sw && nx + W > sx && y0 < sy + sh && y0 + H > sy && !(on.walk >= 0 && on.feet - sy <= 14))) add({ x: nx, feet: on.feet, walk: on.walk });
        } else if (!hit(nx, y - 0.5)) {
          add(fly(nx, y, 0, d, 0, 999, 0));
          add(fly(nx, y, JUMP, d, 0, 999, 99)); // a late jump, just off the edge
        }
      }
      for (const d of [-1, 0, 1]) {
        for (const [from, to, hold] of [[0, 999, 99], [0, 14, 99], [10, 999, 99], [20, 999, 99], [0, 999, 8], [16, 30, 99]]) {
          if (d === 0 && (from || to < 999)) continue;
          add(fly(p.x, y, JUMP, d, from, to, hold));
        }
        for (const s of springs) {
          if (Math.abs(p.x + W / 2 - s.x) > 30 || Math.abs(p.feet - (s.y - CHEST)) > 10) continue;
          for (const [from, to] of [[0, 999], [10, 999], [20, 999], [0, 20]]) add(fly(p.x, y, -Math.sqrt(2 * G * RISE), d, from, to, 999));
        }
      }
      if (++done % 20 === 0) yield;
    }
    return { goal, reached, all: !queue.length }; // `all`: every place he can get has been tried
  }

  function ring(r, who) {
    for (const k of who) {
      if (k.mode === 'shade') continue;
      k.mode = 'fading';
      k.t = 0;
    }
    r.stuck = null;
    r.rung = clock;
    sound.play('chime');
  }

  function keep(r, dt) {
    for (const k of r.kids) {
      if (k.mode === 'walking') {
        const w = k.walk;
        w.k = Math.min(1, w.k + (PACE * dt) / (Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1));
        if (w.k < 1) continue;
        k.mode = 'home';
        k.t = 0;
        r.check = true;
        r.newest = k;
        sound.play('shimmer');
      } else if (k.mode === 'home' && k.walk.steep) {
        // Nobody could climb it, whatever else the room holds: back he goes.
        if ((k.t += dt) > NOTICE) ring(r, [k]);
      } else if (k.mode === 'refused' || k.mode === 'fading') {
        // Up to the stone and no further, or the bell: a Shade again, at home.
        if ((k.t += dt) < (k.mode === 'refused' ? 1.8 : 0.8)) continue;
        k.mode = 'shade';
        k.walk = null;
        revive(k.shade);
        sound.play('wail');
      }
    }
    const [gx, gy, gw] = r.goal;
    if (!r.passed && !player.dead && player.grounded && !player.walking && player.x + player.w > gx && player.x < gx + gw && Math.abs(player.y + player.h - gy) < 2) {
      r.passed = true;
      r.stuck = null;
      return;
    }
    // Ways that are always the same good ones need no looking over.
    if (r.check && !job && !r.kids.every((k) => k.from) && !r.kids.some((k) => k.mode === 'walking')) {
      r.check = false;
      job = { r, run: flood(r) };
    }
    if (!r.stuck) return;
    r.stuck.t += dt;
    const onStone = !player.dead && player.grounded && !player.walking;
    if (r.stuck.t > NOTICE && (onStone || r.stuck.t > 9)) ring(r, r.stuck.who);
  }

  function listen() {
    if (!job) return;
    const { done, value } = job.run.next();
    if (!done) return;
    const r = job.r;
    job = null;
    if (r.check) return;
    // All of them home and no way on; or a way that can't even be reached, which
    // goes back whichever child it was and even once the room is behind him.
    const home = r.kids.every((k) => k.mode === 'home');
    const lost = r.kids.filter((k) => k.mode === 'home' && !value.reached.has(k) && (value.all || k === r.newest));
    if (home && !value.goal) r.stuck = { who: r.kids, t: 0 };
    else if (lost.length) r.stuck = { who: lost, t: 0 };
  }

  // ---------- The Jacks ----------
  function makeChests() {
    for (const rect of chests) setSolid(rect, false);
    jacks = (level.nursery?.jacks ?? []).map((j) => ({ ...j, out: 0, shut: false }));
    springs = (level.nursery?.springs ?? []).map((s) => ({ ...s, load: 0, sprung: -9 }));
    chests = [...jacks, ...springs].map((j) => [j.x - 26, j.y - CHEST, 52, CHEST]);
    for (const rect of chests) setSolid(rect, true);
  }

  function lurk(j, dt) {
    const weighed = heavy.state === 'resting' && Math.abs(heavy.x - j.x) < 34 && heavy.y + heavy.r > j.y - CHEST - 16 && heavy.y + heavy.r < j.y - CHEST + 12;
    const held = orb.state === 'resting' && vault.has('shield') && Math.hypot(orb.x - j.x, orb.y - (j.y - CHEST)) < 36;
    j.shut = weighed || held;
    const feet = player.y + player.h; // on its own floor, not in a room below
    const near = !player.dead && Math.abs(player.x + player.w / 2 - j.x) < SIGHT && feet > j.y - 200 && feet < j.y + 100;
    const want = near && !j.shut;
    if (want && !j.out) sound.play('spring');
    j.out = clamp01(j.out + (want ? dt / 0.18 : -dt / 0.5));
    // Armoured: a thrown light breaks on it. A shielded one can hold its lid.
    if (!vault.has('shield')) deflect(j.x - 26, j.y - CHEST - 145 * j.out, 52, CHEST + 145 * j.out, 'clack');
    if (j.out > 0.5 && playerOverlaps([j.x - 38, j.y - 175, 76, 145])) player.hurt();
  }

  function bounce(s, dt) {
    const on = !player.dead && player.grounded && !player.walking && Math.abs(player.y + player.h - (s.y - CHEST)) < 2 && Math.abs(player.x + player.w / 2 - s.x) < 34;
    s.load = on ? s.load + dt : 0;
    if (s.load < 0.1) return;
    s.load = 0;
    s.sprung = clock;
    player.vy = -Math.sqrt((2 * RISE * 2 * config.jumpHeight) / config.timeToApex ** 2);
    player.sprung = true;
    player.grounded = false;
    player.coyote = 0;
    sound.play('spring');
  }

  // ---------- Her walk, shown once ----------
  function teach(dt) {
    const d = level.nursery.demo;
    if (!d) return;
    if (!demo) {
      const mid = player.x + player.w / 2;
      if (player.dead || !player.grounded || mid < d.from || mid > d.x1 + 40) return;
      demo = { t: 0, k: 0, gone: null };
      sound.play('shimmer');
      return;
    }
    demo.t += dt;
    demo.k = Math.max(demo.k, clamp01((demo.t - 1.2) / 3.2));
    if (demo.gone === null && demo.t > LESSON && player.x > d.x2 - 60) demo.gone = demo.t;
  }

  // ---------- Her help, only if asked ----------
  function stuck(dt) {
    if (level.lamp) return; // the tower has its own
    const now = rooms.findIndex((r) => !r.passed && player.x > r.from && player.x < r.to);
    if (now !== room) { room = now; asked = null; }
    else if (room >= 0) waited[room] = (waited[room] ?? 0) + dt;
    inRoom = room >= 0 ? waited[room] ?? 0 : 0;
    if (asked && (asked.t += dt) > 8) { asked = null; inRoom = waited[room] = 0; }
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
  function shape(c, pts, fill, edge, lw = 2) {
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
    c.fillStyle = fill; c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.stroke(); }
  }
  const seen = (x, wide = 120) => x > cameraX() - wide && x < cameraX() + view.width + wide;

  // The picture over a peg, for one too small to read a name.
  function picture(c, kind, x, y) {
    const ink = '#5a3a20';
    if (kind === 'star') {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 3.5 : 8;
        pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
      }
      shape(c, pts, '#c98a2a');
    } else if (kind === 'leaf') {
      shape(c, [[x - 7, y + 5], [x - 5, y - 4], [x + 7, y - 7], [x + 4, y + 4]], '#5c8a4a');
      line(c, [[x - 7, y + 6], [x + 4, y - 4]], ink, 1.5);
    } else if (kind === 'flower') {
      for (let i = 0; i < 5; i++) disc(c, x + Math.cos(i * 1.257) * 5, y + Math.sin(i * 1.257) * 5, 3.5, '#b85a78');
      disc(c, x, y, 3, '#e8b84a');
    } else if (kind === 'horse') {
      shape(c, [[x - 7, y + 7], [x - 5, y - 1], [x + 1, y - 7], [x + 4, y - 9], [x + 5, y - 5], [x + 8, y], [x + 3, y], [x + 4, y + 7]], '#7a5230');
    } else if (kind === 'moon') {
      disc(c, x, y, 8, '#4a6a9a');
      disc(c, x + 4, y - 3, 7, '#efe3c4');
    } else { // a paper boat
      shape(c, [[x - 9, y + 2], [x + 9, y + 2], [x + 5, y + 7], [x - 5, y + 7]], '#8a9ab0', ink, 1);
      shape(c, [[x, y - 8], [x + 6, y + 2], [x - 6, y + 2]], '#a9b8cc', ink, 1);
    }
  }

  // A child's own place: a bench, a peg with a picture, and a reading lamp.
  function bench(c, x, y, kind, lit) {
    if (lit > 0) glow(c, x, y - 34, 74, '255, 214, 140', 0.55 * lit);
    for (const dx of [-20, 16]) box(c, x + dx, y - 11, 4, 11, '#6a4326');
    box(c, x - 25, y - 16, 50, 6, '#9a6a3a', '#2c1808', 1.5);
    line(c, [[x - 15, y - 70], [x + 15, y - 70]], '#6a4326', 4);
    box(c, x - 12, y - 68, 24, 22, '#efe3c4', '#6a4326', 1.5);
    picture(c, kind, x, y - 57);
    line(c, [[x + 22, y - 16], [x + 22, y - 36]], '#8a7440', 3);
    shape(c, [[x + 14, y - 36], [x + 18, y - 45], [x + 26, y - 45], [x + 30, y - 36]], lit > 0.5 ? '#ffe6b0' : '#33405c', '#2c1808', 1.5);
  }

  function decor(c, [x, y, kind]) {
    if (!seen(x)) return;
    if (kind === 'cot') {
      box(c, x - 34, y - 14, 68, 10, '#8a8f9e', '#1c1a24', 1.5);
      box(c, x - 34, y - 20, 16, 8, '#d8d4c8');
      for (const dx of [-34, 30]) box(c, x + dx, y - 22, 4, 22, '#6a4a30');
    } else if (kind === 'blocks') {
      for (const [dx, dy, col, mark] of [[-14, 0, '#9a4a44', 'star'], [4, 0, '#48708a', 'moon'], [-5, -17, '#b08a3a', 'leaf']]) {
        box(c, x + dx, y - 17 + dy, 17, 17, col, '#20140a', 1.5);
        c.save();
        c.translate(x + dx + 8.5, y - 8.5 + dy);
        c.scale(0.7, 0.7);
        disc(c, 0, 0, 11, '#efe3c4');
        picture(c, mark, 0, 0);
        c.restore();
      }
    } else { // a rocking horse
      line(c, [[x - 30, y - 5], [x - 12, y - 1], [x + 12, y - 1], [x + 30, y - 5]], '#6a4326', 4);
      for (const dx of [-14, 12]) line(c, [[x + dx, y - 4], [x + dx * 0.6, y - 24]], '#7a5230', 4);
      shape(c, [[x - 20, y - 36], [x + 10, y - 34], [x + 16, y - 52], [x + 28, y - 44], [x + 18, y - 40], [x + 14, y - 22], [x - 18, y - 22]], '#a8784a', '#2c1808', 1.5);
      line(c, [[x - 20, y - 34], [x - 30, y - 24]], '#3a2414', 3);
    }
  }

  // A child, small, in a nightshirt.
  function child(c, x, y, facing, step, alpha = 1, sit = false) {
    c.save();
    c.globalAlpha = alpha;
    glow(c, x, y - 18, 34, '255, 222, 160', 0.55);
    const bob = sit ? 0 : Math.abs(Math.sin(step)) * 2.5;
    c.translate(x, y - bob - (sit ? 6 : 0));
    c.scale(facing, 1);
    if (!sit) for (const way of [-1, 1]) line(c, [[way * 3, -8], [way * 3 + Math.sin(step) * way * 5, 0]], '#caa27a', 3.5);
    else line(c, [[2, -6], [10, -4], [11, 6]], '#caa27a', 3.5);
    shape(c, [[-5, -24], [5, -24], [10, -6], [-10, -6]], '#f3ead2', '#8a7450', 1.5);
    disc(c, 1, -31, 8, '#e8c39a', '#7a5230', 1.5);
    shape(c, [[-8, -31], [-6, -40], [4, -41], [10, -35], [3, -35], [-3, -32]], '#5a3a24');
    disc(c, 4, -31, 1.4, '#2a1a10');
    c.restore();
  }

  function way(c, k, time) {
    const w = k.walk;
    if (!w || k.mode === 'shade' || k.mode === 'refused') return;
    const x = mix(w.x1, w.x2, w.k), y = mix(w.y1, w.y2, w.k);
    const a = k.mode === 'fading' ? 1 - clamp01(k.t / 0.8) : 1;
    c.save();
    c.globalAlpha = a;
    if (w.steep) { // walked, but no one his size could climb it
      c.setLineDash([4, 12]);
      line(c, [[w.x1, w.y1], [x, y]], 'rgba(255, 217, 122, 0.4)', 2);
    } else {
      line(c, [[w.x1, w.y1], [x, y]], 'rgba(255, 217, 122, 0.22)', 13);
      line(c, [[w.x1, w.y1 + 1], [x, y + 1]], '#ffd97a', 3.5);
      const long = Math.hypot(x - w.x1, y - w.y1), n = Math.floor(long / 30);
      for (let i = 1; i <= n; i++) { // the little footprints, left and right
        const at = (i * 30) / (long || 1), px = mix(w.x1, x, at), py = mix(w.y1, y, at);
        disc(c, px, py + (i % 2 ? 6 : 10), 2.6, `rgba(255, 232, 170, ${0.55 + 0.25 * Math.sin(time * 3 - i)})`);
      }
    }
    c.restore();
  }

  function bell(c, [x, y], since) {
    if (!seen(x)) return;
    const t0 = clock - since, swing = t0 < 2.4 ? Math.sin(t0 * 14) * 0.5 * (1 - t0 / 2.4) : 0;
    line(c, [[x - 20, y - 30], [x, y - 30], [x, y - 20]], '#6a5630', 4);
    c.save();
    c.translate(x, y - 20);
    c.rotate(swing);
    shape(c, [[-5, 0], [5, 0], [10, 20], [15, 26], [-15, 26], [-10, 20]], '#d6a93c', '#3a2a08', 2);
    disc(c, 0, 30, 4, '#8a6a20', '#3a2a08', 1.5);
    c.restore();
    if (t0 < 2.4) for (let i = 0; i < 3; i++) {
      const r = 18 + ((t0 * 60 + i * 22) % 66);
      disc(c, x, y - 4, r, null, `rgba(255, 224, 140, ${(1 - r / 90) * (1 - t0 / 2.4)})`, 2);
    }
  }

  function chest(c, x, y) {
    box(c, x - 26, y - CHEST, 52, CHEST, '#7a3a2e', '#160c08', 2.5);
    for (const dx of [-19, 14]) box(c, x + dx, y - CHEST, 6, CHEST, '#6c7080', '#1a1c24', 1);
    box(c, x - 4, y - CHEST + 9, 9, 11, '#c9a25c', '#160c08', 1.5);
  }

  function coil(c, x, from, to, wide) {
    const pts = [[x, from]];
    for (let i = 1; i < 8; i++) pts.push([x + (i % 2 ? -wide : wide), mix(from, to, i / 8)]);
    pts.push([x, to]);
    line(c, pts, '#1c1e28', 6);
    line(c, pts, '#aab0c0', 3);
  }

  function jack(c, j, time) {
    if (!seen(j.x)) return;
    chest(c, j.x, j.y);
    if (j.out <= 0.02) { // shut: it stirs a little, unless weighed
      const stir = j.shut ? 0 : Math.max(0, Math.sin(time * 2.4 + j.x)) * 3;
      box(c, j.x - 29, j.y - CHEST - 6 - stir, 58, 7, '#8a4636', '#160c08', 1.5);
      // A gold plate on the lid: a thing that wants weight on it.
      box(c, j.x - 20, j.y - CHEST - 11 - stir, 40, 5, j.shut ? '#fff0b8' : '#d9a83c', '#160c08', 1.2);
    }
  }

  function jackHead(c, j, time) {
    if (!seen(j.x) || j.out <= 0.02) return;
    const k = ease(j.out), lash = Math.sin(time * 7) * 20 * k;
    const x = j.x + lash, y = j.y - CHEST - 112 * k;
    // The lid flung back.
    shape(c, [[j.x - 27, j.y - CHEST], [j.x - 52, j.y - CHEST - 22 * k], [j.x - 46, j.y - CHEST - 28 * k], [j.x - 22, j.y - CHEST - 5]], '#8a4636', '#160c08', 1.5);
    coil(c, j.x + lash * 0.4, j.y - CHEST, y + 16, 13);
    for (const way of [-1, 1]) shape(c, [[x + way * 6, y - 16], [x + way * 34, y - 30 - Math.sin(time * 9) * 3], [x + way * 18, y - 4]], '#5a2a54', '#160c08', 1.5);
    disc(c, x, y, 21, '#ded3c0', '#160c08', 2.5);
    for (const way of [-1, 1]) {
      disc(c, x + way * 8, y - 6, 5, '#160c08');
      disc(c, x + way * 8, y - 6, 1.8, '#ffcf4a');
    }
    const gape = 7 + Math.abs(Math.sin(time * 11)) * 6; // too many teeth, and clacking
    shape(c, [[x - 16, y + 3], [x + 16, y + 3], [x + 10, y + 3 + gape], [x - 10, y + 3 + gape]], '#4a0f10');
    for (let i = 0; i < 7; i++) {
      const tx = x - 14 + i * 4.7;
      shape(c, [[tx - 2, y + 3], [tx + 2, y + 3], [tx, y + 9]], '#f6efd8');
      shape(c, [[tx - 1.5, y + 3 + gape], [tx + 2.5, y + 3 + gape], [tx + 0.5, y - 2 + gape]], '#f6efd8');
    }
  }

  // The one that lost its head: an open chest, a bare spring and a red cushion.
  function spring(c, s) {
    if (!seen(s.x)) return;
    const t0 = clock - s.sprung, up = t0 < 0.4 ? Math.sin((t0 / 0.4) * Math.PI) * 46 : s.load * 40 - 2;
    chest(c, s.x, s.y);
    shape(c, [[s.x - 27, s.y - CHEST], [s.x - 44, s.y - 2], [s.x - 37, s.y], [s.x - 22, s.y - CHEST]], '#8a4636', '#160c08', 1.5);
    coil(c, s.x, s.y - CHEST + 4, s.y - CHEST - 2 - Math.max(0, up), 14);
    box(c, s.x - 24, s.y - CHEST - 8 - Math.max(0, up), 48, 8, '#c0463c', '#160c08', 1.5);
  }

  // Her words, in a child's hand.
  function write(c, text, x, y, shown) {
    if (shown <= 0) return;
    c.save();
    c.globalAlpha = clamp01(shown * 1.4);
    c.font = 'italic 22px Segoe Print, Comic Sans MS, cursive';
    c.textAlign = 'center';
    c.fillStyle = '#d9f0ff';
    c.shadowColor = 'rgba(120, 190, 255, 0.9)';
    c.shadowBlur = 8;
    c.fillText(text.slice(0, Math.ceil(text.length * clamp01(shown))), x, y);
    c.restore();
  }

  function herHelp(c, time) {
    const r = rooms[room];
    if (!r) return;
    const at = asked.t, shown = span(at, 0, 0.5) * (1 - span(at, 7, 8)), drawn = span(at, 0.6, 2);
    const feet = player.y + player.h, mx = player.x + player.w / 2;
    waking.girl(c, mx - 46, feet, shown, time, 1);
    const next = r.kids.find((k) => k.mode === 'shade');
    const to = next ? next.say : r.bell;
    c.save();
    c.globalAlpha = shown;
    for (let i = 1; i <= 14; i++) {
      const k = i / 15;
      if (k > drawn) break;
      disc(c, mix(mx, to[0], k), mix(feet - 20, to[1] - 18, k) - Math.sin(k * Math.PI) * 60, 3, '#ffd97a');
    }
    glow(c, to[0], to[1] - 18, 46, '255, 217, 122', 0.7 * drawn);
    disc(c, to[0], to[1] - 18, 18 + Math.sin(time * 4) * 2, null, `rgba(255, 217, 122, ${drawn})`, 2.5);
    c.restore();
  }

  return {
    name,
    stand,
    ask() { if (room >= 0) asked = { t: 0 }; },
    get wantsHelp() { return here() && room >= 0 && inRoom > STUCK && !asked; },
    get watching() { return here() && !!demo && demo.t < LESSON; },
    // A jump or a throw cuts her walk short; the floor is there all the same.
    hurry() {
      if (!demo || demo.t < 0.4 || demo.t >= LESSON) return;
      demo.t = LESSON;
      demo.k = 1;
    },

    camera(mine) {
      if (!here() || !demo || demo.t >= LESSON) return null;
      const d = level.nursery.demo;
      const k = span(demo.t, 0, 0.8) * (1 - span(demo.t, LESSON - 0.8, LESSON));
      const to = Math.max(mine, Math.min(d.x2 + 280 - view.width, level.width - view.width));
      return Math.round(mix(mine, to, k));
    },
    // How far the view looks up, for one standing high on the children's ways.
    rise() {
      if (!here() || level.storeys) return 0;
      const feet = player.y + player.h;
      return feet < 210 ? 210 - feet + Math.max(0, view.top) * 0.8 : 0;
    },

    load() {
      for (const rect of chests) setSolid(rect, false);
      chests = [];
      rooms = [];
      demo = asked = job = null;
      sitting = inRoom = 0;
      waited = [];
      room = -1;
      player.walking = false;
      if (!level.nursery) return;
      read = objects.doorOpened(level.index);
      if (read) demo = { t: LESSON, k: 1, gone: 0 }; // her way is still there
      makeRooms(false);
      makeChests();
    },
    // At the start and after a death. A room once crossed stays as it was left.
    reset() {
      player.walking = false;
      if (!here()) return;
      makeRooms(true);
      makeChests();
      if (demo) { demo.t = LESSON; demo.k = 1; }
      asked = null;
    },
    // Before the hero moves, so that what carries him is already there.
    update(dt) {
      if (!here()) return;
      teach(dt);
      for (const r of rooms) keep(r, dt);
      listen();
      for (const j of jacks) lurk(j, dt);
      for (const s of springs) bounce(s, dt);
      const dark = level.nursery.dark;
      if (dark && !player.dead && player.grounded && player.x > dark[0] - 300 && Math.abs(player.y + player.h - dark[1]) < 3) sitting += dt;
      stuck(dt);
    },

    // The benches and the toys, behind everything that is picked up.
    under(c) {
      if (!here()) return;
      for (const d of level.nursery.toys ?? []) decor(c, d);
      for (const r of rooms) {
        for (const k of r.kids) {
          const [x, y] = k.bench;
          if (seen(x)) bench(c, x + (k.left ? -22 : 22), y, k.peg, k.mode === 'home' ? 1 : 0);
        }
      }
      const d = level.nursery.demo;
      for (const [x, kind, lit] of d ? [[d.x1 - 20, 'flower', 0], [d.x2 + 20, 'leaf', demo && demo.k >= 1 ? 1 : 0]] : []) {
        if (seen(x)) bench(c, x, d.y, kind, lit);
      }
      const dark = level.nursery.dark;
      if (dark && seen(dark[0])) bench(c, dark[0], dark[1], 'boat', 0); // the one that stays dark
    },

    fixtures(c, time) {
      if (!here()) return;
      const d = level.nursery.demo;
      if (d && demo && demo.k > 0) way(c, { mode: 'home', walk: { x1: d.x1, y1: d.y, x2: d.x2, y2: d.y, k: demo.k } }, time);
      for (const r of rooms) {
        for (const k of r.kids) way(c, k, time);
        bell(c, r.bell, r.rung);
      }
      for (const j of jacks) jack(c, j, time);
      for (const s of springs) spring(c, s);
    },

    over(c, time) {
      if (!here()) return;
      for (const j of jacks) jackHead(c, j, time);
      for (const r of rooms) {
        for (const k of r.kids) {
          const w = k.walk;
          if (!w || k.mode === 'shade') continue;
          const facing = w.x2 >= w.x1 ? 1 : -1;
          if (w.came && clock - w.came.at < 0.6) { // the light of him, going to where he starts
            const q = clamp01((clock - w.came.at) / 0.6);
            glow(c, mix(w.came.x, w.x1, q), mix(w.came.y, w.y1 - 18, q), 22, '255, 222, 160', 0.9 * (1 - q * 0.5));
          }
          if (k.mode === 'home') { // on his own bench, which may face the other way
            child(c, k.bench[0] + (k.left ? -22 : 22), k.bench[1], k.left ? 1 : -1, 0, 1, true);
            continue;
          }
          if (k.mode === 'fading') continue;
          // Refused: up to the stone, a shake of the head, and gone.
          const at = k.mode === 'refused' ? Math.min(w.stop * 0.9, (PACE * k.t) / (Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1)) : w.k;
          const fade = k.mode === 'refused' ? 1 - span(k.t, 1.3, 1.8) : 1;
          child(c, mix(w.x1, w.x2, at) + (k.mode === 'refused' && k.t > 0.9 ? Math.sin(k.t * 30) * 2 : 0), mix(w.y1, w.y2, at), facing, clock * 12, fade);
        }
      }
      const d = level.nursery.demo;
      if (demo) {
        const gone = demo.gone === null ? 1 : 1 - span(demo.t, demo.gone, demo.gone + 1);
        if (!read && gone > 0) {
          const walked = demo.k > 0 && demo.k < 1;
          waking.girl(c, mix(d.x1, d.x2, demo.k) + (demo.k >= 1 ? 46 : 0), d.y, gone * span(demo.t, 0, 0.5), time, demo.k >= 1 ? -1 : 1);
          if (walked) glow(c, mix(d.x1, d.x2, demo.k), d.y, 40, '170, 215, 255', 0.6);
        }
      }
      // Beside the dark bench, not on it. He has nothing to call her.
      if (level.nursery.dark && sitting > 0 && gate.state !== 'open') {
        const [x, y] = level.nursery.dark;
        waking.girl(c, x - 48, y + 10, span(sitting, 0, 1), time, -1);
        write(c, t("It's all right. Not yet."), x - 40, y - 100, span(sitting, 2, 4.5));
      }
      if (asked) herHelp(c, time);
    },

    // For trying things out from the console.
    get state() {
      return {
        rooms: rooms.map((r) => ({ passed: r.passed, stuck: r.stuck && [r.stuck.who.length, +r.stuck.t.toFixed(1)], kids: r.kids.map((k) => [k.mode, k.walk && [Math.round(k.walk.x1), Math.round(k.walk.y1), +k.walk.k.toFixed(2), k.walk.steep]]) })),
        jacks: jacks.map((j) => [+j.out.toFixed(1), j.shut]),
        demo: demo && [+demo.t.toFixed(1), +demo.k.toFixed(2)],
        job: !!job, room,
      };
    },
  };
})();
