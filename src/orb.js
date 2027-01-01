// The orb is 'held', 'flying', 'resting' or 'returning', and 'broken' while a
// hero who had thrown it lies dead.
// x and y are its centre. It is small in flight and grows when it settles.
const ORB_REFORMS = 2.5; // seconds until a burst orb is back in hand
const SPARK_FLIGHT = 0.85; // how long one spark takes to get home
const ORB_MELTS_IN = 1.5;   // seconds of fire a plain orb can take
const ORB_FLY_RADIUS = 8;   // must stay under half the player's width, so it never starts inside a wall
const ORB_REST_RADIUS = 16; // big enough to stand on
const ORB_PULL = 48;          // how close to a plate or lamp it is drawn onto it
const THROW_ROOM = 24;        // nearer than this to something low, the arm lifts over it
const SPOT_REACH = 90;        // how far past the usual reach a plate or lamp still counts
const ORB_PULL_SPEED = 420;

// Where each spark of a burst orb lies until it lifts, and how it flies home.
function scatter(x, y, melted = false) {
  return Array.from({ length: 18 }, (_, n) => ({
    x: x + (Math.random() - 0.5) * (melted ? 40 : 130),
    y: y + (melted ? 6 + Math.random() * 6 : (Math.random() - 0.7) * 60), // a pool, or shards
    wait: 1.15 + (n / 18) * 0.45 + Math.random() * 0.05,
    arc: -40 - Math.random() * 80, // how high it swings
    turn: (n / 18) * Math.PI * 2,
    size: 1.8 + Math.random() * 2,
  }));
}

