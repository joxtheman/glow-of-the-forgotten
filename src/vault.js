// One sealed chest and its key to a chapter. Opening one upgrades that
// chapter's orb for good, and gives back one more piece of the story: the
// first widens the light, the second lets the Heavy Orb be thrown farther, and harder.
const VAULT_CHEST = { level: 0, x: 2320, y: 440 }; // at the foot of the first tower
const VAULT_KEY = { level: 3, x: 4800, y: 88 };    // at the very top of the last wind
// Chapter two's chest waits in Level 11; its key hangs at the top of the dome
// in Level 14.
const VAULT_CHEST_2 = { level: 10, x: 4200, y: 440 };
const VAULT_KEY_2 = { level: 13, x: 4580, y: -570 };
const VAULT_STORY_2 = '“Throw it farther,” said the small voice. “Some words are lying just out of your reach.”';
const VAULT_FORGET = 150; // how far the hero goes before the chest speaks again
const VAULT_LIGHT = 45; // how much farther a resting orb then shines
const VAULT_STORY = '“Make it shine farther,” said the small voice at your side, “so it can still find me when I hide.”';

// The orb's colours: cool until the chest is opened, then the gold of memories.
const ORB_TONES = {
  halo:  [[143, 227, 232], [255, 214, 130]],
  body:  [[191, 246, 246], [236, 196, 108]],
  rim:   [[95, 196, 200], [217, 154, 53]],
  shine: [[242, 255, 255], [252, 228, 160]],
  mote:  [[217, 251, 255], [255, 236, 190]],
};
function orbColour(part, alpha = 1) {
  const [cool, gold] = ORB_TONES[part], k = vault.brightened();
  return `rgba(${cool.map((c, i) => Math.round(c + (gold[i] - c) * k)).join(', ')}, ${alpha})`;
}

// { key: found, open: opened }, remembered in this browser.
const VAULT_SAVE = 'orbbound-vault';
let vaultSaved = {};
try { vaultSaved = JSON.parse(localStorage.getItem(VAULT_SAVE)) || {}; } catch {}

// For testing: either orb played as the ordinary or the upgraded one, whatever
// its chest says, from a button by the sound switch or the keys 1 and 2. null
// leaves it to the chest. Nothing of this is saved.
const testAs = { light: null, heavy: null };

// How far a resting orb's light reaches.
function lightRadius() {
  // Fouled, its light goes out with it.
  const full = config.lightRadius + (vault.opened() ? VAULT_LIGHT : 0);
  return full * (1 - 0.65 * orb.drain); // what trapped shades have left of it
}

