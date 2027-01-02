// Switches and doors, built from the data in level.js.
// A switch is held down by the hero or by a resting orb.
// What is left of a door in its doorway is in level.solids, so it blocks the way.
// So is a hidden platform while the light of a resting orb touches it.
// Doors are heavy: they grind up into the pillar and slam down again.
const DOOR_STUB = 12;       // what still shows of a fully raised door
const DOOR_PLATE_SPEED = 65; // px per second while its plate is held
const DOOR_NEAR_SPEED = 110; // px per second while it answers the hero
const DOOR_GRAVITY = 5000;   // how hard it drops
const DOOR_FROM = 160;       // distance at which a free door starts to rise
const DOOR_FULL = 20;        // distance at which it is fully raised
const DOOR_RETREAT = 16;     // stepping back this far lets go of it

const ICE_SLIVER = 12;   // ice melts in slivers this wide
const ICE_MELTS_IN = 0.5;  // seconds to melt under the golden light
const ICE_FREEZES_IN = 1.6; // seconds to freeze over again
const AFTERGLOW = 2; // seconds the golden orb's light stays on a platform it has left

const CHIME_R = 18;
const PRESS_H = 150;    // how tall a book press's block is
const PRESS_HELD = 96;  // how high a jammed one is held, room to walk under
const PRESS_GRIP = 1.5;  // seconds the plain Ember Orb can hold one
const PRESS_WARN = 0.6;  // the last of them, with the alarm going
const PRESS_SHAKE = 0.45, PRESS_FALL = 0.12, PRESS_DOWN = 0.7, PRESS_RISE = 0.9;
const FLAME_W = 36;
const FLAME_WARNING = 0.6;  // seconds of sparks before the fire
const CRUMBLE_HOLD = 0.55;  // how long a breaking ledge bears the hero
const CRUMBLE_GONE = 3;     // and how long until it has grown back
const MOVER_H = 18;
const BLADE_R = 20;
const BLADE_HOOD = 12; // the hood stands this far above the box, and is cut too
const ICICLE_LEN = 52;
const ICICLE_WARN = 0.4;    // it cracks before it lets go
const ICICLE_GRAVITY = 1500;
const ICICLE_SIGHT = 188;   // cracks this far ahead, so a run straight on meets it
const ICICLE_BACK = 3;      // seconds until another has grown
const CRYSTAL_REACH = 55;   // how near the orb must come to fill a crystal
const CRYSTAL_TIME = 7;     // how long it stays lit
const CRYSTAL_LIGHT = 190; // as far as its glow is seen to reach
const SPRING_SPEED = 900;
const CHIME_AIM = 14; // how far a throw may miss and still strike
const BRIDGE_GROW = 0.5;   // seconds for a bridge to reach across, from its right end
const BRIDGE_SHRINK = 0.8; // and to draw back to it, once the chime is silent
const CHIME_HOLD = 90; // an orb resting this close flies home as the chime stops

// Memory fragments, remembered in this browser: { level index: [spot, ...] }.
const FRAGMENT_KEY = 'orbbound-fragments-3';
const FRAGMENT_SIZE = 40; // how close counts as touching one
// The hero is drawn taller and wider than the body that collides: any part that
// is seen to touch a fragment, the hood above all, takes it.
const REACH_UP = 16, REACH_SIDE = 7;
let fragmentsFound = {};
try { fragmentsFound = JSON.parse(localStorage.getItem(FRAGMENT_KEY)) || {}; } catch {}
// Levels whose ending memory has been picked up, for the Memories screen.
const ENDING_KEY = 'orbbound-endings';
let endingsFound = [];
try { endingsFound = JSON.parse(localStorage.getItem(ENDING_KEY)) || []; } catch {}

// Levels whose great door has been opened. Only that unlocks the level after.
const DOOR_KEY = 'orbbound-doors';
let doorsOpened = [];
try { doorsOpened = JSON.parse(localStorage.getItem(DOOR_KEY)) || []; } catch {}

// A memory fragment: a living drop of light. It wobbles, something swirls inside
// it, and beads leave it and run back. `plain` draws the body alone, for small
// places; `gold` is for a memory made whole.
function drawDrop(ctx, x, y, r, time, seed = 0, { plain = false } = {}) {
  const [light, body, deep, halo] = ['#fffdf2', '#ffd97a', '#d99a35', '255, 214, 130'];
  const t = time + seed * 2.7;
  const circle = (cx, cy, radius, colour) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(0, radius), 0, Math.PI * 2);
    ctx.fill();
  };
  ctx.save();
  ctx.translate(x, y);

  if (!plain) {
    const reach = r * (2.8 + 0.3 * Math.sin(t * 2.2));
    const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, reach);
    glow.addColorStop(0, `rgba(${halo}, 0.6)`);
    glow.addColorStop(1, `rgba(${halo}, 0)`);
    circle(0, 0, reach, glow);
    // Beads drawn out and pulled back in.
    for (let i = 0; i < 3; i++) {
      const a = t * (0.9 + i * 0.35) + i * 2.1;
      const out = r * (0.7 + 1.1 * Math.max(0, Math.sin(t * 1.3 + i * 2.4)));
      circle(Math.cos(a) * out, Math.sin(a) * out * 0.8, r * (0.3 - i * 0.05), body);
    }
    // And now and then a drip.
    const fall = (t * 0.55) % 1;
    ctx.globalAlpha *= 1 - fall;
    circle(Math.sin(t) * r * 0.2, r * (0.9 + fall * 1.8), r * 0.24 * (1 - fall * 0.6), body);
    ctx.globalAlpha /= (1 - fall) || 1;
  }

  // The body: an outline that never holds still.
  const points = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const k = r * (1 + 0.14 * Math.sin(t * 3.1 + i * 1.9) + 0.08 * Math.sin(t * 5.3 - i * 2.5));
    points.push([Math.cos(a) * k * (1 + 0.06 * Math.sin(t * 2.4)), Math.sin(a) * k * (1 - 0.06 * Math.sin(t * 2.4))]);
  }
  const between = (i) => [(points[i][0] + points[(i + 1) % 10][0]) / 2, (points[i][1] + points[(i + 1) % 10][1]) / 2];
  ctx.beginPath();
  ctx.moveTo(...between(9));
  for (let i = 0; i < 10; i++) ctx.quadraticCurveTo(...points[i], ...between(i));
  ctx.closePath();
  const fill = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.25);
  fill.addColorStop(0, light);
  fill.addColorStop(0.45, body);
  fill.addColorStop(1, deep);
  ctx.fillStyle = fill;
  ctx.fill();

  // Currents turning inside, and the shine on its skin.
  ctx.clip();
  circle(Math.cos(t * 1.7) * r * 0.45, Math.sin(t * 1.7) * r * 0.45, r * 0.45, 'rgba(255, 255, 230, 0.55)');
  circle(Math.cos(t * 1.1 + 3) * r * 0.5, Math.sin(t * 1.4 + 3) * r * 0.5, r * 0.3, 'rgba(255, 255, 255, 0.4)');
  circle(-r * 0.35, -r * 0.42, r * 0.22, 'rgba(255, 255, 255, 0.95)');
  ctx.restore();
}

