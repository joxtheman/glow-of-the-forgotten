// The Ember Orb, and switching between it and the light one. It falls in a short
// arc, stays where it lands, is a step there, holds any plate (the broad ones
// only it can), and breaks weak floors: one to a throw, or, once chapter
// two's shrine gives it Meteor, every one on the way down. Its own light shows nothing.
const HEAVY_GRAVITY = 2200;
const HEAVY_RANGE = 250;  // how far off it can be aimed
const HEAVY_SPEED = 800;  // strongest possible throw
const HEAVY_FARTHER = 90; // added to both once it has learned Comet
const HEAVY_SMASH = 200;  // falling faster than this, it breaks a weak floor
const HEAVY_RECALL = 900;

const heavy = {
  state: 'held', // 'held', 'flying', 'resting' or 'returning'
  x: 0, y: 0, vx: 0, vy: 0,
  r: ORB_FLY_RADIUS,
  broken: [], // weak floors gone until the hero is back at a checkpoint
  spent: false, // this throw has broken its floor
  reforms: 0,   // until a broken one is whole again
  throws: 0, // so that one throw strikes a thing only once
  landedAt: -9,

  reset() {
    this.state = 'held';
    this.r = ORB_FLY_RADIUS;
    this.vx = this.vy = 0;
    for (const rect of this.broken) if (level.weak.includes(rect)) setSolid(rect, true);
    this.broken = [];
  },

  // The throw toward the mouse. It reaches that point and carries on falling.
  aim() {
    if (!input.mouse) return null;
    let x = input.mouse.x + cameraX(), y = input.mouse.y - Math.round(rise);
    const from = orb.start(x);
    const far = Math.hypot(x - from.x, y - from.y);
    const more = vault.has('longArm') ? HEAVY_FARTHER : 0;
    const range = HEAVY_RANGE + more, strongest = HEAVY_SPEED + more * 2;
    // Aimed right at a plate a little past the usual reach, it still goes there.
    const onPlate = level.switches.some(([sx, sy, sw]) => Math.abs(x - (sx + sw / 2)) < sw / 2 + 34
      && Math.abs(y - sy) < 44 && Math.hypot(sx + sw / 2 - from.x, sy - 4 - from.y) <= range + 90);
    if (far > range && !onPlate) {
      x = from.x + (x - from.x) * range / far;
      y = from.y + (y - from.y) * range / far;
    }
    // Near a plate it goes for the middle of it.
    for (const [sx, sy, sw] of level.switches) {
      if (Math.abs(x - (sx + sw / 2)) < sw / 2 + 34 && Math.abs(y - sy) < 44) { x = sx + sw / 2; y = sy - 4; }
    }
    const dx = x - from.x, dy = y - from.y;
    const time = Math.sqrt((2 * Math.max(Math.hypot(dx, dy), 30)) / HEAVY_GRAVITY);
    let vx = dx / time, vy = dy / time - (HEAVY_GRAVITY * (time + STEP)) / 2;
    const speed = Math.hypot(vx, vy);
    if (speed > strongest) { vx *= strongest / speed; vy *= strongest / speed; }
    return { velocity: { vx, vy }, from };
  },

  // The dots of the arc, and where it will come down.
  preview() {
    const aim = this.aim();
    if (!aim) return null;
    const ghost = { r: ORB_FLY_RADIUS, ...aim.from, ...aim.velocity };
    const points = [], through = []; // the floors the upgraded orb will break
    for (let i = 1; i <= 360; i++) {
      const { floor, speed } = heavyStep(ghost, STEP, through);
      if (i % 6 === 0) points.push({ x: ghost.x, y: ghost.y });
      if (floor && vault.has('weight') && level.weak.includes(floor) && (through.length || speed > HEAVY_SMASH)) {
        through.push(floor);
        ghost.vy = speed * 0.5;
        continue;
      }
      if (floor || ghost.y > level.height) break;
    }
    return { point: { x: ghost.x, y: ghost.y }, points };
  },

  // Plain, a creature walking into it breaks it; it is soon back in hand.
  shatter() {
    debris.breakOrb(this.x, this.y, emberColour);
    this.sparks = scatter(this.x, this.y); // and they find their way home, as the light's do
    sound.play('orbBreak');
    this.state = 'broken';
    this.r = ORB_FLY_RADIUS;
    this.reforms = ORB_REFORMS;
  },

  hand() { return orb.hand(); },
  gathering() { return orb.gathering.call(this); },

  recall() {
    this.state = 'returning';
    this.r = ORB_FLY_RADIUS;
  },

  update(dt) {
    if (player.dead) return;
    const mine = orbs.selected === 'heavy';
    const throwPressed = mine && input.consumeThrow();
    const recallPressed = mine && input.consumeRecall();
    if (this.state === 'broken') {
      if ((this.reforms -= dt) <= 0) {
        this.state = 'held';
        this.reformedAt = clock;
        sound.play('reform');
      }
      return;
    }
    if (this.state === 'held') {
      const aim = throwPressed && this.aim();
      if (aim) {
        player.facing = Math.sign(aim.velocity.vx) || player.facing;
        Object.assign(this, aim.from, aim.velocity, { state: 'flying', spent: false });
        this.throws++;
        sound.play('throw');
      }
      return;
    }
    if (recallPressed) {
      this.recall();
    }
    if (this.state === 'flying') {
      const { floor, speed } = heavyStep(this, dt);
      // The first floor takes a hard fall to break. Past that the plain orb has
      // nothing left, and the upgraded one does not slow for any.
      const harder = vault.has('weight');
      const breaks = floor && level.weak.includes(floor) &&
                     (this.spent ? harder : speed > HEAVY_SMASH);
      if (breaks) this.smash(floor, speed);
      else if (floor) this.land();
      if (this.y > level.height + 60) this.state = 'returning';
    } else if (this.state === 'returning') {
      const to = orb.origin();
      const far = Math.hypot(to.x - this.x, to.y - this.y), travel = HEAVY_RECALL * dt;
      if (far <= travel + 8) {
        this.state = 'held';
        sound.play('catch');
        return;
      }
      this.x += ((to.x - this.x) / far) * travel;
      this.y += ((to.y - this.y) / far) * travel;
    }
  },

  smash(rect, speed) {
    setSolid(rect, false);
    this.broken.push(rect);
    this.spent = true;
    this.vy = speed * 0.5; // it goes on through
    const [x, y, w, h] = rect;
    debris.burst(x, y, w, h);
    sound.play('crumble');
    sound.play('slam');
  },

  land() {
    this.state = 'resting';
    this.y -= ORB_REST_RADIUS - this.r;
    this.r = ORB_REST_RADIUS;
    for (const [sx, sy, sw, sh] of level.solids) {
      if (!touches(this, sx, sy, sw, sh)) continue;
      this.x = this.x < sx + sw / 2 ? sx - this.r : sx + sw + this.r;
    }
    this.landedAt = clock;
    sound.play('thud');
  },

  // Flying, it drags its fire behind it like a falling star.
  trail: [],
  fireTrail(c, time) {
    const moving = this.state === 'flying' || this.state === 'returning';
    const last = this.trail[this.trail.length - 1];
    if (moving && (!last || Math.hypot(this.x - last.x, this.y - last.y) > 2)) this.trail.push({ x: this.x, y: this.y });
    else if (!moving) this.trail.shift();
    while (this.trail.length > 16) this.trail.shift();
    if (last && Math.hypot(this.x - last.x, this.y - last.y) > 90) this.trail = []; // it was moved, not thrown
    c.save();
    c.globalCompositeOperation = 'lighter';
    // Filled in between the points, so it streams rather than beads.
    const long = (this.trail.length - 1) * 4;
    for (let n = 0; n < long; n++) {
      const i = Math.floor(n / 4), from = this.trail[i], to = this.trail[i + 1], f = (n % 4) / 4;
      const k = (n + 1) / long, jitter = Math.sin(time * 23 + n * 1.3) * 3.5 * (1 - k);
      c.fillStyle = `rgba(255, ${Math.round(30 + 150 * k)}, 10, ${0.04 + 0.16 * k})`;
      c.beginPath();
      c.arc(from.x + (to.x - from.x) * f + jitter, from.y + (to.y - from.y) * f - jitter, this.r * (0.15 + 0.95 * k), 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  },

  // Weak floors, the broad plates, and the orb itself.
  draw(c, time) {
    for (const rect of level.weak) {
      if (this.broken.includes(rect)) continue;
      const [x, y, w, h] = rect;
      c.fillStyle = '#6d5a4e';
      c.fillRect(x, y, w, h);
      c.strokeStyle = '#2a1f1a';
      c.lineWidth = 2;
      c.strokeRect(x + 1, y + 1, w - 2, h - 2);
      c.beginPath(); // the cracks that give it away
      for (let at = x + 14; at < x + w - 8; at += 24) {
        c.moveTo(at, y + 1);
        c.lineTo(at + 7, y + h * 0.5);
        c.lineTo(at + 1, y + h - 1);
      }
      c.stroke();
    }
    level.heavyPlates.forEach((i) => {
      const s = objects.switches[i];
      if (!s) return;
      const [x, y, w, h] = s.rect, down = s.pressed ? 4 : 0;
      c.fillStyle = '#3a2026';
      c.fillRect(x - 6, y + h - 4, w + 12, 4);
      c.fillStyle = s.pressed ? '#ffb070' : '#b85a2c';
      c.fillRect(x, y + down, w, h - down);
    });
    if (!level.heavy || player.dead || this.state === 'broken') return;
    if (this.state === 'held') {
      if (orbs.selected !== 'heavy') return;
      const { x, y } = orb.hand();
      drawEmberOrb(c, x, y, 7, time, true, true);
      return;
    }
    this.fireTrail(c, time);
    drawEmberOrb(c, this.x, this.y, this.r * 0.95, time, true, true);
    const since = clock - this.landedAt;
    if (this.state === 'resting' && since >= 0 && since < 0.35) { // the thud
      const k = since / 0.35;
      c.strokeStyle = `rgba(255, 190, 120, ${1 - k})`;
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(this.x, this.y + this.r, 16 + 46 * k, 5 + 9 * k, 0, 0, Math.PI * 2);
      c.stroke();
    }
  },
};

// The Ember Orb's own colours, for when it is in pieces.
function emberColour(part, alpha = 1) {
  const tone = { halo: '255, 120, 60', body: '201, 85, 47', shine: '255, 214, 160' }[part];
  return `rgba(${tone}, ${alpha})`;
}

// One step of its flight: no bounce and no roll. `floor` is what it came down on.
// `gone` lists solids to pass through, as though already broken.
function heavyStep(body, dt, gone = []) {
  let floor = null, speed = 0;
  body.vy += HEAVY_GRAVITY * dt;
  body.x += body.vx * dt;
  for (const rect of level.solids) {
    const [sx, sy, sw, sh] = rect;
    if (gone.includes(rect) || !touches(body, sx, sy, sw, sh)) continue;
    body.x = body.vx > 0 ? sx - body.r : sx + sw + body.r;
    body.vx = 0;
  }
  body.y += body.vy * dt;
  for (const rect of level.solids) {
    const [sx, sy, sw, sh] = rect;
    if (gone.includes(rect) || !touches(body, sx, sy, sw, sh)) continue;
    if (body.vy > 0) {
      body.y = sy - body.r;
      floor = rect;
      speed = body.vy;
      body.vx = 0;
    } else body.y = sy + sh + body.r;
    body.vy = 0;
  }
  return { floor, speed };
}

// Which orb is in the hand.
const orbs = {
  selected: 'light',
  active() { return this.selected === 'heavy' ? heavy : orb; },

  load() {
    this.lost = !!level.lostLight; // the light orb, until it is found again
    this.selected = this.lost ? 'heavy' : 'light';
    heavy.broken = [];
    heavy.reset();
    ink.load();
    library.load();
    document.body.classList.toggle('two-orbs', !!level.heavy && !this.lost);
  },

  // Where it drifted to, waiting to be touched.
  keepLost() {
    const { x, y } = level.lostLight;
    Object.assign(orb, { state: 'resting', x, y: y + Math.sin(clock * 2) * 4, r: ORB_REST_RADIUS, vx: 0, vy: 0, goal: null });
    if (player.dead || !playerOverlaps([x - 18, y - 18, 36, 36])) return;
    this.lost = false;
    orb.reset();
    document.body.classList.add('two-orbs');
    sound.play('memory');
  },

  swap() {
    if (!level.heavy || this.lost || player.dead || menu.paused) return;
    this.selected = this.selected === 'light' ? 'heavy' : 'light';
    this.swappedAt = clock;
    sound.play(this.selected === 'heavy' ? 'swapHeavy' : 'swapLight');
  },

  // With the chosen orb in hand, recall fetches the other one.
  update() {
    if (this.lost) this.keepLost();
    if (!level.heavy || this.lost || player.dead) return;
    const chosen = this.active(), other = chosen === heavy ? orb : heavy;
    if (chosen.state === 'held' && ['flying', 'resting'].includes(other.state) && input.consumeRecall()) other.recall();
  },
};

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyQ' && !e.repeat && !e.ctrlKey && !e.metaKey) orbs.swap();
});
let wheelAt = 0; // one notch, one switch
document.getElementById('game').addEventListener('wheel', (e) => {
  if (!level.heavy) return;
  e.preventDefault();
  if (performance.now() - wheelAt > 220) orbs.swap();
  wheelAt = performance.now();
}, { passive: false });
document.getElementById('touch-swap').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  orbs.swap();
});
