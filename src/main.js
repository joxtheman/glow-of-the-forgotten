// A room for trying things out, which is not part of the game: only there when
// its file is (see index.html).
const sideRoom = typeof thread === 'undefined' ? null : thread;

const canvas = document.getElementById('game');
let ctx = canvas.getContext('2d'); // lent to the menu's badge (hud.js)
const STEP = 1 / 120; // fixed physics step, so the feel doesn't depend on frame rate

// The part of the world on screen, in game units. On a computer it is always
// 960 x 540; on a phone it grows to fill the whole screen.
const view = { width: 960, height: 540, top: 0, scale: 1, safeLeft: 0 };
const BUTTONS = 70;  // screen pixels at the bottom of a phone for the circles
const FLOOR = 450;   // this much of the level, from the top, stays above them
const MIN_VIEW = 900; // never show less of the level's width than this
const LIFT = 36;      // screen pixels the level is raised, showing more floor below

let last = performance.now();
let pending = 0;
let clock = 0; // seconds of play; it drives every animation, so a pause freezes them
let sinceFound = 0; // seconds since the level's memory was picked up
const MESSAGE_SECONDS = 5.6; // a memory's words start to fade out at 5 s
let titleTime = null; // seconds into the level's title card, or null
let fromBlack = false; // the card also fades in from black after walking out
const TITLE_SECONDS = 3.2;
const SAVE_KEY = 'orbbound-level';
const UNLOCK_KEY = 'orbbound-unlocked';
let unlocked = 0; // the furthest level that can be played

function frame(now) {
  // Cap the gap so a background tab doesn't teleport the player.
  pending += Math.min((now - last) / 1000, 0.1);
  last = now;
  if (menu.paused) pending = 0;
  while (pending >= STEP) {
    if (waking.touring) input.clear(); // the hero watches the road wake
    if (passage.dir) input.clear(); // the doorway walks the hero itself
    if (dome.looking) { // the view has drawn back: he stands and looks
      if (input.direction || input.consumeJump() || input.consumeThrow() || input.consumeRecall()) dome.hurry();
      input.clear();
    }
    if (maps.busy) input.clear(); // he is going through a door
    if (nursery.watching) { // she is walking home, to show him
      if (input.consumeJump() || input.consumeThrow()) nursery.hurry();
      input.clear();
    }
    if (printing.watching) { // she is showing him what the press does
      if (input.consumeJump() || input.consumeThrow()) printing.hurry();
      input.clear();
    }
    if (maps.watching) { // she is showing him what the Dividers do
      if (input.consumeJump() || input.consumeThrow()) maps.hurry();
      input.clear();
    }
    maps.update(STEP);
    printing.update(STEP);
    nursery.update(STEP);
    lamp.update(STEP);
    inkwells.update(STEP);
    player.update(STEP);
    sideRoom?.ride(STEP);
    passage.update(STEP);
    if (!level.relic && !waking.orbless) { // the Lamp House is walked with empty hands
      orbs.update();
      orb.update(STEP);
      heavy.update(STEP);
    }
    sideRoom?.update(STEP);
    ink.update(STEP);
    library.update(STEP);
    enemies.update(STEP);
    objects.update();
    deep.update(STEP);
    if (!level.relic) gate.update(STEP);
    vault.update();
    debris.update(STEP);
    sound.update();
    waking.update();
    dome.update(STEP);
    followUp(STEP);
    pending -= STEP;
    clock += STEP;
    if (titleTime !== null && (titleTime += STEP) > TITLE_SECONDS) titleTime = null;
    if (objects.memoryFound) sinceFound += STEP;
    if (level.relic) leaveRelicRoom();
    else if (level.index > 0 && player.x + player.w <= 0) {
      returnToPreviousLevel();
      pending = 0;
    }
  }
  fadeHud(now);
  inkwells.chrome();
  // A tap on a phone recalls the selected orb, so the recall button is there
  // only when the other one is out.
  const other = orbs.active() === orb ? heavy : orb;
  document.body.classList.toggle('orb-away', other.state === 'flying' || other.state === 'resting');
  draw();
  requestAnimationFrame(frame);
}

// Size the canvas and work out how much of the world it shows.
function fit() {
  let width = 960, height = 540, top = 0, scale = 1, safeLeft = 0;
  const touch = document.body.classList.contains('touch');
  // On a phone the picture is exactly the screen. It is measured from the window,
  // not the page layout, which some phone browsers make taller than the screen.
  const box = { width: window.innerWidth, height: window.innerHeight };
  const style = { width: touch ? box.width + 'px' : '', height: touch ? box.height + 'px' : '' };
  if (canvas.style.width !== style.width || canvas.style.height !== style.height) Object.assign(canvas.style, style);
  if (touch && box.width && box.height) {
    const edge = getComputedStyle(document.querySelector('#pad button'));
    const room = box.height - BUTTONS - (parseFloat(edge.bottom) || 0);
    const zoom = Math.max(0.2, Math.min(room / FLOOR, box.width / MIN_VIEW));
    width = box.width / zoom;
    height = box.height / zoom;
    // Spare room is mostly ceiling. The lift never cuts far into the level.
    top = Math.min(50, LIFT / zoom - Math.max(0, room / zoom - FLOOR) * 0.6);
    if (level.relic) top = Math.min(0, top); // its lamps hang high: trim nothing
    scale = zoom * Math.min(window.devicePixelRatio || 1, 2);
    safeLeft = (parseFloat(edge.left) || 0) / zoom;
  } else if (!touch) {
    // Draw at the size it is shown, pixel for pixel: stretching or shrinking
    // a fixed 960 by 540 picture makes it soft.
    const shown = canvas.getBoundingClientRect().width;
    if (shown) scale = (shown / width) * Math.min(window.devicePixelRatio || 1, 2);
  }
  Object.assign(view, { width, height, top, scale, safeLeft });
  const w = Math.round(width * scale), h = Math.round(height * scale);
  if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
}

// Inside a tower the view follows the hero up: how far it has risen.
let rise = 0;
// The leaves at the foot of the screen belong to the street. They fade as the
// view goes down, and return only once the hero stands up there again.
let footLeaves = 1, below = false;
let stoodAt = 0; // where the hero last stood, or has since fallen to
function followUp(dt) {
  const tower = level.climb, middle = player.x + player.w / 2;
  const inside = tower && middle > tower.left && middle < tower.right;
  let target = inside ? Math.max(0, Math.min(tower.height, 260 - player.y)) : 0;
  // A door on high ground: look up far enough to see all of it.
  if (player.x > gate.x - 420 && player.y < gate.floor) {
    // Its rune must clear the top edge, and on a phone the buttons there.
    const crown = gate.floor - gate.height - 27 - view.top - (menu.touch ? 72 : 14);
    target = Math.max(target, 320 - gate.floor, -crown);
  }
  // A fragment near the top of the screen is easy to miss: as the hero comes
  // near, look up until there is sky over it. Never so far as to bury the floor
  // under the buttons.
  level.fragments?.spots.forEach((_, i) => {
    if (objects.hasFragment(i)) return;
    const { x, y } = objects.fragmentAt(i);
    if (y >= 0 && y < player.y && Math.abs(x - middle) < 460) target = Math.max(target, Math.min(70, 70 + view.top - y));
  });
  // Down in a cellar the view goes with them, until its floor stands where the
  // ground does. A jump leaves it still: it moves on a landing or a fall.
  const cellar = level.cellar, feet = player.y + player.h;
  if (player.grounded || feet > stoodAt) stoodAt = feet;
  if (cellar && middle > cellar.left && middle < cellar.right + 40 && stoodAt > 480) {
    target = -Math.min(cellar.floor - 440, stoodAt - 440);
  }
  if (level.printing) target = Math.max(target, printing.rise()); // up on the paper loft
  if (level.nursery) target = Math.max(target, nursery.rise()); // high on a child\u2019s way
  // A stretch of high road with something to see above it.
  const out = level.lookout;
  if (out && middle > out.left && middle < out.right && stoodAt <= out.under) target = Math.max(target, out.rise + Math.max(0, view.top) * 0.8); // (a phone trims the top)
  // A tower is seen a floor at a time: the floor he last stood on, where the street's would be.
  if (level.storeys) {
    target = 440 - level.storeys[storeyOf(stoodAt)];
    if (player.x > gate.x - 420 && player.y < gate.floor) target = Math.max(target, 320 - gate.floor);
    target = lamp.lift(target);
  }
  const falling = !player.dead && player.vy > 300; // keep a falling hero in sight
  rise += (target - rise) * Math.min(1, dt * (falling ? 16 : 5));
  if (cellar && middle > cellar.left && middle < cellar.right && feet > 480) below = true;
  else if (!cellar || (player.grounded && !player.dead && feet <= 441)) below = false;
  footLeaves = below ? Math.max(0, Math.min(footLeaves, 1 + rise / 100)) : Math.min(1, footLeaves + dt * 2);
}

