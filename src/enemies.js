// The creatures, built from the data in level.js.
// Mite: walks back and forth. A thrown orb dazes it; a dazed mite is harmless
// and still enough to weigh down a seal. A resting orb turns it around.
// Shade: drifts after the hero inside its own territory. It cannot enter the
// light of a resting orb, which traps it. The golden orb destroys it, thrown or
// resting, until the hero next starts from a checkpoint.
// Moth: flutters across its patch, but flies to any resting orb it can see and
// stays on it until the orb leaves. Walls don't stop it.
// A swarm is many moths: too tall to jump, until light draws it into a ball.
// Magpie: an orb left in sight for too long is snatched and carried to its
// perch. Recalling frees the orb; a thrown orb sends the bird reeling. One that
// holds a memory fragment lets go of it then, and it falls to the floor. Once
// it has its wits back it takes the fragment again, wherever the orb is, and
// then goes for the orb if that is lying in sight.
const MITE_W = 34, MITE_H = 22;
const MITE_SPEED = 60;
const MITE_DAZE = 6;     // seconds
const MITE_AIM = 10;     // how far a throw may miss and still daze
const MITE_HUNT = 105;   // after the hero, from Level 5 on
const MITE_SIGHT = 300;
const MITE_TURN = 0.45;  // to notice the hero has got behind it, and come about
const HOPPER_SIGHT = 340;
const SHADE_R = 14;
const SHADE_SPEED = 60;
const SHADE_FADE = 0.6;   // seconds a banished shade takes to disappear
const SHADE_AIM = 12;     // how far a throw may miss and still banish
const SHADE_SIGHT = 380;    // how near the hero is before it turns on them, angry
const SHADE_SHUDDER = 0.45; // once the light lets go, before it comes on
const SHADE_FURY = 4;     // seconds it is faster for, after that
const SHADE_FURIOUS = 1.9; // times its usual speed
const SHADE_FLING = 520;  // how fast a light that lands on it throws it back
const SHADE_DRAIN = 4;      // seconds a trapped shade takes to drink an orb dry
const SHADE_WILD = 170;     // how fast it throws itself about in there
const HOPPER_W = 30, HOPPER_H = 24;
const HOPPER_REST = 0.75;  // it gathers itself
const HOPPER_LEAP = 0.75;  // and is in the air
const HOPPER_REACH = 130;  // how far a leap carries it
const HOPPER_RISE = 105;   // and how high: enough to be run under
const HOPPER_DAZE = 5;
const SPIDER_SIGHT = 140; // how near, sideways, before it drops
const SPIDER_WARN = 0.12; // it twitches first
const SPIDER_FALL = 1200; // faster than any run or jump: nobody gets by on foot
const SPIDER_CLIMB = 110;
const SPIDER_DAZE = 5;
const FISH_LEAP = 1.1;  // seconds in the air
const FISH_WARN = 0.6;  // the water stirs first
const FISH_DEEP = 575;  // where it waits, out of sight
const FISH_DAZE = 5;
const HEAVY_DAZE = 2;    // the plain Ember Orb's knock: they are soon up again
const RAM_W = 40, RAM_H = 28;
const RAM_WALK = 40;
const RAM_EDGE = 10;   // how far past its ground it still minds the hero
const RAM_WIND = 0.55; // it paws the ground first
const RAM_CHARGE = 270;
const IRON_HASTE = 1.35; // how much faster an iron mite runs after the hero
const RAM_BOUNCE = 0.45; // thrown back off a golden light (some 75px), to run at it again
const RAM_SEETHE = 0.35; // and paws the ground this much longer than usual
const RAM_REST = 0.6;  // skidding, before it turns round
const RAM_PAST = 40;   // the hero this far behind has got by it
const RAM_DAZE = 5;
const RAM_LURE = 60;    // spikes this close past its ground can be charged into
const RAM_BEYOND = 200; // and it sees the hero this far past them
const LURKER_W = 30, LURKER_H = 34;
const LURKER_SPEED = 135;
const LURKER_SIGHT = 340;

const MOTH_R = 22;
const MOTH_SIGHT = 360;  // how far off it notices a resting orb
const MOTH_DRIFT = 55;   // patrol speed
const MOTH_EAGER = 130;  // speed towards light
const MOTH_RETURN = 110;

const SWARM_HALF_WIDTH = 18; // also half the height of a gathered ball
const SWARM_GATHER = 160;    // how fast a swarm closes up or spreads out
const BIRD_R = 16;
const BIRD_PATIENCE = 1.4; // seconds an orb can lie in sight
const BIRD_SWOOP = 300;
const BIRD_CARRY = 170;
const BIRD_DAZE = 8;       // seconds after being struck

// Whatever a struck magpie let go of falls until something is under it.
function dropLoose(thing, dt) {
  const under = level.solids
    .filter(([x, y, w]) => thing.x >= x && thing.x <= x + w && y >= thing.y)
    .reduce((top, [, y]) => Math.min(top, y), level.height);
  thing.vy += 1400 * dt;
  thing.y += thing.vy * dt;
  if (thing.y >= under - 14) {
    thing.y = under - 14;
    thing.landed = true;
  }
}

// The resting orb the hero is standing on, if they are on one.
function orbUnderfoot() {
  if (player.dead || !player.grounded) return undefined;
  const feet = player.y + player.h, middle = player.x + player.w / 2;
  return [orb, heavy].find((s) => s.state === 'resting' && Math.abs(feet - (s.y - s.r)) < 1 &&
    Math.abs(middle - s.x) < s.r + player.w / 2);
}

// Whether the hero is where a creature walking at this height could get at
// them. Anyone below its ground, or up on an orb that hangs in the air over
// it, is not, and it gives up the chase.
function inReach(floor) {
  const feet = player.y + player.h, step = orbUnderfoot();
  if (step && step.y + step.r < floor - 6) return false;
  return feet < floor + 30 && feet > floor - 150;
}

