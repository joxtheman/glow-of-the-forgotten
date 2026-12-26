// What each chapter has to collect: a rune from every level's door, and the
// keys and sealed chests hidden along the way. Counts belong to one chapter
// and never carry into the next.
const RUNES_PER_CHAPTER = 10;
// The corner counters stay faint, so the level shows through. One lights up as
// something sets out for it, and sinks back a little after it has arrived.
const HUD_DIM = 0.35;
const HUD_STAY = 2.2; // seconds it stays bright after an arrival
function hudLight(from = -Infinity, until = -Infinity) {
  const up = Math.max(0, Math.min(1, (clock - from) / 0.25));
  const down = Math.max(0, Math.min(1, 1 - (clock - until) / 0.8));
  return (HUD_DIM + (1 - HUD_DIM) * Math.min(up, down)) * hudShown;
}

// One stone colour to a chapter: light, body, shade, glow.
const RUNE_STONES = [
  ['#d8c6ff', '#8d72c9', '#4b3a7c', '190, 150, 255'],
  ['#b9d4ff', '#5f86cc', '#2f4478', '130, 175, 255'],
  ['#c4efc9', '#63a877', '#2f5c46', '130, 230, 160'],
  ['#ffd0b8', '#c57a5c', '#74402f', '255, 160, 120'],
  ['#ffc2d4', '#bd6583', '#6d3048', '255, 130, 170'],
];
// Our own carvings, one to a level of a chapter: strokes in a square from -1 to 1.
const RUNE_GLYPHS = [
  [[[-0.6, -0.5], [0, 0.6], [0.6, -0.5]], [[0, -0.7], [0, -0.1]]],
  [[[-0.5, 0.7], [-0.5, -0.6], [0.5, -0.1], [-0.5, 0.2]], [[0.35, 0.65], [0.55, 0.65]]],
  [[[0, -0.75], [0, 0.75]], [[-0.55, -0.3], [0, 0.15], [0.55, -0.3]], [[-0.35, 0.65], [0.35, 0.65]]],
  [[[-0.6, 0.6], [0, -0.7], [0.6, 0.6], [-0.15, 0.15], [0.2, -0.05]]],
  [[[0.55, -0.55], [-0.2, -0.65], [-0.6, 0], [-0.2, 0.65], [0.55, 0.55]], [[0, -0.2], [0.3, 0.05], [0, 0.3]]],
  [[[-0.6, -0.65], [0.6, -0.65]], [[0, -0.65], [-0.45, 0.1], [0, 0.7], [0.45, 0.1], [0, -0.2]]],
  [[[-0.55, 0.7], [-0.55, -0.7], [0.55, 0.7], [0.55, -0.7]], [[-0.2, 0.05], [0.2, -0.15]]],
  [[[-0.65, 0], [0, -0.65], [0.65, 0], [0, 0.65], [-0.65, 0]], [[0, -0.2], [0, 0.2]]],
  [[[-0.5, -0.7], [0.5, -0.35], [-0.5, 0.05], [0.5, 0.4], [-0.2, 0.75]]],
  [[[0, 0.75], [0, -0.2], [-0.55, -0.7]], [[0, -0.2], [0.55, -0.7]], [[-0.45, 0.3], [0.45, 0.3]]],
];

const runeStone = (n) => RUNE_STONES[Math.floor(n / RUNES_PER_CHAPTER) % RUNE_STONES.length];

// The stone of level n: a chunk with a bevelled face and its carving alight.
function drawRune(ctx, x, y, r, n, { lit = 1, turn = 0, squash = 1 } = {}) {
  const [light, body, shade, halo] = runeStone(n);
  const corners = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2 + 0.2 * Math.sin(n * 3.7 + i * 2.1);
    const k = r * (1 + 0.16 * Math.sin(n * 5.1 + i * 4.3));
    corners.push([Math.cos(a) * k * 0.95, Math.sin(a) * k * 1.05]);
  }
  const path = (points) => {
    ctx.beginPath();
    points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(squash, 1);
  ctx.lineJoin = ctx.lineCap = 'round';

  // The side of the stone, showing below its face.
  path(corners.map(([px, py]) => [px, py + r * 0.14]));
  ctx.fillStyle = shade;
  ctx.strokeStyle = '#0d1226';
  ctx.lineWidth = Math.max(2, r * 0.18);
  ctx.stroke();
  ctx.fill();
  path(corners);
  ctx.fillStyle = body;
  ctx.fill();
  // Bevels: each edge catches the light from above on its own.
  const face = corners.map(([px, py]) => [px * 0.74, py * 0.74 - r * 0.03]);
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const up = -(corners[i][1] + corners[j][1] + corners[i][0] + corners[j][0]) / (4 * r);
    path([corners[i], corners[j], face[j], face[i]]);
    ctx.fillStyle = up > 0 ? `rgba(255, 255, 255, ${up * 0.6})` : `rgba(10, 8, 30, ${-up * 0.45})`;
    ctx.fill();
  }
  const skin = ctx.createLinearGradient(-r, -r, r, r);
  skin.addColorStop(0, light);
  skin.addColorStop(0.55, body);
  skin.addColorStop(1, shade);
  path(face);
  ctx.fillStyle = skin;
  ctx.fill();
  // Pits and a crack, so that it reads as old stone.
  ctx.strokeStyle = 'rgba(20, 12, 45, 0.35)';
  ctx.lineWidth = Math.max(0.7, r * 0.05);
  ctx.beginPath();
  ctx.moveTo(...face[1]);
  ctx.lineTo(face[1][0] * 0.55, face[1][1] * 0.45);
  ctx.lineTo(face[1][0] * 0.62, face[1][1] * 0.15);
  ctx.stroke();

  const carve = (dy, width, colour) => {
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    ctx.beginPath();
    for (const stroke of RUNE_GLYPHS[n % RUNE_GLYPHS.length]) {
      stroke.forEach(([px, py], i) => ctx[i ? 'lineTo' : 'moveTo'](px * r * 0.58, py * r * 0.58 + dy));
    }
    ctx.stroke();
  };
  carve(0, r * 0.24, '#1c1240'); // cut deep
  carve(r * 0.07, r * 0.09, 'rgba(255, 255, 255, 0.45)'); // its lower lip
  if (lit) {
    ctx.shadowColor = `rgb(${halo})`;
    ctx.shadowBlur = r * 0.6 * lit * view.scale;
    ctx.globalAlpha *= lit;
    carve(0, r * 0.12, '#f7f0ff');
  }
  ctx.restore();
}

