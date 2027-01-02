// The medallion: the hero's silhouette and, in a ring around it, the slots for
// orbs and tools, one to a chapter. One orb so far; nine slots wait, empty.
// The eye button beside the sound one (or H) fades the whole display away and
// back: headings, counters, and all but a trace of the buttons. The arrows at
// the ways out stay: they are part of the way.
const HUD_SAVE = 'orbbound-hud';
const HUD_FADE_TIME = 0.45;
let hudHidden = false;
try { hudHidden = localStorage.getItem(HUD_SAVE) === 'off'; } catch {}
let hudShown = hudHidden ? 0 : 1; // how much of it is there now
let hudStepped = 0;

function showHud(shown) {
  hudHidden = !shown;
  try { localStorage.setItem(HUD_SAVE, shown ? 'on' : 'off'); } catch {}
  document.body.classList.toggle('clean', hudHidden);
  document.getElementById('hud-toggle').setAttribute('aria-pressed', String(hudHidden));
}

// Called once a frame.
function fadeHud(now) {
  const step = Math.min(0.1, (now - hudStepped) / 1000) / HUD_FADE_TIME;
  hudStepped = now;
  hudShown = hudHidden ? Math.max(0, hudShown - step) : Math.min(1, hudShown + step);
}

showHud(!hudHidden);
document.getElementById('hud-toggle').addEventListener('click', (e) => {
  e.currentTarget.blur(); // so Space jumps instead of pressing it again
  showHud(hudHidden);
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyH' && !e.repeat) showHud(hudHidden);
});

const ORB_SLOTS = 3; // one for each orb: Light on top, then Ember and Memory
const ORBS_HELD = 1;
const SLOT_RING = 50;  // how far out the slots sit
const SLOT_R = 9;  
const BADGE_REACH = 65; // from the middle of the badge to its outer edge
const badgeScale = () => (menu.touch ? 0.77 : 0.65) * hudFit;

