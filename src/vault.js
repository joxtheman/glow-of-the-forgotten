// A sealed chest early in the road, and its key much farther on. Opening it
// widens the orb's light for good, and gives back one more piece of the story.
const VAULT_CHEST = { level: 0, x: 2320, y: 440 }; // at the foot of the first tower
const VAULT_KEY = { level: 3, x: 4800, y: 88 };    // at the very top of the last wind
const VAULT_LIGHT = 45; // how much farther a resting orb then shines
const VAULT_STORY = '“Make it shine farther,” said the small voice at your side, “so it can still find me when I hide.”';

// { key: found, open: opened }, remembered in this browser.
const VAULT_SAVE = 'orbbound-vault';
let vaultSaved = {};
try { vaultSaved = JSON.parse(localStorage.getItem(VAULT_SAVE)) || {}; } catch {}

// How far a resting orb's light reaches.
function lightRadius() {
  return config.lightRadius + (vault.opened() ? VAULT_LIGHT : 0);
}

const vault = {
  words: [],       // what there is to say just now
  saidAt: -Infinity,
  openedAt: -Infinity,
  beside: false,   // the hero is at the chest, and has been told

  opened() { return !!vaultSaved.open; },
  found() { return !!vaultSaved.key; },

  load() {
    this.saidAt = this.openedAt = -Infinity;
    this.beside = false;
  },

  keep() {
    try { localStorage.setItem(VAULT_SAVE, JSON.stringify(vaultSaved)); } catch {}
  },

  // For testing: the chest is sealed again and its key lost.
  forget() {
    vaultSaved = {};
    this.keep();
    this.load();
  },

  say(...words) {
    this.words = words;
    this.saidAt = clock;
  },

  update() {
    const touching = (x, y, w, h) => playerOverlaps([x - w / 2 - 7, y - h, w + 14, h + 16]);
    if (level.index === VAULT_KEY.level && !vaultSaved.key && touching(VAULT_KEY.x, VAULT_KEY.y + 18, 36, 36)) {
      vaultSaved.key = true;
      this.keep();
      haul.fly('key', VAULT_KEY.x, VAULT_KEY.y);
      this.say('A small key. A sealed chest waits on the first road.');
    }
    if (level.index !== VAULT_CHEST.level) return;
    const at = touching(VAULT_CHEST.x, VAULT_CHEST.y, 44, 30);
    if (at && !vaultSaved.open) {
      if (vaultSaved.key) {
        vaultSaved.open = true;
        this.keep();
        this.openedAt = clock;
        haul.opened();
        sound.play('memory');
        this.say(VAULT_STORY, 'Your light now reaches farther.');
      } else if (!this.beside) {
        sound.play('locked');
        this.say('Sealed. Its key lies somewhere farther on.');
      }
    }
    this.beside = at;
  },

  // ---------- Drawing ----------

  // In world coordinates.
  draw(ctx, time) {
    if (level.index === VAULT_CHEST.level) this.chest(ctx, time);
    if (level.index === VAULT_KEY.level && !vaultSaved.key) {
      const y = VAULT_KEY.y + Math.sin(time * 2.4) * 4;
      const glow = ctx.createRadialGradient(VAULT_KEY.x, y, 0, VAULT_KEY.x, y, 30);
      glow.addColorStop(0, 'rgba(255, 214, 130, 0.65)');
      glow.addColorStop(1, 'rgba(255, 214, 130, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(VAULT_KEY.x - 30, y - 30, 60, 60);
      this.key(ctx, VAULT_KEY.x, y, 1);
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

  chest(ctx, time) {
    const { x, y } = VAULT_CHEST;
    const open = !!vaultSaved.open;
    const swing = open ? Math.min(1, (clock - this.openedAt) / 0.6) : 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#111a2e';
    ctx.lineWidth = 2;
    const box = (top, height, colour) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.rect(-22, top, 44, height);
      ctx.fill();
      ctx.stroke();
    };
    if (open) { // light standing up out of it
      const light = ctx.createLinearGradient(0, -90, 0, -18);
      light.addColorStop(0, 'rgba(255, 227, 163, 0)');
      light.addColorStop(1, `rgba(255, 227, 163, ${(0.5 + 0.1 * Math.sin(time * 2)) * swing})`);
      ctx.fillStyle = light;
      ctx.fillRect(-18, -90, 36, 72);
    }
    box(-18, 18, '#5a4038');
    // The lid lifts and tips back as it opens.
    ctx.save();
    ctx.translate(-22, -18);
    ctx.rotate(-swing * 1.9);
    ctx.fillStyle = '#6a4a3c';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(2, -13, 22, -13);
    ctx.quadraticCurveTo(42, -13, 44, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#c99a6e'; // bands
    for (const at of [-17, 13]) ctx.fillRect(at, -17, 4, 16);
    if (!open) { // the seal
      const beat = 0.6 + 0.4 * Math.sin(time * 2.6);
      ctx.shadowColor = '#8fe3e8';
      ctx.shadowBlur = 10 * beat * view.scale;
      ctx.fillStyle = `rgba(143, 227, 232, ${0.6 + 0.4 * beat})`;
      ctx.beginPath();
      ctx.arc(0, -17, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  },
};