const orb = {
  state: 'held',
  x: 0, y: 0, vx: 0, vy: 0,
  r: ORB_FLY_RADIUS,
  cargo: null, // the fragment the golden orb is bringing home
  caughtAt: -9, // when it took hold of it
  broughtAt: -9, // and when it got it to the hero
  aflame: -9, // when fire was last against it
  glancedAt: -9, // when the golden light last glanced off armour
  hitAt: null,   // and where
  drain: 0, // how much of its light trapped shades have drunk, 0 to 1
  heat: 0, // how far it has melted, 0 to 1; kept until it is back in hand
  fired: false, // whether fire is at it just now
  pooled: false, // and whether it lies on the fire's mouth

  reset() {
    this.state = 'held';
    this.cargo = null; // whatever it had not yet brought is back in its place
    this.heat = 0;
    this.r = ORB_FLY_RADIUS;
    this.vx = this.vy = 0;
  },

  // In the flames, or lying on a fire's mouth, it slowly runs away to nothing
  // and gathers itself again; between flames it holds as it is, and a recall
  // saves it. The golden orb does not melt.
  cook(dt) {
    if (vault.has('warm')) return;
    this.heat += dt / ORB_MELTS_IN;
    if (this.heat >= 1) this.shatter(true);
  },

  // Burst against something it cannot harm; it gathers itself again.
  shatter(melted = false) {
    if (!melted) debris.breakOrb(this.x, this.y);
    this.heat = this.drain = 0;
    sound.play('orbBreak');
    this.state = 'broken';
    this.goal = null;
    this.reforms = ORB_REFORMS;
    this.sparks = scatter(this.x, this.y, melted);
  },

  // The hero's open hand, where a held orb floats.
  hand() {
    return { x: player.x + player.w / 2 + player.facing * 24 * art.heroScale, y: player.y + player.h - 13 * art.heroScale };
  },

  // The sparks of a burst orb as they are now: first lying in wait, then on an
  // arc to the hand, wherever it has got to, circling in as they arrive.
  gathering() {
    if (this.state !== 'broken' || !(this.reforms > 0) || player.dead) return [];
    const age = ORB_REFORMS - this.reforms, hand = this.hand();
    return this.sparks.filter(() => age > 0.45).map((s) => {
      const k = Math.max(0, Math.min(1, (age - s.wait) / SPARK_FLIGHT));
      const at = (k) => {
        const e = k * k * (3 - 2 * k), swirl = Math.sin(Math.PI * Math.max(0, k - 0.5) * 2) * 20;
        const a = s.turn + k * 9;
        return {
          x: s.x + (hand.x - s.x) * e + Math.cos(a) * swirl,
          y: s.y + (hand.y - s.y) * e + Math.sin(a) * swirl + Math.sin(Math.PI * e) * s.arc,
        };
      };
      const glimmer = 0.55 + 0.45 * Math.sin(age * 11 + s.turn * 3);
      return { ...at(k), tail: at(Math.max(0, k - 0.09)), size: s.size,
               alpha: k > 0 ? 1 : Math.min(1, (age - 0.45) / 0.3) * glimmer, home: k };
    });
  },

  // Where a throw starts.
  origin() {
    return { x: player.x + player.w / 2, y: player.y + player.h - 22 };
  },

  // Where a throw toward `x` leaves from. Hard against something low, the hand
  // would throw straight into it, so the arm lifts the orb clear over its top.
  start(x) {
    const from = this.origin(), way = Math.sign(x - from.x) || 1;
    const low = level.solids.filter(([sx, sy, sw, sh]) => {
      const gap = way > 0 ? sx - from.x : from.x - (sx + sw);
      return gap >= 0 && gap <= THROW_ROOM && sy >= player.y - 12 &&
             sy < from.y + ORB_FLY_RADIUS && sy + sh > from.y - ORB_FLY_RADIUS;
    });
    if (!low.length) return from;
    const over = { x: from.x, y: Math.min(...low.map((r) => r[1])) - ORB_FLY_RADIUS - 3 };
    const room = !level.solids.some((r) => touches({ ...over, r: ORB_FLY_RADIUS }, ...r));
    return room ? over : from;
  },

  // The throw toward the mouse, or null if there is none: deep inside a wall,
  // or behind something. No path, no throw. Aimed past the reach, it goes as
  // far that way as it can.
  aim() {
    if (!input.mouse) return null;
    const mouseX = input.mouse.x + cameraX();
    const mouseY = input.mouse.y - Math.round(rise);
    const from = this.start(mouseX);
    const aim = this.aimFrom(from, mouseX, mouseY);
    return aim && { ...aim, from };
  },

  aimFrom(from, mouseX, mouseY) {
    const far = Math.hypot(mouseX - from.x, mouseY - from.y);
    if (far <= config.throwRange) return this.aimAt(from, mouseX, mouseY);

    // A plate or lamp pointed at, a little past the reach, is still thrown to.
    const spot = spotNear(mouseX, mouseY);
    if (spot && Math.hypot(spot.x - from.x, spot.y - from.y) <= config.throwRange + SPOT_REACH) {
      const velocity = findThrow(from, spot);
      if (velocity) return { point: { ...spot, r: ORB_REST_RADIUS }, velocity };
    }
    // Otherwise to the edge of the reach, or short of it if that is in stone.
    for (let reach = config.throwRange; reach >= 60; reach -= 16) {
      const aim = this.aimAt(from, from.x + (mouseX - from.x) * reach / far, from.y + (mouseY - from.y) * reach / far);
      if (aim) return aim;
    }
    return null;
  },

  // A throw to one point within reach.
  aimAt(from, x, y) {
    const point = { x, y, r: ORB_REST_RADIUS };
    pushOut(point); // the orb can't hover inside a wall or floor
    // Allow a small nudge off a surface, not a jump to somewhere else.
    const solid = Math.hypot(point.x - x, point.y - y) > ORB_REST_RADIUS + 4;
    // Near a plate or a lamp the ring jumps onto it, if a throw can get there.
    const spot = spotNear(point.x, point.y);
    if (solid && !spot) return null;
    for (const to of [spot, solid ? null : point].filter(Boolean)) {
      const velocity = findThrow(from, to);
      if (velocity) return { point: { ...to, r: ORB_REST_RADIUS }, velocity };
    }
    return null;
  },

  // Come to rest close by a plate or a lamp, it is drawn the rest of the way.
  drawIn(dt) {
    const spot = spotNear(this.x, this.y);
    if (!spot) return;
    const far = Math.hypot(spot.x - this.x, spot.y - this.y);
    if (far < 0.5) return;
    const k = Math.min(1, (ORB_PULL_SPEED * dt) / far);
    const next = { x: this.x + (spot.x - this.x) * k, y: this.y + (spot.y - this.y) * k, r: this.r - 1 };
    if (level.solids.some((rect) => touches(next, ...rect))) return; // not through walls
    this.x = next.x;
    this.y = next.y;
  },

  update(dt) {
    const mine = orbs.selected === 'light'; // else the clicks are for the heavy one
    const throwPressed = mine && input.consumeThrow();
    const recallPressed = mine && input.consumeRecall();
    if (player.dead) return; // the orb waits where it is until the hero is back
    if (this.state === 'broken') {
      if ((this.reforms -= STEP) <= 0) {
        this.reset();
        this.reformedAt = clock;
      }
      return;
    }

    if (this.state === 'held') {
      // Aimed at a hollow of the door, a fragment flies and the orb stays.
      const slot = throwPressed && gate.aim();
      const aim = throwPressed && !slot && this.aim();
      if (slot) gate.throwFragment(slot);
      else if (aim) {
        player.facing = Math.sign(aim.velocity.vx) || player.facing;
        // The point to stop at is fixed at the moment of the throw.
        Object.assign(this, aim.from ?? this.origin(), aim.velocity, { state: 'flying', goal: aim.point });
      }
      return;
    }
    if (recallPressed) {
      this.recall();
    }

    if (this.state === 'resting' && !orbs.lost) this.drawIn(dt);

    if (this.state === 'flying') {
      const { hit, atRest } = flyStep(this, dt);
      if (hit) this.goal = null; // something was in the way, so it falls as usual
      if (this.goal && atPoint(this, this.goal)) this.hover();
      else if (atRest) this.settle();
      if (this.y > pitDepth(this.x) + 60) this.state = 'returning';
    } else if (this.state === 'returning') {
      // Flies home through walls, so it can never get stuck.
      const to = this.origin();
      const dist = Math.hypot(to.x - this.x, to.y - this.y);
      const travel = config.recallSpeed * dt;
      if (dist <= travel + 8) {
        const { cargo } = this; // home, and what it carries with it
        this.reset();
        this.cargo = cargo;
        return;
      }
      this.x += ((to.x - this.x) / dist) * travel;
      this.y += ((to.y - this.y) / dist) * travel;
    }
  },

  recall() {
    this.state = 'returning';
    this.r = ORB_FLY_RADIUS;
  },

  settle() {
    this.state = 'resting';
    this.arrivedAt = clock;
    this.y -= ORB_REST_RADIUS - this.r; // keep its underside on the floor
    this.r = ORB_REST_RADIUS;
    // Growing may push it into a wall, so move it back out sideways.
    for (const [sx, sy, sw, sh] of level.solids) {
      if (!touches(this, sx, sy, sw, sh)) continue;
      this.x = this.x < sx + sw / 2 ? sx - this.r : sx + sw + this.r;
    }
  },

  // The golden light does not break on armour: it glances off, high up and to
  // whichever side chance takes it, and hangs there until it is called home.
  glance(top) {
    const side = Math.random() < 0.5 ? -1 : 1, across = 25 + Math.random() * 75;
    const rise = Math.max(60, this.y - (top - 100 - Math.random() * 50)), gravity = config.orbGravity;
    this.glancedAt = clock;
    this.state = 'flying'; // it may have stopped on what it struck
    this.r = ORB_FLY_RADIUS;
    this.hitAt = { x: this.x, y: this.y };
    this.goal = { x: this.x + side * across, y: this.y - rise };
    this.vy = -Math.sqrt(2 * gravity * rise);
    this.vx = (this.goal.x - this.x) / (-this.vy / gravity); // there as it stops rising
  },

  // Stop in mid-air at the goal. A hovering orb counts as resting.
  hover() {
    Object.assign(this, { x: this.goal.x, y: this.goal.y, vx: 0, vy: 0, r: ORB_REST_RADIUS, state: 'resting' });
    this.arrivedAt = clock;
    pushOut(this);
  },

  // The aim point and the dots leading to it, or null when a throw isn't possible.
  preview() {
    const aim = gate.aim() || this.aim();
    if (!aim) return null;
    const { point, velocity, slot } = aim;
    const ghost = { r: ORB_FLY_RADIUS, ...(aim.from ?? this.origin()), ...velocity, pass: slot !== undefined };
    const points = [];
    for (let i = 1; i <= 480; i++) {
      const { hit } = flyStep(ghost, STEP);
      if (hit || atPoint(ghost, point)) break;
      if (i % 6 === 0) points.push({ x: ghost.x, y: ghost.y });
    }
    return { point, points, slot };
  },
};