// A small sealed chest, or an open one.
function drawChestIcon(ctx, x, y, size, open = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 10, size / 10);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#111a2e';
  ctx.lineWidth = 2;
  ctx.fillStyle = '#8a604a';
  ctx.beginPath();
  ctx.rect(-10, -1, 20, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#a5765a';
  ctx.beginPath();
  if (open) ctx.rect(-10, -10, 20, 4);
  else {
    ctx.moveTo(-10, -1);
    ctx.quadraticCurveTo(-9, -8, 0, -8);
    ctx.quadraticCurveTo(9, -8, 10, -1);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = open ? '#ffe3a3' : '#8fe3e8';
  ctx.beginPath();
  ctx.arc(0, -1, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

const haul = {
  flights: [], // prizes on their way to a counter
  landedAt: {},
  lit: {}, // when each counter woke, and until when

  load() {
    this.flights = [];
    this.landedAt = {};
    this.lit = {};
  },

  wake(kind, seconds = 0) {
    this.lit[kind] = { from: clock, until: clock + seconds + HUD_STAY };
  },

  // A chest has no prize to fly: its counter lights where it is.
  opened() {
    this.landedAt.chest = clock;
    this.wake('chest');
  },

  // What a chapter holds, as [had, in all] for each kind.
  count(chapter) {
    const inIt = (index) => Math.floor(index / RUNES_PER_CHAPTER) === chapter;
    const runes = LEVELS.filter((_, i) => inIt(i) && objects.doorOpened(i)).length;
    return {
      rune: [runes, RUNES_PER_CHAPTER],
      key: inIt(VAULT_KEY.level) ? [vault.found() ? 1 : 0, 1] : [0, 0],
      chest: inIt(VAULT_CHEST.level) ? [vault.opened() ? 1 : 0, 1] : [0, 0],
    };
  },

  // From a place in the level up to its counter.
  fly(kind, x, y) {
    const time = kind === 'rune' ? 2.4 : 1.5;
    this.flights.push({ kind, x, y, n: level.index, at: clock, time });
    this.wake(kind, time);
    sound.play('reveal');
  },

  // One icon of a kind, centred; r is half its height.
  icon(ctx, kind, x, y, r, n, how) {
    if (kind === 'rune') drawRune(ctx, x, y, r, n, how);
    else if (kind === 'key') vault.key(ctx, x - r * 0.15, y - r * 0.15, r / 11);
    else drawChestIcon(ctx, x, y, r * 1.05, !!how?.open);
  },

  // The chapter's counters in a row, from x rightwards.
  draw(x, middle) {
    const chapter = Math.floor(level.index / RUNES_PER_CHAPTER);
    const counts = this.count(chapter);
    const k = (menu.touch ? 0.85 : 0.72) * hudFit;
    const places = {};
    ctx.save();
    for (const kind of ['rune', 'key', 'chest']) {
      let [had, total] = counts[kind];
      if (!total) continue;
      const flying = this.flights.filter((f) => f.kind === kind && clock - f.at < f.time);
      had -= flying.length;
      const age = clock - (this.landedAt[kind] ?? -9);
      const bump = age < 0.6 ? 1 - age / 0.6 : 0;
      const text = had + ' / ' + total;
      ctx.font = `700 ${Math.round(18 * k)}px "Segoe UI", Roboto, system-ui, sans-serif`;
      const width = Math.round(ctx.measureText(text).width + 40 * k), height = Math.round(32 * k);
      const icon = { x: x + 17 * k, y: middle };
      places[kind] = icon;
      ctx.save();
      ctx.globalAlpha = hudLight(this.lit[kind]?.from, this.lit[kind]?.until);
      ctx.translate(x + width / 2, middle);
      ctx.scale(1 + 0.3 * bump * bump, 1 + 0.3 * bump * bump);
      ctx.beginPath();
      ctx.roundRect(-width / 2, -height / 2, width, height, 9 * k);
      ctx.fillStyle = 'rgba(10, 13, 30, 0.92)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = had === total ? '#ffd682' : bump ? '#f1e8ff' : 'rgba(143, 180, 205, 0.55)';
      ctx.stroke();
      this.icon(ctx, kind, -width / 2 + 17 * k, 0, 11 * k, chapter * RUNES_PER_CHAPTER, { lit: had ? 1 : 0.55 });
      ctx.fillStyle = had === total ? '#ffe3a3' : had ? '#ffffff' : '#b9b4d6';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(text, -width / 2 + 31 * k, Math.round(6 * k));
      ctx.restore();
      if (bump) {
        const halo = kind === 'rune' ? runeStone(level.index)[3] : '255, 214, 130';
        ctx.strokeStyle = `rgba(${halo}, ${bump * hudShown})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(icon.x, middle, (14 + 30 * (1 - bump)) * k, 0, Math.PI * 2);
        ctx.stroke();
      }
      x += width + Math.round(8 * k + hudAir);
    }
    ctx.restore();
    const end = x;

    for (const f of this.flights) {
      const to = places[f.kind], u = (clock - f.at) / f.time;
      if (!to) continue;
      if (u < 1) this.drawFlight(f, u, to, 11 * k);
      else if (!f.landed) {
        f.landed = true;
        this.landedAt[f.kind] = clock;
        sound.play('checkpoint');
      }
    }
    this.flights = this.flights.filter((f) => !f.landed);
    return end;
  },

  // It lifts from its place and swells, turning, then sweeps up into the counter
  // in a ribbon of its own light.
  drawFlight(f, u, to, small) {
    const halo = f.kind === 'rune' ? runeStone(f.n)[3] : '255, 214, 130';
    const fromX = f.x - cameraX(), fromY = f.y + Math.round(rise);
    const ease = (v) => v * v * (3 - 2 * v);
    const LIFT_PART = 0.4;
    const liftX = fromX - 30, liftY = fromY + 46; // out in front of the door
    const at = (p) => {
      if (p < LIFT_PART) {
        const s = ease(p / LIFT_PART);
        return [fromX + (liftX - fromX) * s, fromY + (liftY - fromY) * s];
      }
      const s = ease((p - LIFT_PART) / (1 - LIFT_PART));
      const a = (1 - s) ** 2, b = 2 * s * (1 - s), c = s * s;
      return [a * liftX + b * (liftX - 40) + c * to.x, Math.max(view.top + 12, a * liftY + b * (liftY + 90) + c * to.y)];
    };
    const big = small * 2.6;
    const r = u < LIFT_PART ? small * 1.4 + (big - small * 1.4) * ease(u / LIFT_PART)
      : big + (small - big) * ease((u - LIFT_PART) / (1 - LIFT_PART));
    const [x, y] = at(u);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 26; i > 0; i--) { // the ribbon
      const p = u - i * 0.013;
      if (p <= 0) continue;
      const [px, py] = at(p);
      const fade = 1 - i / 27, wave = Math.sin(i * 0.55 - clock * 9) * 7 * (1 - fade);
      ctx.fillStyle = `rgba(${halo}, ${0.34 * fade})`;
      ctx.beginPath();
      ctx.arc(px + wave, py - wave, r * 0.55 * fade + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
    glow.addColorStop(0, `rgba(${halo}, 0.75)`);
    glow.addColorStop(1, `rgba(${halo}, 0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
    // Sparks circling it, and rays while it hangs in the air.
    for (let i = 0; i < 9; i++) {
      const a = clock * 2.6 + i * 0.7, d = r * (1.45 + 0.25 * Math.sin(clock * 3 + i));
      ctx.fillStyle = 'rgba(255, 250, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, 1 + (i % 3) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    const burst = Math.sin(Math.max(0, Math.min(1, u / LIFT_PART)) * Math.PI);
    ctx.strokeStyle = `rgba(${halo}, ${0.6 * burst})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + clock * 0.6;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3);
      ctx.lineTo(x + Math.cos(a) * r * (1.8 + burst), y + Math.sin(a) * r * (1.8 + burst));
      ctx.stroke();
    }
    ctx.restore();
    // It turns once about its upright as it rises.
    const spin = f.kind === 'rune' && u < LIFT_PART ? Math.cos(ease(u / LIFT_PART) * Math.PI * 2) : 1;
    this.icon(ctx, f.kind, x, y, r, f.n, { squash: Math.abs(spin) < 0.08 ? 0.08 : spin });
  },
};
