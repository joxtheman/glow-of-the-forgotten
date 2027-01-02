// The ancient door at the end of every level. It opens only to a whole memory.
// A great lantern is carved across its two leaves, and the three hollows in it
// are filled by hand: aimed at one, the hero throws a fragment in place of the
// orb. When it is whole its light climbs to the rune, and the door parts.
const GATE_SHOWN = 230;    // the whole door and its stone, and a little beyond
const GATE_WIDTH = 200;    // two leaves, meeting in the middle
const GATE_NEAR = 100;     // how close the hero stands for the door to answer
const GATE_LEAVE = 60;     // a step this far back from the throw dismisses the words
const GATE_AIM = 40;       // aiming this near a hollow counts: no need to be exact
const GATE_HOLLOW = 12;    // the size of a hollow: a little more than a fragment
const GATE_FILL = 0.55;    // seconds for the gold to fill it
const GATE_DRIP = 0.2;     // then a breath before the lantern answers
const GATE_RUNE = 1.4;     // when its light reaches the rune, once all are in
const GATE_WAKE = 2.4;     // when the door starts to move
const GATE_SWING = 3;      // seconds it takes to open
const GATE_LIGHT = 1.1;    // then its light reaches the hero, and the memory is read
const GATE_ARROW = 4;      // then the way out shows itself
// Hollows already filled, per level, remembered in this browser.
const SLOT_KEY = 'orbbound-slots';
let slotsFilled = {};
try { slotsFilled = JSON.parse(localStorage.getItem(SLOT_KEY)) || {}; } catch {}

