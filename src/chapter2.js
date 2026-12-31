// What Levels 13 to 15 bring to the Drowned Library.
// level.drawers: [{ x, y, w, plate, side }] a catalogue drawer that slides out
//   as a step while its plate is weighed, and back in when it is not.
// level.flood: black ink that climbs once the hero is inside; a weighed sluice
//   plate slows it.
// level.scales: [{ a: [x, y, w], b: [x, y, w], travel }] two pans on one beam:
//   the Ember Orb on one lowers it and raises the other.
// level.blanks: pale pages that drift after the hero and keep out of the light.
// level.silverfish: small, quick and soft, in groups.
// level.dread: the Dread Shade, which an ordinary light holds only briefly.
const DRAWER_SPEED = 2.2;            // of its whole length, per second
const FLOOD_SLOWED = 0.3;            // of its pace, with the sluice weighed
const SCALE_SPEED = 160;
const BLANK_R = 16, BLANK_SPEED = 52, BLANK_SIGHT = 380;
const FISH_W = 26, FISH_H = 12, SILVER_SPEED = 55, SILVER_HUNT = 130, SILVER_SIGHT = 300;
const DREAD_R = 26, DREAD_SPEED = 82, DREAD_SIGHT = 420;
const DREAD_HOLD = 2.6;              // seconds an ordinary light can hold it
const DREAD_STAGGER = 1.4;           // and a throw can stop it