const objects = {
  switches: [], doors: [], hidden: [], chimes: [],
  flames: [], crumbles: [], movers: [], blades: [], tides: [], floats: [], icicles: [], presses: [],
  shatters: 0,
  crystals: [], wall: null,
  bounces: 0, kindled: 0,
  launched: {},
  time: 0,            // since the hero last started, which the fires keep time by
  bursts: 0, breaks: 0, stops: 0, // for the sound
  wasFlying: false, // so a throw that stops on a chime still strikes it
  memoryFound: false,
  revisit: false, // walked back into a level already finished
  exitOpen: false, // the way to the next level

  load() {
    this.switches = level.switches.map((rect, i) => ({ rect, pressed: false, still: level.stillSeals.includes(i) }));
    orbs.load();
    this.doors = level.doors.map((d) => ({ rect: d.rect, switchIndex: d.switchIndex, also: d.also, open: false, fromBehind: false,
      block: [...d.rect], lift: 0, fall: 0, rising: false, slams: 0, slammedAt: -9,
      closest: Infinity, farthest: 0, retreating: false, byPlate: false }));
    this.hidden = level.hidden.map((rect) => ({ rect, lit: false, until: 0, left: 0 }));
    this.memoryFound = this.revisit = this.exitOpen = false;
    this.recalledAt = -Infinity; // when the last fragment of this level was found
    this.flights = []; // fragments on their way to the counter
    this.chimes = [];
    this.resetChimes();
  },

  // Silent again, bridges gone: at the start and after a death.
  resetChimes() {
    this.resetPresses();
    for (const c of this.chimes) if (c.deck) setSolid(c.deck, false);
    // `bridge` is the whole crossing; `deck` is as much of it as is there now.
    this.chimes = level.chimes.map((c) => ({ ...c, left: 0, strikes: 0, span: 0,
      deck: c.bridge && [c.bridge[0] + c.bridge[2], c.bridge[1], 0, c.bridge[3]] }));
    this.wasFlying = false;
    for (const p of this.hidden) p.until = p.left = 0;
    this.resetTraps();
  },

  // Fires start their round again and fallen ledges are back.
  resetTraps() {
    this.time = 0;
    deep.reset();
    this.flames = level.flames.map((f) => ({ ...f, burning: false, warning: false }));
    for (const c of this.crumbles) setSolid(c.rect, false);
    this.crumbles = level.crumbles.map((rect) => ({ rect, since: null, gone: 0 }));
    for (const c of this.crumbles) setSolid(c.rect, true);
    for (const m of this.movers) setSolid(m.rect, false);
    this.movers = level.movers.map((m) => ({ ...m, t: m.offset ?? 0, held: false,
      rect: [m.from[0], m.from[1], m.w, MOVER_H] }));
    for (const m of this.movers) {
      this.placeMover(m);
      setSolid(m.rect, true);
    }
    this.blades = level.blades.map((b) => ({ ...b, t: b.offset ?? 0, held: false }));
    for (const b of this.blades) this.placeBlade(b);
    for (const f of this.floats) setSolid(f.rect, false);
    this.tides = level.tides.map((w) => ({ ...w, surface: this.surfaceAt(w, 0) }));
    this.floats = level.floats.map((f) => ({ ...f, rect: [f.x, this.tides[f.tide].surface - 12, f.w, MOVER_H] }));
    for (const f of this.floats) setSolid(f.rect, true);
    this.crystals = level.crystals.map((c) => ({ ...c, left: 0 }));
    this.wall = level.chase && { x: player.checkpoint.x - level.chase.behind, wait: level.chase.delay };
    this.icicles = level.icicles.map((i) => ({ ...i, state: 'hang', t: 0, top: i.y, speed: 0 }));
  },

  // Only the golden orb, resting, is warm enough to melt ice.
  warms(rect) {
    return vault.has('warm') && orb.state === 'resting' && lightReaches(rect);
  },

  // How far each sliver of ice has melted, 0 to 1. Only for the eye: the grip
  // comes the moment the light arrives.
  updateIce() {
    if (this.meltOf !== level.ice) {
      this.meltOf = level.ice;
      this.melt = level.ice.map(([, , w]) => new Array(Math.ceil(w / ICE_SLIVER)).fill(0));
    }
    level.ice.forEach(([x, y, w], n) => {
      const strip = this.melt[n];
      for (let i = 0; i < strip.length; i++) {
        const px = x + Math.min(w - 1, i * ICE_SLIVER + ICE_SLIVER / 2);
        strip[i] = this.warms([px, y, 1, 2]) ? Math.min(1, strip[i] + STEP / ICE_MELTS_IN)
                                             : Math.max(0, strip[i] - STEP / ICE_FREEZES_IN);
      }
    });
  },

  // Is the hero standing on ice that has not been warmed?
  onIce() {
    const feet = player.y + player.h, middle = player.x + player.w / 2;
    const ice = level.ice.some(([x, y, w]) => Math.abs(feet - y) < 2 && middle > x && middle < x + w);
    return ice && !this.warms([middle - 1, feet, 2, 2]);
  },

  // Is a lit crystal shining on this point? No other light troubles the mine.
  litAt(x, y) {
    return this.crystals.some((c) => c.left > 0 && Math.hypot(c.x - x, c.y - y) < CRYSTAL_LIGHT);
  },

  updateMine() {
    this.updateIce();
    for (const c of this.crystals) {
      c.left = Math.max(0, c.left - STEP);
      if ((orb.state === 'flying' || orb.state === 'resting') && Math.hypot(orb.x - c.x, orb.y - c.y) < CRYSTAL_REACH) {
        if (!c.left) this.kindled++;
        c.left = CRYSTAL_TIME;
      }
    }
    for (const [x, y, w] of level.springs) {
      const feet = player.y + player.h;
      if (!player.dead && player.vy >= 0 && feet >= y && feet <= y + 14 && player.x < x + w && player.x + player.w > x) {
        player.vy = -SPRING_SPEED;
        player.sprung = true;
        player.grounded = false;
        player.coyote = 0;
        this.bounces++;
        this.launched[x] = clock; // for the coil to leap, by where it stands
      }
      for (const o of [orb, heavy]) {
        const down = o.state === 'resting' || (o.state === 'flying' && o.vy >= 0);
        if (!down || (o === orb && orbs.lost) || !touches(o, x, y - 2, w, 12)) continue;
        if (o === heavy) this.flingHeavy(); else this.flingLight();
        this.bounces++;
        this.launched[x] = clock;
      }
    }
    if (this.wall) {
      // An open door ends the collapse: opened here and now, the stone falls to
      // dust and stays down; in a level already cleared it never starts.
      if (gate.state === 'open') {
        this.wall.fell = this.wall.wait > 0 ? 1 : Math.min(1, (this.wall.fell || 0) + STEP / 1.4);
      } else {
        if (this.wall.wait > 0) this.wall.wait -= STEP;
        else this.wall.x = Math.min(level.chase.stop, this.wall.x + level.chase.speed * STEP);
        if (!player.dead && player.x < this.wall.x) player.hurt();
      }
    }
  },

  // It bursts: every piece gets its own throw, and the drawing follows it.
  shatterIcicle(i, push = 0) {
    i.bits = [];
    for (let n = 0; n < 18; n++) {
      const down = Math.random(); // how far along the icicle it came from
      i.bits.push({
        x: i.x + (Math.random() - 0.5) * 18 * (1 - down),
        y: i.top + down * ICICLE_LEN,
        vx: (Math.random() - 0.5) * 280 + push,
        vy: 60 - Math.random() * 340,
        size: 3 + Math.random() * 6 * (1 - down * 0.5),
        turn: Math.random() * 6, spin: (Math.random() - 0.5) * 18,
      });
    }
    i.hit = { x: i.x, y: i.top + ICICLE_LEN * 0.5 };
    i.state = 'gone';
    i.t = 0; // since it burst, for the drawing
    i.growing = 0; // and toward the next one
    if (Math.abs(i.x - player.x) < 520) this.shatters++;
  },

  updateIcicles() {
    const middle = player.x + player.w / 2;
    for (const i of this.icicles) {
      // Ice is death to the plain orb; only the golden one breaks it.
      const struck = i.state !== 'gone' && (orb.state === 'flying'
        ? Math.abs(orb.x - i.x) < 20 && orb.y > i.top - 8 && orb.y < i.top + ICICLE_LEN + 8
        : orb.state === 'resting' && touches(orb, i.x - 8, i.top, 16, ICICLE_LEN));
      if (struck && !vault.has('warm')) orb.shatter();
      if (struck && vault.has('warm')) {
        this.shatterIcicle(i, orb.vx * 0.2);
      } else if (i.state === 'hang') {
        const under = !player.dead && Math.abs(middle - i.x) < ICICLE_SIGHT && player.y > i.y && player.y < i.floor;
        if (under) {
          i.state = 'crack';
          i.t = 0;
        }
      } else if (i.state === 'crack') {
        if ((i.t += STEP) >= ICICLE_WARN) {
          i.state = 'fall';
          i.speed = 120;
        }
      } else if (i.state === 'fall') {
        i.speed += ICICLE_GRAVITY * STEP;
        i.top += i.speed * STEP;
        // The hero is drawn wider and taller than the box they collide with, so
        // the ice reaches out to meet them: what is seen to touch them kills.
        if (playerOverlaps([i.x - 13, i.top + 8, 26, ICICLE_LEN])) player.hurt();
        if (i.top + ICICLE_LEN >= i.floor) this.shatterIcicle(i);
      } else { // gone: the pieces fly and fade whatever else happens
        i.t += STEP;
        // Nothing grows where an orb is: the wait starts once it has gone.
        const taken = [orb, heavy].some((o) => o.state !== 'held' && o.state !== 'broken' && touches(o, i.x - 10, i.y, 20, ICICLE_LEN));
        i.growing = taken ? 0 : i.growing + STEP;
        if (i.growing >= ICICLE_BACK) {
          i.state = 'hang';
          i.top = i.y;
        }
      }
    }
  },

  // Low water, the flood, high water, the ebb.
  surfaceAt({ low, high, rest, move, offset = 0 }, time) {
    const at = (time + offset) % (2 * (rest + move));
    let k = 0;
    if (at > rest) k = Math.min(1, (at - rest) / move);
    if (at > 2 * rest + move) k = 1 - (at - 2 * rest - move) / move;
    return low + (high - low) * (0.5 - Math.cos(k * Math.PI) / 2);
  },

  updateTides() {
    for (const w of this.tides) w.surface = this.surfaceAt(w, this.time);
    for (const f of this.floats) {
      const [x, y, w] = f.rect;
      const riding = !player.dead && player.grounded && Math.abs(player.y + player.h - y) < 1.5 &&
                     player.x < x + w && player.x + player.w > x;
      f.rect[1] = this.tides[f.tide].surface - 12;
      if (riding) player.y += f.rect[1] - y;
    }
    const middle = player.x + player.w / 2;
    for (const w of this.tides) {
      if (!player.dead && middle > w.x && middle < w.x + w.w && player.y + player.h > w.surface + 6) player.hurt();
    }
  },

  // Out and back, with a rest at each end.
  placeMover(m) {
    const { time, pause } = m, at = m.t % (2 * (time + pause));
    let k = 0;
    if (at > pause) k = Math.min(1, (at - pause) / time);
    if (at > 2 * pause + time) k = 1 - (at - 2 * pause - time) / time;
    m.rect[0] = m.from[0] + (m.to[0] - m.from[0]) * k;
    m.rect[1] = m.from[1] + (m.to[1] - m.from[1]) * k;
  },

  placeBlade(b) {
    b.angle = b.swing * Math.sin((b.t / b.period) * Math.PI * 2);
    b.bx = b.x + Math.sin(b.angle) * b.length;
    b.by = b.y + Math.cos(b.angle) * b.length;
  },

  // Lifts and blades keep their own time, and only the golden light, resting
  // against one, stops it.
  updateClockwork() {
    const resting = orb.state === 'resting';
    for (const m of this.movers) {
      const [x, y, w, h] = m.rect;
      const held = resting && vault.has('shield') && touches(orb, x - 2, y - 2, w + 4, h + 4);
      if (held && !m.held) this.stops++;
      m.held = held;
      if (held) continue;
      const riding = !player.dead && player.grounded && Math.abs(player.y + player.h - y) < 1.5 &&
                     player.x < x + w && player.x + player.w > x;
      m.t += STEP;
      this.placeMover(m);
      if (riding) {
        player.x += m.rect[0] - x;
        player.y += m.rect[1] - y;
      }
    }
    for (const b of this.blades) {
      // It cuts an ordinary orb to pieces, and an iron one cuts the golden too.
      if ((b.iron || !vault.has('shield')) && ['flying', 'resting', 'returning'].includes(orb.state) &&
          Math.hypot(orb.x - b.bx, orb.y - b.by) < BLADE_R + orb.r - 3) orb.shatter();
      // Iron takes no notice of the light.
      const held = !b.iron && resting && vault.has('shield') && Math.hypot(orb.x - b.bx, orb.y - b.by) < BLADE_R + orb.r;
      if (held && !b.held) this.stops++;
      b.held = held;
      // (One caught on something else is only a weight too: see inkwells.js.)
      const still = held || b.snagged;
      if (!still) {
        b.t += STEP;
        this.placeBlade(b);
      }
      const nx = Math.max(player.x, Math.min(b.bx, player.x + player.w));
      const ny = Math.max(player.y - BLADE_HOOD, Math.min(b.by, player.y + player.h));
      // A held blade is only a weight: it takes a swing to cut.
      if (!still && !player.dead && Math.hypot(b.bx - nx, b.by - ny) < BLADE_R - 2) player.hurt();
    }
  },

  // Book presses: an iron block that slams down on a beat and crushes whatever
  // is under it, either light included. Only the Ember Orb beneath one jams it:
  // the block stops halfway, held up on the orb's ember, for as long as it stays.
  resetPresses() {
    for (const p of this.presses) setSolid(p.body, false);
    this.presses = (level.presses ?? []).map((p) => {
      const up = p.up ?? 165, body = [p.x, p.floor - PRESS_H, p.w, PRESS_H];
      return { ...p, up, body, wait: p.wait ?? 1.6, t: p.offset ?? 0, low: up, from: up, phase: 'wait', jammed: false, hitAt: -9, held: false };
    });
  },

  // A spring throws an orb off wherever chance takes it. A light one stops at
  // the top of its leap and hangs there; only a clear way up is chosen.
  flingLight() {
    const g = config.orbGravity, from = { x: orb.x, y: orb.y };
    let goal, velocity;
    for (let n = 0; n < 12; n++) {
      const side = Math.random() < 0.5 ? -1 : 1, across = 30 + Math.random() * 170, up = 110 + Math.random() * 150;
      goal = { x: from.x + side * across, y: from.y - up };
      const vy = -Math.sqrt(2 * g * up);
      velocity = { vx: (side * across) / (-vy / g), vy };
      const ghost = { r: ORB_FLY_RADIUS, ...from, ...velocity };
      let clear = false;
      for (let i = 0; i < 240 && !clear; i++) {
        if (flyStep(ghost, STEP).hit) break;
        clear = atPoint(ghost, goal);
      }
      if (clear) break;
    }
    Object.assign(orb, velocity, { state: 'flying', r: ORB_FLY_RADIUS, goal });
  },

  // The heavy one does not hang: it comes down where it comes down.
  flingHeavy() {
    const side = Math.random() < 0.5 ? -1 : 1;
    Object.assign(heavy, { state: 'flying', r: ORB_FLY_RADIUS, spent: false,
                           vx: side * (140 + Math.random() * 260), vy: -(700 + Math.random() * 280) });
    heavy.throws++; // a fresh blow, for whatever it comes down on
  },

  // To the hero a press is a wall: its block and the frame it rides in, from
  // out of sight down to its under side. Nobody passes through it or gets over
  // it, at any height; the only way by is underneath. [x, under side, width]
  pressWalls() {
    return this.presses.map((p) => [p.x, p.floor - (p.show ?? p.low), p.w]);
  },

  // Has something stepped under it: the hero, a light come to rest, or a shell?
  // Not the Ember Orb, which waits there for the press to come to it.
  underPress(p) {
    const column = [p.x + 4, p.floor - p.low, p.w - 8, p.low];
    return (!player.dead && playerOverlaps(column)) ||
      (orb.state === 'resting' && touches(orb, ...column)) ||
      ink.list.some((i) => !i.dead && i.x + INKLING_W / 2 > column[0] && i.x + INKLING_W / 2 < column[0] + column[2] &&
                           i.floor === p.floor);
  },

  updatePresses() {
    for (const p of this.presses) {
      const prop = heavy.state === 'resting' && heavy.x + heavy.r > p.x && heavy.x - heavy.r < p.x + p.w && heavy.y < p.floor + 20;
      const was = p.phase, wasLow = p.low;
      // Freed of the Ember Orb, it winds up, shakes and comes down.
      if (p.jammed && !prop) {
        p.jammed = false;
        p.phase = 'shake';
        p.t = 0;
      }
      // The plain Ember Orb cannot hold it for good: it breaks free, crushing
      // the orb. The upgraded one holds as long as it lies there.
      const left = p.jammed && !vault.has('weight') ? PRESS_GRIP - (clock - p.hitAt) : Infinity;
      p.warning = left < PRESS_WARN;
      if (left <= 0) {
        p.jammed = p.warning = p.fromIdle = false;
        heavy.shatter();
        p.phase = 'fall';
        p.from = PRESS_HELD;
        p.t = 0;
      }
      p.t += STEP;
      // How high its under side stands above the floor, and what it is doing.
      if (p.jammed) {
        p.low = PRESS_HELD;
      } else if (p.beat) { // over the pit, where it cannot be jammed, it keeps time
        let at = p.t % (p.wait + PRESS_SHAKE + PRESS_FALL + PRESS_DOWN + PRESS_RISE);
        if (at < p.wait) { p.phase = 'wait'; p.low = p.up; }
        else if ((at -= p.wait) < PRESS_SHAKE) { p.phase = 'shake'; p.low = p.up; }
        else if ((at -= PRESS_SHAKE) < PRESS_FALL) { p.phase = 'fall'; p.low = p.up * (1 - (at / PRESS_FALL) ** 2); }
        else if ((at -= PRESS_FALL) < PRESS_DOWN) { p.phase = 'down'; p.low = 0; }
        else { p.phase = 'rise'; p.low = p.up * ((at - PRESS_DOWN) / PRESS_RISE); }
      } else {
        // It slams on its beat, and whatever steps under it in between, at
        // whatever height it then is, it drops on at once.
        if (['wait', 'shake', 'rise'].includes(p.phase) && this.underPress(p)) {
          p.fromIdle = p.phase !== 'rise' && p.low === p.up;
          p.phase = 'fall';
          p.from = p.low;
          p.t = 0;
        } else if (p.phase === 'shake' && p.t >= PRESS_SHAKE) {
          p.fromIdle = p.low === p.up;
          p.phase = 'fall';
          p.from = p.low;
          p.t = 0;
        }
        if (p.phase === 'fall') {
          p.low = p.from * (1 - Math.min(1, p.t / PRESS_FALL) ** 2);
          if (p.t >= PRESS_FALL) { p.phase = 'down'; p.t = p.low = 0; }
        } else if (p.phase === 'down' && p.t >= PRESS_DOWN) {
          p.phase = 'rise';
          p.t = 0;
        } else if (p.phase === 'rise') {
          p.low = p.up * Math.min(1, p.t / PRESS_RISE);
          if (p.t >= PRESS_RISE) p.phase = 'wait';
        } else if (p.phase === 'wait') {
          p.low = p.up;
          if (p.t >= p.wait) { p.phase = 'shake'; p.t = 0; }
        }
      }
      const near = Math.abs(p.x - player.x) < 520;
      if (p.phase !== was && near) {
        if (p.phase === 'shake') sound.play('rattle');
        if (p.phase === 'down') {
          sound.play('slam');
          debris.burst(p.x, p.floor - 6, p.w, 6);
        }
      }
      // Slamming down from its raised rest onto the Ember Orb, it is caught and
      // held. One already part way down when the orb arrives goes on past it.
      if (p.fromIdle && prop && wasLow > PRESS_HELD && p.low <= PRESS_HELD && (p.phase === 'fall' || p.phase === 'down')) {
        p.jammed = true;
        p.hitAt = p.creaked = clock;
        p.phase = 'jam';
        p.low = PRESS_HELD;
        p.propX = heavy.x;
        sound.play('clonk');
        debris.burst(p.x, p.floor - PRESS_HELD - 6, p.w, 6);
      }
      if (p.jammed && near && clock - p.creaked > (p.warning ? 0.36 : 1.3)) { // still straining
        p.creaked = clock;
        sound.play(p.warning ? 'pressAlarm' : 'rattle');
      }
      // What the block shows: it never leaps from one height to another.
      p.show = Math.abs((p.show ?? p.low) - p.low) < 4 || p.phase === 'fall' || p.phase === 'down'
        ? p.low : p.show + Math.sign(p.low - p.show) * 4;
      const bottom = p.floor - p.low;
      p.body[1] = p.floor - p.show - PRESS_H;
      if (p.phase === 'fall' || (p.phase === 'down' && was === 'fall')) {
        const hit = [p.x + 4, bottom - PRESS_H, p.w - 8, PRESS_H];
        if (!player.dead && playerOverlaps(hit)) player.hurt();
        if (['flying', 'resting', 'returning'].includes(orb.state) && touches(orb, ...hit)) orb.shatter();
        enemies.crush(...hit);
        ink.crush(...hit);
        deep.crush(...hit);
      }
      // Down, only just off the floor, or held up by the Ember Orb, it is solid
      // iron: under a jammed one, a jump ends against it.
      setSolid(p.body, p.phase === 'down' || (p.phase === 'rise' && p.low < 40) ||
                       p.jammed || (p.phase === 'shake' && p.low <= PRESS_HELD));
    }
  },

  updateTraps() {
    this.time += STEP;
    let onMouth = false, inFlame = false;
    const onScreen = (x) => Math.abs(x - player.x) < 520;
    for (const f of this.flames) {
      const at = (this.time + (f.offset ?? 0)) % f.period;
      // A resting orb on its mouth smothers it.
      const smothered = orb.state === 'resting' && touches(orb, f.x, f.y - 22, FLAME_W, 22);
      const burning = !smothered && at < f.on;
      if (burning && !f.burning && f.on < f.period && onScreen(f.x)) this.bursts++;
      if (smothered) onMouth = true;
      // The fire goes no higher than an orb in its way, resting or flying past:
      // it strikes it, and stands again once the orb has gone.
      const loose = orb.state !== 'held' && orb.state !== 'broken';
      const struck = burning && loose && touches(orb, f.x, f.y - f.h + 12, FLAME_W, f.h - 12);
      if (struck && orb.state === 'resting') inFlame = true; // only lingering melts it
      f.stop = struck ? Math.max(0, f.y - orb.y - orb.r * 0.5) : undefined;
      if (struck || smothered) orb.aflame = clock; // to be drawn licking round it
      f.burning = burning;
      f.warning = !smothered && !burning && at > f.period - FLAME_WARNING;
      // The hero is drawn wider than the box they collide with, so the fire
      // reaches out to meet them: what is seen to touch it burns.
      const top = struck ? orb.y + orb.r : f.y - f.h + 12; // above the orb it is safe
      if (burning && top < f.y && playerOverlaps([f.x - 4, top, FLAME_W + 8, f.y - top])) player.hurt();
    }
    if (orb.state !== 'resting') orb.heat = 0; // recalled in time, or thrown anew
    orb.pooled = onMouth;
    orb.fired = (onMouth || inFlame) && !vault.has('warm');
    if (orb.fired) orb.cook(STEP);
    for (const c of this.crumbles) {
      const [x, y, w] = c.rect;
      if (c.gone > 0) {
        c.gone -= STEP;
        // Never grows back through the hero.
        if (c.gone <= 0) {
          if (playerOverlaps(c.rect)) c.gone = STEP;
          else {
            c.since = null;
            setSolid(c.rect, true);
          }
        }
      } else if (c.since === null) {
        const stood = !player.dead && player.grounded && Math.abs(player.y + player.h - y) < 2 &&
                      player.x < x + w && player.x + player.w > x;
        if (stood) c.since = 0;
      } else if ((c.since += STEP) >= CRUMBLE_HOLD) {
        setSolid(c.rect, false);
        c.gone = CRUMBLE_GONE;
        this.breaks++;
      }
    }
  },

  updateChimes() {
    const thrown = orb.state === 'flying' || (this.wasFlying && orb.state === 'resting');
    // A level whose door is open is at peace: its chimes stay rung, their
    // bridges up and their wind blowing. Level 3 first answers in its own order.
    const settled = !level.relic && !level.testRoom && gate.state === 'open' &&
                    (gate.quiet || (level.index !== 2 && gate.openFor > 1));
    for (const c of this.chimes) {
      if (settled) {
        if (!c.kept && !gate.quiet) c.strikes++; // heard, when it happens in front of you
        c.kept = true;
        c.left = c.time;
      }
      const hit = thrown && Math.hypot(orb.x - c.x, orb.y - c.y) < ORB_FLY_RADIUS + CHIME_R + CHIME_AIM;
      if (hit && c.left < c.time - 0.5) {
        c.left = c.time;
        c.strikes++;
      }
      const rang = c.left > 0;
      c.left = Math.max(0, c.left - STEP);
      if (c.bridge) {
        // A step is there or it is not; only a bridge reaches out and draws back.
        if (c.step) c.span = c.left > 0 ? 1 : 0;
        else c.span = c.left > 0 ? Math.min(1, c.span + STEP / BRIDGE_GROW) : Math.max(0, c.span - STEP / BRIDGE_SHRINK);
        const [x, , w] = c.bridge;
        c.deck[2] = w * c.span;
        c.deck[0] = x + w - c.deck[2];
        // A bridge that closes on the hero kills, and never shoves them aside.
        if (c.span > 0 && playerOverlaps(c.deck)) player.hurt();
        setSolid(c.deck, c.span > 0);
      }
      // As its song ends, the chime gives back an orb left hanging by it. An orb
      // at work just then stays for good, like any other.
      if (rang && !c.left && orb.state === 'resting' &&
          Math.hypot(orb.x - c.x, orb.y - c.y) < CHIME_HOLD && !this.orbNeeded()) orb.recall();
    }
    this.wasFlying = orb.state === 'flying';
  },

  // Is a resting orb still at work: on a plate, or under the hero's feet?
  orbNeeded() {
    const onPlate = this.switches.some((s) => !s.still && touches(orb, ...s.rect));
    const underfoot = !player.dead && Math.abs(player.y + player.h - (orb.y - orb.r)) < 1 &&
                      player.x < orb.x + orb.r && player.x + player.w > orb.x - orb.r;
    return onPlate || underfoot;
  },

  // Has this level's ending memory been read? A level further along having been
  // entered shows it was, for games saved before these were recorded.
  hasEnding(index) {
    return index < unlocked || endingsFound.includes(index);
  },

  keepEnding(index) {
    if (!endingsFound.includes(index)) endingsFound.push(index);
    try { localStorage.setItem(ENDING_KEY, JSON.stringify(endingsFound)); } catch {}
  },

  doorOpened(index) {
    return doorsOpened.includes(index);
  },

  keepDoor(index) {
    if (!doorsOpened.includes(index)) doorsOpened.push(index);
    try { localStorage.setItem(DOOR_KEY, JSON.stringify(doorsOpened)); } catch {}
  },

  // Shut again, from this level on.
  closeDoors(from) {
    doorsOpened = doorsOpened.filter((i) => i < from);
    try { localStorage.setItem(DOOR_KEY, JSON.stringify(doorsOpened)); } catch {}
  },

  // The furthest level that can be played: each door before it has been opened.
  furthest() {
    let index = 0;
    while (index < LEVELS.length - 1 && doorsOpened.includes(index)) index++;
    return index;
  },

  forgetEndings(from) {
    endingsFound = endingsFound.filter((i) => i < from);
    try { localStorage.setItem(ENDING_KEY, JSON.stringify(endingsFound)); } catch {}
  },

  // Whether any fragment has ever been found, anywhere.
  anyFragment() {
    return Object.values(fragmentsFound).some((spots) => spots?.length);
  },

  // How many fragments of a level have been found, and how many it holds.
  fragmentCount(index) {
    const total = LEVELS[index].fragments?.spots.length ?? 0;
    return { found: Math.min(total, fragmentsFound[index]?.length ?? 0), total };
  },

  // For testing: hide them again, from one level on (those after it are locked
  // once more, so start empty too) or, with no index, in all.
  resetFragments(from = 0) {
    if (from < 10) ceremony.forget(), opening.forget(); // the relic of a chapter being redone
    else if (from < 20) ceremony.forgetMemory();
    if (from === 0) waking.forget(), intro.forget(); // the orb waits to be found again
    vault.forget(); // its shrines stand in levels that are being shut or redone
    this.flights = [];
    for (let i = from; i < LEVELS.length; i++) {
      delete fragmentsFound[i];
      gate.forget(i);
    }
    this.storeFragments();
  },

  // For testing: every fragment found, every door open and every ending read.
  // `before` stops short: only the levels ahead of that one are finished.
  unlockAll(before = LEVELS.length) {
    this.flights = [];
    LEVELS.slice(0, before).forEach((data, i) => {
      if (data.fragments) fragmentsFound[i] = data.fragments.spots.map((_, spot) => spot);
      this.keepDoor(i);
      this.keepEnding(i);
    });
    this.storeFragments();
  },

  // What is remembered. A fragment is kept from the moment it is picked up:
  // neither a fall nor leaving the level takes it back.
  storeFragments() {
    try { localStorage.setItem(FRAGMENT_KEY, JSON.stringify(fragmentsFound)); } catch {}
  },

  hasFragment(spot) {
    return !!fragmentsFound[level.index]?.includes(spot);
  },

  // Where a fragment is now. One a magpie holds hangs from its beak, wherever
  // it flies, until it has been made to drop it; only then can it be taken.
  fragmentAt(i) {
    if (maps.shut(i) || printing.shut(i)) return { x: level.fragments.spots[i][0], y: level.fragments.spots[i][1], free: false };
    if (orb.cargo === i) return { x: orb.x, y: orb.y, free: true };
    const [x, y] = level.fragments.spots[i];
    const held = level.fragments.held;
    if (held?.spot !== i) return { x, y, free: true };
    const b = enemies.magpies[held.magpie];
    if (b.loose) return { x: b.loose.x, y: b.loose.y, free: true };
    return { x: b.x + b.facing * 24, y: b.y + 4, free: false };
  },

  // Saved the moment it is touched.
  take(i, x, y) {
    (fragmentsFound[level.index] ??= []).push(i);
    this.flights.push({ x, y, at: clock });
    this.storeFragments();
    const { found, total } = this.fragmentCount(level.index);
    if (found === total) this.recalledAt = clock;
    sound.play(found === total ? 'memory' : 'checkpoint');
  },

  // The golden orb picks up a fragment it passes through or rests on, and it is
  // the hero's only once the orb is back in their hand. Burst on the way, or
  // lost with the hero, it leaves the fragment where it was.
  // The ordinary orb slips through a fragment: it only stirs, once each pass.
  brushFragment() {
    const loose = orb.state !== 'held' && orb.state !== 'broken';
    const i = !loose || vault.has('gather') || player.dead ? -1 : (level.fragments?.spots ?? []).findIndex((spot, n) => {
      const { x, y, free } = this.fragmentAt(n);
      return free && !this.hasFragment(n) && Math.hypot(orb.x - x, orb.y - y) < orb.r + FRAGMENT_SIZE / 2;
    });
    if (i >= 0 && i !== this.brushed) {
      const { x, y } = this.fragmentAt(i), away = Math.hypot(x - orb.x, y - orb.y) || 1;
      // Which way the orb shoves it, for it to swing off and spring back.
      this.glint = { i, at: clock, dx: (x - orb.x) / away, dy: (y - orb.y) / away };
      sound.play('shimmer');
    }
    this.brushed = i;
  },

  fetchFragment() {
    if (orb.cargo !== null) {
      if (orb.state === 'broken') orb.cargo = null;
      else if (orb.state === 'held' && !player.dead) {
        const { x, y } = orb.hand();
        if (!this.hasFragment(orb.cargo)) this.take(orb.cargo, x, y);
        orb.broughtAt = clock;
        orb.cargo = null;
      }
      return;
    }
    if (!vault.has('gather') || player.dead || orb.state === 'held' || orb.state === 'broken') return;
    const i = (level.fragments?.spots ?? []).findIndex((spot, n) => {
      const { x, y, free } = this.fragmentAt(n);
      return free && !this.hasFragment(n) && Math.hypot(orb.x - x, orb.y - y) < orb.r + FRAGMENT_SIZE / 2;
    });
    if (i < 0) return;
    orb.cargo = i;
    orb.caughtAt = clock;
    sound.play('checkpoint');
  },

  updateFragments() {
    this.brushFragment();
    this.fetchFragment();
    (level.fragments?.spots ?? []).forEach((spot, i) => {
      const half = FRAGMENT_SIZE / 2, { x, y, free } = this.fragmentAt(i);
      const reach = [player.x - REACH_SIDE, player.y - REACH_UP, player.w + REACH_SIDE * 2, player.h + REACH_UP];
      if (!free || this.hasFragment(i) || player.dead ||
          !rectsOverlap([x - half, y - half, FRAGMENT_SIZE, FRAGMENT_SIZE], reach)) return;
      if (orb.cargo === i) orb.cargo = null; // taken from it by hand
      this.take(i, x, y);
    });
  },

  vents() {
    return level.vents;
  },

  windOn(vent) {
    if (vent.plates) return vent.plates.some((i) => this.switches[i]?.pressed);
    if (vent.chime !== undefined) return this.chimes[vent.chime]?.left > 0;
    return true;
  },

  // Later levels open on the left too, back to the one before.
  openEntrance() {
    level.solids = level.solids.filter(([x]) => x >= 0);
    level.solids.push([-200, level.spawn.y + 40, 200, 140]);
  },

  // Swap the right wall for more of the last ledge, so the hero can walk off.
  openExit() {
    this.exitOpen = true;
    level.solids = level.solids.filter(([x]) => x < level.width);
    const [, y, , h] = level.memory.rect;
    level.solids.push([level.width, y + h + 8, 200, 140]);
  },

  // A plate raises its door. So does coming near from the far side, once the
  // hero has been through; stepping back drops it again.
  moveDoor(door) {
    const [x, y, w, h] = door.rect;
    const top = h - DOOR_STUB;
    door.fromBehind = player.x + player.w / 2 > x + w / 2;

    const away = Math.max(0, player.x - (x + w));
    // Only someone on the doorway's own level counts: standing on something as
    // high as its top or higher leaves it shut. A jump from the floor still counts.
    const stood = player.footing?.feet ?? player.y + player.h;
    const near = door.fromBehind && !player.dead && away < DOOR_FROM &&
                 stood > y && player.y < y + h && player.y + player.h > y - 140;
    if (!near) {
      door.closest = Infinity;
      door.retreating = false;
    } else if (door.retreating) {
      door.farthest = Math.max(door.farthest, away);
      if (away < door.farthest - 8) { door.retreating = false; door.closest = away; }
    } else {
      door.closest = Math.min(door.closest, away);
      if (away > door.closest + DOOR_RETREAT) { door.retreating = true; door.farthest = away; }
    }

    // A door a plate was holding up crushes whoever is under it when let go.
    // One that opened for a hero coming from behind waits for them to be clear.
    const under = playerOverlaps(door.rect);
    const pressed = this.switches[door.switchIndex].pressed &&
      (door.also === undefined || this.switches[door.also].pressed); // some want two
    if (pressed) door.byPlate = true;
    else if (!door.lift || (near && !door.retreating && !under)) door.byPlate = false;
    const answers = near && !door.retreating && !(door.byPlate && under);

    let target = 0, speed = DOOR_NEAR_SPEED;
    if (pressed) {
      target = top;
      speed = DOOR_PLATE_SPEED;
    } else if (answers) {
      const closeness = Math.min(1, (DOOR_FROM - away) / (DOOR_FROM - DOOR_FULL));
      target = Math.max(door.lift, top * closeness);
    }
    if (under && !door.byPlate) target = Math.max(target, door.lift);
    const before = door.lift;

    door.rising = target > door.lift + 0.01;
    if (door.rising) {
      door.fall = 0;
      door.lift = Math.min(target, door.lift + speed * STEP);
    } else if (target < door.lift) {
      door.fall += DOOR_GRAVITY * STEP;
      door.lift = Math.max(target, door.lift - door.fall * STEP);
      if (!door.lift && door.fall > 150) { // it hit the floor hard
        door.slams++;
        door.slammedAt = clock;
      }
    }
    if (door.lift === target) door.fall = 0;

    door.block[3] = h - door.lift;
    if (door.lift < before && playerOverlaps([x, y, w, door.block[3]])) player.hurt();
    door.open = door.lift >= player.h; // high enough to walk under
    setSolid(door.block, true);
  },

  update() {
    this.switches.forEach((s, i) => {
      const weighed = heavy.state === 'resting' && !maps.rides(heavy) && touches(heavy, ...s.rect);
      const mapped = maps.press(i, s.rect, weighed) ?? printing.press(i, s.rect, weighed);
      s.pressed = mapped !== undefined && !level.lampSeals.includes(i) ? mapped
        : level.catches[i] !== undefined ? !!this.blades[level.catches[i]]?.held
        : level.lampSeals.includes(i) // a reading lamp stays lit
        ? library.lampLit(i, orb.state === 'resting' && touches(orb, ...s.rect))
        : s.still
        ? enemies.mites.some((m) => m.dazed > 0 && rectsOverlap([m.x, m.y, MITE_W, MITE_H], s.rect))
        : level.heavyPlates.includes(i) ? weighed
        : weighed || playerOverlaps(s.rect) || (orb.state === 'resting' && touches(orb, ...s.rect)) || waking.weighs(i);
    });
    for (const door of this.doors) this.moveDoor(door);
    this.updateTraps();
    this.updateClockwork();
    this.updatePresses();
    this.updateTides();
    this.updateIcicles();
    this.updateMine();
    this.updateFragments();
    this.updateChimes();
    for (const p of this.hidden) {
      const shone = orb.state === 'resting' && lightReaches(p.rect);
      if (shone) p.until = vault.has('lasting') ? clock + AFTERGLOW : 0;
      p.left = shone ? 0 : Math.max(0, p.until - clock); // of the afterglow
      p.lit = shone || p.left > 0;
      // Don't appear inside the hero; wait until they are clear.
      const solid = p.lit && (level.solids.includes(p.rect) || !playerOverlaps(p.rect));
      setSolid(p.rect, solid);
    }
  },
};

function setSolid(rect, solid) {
  const index = level.solids.indexOf(rect);
  if (solid && index < 0) level.solids.push(rect);
  if (!solid && index >= 0) level.solids.splice(index, 1);
}

// Is any part of the rectangle within the orb's light?
function lightReaches([x, y, w, h]) {
  const nearestX = Math.max(x, Math.min(orb.x, x + w));
  const nearestY = Math.max(y, Math.min(orb.y, y + h));
  return Math.hypot(orb.x - nearestX, orb.y - nearestY) <= lightRadius();
}

function playerOverlaps([x, y, w, h]) {
  return !player.dead && player.x < x + w && player.x + player.w > x &&
         player.y < y + h && player.y + player.h > y;
}

function rectsOverlap([ax, ay, aw, ah], [bx, by, bw, bh]) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}