const vault = {
  words: [],       // what there is to say just now
  saidAt: -Infinity,
  openedAt: -Infinity,
  beside: false,   // the hero has been told, and has not yet walked away
  rattledAt: -Infinity,

  opened() { return testAs.light ?? !!vaultSaved.open; },
  found() { return !!vaultSaved.key; },
  heavyOpened() { return testAs.heavy ?? !!vaultSaved.heavyOpen; },
  heavyFound() { return !!vaultSaved.heavyKey; },

  // The two of them: where each lies, what it is saved as, what it says.
  all: [
    { chest: VAULT_CHEST, key: VAULT_KEY, has: 'key', is: 'open', found: 'A small key. A sealed chest waits on the first road.',
      story: VAULT_STORY, gain: 'Your light now reaches farther, and lingers.' },
    { chest: VAULT_CHEST_2, key: VAULT_KEY_2, has: 'heavyKey', is: 'heavyOpen', found: 'A small key. A sealed chest waits among the sunken stacks.',
      story: VAULT_STORY_2, gain: 'Your Heavy Orb now flies farther and breaks through every floor.' },
  ],

  here(what) {
    return level.testRoom ? undefined : this.all.find((v) => v[what].level === level.index && v[what].x !== undefined);
  },

  // How far the orb's heart has brightened since the chest, from 0 to 1.
  brightened() {
    return this.opened() ? Math.max(0, Math.min(1, (clock - this.openedAt - 0.5) / 1)) : 0;
  },

  // The moment of the upgrade: gold spreading from the orb as far as it now shines.
  wave(ctx, x, y) {
    const k = (clock - this.openedAt) / 1.5;
    if (!(k >= 0 && k < 1)) return;
    const radius = 8 + (lightRadius() - 8) * (1 - (1 - k) * (1 - k));
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 217, 122, ${0.9 * (1 - k)})`;
    ctx.lineWidth = 2 + 6 * (1 - k);
    ctx.stroke();
    ctx.restore();
  },

  load() {
    this.saidAt = this.openedAt = this.rattledAt = -Infinity;
    this.beside = false;
  },

  keep() {
    try { localStorage.setItem(VAULT_SAVE, JSON.stringify(vaultSaved)); } catch {}
  },

  // For testing: the chest is sealed again and its key lost.
  forget() {
    vaultSaved = {};
    testAs.light = testAs.heavy = null;
    this.keep();
    this.load();
  },

  // For testing: both keys taken and both chests open, their upgrades with them.
  // With `before`, only what a hero arriving at that level could have found.
  unlock(before) {
    for (const v of this.all) {
      if (before === undefined || (v.key.x !== undefined && v.key.level < before)) vaultSaved[v.has] = vaultSaved[v.is] = true;
    }
    this.keep();
    this.load();
  },

  // For testing, chapter by chapter (n from 0): 'none', the 'key' alone with
  // its chest still locked, or 'open' with the upgrade that comes of it.
  state(n) {
    const v = this.all[n];
    return vaultSaved[v.is] ? 'open' : vaultSaved[v.has] ? 'key' : 'none';
  },
  set(n, state) {
    const v = this.all[n];
    vaultSaved[v.has] = state !== 'none';
    vaultSaved[v.is] = state === 'open';
    testAs.light = testAs.heavy = null;
    this.keep();
    this.load();
  },

  // Words still on screen are left to fade: they never start over.
  say(...words) {
    if (words.join() === this.words.join() && clock - this.saidAt < MESSAGE_SECONDS) return;
    this.words = words;
    this.saidAt = clock;
  },

  update() {
    orbSwitches.draw();
    const touching = (x, y, w, h) => playerOverlaps([x - w / 2 - 7, y - h, w + 14, h + 16]);
    const lies = this.here('key');
    if (lies && !vaultSaved[lies.has] && touching(lies.key.x, lies.key.y + 18, 36, 36)) {
      vaultSaved[lies.has] = true;
      this.keep();
      haul.fly('key', lies.key.x, lies.key.y);
      this.say(lies.found);
    }
    const v = this.here('chest');
    if (!v) return;
    const { x, y } = v.chest;
    const at = touching(x, y, 44, 30);
    if (at && !vaultSaved[v.is]) {
      if (vaultSaved[v.has]) {
        vaultSaved[v.is] = true;
        this.keep();
        this.openedAt = clock;
        haul.opened();
        sound.play('memory');
        this.say(v.story, v.gain);
      } else if (!this.beside) {
        this.beside = true;
        this.rattledAt = clock;
        sound.play('rattle');
        this.say('Sealed. Its key lies somewhere farther on.');
      }
    }
    // Only a real step away, not a shuffle beside it, has it answer again.
    const away = Math.hypot(player.x + player.w / 2 - x, player.y + player.h - y);
    if (away > VAULT_FORGET) this.beside = false;
  },

  // ---------- Drawing ----------

  // In world coordinates.
  draw(ctx, time) {
    const v = this.here('chest');
    if (v) this.chest(ctx, time, v.chest, !!vaultSaved[v.is]);
    const lies = this.here('key');
    if (lies && !vaultSaved[lies.has]) {
      const { x } = lies.key;
      const y = lies.key.y + Math.sin(time * 2.4) * 4;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 30);
      glow.addColorStop(0, 'rgba(255, 214, 130, 0.65)');
      glow.addColorStop(1, 'rgba(255, 214, 130, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 30, y - 30, 60, 60);
      this.key(ctx, x, y, 1);
    }
  },

  // A small gold key, lying flat, centred on x, y.
  key(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.lineJoin = ctx.lineCap = 'round';
    for (const [width, colour] of [[7, '#111a2e'], [3.5, '#ffd97a']]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.beginPath();
      ctx.arc(-7, 0, 5.5, 0, Math.PI * 2);
      ctx.moveTo(-1.5, 0);
      ctx.lineTo(12, 0);
      ctx.moveTo(7, 0);
      ctx.lineTo(7, 6);
      ctx.moveTo(12, 0);
      ctx.lineTo(12, 6);
      ctx.stroke();
    }
    ctx.restore();
  },

  // An old oak chest bound in iron, shut with a brass padlock.
  chest(ctx, time, { x, y }, open) {
    const swing = open ? Math.min(1, (clock - this.openedAt) / 0.6) : 0;
    const shake = Math.max(0, 1 - (clock - this.rattledAt) / 0.55); // tried, and held
    const ink = '#111a2e';
    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = ctx.lineCap = 'round';
    const shape = (fill, draw, width = 2) => {
      ctx.beginPath();
      draw();
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (width) {
        ctx.lineWidth = width;
        ctx.strokeStyle = ink;
        ctx.stroke();
      }
    };
    const rivet = (rx, ry) => shape('#d8c08a', () => ctx.arc(rx, ry, 1.3, 0, Math.PI * 2), 0);

    ctx.fillStyle = 'rgba(8, 10, 22, 0.4)'; // its shadow on the ground
    ctx.beginPath();
    ctx.ellipse(0, 0, 31, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    if (open) { // light standing up out of it
      const light = ctx.createLinearGradient(0, -92, 0, -20);
      light.addColorStop(0, 'rgba(255, 227, 163, 0)');
      light.addColorStop(1, `rgba(255, 227, 163, ${(0.55 + 0.1 * Math.sin(time * 2)) * swing})`);
      ctx.fillStyle = light;
      ctx.fillRect(-21, -92, 42, 72);
    }

    // The body: planks between two iron straps.
    const wood = ctx.createLinearGradient(0, -21, 0, 0);
    wood.addColorStop(0, '#8b5a36');
    wood.addColorStop(1, '#4e3020');
    shape(wood, () => ctx.roundRect(-25, -21, 50, 21, 3));
    ctx.strokeStyle = 'rgba(30, 16, 10, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const at of [-14, -7]) {
      ctx.moveTo(-23, at);
      ctx.lineTo(23, at);
    }
    ctx.stroke();
    for (const at of [-19, 13]) {
      shape('#59607a', () => ctx.rect(at, -21, 6, 21), 1.5);
      rivet(at + 3, -16);
      rivet(at + 3, -5);
    }

    // The arched lid, hinged at the back; it swings up as it opens.
    ctx.save();
    ctx.translate(-25, -21);
    ctx.rotate(-swing * 1.85);
    const top = ctx.createLinearGradient(0, -16, 0, 0);
    top.addColorStop(0, '#a87048');
    top.addColorStop(1, '#6b4128');
    const dome = () => {
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(0, -20, 50, -20, 50, 0);
    };
    shape(top, dome);
    ctx.save();
    ctx.beginPath();
    dome();
    ctx.clip();
    for (const at of [6, 38]) {
      shape('#6a728e', () => ctx.rect(at, -18, 6, 18), 1.5);
      rivet(at + 3, -9);
    }
    ctx.restore();
    shape('#c99a4e', () => ctx.rect(0, -3, 50, 4), 1.5); // the brass lip
    ctx.restore();

    if (!open) {
      // The hasp, and the padlock hanging from it.
      shape('#c99a4e', () => ctx.roundRect(-5, -24, 10, 9, 2), 1.5);
      ctx.save();
      ctx.translate(0, -17);
      ctx.rotate(Math.sin(clock * 42) * 0.38 * shake);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 4, 4, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = '#c8ccd8';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      const brass = ctx.createLinearGradient(-6, 3, 6, 14);
      brass.addColorStop(0, '#ffe3a3');
      brass.addColorStop(1, '#a8752c');
      shape(brass, () => ctx.roundRect(-6.5, 4, 13, 11, 3), 1.5);
      shape(ink, () => ctx.arc(0, 8.5, 1.8, 0, Math.PI * 2), 0); // the keyhole
      shape(ink, () => ctx.rect(-0.9, 9, 1.8, 3.5), 0);
      ctx.restore();
    }
    ctx.restore();
  },
};

// The two switches, there once the test tools' password has been given, and
// gone again when the page is loaded afresh, as the tools themselves are.
const orbSwitches = {
  on: false,
  buttons: {},

  allow() {
    this.on = true;
    this.draw();
  },

  // The light orb always has a choice; the heavy one where it is carried.
  has(which) {
    if (!this.on) return false;
    return which === 'light' || !!(level.heavy || level.testRoom);
  },

  flip(which) {
    if (!this.has(which)) return;
    testAs[which] = !(which === 'light' ? vault.opened() : vault.heavyOpened());
    vault.openedAt = -Infinity; // no ceremony for it: the gold is simply there
    this.draw();
  },

  draw() {
    for (const [which, button] of Object.entries(this.buttons)) {
      button.hidden = !this.has(which);
      button.classList.toggle('plain', !(which === 'light' ? vault.opened() : vault.heavyOpened()));
    }
  },
};
try { localStorage.removeItem('orbbound-testing'); } catch {} // it used to be kept
for (const which of ['light', 'heavy']) {
  const button = orbSwitches.buttons[which] = document.getElementById('test-' + which);
  button.addEventListener('click', () => {
    button.blur();
    orbSwitches.flip(which);
  });
}
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !document.getElementById('menu').hidden) return;
  if (e.code === 'Digit1') orbSwitches.flip('light');
  if (e.code === 'Digit2') orbSwitches.flip('heavy');
});
