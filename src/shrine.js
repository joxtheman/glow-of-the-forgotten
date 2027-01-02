// Memory shrines. The orb is drawn up into one, its memory is told, and the orb
// keeps one new power for good (powers.js). It stands on the road: walking up
// with the orb in hand is enough, or it can be thrown in.
const SHRINES = [
  { level: 2, x: 470, y: 440, power: 'gather', title: 'Gathering Light',
    story: 'Once, nothing you lost stayed lost. Your light remembers how to bring it home.' },
  { level: 4, x: 5360, y: 760, power: 'lasting', title: 'Lasting Light',
    story: '“Make it shine farther,” said the small voice at your side, “so it can still find me when I hide.”' },
  { level: 6, x: 4750, y: 440, power: 'warm', title: 'Warm Light',
    story: 'One winter you cupped your hands about it, and it has not been cold since.' },
  { level: 11, x: 2120, y: 440, power: 'longArm', title: 'Comet',
    story: '“Throw it farther,” said the small voice. “Some words are lying just out of your reach.”' },
  { level: 13, x: 4580, y: -540, power: 'weight', title: 'Meteor',
    story: 'Grief is heavy, and so is love. Let it fall, and nothing that shuts you out will hold.' },
  { level: 15, x: 4230, y: 100, power: 'shield', title: 'Shield Light',
    story: 'You held your lamp between the little ones and anything sharp.' },
  { level: 18, x: 1040, y: 440, power: 'banish', title: 'Naming Light',
    story: 'You said each name at the door, every morning.' },
];
const SHRINE_BOWL = 118;  // how high over its foot the orb hangs
const SHRINE_DRAW = 1.5;  // seconds it takes to take the orb up