const deep = {
  drawers: [], scales: [], blanks: [], silver: [], dread: [], flood: null,

  reset() {
    for (const d of this.drawers) setSolid(d.rect, false);
    for (const s of this.scales) { setSolid(s.pa, false); setSolid(s.pb, false); }
    this.drawers = level.drawers.map((d) => ({ ...d, k: 0, rect: [d.x, d.y, 0, 16] }));
    this.scales = level.scales.map((s) => ({ ...s, tilt: 0, pa: [s.a[0], s.a[1], s.a[2], 14], pb: [s.b[0], s.b[1], s.b[2], 14] }));
    for (const s of this.scales) { setSolid(s.pa, true); setSolid(s.pb, true); }
    this.flood = level.flood && { ...level.flood, surface: level.flood.from, rising: false };
    this.blanks = level.blanks.map((b) => ({ ...b, homeX: b.x, homeY: b.y, gone: false }));
    this.silver = level.silverfish.map((f) => ({ x: f.x, floor: f.floor, y: f.floor - FISH_H, min: f.range[0], max: f.range[1], dir: -1, dazed: 0, away: 0, dead: false }));
    this.dread = level.dread.map((d) => ({ ...d, homeX: d.x, homeY: d.y, gone: false, held: 0, stagger: 0, seen: false, hit: false }));
  },

  update(dt) {
    this.updateDrawers(dt);
    this.updateScales(dt);
    this.updateFlood(dt);
    for (const b of this.blanks) this.updateBlank(b, dt);
    for (const f of this.silver) this.updateSilver(f, dt);
    for (const d of this.dread) this.updateDread(d, dt);
  },

  updateDrawers(dt) {
    for (const d of this.drawers) {
      const out = !!objects.switches[d.plate]?.pressed, was = d.k;
      let k = Math.max(0, Math.min(1, d.k + (out ? dt : -dt) * DRAWER_SPEED));
      const wide = d.w * k, x = d.side === 'left' ? d.x : d.x + d.w - wide;
      // It never shoves into the hero: it waits for them to move.
      if (k > was && !player.dead && playerOverlaps([x, d.y, wide, 16])) continue;
      if (was === 0 && k > 0) sound.play('rattle');
      // Drawn out from under the Ember Orb, it lets the orb fall.
      if (k < was && heavy.state === 'resting' && Math.abs(heavy.y + heavy.r - d.y) < 3 &&
          heavy.x > d.rect[0] && heavy.x < d.rect[0] + d.rect[2] && (heavy.x < x || heavy.x > x + wide)) {
        Object.assign(heavy, { state: 'flying', r: ORB_FLY_RADIUS, vx: 0, vy: 0 });
      }
      d.k = k;
      d.rect[0] = x;
      d.rect[2] = wide;
      setSolid(d.rect, wide > 6);
    }
  },

  updateScales(dt) {
    for (const s of this.scales) {
      const on = (p) => heavy.state === 'resting' && heavy.x > p[0] && heavy.x < p[0] + p[2] && Math.abs(heavy.y + heavy.r - p[1]) < 3;
      const to = on(s.pa) ? s.travel : on(s.pb) ? -s.travel : 0;
      const step = Math.sign(to - s.tilt) * Math.min(Math.abs(to - s.tilt), SCALE_SPEED * dt);
      if (!step) continue;
      // A pan sinking onto the hero waits for them to move.
      const under = (p, move) => move > 0 && !player.dead && playerOverlaps([p[0], p[1] + 14, p[2], move + 1]);
      if (under(s.pa, step) || under(s.pb, -step)) continue;
      if (s.tilt === 0) sound.play('rattle');
      s.tilt += step;
      for (const [pan, move] of [[s.pa, step], [s.pb, -step]]) {
        const [x, y, w] = pan;
        const riding = !player.dead && player.grounded && Math.abs(player.y + player.h - y) < 3 && player.x < x + w && player.x + player.w > x;
        for (const o of [orb, heavy]) {
          if (o.state === 'resting' && o.x > x && o.x < x + w && Math.abs(o.y + o.r - y) < 3) o.y += move;
        }
        pan[1] += move;
        if (riding) player.y += move;
      }
    }
  },

  updateFlood(dt) {
    const f = this.flood;
    if (!f) return;
    const at = player.x + player.w / 2;
    if (!player.dead && !f.rising && at > f.start && at < f.x1) {
      f.rising = true;
      sound.play('splash');
    }
    if (f.rising) f.surface = Math.max(f.to, f.surface - f.speed * (objects.switches[f.sluice]?.pressed ? FLOOD_SLOWED : 1) * dt);
    if (!player.dead && at > f.x0 && at < f.x1 && player.y + player.h > f.surface + 8) {
      ink.splash(at, f.surface);
      player.hurt();
    }
  },

  updateBlank(b, dt) {
    if (b.gone) return;
    const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
    const lit = orb.state === 'resting', dx = b.x - orb.x, dy = b.y - orb.y, away = Math.hypot(dx, dy) || 1;
    // Thrown, the golden light burns it away; an ordinary one passes through.
    if (vault.has('banish') && orb.state === 'flying' && Math.hypot(dx, dy) < BLANK_R + orb.r + 6) {
      b.gone = true;
      sound.play('wail');
      debris.burst(b.x - 14, b.y - 16, 28, 32);
      return;
    }
    const edge = lightRadius() + BLANK_R;
    if (lit && away < edge) { // pushed out to where the light ends
      b.x += (dx / away) * 220 * dt;
      b.y += (dy / away) * 220 * dt;
    } else {
      const hunting = !player.dead && cx > b.range[0] && cx < b.range[1] && Math.hypot(cx - b.x, cy - b.y) < BLANK_SIGHT;
      const tx = hunting ? cx : b.homeX, ty = hunting ? cy : b.homeY, far = Math.hypot(tx - b.x, ty - b.y);
      if (far > 1) {
        const step = Math.min(far, BLANK_SPEED * dt);
        const nx = b.x + ((tx - b.x) / far) * step, ny = b.y + ((ty - b.y) / far) * step;
        if (!lit || Math.hypot(nx - orb.x, ny - orb.y) >= edge) { b.x = nx; b.y = ny; }
      }
    }
    if (playerOverlaps([b.x - 11, b.y - 13, 22, 26])) player.hurt();
  },

  updateSilver(f, dt) {
    if (f.dead) return;
    const rect = [f.x, f.y, FISH_W, FISH_H];
    const die = () => { f.dead = true; debris.burst(f.x, f.y - 4, FISH_W, FISH_H + 4); sound.play('squelch'); };
    if ((heavy.state === 'flying' || (heavy.state === 'resting' && heavy.landedAt === clock)) && touches(heavy, ...rect)) return die();
    if (orb.state === 'flying' && f.dazed <= 0 && touches({ x: orb.x, y: orb.y, r: ORB_FLY_RADIUS + 8 }, ...rect)) f.dazed = 4;
    if (f.dazed > 0) {
      f.dazed = Math.max(0, f.dazed - dt);
      f.away = TURN_BACK;
      return;
    }
    const met = meets(f, rect, dt);
    if (met === 'smashed') return die();
    if (met) return;
    const off = player.x + player.w / 2 - (f.x + FISH_W / 2);
    const hunting = !(f.away > 0) && !player.dead && Math.abs(off) < SILVER_SIGHT && inReach(f.floor) &&
                    player.x > f.min - 60 && player.x < f.max + 60;
    if (hunting && Math.abs(off) > 6) f.dir = Math.sign(off);
    f.x = Math.max(f.min, Math.min(f.max - FISH_W, f.x + f.dir * (hunting ? SILVER_HUNT : SILVER_SPEED) * dt));
    if (!hunting && f.x <= f.min) f.dir = 1;
    if (!hunting && f.x >= f.max - FISH_W) f.dir = -1;
    if (playerOverlaps([f.x + 3, f.y + 2, FISH_W - 6, FISH_H - 2])) player.hurt();
  },

  updateDread(d, dt) {
    if (d.gone) return;
    const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
    const dx = d.x - orb.x, dy = d.y - orb.y, away = Math.hypot(dx, dy) || 1;
    const out = orb.state === 'flying' || orb.state === 'resting';
    if (out && vault.has('banish') && away < (orb.state === 'resting' ? lightRadius() : orb.r + 6) + DREAD_R) {
      d.gone = true;
      sound.play('wail');
      debris.burst(d.x - 24, d.y - 30, 48, 60);
      return;
    }
    // A throw that strikes it staggers it, once to a throw.
    if (orb.state === 'flying' && !d.hit && away < DREAD_R + orb.r + 6) {
      d.hit = true;
      d.stagger = DREAD_STAGGER;
      sound.play('wail');
    }
    if (orb.state === 'held') d.hit = false;
    const near = !player.dead && cx > d.range[0] && cx < d.range[1] && Math.hypot(cx - d.x, cy - d.y) < DREAD_SIGHT;
    if (near && !d.seen) sound.play('wail');
    d.seen = near;
    const edge = lightRadius() + DREAD_R;
    if (orb.state === 'resting' && away < edge + 10) { // it claws at the glow
      d.held += dt;
      if (away < edge) { d.x += (dx / away) * 140 * dt; d.y += (dy / away) * 140 * dt; }
      if (d.held >= DREAD_HOLD) {
        d.held = 0;
        orb.shatter();
        sound.play('wail');
      }
    } else {
      d.held = 0;
      if (d.stagger > 0) d.stagger -= dt;
      else {
        const tx = near ? cx : d.homeX, ty = near ? cy : d.homeY, far = Math.hypot(tx - d.x, ty - d.y);
        if (far > 1) {
          const step = Math.min(far, DREAD_SPEED * dt);
          d.x += ((tx - d.x) / far) * step;
          d.y += ((ty - d.y) / far) * step;
        }
      }
    }
    if (d.stagger <= 0 && playerOverlaps([d.x - 17, d.y - 24, 34, 48])) player.hurt();
  },

  // A book press flattens silverfish as it does the rest.
  crush(x, y, w, h) {
    for (const f of this.silver) {
      if (f.dead || !touches({ x: f.x + FISH_W / 2, y: f.y + FISH_H / 2, r: 6 }, x, y, w, h)) continue;
      f.dead = true;
      debris.burst(f.x, f.y - 4, FISH_W, FISH_H + 4);
      sound.play('squelch');
    }
  },

  draw(c, time) {
    for (const d of this.drawers) this.drawDrawer(c, d);
    for (const s of this.scales) this.drawScale(c, s);
    for (const b of this.blanks) if (!b.gone) this.drawBlank(c, b, time);
    for (const f of this.silver) if (!f.dead) this.drawSilver(c, f, time);
    for (const d of this.dread) if (!d.gone) this.drawDread(c, d, time);
  },

  drawDrawer(c, d) {
    // The slot it comes out of, so it is known before it is seen.
    const slot = d.side === 'left' ? d.x - 8 : d.x + d.w;
    c.fillStyle = '#1b120c';
    c.fillRect(slot, d.y - 8, 8, 32);
    c.strokeStyle = 'rgba(217, 169, 90, 0.35)';
    c.setLineDash([6, 6]);
    c.lineWidth = 1.5;
    c.strokeRect(d.x, d.y, d.w, 16);
    c.setLineDash([]);
    const [x, y, w, h] = d.rect;
    if (w < 1) return;
    c.fillStyle = '#6b4a2c';
    c.fillRect(x, y, w, h);
    c.fillStyle = '#e0bd74';
    c.fillRect(x, y, w, 3);
    c.strokeStyle = '#1b120c';
    c.lineWidth = 2;
    c.strokeRect(x + 1, y + 1, w - 2, h - 2);
    for (let at = x + 24; at < x + w - 8; at += 40) {
      c.fillStyle = '#d9a95a';
      c.fillRect(at - 6, y + 7, 12, 4);
    }
  },

  drawScale(c, s) {
    c.strokeStyle = '#b08a48';
    c.lineWidth = 3;
    for (const [x, y, w] of [s.pa, s.pb]) {
      c.beginPath(); // the chains it hangs by
      c.moveTo(x + 8, y);
      c.lineTo(x + w / 2, -500);
      c.lineTo(x + w - 8, y);
      c.stroke();
      c.fillStyle = '#8a6a34';
      c.fillRect(x, y, w, 14);
      c.fillStyle = '#f0c884';
      c.fillRect(x, y, w, 3);
      c.strokeStyle = '#1b120c';
      c.lineWidth = 2;
      c.strokeRect(x + 1, y + 1, w - 2, 12);
      c.strokeStyle = '#b08a48';
      c.lineWidth = 3;
    }
  },

  drawBlank(c, b, time) {
    // What it is doing shows in how its pages hold together.
    const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
    const shy = orb.state === 'resting' && Math.hypot(b.x - orb.x, b.y - orb.y) < lightRadius() + BLANK_R + 12;
    const rush = !shy && !player.dead && cx > b.range[0] && cx < b.range[1] && Math.hypot(cx - b.x, cy - b.y) < BLANK_SIGHT;
    const sheet = (x, y, turn, size, fill) => {
      c.save();
      c.translate(x, y);
      c.rotate(turn);
      c.scale(size, size);
      c.beginPath();
      for (const [px, py] of [[-9, -12], [7, -13], [10, -6], [7, -2], [10, 4], [8, 12], [2, 9], [-3, 13], [-8, 8], [-10, -1], [-7, -5]]) c.lineTo(px, py);
      c.closePath();
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = '#51505a';
      c.lineWidth = 1.8;
      c.stroke();
      c.restore();
    };
    c.save();
    c.translate(b.x, b.y + 18);
    const spread = shy ? 1.45 : rush ? 0.95 : 1.1;
    const back = Math.sign(b.x - cx) || 1; // loose pages stream out behind it
    [[-17, -30, -0.7, 0.55], [16, -34, 0.5, 0.5], [-20, -8, 0.4, 0.62], [19, -9, -0.5, 0.58], [2, -40, 0.15, 0.4]].forEach(([x, y, turn, size], i) => {
      const swirl = time * (rush ? 6 : 2.2) + i * 1.7 + b.homeX;
      sheet(x * spread + Math.cos(swirl) * 3 + (rush ? back * (8 + i * 3) : 0), -18 + (y + 18) * spread + Math.sin(swirl) * 3,
            turn + Math.sin(swirl) * 0.5, size, 'rgba(208, 208, 198, 0.95)');
    });
    const bob = Math.sin(time * 2 + b.homeX) * 2;
    sheet(0, -18 + bob, rush ? -back * 0.35 : shy ? back * 0.3 : Math.sin(time * 1.4 + b.homeX) * 0.14, 1.25, '#eeeee2');
    c.fillStyle = '#23222c';
    for (const x of [-5, 5]) { // two torn holes
      const y = -21 + bob, tall = shy ? 2 : rush ? 7 : 5;
      c.beginPath();
      for (const [px, py] of [[x - 3, y], [x, y - tall], [x + 3.5, y - 1], [x + 1, y + tall], [x - 2, y + 2]]) c.lineTo(px, py);
      c.fill();
    }
    if (rush) { // and a torn mouth
      c.beginPath();
      for (const [px, py] of [[-7, -9], [-3, -6], [0, -10], [3, -6], [8, -9], [3, -1], [-3, -1]]) c.lineTo(px, py + bob);
      c.fill();
    }
    c.restore();
  },

  drawSilver(c, f, time) {
    const stunned = f.dazed > 0, dir = f.dir;
    c.save();
    c.translate(f.x + FISH_W / 2, f.y + FISH_H / 2);
    c.scale(dir, stunned ? -1 : 1);
    c.strokeStyle = '#cfd8e4';
    c.lineWidth = 1.5;
    c.beginPath();
    for (let n = -1; n <= 1; n++) { // legs and the three tails
      c.moveTo(n * 6, 2);
      c.lineTo(n * 6 + Math.sin(time * 22 + n * 2) * 3, 8);
      c.moveTo(-11, 0);
      c.lineTo(-20, n * 5 + Math.sin(time * 9 + n) * 2);
    }
    c.moveTo(11, -2);
    c.lineTo(19, -8);
    c.stroke();
    c.fillStyle = '#9aa9bd';
    c.beginPath();
    c.ellipse(0, 0, 13, 5, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#3a4456';
    c.stroke();
    c.fillStyle = stunned ? '#5a6480' : '#141824';
    c.beginPath();
    c.arc(8, -1, 1.8, 0, Math.PI * 2);
    c.fill();
    c.restore();
  },

  drawDread(c, d, time) {
    c.save();
    c.translate(d.x, d.y + Math.sin(time * 2.4) * 3);
    c.globalAlpha = d.stagger > 0 ? 0.6 : 1;
    for (let n = 0; n < 6; n++) { // the smoke it trails
      const k = (time * 0.7 + n / 6) % 1;
      c.fillStyle = `rgba(26, 14, 34, ${0.55 * (1 - k)})`;
      c.beginPath();
      c.arc(Math.sin(time * 2 + n * 2) * 14, 10 + k * 52, 18 * (1 - k * 0.6), 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#1c1026';
    c.strokeStyle = '#07040b';
    c.lineWidth = 3;
    c.beginPath(); // hood and ragged cloak
    c.moveTo(0, -34);
    c.quadraticCurveTo(28, -30, 24, 2);
    c.lineTo(32, 32);
    c.lineTo(15, 22);
    c.lineTo(8, 38);
    c.lineTo(0, 24);
    c.lineTo(-9, 38);
    c.lineTo(-16, 22);
    c.lineTo(-32, 32);
    c.lineTo(-24, 2);
    c.quadraticCurveTo(-28, -30, 0, -34);
    c.fill();
    c.stroke();
    c.fillStyle = '#05030a';
    c.beginPath();
    c.ellipse(0, -13, 15, 17, 0, 0, Math.PI * 2);
    c.fill();
    c.shadowColor = '#ff3b30';
    c.shadowBlur = 12;
    c.fillStyle = '#ff5a40';
    for (const x of [-6, 6]) {
      c.beginPath();
      c.ellipse(x, -16, 3.5, 2.4, x > 0 ? -0.4 : 0.4, 0, Math.PI * 2);
      c.fill();
    }
    c.shadowBlur = 0;
    c.strokeStyle = '#d8cfe0';
    c.lineWidth = 1.5;
    c.beginPath(); // jagged mouth, long claws
    for (let n = 0; n <= 6; n++) c.lineTo(-9 + n * 3, -5 + (n % 2 ? 4 : 0));
    for (const side of [-1, 1]) {
      for (let n = 0; n < 3; n++) {
        c.moveTo(side * 24, 4 + n * 4);
        c.lineTo(side * (38 + Math.sin(time * 6 + n) * 3), 8 + n * 7);
      }
    }
    c.stroke();
    if (d.held > 0) { // the cracks it is making in the light
      c.strokeStyle = `rgba(255, 120, 100, ${Math.min(1, d.held / DREAD_HOLD + 0.2)})`;
      const toward = Math.atan2(orb.y - d.y, orb.x - d.x);
      for (let n = -2; n <= 2; n++) {
        const a = toward + n * 0.3, far = 34 + (d.held / DREAD_HOLD) * 40;
        c.beginPath();
        c.moveTo(Math.cos(a) * 28, Math.sin(a) * 28);
        c.lineTo(Math.cos(a + 0.12) * (28 + far) / 2, Math.sin(a + 0.12) * (28 + far) / 2);
        c.lineTo(Math.cos(a) * far, Math.sin(a) * far);
        c.stroke();
      }
    }
    c.restore();
  },

  // The rising ink, drawn over everything it has swallowed.
  front(c, time) {
    const f = this.flood;
    if (!f || f.surface >= level.height) return;
    c.fillStyle = 'rgba(14, 8, 30, 0.9)';
    c.beginPath();
    c.moveTo(f.x0, level.height + 40);
    for (let x = f.x0; x <= f.x1; x += 40) c.lineTo(x, f.surface + Math.sin(time * 2.4 + x / 37) * 4);
    c.lineTo(f.x1, level.height + 40);
    c.fill();
    c.strokeStyle = 'rgba(150, 120, 255, 0.7)';
    c.lineWidth = 2;
    c.beginPath();
    for (let x = f.x0; x <= f.x1; x += 40) c.lineTo(x, f.surface + Math.sin(time * 2.4 + x / 37) * 4);
    c.stroke();
  },
};