// Three kinds of creature, one rule each, thrown at or walked into alike.
// Soft (mite, hopper, spider, fish): the light orb dazes it, the Ember Orb
// destroys it.
// Armoured (turtle, mine creature, ram): the light orb breaks on it, the Heavy
// Orb dazes it. The golden light does not break when walked into: it is a wall.
// Shadow (shade, moth): only light touches it.
// The upgraded Ember Orb destroys the armoured too.
const BUMP_DAZE = 3;   // seconds a creature reels from walking into an orb
const TURN_BACK = 1.5; // and afterwards walks away from it, minding nobody

// The resting orb a creature has come up against. Stood on, it is met as wide
// as the hero's feet, so that the creature comes to the orb before them.
function against(s, rect) {
  if (s.state !== 'resting') return false;
  if (s === heavy && heavy.landedAt === clock) return false; // that is the blow itself
  const r = orbUnderfoot() === s ? Math.max(s.r, player.w / 2 + 2) : s.r;
  return touches({ x: s.x, y: s.y, r }, ...rect);
}

// What a creature walking into a resting orb comes to: 'dazed', 'held' (stopped
// at a golden wall), 'smashed', or nothing. An orb the hero stands on shelters
// nobody: the creature reaches them instead.
function meets(creature, rect, dt, armoured = false) {
  // Only the orb it woke up against is let be. Once they have parted, the very
  // next touch dazes it again, backing off or not.
  const woke = creature.away === TURN_BACK; // the first step after a daze
  creature.away = Math.max(0, (creature.away ?? 0) - dt);
  let near = false;
  for (const s of [orb, heavy]) {
    if (!against(s, rect)) continue;
    near = true;
    const stuck = woke || creature.clinging;
    creature.clinging = true;
    const light = s === orb;
    if (armoured && light && (!vault.has('shield') || creature.dark)) {
      if (creature.dark) crush(creature);
      s.shatter();
      continue;
    }
    if (orbUnderfoot() === s) {
      player.hurt();
      continue;
    }
    const side = Math.sign(rect[0] + rect[2] / 2 - s.x) || 1;
    if (armoured && light) { // the wall; once the hero is its side, it leaves it
      creature.dir = side;
      if (!player.dead && (player.x + player.w / 2 - s.x) * side > s.r + 4) continue;
      return 'held';
    }
    if (!light && (!armoured || vault.has('weight'))) return 'smashed';
    if (creature.away > 0 && stuck) { // only just up, it turns its back and leaves
      creature.dir = side;
      continue;
    } // dazed, it stays facing as it was
    creature.dazed = BUMP_DAZE;
    return 'dazed';
  }
  if (!near) creature.clinging = false;
  return null;
}

// Stopped by the golden light, a shelled creature butts it, rings off and
// reels back before it comes on again. `toward` is the way the light lies.
const REEL_TIME = 0.35, REEL_SPEED = 80;
const reeling = (c) => clock - (c.bumped ?? -9) < REEL_TIME;

function rebuff(c, toward, voice) {
  c.toward = toward;
  if (reeling(c)) return;
  c.bumped = clock;
  sound.play(voice);
}

// A thrown light meeting a shell, hide or horn: each rings in its own voice. A
// plain one breaks on it, a golden one glances off. Says whether they met.
function deflect(x, y, w, h, voice, dark) {
  // A throw that stops on it counts too, at the size it is then drawn.
  const arriving = orb.state === 'resting' && orb.arrivedAt === clock;
  if ((orb.state !== 'flying' && !arriving) || clock - orb.glancedAt < 0.3 ||
      !touches({ x: orb.x, y: orb.y, r: orb.r }, x, y, w, h)) return false;
  sound.play(voice);
  if (vault.has('shield') && !dark) orb.glance(y);
  else orb.shatter();
  return true;
}

// A creature of the dark puts out any light that touches it, golden too.
function crush(c) {
  c.crushed = clock;
  sound.play('snuff');
}

// Gone for good, until the level starts it again.
function smash(creature, x, y, w, h) {
  creature.dead = true;
  debris.burst(x, y, w, h);
  sound.play('squelch');
}

// A chime's bridge carries a hunter with `over` across while it is whole: this
// is the ground open to it now. Left on the far side, it keeps to that.
function across(c, at, lo, hi) {
  if (!c.over) return [lo, hi];
  const { deck, bridge: [bx, , bw] } = objects.chimes[c.over.chime];
  if (deck[2] >= bw) return [lo, c.over.max];
  if (at >= bx + bw) return [bx + bw, c.over.max];
  // Caught out on it as it draws back, it runs on, not back to safety.
  return at > bx ? [lo, c.over.max] : [lo, hi];
}

// A creature with `through` follows the hero through its door while it stands
// open, on as far as `through.min` or `max`. When it shuts, it has whichever
// side it is caught on.
function through(c, at, lo, hi) {
  if (!c.through) return [lo, hi];
  const { door: n, min = lo, max = hi } = c.through;
  const door = objects.doors[n], [x, , w] = door.rect;
  const far = [Math.min(lo, min), Math.max(hi, max)];
  if (door.open) return far;
  const left = at < x + w / 2;
  if (left === lo < x) return left ? [lo, Math.min(hi, x)] : [Math.max(lo, x + w), hi];
  return left ? [far[0], x] : [x + w, far[1]];
}

// Caught behind a shut door, away from its own patch.
function shutOut(c, at) {
  if (!c.through) return false;
  const door = objects.doors[c.through.door], [x, , w] = door.rect;
  return !door.open && (at < x + w / 2) !== (c.min < x);
}

// And if the bridge draws away from under it, down it goes.
function falls(c, at, dt) {
  if (!c.falling) {
    if (!c.over) return false;
    const { deck, bridge: [bx] } = objects.chimes[c.over.chime];
    if (at <= bx || at >= deck[0]) return false;
    c.falling = true;
    c.vy = 0;
    sound.play('crumble');
  }
  if (c.y < level.height + 100) {
    c.vy += 1300 * dt;
    c.y += c.vy * dt;
  }
  return true;
}

