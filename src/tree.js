// The Tree of Memories: the Powers screen of the main menu. One old tree with a
// limb for each orb. The orb sits where its limb begins, and its powers climb
// outward from it in the order they are won, the last at the very tip. The sky and the wood are painted once; the light in them moves.

// Each limb, in the tree's own units, from the fork out to its tip.
const LIMBS = [
  [[97, 96], [48, 94], [14, 68], [30, 19]],
  [[100, 96], [74, 70], [128, 48], [100, 16]],
  [[103, 96], [152, 94], [186, 68], [170, 19]],
];
const ORB_TALES = [
  'The first light. It opens, shows and shields.',
  'It brings back what the world forgot. It has not woken yet.',
  'An ember with the weight of mountains. It breaks what light cannot.',
];
// Until the ten runes of chapter I forge it, the Ember Orb sleeps as the Memory
// Orb does: no fire, and nothing named as the next to win.
const EMBER_UNFORGED = 'An ember with the weight of mountains. Ten runes will forge it.';
const sleeps = (i) => i === 1 || (i === 2 && !ceremony.earned());
const AT_ORB = 6;      // the place of the orb itself on a limb
const ORB_ALONG = 0.2; // how far out along its limb the orb sits

// The same numbers every time, so the tree never changes shape.
function seeded(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function bezierAt([a, b, d, e], k) {
  const u = 1 - k, mix = (i) => u * u * u * a[i] + 3 * u * u * k * b[i] + 3 * u * k * k * d[i] + k * k * k * e[i];
  return [mix(0), mix(1)];
}

// A limb as points, with the way it faces at each and its length so far.
function limbOf(path) {
  const points = Array.from({ length: 101 }, (_, i) => bezierAt(path, i / 100));
  let run = 0;
  return points.map(([x, y], i) => {
    const [px, py] = points[Math.max(0, i - 1)], [qx, qy] = points[Math.min(100, i + 1)];
    const long = Math.hypot(qx - px, qy - py) || 1;
    if (i) run += Math.hypot(x - px, y - py);
    return { x, y, nx: -(qy - py) / long, ny: (qx - px) / long, run };
  });
}

const TREE = LIMBS.map((path, i) => {
  const points = limbOf(path), total = points[100].run;
  const along = (part) => {
    const at = points.findIndex((p) => p.run >= total * part - 0.01);
    return at < 0 ? 100 : at;
  };
  const orbAt = along(ORB_ALONG), count = BRANCHES[i].powers.length;
  // Evenly from the orb to the tip, in order.
  const nodes = Array.from({ length: count }, (_, n) => {
    const at = along(ORB_ALONG + (n + 1) * (1 - ORB_ALONG) / count);
    return { x: points[at].x, y: points[at].y, at, last: n === count - 1 };
  });
  return { points, nodes, orbAt, orb: points[orbAt], tip: points[100] };
});

// A tapering stroke of wood along points, from one width to another.
function wood(c, points, from, to, fill) {
  c.fillStyle = fill;
  c.beginPath();
  const half = (i) => (from + (to - from) * (i / (points.length - 1))) / 2;
  points.forEach((p, i) => c.lineTo(p.x + p.nx * half(i), p.y + p.ny * half(i)));
  for (let i = points.length - 1; i >= 0; i--) {
    const p = points[i];
    c.lineTo(p.x - p.nx * half(i), p.y - p.ny * half(i));
  }
  c.closePath();
  c.fill();
}

function strokeAlong(c, points, sway = () => 0) {
  c.beginPath();
  points.forEach((p, i) => {
    const s = sway(i, p);
    c.lineTo(p.x + p.nx * s, p.y + p.ny * s);
  });
  c.stroke();
}

function paintSky(c, w, h) {
  const rand = seeded(7);
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#04061a');
  sky.addColorStop(0.55, '#111a4a');
  sky.addColorStop(0.85, '#173a58');
  sky.addColorStop(1, '#081a2c');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  const span = Math.max(w, h);
  for (let n = 0; n < 16; n++) { // clouds of old light
    const rgb = ['92, 70, 190', '40, 130, 170', '150, 70, 150', '60, 90, 200'][n % 4];
    glowAt(c, rand() * w, rand() * h * 0.8, span * (0.1 + rand() * 0.2), rgb, 0.13);
  }
  for (let n = 0; n < 320; n++) {
    const r = rand() < 0.93 ? 0.4 + rand() * 0.8 : 1.4 + rand();
    c.fillStyle = `rgba(${rand() < 0.2 ? '255, 224, 180' : '205, 228, 255'}, ${0.25 + rand() * 0.7})`;
    c.beginPath();
    c.arc(rand() * w, rand() * h * 0.82, r, 0, Math.PI * 2);
    c.fill();
  }
}

// Everything that stands still, in the tree's own units.
function paintTree(c) {
  const rand = seeded(23);
  // A great moon behind the crown, ringed with old script.
  glowAt(c, 100, 52, 92, '120, 150, 255', 0.2);
  glowAt(c, 100, 52, 46, '190, 220, 255', 0.14);
  c.strokeStyle = 'rgba(190, 215, 255, 0.16)';
  for (const [r, width] of [[58, 0.35], [61.5, 0.2], [71, 0.15]]) {
    c.lineWidth = width;
    c.beginPath();
    c.arc(100, 56, r, 0, Math.PI * 2);
    c.stroke();
  }
  for (let n = 0; n < 60; n++) {
    const a = (n / 60) * Math.PI * 2, x = 100 + Math.cos(a) * 59.7, y = 56 + Math.sin(a) * 59.7;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.lineWidth = 0.25;
    c.beginPath();
    c.moveTo(-1, (n % 3) - 1);
    c.lineTo(1.1, 0);
    c.lineTo(-0.2, 1 - (n % 2) * 2);
    c.stroke();
    c.restore();
  }

  // Far mountains, then the near dark hills, going well past both sides.
  for (const [base, high, fill] of [[112, 30, '#15234a'], [119, 20, '#101b38']]) {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(-300, 130);
    for (let x = -300; x <= 500; x += 11) c.lineTo(x, base - rand() * high * (0.35 + Math.min(1, Math.abs(x - 100) / 90) * 0.65));
    c.lineTo(500, 130);
    c.fill();
  }
  const water = c.createLinearGradient(0, 119, 0, 200);
  water.addColorStop(0, '#1b4560');
  water.addColorStop(0.2, '#0d2238');
  water.addColorStop(1, '#040914');
  c.fillStyle = water;
  c.fillRect(-300, 119, 800, 500);
  glowAt(c, 100, 124, 45, '110, 200, 230', 0.2);

  // Roots, running down into the water.
  c.lineCap = 'round';
  for (let n = 0; n < 11; n++) {
    const side = n % 2 ? 1 : -1, far = 10 + rand() * 42;
    const root = limbOf([[100 + side * rand() * 5, 107], [100 + side * 6, 120], [100 + side * far * 0.55, 116 + rand() * 6], [100 + side * far, 121 + rand() * 7]]);
    wood(c, root, 4.5 - (far / 52) * 2, 0.2, n % 3 ? '#161d36' : '#202a48');
    c.strokeStyle = 'rgba(150, 200, 255, 0.18)';
    c.lineWidth = 0.25;
    strokeAlong(c, root, () => -0.7);
  }

  // Fine branches and their leaves of light, behind the great limbs.
  const twig = (x, y, angle, long, width, rgb, depth) => {
    const ex = x + Math.cos(angle) * long, ey = y + Math.sin(angle) * long;
    const bend = (rand() - 0.5) * long * 0.7;
    const shape = limbOf([[x, y], [x + (ex - x) * 0.35 + bend, y + (ey - y) * 0.35], [x + (ex - x) * 0.7, y + (ey - y) * 0.7 - bend * 0.3], [ex, ey]]);
    wood(c, shape, width, width * 0.2, '#1b2342');
    if (depth) {
      for (const k of [45, 75, 100]) {
        twig(shape[k].x, shape[k].y, angle + (rand() - 0.5) * 2 - 0.2 * Math.cos(angle), long * (0.45 + rand() * 0.25), width * 0.5, rgb, depth - 1);
      }
      return;
    }
    glowAt(c, ex, ey, 4 + rand() * 4, rgb, 0.16);
    for (let n = 0; n < 9; n++) {
      c.fillStyle = `rgba(${rgb}, ${0.25 + rand() * 0.55})`;
      c.beginPath();
      c.ellipse(ex + (rand() - 0.5) * 8, ey + (rand() - 0.5) * 7, 0.75, 0.32, rand() * Math.PI, 0, Math.PI * 2);
      c.fill();
    }
  };
  TREE.forEach((limb, i) => {
    const rgb = BRANCHES[i].rgb;
    for (let k = 26, n = 0; k <= 94; k += 11, n++) {
      const p = limb.points[k], side = n % 2 ? 1 : -1;
      twig(p.x, p.y, Math.atan2(p.ny * side, p.nx * side) - 0.35, 9 + rand() * 9, 1.8 - k / 90, rgb, 1);
    }
    for (let n = 0; n < 5; n++) { // a burst of blossom at the tip
      twig(limb.tip.x, limb.tip.y, -Math.PI / 2 + (n - 2) * 0.8, 6 + rand() * 5, 1, rgb, 1);
    }
    glowAt(c, limb.tip.x, limb.tip.y, 17, rgb, 0.22);
  });

  // The trunk: strands twisted about one another.
  for (let n = 0; n < 9; n++) {
    const k = n / 8 - 0.5;
    const strand = limbOf([[100 + k * 34, 122], [100 - k * 4, 112], [100 + k * 20, 104], [100 + k * 7, 92]]);
    wood(c, strand, 6.5, 4, ['#1a2140', '#232c50', '#151a34'][n % 3]);
    c.strokeStyle = 'rgba(160, 205, 255, 0.2)';
    c.lineWidth = 0.3;
    strokeAlong(c, strand, () => -1.3);
  }

  // The three great limbs.
  TREE.forEach((limb, i) => {
    const rgb = BRANCHES[i].rgb;
    wood(c, limb.points, 10, 2, '#212a4c');
    wood(c, limb.points.slice(0, 80), 5.5, 1.5, '#2b3660');
    c.lineWidth = 0.35;
    for (let s = 0; s < 3; s++) { // the grain of it
      c.strokeStyle = s === 1 ? `rgba(${rgb}, 0.5)` : 'rgba(10, 14, 32, 0.8)';
      strokeAlong(c, limb.points, (k) => Math.sin(k * 0.13 + s * 2.1) * (3.4 - k / 38));
    }
    c.strokeStyle = `rgba(${rgb}, 0.35)`;
    strokeAlong(c, limb.points, (k) => 4.6 - k / 27);
  });
}

const powerTree = {
  chosen: [0, 0], // limb and place
  frame: null,
  box: { x: 0, y: 0, k: 1 },
  small: false, // a phone held sideways: larger lanterns, and labels kept clear
  painted: null, // { key, sky, wood }

  open() {
    this.tell();
    cancelAnimationFrame(this.frame);
    const draw = () => {
      const canvas = document.getElementById('tree-canvas');
      if (!canvas.offsetParent) return;
      this.draw(canvas, performance.now() / 1000);
      this.frame = requestAnimationFrame(draw);
    };
    this.frame = requestAnimationFrame(draw);
  },

  // The one to be won next on a limb, on the limbs that have begun: its place,
  // or -1 where there is none to name yet.
  nextOn(i) {
    const n = BRANCHES[i].powers.findIndex((p) => !vault.has(p)), id = BRANCHES[i].powers[n];
    return !sleeps(i) && id && !POWER_INFO[id].later ? n : -1;
  },

  // Only what has been won, and the one to be won next, shows itself. Everything
  // beyond is a closed bud, with nothing to read.
  shown(i, n) {
    const id = BRANCHES[i].powers[n];
    return !!id && (vault.has(id) || this.nextOn(i) === n) ? id : null;
  },

  spot(i, n) { return n === AT_ORB ? TREE[i].orb : TREE[i].nodes[n]; },

  pick(px, py) {
    const { x, y, k } = this.box, tx = (px - x) / k, ty = (py - y) / k;
    let best = null;
    TREE.forEach((_, i) => {
      // A limb has only as many places as it has powers, and then its orb.
      for (const n of [...TREE[i].nodes.keys(), AT_ORB]) {
        const at = this.spot(i, n), far = Math.hypot(tx - at.x, ty - at.y);
        if (far < (n === AT_ORB ? 9 : 7.5) * (this.small ? 1.3 : 1) && (!best || far < best.far)) best = { i, n, far };
      }
    });
    if (!best) return;
    this.chosen = [best.i, best.n];
    sound.play('slot1');
    this.tell();
  },

  // What is said about the chosen place.
  tell() {
    const [i, n] = this.chosen, branch = BRANCHES[i];
    const id = n === AT_ORB ? null : this.shown(i, n);
    const info = POWER_INFO[id];
    const has = !!id && vault.has(id);
    const shrineFor = SHRINES.find((s) => s.power === id);
    const make = (tag, text, className = '') => {
      const el = document.createElement(tag);
      el.textContent = text;
      el.className = className;
      return el;
    };
    const panel = document.getElementById('tree-info');
    panel.style.setProperty('--branch', `rgb(${branch.rgb})`);
    let words;
    if (n === AT_ORB) {
      const known = branch.powers.filter(Boolean), owned = known.filter((p) => vault.has(p)).length;
      words = [
        make('h3', t(branch.orb)),
        make('p', t(i === 2 && sleeps(i) ? EMBER_UNFORGED : ORB_TALES[i])),
        ...(known.length ? [make('p', t('{n} of {total} powers awakened', { n: owned, total: known.length }), 'owned')] : []),
      ];
    } else {
      const state = has ? '◆ ' + t(vault.hasShrine(id) ? 'Awakened' : 'Yours')
        // Its level is named only once finished, so a first visit can still find it.
        : shrineFor && objects.doorOpened(shrineFor.level) ? t('Waits at a shrine in Level {n}', { n: shrineFor.level + 1 })
          : id ? t('Its shrine is not yet found') : t('Its time has not come yet.');
      words = [
        make('small', t(branch.orb) + ' · ' + NUMERALS[n], 'tree-orb'),
        make('h3', t(info ? info.name : 'Sleeping power')),
        make('p', info ? t(info.what) : t('Something sleeps here.')),
        ...(info?.how && has ? [make('p', t(info.how), 'how')] : []),
        make('p', state, has ? 'owned' : 'waiting'),
      ];
    }
    document.getElementById('tree-words').replaceChildren(...words);
  },

  // The two still layers, painted again only when the screen changes.
  paint(canvas) {
    const key = [canvas.width, canvas.height, this.box.x, this.box.y, this.box.k].join();
    if (this.painted?.key === key) return this.painted;
    const layer = (paint) => {
      const el = document.createElement('canvas');
      el.width = canvas.width;
      el.height = canvas.height;
      const c = el.getContext('2d');
      const ratio = canvas.width / canvas.clientWidth;
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint(c);
      return el;
    };
    return this.painted = {
      key,
      sky: layer((c) => paintSky(c, canvas.clientWidth, canvas.clientHeight)),
      wood: layer((c) => {
        c.translate(this.box.x, this.box.y);
        c.scale(this.box.k, this.box.k);
        paintTree(c);
      }),
    };
  },

  draw(canvas, time) {
    const { c, w, h } = fitCanvas(canvas);
    // The tree stands in whatever room the words and the heading leave it.
    const card = document.getElementById('tree-info');
    const beside = card.offsetLeft > w * 0.3;
    const roomW = beside ? card.offsetLeft : w;
    const top = beside && h < 430 ? 26 : 56;
    const roomH = (beside ? h : card.offsetTop) - top;
    this.small = beside && h < 430;
    // A phone can spare a little of the water under the roots, for a larger tree.
    const tall = this.small ? 120 : 128;
    const k = Math.max(0.5, Math.min(roomW / 178, roomH / tall));
    this.box = { x: roomW / 2 - 100 * k, y: top + (roomH - (tall + (this.small ? 7 : 0)) * k) / 2 - 1 * k, k };
    const still = this.paint(canvas);
    c.drawImage(still.sky, 0, 0, w, h);

    c.save(); // curtains of light in the sky
    c.globalCompositeOperation = 'lighter';
    for (const [rgb, base, speed] of [['60, 220, 190', 0.2, 0.11], ['150, 100, 255', 0.34, -0.08]]) {
      for (let x = 0; x < w; x += 9) {
        const wave = Math.sin(x * 0.008 + time * speed * 3) + Math.sin(x * 0.021 - time * speed * 5);
        const y = h * base + wave * h * 0.05, long = h * (0.16 + 0.07 * Math.sin(x * 0.03 + time * 0.6));
        const fold = c.createLinearGradient(0, y - long * 0.3, 0, y + long);
        fold.addColorStop(0, `rgba(${rgb}, 0)`);
        fold.addColorStop(0.3, `rgba(${rgb}, ${0.05 + 0.03 * Math.sin(x * 0.05 + time)})`);
        fold.addColorStop(1, `rgba(${rgb}, 0)`);
        c.fillStyle = fold;
        c.fillRect(x, y - long * 0.3, 9, long * 1.3);
      }
    }
    c.restore();
    c.drawImage(still.wood, 0, 0, w, h);

    c.save();
    c.translate(this.box.x, this.box.y);
    c.scale(k, k);
    c.lineCap = 'round';
    this.water(c, time);
    TREE.forEach((limb, i) => this.sap(c, limb, i, time));
    this.heart(c, time);
    TREE.forEach((limb, i) => this.orb(c, limb, i, time));
    TREE.forEach((limb, i) => limb.nodes.forEach((node, n) => this.node(c, node, i, n, time)));
    TREE.forEach((limb, i) => this.title(c, limb, i));
    this.air(c, time);
    c.restore();
  },

  water(c, time) {
    for (let n = 0; n < 46; n++) {
      const x = 100 + Math.sin(n * 12.9) * 95, y = 122 + (n % 12) * 2.1;
      const a = 0.35 * Math.max(0, Math.sin(time * 1.3 + n * 2.4));
      c.fillStyle = `rgba(150, 215, 255, ${a})`;
      c.fillRect(x + Math.sin(time * 0.5 + n) * 3, y, 3 + (n % 4) * 1.6, 0.3);
    }
    c.save(); // a ring of runes lying on the water about the roots
    c.translate(100, 123);
    c.scale(1, 0.2);
    for (const [r, turn, dash] of [[30, 0.12, [6, 3]], [24, -0.2, [2, 4]]]) {
      c.save();
      c.rotate(time * turn);
      c.setLineDash(dash);
      c.strokeStyle = `rgba(255, 224, 160, ${0.45 + 0.2 * Math.sin(time)})`;
      c.lineWidth = 1;
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
    c.restore();
    c.setLineDash([]);
  },

  // The thread that gives the order: faint from the orb to the tip, and bright
  // as far out as the furthest woken power.
  sap(c, limb, i, time) {
    const { rgb, powers } = BRANCHES[i];
    const furthest = powers.reduce((far, id, n) => (id && vault.has(id) ? n : far), -1);
    const whole = limb.points.slice(limb.orbAt);
    c.strokeStyle = `rgba(${rgb}, 0.55)`;
    c.lineWidth = 0.7;
    c.setLineDash([2, 1.8]);
    c.lineDashOffset = -time * 3; // it runs outward
    strokeAlong(c, whole);
    c.setLineDash([]);
    const upTo = furthest < 0 ? limb.orbAt : limb.nodes[furthest].at;
    if (furthest >= 0) {
      const lit = limb.points.slice(limb.orbAt, upTo + 1);
      for (const [width, style] of [[5, `rgba(${rgb}, 0.2)`], [2.2, `rgba(${rgb}, 0.75)`], [0.7, '#fffbe8']]) {
        c.strokeStyle = style;
        c.lineWidth = width;
        strokeAlong(c, lit);
      }
    }
    const reach = furthest < 0 ? 100 : upTo;
    for (let s = 0; s < 4; s++) {
      const p = limb.points[Math.floor(limb.orbAt + ((time * 0.3 + s / 4) % 1) * (reach - limb.orbAt))];
      glowAt(c, p.x, p.y, furthest < 0 ? 1.8 : 3.6, rgb, furthest < 0 ? 0.7 : 1);
    }
  },

  // The lamp keeper's lantern, hung in the hollow of the trunk with the first
  // memory alight in it. Every power won makes it burn a little warmer.
  heart(c, time) {
    const all = BRANCHES.flatMap((branch) => branch.powers);
    // From a last ember to a blaze; the first powers already show.
    const warm = (all.filter((id) => vault.has(id)).length / all.length) ** 0.75;
    const beat = Math.sin(time * 1.6);
    glowAt(c, 100, 108, 7 + warm * 27 + beat * (0.5 + warm), '255, 190, 100', 0.14 + warm * 0.68);
    if (warm > 0.5) { // near the end it throws rays
      c.save();
      c.translate(100, 108);
      c.rotate(time * 0.15);
      c.fillStyle = `rgba(255, 220, 150, ${(warm - 0.5) * 0.5})`;
      for (let ray = 0; ray < 12; ray++) {
        c.rotate(Math.PI / 6);
        c.beginPath();
        c.moveTo(-1.3, 0);
        c.lineTo(0, (ray % 2 ? 19 : 29) * warm);
        c.lineTo(1.3, 0);
        c.fill();
      }
      c.restore();
    }
    c.save();
    c.translate(100, 91);
    c.rotate(Math.sin(time * 1.1) * 0.05); // it sways on its chain
    c.lineCap = c.lineJoin = 'round';
    const part = (d, fill, line, width) => {
      const path = new Path2D(d);
      if (fill) { c.fillStyle = fill; c.fill(path); }
      if (line) { c.strokeStyle = line; c.lineWidth = width; c.stroke(path); }
    };
    const gold = '#e8c678', dark = '#2a1c0c';
    c.strokeStyle = gold;
    c.lineWidth = 0.55;
    for (let y = 0; y < 6; y += 2.2) { // the chain
      c.beginPath();
      c.ellipse(0, y + 0.6, 0.8, 1.3, 0, 0, Math.PI * 2);
      c.stroke();
    }
    part('M -2 7.6 Q 0 5.4 2 7.6', null, gold, 0.8);
    part('M -5.6 10.6 Q 0 6.4 5.6 10.6 L 4.6 11.8 L -4.6 11.8 Z', gold, dark, 0.4);
    const glass = 'M -4.4 11.8 C -7.2 15 -7.2 19.6 -4.4 22.6 L 4.4 22.6 C 7.2 19.6 7.2 15 4.4 11.8 Z';
    part(glass, '#1d1a2c'); // cold glass, before anything warms it
    const light = c.createRadialGradient(0, 18, 0.5, 0, 17.5, 3 + warm * 7);
    light.addColorStop(0, `rgba(255, 250, 225, ${0.3 + warm * 0.7})`);
    light.addColorStop(0.4, `rgba(255, 200, 100, ${0.1 + warm * 0.9})`);
    light.addColorStop(1, `rgba(190, 100, 35, ${warm * 0.95})`);
    part(glass, light, gold, 0.8);
    part('M -1.9 11.8 C -3.4 15.5 -3.4 19 -1.9 22.6 M 1.9 11.8 C 3.4 15.5 3.4 19 1.9 22.6', null, gold, 0.5);
    const tall = 0.4 + warm * 0.95; // and the flame stands taller
    part(`M 0 ${20.2 - 5.6 * tall - beat * 0.3} C 2 ${20.2 - 3.4 * tall} 1.8 19.6 0 20.2 C -1.8 19.6 -2 ${20.2 - 3.4 * tall} 0 ${20.2 - 5.6 * tall - beat * 0.3} Z`, '#fffdf4');
    part('M -5.2 22.6 L 5.2 22.6 L 3.6 24.8 L -3.6 24.8 Z', gold, dark, 0.4);
    part('M -1 24.8 L 0 26.8 L 1 24.8 Z', gold);
    c.restore();
    glowAt(c, 100, 108, 3 + warm * 9, '255, 235, 190', 0.2 + warm * 0.6);
  },

  // The tree in small, for the button that opens this screen: a bud for each
  // orb's limb, dark until something on it is won. Drawn about its own middle.
  badge(c, time) {
    c.save();
    c.lineCap = c.lineJoin = 'round';
    const stroke = (d, width, colour) => {
      c.strokeStyle = colour;
      c.lineWidth = width;
      c.stroke(new Path2D(d));
    };
    glowAt(c, 0, 4, 26, '150, 120, 220', 0.28);
    for (const [colour, rim] of [['#c9a45c', 1.6], ['#3a2a3c', 0]]) { // gold edge, then the wood
      stroke('M 0 20 C -1 12 1 8 0 3', 5.2 + rim, colour);
      stroke('M -9 23 Q -3 22 0 17 Q 3 22 9 23', 2 + rim, colour);
      stroke('M 0 6 C -3 -1 -10 0 -13 -7 M 0 4 C 2 -3 -1 -9 0 -15 M 0 6 C 3 -1 10 0 13 -7', 2.6 + rim, colour);
      stroke('M -7 -1.5 Q -12 0 -16 -1 M 7 -1.5 Q 12 0 16 -1 M 0 -8 Q 4 -11 7 -15', 1 + rim * 0.7, colour);
    }
    [[-13, -9], [0, -17], [13, -9]].forEach(([x, y], i) => {
      const { rgb, powers } = BRANCHES[i];
      const won = powers.filter((id) => vault.has(id)).length / powers.length;
      if (won) glowAt(c, x, y, 10 + won * 6 + Math.sin(time * 1.6 + i * 2), rgb, 0.4 + won * 0.5);
      let fill = '#1d1a2c';
      if (won) {
        fill = c.createRadialGradient(x - 1.2, y - 1.2, 0.3, x, y, 4.6);
        fill.addColorStop(0, '#ffffff');
        fill.addColorStop(0.45, `rgba(${rgb}, 1)`);
        fill.addColorStop(1, `rgba(${rgb}, ${0.35 + won * 0.6})`);
      }
      c.beginPath();
      c.arc(x, y, 4.6, 0, Math.PI * 2);
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = '#e8c678';
      c.lineWidth = 1;
      c.stroke();
    });
    glowAt(c, 0, 10, 6, '255, 190, 100', 0.55); // the light in its hollow
    c.fillStyle = '#ffd98a';
    c.beginPath();
    c.ellipse(0, 10, 1.5, 2.4, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  },

  // The orb where its limb begins.
  orb(c, limb, i, time) {
    const { rgb, powers } = BRANCHES[i], { x } = limb.orb;
    const y = limb.orb.y + Math.sin(time * 1.1 + i * 2) * 0.6;
    const asleep = sleeps(i), woken = !asleep && powers.some((id) => id && vault.has(id));
    const chosen = this.chosen[0] === i && this.chosen[1] === AT_ORB;
    const r = 6.6;
    glowAt(c, x, y, r * (3 + 0.25 * Math.sin(time * 2 + i)), rgb, asleep ? 0.35 : woken ? 0.75 : 0.5);
    if (woken) { // rays
      c.save();
      c.translate(x, y);
      c.rotate(time * 0.15);
      for (let n = 0; n < 12; n++) {
        c.rotate(Math.PI / 6);
        c.fillStyle = `rgba(${rgb}, 0.22)`;
        c.beginPath();
        c.moveTo(-0.6, 0);
        c.lineTo(0, r * (n % 2 ? 2 : 2.8));
        c.lineTo(0.6, 0);
        c.fill();
      }
      c.restore();
    }
    const ball = c.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r);
    const [shine, body, edge] = [['#ffffff', '#9fe8ff', '#1c4e88'], ['#d9c4ff', '#4a3588', '#140f34'], ['#e0b59a', '#6e3526', '#210c10']][i];
    ball.addColorStop(0, shine);
    ball.addColorStop(0.45, body);
    ball.addColorStop(1, edge);
    if (i === 2 && !asleep) { // the Ember Orb burns here just as it does in the hand
      drawEmberOrb(c, x, y, r * 0.95, time);
    } else {
    c.fillStyle = ball;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.save();
    c.clip();
    c.lineWidth = 0.55; // something turning inside
      c.strokeStyle = asleep ? `rgba(${rgb}, 0.45)` : 'rgba(255, 255, 255, 0.75)';
      for (let n = 0; n < 3; n++) {
        const a = time * (asleep ? 0.35 : 0.9) + n * 2.1;
        c.beginPath();
        c.arc(x + Math.cos(a) * 2, y + Math.sin(a) * 2, r * (0.35 + n * 0.14), a, a + 3.4);
        c.stroke();
      }
    c.restore();
    c.strokeStyle = `rgba(${rgb}, 0.9)`;
    c.lineWidth = 0.45;
    for (const [tilt, turn] of [[0.35, 0.5], [-0.5, -0.35]]) { // circling rings
      c.beginPath();
      c.ellipse(x, y, r * 1.55, r * 0.5, tilt + Math.sin(time * turn) * 0.25, 0, Math.PI * 2);
      c.stroke();
    }
    }
    if (chosen) this.marked(c, x, y, r + 4.5, time);
  },

  // Each limb's name, above its tip.
  title(c, limb, i) {
    const { rgb, orb: name } = BRANCHES[i];
    c.font = 'italic 4.6px Georgia, serif';
    c.textAlign = 'center';
    c.fillStyle = `rgb(${rgb})`;
    c.shadowColor = '#02040f';
    c.shadowBlur = 6;
    const aside = this.small && i === 0; // clear of the heading in the corner
    c.fillText(t(name), limb.tip.x + (aside ? 25 : 0), aside ? Math.max(6, limb.tip.y - 4) : Math.max(4.5, limb.tip.y - 11));
    c.shadowBlur = 0;
  },

  // The place of a power in its limb's order, on a small gold seal.
  numeral(c, x, y, n, has) {
    if (this.small) { // further out, so it covers none of the emblem
      x += 1.6;
      y += 1.4;
    }
    c.fillStyle = has ? '#ffe3a3' : '#141a36';
    c.strokeStyle = has ? '#fff6dc' : '#a8945f';
    c.lineWidth = 0.35;
    c.beginPath();
    c.arc(x, y, 2.7, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = has ? '#2a1c05' : '#e8d6a4';
    c.font = 'bold 2.8px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(NUMERALS[n], x, y + 0.2);
    c.textBaseline = 'alphabetic';
  },

  marked(c, x, y, r, time) {
    c.save();
    c.translate(x, y);
    c.rotate(time * 0.7);
    c.strokeStyle = '#ffe6ab';
    c.lineWidth = 0.45;
    c.setLineDash([3, 2]);
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.rotate(-time * 1.4);
    for (let n = 0; n < 4; n++) {
      c.rotate(Math.PI / 2);
      c.fillStyle = '#ffe6ab';
      c.beginPath();
      c.moveTo(0, -r - 3);
      c.lineTo(0.9, -r - 1.2);
      c.lineTo(0, -r + 0.2);
      c.lineTo(-0.9, -r - 1.2);
      c.fill();
    }
    c.restore();
  },

  // One power: a lantern of glass on a vine. Woken it burns; known but not yet
  // yours it smoulders; unknown it is still a closed bud.
  node(c, node, i, n, time) {
    c.save();
    if (this.small) { // large enough for a finger
      c.translate(node.x, node.y);
      c.scale(1.25, 1.25);
      c.translate(-node.x, -node.y);
    }
    this.lantern(c, node, i, n, time);
    c.restore();
  },

  lantern(c, node, i, n, time) {
    const { rgb } = BRANCHES[i], id = this.shown(i, n);
    const has = !!id && vault.has(id);
    const chosen = this.chosen[0] === i && this.chosen[1] === n;
    const x = node.x + Math.sin(time * 1.3 + n * 1.7 + i) * 0.3, y = node.y + Math.cos(time * 1.1 + n) * 0.3;
    const big = node.last ? 1.28 : 1; // the last of a limb is its crowning gift
    const next = this.nextOn(i) === n;
    if (node.last) {
      c.save();
      c.translate(x, y);
      c.rotate(time * 0.12);
      c.fillStyle = `rgba(${rgb}, ${has ? 0.45 : 0.2})`;
      for (let ray = 0; ray < 10; ray++) {
        c.rotate(Math.PI / 5);
        c.beginPath();
        c.moveTo(-0.8, 0);
        c.lineTo(0, ray % 2 ? 11 : 15);
        c.lineTo(0.8, 0);
        c.fill();
      }
      c.restore();
    }

    if (!id) { // a bud
      const r = (chosen ? 3.9 : 3.2) * big;
      glowAt(c, x, y, r * 2.2, rgb, 0.18 + 0.08 * Math.sin(time + n));
      for (const [lean, fill] of [[-0.55, '#1b2244'], [0.55, '#1b2244'], [0, '#2a3360']]) {
        c.save();
        c.translate(x, y + r);
        c.rotate(lean);
        c.fillStyle = fill;
        c.strokeStyle = `rgba(${rgb}, 0.55)`;
        c.lineWidth = 0.35;
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(r * 0.85, -r * 0.9, 0, -r * 2.1);
        c.quadraticCurveTo(-r * 0.85, -r * 0.9, 0, 0);
        c.fill();
        c.stroke();
        c.restore();
      }
      this.numeral(c, x + r * 0.95, y + r * 0.95, n, false);
      if (chosen) this.marked(c, x, y, r + 2.6, time);
      return;
    }

    const r = (chosen ? 5.8 : 5) * big;
    if (next) { // it calls
      const beat = (time * 0.8) % 1;
      c.strokeStyle = `rgba(255, 236, 180, ${1 - beat})`;
      c.lineWidth = 0.8;
      c.beginPath();
      c.arc(x, y, r + 1 + beat * 6, 0, Math.PI * 2);
      c.stroke();
    }
    glowAt(c, x, y, r * (has ? 2.9 + 0.2 * Math.sin(time * 2.4 + n) : 1.9), rgb, has ? 0.8 : 0.28);
    const glass = c.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x, y, r);
    glass.addColorStop(0, has ? '#ffffff' : '#34416e');
    glass.addColorStop(0.45, has ? `rgb(${rgb})` : '#1a2247');
    glass.addColorStop(1, has ? '#14315a' : '#0a0e22');
    c.fillStyle = glass;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 0.65; // set in a ring of old gold
    c.strokeStyle = has ? '#ffe3a3' : '#8a7a54';
    c.stroke();
    c.fillStyle = has ? '#ffe3a3' : '#8a7a54';
    for (const a of [-Math.PI / 2, Math.PI / 2]) {
      c.beginPath();
      c.moveTo(x, y + Math.sin(a) * (r + 2));
      c.lineTo(x + 1.1, y + Math.sin(a) * r);
      c.lineTo(x - 1.1, y + Math.sin(a) * r);
      c.fill();
    }
    if (has) {
      c.shadowColor = '#0a1c38';
      c.shadowBlur = 5;
    }
    drawPowerIcon(c, id, x, y, r * 0.66, has ? '#ffffff' : `rgba(${rgb}, 0.8)`);
    c.shadowBlur = 0;
    if (has) {
      const a = time * 1.8 + n * 2;
      glowAt(c, x + Math.cos(a) * (r + 1.8), y + Math.sin(a) * (r + 1.8), 1.9, '255, 240, 190', 1);
    }
    this.numeral(c, x + r * 0.8, y + r * 0.8, n, has);
    if (chosen) this.marked(c, x, y, r + 2.6, time);
    if (next) {
      c.font = 'bold 3.4px Georgia, serif';
      c.textAlign = 'center';
      c.fillStyle = '#ffe9b8';
      c.shadowColor = '#02040f';
      c.shadowBlur = 6;
      // Beside it on the crowded left limb of a phone, under it elsewhere.
      const beside = this.small && i === 0;
      c.textAlign = beside ? 'left' : 'center';
      c.fillText(t('Next'), beside ? x + r + 2.2 : x, beside ? y - 1.4 : y + r + 6);
      c.shadowBlur = 0;
    }
  },

  air(c, time) {
    for (let n = 0; n < 34; n++) { // fireflies
      const x = 100 + Math.sin(n * 7.3 + time * (0.11 + (n % 3) * 0.03)) * (35 + (n % 9) * 8);
      const y = 70 + Math.cos(n * 4.1 + time * (0.17 + (n % 4) * 0.03)) * (18 + (n % 7) * 8);
      const a = Math.max(0, Math.sin(time * 1.7 + n * 3));
      glowAt(c, x, y, 2.1, '255, 232, 160', a * 0.9);
    }
    for (let n = 0; n < 24; n++) { // leaves of light coming down
      const rgb = BRANCHES[n % 3].rgb, fall = (time * (0.035 + (n % 5) * 0.006) + n * 0.417) % 1;
      const x = [34, 100, 166][n % 3] + Math.sin(n * 9.7) * 24 + Math.sin(time + n) * 3;
      c.save();
      c.translate(x, 18 + fall * 104);
      c.rotate(time * (n % 2 ? 1.1 : -0.9) + n);
      c.fillStyle = `rgba(${rgb}, ${Math.sin(fall * Math.PI) * 0.85})`;
      c.beginPath();
      c.ellipse(0, 0, 1.3, 0.5, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  },
};
document.getElementById('tree-canvas').addEventListener('pointerdown', (e) => {
  const box = e.currentTarget.getBoundingClientRect();
  powerTree.pick(e.clientX - box.left, e.clientY - box.top);
});