const shrine = {
  drawing: null, // { from: { x, y }, since } while the orb is rising into it
  returnAt: null,

  here() {
    return level.testRoom || level.relic ? undefined : SHRINES.find((s) => s.level === level.index);
  },

  // Where the orb hangs in it.
  bowl(s) { return { x: s.x, y: s.y - SHRINE_BOWL }; },

  taken(s) { return vault.hasShrine(s.power); },

  // Which orb it wakes.
  ember(s) { return POWERS[s.power] === 'heavy'; },
  body(s) { return this.ember(s) ? heavy : orb; },

  load() { this.returnAt = this.drawing = null; },

  update() {
    const s = this.here();
    if (!s) return;
    if (player.dead) { this.drawing = null; return; }
    const { x, y } = this.bowl(s);
    const body = this.body(s);
    // A light orb comes to rest in the bowl; an ember one only passes through.
    const inBowl = body.state !== 'held' && body.state !== 'broken' &&
      (this.ember(s) || body.state === 'resting') && Math.hypot(body.x - x, body.y - y) < (this.ember(s) ? 44 : 30);
    if (this.returnAt !== null && clock > this.returnAt) {
      this.returnAt = null;
      if (body.state === 'resting') body.recall();
    }
    if (this.drawing) return this.rise(s, x, y);
    if (this.taken(s)) return;
    const walkedUp = body.state === 'held' && (this.ember(s) ? !!level.heavy : !orbs.lost) && playerOverlaps([s.x - 44, s.y - 220, 88, 220]);
    if (!inBowl && !walkedUp) return;
    this.drawing = { from: walkedUp ? orb.hand() : { x: body.x, y: body.y }, since: clock };
    sound.play('slot3');
  },

  // The orb leaves the hand and circles up into the ring.
  rise(s, x, y) {
    const k = Math.min(1, (clock - this.drawing.since) / SHRINE_DRAW);
    const e = k * k * (3 - 2 * k), swing = Math.sin(Math.PI * k) * 34, { from } = this.drawing;
    Object.assign(this.body(s), {
      state: 'resting', r: ORB_REST_RADIUS, vx: 0, vy: 0, goal: null, arrivedAt: clock, landedAt: -Infinity,
      x: from.x + (x - from.x) * e + Math.sin(k * Math.PI * 4) * swing,
      y: from.y + (y - from.y) * e,
    });
    if (k < 1) return;
    this.drawing = null;
    vault.grant(s.power);
    awakening.open(s.power, s.story, () => {
      vault.openedAt = clock; // the gold spreads once the world moves again
      this.returnAt = clock + 1.4;
    });
  },

  draw(c, time) {
    const s = this.here();
    if (!s) return;
    const lit = this.taken(s) && !this.drawing;
    const core = this.bowl(s);
    const near = Math.max(0, Math.min(1, 1.4 - Math.abs(player.x - s.x) / 300));
    const busy = this.drawing ? (clock - this.drawing.since) / SHRINE_DRAW : 0;
    const tone = lit ? '255, 214, 130' : this.ember(s) ? '255, 140, 72' : '130, 215, 255';
    const pulse = 0.5 + 0.5 * Math.sin(time * 2);
    const spin = time * 0.35 + busy * busy * 6;
    const g = s.y;
    c.save();

    // The world dims about it, so that it is the light of the place.
    c.fillStyle = `rgba(3, 8, 22, ${(lit ? 0.2 : 0.45) * near + 0.2 * busy})`;
    c.fillRect(cameraX() - 80, -900, view.width + 160, 1800);

    // A shaft of light from far above.
    const beam = c.createLinearGradient(s.x - 70, 0, s.x + 70, 0);
    beam.addColorStop(0, `rgba(${tone}, 0)`);
    beam.addColorStop(0.5, `rgba(${tone}, ${(lit ? 0.1 : 0.2) + busy * 0.3 + pulse * 0.04})`);
    beam.addColorStop(1, `rgba(${tone}, 0)`);
    c.fillStyle = beam;
    c.fillRect(s.x - 70, -600, 140, g + 600);
    glowAt(c, core.x, core.y, 150 + pulse * 12 + busy * 80, tone, (lit ? 0.3 : 0.5) + busy * 0.3);

    // Three steps of old stone.
    c.strokeStyle = '#0d1426';
    c.lineWidth = 2;
    for (const [half, height, fill] of [[82, 9, '#33505c'], [62, 18, '#406470'], [42, 27, '#4e7782']]) {
      c.fillStyle = fill;
      c.beginPath();
      c.roundRect(s.x - half, g - height, half * 2, 9, 3);
      c.fill();
      c.stroke();
      c.fillStyle = `rgba(${tone}, ${0.35 + pulse * 0.25})`;
      c.fillRect(s.x - half + 6, g - height + 1, half * 2 - 12, 1.5);
    }

    // Two great horns of carved stone, reaching round the light.
    for (const side of [-1, 1]) {
      c.fillStyle = '#5d7f8c';
      c.strokeStyle = '#0d1426';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(s.x + side * 26, g - 27);
      c.bezierCurveTo(s.x + side * 100, g - 50, s.x + side * 104, g - 160, s.x + side * 34, g - 204);
      c.bezierCurveTo(s.x + side * 72, g - 150, s.x + side * 70, g - 74, s.x + side * 10, g - 27);
      c.closePath();
      c.fill();
      c.stroke();
      c.strokeStyle = `rgba(${tone}, ${0.45 + pulse * 0.35 + busy})`;
      c.lineWidth = 2.5;
      c.lineCap = 'round';
      c.beginPath(); // the vein of light in it
      c.moveTo(s.x + side * 30, g - 36);
      c.bezierCurveTo(s.x + side * 84, g - 62, s.x + side * 86, g - 148, s.x + side * 42, g - 192);
      c.stroke();
      c.lineWidth = 1.5;
      for (const [dx, dy] of [[70, 70], [78, 112], [66, 152]]) {
        c.beginPath();
        c.moveTo(s.x + side * (dx - 6), g - dy - 6);
        c.lineTo(s.x + side * dx, g - dy);
        c.lineTo(s.x + side * (dx - 7), g - dy + 5);
        c.stroke();
      }
    }

    // Rune stones circling the light.
    for (let n = 0; n < 7; n++) {
      const a = spin + (n / 7) * Math.PI * 2;
      const rx = core.x + Math.cos(a) * (54 - busy * 16), ry = core.y + Math.sin(a) * (54 - busy * 16) + Math.sin(time * 2 + n) * 3;
      c.save();
      c.translate(rx, ry);
      c.rotate(a + Math.PI / 2);
      c.fillStyle = '#2a4050';
      c.strokeStyle = `rgba(${tone}, 0.95)`;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(0, -9);
      c.lineTo(6, -3);
      c.lineTo(5, 8);
      c.lineTo(-5, 8);
      c.lineTo(-6, -3);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(0, -4);
      c.lineTo(n % 2 ? 3 : -3, 1);
      c.lineTo(0, 5);
      c.stroke();
      c.restore();
    }

    // The drop of light at its heart, until the orb has taken it.
    if (!lit) {
      const r = 9 + pulse * 2 + busy * 6, bob = Math.sin(time * 1.7) * 3;
      glowAt(c, core.x, core.y + bob, r * 3, '210, 245, 255', 0.9);
      c.fillStyle = '#f4feff';
      c.beginPath();
      c.moveTo(core.x, core.y + bob - r * 1.7);
      c.bezierCurveTo(core.x + r * 1.3, core.y + bob - r * 0.2, core.x + r, core.y + bob + r, core.x, core.y + bob + r);
      c.bezierCurveTo(core.x - r, core.y + bob + r, core.x - r * 1.3, core.y + bob - r * 0.2, core.x, core.y + bob - r * 1.7);
      c.fill();
    }

    // Crystal flowers about its foot, which open as the hero comes.
    for (const [dx, tall] of [[-132, 16], [-112, 26], [-96, 12], [98, 22], [116, 13], [138, 19]]) {
      const x = s.x + dx, high = tall * (0.55 + near * 0.55);
      c.strokeStyle = '#3f6a66';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x, g);
      c.quadraticCurveTo(x + Math.sin(time + dx) * 4, g - high * 0.6, x + Math.sin(time * 1.2 + dx) * 3, g - high);
      c.stroke();
      const fx = x + Math.sin(time * 1.2 + dx) * 3;
      glowAt(c, fx, g - high, 10, tone, 0.35 + near * 0.45);
      c.fillStyle = `rgba(${tone}, 0.95)`;
      c.beginPath();
      c.moveTo(fx, g - high - 6);
      c.lineTo(fx + 3.5, g - high);
      c.lineTo(fx, g - high + 3);
      c.lineTo(fx - 3.5, g - high);
      c.fill();
    }

    for (let n = 0; n < 34; n++) { // motes rising all about
      const k = (time * (0.16 + (n % 4) * 0.03) + n * 0.137) % 1;
      c.fillStyle = `rgba(${tone}, ${Math.sin(k * Math.PI) * 0.9})`;
      c.beginPath();
      c.arc(s.x + Math.sin(n * 9.1 + time * 0.8) * (20 + (n % 7) * 18), g - k * 240, 0.8 + (n % 3) * 0.7, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  },
};
