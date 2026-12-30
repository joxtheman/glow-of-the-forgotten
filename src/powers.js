// What the orbs can learn: each power's name and emblem, the Powers tree in the
// main menu, and the awakening told when a shrine gives one.
const POWER_INFO = {
  gather: { name: 'Gathering Light', what: 'Your light brings memory fragments home.', how: 'Throw it through a fragment, then call it back.' },
  lasting: { name: 'Lasting Light', what: 'Your light shines wider, and lit stairs stay two seconds longer.' },
  warm: { name: 'Warm Light', what: 'Fire and ice cannot harm your light, and it melts ice.' },
  shield: { name: 'Shield Light', what: 'Shells, hides and horns stop at your light.' },
  still: { name: 'Still Light', what: 'Your light stops lifts and swinging blades.' },
  banish: { name: 'Banishing Light', what: 'Shades that touch your light come apart into light.' },
  longArm: { name: 'Comet', what: 'The Ember Orb flies farther.' },
  weight: { name: 'Meteor', what: 'The Ember Orb breaks every cracked floor in its way.' },
  // Named but not yet in the game, this and the Memory Orb's.
  kindle: { name: 'Kindle', what: 'It burns through thick ice and old wood, and lights cold forges.', later: true },
  remember: { name: 'Remembrance', what: 'Where it rests, a ruined bridge or stair returns as it once was.' },
  echo: { name: 'Echo', what: 'It leaves a glowing ghost of itself, to light two places at once.' },
  homeward: { name: 'Homeward Step', what: 'Instead of calling the orb back, you fly to it.' },
  bloom: { name: 'Bloom', what: 'Where it lands, ancient vines grow for you to climb.' },
  dawn: { name: 'Dawn', what: 'All three orbs together bring back a whole lost place.' },
};

// The three orbs, a limb each on the tree (tree.js): its colour and what hangs
// on it. null is a power still asleep.
const BRANCHES = [
  { orb: 'The Light Orb', rgb: '120, 220, 255', powers: ['gather', 'lasting', 'warm', 'shield', 'still', 'banish'] },
  { orb: 'The Memory Orb', rgb: '184, 140, 255', powers: ['remember', 'echo', 'homeward', 'bloom', 'dawn'] },
  { orb: 'The Ember Orb', rgb: '255, 140, 72', powers: ['longArm', 'weight', 'kindle', null, null, null] },
];