function drawBadgeHero(c) {
  // His lantern on its stick, behind him: it is what says lamp keeper.
  const part = (d, fill, line, width) => {
    const path = new Path2D(d);
    if (fill) { c.fillStyle = fill; c.fill(path); }
    if (line) { c.strokeStyle = line; c.lineWidth = width; c.stroke(path); }
  };
  c.save();
  c.lineCap = c.lineJoin = 'round';
  part('M 9 17 L -20 -31', null, '#f4ecd8', 3);
  part('M -20 -31 Q -27 -41 -33 -31', null, '#f4ecd8', 2.4);
  part('M -37 -28 L -29 -28 L -31 -31 L -35 -31 Z', '#f4ecd8');
  part('M -36 -28 Q -40 -22 -36 -16 L -30 -16 Q -26 -22 -30 -28 Z', '#111a2e', '#f4ecd8', 2);
  part('M -33 -28 L -33 -16', null, '#f4ecd8', 1);
  part('M -38 -16 L -28 -16 L -29.5 -13 L -36.5 -13 Z', '#f4ecd8');
  c.restore();
  // The hero: pointed hood, two eyes, and a cloak torn by the wind.
  c.fillStyle = '#f4ecd8';
  c.beginPath(); // cloak
  c.moveTo(-7, -4);
  c.quadraticCurveTo(-13, 8, -23, 20);
  c.lineTo(-13, 18);
  c.lineTo(-15, 25);
  c.lineTo(-6, 20);
  c.lineTo(-3, 26);
  c.lineTo(2, 21);
  c.lineTo(11, 22);
  c.quadraticCurveTo(10, 8, 7, -3);
  c.closePath();
  c.fill();
  c.fillRect(-4, 19, 4, 9); // legs
  c.fillRect(4, 19, 4, 9);
  c.beginPath(); // hood, its point streaming back
  c.moveTo(-28, -17);
  c.quadraticCurveTo(-14, -20, -9, -27);
  c.bezierCurveTo(0, -36, 17, -30, 17, -15);
  c.bezierCurveTo(17, -2, 4, 2, -5, -2);
  c.quadraticCurveTo(-13, -8, -12, -13);
  c.quadraticCurveTo(-18, -16, -28, -17);
  c.fill();
  c.fillStyle = '#111a2e'; // the shadow under the hood
  c.beginPath();
  c.ellipse(6, -14, 8, 10, 0, 0, Math.PI * 2);
  c.fill();
  for (const x of [4, 10]) {
    c.fillStyle = '#e6fdff';
    c.beginPath();
    c.arc(x, -15, 1.7, 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = '#f4ecd8'; // the arm that throws
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(3, 3);
  c.lineTo(18, 9);
  c.stroke();
}

// The counters are cut from the same relic as the wheel: a gilded plaque with a
// point at its end, and its icon set in a socket that stands proud of it.
const PLATE_R = 18;    // the socket
const PLATE_TIP = 9;   // the point beyond the plaque
const plateWidth = (textWidth, k) => Math.round((PLATE_R * 2 + 7 + PLATE_TIP + 5) * k + textWidth);

// Drawn about the middle; returns where the socket and the text belong. The
// icon and the numbers go on top.
function drawCounterPlate(k, width, { halo, full, time, seed }) {
  const r = PLATE_R * k, left = -width / 2, right = width / 2, half = 13 * k;
  const socket = left + r, tip = right - PLATE_TIP * k;
  const breath = 0.5 + 0.5 * Math.sin(time * 2.4 + seed);
  const metal = ctx.createLinearGradient(left, -r, right, r);
  [[0, '#f6dca0'], [0.3, GOLD_DIM], [0.55, '#e7c27c'], [0.8, GOLD_DIM], [1, '#f0d190']]
    .forEach(([stop, colour]) => metal.addColorStop(stop, colour));
  const plaque = () => {
    ctx.beginPath();
    ctx.moveTo(socket, -half);
    ctx.lineTo(tip - 4 * k, -half);
    ctx.lineTo(right, 0);
    ctx.lineTo(tip - 4 * k, half);
    ctx.lineTo(socket, half);
    ctx.closePath();
  };

  ctx.lineJoin = 'round';
  const night = ctx.createLinearGradient(0, -half, 0, half);
  night.addColorStop(0, 'rgba(46, 55, 102, 0.95)');
  night.addColorStop(1, 'rgba(8, 10, 24, 0.95)');
  plaque();
  ctx.shadowColor = 'rgba(' + halo + ', ' + ((full ? 0.75 : 0.35) + 0.2 * breath) + ')';
  ctx.shadowBlur = (full ? 13 : 8) * view.scale;
  ctx.fillStyle = night;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#1b1308';
  ctx.lineWidth = 4 * k;
  ctx.stroke();
  ctx.strokeStyle = metal;
  ctx.lineWidth = 2 * k;
  ctx.stroke();

  // A glint that crosses the plaque now and then.
  const sweep = (time * 0.35 + seed * 0.27) % 1;
  if (sweep < 0.4) {
    const x = socket + (tip - socket) * (sweep / 0.4);
    ctx.save();
    plaque();
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 246, 210, ' + 0.22 * Math.sin(Math.PI * sweep / 0.4) + ')';
    ctx.beginPath();
    ctx.moveTo(x - 2 * k, -half);
    ctx.lineTo(x + 5 * k, -half);
    ctx.lineTo(x - 3 * k, half);
    ctx.lineTo(x - 10 * k, half);
    ctx.fill();
    ctx.restore();
  }

  // The socket: gold rim, four claws and a ring of marks slowly turning.
  const glow = ctx.createRadialGradient(socket, 0, 1, socket, 0, r);
  glow.addColorStop(0, 'rgba(' + halo + ', ' + (0.3 + 0.2 * breath) + ')');
  glow.addColorStop(1, 'rgba(10, 13, 30, 0)');
  hudCircle(socket, 0, r, '#0a0d1e', '#1b1308', 4.5 * k);
  hudCircle(socket, 0, r, glow, metal, 2.2 * k);
  ctx.strokeStyle = 'rgba(217, 178, 106, 0.65)';
  ctx.lineWidth = 1.6 * k;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = time * 0.3 + i * TAU / 10;
    ctx.moveTo(socket + Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74);
    ctx.lineTo(socket + Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86);
  }
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    hudCircle(socket + Math.cos(a) * r, Math.sin(a) * r, 2 * k, '#f6dca0', '#1b1308', k);
  }
  return { socket, text: left + r * 2 + 5 * k };
}

