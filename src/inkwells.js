// Level 16: the ink wells. Tall glass wells stand in the ink, each with a wooden
// lid, joined by brass pipes: weigh one lid down and the lids at the other end
// rise. Over the ink drifts the Glutton, which takes a resting light into its
// arms and swims off with it. Wet footprints go on ahead of him, Iri shows how
// the wells work, and at the door one small bottle turns out to be green.
const inkwells = (() => {
  const FOOT = 560;               // how far down the glass goes, out of sight
  const DOWN = 150, BACK = 60;    // how fast a lid is pushed, and how it creeps back
  const THIRD = 60;               // what each of the others rises, where three are joined
  const SWIM = 70, KEEPS = 20;    // the Glutton's pace, and how long it holds a light
  const SCENE = 9;                // how long the door's scene runs
  const STUCK = 150;              // seconds in one room before she offers her help

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const mix = (a, b, k) => a + (b - a) * k;
  const ease = (v) => { const k = clamp01(v); return k * k * (3 - 2 * k); };
  const span = (t, from, to) => ease((t - from) / (to - from));
  // The Glutton drifts in the map room too, and its two buttons serve there.
  const here = () => (!!level.inkwells || !!level.gluttons?.length || !!level.maps) && !level.relic;

  let lids = [], gluttons = [], prints = [];
  let shown = null;   // her, pushing the first lid
  let fitting = null; // her, in her own footprint
  let read = false;   // whether the level has been passed before
  let bridge = null;  // the two leaves of the broken road: how far out, and their rects
  let room = -1, inRoom = 0, asked = null; // for her help
  let demo = null, demoed = false; // the road showing what closes it, once
  let warned = 0;                  // how solid the words at the gap are

  // ---------- The wells ----------
  const over = (body, lid, slack) => body.x > lid.x - slack && body.x < lid.x + lid.w + slack;
  const restsOn = (body, lid) => over(body, lid, body.r * 0.6) && Math.abs(body.y + body.r - lid.rect[1]) < 4;
  const carried = () => gluttons.some((g) => g.carries);

  // Whether a light is held up by something, so that the ink has no hold of it.
  const bears = (body) => here() && body === orb && (carried() || lids.some((lid) => restsOn(orb, lid)));
  // The sheet of falling ink a light is in, if it is: [x, top, width], as a pool is given.
  const drip = (body) => (here() ? level.drips.find(([x, top, w, bottom]) => body.x > x && body.x < x + w && body.y > top && body.y < bottom) : undefined);

  // ---------- The broken road ----------
  const OUT = 1; // seconds for the leaves to run out
  function runBridge(dt) {
    if (!bridge) return;
    const b = level.bridge, half = (b.right - b.left) / 2;
    const was = bridge.k;
    const want = objects.switches[b.switchIndex]?.pressed ? 1 : demo?.blade.snagged ? 0.5 : 0;
    bridge.k = was < want ? Math.min(want, was + dt / OUT) : Math.max(want, was - (dt / OUT) * (demo ? 2 : 1));
    if (bridge.k === was) return;
    if (was === 0) sound.play('gate');
    const wide = half * bridge.k;
    bridge.left[2] = bridge.right[2] = wide;
    bridge.right[0] = b.right - wide;
    for (const rect of [bridge.left, bridge.right]) setSolid(rect, bridge.k > 0 && !playerOverlaps(rect));
    // Drawn in from under the Ember Orb, it drops.
    const top = heavy.y + heavy.r;
    if (heavy.state === 'resting' && Math.abs(top - b.y) < 4 && heavy.x > b.left + wide && heavy.x < b.right - wide) {
      Object.assign(heavy, { state: 'flying', vx: 0, vy: 0 });
    }
  }
  function makeBridge() {
    if (bridge) for (const rect of [bridge.left, bridge.right]) setSolid(rect, false);
    const b = level.bridge;
    bridge = b ? { k: 0, left: [b.left, b.y, 0, 24], right: [b.right, b.y, 0, 24] } : null;
  }

  // The first time he stands at the gap: a falling book catches in the blade,
  // the road starts to run out, and when the book drops away it snaps back.
  const CAUGHT = 1.4, AFTER_IT = 2.6; // how long the book holds, and the whole of it
  const atGap = () => !player.dead && player.y + player.h <= level.bridge.y + 1 &&
    player.x > 4860 && player.x < level.bridge.left;

  function showRoad(dt) {
    if (!bridge) return;
    const b = level.bridge, pressed = objects.switches[b.switchIndex]?.pressed;
    const want = !vault.has('shield') && atGap() && !demo;
    warned = clamp01(warned + (want ? dt : -dt) * 3);
    if (!demo) {
      if (demoed || read || pressed || !player.grounded || !atGap()) return;
      const blade = objects.blades[level.catches[b.switchIndex]];
      const half = blade.period / 2;
      let at = half - (blade.t % half); // when it next hangs straight
      if (at < 0.9) at += half;
      demo = { t: 0, at, blade };
      demoed = true;
    }
    const was = demo.t;
    demo.t += dt;
    demo.blade.snagged = demo.t >= demo.at && demo.t < demo.at + CAUGHT;
    if (was < demo.at && demo.t >= demo.at) sound.play('clack');
    if (was < demo.at + CAUGHT && demo.t >= demo.at + CAUGHT) sound.play('page');
    if (demo.t > demo.at + AFTER_IT) demo = null;
  }

  function endShowing() {
    if (demo) { demo.blade.snagged = false; demoed = false; } // cut short: it shows again
    demo = null;
    warned = 0;
  }

  // The view goes over to the blade and back, never losing sight of him.
  function camera(mine) {
    if (!here() || !demo) return null;
    const end = demo.at + AFTER_IT;
    const k = span(demo.t, 0, 0.5) * (1 - span(demo.t, end - 0.7, end));
    const to = Math.max(mine, Math.min(player.x - 60, 5940 - view.width, level.width - view.width));
    return Math.round(mix(mine, to, k));
  }

  function fallingBook(c) {
    const t = demo.t, into = demo.at, out = demo.at + CAUGHT;
    if (t < into - 0.6 || t > out + 0.7) return;
    const x = demo.blade.x + 26;
    const y = t < into ? mix(-110, 118, ((t - into + 0.6) / 0.6) ** 2) : t < out ? 118 : 118 + ((t - out) / 0.7) ** 2 * 440;
    c.save();
    c.translate(x, y);
    c.rotate(t < into ? t * 7 : t < out ? 0.5 + Math.sin(t * 30) * 0.04 : (t - out) * 6);
    box(c, -16, -11, 32, 22, '#7a3446', '#e8d5a0', 2);
    box(c, -12, -8, 26, 16, '#f1e8cf');
    box(c, -16, -11, 7, 22, '#5a2232');
    c.restore();
    const spark = span(t, into, into + 0.05) * (1 - span(t, into + 0.1, into + 0.45));
    if (spark <= 0) return;
    glow(c, x - 14, y + 6, 50, '255, 220, 140', spark);
    for (let i = 0; i < 8; i++) {
      const a = i * 0.8 + 0.3, r = 12 + (t - into) * 90;
      line(c, [[x - 14 + Math.cos(a) * r, y + 6 + Math.sin(a) * r], [x - 14 + Math.cos(a) * (r + 9), y + 6 + Math.sin(a) * (r + 9)]], `rgba(255, 226, 160, ${spark})`, 2);
    }
  }

  // Splintered ends where the road gave way, with a strap still swinging.
  function brokenEnds(c, b, time) {
    for (const [end, way] of [[b.left, 1], [b.right, -1]]) {
      c.fillStyle = '#5a4222';
      c.strokeStyle = '#241804';
      c.lineWidth = 1.5;
      c.beginPath();
      [[0, 0], [17, 2], [6, 8], [21, 16], [7, 18], [12, 27], [0, 24]].forEach(([dx, dy], i) => c[i ? 'lineTo' : 'moveTo'](end + dx * way, b.y + dy));
      c.closePath(); c.fill(); c.stroke();
      const sway = Math.sin(time * 1.7 + end) * 4;
      line(c, [[end + 5 * way, b.y + 20], [end + 9 * way + sway, b.y + 50]], '#8a6a34', 4);
    }
  }

  // Words at the gap, for someone whose light cannot yet hold the blade.
  function warning(c) {
    if (warned <= 0) return;
    const rows = [t('Your light alone would break on that blade.'), t('The way on is below.')];
    c.save();
    c.globalAlpha = warned;
    c.font = '15px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const wide = Math.max(...rows.map((r) => c.measureText(r).width)) + 26;
    const x = Math.max(cameraX() + wide / 2 + 8, 5040), left = x - wide / 2, top = 84, tall = rows.length * 19 + 14;
    c.beginPath();
    c.moveTo(left + 9, top);
    c.arcTo(left + wide, top, left + wide, top + tall, 9);
    c.arcTo(left + wide, top + tall, left, top + tall, 9);
    c.arcTo(left, top + tall, left, top, 9);
    c.arcTo(left, top, left + wide, top, 9);
    c.closePath();
    c.fillStyle = 'rgba(22, 27, 48, 0.92)';
    c.fill();
    c.strokeStyle = '#767c9e';
    c.lineWidth = 1.5;
    c.stroke();
    c.fillStyle = '#e4ddc9';
    rows.forEach((r, i) => c.fillText(r, x, top + 17 + i * 19));
    c.restore();
  }

  function makeLids() {
    for (const lid of lids) setSolid(lid.rect, false);
    lids = (level.wells ?? []).flatMap((w, group) => w.lids.map(([x, wide], i) => ({
      group, i, x, w: wide, rest: w.rest, travel: w.travel, count: w.lids.length, rect: [x, w.rest, wide, FOOT - w.rest],
    })));
    for (const lid of lids) setSolid(lid.rect, true);
  }

  function moveLids(dt) {
    const weighed = lids.find((lid) => heavy.state === 'resting' && restsOn(heavy, lid));
    for (const lid of lids) {
      let want = lid.rest;
      if (weighed && weighed.group === lid.group) {
        want += lid === weighed ? lid.travel : -(lid.count === 2 ? lid.travel : THIRD);
      }
      // Her two hands push the first one a little way; she is not heavy enough for more.
      if (shown && lid.group === 0) want += (lid.i === 0 ? 1 : -1) * 34 * pushing();
      const was = lid.rect[1];
      if (Math.abs(want - was) < 0.01) continue;
      const pace = (weighed && weighed.group === lid.group ? DOWN : BACK) * dt;
      const now = was + Math.max(-pace, Math.min(pace, want - was));
      const riders = {
        hero: !player.dead && player.grounded && Math.abs(player.y + player.h - was) < 2 &&
              player.x < lid.x + lid.w && player.x + player.w > lid.x,
        light: orb.state === 'resting' && !carried() && restsOn(orb, lid),
        ember: heavy.state === 'resting' && restsOn(heavy, lid),
      };
      lid.rect[1] = now;
      lid.rect[3] = FOOT - now;
      if (riders.hero) player.y += now - was;
      if (riders.light) orb.y += now - was;
      if (riders.ember) heavy.y += now - was;
    }
  }

  // ---------- The one that swallows light ----------
  function makeGluttons() {
    gluttons = (level.gluttons ?? []).map((g) => ({ ...g, x: g.to, dir: -1, wait: 0, carries: false, left: 0, cool: 0, full: 0 }));
  }

  function swim(g, dt) {
    const caught = g.carries && objects.blades.some((b) => b.held); // its prize has stopped a blade
    if (g.wait > 0) g.wait -= dt;
    else if (!caught) {
      g.x += g.dir * SWIM * dt;
      if (g.x >= g.to || g.x <= g.from) {
        g.x = Math.max(g.from, Math.min(g.to, g.x));
        g.dir *= -1;
        g.wait = 1.4;
      }
    }
    g.full = Math.max(0, g.full - dt * 0.5);
    if (g.carries) {
      if (orb.state !== 'resting') { g.carries = false; g.cool = 1.2; return; }
      const was = { x: orb.x, y: orb.y };
      const riding = !player.dead && player.grounded && Math.abs(player.y + player.h - (orb.y - orb.r)) < 2 &&
                     player.x < orb.x + orb.r && player.x + player.w > orb.x - orb.r;
      Object.assign(orb, { x: g.x, y: g.carry, vx: 0, vy: 0, goal: null });
      if (riding) { player.x += orb.x - was.x; player.y += orb.y - was.y; }
      g.full = 1;
      if (!caught && (g.left -= dt) <= 0) { // digested; not while it is wedged in a blade
        orb.shatter();
        g.carries = false;
        g.cool = 2;
      }
    } else if ((g.cool -= dt) <= 0 && !carried() && (orb.state === 'flying' || orb.state === 'resting')
        && Math.hypot(orb.x - g.x, orb.y - g.carry) < 50) {
      Object.assign(orb, { state: 'resting', x: g.x, y: g.carry, r: ORB_REST_RADIUS, vx: 0, vy: 0, goal: null, arrivedAt: clock });
      g.carries = true;
      g.left = KEEPS;
      sound.play('page');
    }
    // Its bell stings.
    const nx = Math.max(player.x, Math.min(g.x, player.x + player.w)), ny = Math.max(player.y, Math.min(g.bell, player.y + player.h));
    if (!player.dead && ((nx - g.x) / 38) ** 2 + ((ny - g.bell) / 26) ** 2 < 1) player.hurt();
  }

  // ---------- Wet footprints ----------
  function tread() {
    const lights = [];
    if (!player.dead) lights.push({ x: player.x + player.w / 2, y: player.y + player.h });
    if (orb.state === 'resting') lights.push({ x: orb.x, y: orb.y });
    for (const p of prints) {
      if (p.at !== null || !lights.some((l) => Math.abs(l.x - p.x) < 130 && Math.abs(l.y - p.y) < 160)) continue;
      p.at = clock;
    }
  }

  // ---------- Iri ----------
  const onScreen = (x) => x > cameraX() + 60 && x < cameraX() + view.width - 60;
  const pushing = () => (shown ? span(shown.t, 0.9, 1.8) * (1 - span(shown.t, 4.6, 5.4)) : 0);

  function atWells(dt) {
    if (!shown) {
      if (read || shown === false || player.dead || player.x < 820 || player.x > 1500) return;
      shown = { t: 0, seen: 0 };
    }
    shown.t += dt;
    if (onScreen(1215)) shown.seen += dt;
    // She stays until it has been seen, and he has left it or begun.
    if (shown.seen > 6 && (heavy.state === 'resting' || player.x > 1600) && shown.gone === undefined) shown.gone = shown.t;
  }

  function atPrint(dt) {
    if (!fitting) {
      if (read || player.dead || Math.abs(player.x - 7380) > 330 || player.y + player.h < 420) return;
      fitting = { t: 0 };
    }
    fitting.t += dt;
  }

  // ---------- Her help, only if asked ----------
  const ROOMS = [
    { from: 900, to: 2100, group: 0, lid: 0 },
    { from: 2300, to: 3800, group: 1, lid: 1 },
    { from: 4480, to: 5100, group: 3, lid: 0 }, // the broken road
    { from: 7500, to: 9140, group: 4, lid: 0 },
  ];
  const ROAD = 2;
  function stuck(dt) {
    const now = ROOMS.findIndex((r) => player.x > r.from && player.x < r.to);
    if (now !== room) { room = now; inRoom = 0; asked = null; }
    else if (room >= 0) inRoom += dt;
    if (asked && (asked.t += dt) > 8) { asked = null; inRoom = 0; }
  }
  function ask() { if (room >= 0) asked = { t: 0 }; }

  // ---------- The small buttons ----------
  const STYLE = 'position:fixed;transform:translateX(-50%);z-index:5;padding:8px 14px;border-radius:18px;border:1px solid #8a82a8;background:rgba(30,24,44,.85);color:#ece6d4;font:14px Georgia,serif;touch-action:manipulation';
  function button(id, where, press) {
    let b = document.getElementById(id);
    if (b) return b;
    b = document.createElement('button');
    b.id = id;
    b.type = 'button';
    b.style.cssText = STYLE + ';display:none;' + where;
    b.addEventListener('click', () => { press(); b.blur(); });
    document.body.append(b);
    return b;
  }
  function chrome() {
    const on = here() && !menu.paused && !dome.looking && gate.state !== 'open';
    // Its own buttons: the test room has one of the same look (thread.js).
    const again_ = button('wells-again', 'left:50%;top:8px', again);
    const help = button('wells-ask', 'left:50%;top:52px', () => (level.maps ? maps.ask() : ask()));
    again_.style.display = on ? 'block' : 'none';
    help.style.display = on && (level.maps ? maps.wantsHelp : room >= 0 && inRoom > STUCK && !asked) ? 'block' : 'none';
    if (!on) return;
    again_.textContent = '↻ ' + t('Room again') + (menu.touch ? '' : ' (R)');
    help.textContent = t('Ask her');
  }

  // Back to the last lamp behind him, with everything in the room as it was.
  function again() {
    if (!here() || menu.paused || player.dead) return;
    const lamp = [...player.lit.keys()].filter((c) => c.x <= player.x + 200).sort((a, b) => b.x - a.x)[0];
    player.checkpoint = lamp ?? { x: level.spawn.x, y: level.spawn.y + 40 };
    player.respawn();
    sound.play('recall');
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyR' && !e.repeat && !e.ctrlKey && !e.metaKey) again();
  });

  // ---------- The door ----------
  const scene = () => (gate.state !== 'open' ? null : read || gate.quiet ? 99 : gate.openFor);
  const playing = () => !!level.inkwells && !read && gate.state === 'open' && !gate.quiet;
  const BOTTLE = { x: 9320, y: 138 }; // on a shelf no water reached

  function sounds(dt) {
    const t = gate.openFor;
    for (const [at, name] of [[0.6, 'reveal'], [3, 'page'], [6.2, 'memory']]) {
      if (t >= at && t - dt < at) sound.play(name);
    }
  }

  // ---------- Drawing ----------
  function glow(c, x, y, r, rgb, a) {
    if (a <= 0.01) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb}, ${clamp01(a)})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function line(c, pts, colour, width) {
    c.strokeStyle = colour; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  }
  function box(c, x, y, w, h, fill, edge, lw = 2) {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
    if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.strokeRect(x, y, w, h); }
  }

  // One colour to each set of joined wells, so a pipe can be followed by eye.
  const BANDS = ['#e0b25a', '#6fd0c0', '#d987c8', '#9fd66a', '#ff9a6a', '#8fb4ff'];

  function pipes(c) {
    const groups = new Map();
    for (const lid of lids) (groups.get(lid.group) ?? groups.set(lid.group, []).get(lid.group)).push(lid);
    for (const [group, set] of groups) {
      const y = 530, first = set[0].x + set[0].w / 2, last = set.at(-1).x + set.at(-1).w / 2;
      line(c, [[first, y], [last, y]], '#3a2a14', 13);
      line(c, [[first, y], [last, y]], '#a8823c', 9);
      line(c, [[first, y - 3], [last, y - 3]], 'rgba(255, 226, 160, 0.6)', 2);
      for (let x = first + 30; x < last - 20; x += 60) box(c, x, y - 7, 9, 14, BANDS[group % BANDS.length], '#2a1c08', 1.5);
    }
  }

  function well(c, lid, time) {
    const [x, top, w] = lid.rect, band = BANDS[lid.group % BANDS.length];
    const tall = 540 - top;
    // The ink standing in it, and the glass about it.
    const fill = c.createLinearGradient(0, top, 0, 540);
    fill.addColorStop(0, '#3a2c7a');
    fill.addColorStop(1, '#120b30');
    box(c, x + 5, top + 12, w - 10, tall - 12, fill);
    line(c, [[x + 8, top + 18 + Math.sin(time * 2 + x) * 2], [x + w - 8, top + 18 - Math.sin(time * 2 + x) * 2]], 'rgba(170, 140, 255, 0.8)', 2);
    box(c, x + 2, top + 8, w - 4, tall, 'rgba(190, 220, 255, 0.1)', '#a9c8e8', 2);
    line(c, [[x + 9, top + 22], [x + 9, 522]], 'rgba(255, 255, 255, 0.35)', 3);
    // Its lid.
    box(c, x - 3, top, w + 6, 11, '#8a5a36', '#24140a');
    line(c, [[x + 4, top + 4], [x + w - 4, top + 4]], 'rgba(255, 214, 160, 0.55)', 1.5);
    box(c, x + w / 2 - 12, top + 11, 24, 7, band, '#2a1c08', 1.5);
    box(c, x - 1, 500, w + 2, 8, band, '#2a1c08', 1.5); // and the band of its set
  }

  // The copyists' two lamps, fixed to the posts of the door, and the shelf.
  function hall(c) {
    const t = scene();
    const lit = t === null ? 0 : span(t, 0.6, 1.4);
    for (const [x, way] of [[9768, 1], [10004, -1]]) {
      line(c, [[x + 24 * way, 138], [x, 138], [x, 144]], '#8a7440', 3); // its bracket
      if (lit > 0) glow(c, x, 156, 56, '255, 214, 140', 0.75 * lit);
      c.fillStyle = lit > 0.5 ? '#ffe6b0' : '#2c3452';
      c.strokeStyle = '#c9a25c'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(x, 156, 7, 10, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      box(c, x - 10, 143, 20, 5, '#6d5a34', '#c9a25c', 1.5);
      box(c, x - 4, 166, 8, 4, '#6d5a34', '#c9a25c', 1);
    }
    const { x, y } = BOTTLE;
    box(c, x - 34, y + 16, 68, 8, '#6d4a34', '#1c0f08');
    line(c, [[x - 26, y + 24], [x - 16, y + 40]], '#6d4a34', 4);
    line(c, [[x + 26, y + 24], [x + 16, y + 40]], '#6d4a34', 4);
    const open = t === null ? 0 : span(t, 3, 3.8);
    if (open > 0) glow(c, x, y, 80, '120, 240, 150', 0.75 * open);
    box(c, x - 11, y - 8, 22, 24, open > 0.4 ? '#3f9a62' : '#22324a', '#cfe4ff', 1.5);
    box(c, x - 5, y - 15, 10, 8, 'rgba(190, 220, 255, 0.4)', '#cfe4ff', 1.5);
    c.save(); // the cork, out and lying by it once the light has been to it
    c.translate(x + open * 24, y - 19 + open * 31);
    c.rotate(open * 1.5);
    box(c, -5, -4, 10, 8, '#b08050', '#3a2410', 1.5);
    c.restore();
  }

  function footprint(c, p, time) {
    if (p.at === null) return;
    const k = clamp01((clock - p.at) / 0.6), lit = fitting && p.fits ? span(fitting.t, 1.8, 2.6) * (1 - span(fitting.t, 6, 7)) : 0;
    c.save();
    c.translate(p.x, p.y);
    c.globalAlpha = k;
    if (lit > 0) glow(c, 0, -2, 34, '190, 230, 255', 0.9 * lit);
    c.fillStyle = lit > 0.3 ? '#dff4ff' : 'rgba(150, 200, 255, 0.75)';
    c.beginPath(); c.ellipse(-1, -2, 7, 3, 0, 0, Math.PI * 2); c.fill();
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(7 + (i % 2), -4.5 + i * 1.6, 1.2, 0, Math.PI * 2); c.fill(); }
    const drip = (time * 0.5 + p.x * 0.013) % 1;
    c.fillStyle = `rgba(190, 225, 255, ${(1 - drip) * 0.6})`;
    c.fillRect(-8 + (p.x % 13), -2 + drip * 5, 1.5, 3);
    c.restore();
  }

  // The leaves, the ink running off the broken ends, and the wire from the
  // blade that has to be stopped.
  function brokenRoad(c, time) {
    const b = level.bridge;
    if (!b || !bridge) return;
    for (const [x, high, w, bottom] of level.drips) {
      const top = Math.max(high, -40); // only what can be seen is painted
      for (let i = 30; i < w; i += 58) {
        const sx = x + i + Math.sin(i * 1.7) * 12;
        if (sx < cameraX() - 20 || sx > cameraX() + view.width + 20) continue;
        line(c, [[sx, top], [sx, bottom - 12]], 'rgba(120, 90, 220, 0.16)', 5);
        for (let n = 0; n < 4; n++) {
          const p = (time * 0.45 + n / 4 + i * 0.013) % 1;
          line(c, [[sx, mix(top, bottom - 20, p)], [sx, mix(top, bottom - 20, p) + 13]], 'rgba(170, 140, 255, 0.55)', 2.5);
        }
        line(c, [[sx - 11, bottom - 10], [sx + 11, bottom - 10]], 'rgba(150, 120, 255, 0.4)', 2);
      }
    }
    const held = !!objects.switches[b.switchIndex]?.pressed, blade = level.blades[level.catches[b.switchIndex]];
    const rod = objects.blades[level.catches[b.switchIndex]];
    if (blade) {
      const at = 66, wheel = rod ? { x: mix(blade.x, rod.x, (at - blade.y) / (rod.y - blade.y)), y: at } : { x: blade.x, y: at };
      line(c, [[b.right + 10, b.y], [b.right + 10, wheel.y], [wheel.x, wheel.y]], held ? '#ffe2a0' : 'rgba(168, 130, 60, 0.75)', held ? 3 : 2);
      c.strokeStyle = held ? '#ffe2a0' : '#a8823c'; c.lineWidth = 3;
      c.beginPath(); c.arc(wheel.x, wheel.y, 9, 0, Math.PI * 2); c.stroke();
      if (held) glow(c, b.right + 10, b.y, 60, '255, 224, 150', 0.6);
    }
    if (demo) fallingBook(c);
    brokenEnds(c, b, time);
    for (const [x, y, w, h] of [bridge.left, bridge.right]) {
      if (w < 1) continue;
      box(c, x, y, w, h * 0.6, '#8a6a34', '#241804');
      line(c, [[x, y + 2], [x + w, y + 2]], '#ffe2a0', 2);
      for (let i = x + 18; i < x + w; i += 36) box(c, i, y + 5, 4, 4, '#ffe2a0');
    }
  }

  function drifter(c, g, time) {
    const x = g.x, y = g.bell + Math.sin(time * 1.6 + g.to) * 2, end = g.carry;
    for (let i = 0; i < 7; i++) { // trailing arms, gathered round whatever it has taken
      const from = x - 30 + i * 10, sway = Math.sin(time * 2.4 + i * 0.9) * 7 - g.dir * 9;
      const to = g.carries ? [x + (i - 3) * 5, end + 12 - Math.abs(i - 3) * 3] : [from + sway * 1.6, end + 22 + (i % 3) * 9];
      c.strokeStyle = 'rgba(150, 110, 220, 0.75)'; c.lineWidth = 3 - Math.abs(i - 3) * 0.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(from, y + 12); c.quadraticCurveTo(from + sway, (y + to[1]) / 2 + 12, ...to); c.stroke();
    }
    glow(c, x, y, 74, '140, 100, 230', 0.3);
    c.fillStyle = 'rgba(34, 20, 66, 0.94)';
    c.strokeStyle = '#a58ae8';
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(x - 40, y + 14);
    c.bezierCurveTo(x - 42, y - 40, x + 42, y - 40, x + 40, y + 14);
    for (let i = 0; i < 5; i++) c.quadraticCurveTo(x + 32 - i * 16, y + 24 + Math.sin(time * 3 + i) * 3, x + 24 - i * 16, y + 13);
    c.closePath(); c.fill(); c.stroke();
    for (let i = 0; i < 9; i++) { // barbs round the crown
      const a = Math.PI * (1.08 + (i * 0.84) / 8), bx = x + Math.cos(a) * 36, by = y - 2 + Math.sin(a) * 27, long = 9 + (i % 2) * 4;
      line(c, [[bx, by], [bx + Math.cos(a) * long, by + Math.sin(a) * long]], '#ff9a8a', 2.5);
    }
    if (g.full > 0) glow(c, x, y + 2, 34, '170, 235, 255', 0.55 * g.full * (g.carries ? clamp01(g.left / KEEPS + 0.15) : 1));
    // Its eyes follow him.
    const look = Math.max(-7, Math.min(7, (player.x - x) / 24));
    for (const side of [-13, 13]) {
      glow(c, x + side + look, y - 6, 12, '190, 225, 255', 0.7);
      c.fillStyle = '#eef8ff';
      c.beginPath(); c.ellipse(x + side + look, y - 6, 5, 3.2, side < 0 ? 0.2 : -0.2, 0, Math.PI * 2); c.fill();
    }
    if (g.carries) { // how long the light has left in it
      const k = clamp01(g.left / KEEPS);
      c.strokeStyle = k < 0.3 ? '#ffb36b' : '#bfeaff'; c.lineWidth = 3;
      c.beginPath(); c.arc(x, y - 46, 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); c.stroke();
    }
  }

  // Her handwriting, in Segoe Print where Segoe Script would draw č wrongly.
  function write(c, text, x, y, progress, ink, halo) {
    if (progress <= 0) return;
    c.save();
    c.font = /[čćđČĆĐ]/.test(text) ? 'italic 25px "Segoe Print", "Bradley Hand", cursive'
      : 'italic 27px "Segoe Script", "Bradley Hand", "Snell Roundhand", cursive';
    const wide = c.measureText(text).width, left = x - wide / 2;
    c.beginPath(); c.rect(left - 8, y - 40, (wide + 18) * progress, 60); c.clip();
    c.shadowColor = halo;
    c.shadowBlur = 10 * view.scale;
    c.fillStyle = ink;
    c.fillText(text, left, y);
    c.restore();
  }

  function herAtWells(c, time) {
    const lid = lids.find((l) => l.group === 0 && l.i === 0), other = lids.find((l) => l.group === 0 && l.i === 1);
    if (!lid || !other) return;
    const t = shown.t, seen = span(t, 0.1, 0.7) * (shown.gone === undefined ? 1 : 1 - span(t, shown.gone, shown.gone + 0.8));
    if (seen <= 0) return;
    const x = lid.x + lid.w / 2 - 8, top = lid.rect[1], bend = pushing() * 5;
    waking.girl(c, x, top + bend, seen, time, 1);
    c.save();
    c.globalAlpha = seen;
    if (bend > 1) { // both hands on the wood
      line(c, [[x + 4, top - 22 + bend], [x + 16, top]], '#e6f3fd', 3);
      line(c, [[x - 4, top - 22 + bend], [x + 24, top]], '#e6f3fd', 3);
    }
    const bx = other.x + other.w / 2, by = other.rect[1] - 6; // her paper boat, going up
    c.fillStyle = '#f4f0e4'; c.strokeStyle = '#5a5a72'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(bx - 18, by - 4); c.lineTo(bx + 18, by - 4); c.lineTo(bx + 9, by + 5); c.lineTo(bx - 9, by + 5); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(bx, by - 18); c.lineTo(bx + 9, by - 4); c.lineTo(bx - 9, by - 4); c.closePath(); c.fill(); c.stroke();
    glow(c, bx, by - 6, 30, '190, 230, 255', 0.4);
    c.restore();
    c.save();
    c.globalAlpha = seen;
    write(c, t_(LINE_PUSH), 1300, 250, span(shown.t, 2.4, 4), '#d8f1ff', 'rgba(120, 205, 255, 0.95)');
    c.restore();
  }

  function herAtPrint(c, time) {
    const t = fitting.t, seen = span(t, 0, 0.6) * (1 - span(t, 6, 7));
    if (seen <= 0) return;
    const x = mix(7350, 7420, span(t, 0.9, 1.8)), looking = span(t, 2.6, 3) * (1 - span(t, 4.4, 4.8));
    const faces = t < 4.6 ? 1 : player.x + player.w / 2 < x ? -1 : 1;
    c.save();
    c.translate(x, 440);
    c.rotate(looking * 0.22 * faces); // head bent to her own dry foot
    c.translate(-x, -440);
    waking.girl(c, x, 440, seen, time, faces);
    c.restore();
    if (looking > 0) {
      c.save();
      c.globalAlpha = seen * looking;
      c.setLineDash([2, 6]);
      line(c, [[x + 6, 396], [x + 2, 432]], 'rgba(216, 241, 255, 0.9)', 1.5);
      c.setLineDash([]);
      c.restore();
    }
  }

  // The dotted way of the Ember Orb to the lid she would weigh.
  function herHelp(c, time) {
    const r = ROOMS[room], lid = r && lids.find((l) => l.group === r.group && l.i === r.lid);
    if (!lid) return;
    const t = asked.t, seen = span(t, 0, 0.5) * (1 - span(t, 7, 8));
    const x = player.x + player.w / 2 - 46, feet = player.y + player.h;
    const mx = player.x + player.w / 2, drawn = span(t, 0.6, 2);
    const dots = (from, to, colour, lift) => {
      c.save();
      c.globalAlpha = seen;
      for (let i = 1; i <= 14; i++) {
        const k = i / 15;
        if (k > drawn) break;
        c.fillStyle = colour;
        c.beginPath(); c.arc(mix(from.x, to.x, k), mix(from.y, to.y, k) - Math.sin(k * Math.PI) * lift, 3, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    };
    if (room === ROAD && !vault.has('shield')) { // not up there yet: she waits on the low road
      waking.girl(c, 5000, 440, seen, time, -1);
      dots({ x: mx, y: feet - 20 }, { x: 4975, y: 412 }, '#d8f1ff', 40);
      return;
    }
    if (room === ROAD && feet <= 201 && gluttons[1]) { // up there: the light goes to the Glutton
      const g = gluttons[1];
      waking.girl(c, x, feet, seen, time, 1);
      dots(orb.state === 'held' ? orb.hand() : orb, { x: g.x, y: g.carry }, '#bfeaff', 30);
      return;
    }
    // Not a second of her, while she is still there at the first lid.
    if (!(shown && shown.gone === undefined && onScreen(1215))) waking.girl(c, x, feet, seen, time, 1);
    const from = heavy.state === 'held' ? orb.hand() : heavy, to = { x: lid.x + lid.w / 2, y: lid.rect[1] - 14 };
    dots(from, to, '#ffb36b', 70);
    c.save();
    c.globalAlpha = seen;
    glow(c, to.x, to.y + 10, 40, '255, 170, 90', 0.6 * drawn);
    c.restore();
  }

  const LINE_PUSH = 'I can\'t reach. You push.';
  const LINE_MINE = 'You kept mine.';
  const t_ = (text) => t(text); // (inside the scenes, t is the time)

  return {
    here,
    write,
    bears,
    drip,
    camera,
    ask,
    again,
    chrome,
    // Wells and creatures are made when the level is: after its ground is painted.
    load() {
      for (const lid of lids) setSolid(lid.rect, false);
      lids = [];
      gluttons = [];
      prints = [];
      shown = fitting = asked = null;
      room = -1;
      inRoom = 0;
      if (!here()) return;
      read = objects.doorOpened(level.index);
      prints = (level.footprints ?? []).map(([x, y]) => ({ x, y, at: null, fits: x === 7420 }));
      makeLids();
      makeGluttons();
      bridge = null; // its old rects went with the old level
      makeBridge();
      demo = null;
      demoed = false;
      warned = 0;
    },
    // At the start and after a death, or when a room is begun again.
    reset() {
      if (!here()) return;
      makeLids();
      makeGluttons();
      makeBridge();
      endShowing();
      if (shown && shown.seen < 6) shown = null;
      asked = null;
    },
    // Before the hero moves, so that what he stands on has already gone where it goes.
    update(dt) {
      if (!here()) return;
      if (!level.inkwells) { // only the Gluttons, away from the wells
        for (const g of gluttons) swim(g, dt);
        return;
      }
      atWells(dt);
      moveLids(dt);
      for (const g of gluttons) swim(g, dt);
      showRoad(dt);
      runBridge(dt);
      // A light hung in mid-air is put aside by a lid that comes up under it.
      if (orb.state === 'resting' && !carried()) {
        for (const lid of lids) if (touches(orb, ...lid.rect) && orb.y + orb.r > lid.rect[1] + 4) pushOut(orb);
      }
      tread();
      atPrint(dt);
      stuck(dt);
      if (playing()) sounds(dt);
    },
    get lasts() { return playing() ? SCENE : 0; },

    // The glass, the pipes and what hangs in the hall, behind the hero.
    fixtures(c, time) {
      if (!level.inkwells || level.relic) return;
      hall(c);
      pipes(c);
      for (const lid of lids) well(c, lid, time);
      for (const p of prints) footprint(c, p, time);
      brokenRoad(c, time);
    },

    // The creatures and Iri, before him.
    over(c, time) {
      if (!here()) return;
      for (const g of gluttons) if (g.x > cameraX() - 120 && g.x < cameraX() + view.width + 120) drifter(c, g, time);
      if (shown) herAtWells(c, time);
      if (fitting) herAtPrint(c, time);
      if (asked) herHelp(c, time);
      if (!level.inkwells) return;
      warning(c);
      const t = scene();
      if (t === null || t === 99) return;
      const seen = span(t, 4.4, 5);
      if (seen > 0) waking.girl(c, 9270, 250, seen * (1 - span(t, SCENE - 0.8, SCENE)), time, 1);
      c.save();
      c.globalAlpha = 1 - span(t, SCENE - 0.8, SCENE);
      write(c, t_(LINE_MINE), 9300, 96, span(t, 6, 7.4), '#b9ffca', 'rgba(70, 220, 110, 0.95)');
      c.restore();
    },

    // For trying things out from the console.
    get state() { return { demo: demo && [demo.t, demo.at, !!demo.blade.snagged], warned, bridge: bridge && bridge.k, lids: lids.map((l) => Math.round(l.rect[1])), gluttons: gluttons.map((g) => ({ x: Math.round(g.x), dir: g.dir, carries: g.carries })), shown: shown && shown.t, fitting: fitting && fitting.t, room, inRoom }; },
  };
})();