// One emblem for each power, drawn around x, y at size s.
function drawPowerIcon(c, id, x, y, s, colour = '#fff') {
  c.save();
  c.translate(x, y);
  c.scale(s / 10, s / 10);
  c.strokeStyle = c.fillStyle = colour;
  c.lineWidth = 1.5;
  c.lineCap = c.lineJoin = 'round';
  const line = (...points) => {
    c.beginPath();
    points.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
    c.stroke();
  };
  const ring = (r, from = 0, to = Math.PI * 2, cx = 0, cy = 0) => {
    c.beginPath();
    c.arc(cx, cy, r, from, to);
    c.stroke();
  };
  const shard = (px, py, k) => {
    c.beginPath();
    c.moveTo(px, py - 3.4 * k);
    c.lineTo(px + 2.2 * k, py);
    c.lineTo(px, py + 3.4 * k);
    c.lineTo(px - 2.2 * k, py);
    c.closePath();
    c.fill();
  };
  if (id === 'gather') { // shards drawn in
    shard(0, 0, 1.1);
    for (let n = 0; n < 3; n++) {
      c.save();
      c.rotate(n * Math.PI * 2 / 3);
      line([0, -9], [0, -5]);
      line([-2, -7], [0, -5], [2, -7]);
      c.restore();
    }
  } else if (id === 'lasting') { // rings going out
    c.beginPath();
    c.arc(0, 0, 2.2, 0, Math.PI * 2);
    c.fill();
    ring(5.2);
    ring(8.6, -0.9, 0.9);
    ring(8.6, Math.PI - 0.9, Math.PI + 0.9);
  } else if (id === 'warm') { // a flame
    c.beginPath();
    c.moveTo(0, -9);
    c.bezierCurveTo(2, -4, 7, -2, 6, 3);
    c.bezierCurveTo(5, 10, -5, 10, -6, 3);
    c.bezierCurveTo(-6, -1, -3, -2, -3, -5);
    c.bezierCurveTo(-1, -3, 0, -5, 0, -9);
    c.stroke();
    c.beginPath();
    c.arc(0, 3.5, 2.4, 0, Math.PI * 2);
    c.fill();
  } else if (id === 'shield') {
    c.beginPath();
    c.moveTo(0, -8.5);
    c.lineTo(7, -5.5);
    c.quadraticCurveTo(7, 4.5, 0, 9);
    c.quadraticCurveTo(-7, 4.5, -7, -5.5);
    c.closePath();
    c.stroke();
    shard(0, -0.5, 1.1);
  } else if (id === 'still') { // a wheel, stopped
    ring(6);
    for (let n = 0; n < 8; n++) {
      const a = n * Math.PI / 4;
      line([Math.cos(a) * 6, Math.sin(a) * 6], [Math.cos(a) * 9, Math.sin(a) * 9]);
    }
    line([-2, -3], [-2, 3]);
    line([2, -3], [2, 3]);
  } else if (id === 'banish') { // a sun
    c.beginPath();
    c.arc(0, 0, 3.6, 0, Math.PI * 2);
    c.fill();
    for (let n = 0; n < 8; n++) {
      const a = n * Math.PI / 4, far = n % 2 ? 7.5 : 9.5;
      line([Math.cos(a) * 5.6, Math.sin(a) * 5.6], [Math.cos(a) * far, Math.sin(a) * far]);
    }
  } else if (id === 'longArm') { // a far throw
    c.setLineDash([1.5, 2.6]);
    c.beginPath();
    c.moveTo(-8, 6);
    c.quadraticCurveTo(-1, -12, 7, 1);
    c.stroke();
    c.setLineDash([]);
    line([3.5, 0], [7.2, 1.6], [8.2, -2.4]);
    c.beginPath();
    c.arc(-8, 6, 2.4, 0, Math.PI * 2);
    c.fill();
  } else if (id === 'weight') { // through the floor
    c.beginPath();
    c.arc(0, -4.5, 4, 0, Math.PI * 2);
    c.fill();
    line([-9, 3], [-3, 3], [-1, 5]);
    line([9, 3], [3, 3], [1, 6.5]);
    line([-7, 8], [-3, 8]);
    line([7, 8], [3, 8]);
  } else if (id === 'kindle') { // a brazier catching
    line([-8, 2], [8, 2], [4.5, 7], [-4.5, 7], [-8, 2]);
    line([-3, 7], [-5, 10]);
    line([3, 7], [5, 10]);
    c.beginPath();
    c.moveTo(0, -10);
    c.bezierCurveTo(1.5, -6, 6, -4, 4.5, -0.5);
    c.bezierCurveTo(3, 1.5, -3, 1.5, -4.5, -0.5);
    c.bezierCurveTo(-5, -4, -2, -4, -2, -7);
    c.bezierCurveTo(-0.5, -5.5, 0, -7, 0, -10);
    c.fill();
  } else if (id === 'remember') { // a broken arch, mending
    line([-9, 8], [-9, 0]);
    line([9, 8], [9, 0]);
    ring(9, Math.PI, Math.PI * 1.35);
    ring(9, Math.PI * 1.65, Math.PI * 2);
    shard(0, -8, 1);
  } else if (id === 'echo') { // the orb and its ghosts
    c.beginPath();
    c.arc(-4.5, 0, 4, 0, Math.PI * 2);
    c.fill();
    ring(4, -1.3, 1.3, 0.5, 0);
    ring(4, -1, 1, 5, 0);
  } else if (id === 'homeward') { // a leap to the light
    c.beginPath();
    c.arc(5.5, -4.5, 3.2, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(-8, 8);
    c.quadraticCurveTo(-7, -5, 0, -5);
    c.stroke();
    line([-3.5, -8], [0.2, -5], [-3, -1.8]);
  } else if (id === 'bloom') { // a vine in flower
    c.beginPath();
    c.moveTo(0, 9);
    c.bezierCurveTo(-5, 4, 5, 1, 0, -3);
    c.stroke();
    for (const side of [-1, 1]) {
      c.beginPath();
      c.ellipse(side * 4.5, 3 - side * 2, 3.4, 1.5, side * -0.6, 0, Math.PI * 2);
      c.fill();
    }
    for (let n = 0; n < 5; n++) {
      const a = n * Math.PI * 0.4 - Math.PI / 2;
      c.beginPath();
      c.arc(Math.cos(a) * 2.8, -5.5 + Math.sin(a) * 2.8, 1.5, 0, Math.PI * 2);
      c.fill();
    }
  } else if (id === 'dawn') { // the sun coming up
    line([-9, 4], [9, 4]);
    ring(4.5, Math.PI, Math.PI * 2, 0, 4);
    for (let n = 1; n < 6; n++) {
      const a = Math.PI + n * Math.PI / 6;
      line([Math.cos(a) * 6.5, 4 + Math.sin(a) * 6.5], [Math.cos(a) * 9.5, 4 + Math.sin(a) * 9.5]);
    }
    line([-5, 8], [5, 8]);
  } else { // asleep
    ring(3.2, Math.PI, 0, 0, -2);
    c.beginPath();
    c.rect(-4.6, -2, 9.2, 8);
    c.stroke();
  }
  c.restore();
}

function glowAt(c, x, y, r, rgb, alpha) {
  const glow = c.createRadialGradient(x, y, 0, x, y, r);
  glow.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  glow.addColorStop(1, `rgba(${rgb}, 0)`);
  c.fillStyle = glow;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

// Sizes a canvas to the room the page gives it, sharp on any screen.
function fitCanvas(canvas) {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  const c = canvas.getContext('2d');
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.clearRect(0, 0, w, h);
  return { c, w, h };
}

// A shrine gives a power: the world stands still while it is told.
const AWAKEN_BURST = 2.1;  // seconds of gathering before the light breaks
const AWAKEN_READY = 3.2;  // and before it can be dismissed

const awakening = {
  active: false,
  id: null,
  story: '',
  began: 0,
  frame: null,
  burst: false,
  done: null,

  open(id, story, done) {
    Object.assign(this, { active: true, id, story, done, began: performance.now(), burst: false });
    const info = POWER_INFO[id];
    const $ = (name) => document.getElementById(name);
    $('awaken-name').textContent = t(info.name);
    $('awaken-story').textContent = t(story);
    $('awaken-what').textContent = t(info.what);
    $('awaken-how').textContent = info.how ? t(info.how) : '';
    $('awaken').hidden = false;
    $('awaken').classList.remove('told', 'ready');
    input.clear();
    sound.mood('hush');
    sound.play('awaken');
    cancelAnimationFrame(this.frame);
    const draw = () => {
      if (!this.active) return;
      this.draw((performance.now() - this.began) / 1000);
      this.frame = requestAnimationFrame(draw);
    };
    this.frame = requestAnimationFrame(draw);
  },

  age() { return (performance.now() - this.began) / 1000; },

  close() {
    if (!this.active || this.age() < AWAKEN_READY) return;
    this.active = false;
    document.getElementById('awaken').hidden = true;
    input.clear();
    sound.mood(null);
    this.done?.();
  },

  draw(age) {
    const screen = document.getElementById('awaken');
    screen.classList.toggle('told', age > AWAKEN_BURST + 0.2);
    screen.classList.toggle('ready', age > AWAKEN_READY);
    const { c, w, h } = fitCanvas(document.getElementById('awaken-canvas'));
    const card = document.getElementById('awaken-card');
    // The light stands in whatever room the words leave it.
    const beside = card.offsetLeft > w * 0.3;
    const x = beside ? card.offsetLeft / 2 : w / 2;
    const y = beside ? h * 0.5 : card.offsetTop / 2;
    const size = Math.max(40, Math.min(beside ? card.offsetLeft * 0.26 : w * 0.2, (beside ? h : card.offsetTop) * 0.24));
    const dark = Math.min(1, age / 0.6);
    c.fillStyle = `rgba(4, 7, 22, ${0.94 * dark})`;
    c.fillRect(0, 0, w, h);
    const gather = Math.min(1, age / AWAKEN_BURST);
    const after = Math.max(0, age - AWAKEN_BURST);

    // Slow shafts of light wheeling behind it.
    c.save();
    c.translate(x, y);
    c.rotate(age * 0.12);
    for (let n = 0; n < 14; n++) {
      c.rotate(Math.PI * 2 / 14);
      const long = size * (2.2 + 1.6 * gather + 0.5 * Math.sin(age * 1.7 + n * 2));
      const ray = c.createLinearGradient(0, 0, 0, long);
      ray.addColorStop(0, `rgba(150, 215, 255, ${0.16 * gather})`);
      ray.addColorStop(1, 'rgba(150, 215, 255, 0)');
      c.fillStyle = ray;
      c.beginPath();
      c.moveTo(-size * 0.04, 0);
      c.lineTo(size * 0.04, 0);
      c.lineTo(size * (n % 2 ? 0.3 : 0.16), long);
      c.lineTo(-size * (n % 2 ? 0.3 : 0.16), long);
      c.fill();
    }
    c.restore();

    glowAt(c, x, y, size * 2.6, after ? '255, 214, 130' : '130, 200, 255', 0.5 * gather);

    // Sparks of memory spiralling in.
    for (let n = 0; n < 90; n++) {
      const phase = (age * (0.45 + (n % 5) * 0.05) + n * 0.0713) % 1;
      const far = size * (0.3 + 3.4 * (after ? phase : 1 - phase));
      const a = n * 2.39996 + phase * (after ? 0.6 : 3.2);
      c.fillStyle = after ? `rgba(255, 226, 160, ${(1 - phase) * 0.8})` : `rgba(180, 230, 255, ${phase * gather})`;
      c.beginPath();
      c.arc(x + Math.cos(a) * far, y + Math.sin(a) * far, 1 + (n % 3) * 0.6, 0, Math.PI * 2);
      c.fill();
    }

    // Rings of runes closing about the light.
    for (const [r, turn, marks, delay] of [[1.75, 0.35, 16, 0.2], [1.35, -0.55, 12, 0.7], [2.2, 0.18, 24, 1.2]]) {
      const k = Math.max(0, Math.min(1, (age - delay) / 0.8));
      if (!k) continue;
      c.save();
      c.translate(x, y);
      c.rotate(age * turn);
      const radius = size * r * (1.4 - 0.4 * k);
      c.strokeStyle = `rgba(${after ? '255, 222, 150' : '160, 220, 255'}, ${0.55 * k})`;
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(0, 0, radius, 0, Math.PI * 2);
      c.stroke();
      for (let n = 0; n < marks; n++) {
        c.rotate(Math.PI * 2 / marks);
        c.beginPath();
        c.moveTo(0, -radius - 3);
        c.lineTo((n % 3 - 1) * 5, -radius - 9 - (n % 2) * 4);
        c.lineTo(0, -radius - 15);
        c.stroke();
      }
      c.restore();
    }

    if (!after) { // the orb itself, swelling
      const r = size * (0.14 + 0.36 * gather * gather) * (1 + 0.06 * Math.sin(age * 14));
      glowAt(c, x, y, r * 3, '190, 235, 255', 0.9);
      glowAt(c, x, y, r, '255, 255, 255', 1);
    } else {
      if (!this.burst) {
        this.burst = true;
        sound.play('memory');
      }
      // The emblem of what was gained.
      const grow = Math.min(1, after / 0.55), pop = grow * (1 + 0.35 * Math.sin(Math.PI * grow));
      const r = size * 0.95 * pop;
      glowAt(c, x, y, r * 2, '255, 214, 130', 0.8);
      const fill = c.createRadialGradient(x, y - r * 0.5, 0, x, y, r);
      fill.addColorStop(0, '#7a5a1e');
      fill.addColorStop(1, '#14142c');
      c.fillStyle = fill;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
      c.lineWidth = 4;
      c.strokeStyle = '#ffe3a3';
      c.stroke();
      c.lineWidth = 1;
      c.beginPath();
      c.arc(x, y, r * 0.86, 0, Math.PI * 2);
      c.stroke();
      drawPowerIcon(c, this.id, x, y, r * 0.64, '#fff7df');
      for (const lag of [0, 0.18, 0.36]) { // the break of it, rolling out
        const k = (after - lag) / 1;
        if (k < 0 || k > 1) continue;
        c.strokeStyle = `rgba(255, 232, 170, ${(1 - k) * 0.9})`;
        c.lineWidth = 8 * (1 - k) + 1;
        c.beginPath();
        c.arc(x, y, size * (0.8 + 5 * k), 0, Math.PI * 2);
        c.stroke();
      }
      if (after < 0.35) {
        c.fillStyle = `rgba(255, 250, 230, ${1 - after / 0.35})`;
        c.fillRect(0, 0, w, h);
      }
    }
  },
};
document.getElementById('awaken-go').addEventListener('click', () => awakening.close());
// Nothing else hears the keys while it is told.
window.addEventListener('keydown', (e) => {
  if (!awakening.active) return;
  e.stopImmediatePropagation();
  e.preventDefault();
  if (!e.repeat && ['Enter', 'Space', 'Escape'].includes(e.code)) awakening.close();
}, true);
