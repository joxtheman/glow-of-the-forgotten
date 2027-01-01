// Real light: the orbs, lamps and fires light the stone and what lies behind it,
// and whatever stands in the way throws a soft shadow. It is laid over the city
// and the stone only; everything alive is drawn afterwards, as bright as ever.
const lighting = (() => {
  const map = document.createElement('canvas');   // what the picture is multiplied by
  const glows = document.createElement('canvas'); // the lights alone
  const one = document.createElement('canvas');   // one light, with its shadows
  const asked = new URLSearchParams(location.search).get('light'); // ?light=off or =low, to compare
  // For each grade: pixels of light to one of the world, and the places a light
  // is cast from (more than one gives its shadows soft edges).
  const GRADES = [null, [0.25, [[0, 0]]], [1 / 3, [[0, 0], [-11, 4], [11, -4]]]];
  let grade = asked === 'off' ? 0 : asked === 'low' ? 1 : 2;
  let before = 0, frame = 17, slow = 0, cost = 0;

  // A machine that cannot keep up gets plainer shadows, and at the worst none.
  function pace() {
    const now = performance.now(), took = now - before;
    before = now;
    if (asked || document.hidden || took > 100) return;
    frame += (took - frame) * 0.05;
    slow = frame > (grade === 2 ? 24 : 40) ? slow + 1 : 0;
    if (slow > 180) { grade--; slow = 0; frame = 17; }
  }

  // How much shows where no light falls: [the city behind, the stone].
  const tune = { city: 'rgb(96, 104, 154)', stone: 'rgb(160, 168, 208)', boost: 0.24 };
  function ambient() {
    if (level.dark) return ['rgb(205, 205, 222)', 'rgb(234, 234, 244)']; // its own dark does the rest
    if (!level.index) return ['rgb(150, 150, 160)', 'rgb(200, 200, 208)']; // the sleeping city is grey already
    return [tune.city, tune.stone];
  }

  function sources(camera, up, time) {
    const found = [];
    const left = camera, right = camera + view.width, high = view.top - up, low = view.top + view.height - up;
    // `hero` is whether he stands in this light and shadows it: not in the one he holds.
    const add = (x, y, r, rgb, a, shade = true, hero = true) => {
      if (a > 0.02 && x + r > left && x - r < right && y + r > high && y - r < low) {
        found.push({ x, y, r, rgb, a: Math.min(1, a), shade, hero });
      }
    };

    if (!waking.orbless && orb.state !== 'broken') {
      const held = orb.state === 'held', at = held ? orb.origin() : orb;
      const gold = vault.brightened();
      const rgb = [150, 225, 255].map((c, i) => Math.round(c + ([255, 200, 105][i] - c) * gold));
      const faint = !held && ink.under(orb) ? 0.5 : 1; // over ink it gives less
      add(at.x, at.y, held ? 260 : lightRadius() * 2.5, rgb, (held ? 0.9 : 1) * faint, true, !held);
    }
    if (level.heavy && heavy.state !== 'broken') {
      const out = heavy.state !== 'held';
      if (out || orbs.selected === 'heavy') {
        const at = out ? heavy : orb.hand();
        add(at.x, at.y, out ? 250 : 180, [255, 140, 70], out ? 0.95 : 0.65, true, out);
      }
    }
    for (const c of level.checkpoints) {
      if (!player.lit.has(c)) continue;
      const mine = player.checkpoint === c;
      add(c.x + 12, c.y - 58, mine ? 260 : 190, [150, 232, 240], mine ? 0.9 : 0.65);
    }
    for (const f of objects.flames) {
      if (f.burning) add(f.x + FLAME_W / 2, f.y - (f.stop ?? f.h) * 0.55, 230, [255, 138, 60], 0.9 + 0.1 * Math.sin(time * 23 + f.x));
    }
    for (const c of objects.crystals) {
      if (c.left > 0) add(c.x, c.y - 10, 230, [120, 255, 232], 0.35 + c.left / 3);
    }
    for (const i of level.lampSeals) {
      if (!library.lit.includes(i)) continue;
      const [x, y, w] = level.switches[i];
      add(x + w / 2, y - 18, 220, [255, 198, 118], 0.85);
    }
    for (const l of waking.street()) add(l.x, l.y, 250, [255, 194, 104], 0.95 * l.lit);
    for (const m of waking.lamps()) add(m.x, m.y + 20, 210, [255, 206, 130], 0.85 * m.lit);
    const well = shrine.here();
    if (well) {
      const { x, y } = shrine.bowl(well);
      add(x, y - 6, 170, [180, 238, 255], 0.55);
    }
    if (!level.testRoom) add(gate.x, gate.floor - 84, 260, [255, 212, 148], gate.state === 'open' ? 0.95 : 0.65);
    const burst = debris.orbBurst;
    if (burst) add(burst.x, burst.y, 220, [200, 240, 255], 1 - burst.age);
    // The lanterns hung among the far towers. Nothing of the road stands in them.
    for (const [x, height] of art.lanterns) add(x + camera * 0.55, height - up * 0.55, 130, [255, 178, 90], 0.6, false);
    return found;
  }

  // The part of the world a thing hides from a light: the outline of its four
  // corners and of the same corners thrown far off, away from the light.
  function cast(g, lx, ly, [x, y, w, h], reach) {
    if (lx >= x && lx <= x + w && ly >= y && ly <= y + h) return; // the light is inside it
    const points = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    for (let i = 0; i < 4; i++) {
      const [px, py] = points[i], dx = px - lx, dy = py - ly, k = (reach * 3) / (Math.hypot(dx, dy) || 1);
      points.push([px + dx * k, py + dy * k]);
    }
    points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = (list) => {
      const out = [];
      for (const p of list) {
        while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
        out.push(p);
      }
      out.pop();
      return out;
    };
    // All outlines are wound the same way, so that filled together they do not
    // darken one another where they cross.
    const hull = [...half(points), ...half(points.slice().reverse())];
    hull.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
    g.closePath();
  }

  function paint(s, rects, hero, res, places) {
    const size = Math.ceil(s.r * 2 * res) + 2;
    if (one.width < size) one.width = one.height = size; // it only ever grows
    const g = one.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, size, size);
    g.setTransform(res, 0, 0, res, -(s.x - s.r) * res, -(s.y - s.r) * res);
    const fall = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
    for (const [at, k] of [[0, 1], [0.35, 0.82], [0.7, 0.34], [1, 0]]) fall.addColorStop(at, `rgba(${s.rgb}, ${s.a * k})`);
    g.fillStyle = fall;
    g.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
    if (!s.shade) return size;

    const near = rects.filter(([x, y, w, h]) => x < s.x + s.r && x + w > s.x - s.r && y < s.y + s.r && y + h > s.y - s.r);
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = `rgba(0, 0, 0, ${places.length > 1 ? 0.45 : 0.75})`;
    for (const [dx, dy] of places) {
      g.beginPath();
      for (const rect of near) cast(g, s.x + dx, s.y + dy, rect, s.r);
      if (hero && s.hero) cast(g, s.x + dx, s.y + dy, hero, s.r);
      g.fill();
    }
    // The face the stone turns to us takes the light.
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 0.7;
    g.fillStyle = fall;
    g.beginPath();
    for (const [x, y, w, h] of near) g.rect(x, y, w, h);
    g.fill();
    g.globalAlpha = 1;
    return size;
  }

  function draw(c, camera, up, time) {
    pace();
    if (!grade || level.relic) return;
    const began = performance.now();
    const [res, places] = GRADES[grade];
    const w = Math.ceil(view.width * res), h = Math.ceil(view.height * res);
    for (const sheet of [map, glows]) {
      if (sheet.width !== w || sheet.height !== h) Object.assign(sheet, { width: w, height: h });
    }
    const m = map.getContext('2d'), l = glows.getContext('2d');
    const rects = level.solids.filter(([x, , wide, tall]) => wide > 1 && tall > 1 && x < camera + view.width + 300 && x + wide > camera - 300);
    const hero = player.dead || passage.view !== 'side' ? null : [player.x + 4, player.y + 4, player.w - 8, player.h - 6];

    l.setTransform(1, 0, 0, 1, 0, 0);
    l.globalCompositeOperation = 'source-over';
    l.clearRect(0, 0, w, h);
    l.globalCompositeOperation = 'lighter';
    for (const s of sources(camera, up, time)) {
      const size = paint(s, rects, hero, res, places);
      l.drawImage(one, 0, 0, size, size, (s.x - s.r - camera) * res, (s.y - s.r + up - view.top) * res, size, size);
    }

    const [city, stone] = ambient();
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.globalCompositeOperation = 'source-over';
    m.fillStyle = city;
    m.fillRect(0, 0, w, h);
    m.setTransform(res, 0, 0, res, -camera * res, (up - view.top) * res);
    m.fillStyle = stone;
    m.beginPath();
    for (const [x, y, wide, tall] of rects) m.rect(x, y, wide, tall);
    m.fill();
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.globalCompositeOperation = 'lighter';
    m.drawImage(glows, 0, 0);

    c.save();
    c.globalCompositeOperation = 'multiply';
    c.drawImage(map, 0, view.top, w / res, h / res);
    c.globalCompositeOperation = 'lighter'; // and where it falls, a little of its colour
    c.globalAlpha = tune.boost;
    c.drawImage(glows, 0, view.top, w / res, h / res);
    c.restore();
    cost += (performance.now() - began - cost) * 0.1;
  }

  return {
    draw,
    // For trying things out from the console.
    get grade() { return grade; },
    set grade(g) { grade = g; },
    get cost() { return cost; },
    tune,
  };
})();