// From Level 5 on a mite or hopper has `hunt`: the ground it will follow the
// hero over. Once it has seen them it keeps after them until they leave it.
function notices(c, at, floor, sight, ground = c.hunt) {
  if (!c.hunt || c.away > 0 || player.dead) return false;
  const hero = player.x + player.w / 2;
  return hero > ground[0] - 20 && hero < ground[1] + 20 &&
         (c.hunting || Math.abs(hero - at) < sight) && inReach(floor);
}

const enemies = {
  mites: [],
  shades: [],
  moths: [],
  magpies: [],
  hoppers: [],
  spiders: [],
  drops: 0,
  fish: [],
  leaps: 0,
  rams: [],
  charges: 0,
  lurkers: [],
  snatches: 0, // swoops so far, for the sound
  wasFlying: false, // so a throw that stops right on a shade still counts

  // Everyone back to where they started.
  reset() {
    this.wasFlying = false;
    this.mites = level.mites.map((m) => ({
      x: m.x, y: m.floor - MITE_H, iron: m.iron, min: m.range[0], max: m.range[1], hunt: m.hunt, hunting: false, dir: -1, dazed: 0, away: 0,
    }));
    this.shades = level.shades.map((s) => ({
      x: s.x, y: s.y, homeX: s.x, homeY: s.y, min: s.range[0], max: s.range[1], band: s.band, lit: false,
      gone: false, fade: 0, met: false, saw: false, shudder: 0, fury: 0, heading: 0, veer: 0, trail: [],
    }));
    this.spiders = level.spiders.map((s) => ({ ...s, y: s.top, state: 'wait', t: 0, dazed: 0 }));
    this.fish = level.fish.map((f) => ({ ...f, y: FISH_DEEP, t: f.offset ?? 0, up: false, rising: false, stirring: false, dazed: 0 }));
    this.lurkers = level.lurkers.map((l) => ({ x: l.x, y: l.floor - LURKER_H, min: l.range[0], max: l.range[1], through: l.through, dark: true, lit: false, facing: -1 }));
    this.rams = level.rams.map((r) => {
      const [min, max] = r.range;
      // sees: where the hero is noticed. runs: how far a charge can carry it.
      // Spikes just past either end stretch both, so it can be led into them.
      let seesMin = min - RAM_EDGE, seesMax = max + RAM_EDGE, runsMin = min, runsMax = max;
      for (const [x, y, w, h] of level.hazards) {
        if (Math.abs(y + h - r.floor) > 4) continue;
        if (x >= max - RAM_W && x - max <= RAM_LURE) {
          seesMax = x + w + RAM_BEYOND;
          runsMax = x + w;
        }
        if (x + w <= min + RAM_W && min - x - w <= RAM_LURE) {
          seesMin = x - RAM_BEYOND;
          runsMin = x;
        }
      }
      return { x: r.x, y: r.floor - RAM_H, floor: r.floor, min, max, seesMin, seesMax, runsMin, runsMax,
        dir: -1, state: 'walk', t: 0, dazed: 0, over: r.over, through: r.through, falling: false, vy: 0 };
    });
    this.hoppers = level.hoppers.map((h) => ({
      x: h.x, y: h.floor - HOPPER_H, floor: h.floor, min: h.range[0], max: h.range[1],
      from: h.x, dir: -1, t: 0, dazed: 0, clasp: h.clasp, through: h.through, hunt: h.hunt, hunting: false, step: 0, away: 0, over: h.over, falling: false, vy: 0,
    }));
    this.magpies = level.magpies.map((b) => ({
      x: b.x, y: b.y, homeX: b.x, homeY: b.y, sight: b.sight,
      state: 'perch', watch: 0, dazed: 0, facing: -1,
      loose: null, // where anything it carried has fallen to
    }));
    this.moths = level.moths.map((m) => {
      const swarm = m.top !== undefined;
      const y = swarm ? (m.top + m.floor) / 2 : m.y;
      const tall = swarm ? (m.floor - m.top) / 2 : 0; // half its height at rest
      return { x: m.x, y, homeY: y, min: m.range[0], max: m.range[1], dir: 1, lured: false,
               swarm, tall, half: tall };
    });
  },

  updateMagpie(b, dt, thrown) {
    const fly = (x, y, speed) => {
      const dist = Math.hypot(x - b.x, y - b.y);
      if (dist < 1) return true;
      const step = Math.min(dist, speed * dt);
      b.facing = Math.sign(x - b.x) || b.facing;
      b.x += ((x - b.x) / dist) * step;
      b.y += ((y - b.y) / dist) * step;
      return step === dist;
    };

    if (thrown && b.dazed <= 0 && Math.hypot(orb.x - b.x, orb.y - b.y) < ORB_FLY_RADIUS + BIRD_R + 12) {
      b.dazed = BIRD_DAZE;
      b.watch = 0;
      b.state = 'perch';
      b.loose ??= { x: b.x + b.facing * 24, y: b.y + 4, vy: -160, landed: false };
    }
    if (b.loose && !b.loose.landed) dropLoose(b.loose, dt);
    if (b.dazed > 0) { // harmless, limping home
      b.dazed = Math.max(0, b.dazed - dt);
      fly(b.homeX, b.homeY, BIRD_CARRY);
      return;
    }

    const lying = orb.state === 'resting';
    const seen = lying && Math.hypot(orb.x - b.homeX, orb.y - b.homeY) <= b.sight;
    const held = level.fragments?.held;
    // Its own fragment, lying where it was dropped and not yet taken by the hero.
    const dropped = !!b.loose?.landed && !!held && this.magpies[held.magpie] === b &&
                    !objects.hasFragment(held.spot);
    if ((b.state === 'swoop' || b.state === 'carry') && !lying) b.state = 'perch'; // the orb got away
    if (b.state === 'fetch' && !dropped) b.state = 'perch'; // the hero got there first
    if (b.state === 'perch') {
      fly(b.homeX, b.homeY, BIRD_CARRY);
      b.watch = seen || dropped ? b.watch + dt : 0;
      if (b.watch >= BIRD_PATIENCE) { b.state = dropped ? 'fetch' : 'swoop'; this.snatches++; }
    } else if (b.state === 'fetch') {
      fly(b.loose.x, b.loose.y - 8, BIRD_SWOOP);
      if (Math.hypot(b.loose.x - b.x, b.loose.y - 8 - b.y) < 6) {
        b.loose = null; // back in its beak
        b.state = seen ? 'swoop' : 'perch';
      }
    } else if (b.state === 'swoop') {
      fly(orb.x, orb.y - 18, BIRD_SWOOP);
      if (Math.hypot(orb.x - b.x, orb.y - 18 - b.y) < 6) b.state = 'carry';
    } else {
      fly(b.homeX, b.homeY, BIRD_CARRY);
      Object.assign(orb, { x: b.x, y: b.y + 18 });
    }
    // Sitting at home it is harmless; only a bird on the wing hurts.
    const sitting = b.state === 'perch' && b.x === b.homeX && b.y === b.homeY;
    if (!sitting && playerOverlaps([b.x - 12, b.y - 10, 24, 20])) player.hurt();
  },

  // A resting light traps a shade: caught inside, it is too weak to hurt anyone.
  // It throws itself about and drinks the light, and when that bursts the orb it
  // goes with it. Called back first, the orb lets it loose: it shudders and comes
  // on faster than before. The golden light destroys it at a touch. A lamp's light does neither: a checkpoint only saves the way, and
  // shelters nobody.
  updateShade(s, dt) {
    const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
    // In a tower its ground has a floor and a ceiling too.
    const hunting = !player.dead && cx > s.min && cx < s.max && (!s.band || (cy > s.band[0] && cy < s.band[1]));
    const lit = orb.state === 'resting';
    const reach = lightRadius() + SHADE_R;
    const perish = () => { // for good, until the level starts it again
      if (nursery.name(s)) return; // a child with a bench here walks home instead
      s.gone = true;
      s.fade = SHADE_FADE;
    };
    if (s.met && orb.state === 'broken') return perish(); // caught in the burst
    const dx = s.x - orb.x, dy = s.y - orb.y, away = Math.hypot(dx, dy);
    if (lit && vault.has('banish') && away < reach) return perish();
    if (lit && !s.met && away < reach + 14) { // caught
      s.met = true;
      s.shudder = s.fury = s.veer = 0;
      sound.play('wail');
    } else if (!lit && s.met) { // and loose again
      s.met = false;
      s.shudder = SHADE_SHUDDER;
      s.fury = SHADE_FURY;
      if (!player.dead) sound.play('wail');
    }
    const sees = hunting && Math.hypot(cx - s.x, cy - s.y) < SHADE_SIGHT;
    if (sees && !s.saw && !s.met && s.fury <= 0) sound.play('wail');
    // Once it has seen them it stays angry until they leave its ground.
    s.saw = hunting && (s.saw || sees);
    s.lit = s.saw || s.met || s.fury > 0; // beside itself
    if (s.met) {
      // This way and that, turned back by the edge and shy of the orb itself.
      const out = Math.atan2(dy, dx), edge = lightRadius() - 8;
      s.veer -= dt;
      if (away > edge) s.heading = out + Math.PI + (Math.random() - 0.5) * 1.8;
      else if (away < orb.r + SHADE_R) s.heading = out + (Math.random() - 0.5) * 1.8;
      else if (s.veer <= 0) s.heading = Math.random() * Math.PI * 2;
      if (s.veer <= 0) s.veer = 0.2 + Math.random() * 0.35;
      const go = SHADE_WILD * (0.75 - 0.45 * orb.drain) * dt; // flagging
      s.x += Math.cos(s.heading) * go;
      s.y += Math.sin(s.heading) * go;
      orb.drain = Math.min(1, orb.drain + dt / SHADE_DRAIN);
      if (orb.drain >= 1) { // drunk dry, and it is the end of them both
        orb.shatter();
        return perish();
      }
    } else if (s.shudder > 0) {
      s.shudder -= dt;
    } else {
      s.fury = Math.max(0, s.fury - dt);
      const tx = hunting ? cx : s.homeX, ty = hunting ? cy : s.homeY;
      const dist = Math.hypot(tx - s.x, ty - s.y);
      if (dist > 1) {
        const step = Math.min(dist, SHADE_SPEED * (s.fury > 0 ? SHADE_FURIOUS : 1) * dt);
        s.x += ((tx - s.x) / dist) * step;
        s.y += ((ty - s.y) / dist) * step;
      }
    }
    s.trail = s.lit && !s.met ? [[s.x, s.y], ...s.trail].slice(0, 12) : [];
    // Trapped, or still shaking itself free, it can hurt nobody.
    if (!s.met && s.shudder <= 0 && playerOverlaps([s.x - 10, s.y - 10, 20, 20])) player.hurt();
  },

  updateHopper(h, dt, thrown) {
    const ground = h.floor - HOPPER_H;
    // A Clasp is iron-bound: a thrown light does not daze it.
    if (h.clasp) {
      if (thrown) deflect(h.x, h.y, HOPPER_W, HOPPER_H, 'carapace');
    } else if (thrown && h.dazed <= 0 && touches({ x: orb.x, y: orb.y, r: ORB_FLY_RADIUS + MITE_AIM }, h.x, h.y, HOPPER_W, HOPPER_H)) {
      h.dazed = HOPPER_DAZE;
      h.t = 0;
    }
    if ((!h.step || h.dazed > 0) && falls(h, h.x + HOPPER_W / 2, dt)) return;
    if (h.dazed > 0) { // knocked out of the air, and harmless
      h.dazed = Math.max(0, h.dazed - dt);
      h.away = TURN_BACK;
      h.y = Math.min(ground, h.y + 420 * dt);
      h.from = h.x;
      h.step = 0;
      return;
    }
    const met = meets(h, [h.x, h.y, HOPPER_W, HOPPER_H], dt, !!h.clasp);
    if (met === 'held') rebuff(h, -h.dir, 'carapace');
    if (met === 'smashed') smash(h, h.x, h.y, HOPPER_W, HOPPER_H);
    if (met) {
      h.t = h.step = 0;
      h.from = h.x;
      return;
    }
    const at = h.x + HOPPER_W / 2;
    const open = h.hunt && through(h, at, ...across(h, at, ...h.hunt));
    const cut = shutOut(h, at);
    h.hunting = notices(h, at, h.floor, HOPPER_SIGHT, open);
    h.t += dt;
    if (h.t > HOPPER_REST) {
      if (!h.step) { // where this leap goes is settled as it leaves the ground
        if (h.hunting) { // onto the hero, or as near as one leap reaches
          const off = player.x + player.w / 2 - at;
          h.dir = Math.sign(off) || h.dir;
          const [lo, hi] = open;
          const room = Math.max(0, h.dir > 0 ? hi - HOPPER_W - h.from : h.from - lo);
          h.step = h.dir * Math.min(HOPPER_REACH, Math.abs(off), room) || h.dir * 0.01;
        } else {
          if (!cut && h.from < h.min) h.dir = 1; // back to its own patch
          if (!cut && h.from > h.max - HOPPER_W) h.dir = -1;
          h.step = h.dir * HOPPER_REACH;
          if (h.over || h.through) { // never a leap off the ground it has
            const to = Math.max(open[0], Math.min(open[1] - HOPPER_W, h.from + h.step));
            h.step = to - h.from;
            if (!h.step) { h.dir = -h.dir; h.step = 0.01 * h.dir; }
          }
        }
      }
      const k = Math.min(1, (h.t - HOPPER_REST) / HOPPER_LEAP);
      h.x = h.from + h.step * k;
      let rise = HOPPER_RISE;
      if (h.through) { // a flatter leap through the doorway, under the wall
        const [x, , w] = objects.doors[h.through.door].rect;
        if (Math.min(h.from, h.from + h.step) < x + w && Math.max(h.from, h.from + h.step) + HOPPER_W > x) rise = 68;
      }
      h.y = ground - 4 * rise * k * (1 - k);
      if (k === 1) {
        h.t = 0;
        h.from = h.x;
        h.step = 0;
        const next = h.x + h.dir * HOPPER_REACH;
        const [from, to] = cut ? open : [h.min, h.max];
        if (next < from || next > to - HOPPER_W) h.dir = -h.dir;
      }
    } else {
      h.y = Math.min(ground, h.y + 420 * dt); // let go in mid-air, it drops
      if (h.from + h.dir * HOPPER_REACH < h.min) h.dir = 1;
    }
    if (playerOverlaps([h.x + 3, h.y + 4, HOPPER_W - 6, HOPPER_H - 4])) player.hurt();
  },

  updateSpider(s, dt, thrown) {
    if (thrown && s.dazed <= 0 && touches({ x: orb.x, y: orb.y, r: ORB_FLY_RADIUS + MITE_AIM }, s.x - 13, s.y - 12, 26, 24)) {
      s.dazed = SPIDER_DAZE;
      s.state = 'up';
    }
    if (s.dazed <= 0) { // and running into a resting orb does the same
      const rect = [s.x - 13, s.y - 12, 26, 24], met = meets(s, rect, dt);
      if (met === 'smashed') return smash(s, ...rect);
      if (met === 'dazed') {
        s.dazed = SPIDER_DAZE;
        s.state = 'up';
      }
    }
    if (s.dazed > 0) { // scurries home and sulks
      s.dazed = Math.max(0, s.dazed - dt);
      s.y = Math.max(s.top, s.y - 500 * dt);
      s.state = 'wait';
      s.t = 0;
      return;
    }
    // While the hero is near it stays level with them, on the ground or in the
    // air, so the only way by is to daze it.
    const near = !player.dead && Math.abs(player.x + player.w / 2 - s.x) < SPIDER_SIGHT && player.y > s.top - 60;
    if (s.state === 'wait') {
      if (near) {
        s.state = 'warn';
        s.t = 0;
      }
    } else if (s.state === 'warn') {
      if ((s.t += dt) >= SPIDER_WARN) {
        s.state = 'fall';
        this.drops++;
      }
    } else if (near) {
      const to = Math.max(s.top, Math.min(s.bottom, player.y + player.h / 2));
      s.y += Math.max(-SPIDER_FALL * dt, Math.min(SPIDER_FALL * dt, to - s.y));
      s.state = s.y === to ? 'hang' : 'fall';
    } else {
      s.state = 'up';
      s.y = Math.max(s.top, s.y - SPIDER_CLIMB * dt);
      if (s.y === s.top) s.state = 'wait';
    }
    if (playerOverlaps([s.x - 10, s.y - 9, 20, 19])) player.hurt();
  },

  updateFish(f, dt, thrown) {
    if (thrown && f.up && f.dazed <= 0 && touches({ x: orb.x, y: orb.y, r: ORB_FLY_RADIUS + MITE_AIM }, f.x - 13, f.y - 18, 26, 36)) {
      f.dazed = FISH_DAZE;
    }
    if (f.up && f.dazed <= 0) { // leaping into a resting orb knocks it back down too
      const rect = [f.x - 13, f.y - 18, 26, 36], met = meets(f, rect, dt);
      if (met === 'smashed') return smash(f, ...rect);
      if (met === 'dazed') f.dazed = FISH_DAZE;
    }
    f.t = (f.t + dt) % f.period;
    if (f.dazed > 0) { // sinks, and stays down a while
      f.dazed = Math.max(0, f.dazed - dt);
      f.y = Math.min(FISH_DEEP, f.y + 420 * dt);
      f.up = f.y < FISH_DEEP;
      f.stirring = false;
      return;
    }
    const k = f.t / FISH_LEAP;
    const up = k < 1;
    if (up && !f.up && Math.abs(f.x - player.x) < 520) this.leaps++;
    f.up = up;
    f.rising = k < 0.5;
    f.y = up ? FISH_DEEP - (FISH_DEEP - f.top) * Math.sin(Math.PI * k) : FISH_DEEP;
    f.stirring = !up && f.t > f.period - FISH_WARN;
    if (up && playerOverlaps([f.x - 9, f.y - 14, 18, 28])) player.hurt();
  },

  // Spiked: it bursts into wool, hide and horn.
  burstRam(r) {
    r.state = 'dead';
    r.t = 0;
    r.dazed = 0;
    r.bits = [];
    for (let n = 0; n < 26; n++) {
      const kind = n < 17 ? 'wool' : n < 21 ? 'horn' : 'hide';
      r.bits.push({
        kind,
        x: r.x + Math.random() * RAM_W,
        y: r.y + Math.random() * (RAM_H - 6),
        vx: (Math.random() - 0.5) * 340 - r.dir * 40,
        vy: -80 - Math.random() * 360,
        size: kind === 'wool' ? 3.5 + Math.random() * 4.5 : 3 + Math.random() * 3,
        turn: Math.random() * 6, spin: (Math.random() - 0.5) * 16,
      });
    }
    objects.shatters++; // the sound of it
  },

  updateRam(r, dt, thrown) {
    if (r.state === 'dead') {
      r.t += dt;
      return;
    }
    // Its horns burst a thrown light. Only the heavy orb dazes it.
    if (deflect(r.x, r.y, RAM_W, RAM_H, 'clonk')) {
      r.bumped = clock;
      if (r.dazed <= 0) { // and only the angrier for it
        r.dir = Math.sign(player.x + player.w / 2 - r.x - RAM_W / 2) || r.dir;
        r.state = 'wind';
        r.t = 0;
      }
    }
    if (falls(r, r.x + RAM_W / 2, dt)) return;
    if (r.dazed > 0) {
      r.dazed = Math.max(0, r.dazed - dt);
      r.away = TURN_BACK;
      r.state = 'walk';
      r.bounce = 0;
      return;
    }
    const open = (lo, hi) => through(r, r.x + RAM_W / 2, ...across(r, r.x + RAM_W / 2, lo, hi));
    if (r.bounce > 0) { // backing off the light, still facing it
      r.bounce -= dt;
      r.t += dt;
      const [lo, hi] = open(r.min, r.max);
      r.x = Math.max(lo, Math.min(hi - RAM_W, r.x - r.dir * 170 * dt));
      if (playerOverlaps([r.x + 4, r.y + 5, RAM_W - 8, RAM_H - 5])) player.hurt();
      return;
    }
    const middle = player.x + player.w / 2, dx = middle - (r.x + RAM_W / 2);
    // Anyone on its ground, jumping or not, is hunted until they leave it.
    const feet = player.y + player.h;
    const under = orbUnderfoot(), aloft = under && under.y + under.r < r.floor - 6;
    const prey = !player.dead && !aloft && !(r.away > 0) && middle > r.seesMin && middle < Math.max(r.seesMax, open(r.min, r.max)[1]) &&
                 feet > r.floor - 160 && feet < r.floor + 30;
    const met = meets(r, [r.x, r.y, RAM_W, RAM_H], dt, true);
    if (met === 'smashed') return this.burstRam(r);
    if (met === 'held') {
      if (playerOverlaps([r.x + 4, r.y + 5, RAM_W - 8, RAM_H - 5])) player.hurt();
      if (!prey) { // nobody to get at: it turns from the light and ambles off
        r.state = 'walk';
        const [lo, hi] = open(r.min, r.max);
        r.x = Math.max(lo, Math.min(hi - RAM_W, r.x + r.dir * RAM_WALK * dt));
        return;
      }
      // The golden light stops it, but does not calm it: it is thrown back,
      // facing the hero, paws the ground and comes again.
      r.dir = Math.sign(dx) || r.dir;
      if (r.state !== 'wind') {
        r.state = 'wind';
        r.t = -RAM_SEETHE;
        r.bounce = RAM_BOUNCE;
        r.bumped = clock;
        sound.play('clonk');
      } else if ((r.t += dt) >= RAM_WIND) r.state = 'charge'; // no room to back off
      return;
    }
    if (met) {
      r.state = 'walk';
      return;
    }
    const step = (speed) => { // false once it has reached the end of its ground
      r.x += r.dir * speed * dt;
      const charging = speed === RAM_CHARGE;
      const [lo, hi] = open(charging ? r.runsMin : r.min, charging ? r.runsMax : r.max);
      const x = Math.max(lo, Math.min(hi - RAM_W, r.x));
      const free = x === r.x;
      r.x = x;
      return free;
    };
    const takeAim = () => {
      r.dir = Math.sign(dx) || r.dir;
      r.state = 'wind';
      r.t = 0;
    };
    // Jumped over, it does not whip round at once: it stands, then turns.
    const behind = prey && r.state !== 'charge' && Math.abs(dx) > 6 && Math.sign(dx) !== r.dir;
    r.turning = behind ? (r.turning ?? 0) + dt : 0;
    if (behind) {
      if (r.turning < MITE_TURN) {
        if (r.state === 'rest') r.t += dt;
        else {
          r.state = 'rest';
          r.t = 0;
        }
        if (playerOverlaps([r.x + 4, r.y + 5, RAM_W - 8, RAM_H - 5])) player.hurt();
        return;
      }
      r.dir = Math.sign(dx);
    }
    r.t += dt;
    if (r.state === 'walk') {
      if (!step(RAM_WALK)) r.dir = -r.dir;
      // Through the door and it still open, it makes for home.
      if (r.through && objects.doors[r.through.door].open && r.x > r.max - RAM_W) r.dir = -1;
      // Over the bridge and with it still there, it makes for home.
      if (r.over && r.x > r.max - RAM_W && open(r.min, r.max)[0] === r.min) r.dir = -1;
      if (prey) takeAim();
    } else if (!prey) { // the hero has got away
      r.state = 'walk';
    } else if (r.state === 'wind') {
      r.dir = Math.sign(dx) || r.dir;
      if (r.t >= RAM_WIND) {
        r.state = 'charge';
        // Heard once: not at every run it takes at a light that holds it off.
        if (clock - (r.bumped ?? -9) > 2) this.charges++;
      }
    } else if (r.state === 'charge') {
      // It runs on until it strikes, is dazed, is got past or runs out of ground.
      const ran = step(RAM_CHARGE);
      if (level.hazards.some(([x, y, w, h]) => Math.abs(y + h - r.floor) <= 4 &&
          r.x + RAM_W - 8 > x && r.x + 8 < x + w)) {
        this.burstRam(r);
        return;
      }
      if (!ran || dx * r.dir < -RAM_PAST) {
        r.state = 'rest';
        r.t = 0;
      }
    } else if (r.t >= RAM_REST) takeAim();
    if (playerOverlaps([r.x + 4, r.y + 5, RAM_W - 8, RAM_H - 5])) player.hurt();
  },

  // Born in the mine: the orb's light means nothing to it, and the orb breaks
  // against its hide. Only a crystal's light turns it to stone.
  updateLurker(l, dt, thrown) {
    // The miners' lamps, once the door has lit them, are light enough for all.
    l.lit = waking.lamplit() || objects.litAt(l.x + LURKER_W / 2, l.y + LURKER_H / 2);
    // Stone, under a crystal, it is only a shell; awake, it puts the light out.
    if (thrown && deflect(l.x, l.y, LURKER_W, LURKER_H, 'carapace', !l.lit)) {
      l.roused = true; // it has felt you
      if (!l.lit) crush(l);
    }
    if (l.lit || player.dead) return;
    if (l.dazed > 0) { // harmless while it lasts
      l.dazed = Math.max(0, l.dazed - dt);
      l.away = TURN_BACK;
      l.roused = false;
      return;
    }
    const met = meets(l, [l.x, l.y, LURKER_W, LURKER_H], dt, true);
    if (met === 'smashed') smash(l, l.x, l.y, LURKER_W, LURKER_H);
    if (met) {
      if (met === 'held' && playerOverlaps([l.x + 4, l.y + 5, LURKER_W - 8, LURKER_H - 5])) player.hurt();
      return;
    }
    const middle = player.x + player.w / 2, dx = middle - (l.x + LURKER_W / 2);
    // Once it has seen the hero it follows them to the end of its ground.
    // One behind a door comes through while it stands open, and stays on the
    // side it is on when it shuts.
    const [lo, hi] = through(l, l.x + LURKER_W / 2, l.min, l.max);
    // One set to guard a door comes hunting, however far off, once it opens.
    const called = l.through?.min !== undefined && objects.doors[l.through.door].open;
    if (l.away > 0) { // backing off from the orb that knocked it
      l.facing = l.dir ?? l.facing;
      l.x = Math.max(lo, Math.min(hi - LURKER_W, l.x + l.facing * LURKER_SPEED * dt));
      return;
    }
    const inside = middle > lo - 10 && middle < hi + 10;
    const floor = l.y + LURKER_H, near = inReach(floor);
    const sees = near && (called ? inside : Math.abs(dx) < LURKER_SIGHT);
    l.roused = near && inside && (l.roused || sees);
    if ((l.roused || sees) && Math.abs(dx) > 2) {
      l.facing = Math.sign(dx);
      l.x = Math.max(lo, Math.min(hi - LURKER_W, l.x + l.facing * Math.min(Math.abs(dx), LURKER_SPEED * dt)));
    }
    if (playerOverlaps([l.x + 4, l.y + 5, LURKER_W - 8, LURKER_H - 5])) player.hurt();
  },

  // A book press coming down spares nothing that walks.
  crush(x, y, w, h) {
    const flat = (c, cw, ch) => {
      if (!c.dead && touches({ x: c.x + cw / 2, y: c.y + ch / 2, r: 6 }, x, y, w, h)) smash(c, c.x, c.y, cw, ch);
    };
    for (const m of this.mites) flat(m, MITE_W, MITE_H);
    for (const c of this.hoppers) flat(c, HOPPER_W, HOPPER_H);
  },

  // The Ember Orb, falling or just landed, destroys what is soft and knocks the
  // rest senseless; upgraded it destroys those too. Shades and moths pass
  // through it.
  knock() {
    if (heavy.state !== 'flying' && !(heavy.state === 'resting' && heavy.landedAt === clock)) return;
    const hit = (x, y, w, h) => touches(heavy, x, y, w, h);
    const daze = (foe) => {
      if (foe.dazed > 0) return false; // once is enough, until it is up again
      foe.dazed = HEAVY_DAZE;
      return true;
    };
    const strike = (foe, x, y, w, h, soft) => {
      if (foe.dead || !hit(x, y, w, h)) return false;
      if (!soft && !vault.has('weight')) return daze(foe);
      smash(foe, x, y, w, h);
      return false;
    };
    for (const m of this.mites) strike(m, m.x, m.y, MITE_W, MITE_H, !m.iron);
    for (const h of this.hoppers) if (strike(h, h.x, h.y, HOPPER_W, HOPPER_H, !h.clasp)) h.t = 0;
    for (const s of this.spiders) strike(s, s.x - 13, s.y - 12, 26, 24, true);
    for (const f of this.fish) if (f.up) strike(f, f.x - 13, f.y - 18, 26, 36, true);
    for (const l of this.lurkers) strike(l, l.x, l.y, LURKER_W, LURKER_H);
    for (const r of this.rams) {
      if (r.state === 'dead' || !hit(r.x, r.y, RAM_W, RAM_H)) continue;
      if (vault.has('weight')) this.burstRam(r);
      else if (daze(r)) r.state = 'walk';
    }
    for (const b of this.magpies) {
      if (!hit(b.x - 12, b.y - 10, 24, 20) || !daze(b)) continue;
      b.watch = 0;
      b.state = 'perch';
      b.loose ??= { x: b.x + b.facing * 24, y: b.y + 4, vy: -160, landed: false };
    }
  },

  update(dt) {
    this.knock();
    for (const kind of ['mites', 'hoppers', 'spiders', 'fish', 'lurkers']) this[kind] = this[kind].filter((c) => !c.dead);
    // In the air, or stopped on this very step: a throw that ends on a creature hits it.
    const thrown = orb.state === 'flying' || (this.wasFlying && orb.state === 'resting');
    this.wasFlying = orb.state === 'flying';

    for (const m of this.mites) {
      const rect = [m.x, m.y, MITE_W, MITE_H];
      const reach = { x: orb.x, y: orb.y, r: ORB_FLY_RADIUS + MITE_AIM };
      if (m.iron) { // an old friend that is not one: the light breaks on it
        if (thrown) deflect(...rect, 'clack');
      } else if (thrown && m.dazed <= 0 && touches(reach, ...rect)) {
        m.dazed = MITE_DAZE;
        if (orb.state === 'flying') {
          orb.goal = null; // it bounces off and falls
          orb.vx *= -0.25;
          orb.vy = -150;
        }
      }
      if (m.dazed > 0) {
        m.dazed = Math.max(0, m.dazed - dt);
        m.away = TURN_BACK;
        continue;
      }
      const at = m.x + MITE_W / 2, off = player.x + player.w / 2 - at;
      m.hunting = notices(m, at, m.y + MITE_H, MITE_SIGHT);
      if (m.hunting) { // the moment it sees the hero is shown (a blink of losing them is not)
        if (clock - (m.lastHunt ?? -9) > 0.6) m.spotted = clock;
        m.lastHunt = clock;
      }
      // Jumped over, it does not whip round at once: it stops short, then turns.
      const behind = m.hunting && Math.abs(off) > 6 && Math.sign(off) !== m.dir;
      m.turning = behind ? (m.turning ?? 0) + dt : 0;
      if (m.turning >= MITE_TURN) m.dir = Math.sign(off);
      const met = meets(m, rect, dt, !!m.iron);
      if (met === 'held') rebuff(m, -m.dir, 'clack');
      if (met === 'smashed') smash(m, ...rect);
      if (met) continue;
      let go = (m.hunting ? MITE_HUNT * (m.iron ? IRON_HASTE : 1) : MITE_SPEED) * dt;
      if (m.hunting) go = Math.min(go, Math.max(0, off * m.dir));
      m.x += m.dir * go;
      const [lo, hi] = m.hunt ?? [m.min, m.max];
      m.x = Math.max(lo, Math.min(hi - MITE_W, m.x));
      // Left alone it walks its own patch, and back to it after a chase.
      if (!m.hunting && m.x <= m.min) m.dir = 1;
      if (!m.hunting && m.x >= m.max - MITE_W) m.dir = -1;
      if (playerOverlaps([m.x + 3, m.y + 4, MITE_W - 6, MITE_H - 4])) player.hurt();
    }

    // Left alone, an orb gathers its light again.
    if (orb.state !== 'resting') orb.drain = 0;
    else if (!this.shades.some((s) => s.met && !s.gone)) orb.drain = Math.max(0, orb.drain - dt);
    for (const s of this.shades) {
      if (!s.gone && thrown && vault.has('banish') && Math.hypot(orb.x - s.x, orb.y - s.y) < ORB_FLY_RADIUS + SHADE_R + SHADE_AIM) {
        if (nursery.name(s)) continue;
        s.gone = true;
        s.fade = SHADE_FADE;
      }
      if (s.gone) {
        s.fade = Math.max(0, s.fade - dt);
        continue;
      }
      this.updateShade(s, dt);
    }

    for (const b of this.magpies) this.updateMagpie(b, dt, thrown);
    for (const h of this.hoppers) this.updateHopper(h, dt, thrown);
    for (const s of this.spiders) this.updateSpider(s, dt, thrown);
    for (const f of this.fish) this.updateFish(f, dt, thrown);
    for (const r of this.rams) this.updateRam(r, dt, thrown);
    for (const l of this.lurkers) this.updateLurker(l, dt, thrown);

    // The hero is drawn taller and wider than the box that walks on floors, and
    // moths hurt whatever of the hero is seen to touch them.
    const hero = { x: player.x - REACH_SIDE, y: player.y - REACH_UP, w: player.w + 2 * REACH_SIDE, h: player.h + REACH_UP };
    for (const m of this.moths) {
      m.lured = orb.state === 'resting' && Math.hypot(orb.x - m.x, orb.y - m.y) <= MOTH_SIGHT;
      const home = Math.max(m.min, Math.min(m.x, m.max));
      const away = !m.lured && (home !== m.x || m.y !== m.homeY);
      if (m.lured || away) {
        const tx = m.lured ? orb.x : home, ty = m.lured ? orb.y : m.homeY;
        const dist = Math.hypot(tx - m.x, ty - m.y);
        const step = Math.min(dist, (m.lured ? MOTH_EAGER : MOTH_RETURN) * dt);
        if (dist > 0) {
          m.x += ((tx - m.x) / dist) * step;
          m.y += ((ty - m.y) / dist) * step;
        }
      } else {
        m.x += m.dir * MOTH_DRIFT * dt;
        if (m.x <= m.min) { m.x = m.min; m.dir = 1; }
        if (m.x >= m.max) { m.x = m.max; m.dir = -1; }
      }
      if (m.swarm) {
        // It only spreads out again once it is back where it belongs.
        const home = !m.lured && m.y === m.homeY && m.x >= m.min && m.x <= m.max;
        const want = home ? m.tall : SWARM_HALF_WIDTH;
        const change = SWARM_GATHER * dt;
        m.half += Math.max(-change, Math.min(change, want - m.half));
        // As wide and tall as it looks. It must reach past the orb it sits on,
        // or a hero standing on that orb would be among moths and unharmed.
        const reachX = SWARM_HALF_WIDTH + 2, reachY = m.half + 2;
        if (hero.x < m.x + reachX && hero.x + hero.w > m.x - reachX &&
            hero.y < m.y + reachY && hero.y + hero.h > m.y - reachY) player.hurt();
        continue;
      }
      // Its body is round, so measure from the nearest point of the hero.
      const nearX = Math.max(hero.x, Math.min(m.x, hero.x + hero.w));
      const nearY = Math.max(hero.y, Math.min(m.y, hero.y + hero.h));
      if (!player.dead && Math.hypot(m.x - nearX, m.y - nearY) < MOTH_R - 3) player.hurt(); // past the orb it sits on
    }
  },
};
