// The medallion: the hero's silhouette and, in a ring around it, the slots for
// orbs and tools, one to a chapter. One orb so far; nine slots wait, empty.
// The eye button beside the sound one (or H) fades the whole display away and
// back: headings, counters, arrows, and all but a trace of the buttons.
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

const ORB_SLOTS = 10;
const ORBS_HELD = 1;
const SLOT_RING = 42;  // how far out the slots sit
const SLOT_R = 7.5;
const BADGE_REACH = 51; // from the middle of the badge to its outer edge

function drawBadgeHero(c) {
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

// The ring's rightmost edge touches `right`. It is level with `middle`, or a
// little higher where it would otherwise run off the bottom of the screen.
function drawOrbSlots(right, middle, time) {
  const k = (menu.touch ? 0.95 : 0.8) * hudFit;
  const R = 30;
  const circle = (x, y, r, fill, stroke, width = 1.5) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
  };
  ctx.save();
  ctx.translate(right - BADGE_REACH * k, Math.min(middle, view.top + view.height - (BADGE_REACH + 6) * k));
  ctx.scale(k, k);

  circle(0, 0, R, 'rgba(10, 13, 30, 0.72)', 'rgba(191, 246, 246, 0.25)', 1);

  drawBadgeHero(ctx);

  // The slots, clockwise from the upper right: the first holds the orb.
  for (let i = 0; i < ORB_SLOTS; i++) {
    const a = -Math.PI * 0.3 + (i / ORB_SLOTS) * Math.PI * 2;
    const x = Math.cos(a) * SLOT_RING, y = Math.sin(a) * SLOT_RING;
    circle(x, y, SLOT_R, 'rgba(10, 13, 30, 0.95)', i < ORBS_HELD ? orbColour('body') : '#7d87a5', 2);
    if (i < ORBS_HELD) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 15);
      glow.addColorStop(0, orbColour('halo', 0.55 + 0.25 * pulse));
      glow.addColorStop(1, orbColour('halo', 0));
      circle(x, y, 15, glow);
      circle(x, y, 5.5, orbColour('body'));
      circle(x - 1.5, y - 1.5, 2.6, orbColour('shine'));
    } else if (i === 1 && level.heavy) {
      drawEmberOrb(ctx, x, y, 5.5, time);
    } else if (i === 1 && ceremony.earned()) { // owned, but of no use back here: grey
      // The same orb with its fire out: larger than its socket, pale enough to
      // read against the dark, its glass and glint still on it.
      const haze = ctx.createRadialGradient(x, y, 6, x, y, 17);
      haze.addColorStop(0, 'rgba(215, 220, 235, 0.45)');
      haze.addColorStop(1, 'rgba(215, 220, 235, 0)');
      circle(x, y, 17, haze);
      const stone = ctx.createRadialGradient(x - 1.4, y + 1, 0.4, x, y, 9);
      [[0, '#ffffff'], [0.3, '#dde0e9'], [0.62, '#b0b5c4'], [1, '#747a8b']]
        .forEach(([at, colour]) => stone.addColorStop(at, colour));
      circle(x, y, 9, stone, '#f0f2f8', 1.4);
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
      circle(x, y, 4.8, 'rgba(125, 135, 165, 0.22)', 'rgba(0, 0, 0, 0.6)', 1);
      ctx.strokeStyle = 'rgba(200, 210, 235, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, 4.8, 0.25, Math.PI * 0.75);
      ctx.stroke();
    }
  }
  if (level.heavy) { // a bright ring round the orb in hand
    const a = -Math.PI * 0.3 + ((orbs.selected === 'heavy' ? 1 : 0) / ORB_SLOTS) * Math.PI * 2;
    circle(Math.cos(a) * SLOT_RING, Math.sin(a) * SLOT_RING, SLOT_R + 4, null, '#ffffff', 2);
  }
  ctx.restore();
}