// Two motes lifting off the socket, drawn over the icon.
function drawPlateSparks(x, k, halo, time, seed) {
  for (let i = 0; i < 2; i++) {
    const t = (time * 0.45 + i * 0.5 + seed * 0.31) % 1;
    const at = x + Math.sin(i * 3 + seed + time) * 11 * k;
    hudCircle(at, (12 - 34 * t) * k, (1.5 - t) * k, 'rgba(' + halo + ', ' + Math.sin(Math.PI * t) + ')');
  }
}

// The wheel is a relic of its own: the hero in the middle, a turning band of
// runes well clear of the figure, and the sockets set into a gilded ring.
const GOLD = '#d9b26a';
const GOLD_DIM = '#7a5c33';
const TAU = Math.PI * 2;
const slotAngle = (i) => -Math.PI / 2 + (i / ORB_SLOTS) * TAU;
const wheel = { out: false, flareAt: -9 }; // the orb in hand, last time drawn

function hudCircle(x, y, r, fill, stroke, width = 1.5) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

function hudGlow(x, y, r, inner, outer, from = 0) {
  const g = ctx.createRadialGradient(x, y, from, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  hudCircle(x, y, r, g);
}

function hudArc(r, from, to, stroke, width) {
  ctx.beginPath();
  ctx.arc(0, 0, r, from, to);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}

// The medallion behind the figure.
function drawWheelBody(time) {
  const breath = 0.5 + 0.5 * Math.sin(time * 1.6);
  hudGlow(0, 0, 66, orbColour('halo', 0.2 + 0.1 * breath), orbColour('halo', 0), 36);

  const night = ctx.createRadialGradient(0, -6, 4, 0, 0, SLOT_RING);
  night.addColorStop(0, 'rgba(52, 62, 112, 0.92)');
  night.addColorStop(0.55, 'rgba(18, 23, 50, 0.9)');
  night.addColorStop(1, 'rgba(7, 9, 22, 0.9)');
  hudCircle(0, 0, SLOT_RING, night);

  // Slow light turning behind the figure, and sparks rising through it.
  ctx.save();
  ctx.rotate(time * 0.22);
  ctx.fillStyle = orbColour('halo', 0.09);
  for (let i = 0; i < 6; i++) {
    ctx.rotate(TAU / 6);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 31, -0.16, 0.16);
    ctx.fill();
  }
  ctx.restore();
  for (let i = 0; i < 7; i++) {
    const t = (time * (0.18 + (i % 3) * 0.05) + i * 0.37) % 1;
    const x = Math.sin(i * 2.4 + time * 0.7) * (8 + (i * 5) % 19);
    ctx.globalAlpha = hudShown * Math.sin(Math.PI * t) * 0.9;
    hudCircle(x, 26 - t * 52, 0.7 + (i % 2) * 0.5, orbColour('shine'));
  }
  ctx.globalAlpha = hudShown;

  // The rune band, turning the other way.
  hudArc(31.5, 0, TAU, 'rgba(217, 178, 106, 0.45)', 0.8);
  hudArc(40.5, 0, TAU, 'rgba(217, 178, 106, 0.3)', 0.8);
  ctx.save();
  ctx.rotate(-time * 0.12);
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const lit = Math.max(0, Math.sin(time * 1.8 - i * TAU / 8)); // a light runs round them
    ctx.save();
    ctx.rotate(i * TAU / 16);
    ctx.translate(0, -36);
    ctx.strokeStyle = lit > 0.6 ? orbColour('shine') : 'rgba(217, 178, 106, ' + (0.45 + 0.4 * lit) + ')';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -2.8);
    ctx.lineTo(0, 2.8);
    const side = i % 2 ? 2 : -2;
    ctx.moveTo(0, -2.8 + (i % 3) * 1.4);
    ctx.lineTo(side, -0.6 + (i % 3) * 1.2);
    if (i % 4 > 1) { ctx.moveTo(0, 0.6); ctx.lineTo(-side, 2.6); }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