const gate = {
  x: 0, floor: 0, height: 0, block: null,
  state: 'shut',     // 'shut', 'opening' or 'open'
  t: 0,              // seconds since the last hollow was filled
  openFor: 0,        // seconds since it stood open
  quiet: false,      // found open: nothing to show or read out
  toldAt: -Infinity, // when the door last had something to say
  told: '',          // 'missing' or 'hint'
  flights: [],       // fragments on their way into hollows, and those landed
  threw: null,       // the latest throw, for the hero's arm
  spoken: false,     // this throw of the orb has had its words
  thrownFrom: 0,     // where the hero stood to throw it
  warning: 0,        // how solid the door's words are now

  load() {
    const [, y, , h] = level.memory.rect;
    this.x = level.width - GATE_SHOWN;
    this.floor = y + h + 8;
    this.height = level.storeys ? 236 : Math.min(236, this.floor - 14);
    const top = Math.min(-600, this.floor - 800); // at the head of a tower it starts higher
    this.block = [this.x + 46, top, 30, this.floor - top]; // the hero stands clear of the lantern
    level.solids.push(this.block);
    Object.assign(this, { state: 'shut', t: 0, openFor: 0, quiet: false, toldAt: -Infinity, told: '', flights: [], threw: null, spoken: false, greeted: false, thrownFrom: 0, warning: 0 });
    // A door once opened stays open. Its memory has been read, so not again.
    if (objects.doorOpened(level.index)) {
      objects.memoryFound = objects.revisit = true;
      objects.keepEnding(level.index);
      this.openNow();
    }
  },

  // Already open, for a level walked back into.
  openNow() {
    this.state = 'open';
    this.t = GATE_WAKE + GATE_SWING;
    this.openFor = 10;
    this.quiet = true;
    setSolid(this.block, false);
    objects.openExit();
  },

  // The lantern was drawn for a door 186 high, and grows with a taller one.
  scale() {
    return this.height / 186;
  },

  socket(i) {
    return { x: this.x + GATE_WIDTH / 2, y: this.floor - [46, 80, 114][i] * this.scale() };
  },

  // Where the door's rune is set, in the stone crown of the arch.
  keystone() {
    return { x: this.x + GATE_WIDTH / 2, y: this.floor - this.height - 8 };
  },

  // A door once opened keeps its hollows filled.
  filled() {
    return objects.doorOpened(level.index) ? [0, 1, 2] : slotsFilled[level.index] ?? [];
  },

  forget(index) {
    if (index === undefined) slotsFilled = {};
    else delete slotsFilled[index];
    this.flights = [];
    try { localStorage.setItem(SLOT_KEY, JSON.stringify(slotsFilled)); } catch {}
  },

  missing() {
    const { found, total } = objects.fragmentCount(level.index);
    return total - found;
  },

  // Fragments found but not yet put into the door.
  inHand() {
    return Math.max(0, objects.fragmentCount(level.index).found - this.filled().length);
  },

  // Words already on screen are left as they are, so they never start over.
  // When the way out shows, counted from the door standing open.
  wayOutAt() {
    return Math.max(GATE_ARROW, waking.lasts);
  },

  say(told) {
    if (this.warning > 0 && this.told === told) return;
    this.told = told;
    this.toldAt = clock;
  },

  // Gone from the door: dead, or stepped back from where the orb was thrown.
  left() {
    return player.dead > 0 || player.x < this.thrownFrom - GATE_LEAVE;
  },

  // They ease in and out, and leave for good when the orb is called back or the
  // hero goes. Only another throw brings them again.
  fadeWords(dt) {
    if (orb.state === 'held') {
      this.thrownFrom = player.x;
      this.spoken = false;
    } else if (orb.state === 'returning' || this.left()) {
      this.toldAt = -Infinity;
    }
    if (player.dead > 0) this.warning = 0; // nothing follows a hero to the checkpoint
    const wanted = clock - this.toldAt < MESSAGE_SECONDS - 0.6;
    this.warning = Math.max(0, Math.min(1, this.warning + (wanted ? dt / 0.4 : -dt / 0.2)));
  },

  // The throw of a fragment the mouse is asking for: it is on an empty hollow,
  // the hero has one to give, and it can get there. Null otherwise.
  aim() {
    if (this.state !== 'shut' || !input.mouse || !this.inHand()) return null;
    const mouseX = input.mouse.x + cameraX();
    const mouseY = input.mouse.y - Math.round(rise);
    const filled = this.filled();
    const away = (i) => Math.hypot(mouseX - this.socket(i).x, mouseY - this.socket(i).y);
    const slot = [0, 1, 2].filter((i) => !filled.includes(i) && away(i) < GATE_AIM)
      .sort((a, b) => away(a) - away(b))[0];
    if (slot === undefined) return null;
    const from = orb.origin(), point = { ...this.socket(slot), r: ORB_REST_RADIUS };
    if (Math.hypot(point.x - from.x, point.y - from.y) > config.throwRange) return null;
    const velocity = findThrow(from, point, true);
    return velocity && { point, velocity, slot };
  },

  // It flies as the orb would, along the arc that was shown.
  throwFragment({ point, velocity, slot }) {
    (slotsFilled[level.index] ??= []).push(slot);
    try { localStorage.setItem(SLOT_KEY, JSON.stringify(slotsFilled)); } catch {}
    const body = { r: ORB_FLY_RADIUS, ...orb.origin(), ...velocity, pass: true };
    this.flights.push({ i: slot, t: 0, landed: null, goal: point, body, note: slotsFilled[level.index].length });
    this.threw = { ...velocity };
    player.facing = Math.sign(velocity.vx) || player.facing;
    this.toldAt = -Infinity;
    sound.play('throw');
  },

  // The orb itself does not fit, and only then does the door speak: of how to
  // give a fragment back, or, with none in hand, of those still lost.
  tryOrb() {
    const inside = (orb.state === 'flying' || orb.state === 'resting') && this.state === 'shut' &&
      orb.x + orb.r >= this.x + 40 && orb.x < this.x + GATE_WIDTH && orb.y > this.floor - this.height; // any touch
    if (inside && !this.spoken && !this.left()) {
      this.spoken = true;
      if (!this.warning) sound.play('locked');
      this.say(this.inHand() ? 'hint' : 'missing');
    }
  },

  // How long since the fragment in a hollow landed there, or null on the way.
  // One put in on an earlier visit has been there long enough.
  age(i) {
    const f = this.flights.find((flight) => flight.i === i);
    if (!f) return 99;
    return f.landed === null ? null : f.t - f.landed;
  },

  update(dt) {
    this.fadeWords(dt);
    if (this.state === 'open') {
      this.openFor += dt;
      if (this.quiet) return;
      if (this.openFor >= GATE_LIGHT && !objects.memoryFound) {
        objects.memoryFound = true; // read out, and kept in Memories
        objects.keepEnding(level.index);
      }
      if (this.openFor >= this.wayOutAt() && !objects.exitOpen) objects.openExit();
      return;
    }
    if (this.state === 'opening') {
      const before = this.t;
      this.t += dt;
      if (before < GATE_RUNE && this.t >= GATE_RUNE) {
        // The door is the hero's from here: its rune, the first time, and the
        // next level, whether or not the hero walks through.
        if (!objects.doorOpened(level.index)) haul.fly('rune', this.keystone().x, this.keystone().y);
        objects.keepDoor(level.index);
        unlocked = objects.furthest();
      }
      if (before < GATE_WAKE && this.t >= GATE_WAKE) sound.play('gate');
      if (this.t >= GATE_WAKE + GATE_SWING) {
        this.state = 'open';
        setSolid(this.block, false);
      }
      return;
    }

    for (const f of this.flights) {
      f.t += dt;
      if (f.landed !== null) continue;
      flyStep(f.body, dt);
      if (atPoint(f.body, f.goal) || f.t > 2.5) {
        f.landed = f.t;
        sound.play('slot' + f.note);
      }
    }
    this.tryOrb();
    const near = !player.dead && player.x + player.w > this.x - GATE_NEAR &&
                 player.y < this.floor && player.y + player.h > this.floor - this.height;
    // A door filled on an earlier visit waits for the hero to come up to it.
    const settled = this.flights.every((f) => f.landed !== null && f.t - f.landed >= GATE_FILL + GATE_DRIP);
    if ((near || this.flights.length) && this.filled().length === 3 && settled) {
      this.state = 'opening';
      this.t = 0;
      this.toldAt = -Infinity;
      sound.play('lantern');
      return;
    }
    // The door also speaks up by itself, once each time the hero walks up to
    // it: what it wants is never left to be guessed.
    if (near && !this.greeted && !this.flights.length && this.filled().length < 3) {
      this.greeted = true;
      this.say(this.inHand() ? 'hint' : 'missing');
    }
    if (player.x < this.x - 3 * GATE_NEAR) this.greeted = false;
  },

  // ---------- Drawing, in world coordinates ----------

  // How far the leaves have swung, 0 to 1.
  swing() {
    const s = Math.max(0, Math.min(1, (this.t - GATE_WAKE) / GATE_SWING));
    return s * s * (3 - 2 * s);
  },

  // Shafts of light falling on the door from somewhere beyond the screen.
  rays(ctx, time, strength) {
    const { x, floor, height } = this;
    const sx = x + 330, sy = floor - height - 240;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    [[-60, 46, 0.30], [10, 22, 0.44], [62, 62, 0.22], [128, 30, 0.34], [182, 44, 0.18]]
      .forEach(([aim, spread, alpha], i) => {
        const sway = Math.sin(time * 0.45 + i * 1.9) * 12;
        const ex = x + aim - 60 + sway, ey = floor + 8;
        const a = alpha * strength * (0.75 + 0.25 * Math.sin(time * 0.9 + i * 2.3));
        const beam = ctx.createLinearGradient(sx, sy, ex, ey);
        beam.addColorStop(0, `rgba(190, 240, 255, ${a * 1.4})`);
        beam.addColorStop(0.65, `rgba(150, 215, 255, ${a})`);
        beam.addColorStop(1, 'rgba(120, 190, 255, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(sx - 8, sy);
        ctx.lineTo(sx + 8, sy);
        ctx.lineTo(ex + spread, ey);
        ctx.lineTo(ex - spread, ey);
        ctx.closePath();
        ctx.fill();
      });
    // Motes drifting down the light.
    for (let i = 0; i < 26; i++) {
      const p = (time * (0.025 + (i % 5) * 0.006) + i * 0.137) % 1;
      const mx = sx + (x - 130 + (i * 53) % 220 - sx) * p + Math.sin(time + i) * 7;
      const my = sy + (floor - sy) * p;
      ctx.fillStyle = `rgba(215, 250, 255, ${0.75 * strength * Math.sin(p * Math.PI)})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1 + (i % 3) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  arch(ctx, x, w, height, spring) {
    const floor = this.floor;
    ctx.beginPath();
    ctx.moveTo(x, floor);
    ctx.lineTo(x, floor - spring);
    ctx.quadraticCurveTo(x, floor - height, x + w / 2, floor - height);
    ctx.quadraticCurveTo(x + w, floor - height, x + w, floor - spring);
    ctx.lineTo(x + w, floor);
    ctx.closePath();
  },

  draw(ctx, time) {
    const { x, floor, height } = this;
    const open = this.swing(), spring = height * 0.62, half = GATE_WIDTH / 2, mid = x + half;
    const moving = this.state === 'opening' && this.t > GATE_WAKE;
    const lit = this.state === 'shut' ? this.filled().length / 3 : 1;

    this.rays(ctx, time, 1 + 0.6 * open);

    // A halo behind the stonework.
    const halo = ctx.createRadialGradient(mid, floor - height * 0.55, 20, mid, floor - height * 0.55, height);
    halo.addColorStop(0, `rgba(150, 225, 255, ${0.4 + 0.25 * open + 0.07 * Math.sin(time * 1.6)})`);
    halo.addColorStop(1, 'rgba(150, 225, 255, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(mid - height, floor - height * 1.6, height * 2, height * 1.6);

    // The stone arch, block by block.
    const stone = () => this.arch(ctx, x - 20, GATE_WIDTH + 40, height + 20, spring + 6);
    stone();
    ctx.fillStyle = '#596683';
    ctx.fill();
    ctx.save();
    stone();
    ctx.clip();
    ctx.beginPath();
    const from = floor - spring + 10;
    for (let i = 0; i <= 14; i++) {
      const a = Math.PI + (i / 14) * Math.PI;
      ctx.moveTo(mid, from);
      ctx.lineTo(mid + Math.cos(a) * 320, from + Math.sin(a) * 320);
    }
    for (let y = floor - 30; y > floor - spring; y -= 30) {
      ctx.moveTo(x - 20, y);
      ctx.lineTo(x, y);
      ctx.moveTo(x + GATE_WIDTH, y);
      ctx.lineTo(x + GATE_WIDTH + 20, y);
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(17, 26, 46, 0.6)';
    ctx.stroke();
    ctx.restore();
    stone();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#111a2e';
    ctx.stroke();

    // What lies beyond the leaves.
    this.arch(ctx, x, GATE_WIDTH, height, spring);
    const beyond = ctx.createLinearGradient(0, floor - height, 0, floor);
    beyond.addColorStop(0, open ? '#bfefff' : '#0b1020');
    beyond.addColorStop(1, open ? '#fff2cf' : '#0b1020');
    ctx.fillStyle = beyond;
    ctx.fill();

    // The leaves swing inward on their outer hinges, each with its half of the
    // lantern.
    ctx.save();
    this.arch(ctx, x, GATE_WIDTH, height, spring);
    ctx.clip();
    const jolt = moving ? Math.sin(this.t * 61) * 1.6 : 0;
    const narrow = 1 - 0.86 * open;
    for (const side of [0, 1]) {
      const hinge = side ? x + GATE_WIDTH : x;
      ctx.save();
      ctx.translate(hinge + (side ? -jolt : jolt), 0);
      ctx.scale(narrow, 1);
      ctx.translate(-hinge, 0);
      ctx.beginPath();
      ctx.rect(side ? mid : x, floor - height, half, height + 2);
      ctx.clip();
      this.leaf(ctx, time);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#111a2e';
      ctx.strokeRect(side ? mid : x, floor - height, half, height + 2);
      ctx.restore();
    }
    if (!open) { // light leaking through the seam
      ctx.fillStyle = `rgba(190, 240, 255, ${0.25 + 0.15 * Math.sin(time * 1.6) + lit * 0.35})`;
      ctx.fillRect(mid - 1.5, floor - height, 3, height);
    }
    ctx.restore();
    this.arch(ctx, x, GATE_WIDTH, height, spring);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#111a2e';
    ctx.stroke();

    this.rune(ctx, time, open);
    if (this.state === 'opening') this.passing(ctx);

    // Dust shaken from the stone while it grinds.
    if (moving) {
      for (let i = 0; i < 22; i++) {
        const p = (this.t * 0.9 + i * 0.173) % 1;
        ctx.fillStyle = `rgba(198, 184, 160, ${0.7 * (1 - p)})`;
        ctx.fillRect(x - 10 + (i * 41) % 220, floor - height + p * p * height, 3, 3);
      }
    }
  },

  // One face of the two leaves, drawn whole; each leaf shows its own half.
  leaf(ctx, time) {
    const { x, floor, height } = this;
    const mid = x + GATE_WIDTH / 2;
    const wood = ctx.createLinearGradient(x, 0, x + GATE_WIDTH, 0);
    wood.addColorStop(0, '#222b42');
    wood.addColorStop(0.5, '#3d4968');
    wood.addColorStop(1, '#222b42');
    ctx.fillStyle = wood;
    ctx.fillRect(x, floor - height, GATE_WIDTH, height + 2);
    ctx.beginPath();
    for (let px = x + 25; px < x + GATE_WIDTH; px += 25) {
      ctx.moveTo(px, floor - height);
      ctx.lineTo(px, floor);
    }
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(10, 16, 32, 0.55)';
    ctx.stroke();
    for (const at of [0.08, 0.74]) { // two quiet iron bands
      const y = floor - height * at - 8;
      ctx.fillStyle = '#4a3b39';
      ctx.fillRect(x, y, GATE_WIDTH, 7);
      ctx.fillStyle = '#c99a6e';
      for (let i = 1; i < 14; i++) ctx.fillRect(x + (GATE_WIDTH * i) / 14 - 1.5, y + 2, 3, 3);
    }
    this.lantern(ctx, mid);
    // A flame wakes at its foot once you have reached it: you come back here now.
    if (player.doorLit()) {
      const k = this.scale(), y = this.floor - 22 * k;
      this.bloom(ctx, mid, y, 62 * k, '255, 180, 80', 0.6 + 0.08 * Math.sin(time * 4));
      this.bloom(ctx, mid, y - Math.sin(time * 9) * k, 13 * k, '255, 244, 200', 1);
    }
    this.hollows(ctx, time);
  },

  // A soft round light.
  bloom(ctx, x, y, r, rgb, alpha) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    glow.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  },

  // The great lantern carved across the leaves: it warms with every fragment.
  lantern(ctx, mid) {
    const lit = this.filled().filter((i) => (this.age(i) ?? 0) >= GATE_FILL).length;
    const flare = this.state === 'opening' ? Math.max(0, 1 - this.t / 1.1) : 0;
    const metal = lit === 3 ? '#e7c27c' : '#98a2bd';
    const k = this.scale();
    if (lit) this.bloom(ctx, mid, this.floor - 80 * k, (55 + lit * 20 + flare * 60) * k, '255, 195, 100', 0.22 + lit * 0.14 + flare * 0.3);
    ctx.save();
    ctx.translate(mid, this.floor);
    ctx.scale(k, k);
    ctx.lineJoin = ctx.lineCap = 'round';
    const path = (d, fill, stroke, width) => {
      const shape = new Path2D(d);
      if (fill) { ctx.fillStyle = fill; ctx.fill(shape); }
      if (stroke) { ctx.lineWidth = width; ctx.strokeStyle = stroke; ctx.stroke(shape); }
    };
    const glass = ctx.createRadialGradient(0, -80, 6, 0, -80, 62);
    if (lit) {
      glass.addColorStop(0, `rgba(255, 226, 150, ${0.25 + lit * 0.2 + flare * 0.15})`);
      glass.addColorStop(1, `rgba(200, 110, 40, ${0.3 + lit * 0.12})`);
    } else {
      glass.addColorStop(0, '#1c2746');
      glass.addColorStop(1, '#0b1124');
    }
    path('M -20 -134 C -44 -118 -44 -48 -22 -28 L 22 -28 C 44 -48 44 -118 20 -134 Z', glass, metal, 3.5);
    path('M -36 -97 Q 0 -90 36 -97 M -36 -63 Q 0 -56 36 -63', null, metal, 1.5);
    path('M -25 -126 C -36 -108 -36 -60 -25 -40', null, 'rgba(220, 240, 255, 0.28)', 3);
    path('M -28 -134 Q -26 -154 0 -156 Q 26 -154 28 -134 Z', '#2d3652', metal, 3);
    ctx.beginPath();
    ctx.arc(0, -164, 7, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.stroke();
    path('M -26 -28 L 26 -28 L 17 -18 L -17 -18 Z', '#2d3652', metal, 3);
    ctx.restore();
  },

  // The lantern's light going up the seam to the rune, and back down to part it.
  passing(ctx) {
    const t = this.t, mid = this.x + GATE_WIDTH / 2, rune = this.keystone();
    const ease = (v) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };
    const bead = (y, alpha) => {
      this.bloom(ctx, mid, y, 22, '255, 226, 150', alpha);
      ctx.fillStyle = `rgba(255, 253, 242, ${alpha})`;
      ctx.beginPath();
      ctx.arc(mid, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    };
    const thread = (from, to, alpha) => {
      ctx.strokeStyle = `rgba(255, 226, 150, ${alpha})`;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mid, from);
      ctx.lineTo(mid, to);
      ctx.stroke();
    };
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (t > 0.3 && t < 1.9) { // up
      const from = this.floor - 172 * this.scale(), y = from + (rune.y + 14 - from) * ease((t - 0.3) / 1.1);
      const fade = t > GATE_RUNE ? 1 - (t - GATE_RUNE) / 0.5 : 1;
      thread(from, y, 0.9 * fade);
      bead(y, fade);
    }
    if (t > GATE_RUNE && t < GATE_RUNE + 0.9) { // the rune wakes
      const p = (t - GATE_RUNE) / 0.9;
      this.bloom(ctx, rune.x, rune.y, 40 + 50 * p, '200, 170, 255', 1 - p);
      ctx.strokeStyle = `rgba(255, 244, 214, ${1 - p})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rune.x, rune.y, 20 + 60 * p, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (t > 1.6 && t < GATE_WAKE + 0.5) { // and down
      const y = rune.y + 18 + (this.floor - rune.y - 18) * ease((t - 1.6) / (GATE_WAKE - 1.6));
      const fade = t > GATE_WAKE ? 1 - (t - GATE_WAKE) / 0.5 : 1;
      thread(rune.y + 18, y, fade);
      bead(y, fade);
    }
    ctx.restore();
  },

  // The rune in the crown of the arch. Once taken, its seal stays in its place.
  rune(ctx, time, open) {
    const { x, y } = this.keystone();
    ctx.beginPath();
    ctx.arc(x, y, 19, 0, Math.PI * 2);
    ctx.fillStyle = '#1b2338';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#98a2bd';
    ctx.stroke();
    if (objects.doorOpened(level.index)) {
      this.seal(ctx, time);
      return;
    }
    const [, , , halo] = runeStone(level.index);
    const wake = Math.max(open, this.filled().length / 4);
    this.bloom(ctx, x, y, 38, halo, 0.4 + 0.3 * wake + 0.12 * Math.sin(time * 2.2));
    drawRune(ctx, x, y - 1, 15, level.index, { lit: 0.6 + 0.4 * wake });
  },

  // What a finished door keeps: the rune's carving alight, and a gold light for
  // each of the three fragments.
  seal(ctx, time) {
    const { x, y } = this.keystone();
    const [, body, shade, halo] = runeStone(level.index);
    const disc = (px, py, r, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    };
    const ring = (r, width, colour) => {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
    };
    ctx.save();
    ctx.globalAlpha *= this.state === 'opening' ? Math.max(0, Math.min(1, (this.t - GATE_RUNE) / 0.5)) : 1;
    this.bloom(ctx, x, y, 46, halo, 0.75 + 0.1 * Math.sin(time * 2.2));
    disc(x, y, 18, shade);
    disc(x, y, 14, '#2a2148');
    ring(18, 3, '#111a2e');
    ring(14.8, 1.5, body);
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const [width, colour] of [[4.5, `rgba(${halo}, 0.55)`], [2, '#fffaff']]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      for (const line of RUNE_GLYPHS[level.index % RUNE_GLYPHS.length]) {
        ctx.beginPath();
        line.forEach(([px, py], i) => ctx[i ? 'lineTo' : 'moveTo'](x + px * 9.5, y + py * 9.5));
        ctx.stroke();
      }
    }
    for (const [dx, dy] of [[-33, 3], [0, -27], [33, 3]]) {
      this.bloom(ctx, x + dx, y + dy, 12, '255, 214, 120', 0.85);
      disc(x + dx, y + dy, 5.5, '#111a2e');
      disc(x + dx, y + dy, 4, '#ffd97a');
      disc(x + dx - 1.2, y + dy - 1.3, 1.4, '#fffdf2');
    }
    ctx.restore();
  },

  // The three hollows in the lantern, round like a fragment.
  hollows(ctx, time) {
    const filled = this.filled(), size = GATE_HOLLOW;
    for (let i = 0; i < 3; i++) {
      const { x, y } = this.socket(i);
      const age = filled.includes(i) ? this.age(i) : null;
      const aimed = slotAim === i;
      if (age !== null) this.bloom(ctx, x, y, 26, '255, 214, 120', 0.85 * Math.min(1, age / GATE_FILL));

      // The hollow.
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      ctx.arc(0, 0, size, 0, Math.PI * 2);
      ctx.fillStyle = '#111a2e';
      ctx.fill();
      if (age !== null) { // liquid gold, rising to fill all of it
        const k = Math.min(1, age / GATE_FILL), top = size - k * size * 2.3;
        ctx.save();
        ctx.clip();
        const gold = ctx.createRadialGradient(-size * 0.35, -size * 0.4, size * 0.1, 0, 0, size * 1.25);
        gold.addColorStop(0, '#fffdf2'); // the colours of a fragment
        gold.addColorStop(0.45, '#ffd97a');
        gold.addColorStop(1, '#d99a35');
        ctx.fillStyle = gold;
        ctx.beginPath();
        ctx.moveTo(-size, size);
        for (let n = -size; n <= size; n += 3) ctx.lineTo(n, top + Math.sin(time * 6 + n * 0.5) * 2.5 * (1 - k));
        ctx.lineTo(size, size);
        ctx.fill();
        // The same currents and shine as in a fragment.
        const bead = (bx, by, radius, colour) => {
          ctx.fillStyle = colour;
          ctx.beginPath();
          ctx.arc(bx, by, radius, 0, Math.PI * 2);
          ctx.fill();
        };
        const at = time + i * 2.7;
        bead(Math.cos(at * 1.7) * size * 0.45, Math.sin(at * 1.7) * size * 0.45, size * 0.45, `rgba(255, 255, 230, ${0.55 * k})`);
        bead(-size * 0.35, -size * 0.42, size * 0.22, `rgba(255, 255, 255, ${0.95 * k})`);
        ctx.restore();
      }
      ctx.lineWidth = aimed ? 3 : 2;
      ctx.strokeStyle = aimed ? '#ffd97a' : age !== null ? '#fff2c4'
        : `rgba(180, 200, 245, ${0.6 + 0.3 * Math.sin(time * 3 + i * 2)})`;
      if (aimed) {
        ctx.shadowColor = '#ffd97a';
        ctx.shadowBlur = 12 * view.scale;
      }
      ctx.stroke();
      ctx.restore();

      if (age !== null && age < 0.45) { // it lands with a splash
        ctx.fillStyle = `rgba(255, 217, 122, ${1 - age / 0.45})`;
        for (let n = 0; n < 9; n++) {
          const a = (n / 9) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * (size + age * 55), y + Math.sin(a) * (size + age * 55) + age * age * 120, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  },

  // Over the hero: fragments on their way, the door's light coming to them, and
  // a veil of the same light.
  front(ctx, time) {
    for (const f of this.flights) {
      if (f.landed === null) drawDrop(ctx, f.body.x, f.body.y, 9, time, f.i);
    }
    if (this.state === 'open' && !this.quiet && this.openFor < GATE_LIGHT + 0.8) this.stream(ctx);
    this.rays(ctx, time + 7, 0.25);
  },

  // The light that comes out of the open door and settles on the hero.
  stream(ctx) {
    const fromX = this.x + GATE_WIDTH / 2, fromY = this.floor - this.height * 0.5;
    const toX = player.x + player.w / 2, toY = player.y + player.h / 2;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 34; i++) {
      const p = (this.openFor - i * 0.018) / (GATE_LIGHT * 0.75);
      if (p <= 0 || p >= 1) continue;
      const e = p * p * (3 - 2 * p), wave = Math.sin(p * Math.PI) * Math.sin(i * 2.4) * 38;
      ctx.fillStyle = 'rgba(255, 240, 200, 0.85)';
      ctx.beginPath();
      ctx.arc(fromX + (toX - fromX) * e, fromY + (toY - fromY) * e + wave, 2 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }
    // It gathers around the hero, and fades.
    const k = (this.openFor - GATE_LIGHT * 0.55) / (GATE_LIGHT * 0.45 + 0.8);
    if (k > 0 && k < 1) {
      const halo = ctx.createRadialGradient(toX, toY, 0, toX, toY, 60);
      halo.addColorStop(0, `rgba(255, 244, 210, ${0.8 * Math.sin(k * Math.PI)})`);
      halo.addColorStop(1, 'rgba(255, 227, 163, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(toX - 60, toY - 60, 120, 120);
    }
    ctx.restore();
  },
};
