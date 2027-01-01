// Black water, and the Inkling that crawls beside it.
// level.ink holds pools as [x, surface, width]: touching one breaks the hero,
// the Ember Orb sinks in it, and the light orb must not fall in. Over a pool
// the ink pulls at a floating orb: it still shines, but bears no weight.
// level.inklings crawl under a book-cover shell no thrown light gets through. The
// Ember Orb, dropped on one, dazes it for a moment; upgraded, it smashes it.
const INKLING_W = 42, INKLING_H = 24;
const INKLING_CREEP = 45;  // speed on its round
const INKLING_HUNT = 110;  // and after the hero
const INKLING_SIGHT = 420;
const INKLING_NOTICE = 220;  // how far past its own ground it already minds the hero
const INK_SINK = 0.7;      // seconds the Ember Orb goes down before it comes back
const INKLING_DAZE = 2;    // seconds the plain Ember Orb leaves one senseless

const ink = {
  list: [],
  splashes: [],

  load() {
    this.splashes = [];
    this.reset();
  },

  // Every Inkling whole again, at the start and after a death.
  reset() {
    this.list = level.inklings.map((i) => ({ ...i, y: i.floor - INKLING_H, dir: -1, dead: false, dazed: 0, diedAt: -9, clackedAt: -9 }));
    this.sinking = null;
  },

  // The pool a resting orb floats over, if it does.
  under(body) {
    if (inkwells.bears(body)) return undefined; // something holds it up
    if (body.state === 'resting' && inkwells.drip(body)) return inkwells.drip(body); // falling ink takes its weight too
    return body.state === 'resting' ? level.ink.find(([x, surface, w]) => body.x > x && body.x < x + w && body.y < surface) : undefined;
  },

  // Threads of it reaching up, so that the hero can see why.
  pull(c, body, time) {
    const pool = this.under(body);
    if (!pool) return;
    c.strokeStyle = 'rgba(150, 120, 255, 0.55)';
    c.lineWidth = 2;
    for (let n = -1; n <= 1; n++) {
      const x = body.x + n * 9, sway = Math.sin(time * 2.3 + n * 2) * 7;
      c.beginPath();
      c.moveTo(x + n * 5, pool[1]);
      c.quadraticCurveTo(x + sway, (pool[1] + body.y) / 2, x, body.y + body.r - 3);
      c.stroke();
    }
  },

  splash(x, y) {
    this.splashes.push({ x, y, at: clock });
    sound.play('splash');
  },

  update(dt) {
    this.updatePools();
    for (const i of this.list) if (!i.dead) this.crawl(i, dt);
  },

  // Under a book press even a shell gives way.
  crush(x, y, w, h) {
    for (const i of this.list) {
      if (i.dead || !touches({ x: i.x + INKLING_W / 2, y: i.y + INKLING_H / 2, r: 6 }, x, y, w, h)) continue;
      i.dead = true;
      i.diedAt = clock;
      sound.play('squelch');
      debris.burst(i.x, i.y, INKLING_W, INKLING_H);
    }
  },

  updatePools() {
    const middle = player.x + player.w / 2;
    for (const [x, surface, w] of level.ink) {
      const over = (at) => at > x && at < x + w;
      if (!player.dead && over(middle) && player.y + player.h > surface + 8) {
        this.splash(middle, surface);
        player.hurt();
      }
      if (orb.state === 'flying' && over(orb.x) && orb.y > surface) {
        this.splash(orb.x, surface);
        orb.recall(); // it will not rest down there
      }
      if (heavy.state === 'flying' && over(heavy.x) && heavy.y > surface) {
        if (this.sinking === null) {
          this.sinking = clock;
          this.splash(heavy.x, surface);
        }
        heavy.vx = 0;
        heavy.vy = 45; // going down slowly
        if (clock - this.sinking > INK_SINK) heavy.recall();
      }
    }
    if (heavy.state !== 'flying') this.sinking = null;
  },

  crawl(i, dt) {
    const middle = i.x + INKLING_W / 2, hero = player.x + player.w / 2;
    // The light orb thrown at its shell does not get through.
    if (!orbs.lost && deflect(i.x - 4, i.y - 2, INKLING_W + 8, INKLING_H + 2, 'clack')) i.clackedAt = clock;
    // One behind a door comes through while it stands open, hunting the hero
    // however far off, and stays on the side it is on when it shuts.
    // It patrols its range, but hunting it follows as far as its ground goes.
    let [lo, hi] = i.hunt ?? i.range, called = false;
    if (i.through) {
      const door = objects.doors[i.through.door];
      const [at, , wide] = door.rect;
      if (door.open) { lo = i.through.min; called = true; }
      else if (middle < at + wide / 2) { lo = i.through.min; hi = at; }
    }
    // A bookcase knocked down is a bridge to it as well, up to any shut door.
    if (i.across && library.shelves[i.across.shelf].down) {
      const [at, , wide] = objects.doors[2].rect, shut = !objects.doors[2].open;
      lo = shut && middle > at + wide / 2 ? at + wide : i.across.min;
      called = true;
    }
    const sees = !(i.away > 0) && !player.dead && hero > lo - INKLING_NOTICE && hero < hi + INKLING_NOTICE &&
                 (called || i.hunting || Math.abs(hero - middle) < INKLING_SIGHT) && inReach(i.floor);
    if (sees && Math.abs(hero - middle) > 6) i.dir = Math.sign(hero - middle);
    else if (!sees && !(i.away > 0) && i.x < i.range[0]) i.dir = 1; // back to its own patch
    else if (!sees && !(i.away > 0) && i.x > i.range[1] - INKLING_W) i.dir = -1;
    i.hunting = sees;
    if (i.dazed > 0) { // flat on its front, and harmless
      i.dazed = Math.max(0, i.dazed - dt);
      i.away = TURN_BACK;
      i.hunting = false;
      return;
    }
    // Struck by the Ember Orb, falling or just landed.
    const struck = (heavy.state === 'flying' || (heavy.state === 'resting' && heavy.landedAt === clock)) &&
                   touches(heavy, i.x, i.y, INKLING_W, INKLING_H);
    if (!struck && reeling(i)) {
      i.x -= i.toward * REEL_SPEED * dt;
      if (playerOverlaps([i.x + 4, i.y + 4, INKLING_W - 8, INKLING_H - 4])) player.hurt();
      return;
    }
    const met = struck ? (vault.has('weight') ? 'smashed' : 'dazed')
      : meets(i, [i.x, i.y, INKLING_W, INKLING_H], dt, true);
    if (met === 'smashed') {
      sound.play('squelch');
      i.dead = true;
      i.diedAt = clock;
      debris.burst(i.x, i.y, INKLING_W, INKLING_H);
      return;
    }
    if (met === 'dazed') {
      if (struck) i.dazed = INKLING_DAZE;
      sound.play('squelch');
      return;
    }
    if (met === 'held') {
      rebuff(i, -i.dir, 'clack');
      if (playerOverlaps([i.x + 4, i.y + 4, INKLING_W - 8, INKLING_H - 4])) player.hurt();
      return;
    }
    // Right under the hero it stands still, not shuffling to and fro. Just up
    // from a daze it walks away, minding nobody.
    const backing = i.away > 0;
    let go = (sees && !backing ? INKLING_HUNT : INKLING_CREEP) * dt;
    if (sees && !backing) go = Math.min(go, Math.max(0, (hero - middle) * i.dir));
    i.x += i.dir * go;
    // Hunting, it waits at the end of its ground, still facing the hero.
    if (i.x < lo) { i.x = lo; if (!sees) i.dir = 1; }
    if (i.x > hi - INKLING_W) { i.x = hi - INKLING_W; if (!sees) i.dir = -1; }

    if (playerOverlaps([i.x + 4, i.y + 4, INKLING_W - 8, INKLING_H - 4])) player.hurt();
  },

  draw(c, time) {
    for (const i of this.list) {
      this.drawInkling(c, i, time);
      if (!i.dead) drawRebuff(c, i, i.x + INKLING_W / 2 + (i.toward ?? 1) * INKLING_W / 2, i.floor - INKLING_H / 2, time);
    }

    for (const [x, surface, w] of level.ink) {
      const deep = c.createLinearGradient(0, surface, 0, level.height);
      deep.addColorStop(0, '#171030');
      deep.addColorStop(1, '#04030a');
      c.fillStyle = deep;
      c.beginPath();
      c.moveTo(x, level.height + 40);
      for (let at = 0; at <= w; at += 10) {
        c.lineTo(x + at, surface + Math.sin(time * 1.7 + at * 0.07) * 2.5);
      }
      c.lineTo(x + w, level.height + 40);
      c.closePath();
      c.fill();
      c.strokeStyle = 'rgba(150, 120, 255, 0.75)'; // the sheen on it
      c.lineWidth = 2;
      c.beginPath();
      for (let at = 0; at <= w; at += 10) {
        const y = surface + Math.sin(time * 1.7 + at * 0.07) * 2.5;
        if (at) c.lineTo(x + at, y); else c.moveTo(x, y);
      }
      c.stroke();
      for (let n = 0; n < w / 40; n++) { // slow bubbles
        const p = (time * 0.35 + n * 0.37) % 1;
        const bx = x + 14 + ((n * 67) % Math.max(1, w - 28));
        c.strokeStyle = `rgba(170, 140, 255, ${0.6 * (1 - p)})`;
        c.lineWidth = 1;
        c.beginPath();
        c.arc(bx, surface + 3, 1 + p * 5, Math.PI, Math.PI * 2);
        c.stroke();
      }
    }

    this.splashes = this.splashes.filter((s) => clock - s.at < 0.6);
    for (const s of this.splashes) {
      const k = (clock - s.at) / 0.6;
      c.fillStyle = `rgba(150, 120, 255, ${1 - k})`;
      for (let n = -4; n <= 4; n++) {
        c.beginPath();
        c.arc(s.x + n * 9 * (0.3 + k), s.y - Math.sin(k * Math.PI) * (34 - Math.abs(n) * 5), 2.5 * (1 - k) + 0.5, 0, Math.PI * 2);
        c.fill();
      }
    }
  },

  drawInkling(c, i, time) {
    const x = i.x + INKLING_W / 2, y = i.floor;
    if (i.dead) { // the stain it leaves, fading
      const k = (clock - i.diedAt) / 2.5;
      if (k < 1) {
        c.fillStyle = `rgba(30, 16, 60, ${1 - k})`;
        c.beginPath();
        c.ellipse(x, y - 1, 26 + 14 * Math.min(1, k * 6), 4, 0, 0, Math.PI * 2);
        c.fill();
      }
      return;
    }
    const step = i.dazed > 0 || i.asleep ? 0 : Math.sin(time * (i.hunting ? 18 : 9) + i.range[0]);
    c.save();
    c.translate(x, y);
    c.scale(i.dir, 1);
    c.fillStyle = '#1c1038'; // the blot, and its feelers
    c.beginPath();
    c.ellipse(2, -6, 23, 7, 0, 0, Math.PI * 2);
    c.fill();
    for (let n = -2; n <= 2; n++) {
      c.beginPath();
      c.arc(n * 8 + step * 2 * (n % 2 ? 1 : -1), -2, 3.5, 0, Math.PI * 2);
      c.fill();
    }
    c.beginPath(); // its head, peering out
    c.arc(18, -10 + step, 8, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = i.dazed > 0 ? '#5a6480' : i.hunting ? '#ffb0c0' : '#d9e8ff';
    for (const [ex, er] of [[17, 2.2], [23, 1.8]]) {
      c.beginPath();
      if (i.asleep) c.rect(ex - er, -12, er * 2, 1.2); // shut
      else c.arc(ex, -12 + step, er, 0, Math.PI * 2);
      c.fill();
    }
    // The shell: an old book cover, spine up, brass at the corners.
    const flinch = Math.max(0, 1 - (clock - i.clackedAt) / 0.25);
    c.translate(0, -flinch * 3 - Math.abs(step));
    c.fillStyle = '#7a2f3c';
    c.strokeStyle = '#2a0f18';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-22, -7);
    c.quadraticCurveTo(-18, -26, 0, -26);
    c.quadraticCurveTo(14, -25, 14, -8);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = '#d9a95a';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(-17, -10);
    c.quadraticCurveTo(-13, -21, 0, -21);
    c.quadraticCurveTo(9, -20, 9, -10);
    c.moveTo(-7, -24);
    c.lineTo(-9, -10);
    c.moveTo(2, -24);
    c.lineTo(1, -10);
    c.stroke();
    if (flinch > 0) {
      c.strokeStyle = `rgba(230, 250, 255, ${flinch})`;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(-4, -10, 24, Math.PI * 1.15, Math.PI * 1.85);
      c.stroke();
    }
    if (i.dazed > 0) { // stars going round its head
      c.fillStyle = '#ffe3a3';
      for (let n = 0; n < 3; n++) {
        const a = time * 5 + (n * Math.PI * 2) / 3;
        c.beginPath();
        c.arc(14 + Math.cos(a) * 15, -26 + Math.sin(a) * 4, 2.5, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  },
};