// The gilded ring the sockets sit in, with a point between each pair.
function drawWheelRing(time) {
  for (let i = 0; i < ORB_SLOTS * 4; i++) {
    ctx.save();
    ctx.rotate(slotAngle((i + 0.5) / 4));
    const long = i % 2 === 0 ? 14 : 9;
    ctx.beginPath();
    ctx.moveTo(SLOT_RING + long, 0);
    ctx.lineTo(SLOT_RING + 1, 3.4);
    ctx.lineTo(SLOT_RING - 4, 0);
    ctx.lineTo(SLOT_RING + 1, -3.4);
    ctx.closePath();
    ctx.fillStyle = GOLD;
    ctx.fill();
    ctx.strokeStyle = '#3a2a16';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  const metal = ctx.createLinearGradient(-SLOT_RING, -SLOT_RING, SLOT_RING, SLOT_RING);
  [[0, '#f6dca0'], [0.3, GOLD_DIM], [0.55, '#e7c27c'], [0.8, GOLD_DIM], [1, '#d9b26a']]
    .forEach(([stop, colour]) => metal.addColorStop(stop, colour));
  hudArc(SLOT_RING, 0, TAU, '#1b1308', 5.5);
  hudArc(SLOT_RING, 0, TAU, metal, 3.2);
  // A glint that travels round the gold.
  const sweep = time * 0.9;
  hudArc(SLOT_RING, sweep, sweep + 0.5, 'rgba(255, 250, 225, 0.65)', 1.4);
}

function drawSocket(x, y, lit) {
  hudCircle(x, y, SLOT_R + 1.6, '#1b1308');
  hudCircle(x, y, SLOT_R, 'rgba(10, 13, 30, 0.97)', lit ? GOLD : GOLD_DIM, 1.8);
  ctx.fillStyle = lit ? '#f6dca0' : GOLD_DIM; // the claws that hold the stone
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4;
    hudCircle(x + Math.cos(a) * SLOT_R, y + Math.sin(a) * SLOT_R, 1.3, ctx.fillStyle);
  }
}

// The first orb: burning in its socket while in hand, only an echo once thrown.
function drawFirstOrb(x, y, time) {
  const out = orb.state !== 'held';
  if (wheel.out !== out) wheel.flareAt = time; // thrown, or home again
  wheel.out = out;
  if (out) {
    hudCircle(x, y, 3.4, orbColour('halo', 0.45));
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = time * 3 + k * TAU / 3;
      ctx.moveTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6);
      ctx.arc(x, y, 6, a, a + 1.1);
    }
    ctx.strokeStyle = orbColour('body');
    ctx.lineWidth = 1.2;
    ctx.stroke();
    return;
  }
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
  hudGlow(x, y, 19, orbColour('halo', 0.7 + 0.25 * pulse), orbColour('halo', 0));
  hudCircle(x, y, 6.8, orbColour('body'));
  hudCircle(x - 1.9, y - 1.9, 3.2, orbColour('shine'));
}

// Where the badge was last drawn, so that a click or a tap on it switches orbs.
// With only one orb there is nothing to switch, and it is left to aim through.
const orbBadge = {
  at: null,
  tap(point) {
    const at = this.at;
    if (!at || !point || !hudShown || !level.heavy || Math.hypot(point.x - at.x, point.y - at.y) > at.r) return false;
    orbs.swap();
    return true;
  },
};

// One light circling the Light Orb for each power it has learned, as round the
// orb in play: on the badges and the Relics screen.
function drawUpgradeLights(c, x, y, wide, high, size, time) {
  const learned = BRANCHES[0].powers.filter((p) => vault.has(p));
  learned.forEach((power, n) => {
    const a = time * 2.6 + (n / learned.length) * Math.PI * 2;
    const px = x + Math.cos(a) * wide, py = y + Math.sin(a) * high;
    const glow = c.createRadialGradient(px, py, 0, px, py, size * 2.5);
    glow.addColorStop(0, 'rgba(255, 228, 160, 0.9)');
    glow.addColorStop(1, 'rgba(255, 228, 160, 0)');
    for (const [r, fill] of [[size * 2.5, glow], [size, '#fff6d0']]) {
      c.fillStyle = fill;
      c.beginPath();
      c.arc(px, py, r, 0, Math.PI * 2);
      c.fill();
    }
  });
}

