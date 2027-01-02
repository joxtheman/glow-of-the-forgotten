const WIND_SPEED = 280; // how fast rising air carries the hero
const WIND_PULL = 2600; // and how quickly it takes hold
const ICE_ACCEL = 420; // slow to get going on ice
const ICE_DECEL = 160; // and slower still to stop
const FATAL_DROP = 400; // falling further than this, from the top of the jump, breaks you

const player = {
  w: 24,
  h: 36,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  facing: 1,
  grounded: false,
  coyote: 0, // time left to jump after leaving a ledge
  buffer: 0, // time left that an early jump press is remembered
  dead: 0,   // time left before respawning after breaking apart
  checkpoint: { x: level.spawn.x, y: level.spawn.y + 40 }, // feet position
  lit: new Map(), // shrines reached in this level, and when (for the flare)

  respawn() {
    this.x = this.checkpoint.x;
    this.y = this.checkpoint.y - this.h;
    this.vx = this.vy = 0;
    this.coyote = this.buffer = this.dead = 0;
    this.grounded = false;
    this.footing = null; // nothing stood on yet
    this.sprung = false;
    this.peak = Infinity; // the highest the feet have been since then
    orb.reset();
    heavy.reset();
    ink.reset();
    library.reset();
    enemies.reset();
    objects.resetChimes();
    inkwells.reset();
    maps.reset();
    printing.reset();
    nursery.reset();
    lamp.reset();
  },

  // Start the current level from its beginning.
  reset() {
    this.checkpoint = { x: level.spawn.x, y: level.spawn.y + 40 };
    this.facing = 1;
    this.lit = new Map();
    this.respawn();
  },

  doorLit() {
    for (const c of this.lit.keys()) if (c.door) return true;
    return false;
  },

  // Every death waits this long before the hero is back at a checkpoint: the
  // one closest to where they fell, out of the level start and lit shrines.
  die() {
    this.dead = 1.3;
    orb.reforms = 0; // a gathering orb waits for the hero instead
    // An orb that is out in the world breaks along with its hero.
    if (orb.state !== 'held' && orb.state !== 'broken') {
      debris.breakOrb(orb.x, orb.y);
      orb.state = 'broken'; // no light, no weight, until the hero is back
      sound.play('orbBreak');
    }
    const start = { x: level.spawn.x, y: level.spawn.y + 40 };
    // In a tower the floor he fell from counts before how far along it is.
    const from = this.footing?.feet ?? this.y + this.h;
    const distance = (c) => Math.abs(c.x - this.x) + (level.storeys ? 100000 * Math.abs(storeyOf(c.y) - storeyOf(from)) : 0);
    this.checkpoint = [start, ...this.lit.keys()]
      .reduce((best, c) => (distance(c) < distance(best) ? c : best));
  },

  // One touch of a spike or a creature breaks the hero, with or without the orb.
  hurt() {
    if (this.dead) return;
    debris.burst(this.x, this.y, this.w, this.h); // break into cubes
    this.die();
  },

  update(dt) {
    if (this.dead) {
      input.consumeJump(); // don't remember presses made while broken
      this.dead = Math.max(0, this.dead - dt);
      if (!this.dead) this.respawn();
      return;
    }

    // On a floor that is folding over, it is the floor that moves.
    if (maps.riding) {
      input.consumeJump();
      this.vx = this.vy = 0;
      return;
    }

    // Horizontal
    const dir = input.direction;
    if (dir) this.facing = dir;
    let accel = config.airAccel;
    if (this.grounded) accel = dir ? config.groundAccel : config.groundDecel;
    if (this.grounded && objects.onIce()) accel = dir ? ICE_ACCEL : ICE_DECEL;
    this.vx = approach(this.vx, dir * config.runSpeed, accel * dt);

    // Jump timers
    this.coyote = this.grounded ? config.coyoteTime : Math.max(0, this.coyote - dt);
    const pressed = input.consumeJump();
    this.buffer = pressed ? config.jumpBuffer : Math.max(0, this.buffer - dt);

    // Gravity and jump speed follow from the two values you can feel.
    const gravity = (2 * config.jumpHeight) / config.timeToApex ** 2;
    const wantsJump = pressed || this.buffer > 0;
    const canJump = this.grounded || this.coyote > 0;
    if (wantsJump && canJump) {
      this.vy = -(2 * config.jumpHeight) / config.timeToApex;
      this.coyote = this.buffer = 0;
    }

    let multiplier = 1;
    if (this.vy > 0) multiplier = config.fallGravity;
    else if (!input.jumpHeld && !this.sprung) multiplier = config.releaseGravity;
    if (this.vy >= 0) this.sprung = false; // a spring's throw is not cut short
    // Rising air overrules gravity while any part of the hero is in it.
    const inWind = level.vents.some((v) => objects.windOn(v) && playerOverlaps(v.rect));
    this.vy = inWind ? approach(this.vy, -WIND_SPEED, WIND_PULL * dt)
                     : Math.min(this.vy + gravity * multiplier * dt, config.maxFallSpeed);
    if (inWind) this.peak = this.y + this.h; // carried, so a fall starts where it lets go

    this.move(this.vx * dt, 0);
    this.grounded = false;
    const feetBefore = this.y + this.h;
    this.move(0, this.vy * dt);
    nursery.stand(this.vy * dt, feetBefore);

    if (this.grounded) this.land();
    else this.peak = Math.min(this.peak, this.y + this.h);
    for (const rect of level.hazards) {
      if (playerOverlaps(rect)) this.hurt();
    }
    if (this.dead) return;

    // Each shrine stands on an invisible upright line. Crossing it at any height,
    // walking or jumping, makes that shrine your return point, once.
    for (const c of level.checkpoints) {
      const line = c.x + 12; // the middle of the shrine
      // In a tower he may come down beside one: standing near, on its own floor, lights it.
      if (level.storeys) {
        if (!this.grounded || Math.abs(this.y + this.h - c.y) > 2 || Math.abs(this.x + this.w / 2 - line) > 110) continue;
      } else if (this.x > line || this.x + this.w < line) continue;
      if (this.lit.has(c)) continue;
      this.checkpoint = c;
      this.lit.set(c, clock);
      sound.play('checkpoint');
      spot.keep();
    }
    // The exit's own lantern saves too: once at the door, you come back to it.
    if (!level.relic && !level.testRoom && this.grounded && !this.doorLit()
        && Math.abs(this.y + this.h - gate.floor) < 2 && this.x > gate.x - 170 && this.x < gate.x) {
      this.checkpoint = { x: this.x, y: gate.floor, door: true };
      this.lit.set(this.checkpoint, clock);
      sound.play('checkpoint');
      spot.keep();
    }
    if (this.y > pitDepth(this.x + this.w / 2)) this.die(); // fell down a pit
  },

  // Remember what the hero stands on. A fall counts from its highest point, so
  // jumping off a ledge is harder to survive than stepping off it.
  land() {
    const feet = this.y + this.h, fell = feet - this.peak;
    const tower = level.climb, middle = this.x + this.w / 2, from = this.footing;
    this.footing = { feet, inTower: !!tower && middle > tower.left && middle < tower.right };
    this.peak = feet;
    // Some levels are unforgiving all over; in the rest only the tower is.
    if ((level.deadlyFalls || from?.inTower) && fell > FATAL_DROP) this.hurt();
  },

  // Move along one axis and push back out of any solid.
  move(dx, dy) {
    const feetBefore = this.y + this.h;
    this.x += dx;
    this.y += dy;
    for (const [sx, sy, sw, sh] of level.solids) {
      const overlaps = this.x < sx + sw && this.x + this.w > sx &&
                       this.y < sy + sh && this.y + this.h > sy;
      if (!overlaps) continue;
      // Coming off a child\u2019s way, a ledge just above the feet is stepped up onto.
      if (dx && this.walking && this.y + this.h - sy <= 14) { this.y = sy - this.h; continue; }
      if (dx > 0) { this.x = sx - this.w; this.vx = 0; }
      if (dx < 0) { this.x = sx + sw; this.vx = 0; }
      if (dy > 0) { this.y = sy - this.h; this.vy = 0; this.grounded = true; }
      if (dy < 0) { this.y = sy + sh; this.vy = 0; }
    }

    // A press has no top to land on. Met from below it is a ceiling; met any
    // other way it pushes the hero back to the side they are on, and they fall.
    for (const [sx, under, sw] of objects.pressWalls()) {
      if (this.x >= sx + sw || this.x + this.w <= sx || this.y >= under) continue;
      if (dy < 0 && this.y - dy >= under - 0.01) { this.y = under; this.vy = 0; continue; }
      this.x = this.x + this.w / 2 < sx + sw / 2 ? sx - this.w : sx + sw;
      this.vx = 0;
    }

    // A resting orb is a step: solid only when you come down onto it.
    for (const step of [orb, heavy]) {
      if (dy <= 0 || step.state !== 'resting' || step.noBear) continue; // see thread.js
      if (step === orb && ink.under(orb)) continue; // the ink has hold of it
      const top = step.y - step.r;
      if (this.x < step.x + step.r && this.x + this.w > step.x - step.r &&
          feetBefore <= top + 0.01 && this.y + this.h >= top) {
        this.y = top - this.h;
        this.vy = 0;
        this.grounded = true;
      }
    }
  },
};

