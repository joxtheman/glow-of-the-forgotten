// What the orbs have learned. A memory shrine (shrine.js) gives one power for
// good; this keeps which, and how the light orb turns gold with them.
const VAULT_LIGHT = 45; // how much farther a resting orb then shines

// The orb's colours: cool at first, pale gold with the first power it learns,
// and a deeper gold with each one after.
const ORB_TONES = {
  halo:  [[143, 227, 232], [250, 232, 170], [240, 170, 28]],
  body:  [[191, 246, 246], [250, 232, 170], [240, 170, 28]],
  rim:   [[95, 196, 200], [226, 196, 120], [196, 128, 16]],
  shine: [[242, 255, 255], [255, 250, 226], [255, 226, 128]],
  mote:  [[217, 251, 255], [255, 244, 205], [255, 214, 120]],
};
// On the way from cool to gold it passes through a warm white: mixed straight,
// the two make green.
const ORB_IVORY = [252, 247, 232];
const FIRST_GOLD = 1 / 5; // how gold one power of the light orb's five makes it
function orbColour(part, alpha = 1) {
  const [cool, pale, deep] = ORB_TONES[part], k = vault.brightened();
  const mid = part === 'rim' ? [214, 208, 190] : ORB_IVORY;
  const first = k / FIRST_GOLD;
  const [from, to, f] = first < 0.5 ? [cool, mid, first * 2] : first < 1 ? [mid, pale, first * 2 - 1]
    : [pale, deep, (k - FIRST_GOLD) / (1 - FIRST_GOLD)];
  return `rgba(${from.map((c, i) => Math.round(c + (to[i] - c) * f)).join(', ')}, ${alpha})`;
}

// { shrines: [powers], moved }, remembered in this browser.
const VAULT_SAVE = 'orbbound-vault';
let vaultSaved = {};
try { vaultSaved = JSON.parse(localStorage.getItem(VAULT_SAVE)) || {}; } catch {}

// For testing: either orb played with none of its powers or all of them,
// whatever its shrines have given, from a button by the sound switch or the keys
// 1 and 2. null leaves it to the shrines. Nothing of this is saved.
const testAs = { light: null, heavy: null };

// The powers one by one, and which orb each belongs to.
const POWERS = {
  gather: 'light',   // brings fragments home
  lasting: 'light',  // shines wider, and lit stairs stay
  warm: 'light',     // fire and ice cannot harm it
  shield: 'light',   // shells, hides, horns, lifts and blades stop at it
  banish: 'light',   // destroys shades
  longArm: 'heavy',  // thrown farther
  weight: 'heavy',   // breaks every floor in its way, and armour
};
// For testing single powers: true or false over everything else. Not saved.
const testPower = {};

// How far a resting orb's light reaches.
function lightRadius() {
  // Fouled, its light goes out with it.
  const full = config.lightRadius + (vault.has('lasting') ? VAULT_LIGHT : 0);
  return full * (1 - 0.65 * orb.drain); // what trapped shades have left of it
}

const vault = {
  openedAt: -Infinity,
  toneFrom: 0, // how gold the orb was before the latest gain

  // Whether each orb holds any power yet.
  opened() { return orbSwitches.powered('light'); },
  heavyOpened() { return orbSwitches.powered('heavy'); },

  has(power) {
    const whose = POWERS[power];
    if (!whose) return false; // named on the tree, not yet in the game
    return testPower[power] ?? testAs[whose] ?? this.hasShrine(power);
  },
  hasShrine(power) { return !!vaultSaved.shrines?.includes(power); },

  // A shrine gives one power for good.
  grant(power) {
    const before = this.brightened();
    vaultSaved.shrines = [...new Set([...(vaultSaved.shrines ?? []), power])];
    delete testPower[power];
    if (testAs[POWERS[power]] === false) testPower[power] = true; // played plain, it still arrives
    this.keep();
    this.toneFrom = before;
    this.openedAt = clock;
  },

  togglePower(power) {
    testPower[power] = !this.has(power);
    this.openedAt = -Infinity;
  },

  // For testing: every shrine unused again, and the light orb plain to try one.
  forgetShrines() {
    delete vaultSaved.shrines;
    for (const key in testPower) delete testPower[key];
    testAs.light = false;
    this.keep();
    this.load();
  },

  // How gold the light orb has grown, 0 to 1: a little with each power.
  brightened() {
    const lights = Object.keys(POWERS).filter((p) => POWERS[p] === 'light');
    const held = lights.filter((p) => this.has(p)).length;
    const gold = held / lights.length;
    const k = Math.max(0, Math.min(1, clock - this.openedAt - 0.5));
    return this.toneFrom + (gold - this.toneFrom) * k;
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
    this.openedAt = -Infinity;
    this.toneFrom = 0;
    this.move();
    shrine.load();
  },

  // A save from the days of keys and chests: what they gave is dropped, and the
  // shrines of the levels already passed are granted instead. Once only.
  move() {
    if (vaultSaved.moved) return;
    for (const old of ['key', 'open', 'heavyKey', 'heavyOpen']) delete vaultSaved[old];
    const passed = SHRINES.filter((s) => objects.doorOpened(s.level)).map((s) => s.power);
    vaultSaved.shrines = [...new Set([...(vaultSaved.shrines ?? []), ...passed])];
    vaultSaved.moved = true;
    this.keep();
  },

  keep() {
    try { localStorage.setItem(VAULT_SAVE, JSON.stringify(vaultSaved)); } catch {}
  },

  // For testing and starting over: every power forgotten.
  forget() {
    vaultSaved = { moved: true };
    testAs.light = testAs.heavy = null;
    for (const key in testPower) delete testPower[key];
    this.keep();
    this.load();
  },

  // For testing: every power as its shrine would give it. With `before`, only
  // those a hero arriving at that level would have found.
  unlock(before) {
    const passed = before === undefined ? Object.keys(POWERS)
      : SHRINES.filter((s) => s.level < before).map((s) => s.power);
    vaultSaved.shrines = [...new Set([...(vaultSaved.shrines ?? []), ...passed])];
    for (const key in testPower) delete testPower[key];
    testAs.light = testAs.heavy = null;
    this.keep();
    this.load();
  },

  update() {
    orbSwitches.draw();
    shrine.update();
  },

  // In world coordinates.
  draw(ctx, time) { shrine.draw(ctx, time); },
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
    testAs[which] = !this.powered(which);
    for (const power in testPower) if (POWERS[power] === which) delete testPower[power];
    vault.openedAt = -Infinity; // no ceremony for it: the gold is simply there
    this.draw();
  },

  // Whether that orb holds any power at all.
  powered(which) {
    return Object.keys(POWERS).some((p) => POWERS[p] === which && vault.has(p));
  },

  draw() {
    for (const [which, button] of Object.entries(this.buttons)) {
      button.hidden = !this.has(which);
      button.classList.toggle('plain', !this.powered(which));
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