// The middle of the badge: the orb you have chosen, and a beam to its seat.
// Once it is thrown only a dashed ring is left where it was.
const SWING = 0.3; // seconds for the beam to cross to the other seat
function drawChosen(time) {
  const ember = level.heavy && orbs.selected === 'heavy';
  const colour = (alpha) => ember ? `rgba(255, 196, 120, ${alpha})` : orbColour('halo', alpha);
  const to = slotAngle(ember ? 1 : 0);
  const k = Math.min(1, (time - (heavy.swappedAt ?? -9)) / SWING);
  let angle = to;
  if (level.heavy && k >= 0 && k < 1) {
    const from = slotAngle(ember ? 0 : 1);
    const turn = ((from - to) % TAU + TAU * 1.5) % TAU - TAU / 2; // the short way
    angle = to + turn * (1 - k) ** 3;
  }

  ctx.save();
  ctx.rotate(angle);
  const shade = ctx.createLinearGradient(18, 0, 41, 0);
  shade.addColorStop(0, colour(0));
  shade.addColorStop(1, colour(1));
  ctx.fillStyle = shade;
  for (const [wide, strength] of [[13, 0.3], [6, 0.6], [2, 1]]) { // glow, body, core
    ctx.globalAlpha = hudShown * strength;
    ctx.beginPath();
    ctx.moveTo(18, -0.5);
    ctx.lineTo(41, -wide / 2);
    ctx.lineTo(41, wide / 2);
    ctx.lineTo(18, 0.5);
    ctx.fill();
  }
  ctx.globalAlpha = hudShown;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(44, 0);
  ctx.lineTo(38, -3.5);
  ctx.lineTo(34, 0);
  ctx.lineTo(38, 3.5);
  ctx.fill();
  ctx.restore();

  const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
  if (orbs.active().state !== 'held') {
    hudCircle(0, 0, 8, colour(0.35));
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -time * 8;
    hudCircle(0, 0, 19, null, colour(0.9), 2);
    ctx.restore();
  } else if (ember) {
    hudGlow(0, 0, 23, `rgba(255, 140, 60, ${0.55 + 0.2 * pulse})`, 'rgba(255, 140, 60, 0)');
    drawEmberOrb(ctx, 0, 0, 14, time, true);
  } else {
    hudGlow(0, 0, 34, colour(0.7 + 0.2 * pulse), colour(0));
    hudCircle(0, 0, 19, orbColour('body'));
    hudCircle(-5, -5, 9, orbColour('shine'));
    drawUpgradeLights(ctx, 0, 0, 29, 18, 2.8, time);
  }
}

// The ring's rightmost edge touches `right`. It is level with `middle`, or a
// little higher where it would otherwise run off the bottom of the screen.
function drawOrbSlots(right, middle, time) {
  // Not drawn at all while hidden: Safari lets some of it show at no opacity.
  if (!hudShown) return;
  const k = badgeScale();
  ctx.save();
  ctx.translate(right - BADGE_REACH * k, Math.min(middle, view.top + view.height - (BADGE_REACH + 6) * k));
  ctx.scale(k, k);
  orbBadge.at = { x: right - BADGE_REACH * k, y: Math.min(middle, view.top + view.height - (BADGE_REACH + 6) * k), r: BADGE_REACH * k };
  drawBadge(time);
  ctx.restore();
}

// The same badge on a canvas of its own, for the Relics button on the menu: it
// shows what will be in hand when play goes on.
function paintMenuBadge(target, time) {
  paintOnBadge(target, () => drawBadge(time));
}

// The Powers button beside it: the same rim, with the tree inside.
function paintPowersBadge(target, time) {
  paintOnBadge(target, () => {
    drawWheelBody(time);
    drawWheelRing(time);
    ctx.save();
    ctx.scale(1.95, 1.95);
    ctx.translate(0, -1.5);
    powerTree.badge(ctx, time);
    ctx.restore();
  });
}