// Which floor of a tower a height belongs to, counted from the ground.
function storeyOf(y) {
  let n = 0;
  while (n < level.storeys.length - 1 && y <= level.storeys[n + 1] + 1) n++;
  return n;
}

function approach(value, target, step) {
  return value < target ? Math.min(value + step, target) : Math.max(value - step, target);
}

// Where you had got to in a level, kept so that Continue returns you there.
const spot = (() => {
  const KEY = 'orbbound-spot';
  return {
    keep() {
      if (level.relic || level.testRoom) return;
      const lit = [...player.lit.keys()];
      try {
        localStorage.setItem(KEY, JSON.stringify({ index: level.index, at: player.checkpoint.x,
          lamps: lit.filter((c) => !c.door).map((c) => c.x), door: lit.find((c) => c.door) }));
      } catch {}
    },
    forget() {
      try { localStorage.removeItem(KEY); } catch {}
    },
    has(index) {
      try { return JSON.parse(localStorage.getItem(KEY))?.index === index; } catch { return false; }
    },
    // On a level just started: light what was lit, and stand at the last of it.
    restore() {
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem(KEY)); } catch {}
      if (!saved || saved.index !== level.index) return;
      const lit = level.checkpoints.filter((c) => saved.lamps.includes(c.x));
      if (saved.door) lit.push(saved.door);
      const at = lit.find((c) => c.x === saved.at) || lit.at(-1);
      if (!at) return; // the lamps have moved since
      for (const c of lit) player.lit.set(c, -9);
      player.checkpoint = at;
      player.respawn();
      // A light orb that lay behind you is in your hand again.
      if (orbs.lost && at.x > level.lostLight.x) {
        orbs.lost = false;
        orb.reset();
        document.body.classList.add('two-orbs');
      }
      objects.resetTraps(); // a chase starts again from behind you
    },
  };
})();