// Flight times to try, as multiples of the one needing the least strength.
// Longer times are higher lobs, which can clear obstacles.
const FLIGHT_TIMES = [1, 1.2, 0.8, 1.4, 0.65, 1.6, 1.85, 2.1, 2.4];

// A velocity that carries the orb from `from` to `to` without hitting anything, or null.
// `pass` is for a fragment bound for the door: it goes past the unseen wall that
// holds the hero back from it.
function findThrow(from, to, pass = false) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const easiest = Math.sqrt((2 * Math.max(Math.hypot(dx, dy), 1)) / config.orbGravity);
  for (const k of FLIGHT_TIMES) {
    const t = easiest * k;
    const velocity = {
      vx: dx / t,
      vy: dy / t - (config.orbGravity * (t + STEP)) / 2, // STEP term matches flyStep exactly
    };
    if (Math.hypot(velocity.vx, velocity.vy) > config.throwSpeed) continue;
    const ghost = { r: ORB_FLY_RADIUS, ...from, ...velocity, pass };
    for (let i = 0; i < 480; i++) {
      const { hit } = flyStep(ghost, STEP);
      if (hit) break;
      if (atPoint(ghost, to)) return velocity;
    }
  }
  return null;
}

// Move a round body out of any solid it overlaps, the shortest way.
function pushOut(body) {
  for (const [sx, sy, sw, sh] of level.solids) {
    if (!touches(body, sx, sy, sw, sh)) continue;
    const moves = [
      { x: sx - body.r - body.x, y: 0 },
      { x: sx + sw + body.r - body.x, y: 0 },
      { x: 0, y: sy - body.r - body.y },
      { x: 0, y: sy + sh + body.r - body.y },
    ];
    const best = moves.reduce((a, b) => (Math.abs(b.x + b.y) < Math.abs(a.x + a.y) ? b : a));
    body.x += best.x;
    body.y += best.y;
  }
}