function paintOnBadge(target, draw) {
  const game = ctx, shown = hudShown;
  ctx = target.getContext('2d');
  hudShown = 1;
  const k = target.width / (2 * BADGE_REACH);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, target.width, target.height);
  ctx.setTransform(k, 0, 0, k, target.width / 2, target.height / 2);
  draw();
  ctx = game;
  hudShown = shown;
}

// Drawn about its own middle.
function drawBadge(time) {
  drawWheelBody(time);
  drawChosen(time);

  drawWheelRing(time);

  // The slots, clockwise from the top: the first holds the orb.
  for (let i = 0; i < ORB_SLOTS; i++) {
    const a = slotAngle(i);
    const x = Math.cos(a) * SLOT_RING, y = Math.sin(a) * SLOT_RING;
    const heavySlot = i === 1 && (level.heavy || ceremony.earned());
    const memorySlot = i === 2 && ceremony.remembers();
    drawSocket(x, y, i < ORBS_HELD || heavySlot || memorySlot);
    if (i < ORBS_HELD) {
      drawFirstOrb(x, y, time);
    } else if (i === 1 && level.heavy) {
      hudGlow(x, y, 17, 'rgba(255, 140, 60, 0.6)', 'rgba(255, 140, 60, 0)');
      drawEmberOrb(ctx, x, y, 5.6, time, true);
    } else if (memorySlot || (i === 1 && ceremony.earned())) { // owned, but of no use here: grey
      // The same orb with its fire out: larger than its socket, pale enough to
      // read against the dark, its glass and glint still on it.
      const haze = ctx.createRadialGradient(x, y, 6, x, y, 17);
      haze.addColorStop(0, 'rgba(215, 220, 235, 0.45)');
      haze.addColorStop(1, 'rgba(215, 220, 235, 0)');
      hudCircle(x, y, 17, haze);
      const stone = ctx.createRadialGradient(x - 1.4, y + 1, 0.4, x, y, 9);
      [[0, '#ffffff'], [0.3, '#dde0e9'], [0.62, '#b0b5c4'], [1, '#747a8b']]
        .forEach(([at, colour]) => stone.addColorStop(at, colour));
      hudCircle(x, y, 9, stone, '#f0f2f8', 1.4);
      ctx.strokeStyle = 'rgba(70, 74, 90, 0.7)'; // where the fire was
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, 6, Math.PI * 0.12, Math.PI * 0.82);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(x - 3.4, y - 3.8, 2.4, 1.4, -0.7, 0, Math.PI * 2);
      ctx.fill();
    } else { // an empty socket: a dim hollow with a shine on its lower lip
      hudCircle(x, y, 4.8, 'rgba(125, 135, 165, 0.22)', 'rgba(0, 0, 0, 0.6)', 1);
      ctx.strokeStyle = 'rgba(200, 210, 235, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, 4.8, 0.25, Math.PI * 0.75);
      ctx.stroke();
    }
  }

  // Which orb is in hand: a turning halo, when there is a choice to show.
  const chosen = level.heavy && orbs.selected === 'heavy' ? 1 : 0;
  const cx = Math.cos(slotAngle(chosen)) * SLOT_RING, cy = Math.sin(slotAngle(chosen)) * SLOT_RING;
  if (level.heavy) {
    hudCircle(cx, cy, SLOT_R + 4.2, null, 'rgba(255, 255, 255, 0.35)', 1);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    for (let n = 0; n < 3; n++) {
      const a = time * 2 + n * TAU / 3;
      ctx.beginPath();
      ctx.arc(cx, cy, SLOT_R + 4.2, a, a + 1.2);
      ctx.stroke();
    }
  }

  // A ring of light bursts out on a throw, a return or a swap.
  const since = Math.min(time - wheel.flareAt, time - (heavy.swappedAt ?? -9));
  if (since >= 0 && since < 0.45) {
    const p = since / 0.45;
    ctx.globalAlpha = hudShown * (1 - p);
    hudCircle(cx, cy, SLOT_R + 3 + 16 * p, null, chosen ? '#ffb066' : orbColour('shine'), 3 * (1 - p) + 0.5);
    ctx.globalAlpha = hudShown;
  }
}