function cameraX() {
  // A phone keeps the hero towards the left, to show more of what is ahead.
  const share = document.body.classList.contains('touch') ? 0.33 : 0.5;
  // A room narrower than the screen stands in the middle of it.
  if (level.relic && view.width > level.width) return Math.round((level.width - view.width) / 2);
  const mine = Math.round(Math.max(0, Math.min(
    player.x + player.w / 2 - view.width * share,
    level.width - view.width)));
  return waking.camera(mine) ?? mine;
}

function draw() {
  fit();
  if (art.stale()) art.repaint();
  const camera = cameraX();

  ctx.setTransform(view.scale, 0, 0, view.scale, 0, -view.top * view.scale);
  ctx.clearRect(0, view.top, view.width, view.height);
  const time = clock;
  const up = Math.round(rise);
  if (!level.relic) {
    art.back(ctx, camera, time, up);
    library.air(ctx, camera, time);
    lighting.draw(ctx, camera, up, time); // on the city and the stone, before anything alive
  }
  ctx.save();
  ctx.translate(-camera, up);

  if (level.relic) ceremony.backdrop(ctx, time, camera, camera + view.width, view.top);
  else {
    waking.under(ctx, camera, up, time);
    maps.under(ctx, time);
    printing.under(ctx, time);
    nursery.under(ctx, time);
    lamp.under(ctx, time);
    art.objects(ctx, time);
    vault.draw(ctx, time);
    gate.draw(ctx, time);
  }

  for (const c of level.checkpoints) {
    art.lamp(ctx, c.x, c.y, player.checkpoint === c, player.lit.get(c), time);
  }

  ctx.fillStyle = '#9a9ca6';
  ctx.font = '16px system-ui, sans-serif';
  ctx.strokeStyle = '#111a2e'; // dark edge keeps signs readable over scenery
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.globalAlpha = waking.signsShown();
  for (const sign of level.signs) {
    // A level once passed has taught what it had to: its hints stay away.
    if (waking.hides(sign) || objects.doorOpened(level.index)) continue;
    const s = sign;
    const text = t((menu.touch && s.touch) || s.text);
    ctx.strokeText(text, s.x, s.y);
    ctx.fillStyle = '#e4ddc9';
    ctx.fillText(text, s.x, s.y);
  }
  ctx.globalAlpha = 1;

  library.draw(ctx, time);
  deep.draw(ctx, time);
  inkwells.fixtures(ctx, time);
  maps.fixtures(ctx, time);
  printing.fixtures(ctx, time);
  nursery.fixtures(ctx, time);
  lamp.fixtures(ctx, time);
  sideRoom?.draw(ctx, time);
  art.enemies(ctx, time);
  debris.draw(ctx);
  passage.marks(ctx, clock);
  if (!player.dead) passage.within(ctx, drawPlayer);
  if (!level.relic) {
    // Turned away or towards us, the hero holds the orb out of sight.
    if (passage.view === 'side') {
      if (!waking.orbless) passage.within(ctx, drawOrb);
      drawCargo(clock);
    }
    waking.over(ctx, time);
    inkwells.over(ctx, time);
    maps.over(ctx, time);
    printing.over(ctx, time);
    nursery.over(ctx, time);
    lamp.over(ctx, time);
    const glanced = (clock - orb.glancedAt) / 0.3; // gold struck off armour
    if (glanced >= 0 && glanced < 1) {
      const { x, y } = orb.hitAt;
      ctx.strokeStyle = `rgba(255, 224, 140, ${1 - glanced})`;
      ctx.lineWidth = 3 * (1 - glanced) + 0.5;
      for (let n = 0; n < 8; n++) {
        const a = (n / 8) * Math.PI * 2, near = 6 + 22 * glanced, far = near + 9 * (1 - glanced);
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * near, y + Math.sin(a) * near);
        ctx.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
        ctx.stroke();
      }
    }
    if (passage.view === 'side') heavy.draw(ctx, time);
    if (level.heavy && heavy.state === 'broken') drawGathering(heavy, emberColour);
    const back = clock - (heavy.reformedAt ?? -9); // just back together: a flash and a ring
    if (level.heavy && heavy.state === 'held' && orbs.selected === 'heavy' && !player.dead && back >= 0 && back < 0.45) {
      const { x, y } = orb.hand(), k = back / 0.45;
      ctx.strokeStyle = emberColour('shine', 1 - k);
      ctx.lineWidth = 3 * (1 - k) + 0.5;
      ctx.beginPath();
      ctx.arc(x, y, 8 + 52 * k, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ink.draw(ctx, time); // over the orbs, so what sinks goes under
  deep.front(ctx, time);
  if (!level.relic) gate.front(ctx, time);
  maps.veil(ctx); // the breath of dark going through a back-wall door
  ctx.restore();
  if (level.dark) drawDark(camera, up, time);
  if (objects.wall) drawCollapse(camera, up, time);
  if (!level.relic) art.frame(ctx, camera, up);
  passage.shade(ctx);
  dome.vista(ctx, camera);
  // Signs and the aim path stay on top of the leaves and grain.
  ctx.save();
  ctx.translate(-camera, up);
  if (!level.relic && !dome.looking) drawAim();
  else canvas.style.cursor = 'default';
  ctx.restore();

  // Read out once; after that it is in Memories.
  if (objects.memoryFound && !objects.revisit && !menu.paused) {
    ctx.globalAlpha = messageFade(sinceFound);
    drawMemory(t(level.memory.text), view.top + 92, '#ffe3a3');
    ctx.globalAlpha = 1;
  }
  const found = waking.words();
  if (found && !menu.paused) {
    ctx.globalAlpha = found[1];
    drawMemory(found[0], view.top + 92, '#bff6f6');
    ctx.globalAlpha = 1;
  }
  // What the door asks for, or why it stays shut: up where all words are read.
  if (gate.warning > 0 && !menu.paused) {
    ctx.globalAlpha = gate.warning;
    drawMemory(gate.told === 'hint'
      ? t('Aim at a hollow to give back what you remember.')
      : t('The door opens only to a whole memory. Go back and find its shards.'), view.top + 92, '#bff6f6');
    ctx.globalAlpha = 1;
  }
  // An arrow at the way back. The way on is the door itself (passage.js).
  if (level.index > 0 && camera === 0 && !level.relic) drawArrow(time, -1);
  if (level.relic) for (const side of [-1, 1]) drawArrow(time, side, camera); // the house opens both ways
  drawLevelName();
}

// The dark of the mine: a black sheet with holes where there is light. It is
// painted small and stretched, which is cheap and keeps its edges soft.
const darkness = document.createElement('canvas');
function drawDark(camera, up, time) {
  const w = Math.ceil(view.width / 2), h = Math.ceil(view.height / 2);
  if (darkness.width !== w || darkness.height !== h) Object.assign(darkness, { width: w, height: h });
  const g = darkness.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(3, 3, 9, 0.965)';
  g.fillRect(0, 0, w, h);
  g.setTransform(0.5, 0, 0, 0.5, -camera / 2, (up - view.top) / 2);
  g.globalCompositeOperation = 'destination-out';
  const light = (x, y, r, strength = 1) => {
    const hole = g.createRadialGradient(x, y, r * 0.35, x, y, r);
    hole.addColorStop(0, 'rgba(0, 0, 0, ' + strength + ')');
    hole.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = hole;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const lamp = orb.state === 'held' ? orb.origin() : orb;
  if (orb.state !== 'broken') light(lamp.x, lamp.y, lightRadius() * 1.45);
  if (!player.dead) light(player.x + player.w / 2, player.y + player.h / 2, 55, 0.9);
  if (debris.orbBurst) light(debris.orbBurst.x, debris.orbBurst.y, 110, 0.8 * Math.max(0, 1 - debris.orbBurst.age));
  for (const s of [...orb.gathering(), ...heavy.gathering()]) light(s.x, s.y, 24, 0.85 * s.alpha);
  for (const c of objects.crystals) {
    if (c.left > 0) light(c.x, c.y, 200 * Math.min(1, 0.4 + c.left / 2));
    else light(c.x, c.y - 6, 46, 0.75); // its heart, to aim at
  }
  for (const c of level.checkpoints) { // where they hide, an unlit one has no glow
    if (player.lit.has(c)) light(c.x + 12, c.y - 30, 120, 0.85);
    else if (!level.hiddenLamps) light(c.x + 12, c.y - 30, 55, 0.85);
  }
  for (const [sx, sy, sw] of level.switches) light(sx + sw / 2, sy, 45, 0.6);
  level.fragments?.spots.forEach((s, i) => { if (!objects.hasFragment(i)) light(s[0], s[1], 40, 0.75); });
  light(gate.x, gate.floor - 80, 150, 0.8);
  for (const m of waking.lamps()) light(m.x, m.y + 30, 170, 0.85 * m.lit);
  ctx.drawImage(darkness, 0, view.top, view.width, view.height);

  // What shows in the dark all the same: the signs, and swallowed lights.
  ctx.save();
  ctx.translate(-camera, up);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(228, 221, 201, 0.85)';
  if (waking.hides()) waking.hint(ctx);
  else for (const s of level.signs) ctx.fillText(t((menu.touch && s.touch) || s.text), s.x, s.y);
  for (const l of enemies.lurkers) {
    if (l.lit) continue;
    const x = l.x + LURKER_W / 2, y = l.y + LURKER_H - 18; // the light it swallowed
    const heart = ctx.createRadialGradient(x, y, 0, x, y, 9);
    heart.addColorStop(0, 'rgba(255, 230, 176, ' + (0.85 + 0.15 * Math.sin(time * 9)) + ')');
    heart.addColorStop(0.4, 'rgba(255, 176, 74, 0.75)');
    heart.addColorStop(1, 'rgba(255, 176, 74, 0)');
    ctx.fillStyle = heart;
    ctx.fillRect(x - 9, y - 9, 18, 18);
  }
  ctx.restore();
  waking.inDark(ctx, camera, up, time);
}

// The falling city behind the hero: a wall of dust and tumbling blocks.
function drawCollapse(camera, up, time) {
  const edge = objects.wall.x - camera;
  const fell = objects.wall.fell || 0;
  if (fell >= 1) return;
  if (edge < -60) {
    if (fell) return; // still out of sight: a warning at the edge of the screen
    ctx.fillStyle = 'rgba(255, 110, 70, ' + (0.12 + 0.08 * Math.sin(time * 8)) + ')';
    ctx.fillRect(0, view.top, 14, view.height);
    return;
  }
  ctx.save();
  ctx.globalAlpha = 1 - fell;
  const dust = ctx.createLinearGradient(edge - 120, 0, edge + 36, 0);
  dust.addColorStop(0, 'rgba(24, 12, 12, 0.97)');
  dust.addColorStop(0.75, 'rgba(70, 36, 28, 0.9)');
  dust.addColorStop(1, 'rgba(150, 80, 50, 0)');
  ctx.fillStyle = dust;
  ctx.fillRect(Math.min(0, edge - 120), view.top, edge + 36 - Math.min(0, edge - 120), view.height);
  for (let i = 0; i < 26; i++) {
    const y = view.top + ((time * (160 + (i % 5) * 45) + i * 97) % (view.height + 60)) - 30;
    const x = edge - 8 - (i * 41) % 110 + Math.sin(time * 3 + i) * 6, size = 9 + (i % 4) * 6;
    ctx.save();
    ctx.translate(x, y + fell * fell * 320); // the blocks drop as it settles
    ctx.rotate(time * (i % 2 ? 2 : -2) + i);
    ctx.fillStyle = i % 3 ? '#4a302c' : '#7a5042';
    ctx.strokeStyle = '#111a2e';
    ctx.lineWidth = 2;
    ctx.fillRect(-size / 2, -size / 2, size, size);
    ctx.strokeRect(-size / 2, -size / 2, size, size);
    ctx.restore();
  }
  ctx.restore();
}

// How solid a message is, this many seconds after it was earned: it eases in,
// stays long enough to read, and eases out.
function messageFade(age) {
  const x = Math.max(0, Math.min(1, age / 0.6, (MESSAGE_SECONDS - age) / 0.6));
  return x * x * (3 - 2 * x);
}

function leaveLevel() {
  spot.forget();
  // The last door of chapter two leads home once more: the Memory Orb is forged.
  if (level.index === 19 && !level.testRoom && !ceremony.remembers()) {
    return ceremony.open({ keep: true, second: true, then: () => menu.complete() });
  }
  if (level.index === LEVELS.length - 1 && !level.testRoom) return menu.complete(); // that's all, so far
  // Leaving chapter one for the first time leads through the ceremony room.
  // Later it is a room passed through on the way (ceremony.js).
  const through = level.index === 9 && !level.testRoom;
  const forged = through && !ceremony.earned();
  startLevel(level.testRoom ? level.index : (level.index + 1) % LEVELS.length); // the last one leads round to the first; the test room to itself
  if (forged) ceremony.open({ keep: true, then: () => showTitle(true) }); // then the opening of chapter two (opening.js)
  else if (through) enterRelicRoom('left');
  else showTitle(true);
}

// Arrive at the far end of the level before, as it was when the hero left it.
function returnToPreviousLevel() {
  if (level.index === 10 && ceremony.earned()) { // the Lamp House lies between
    startLevel(level.index);
    enterRelicRoom('right');
  } else arriveAtEnd(level.index - 1);
}

function arriveAtEnd(index) {
  startLevel(index);
  objects.memoryFound = objects.revisit = true;
  gate.openNow();
  sinceFound = MESSAGE_SECONDS; // nothing to read out again
  passage.arrive(); // out of the door they left by
  for (const c of level.checkpoints) player.lit.set(c, -9); // already saved, no fanfare
  player.checkpoint = level.checkpoints.at(-1);
  showTitle(true);
}

function showTitle(black = false) {
  titleTime = 0;
  fromBlack = black;
}

// The way back, at a screen edge. side is 1 for the right, -1 for the left.
function drawArrow(time, side, camera = 0) {
  // A quiet mark that there is a way back, not a call to take it: two thin
  // strokes by the edge, faint until the hero comes toward them.
  const seen = player.x - camera; // where the hero stands on the screen
  const off = side > 0 ? view.width - seen - player.w : seen;
  const near = Math.max(0, Math.min(1, (130 - off) / 100));
  const x = side > 0 ? view.width - 16 : view.safeLeft + 16, y = 230;
  ctx.save();
  ctx.globalAlpha = 0.28 + 0.5 * near;
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [width, colour] of [[6, 'rgba(10, 14, 28, 0.7)'], [2.5, '#dfe6f5']]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    ctx.beginPath();
    for (const dx of [0, 9]) {
      ctx.moveTo(x - side * (dx + 7), y - 9);
      ctx.lineTo(x - side * dx, y);
      ctx.lineTo(x - side * (dx + 7), y + 9);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// Along the top: the chapter's name, larger and in gold, on the left and the
// level's number on the right, both standing on one line. On a phone or tablet
// they are sized in screen pixels and level with the sound and pause buttons.
function drawHeading() {
  const box = canvas.getBoundingClientRect(), bar = document.getElementById('toolbar').getBoundingClientRect();
  const zoom = box.width ? box.width / view.width : 1;
  const px = menu.touch ? (window.innerHeight >= 600 ? 1.25 : 1) / zoom : 1;
  let line = view.top + 56, right = view.width - 18;
  if (bar.bottom > box.top && bar.left < box.right && box.width) { // the buttons lie over the game
    right = (bar.left - box.left - 12) / zoom;
    if (menu.touch) line = view.top + (bar.top + bar.height / 2 - box.top) / zoom + 6 * px;
  }
  const small = menu.touch ? 13 : 16, large = menu.touch ? 17 : 22;
  const chapter = Math.floor(level.index / RUNES_PER_CHAPTER);
  const write = (text, x, font, colour) => {
    ctx.font = font;
    ctx.strokeText(text, x, line);
    ctx.fillStyle = colour;
    ctx.fillText(text, x, line);
    return ctx.measureText(text).width;
  };
  ctx.save();
  ctx.globalAlpha = hudShown;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#111a2e';
  ctx.lineWidth = 4 * px;
  ctx.textAlign = 'left';
  // The chapter first, where reading starts; then its name, larger.
  const left = view.safeLeft + 18, name = CHAPTER_NAMES[chapter];
  const used = write(t('Chapter {n}', { n: NUMERALS[chapter] }).toUpperCase() + (name ? '  ·' : ''), left,
    `600 ${(small - 3) * px}px system-ui, sans-serif`, '#c9a86a');
  if (name) write(t(name), left + used + 10 * px, `${large * px}px Georgia, serif`, '#ffd98a');
  ctx.textAlign = 'right';
  write(t('Level {n}', { n: level.index + 1 }), right, `600 ${small * px}px system-ui, sans-serif`, '#bff6f6');
  ctx.restore();
}

// The heading and the counters, and the big title when a level begins.
function drawLevelName() {
  const number = t('Level {n}', { n: level.index + 1 });
  if (!level.relic && !level.thread) drawHeading(); // the room has its own
  if (level.thread) titleTime = null; // a room for trying things has no name to announce
  drawHud();
  if (titleTime === null || menu.paused) return; // never behind a menu

  const fade = Math.max(0, Math.min(1, titleTime / 0.7, (TITLE_SECONDS - titleTime) / 0.9));
  if (fromBlack && titleTime < 1) {
    ctx.fillStyle = `rgba(8, 10, 20, ${1 - titleTime})`;
    ctx.fillRect(0, view.top, view.width, view.height);
  }
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = 'rgba(8, 12, 26, 0.6)';
  ctx.fillRect(0, 130, view.width, 150);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fe3e8';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText(number.toUpperCase(), view.width / 2, 178);
  ctx.fillStyle = '#f4ecd8';
  ctx.font = '48px Georgia, serif';
  ctx.fillText(t(level.name), view.width / 2, 238);
  ctx.restore();
  ctx.textAlign = 'left';
}

const FLIGHT_TIME = 0.9; // seconds from touching a fragment to the counter

// A picked fragment bursts, swings out and dives into the counter, trailing light.
function drawFlight(f, t, toX, toY) {
  const fromX = f.x - cameraX(), fromY = f.y + Math.round(rise);
  const bendX = fromX - 60, bendY = fromY - 130; // the swing before the dive
  const at = (u) => {
    const k = u * u * (3 - 2 * u) * u + u * (1 - u) * 0.35; // slow out, fast in
    const a = (1 - k) ** 2, b = 2 * k * (1 - k), c = k * k;
    return [a * fromX + b * bendX + c * toX, Math.max(view.top + 8, a * fromY + b * bendY + c * toY)];
  };
  const dot = (x, y, r, colour) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  if (t < 0.35) { // sparks thrown out where it was taken
    const out = t / 0.35;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      dot(fromX + Math.cos(a) * 40 * out, fromY + Math.sin(a) * 40 * out, 3 * (1 - out), `rgba(255, 240, 200, ${1 - out})`);
    }
  }
  for (let i = 14; i > 0; i--) { // the trail
    const u = t - i * 0.022;
    if (u <= 0) continue;
    const [x, y] = at(u);
    dot(x + Math.sin(i * 2.6 + t * 20) * 3, y + Math.cos(i * 1.9 + t * 17) * 3, 4.5 * (1 - i / 15), `rgba(255, 210, 120, ${0.6 * (1 - i / 15)})`);
  }
  const [x, y] = at(t);
  const size = 1.7 - t; // large as it leaves, small as it arrives
  drawDrop(ctx, x, y, 11 * size, clock, 0);
}

// The counters and the orb badge sit along the bottom, on a dark fade: in the
// two corners on a computer; together on a phone or tablet, in one line with
// the buttons that take its corners.
const HUD_FADE = 120; // how far up the dark reaches, at the least
let hudWidth = 340;   // of the row on a phone
let hudNatural = 340; // and at its usual size, as measured
let hudFit = 1;       // how much larger or smaller than usual it is all drawn
let hudAir = 0;       // extra room between its four parts, where there is some

// Where the row goes on a touch screen. It is sized in screen pixels, so that it
// looks the same on every phone, and larger on a tablet. It is centred between
// the buttons, not on the screen: there are two on the left and one on the right.
function touchRow() {
  const box = canvas.getBoundingClientRect();
  const zoom = box.width / view.width; // screen pixels to a game unit
  const next = document.querySelector('#pad button:last-child').getBoundingClientRect();
  const jump = document.getElementById('touch-jump').getBoundingClientRect();
  // The 60px circles seen inside the buttons (see style.css): their facing
  // edges and the height of their middles.
  const from = next.right - (next.width - 60) / 2 - box.left;
  const to = jump.left + (jump.width - 60) / 2 - box.left;
  const middle = next.top + 54 - box.top;
  const natural = hudNatural, margin = 10;
  const usual = (window.innerHeight >= 600 ? 1 : 0.75) / zoom;
  const fitting = (room) => Math.min(usual, (room - 2 * margin) / (natural * zoom));
  const centre = (from + to) / 2, room = to - from;
  const fit = fitting(room);
  // What the row does not need goes between its parts, up to a point.
  const spare = room - 2 * margin - natural * fit * zoom;
  hudAir = Math.max(0, Math.min(window.innerHeight >= 600 ? 18 : 12, spare / 4)) / zoom;
  hudWidth = natural * fit + 4 * hudAir;
  hudFit = fit;
  return { left: centre / zoom - hudWidth / 2, middle: view.top + middle / zoom };
}

// Nothing sits on the bar before it means something: the orb badge waits for
// the orb, the shards for the first one found (or a door asking for them), the
// runes for the first one won. Each then fades in, and stays.
const hudSince = {};
let doorAsked = false;

function withHud(part, wanted, draw) {
  if (!wanted) return void (hudSince[part] = null);
  hudSince[part] ??= clock;
  const all = hudShown;
  hudShown = all * Math.min(1, (clock - hudSince[part]) / 0.8);
  const result = draw();
  hudShown = all;
  return result;
}

function drawHud() {
  const bottom = view.top + view.height;
  if (!menu.touch) { hudFit = 1; hudAir = 0; }
  const { left, middle } = menu.touch ? touchRow() : { left: view.safeLeft + 18, middle: bottom - 34 };
  const fade = Math.max(HUD_FADE, (bottom - middle) * 2 + 24);
  const dark = ctx.createLinearGradient(0, bottom - fade, 0, bottom);
  dark.addColorStop(0, 'rgba(0, 0, 0, 0)');
  dark.addColorStop(0.55, 'rgba(0, 0, 0, 0.45)');
  dark.addColorStop(1, 'rgba(0, 0, 0, 0.85)');
  ctx.save();
  ctx.globalAlpha = hudShown;
  ctx.fillStyle = dark;
  ctx.fillRect(0, bottom - fade, view.width, fade);
  ctx.restore();

  if (level.relic) return; // nothing to count there, and no orb in hand
  if (gate.warning > 0) doorAsked = true;
  const gold = !level.thread && (doorAsked || objects.anyFragment() || objects.furthest() > 0);
  const afterGold = withHud('gold', gold, () => drawFragments(left, middle)) ?? left - 16 * hudFit - hudAir;
  const runes = !level.thread && LEVELS.some((_, i) => objects.doorOpened(i));
  const next = afterGold + 16 * hudFit + hudAir;
  const end = withHud('rune', runes, () => haul.draw(next, middle)) ?? afterGold;
  // On a phone the orb badge closes the row, taking its full width.
  const right = menu.touch ? end + 2 * hudFit + BADGE_REACH * 2 * badgeScale() : view.width - 14;
  // Text does not grow quite evenly with its size, so a row sized from its last
  // measure could flip between two sizes for ever. Small shrinking is ignored.
  if (menu.touch) {
    const measured = (right - left - 4 * hudAir) / hudFit;
    if (measured > hudNatural || measured < hudNatural - 14) hudNatural = measured;
  }
  withHud('orb', !waking.orbless, () => {
    ctx.save();
    ctx.globalAlpha = hudShown;
    drawOrbSlots(right, middle, clock);
    ctx.restore();
  });
}

// This level's fragments, found out of those there. Gives back where it ends.
function drawFragments(left0, middle) {
  const { found, total } = objects.fragmentCount(level.index);
  if (!total) return left0 - 16 * hudFit - hudAir;
  // The number goes up when the fragment gets there, not when it is touched.
  const flying = objects.flights.filter((f) => clock - f.at < FLIGHT_TIME);
  // Seconds since the latest arrival.
  const landed = Math.min(...objects.flights.map((f) => clock - f.at - FLIGHT_TIME).filter((t) => t >= 0));
  const bump = landed < 0.5 ? 1 - landed / 0.5 : 0;
  // A badge with the fragment's own shape, so it is clear there is something to
  // pick up: a large number found, the total smaller beside it until all are
  // found, and then both alike.
  const k = (menu.touch ? 0.85 : 0.72) * hudFit;
  const shown = found - flying.length;
  const complete = shown === total;
  const accent = complete ? '255, 214, 130' : '196, 160, 100';
  const big = `700 ${Math.round(22 * k)}px "Segoe UI", Roboto, system-ui, sans-serif`;
  const small = complete ? big : `600 ${Math.round(16 * k)}px "Segoe UI", Roboto, system-ui, sans-serif`;
  const number = String(shown), rest = ' / ' + total;
  ctx.save();
  ctx.font = big;
  const numberWidth = ctx.measureText(number).width;
  ctx.font = small;
  const restWidth = ctx.measureText(rest).width;
  // A tick tells that the door has been opened: all found is not yet that.
  const passed = objects.doorOpened(level.index);
  const tick = passed ? Math.round(20 * k) : 0;
  const width = plateWidth(numberWidth + restWidth + tick, k);
  const centre = Math.round(left0 + width / 2);
  const swell = 1 + 0.35 * bump * bump; // it swells as a fragment arrives
  ctx.globalAlpha = hudShown;
  // Not drawn at all while hidden: Safari lets some of it show at no opacity.
  if (hudShown) {
    ctx.translate(centre, middle);
    ctx.scale(swell, swell);
    const halo = '255, 214, 130';
    const at = drawCounterPlate(k, width, { halo, full: complete, time: clock, seed: 0 });
    // The same living drop as out in the level, small.
    drawDrop(ctx, at.socket, 0, 8.5 * k, clock, 0, { plain: true });
    drawPlateSparks(at.socket, k, halo, clock, 0);
  
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const textX = Math.round(at.text), base = Math.round(8 * k);
    ctx.font = big;
    ctx.fillStyle = complete ? '#ffe3a3' : '#ffffff';
    ctx.fillText(number, textX, base);
    ctx.font = small;
    ctx.fillStyle = complete ? '#ffe3a3' : '#b9b4d6';
    ctx.fillText(rest, textX + numberWidth, base);
    if (passed) {
      const tx = textX + numberWidth + restWidth + 6 * k;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.strokeStyle = '#8ee6a0';
      ctx.lineWidth = 3.5 * k;
      ctx.beginPath();
      ctx.moveTo(tx, 0);
      ctx.lineTo(tx + 4.5 * k, 5 * k);
      ctx.lineTo(tx + 13 * k, -6 * k);
      ctx.stroke();
    }
  }
  ctx.restore();
  const socket = centre - width / 2 + PLATE_R * k;
  if (bump) {
    ctx.strokeStyle = `rgba(${accent}, ${bump * hudShown})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(socket, middle, (20 + 26 * (1 - bump)) * k, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const f of flying) drawFlight(f, (clock - f.at) / FLIGHT_TIME, socket, middle);

  const solid = messageFade(clock - objects.recalledAt);
  if (!menu.paused && solid > 0) {
    ctx.globalAlpha = solid;
    drawMemory(t(level.fragments.text), view.top + 92, '#ffedc2'); // under the counter
    ctx.globalAlpha = 1;
  }
  return centre + width / 2; // where the next counter may start
}

// A remembered line on a dark band, broken in two or more where it is too wide.
function drawMemory(text, top, colour) {
  const size = menu.touch ? 18 : 16, line = size + 5; // phones draw everything small
  ctx.font = `italic ${size}px Georgia, serif`;
  const lines = [''];
  for (const word of text.split(' ')) {
    const longer = (lines[lines.length - 1] + ' ' + word).trim();
    if (ctx.measureText(longer).width > view.width - 120 && lines[lines.length - 1]) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  ctx.fillStyle = 'rgba(21, 23, 28, 0.8)';
  ctx.fillRect(0, top, view.width, 14 + line * lines.length);
  const gilt = ctx.createLinearGradient(0, 0, view.width, 0); // gold along both edges
  [[0.1, 'rgba(217, 178, 106, 0)'], [0.5, 'rgba(246, 220, 160, 0.95)'], [0.9, 'rgba(217, 178, 106, 0)']]
    .forEach(([at, c]) => gilt.addColorStop(at, c));
  ctx.fillStyle = gilt;
  for (const y of [top, top + 13 + line * lines.length]) ctx.fillRect(0, y, view.width, 1);
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  lines.forEach((words, i) => ctx.fillText(words, view.width / 2, top + 6 + size + line * i));
  ctx.textAlign = 'left';
}

// The level last entered, remembered in this browser.
function savedLevel() {
  let index = 0;
  try { index = Number(localStorage.getItem(SAVE_KEY)); } catch {}
  return Number.isInteger(index) && index > 0 && index < LEVELS.length ? index : 0;
}

// Without a colour of its own it is the cool light of the hero.
function drawGlow(x, y, radius, orbs = false, strength = 0.35) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, orbs ? orbColour('halo', strength) : 'rgba(143, 227, 232, 0.35)');
  glow.addColorStop(1, orbs ? orbColour('halo', 0) : 'rgba(143, 227, 232, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

// This ring is the cursor while a throw is possible.
function drawAimPoint(point, colour) {
  ctx.strokeStyle = ctx.fillStyle = colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(point.x, point.y, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillRect(point.x - 1, point.y - 1, 2, 2);
}

function drawPlayer() {
  const { x, y, w, h } = player;
  // Without the orb the hero has only a faint light.
  if (orb.state !== 'held' || level.relic || waking.orbless) drawGlow(x + w / 2, y + h / 2, 40);

  art.hero(ctx, clock);
}

// A burst orb finding its way home, spark by spark.
// Sagging onto the fire's mouth: lower, wider, dripping, and pooling under it.
function drawMelting(x, y, r, heat) {
  const { fired, pooled } = orb; // between flames it only stays sagged
  const foot = y + r;
  if (pooled) {
    ctx.fillStyle = orbColour('halo', 0.75);
    ctx.beginPath(); // the pool
    ctx.ellipse(x, foot - 1, r * (0.5 + 1.1 * heat), 1 + 3 * heat, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; fired && i < 4; i++) { // drops running off it
    const p = (clock * (0.9 + i * 0.17) + i * 0.29) % 1, side = i % 2 ? 1 : -1;
    ctx.fillStyle = orbColour('shine', 1 - p);
    ctx.beginPath();
    ctx.arc(x + side * r * (0.45 + 0.2 * i * heat), y + (foot - y) * p * (pooled ? 1 : 2.5), 1 + 1.8 * heat * (1 - p), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x, foot);
  const wild = fired ? Math.max(0, (heat - 0.55) / 0.45) : 0; // the last stretch
  const shake = fired ? Math.sin(clock * 30) * (0.03 * heat + 0.08 * wild) : 0;
  const size = r * (1 - 0.15 * heat), sx = 1 + 0.35 * heat + shake, sy = 1 - 0.65 * heat - shake;
  ctx.translate(Math.sin(clock * 47) * 1.5 * wild, 0);
  ctx.scale(sx, sy);
  art.orb(ctx, 0, -r, size, clock);
  ctx.fillStyle = `rgba(255, 135, 30, ${Math.min(0.8, heat * 0.85)})`; // it turns orange as it cooks
  ctx.beginPath();
  ctx.arc(0, -r, size, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (fired) drawBoil(x, foot, size * sx, foot - (r + size) * sy, heat, wild);
  const hot = ctx.createRadialGradient(x, foot, 0, x, foot, r * 2);
  hot.addColorStop(0, `rgba(255, 140, 60, ${(fired ? 0.55 : 0.2) * heat})`);
  hot.addColorStop(1, 'rgba(255, 140, 60, 0)');
  ctx.fillStyle = hot;
  ctx.fillRect(x - r * 2, foot - r * 2, r * 4, r * 3);
}

// The light boiling: bubbles that swell and pop, steam, and near breaking a
// spit of sparks. All of it grows wilder with the heat.
function drawBoil(x, foot, wide, top, heat, wild) {
  const dot = (cx, cy, radius, colour) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  const bubbles = Math.round(3 + 13 * heat);
  for (let i = 0; i < bubbles; i++) {
    const p = (clock * (1.3 + 2.4 * heat) + i * 0.618) % 1;
    const across = (((i * 0.381) % 1) * 2 - 1) * 0.95;
    const bx = x + across * wide;
    const by = foot - (foot - top) * (0.35 + 0.65 * Math.sqrt(1 - across * across)) - p * 6 * wild;
    const big = (1 + 3.4 * heat) * (0.55 + ((i * 0.27) % 1) * 0.6);
    ctx.beginPath();
    ctx.arc(bx, by, big * (0.3 + 0.7 * p), 0, Math.PI * 2);
    ctx.lineWidth = 0.9;
    if (p < 0.82) {
      ctx.fillStyle = '#ffb13c';
      ctx.fill();
      ctx.strokeStyle = '#a8400f';
      ctx.stroke();
      ctx.fillStyle = '#fff3c0';
      ctx.fillRect(bx - big * 0.3, by - big * 0.35, big * 0.3, big * 0.3);
    } else {
      ctx.strokeStyle = `rgba(255, 225, 150, ${(1 - p) * 5})`;
      ctx.stroke();
    }
  }
  const wisps = Math.round(1 + 7 * heat);
  for (let i = 0; i < wisps; i++) {
    const p = (clock * (0.7 + 1.1 * heat) + i * 0.37) % 1;
    const sx = x + Math.sin(i * 2.4 + clock * 2) * wide * 0.7 + Math.sin(p * 6 + i) * 3;
    dot(sx, top - 3 - p * (10 + 18 * heat), 1.5 + p * (2 + 4 * heat), `rgba(240, 232, 225, ${(0.15 + 0.4 * heat) * (1 - p)})`);
  }
  for (let i = 0; i < 6 * wild; i++) {
    const p = (clock * 2.6 + i * 0.29) % 1, side = i % 2 ? 1 : -1;
    ctx.fillStyle = `rgba(255, 190, 70, ${1 - p})`;
    ctx.fillRect(x + side * (wide * 0.6 + p * (10 + i * 2)), top + (foot - top) * 0.5 - Math.sin(p * Math.PI) * (12 + i), 1.8, 1.8);
  }
}

// Fire that strikes the orb breaks round it: tongues all about, low on top.
// rx and ry follow the orb's own shape, so the ring sags as it melts.
function drawLicks(x, y, rx, ry, size = 1) {
  const r = Math.max(rx, ry);
  const glare = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 2.4);
  glare.addColorStop(0, 'rgba(255, 140, 60, 0.55)');
  glare.addColorStop(1, 'rgba(255, 140, 60, 0)');
  ctx.fillStyle = glare;
  ctx.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
  for (const [colour, reach, count, turn] of [['#d8452c', 1, 11, 0], ['#ff8a35', 0.72, 9, 0.3], ['#ffe08a', 0.42, 7, 0.1]]) {
    ctx.fillStyle = colour;
    for (let i = 0; i < count; i++) {
      const a = turn + (i / count) * Math.PI * 2;
      const flicker = 0.5 + 0.5 * Math.sin(clock * (11 + (i % 4) * 3) + i * 2.7);
      const up = Math.max(0, -Math.sin(a)); // fire climbs
      const long = (6 + 8 * flicker - 4 * up) * reach * size; // short on top, where a hero may stand
      const at = (angle, out) => [x + Math.cos(angle) * (rx + out), y + Math.sin(angle) * (ry + out)];
      const [tx, ty] = at(a, long * 0.5);
      ctx.beginPath();
      ctx.moveTo(...at(a - 0.34, -2));
      ctx.quadraticCurveTo(...at(a - 0.15, long * 0.45), tx + Math.sin(clock * 9 + i) * 3, ty - long * 0.25);
      ctx.quadraticCurveTo(...at(a + 0.2, long * 0.4), ...at(a + 0.34, -2));
      ctx.fill();
    }
  }
}

// A fragment the golden orb has hold of: it rides round the orb in a ring of
// gold, leaves a wake on the way home, and flashes when taken and given.
let wake = [];
function drawCargo(time) {
  const held = orb.state === 'held';
  const { x, y } = held ? orb.hand() : orb;
  const burst = (at, size) => { // rings and sparks thrown out
    const k = (time - at) / 0.7;
    if (!(k >= 0 && k < 1)) return;
    drawGlow(x, y, size * (0.5 + k), true, 0.9 * (1 - k));
    for (const lag of [0, 0.18]) {
      const out = Math.max(0, k - lag);
      ctx.strokeStyle = `rgba(255, 217, 122, ${1 - k})`;
      ctx.lineWidth = 4 * (1 - k) + 0.5;
      ctx.beginPath();
      ctx.arc(x, y, 8 + size * out, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(255, 244, 200, ${1 - k})`;
    for (let n = 0; n < 12; n++) {
      const a = (n / 12) * Math.PI * 2 + k, far = 10 + size * 1.2 * (1 - (1 - k) * (1 - k));
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * far, y + Math.sin(a) * far, 3.2 * (1 - k) + 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  burst(orb.broughtAt, 42);
  if (orb.cargo === null) {
    wake = [];
    return;
  }
  wake = orb.state === 'resting' ? [] : [[x, y], ...wake].slice(0, 18);
  wake.forEach(([wx, wy], n) => {
    const left = 1 - n / wake.length;
    ctx.fillStyle = `rgba(255, 205, 100, ${0.5 * left})`;
    ctx.beginPath();
    ctx.arc(wx + Math.sin(n * 2.3 + time * 9) * 4, wy + Math.cos(n * 1.7 + time * 7) * 4, 7 * left, 0, Math.PI * 2);
    ctx.fill();
  });
  const around = orb.r + 16, beat = 0.5 + 0.5 * Math.sin(time * 6);
  const halo = ctx.createRadialGradient(x, y, orb.r * 0.5, x, y, around + 16);
  halo.addColorStop(0, `rgba(255, 215, 110, ${0.45 + 0.2 * beat})`);
  halo.addColorStop(1, 'rgba(255, 215, 110, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - around - 16, y - around - 16, (around + 16) * 2, (around + 16) * 2);
  ctx.strokeStyle = `rgba(255, 226, 150, ${0.5 + 0.3 * beat})`;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 7]);
  ctx.lineDashOffset = -time * 30;
  ctx.beginPath();
  ctx.arc(x, y, around, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let n = 1; n <= 7; n++) { // the tail it draws round the orb
    const a = time * 4 - n * 0.22;
    ctx.fillStyle = `rgba(255, 238, 180, ${1 - n / 8})`;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * around, y + Math.sin(a) * around, 3.6 * (1 - n / 9), 0, Math.PI * 2);
    ctx.fill();
  }
  const a = time * 4;
  drawDrop(ctx, x + Math.cos(a) * around, y + Math.sin(a) * around, 10 + 1.5 * beat, time, orb.cargo);
  burst(orb.caughtAt, 55);
}

function drawGathering(broken = orb, colour = orbColour) {
  const sparks = broken.gathering();
  if (!sparks.length) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (const s of sparks) {
    ctx.strokeStyle = colour('halo', 0.7 * s.alpha);
    ctx.lineWidth = s.size * 1.6;
    ctx.beginPath();
    ctx.moveTo(s.tail.x, s.tail.y);
    ctx.lineTo(s.x, s.y);
    ctx.stroke();
    ctx.fillStyle = colour('shine', s.alpha);
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // the heart of it swells in the hand as they land
  const landed = sparks.reduce((sum, s) => sum + (s.home >= 1 ? 1 : 0), 0) / sparks.length;
  if (landed > 0) {
    const { x, y } = orb.hand();
    if (broken === heavy) drawEmberOrb(ctx, x, y, 7 * landed, clock);
    else {
      drawGlow(x, y, 16 + 30 * landed, true, 0.5 * landed);
      art.orb(ctx, x, y, 6 * landed, clock);
    }
  }
}

// A small light circles the orb for each power it has learned, and with the
// gathering one, threads of it reach for any fragment close by.
function drawCharms(x, y, r) {
  const held = BRANCHES[0].powers.filter((p) => vault.has(p));
  if (!held.length) return;
  ctx.save();
  drawGlow(x, y, 30 + 5 * Math.sin(clock * 3), true, 0.45); // warmer than it was
  // Not while it flies: a thrown orb is kept clean, to be followed by eye.
  const flying = orb.state === 'flying' || orb.state === 'returning';
  (flying ? [] : held).forEach((power, n) => {
    for (let tail = 5; tail >= 0; tail--) {
      const a = clock * 2.6 + (n / held.length) * Math.PI * 2 - tail * 0.16;
      const px = x + Math.cos(a) * (r + 13), py = y + Math.sin(a) * (r + 13) * 0.6;
      ctx.fillStyle = `rgba(255, 228, 160, ${1 - tail * 0.17})`;
      ctx.beginPath();
      ctx.arc(px, py, 3.8 - tail * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  if (vault.has('gather')) {
    (level.fragments?.spots ?? []).forEach((_, i) => {
      if (objects.hasFragment(i)) return;
      const at = objects.fragmentAt(i), far = Math.hypot(at.x - x, at.y - y);
      if (!at.free || far > 190 || far < 14) return;
      for (let n = 0; n < 9; n++) {
        const k = (clock * 0.8 + n / 9) % 1; // beads running from it to the orb
        ctx.fillStyle = `rgba(255, 226, 150, ${Math.sin(k * Math.PI) * (1 - far / 220)})`;
        ctx.beginPath();
        ctx.arc(at.x + (x - at.x) * k, at.y + (y - at.y) * k - Math.sin(k * Math.PI) * 22, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }
  ctx.restore();
}

function drawOrb() {
  const held = orb.state === 'held';
  if (orb.state === 'broken') drawGathering();
  if ((held && player.dead) || orb.state === 'broken') return;
  if (held && orbs.selected === 'heavy') return; // put away while the other is in hand
  const { x, y } = held ? orb.hand() : orb;

  drawGlow(x, y, held ? (vault.has('lasting') ? 115 : 90) : lightRadius(), true,
           held ? 0.35 : (0.35 - 0.17 * vault.brightened())); // gold is softened out in the world
  if (orb.state === 'resting') {
    ctx.strokeStyle = orbColour('halo', 0.25 - 0.08 * vault.brightened());
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, lightRadius(), 0, Math.PI * 2);
    ctx.stroke();
  }
  const r = held ? 6 : orb.r;
  if (held && vault.brightened()) drawGlow(x, y, r * (3.5 + 3 * vault.brightened()) + 3 * Math.sin(clock * 2.4), true); // a stronger heart, wider with each power
  // Over ink it is faint, and held from below: light, but no footing.
  const faint = !held && ink.under(orb);
  if (faint) ink.pull(ctx, orb, clock);
  ctx.globalAlpha = faint ? 0.55 : 1;
  const alight = 1 - (clock - orb.aflame) / 0.35; // it stays alight a moment after
  if (!held && alight > 0) {
    const before = ctx.globalAlpha;
    ctx.globalAlpha = before * Math.min(1, alight * 1.5);
    const heat = held ? 0 : orb.heat; // the same squeeze drawMelting gives the orb
    const round = Math.max(13, r) * (1 - 0.15 * heat); // a small orb in flight still blazes
    drawLicks(x, y + r * 0.65 * heat, round * (1 + 0.35 * heat), round * (1 - 0.65 * heat), 1 - 0.45 * heat);
    ctx.globalAlpha = before;
  }
  if (!held && orb.heat > 0) drawMelting(x, y, r, orb.heat);
  else art.orb(ctx, x, y, r, clock);
  ctx.globalAlpha = 1;
  const since = clock - orb.reformedAt; // just back together: a flash and a ring
  if (held && since >= 0 && since < 0.45) {
    const k = since / 0.45;
    drawGlow(x, y, 20 + 70 * k, true, 0.9 * (1 - k));
    ctx.strokeStyle = orbColour('shine', 1 - k);
    ctx.lineWidth = 3 * (1 - k) + 0.5;
    ctx.beginPath();
    ctx.arc(x, y, 8 + 52 * k, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawCharms(x, y, r);
  vault.wave(ctx, x, y);
  if (held && slotAim) drawDrop(ctx, x, y - 19, 7, clock, 0); // ready to be given back
}

let slotAim = null; // the door's hollow being aimed at, if any

function drawAim() {
  const weighty = orbs.selected === 'heavy';
  const aim = !menu.paused && !waking.orbless && input.aiming && orbs.active().state === 'held' && !player.dead ? orbs.active().preview() : null;
  slotAim = aim && aim.slot !== undefined ? aim.slot : null;
  objects.aimedAt = aim && [aim.point, ...aim.points]; // what a throw would pass
  // The ring replaces the system cursor; without a path the normal one is back.
  canvas.style.cursor = aim ? 'none' : menu.paused ? 'default' : 'crosshair';
  if (!aim && !weighty && !menu.paused && !waking.orbless && !level.relic && input.aiming
      && orb.state === 'held' && !player.dead && input.mouse) {
    drawNoThrow(input.mouse.x + cameraX(), input.mouse.y - Math.round(rise));
  }
  if (aim) {
    // Gold when it is a fragment that will fly.
    ctx.fillStyle = weighty ? 'rgba(255, 170, 100, 0.85)' : slotAim === null ? 'rgba(217, 251, 255, 0.7)' : 'rgba(255, 214, 130, 0.95)';
    for (const p of aim.points) ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    drawAimPoint(aim.point, weighty ? '#ffaa64' : slotAim === null ? '#d9fbff' : '#ffd97a');
  }
}

// Under the pointer, where no throw can go: a dim ring, struck through.
function drawNoThrow(x, y) {
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.lineCap = 'round';
  for (const [width, colour] of [[5, 'rgba(10, 14, 28, 0.8)'], [2, '#ffb4a0']]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.moveTo(x - 7, y + 7);
    ctx.lineTo(x + 7, y - 7);
    ctx.stroke();
  }
  ctx.restore();
}

// The Lamp House, between chapters one and two. It is played like any level,
// with empty hands: no orbs, no door, nothing to find and nothing saved.
const RELIC_ROOM = {
  name: 'The Lamp House',
  relic: true,
  width: 960,
  height: 540,
  spawn: { x: 110, y: 400 },
  solids: [[-900, 440, 2760, 100]],
  switches: [],
  doors: [],
  memory: { rect: [-5000, 0, 1, 1], text: '' },
  checkpoints: [],
  signs: [],
};
const RELIC_START = { left: [110, 1], right: [820, -1], menu: [260, 1] };

function enterRelicRoom(from) {
  const back = level.relic ? level.back : level.index; // where "Continue" leads
  const [x, facing] = RELIC_START[from];
  loadLevel(9, { ...RELIC_ROOM, spawn: { x, y: 400 } });
  level.back = back;
  rise = 0;
  art.load();
  objects.load();
  Object.assign(gate, { x: 1e6, floor: 440, state: 'open', warning: 0, flights: [] }); // no door here
  vault.load();
  haul.load();
  debris.pieces = [];
  debris.motes = [];
  debris.orbBurst = null;
  titleTime = null;
  input.clear();
  player.reset();
  passage.reset();
  player.facing = facing;
  player.emptyHanded = true;
  orb.reset(); // neither of them is out in the room
  heavy.reset();
  sound.mood('cave');
  sound.play('hall');
  waking.load();
}

// Out of either side of the screen.
function leaveRelicRoom() {
  const camera = cameraX();
  if (player.x + player.w <= Math.min(0, camera)) arriveAtEnd(9);
  else if (player.x >= Math.max(level.width, camera + view.width)) {
    startLevel(10);
    showTitle(true);
  } else return;
  pending = 0;
}

// Start a level from its beginning.
function startLevel(index) {
  if (level.relic) sound.mood(null);
  player.emptyHanded = false;
  loadLevel(index);
  rise = 0;
  art.load();
  inkwells.load(); // its glass stands on ground already painted
  maps.load(); // and so do the folding floors
  printing.load(); // and the press
  nursery.load(); // and the benches
  lamp.load(); // and the tower's lamp
  objects.load();
  gate.load();
  vault.load();
  haul.load();
  if (index > 0) objects.openEntrance();
  debris.pieces = [];
  debris.motes = [];
  debris.orbBurst = null;
  sinceFound = 0;
  titleTime = null;
  input.clear();
  player.reset();
  passage.reset();
  try {
    localStorage.setItem(SAVE_KEY, index);
  } catch {}
  waking.load();
  sideRoom?.load();
}

// For the test reset: the doors from this level on are shut again and their
// memories forgotten. A hero who is now too far is brought back.
function lockAfter(index) {
  objects.closeDoors(index);
  objects.forgetEndings(index);
  unlocked = objects.furthest();
  const back = Math.min(index, unlocked);
  if (level.index >= back) startLevel(back);
}

// Games saved before doors: a level passed stays passed only if all of its
// fragments, and those of every level before it, were found.
function adoptOldSave() {
  try {
    if (localStorage.getItem(DOOR_KEY) !== null) return;
    const passed = Math.min(LEVELS.length - 1, Math.max(Number(localStorage.getItem(UNLOCK_KEY)) || 0, savedLevel()));
    objects.closeDoors(0);
    let whole = true;
    for (let i = 0; i < passed; i++) {
      objects.keepEnding(i); // the endings already read stay in Memories
      const { found, total } = objects.fragmentCount(i);
      whole = whole && found === total;
      if (whole) objects.keepDoor(i);
    }
  } catch {}
}

adoptOldSave();
unlocked = objects.furthest();
startLevel(Math.min(savedLevel(), unlocked));
menu.refresh();
canvas.focus();
requestAnimationFrame(frame);