function atPoint(body, point) {
  return Math.hypot(body.x - point.x, body.y - point.y) <= 8;
}

function touches(body, sx, sy, sw, sh) {
  return body.x - body.r < sx + sw && body.x + body.r > sx &&
         body.y - body.r < sy + sh && body.y + body.r > sy;
}

// One physics step for the orb (also used by the aim preview).
function flyStep(body, dt) {
  let hit = false;
  let onFloor = false;
  body.vy += config.orbGravity * dt;

  body.x += body.vx * dt;
  for (const rect of level.solids) {
    const [sx, sy, sw, sh] = rect;
    if (body.pass && rect === gate.block) continue;
    if (!touches(body, sx, sy, sw, sh)) continue;
    body.x = body.vx > 0 ? sx - body.r : sx + sw + body.r;
    body.vx *= -config.orbBounce;
    hit = true;
  }

  body.y += body.vy * dt;
  for (const rect of level.solids) {
    const [sx, sy, sw, sh] = rect;
    if (body.pass && rect === gate.block) continue;
    if (!touches(body, sx, sy, sw, sh)) continue;
    hit = true;
    if (body.vy > 0) {
      body.y = sy - body.r;
      onFloor = true;
      if (body.vy > 120) { // real impact: bounce and lose some speed
        body.vy *= -config.orbBounce;
        body.vx *= 0.7;
      } else {
        body.vy = 0;
      }
    } else {
      body.y = sy + sh + body.r;
      body.vy = 0;
    }
  }

  if (onFloor && body.vy === 0) body.vx = approach(body.vx, 0, config.orbRollFriction * dt);
  return { hit, atRest: onFloor && body.vy === 0 && body.vx === 0 };
}

// Where the orb should sit to work the plate or lamp nearest x, y, if one is
// close enough to draw it. A wide plate counts from anywhere along it.
function spotNear(x, y) {
  let best = null, least = ORB_PULL;
  level.switches.forEach(([sx, sy, sw, sh], i) => {
    if (level.stillSeals.includes(i) || level.heavyPlates.includes(i)) return; // not the light's work
    if (level.catches[i] !== undefined) return; // pressed by a stopped blade, not by lying on it
    if (level.weightSeals.includes(i) || level.drawer?.seal === i) return; // these want weight
    if (library.lit.includes(i) && level.lampSeals.includes(i)) return; // this lamp burns already
    const spot = { x: sx + sw / 2, y: sy + sh - ORB_REST_RADIUS };
    const far = Math.hypot(Math.max(0, Math.abs(x - spot.x) - sw / 2), y - spot.y);
    if (far < least) [best, least] = [spot, far];
  });
  const open = shrine.here(); // and a shrine not yet used draws it in too
  if (open && !shrine.taken(open)) {
    const spot = shrine.bowl(open), far = Math.hypot(x - spot.x, y - spot.y);
    if (far < least) best = spot;
  }
  return best;
}
