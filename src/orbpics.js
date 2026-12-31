// The little living pictures on the Relics screen: what an orb does, and what
// breaks it, shown rather than listed. Each is drawn in a square 58 across;
// `p` runs from 0 to 1 while its moment plays.
const orbPics = (() => {
  const TAU = Math.PI * 2;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (v) => { const k = clamp(v); return k * k * (3 - 2 * k); };
  const mix = (a, b, k) => a + (b - a) * k;
  // Where each still picture rests, so that it reads without moving.
  const REST = { stand: 0.75, plate: 0.9, reveal: 0.9, daze: 0.75, book: 0.2, stone: 0.2, both: 0 };

  function draw(c, pic, p, on, time) {
    if (!on) p = REST[pic] ?? 0.3;
    const dot = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
    const line = (pts, colour, w) => {
      c.strokeStyle = colour; c.lineWidth = w; c.beginPath();
      pts.forEach(([x, y], n) => c[n ? 'lineTo' : 'moveTo'](x, y));
      c.stroke();
    };
    const shape = (pts, f) => {
      c.fillStyle = f; c.beginPath();
      pts.forEach(([x, y], n) => c[n ? 'lineTo' : 'moveTo'](x, y));
      c.closePath(); c.fill();
    };
    const orbAt = (x, y, r = 6, a = 1) => { // the light orb, as gold as it has become
      if (a <= 0 || r <= 0) return;
      c.save(); c.globalAlpha *= a;
      const g = c.createRadialGradient(x, y, 0, x, y, r * 2.6);
      g.addColorStop(0, orbColour('halo', 0.7)); g.addColorStop(1, orbColour('halo', 0));
      dot(x, y, r * 2.6, g); dot(x, y, r, orbColour('body')); dot(x - r * 0.3, y - r * 0.3, r * 0.38, orbColour('shine'));
      c.restore();
    };
    const ember = (x, y, r = 7) => drawEmberOrb(c, x, y, r, time, true, true);
    const hero = (x, y) => { c.save(); c.translate(x, y - 11); c.scale(0.4, 0.4); drawBadgeHero(c); c.restore(); };
    const shards = (x, y, k, colour) => {
      if (k <= 0 || k >= 1) return;
      for (let n = 0; n < 8; n++) {
        const a = n * TAU / 8 + 0.3;
        line([[x + Math.cos(a) * k * 10, y + Math.sin(a) * k * 10], [x + Math.cos(a) * k * 18, y + Math.sin(a) * k * 18]], colour, 2.5 * (1 - k));
      }
    };
    const stars = (x, y) => {
      for (let n = 0; n < 3; n++) { const a = p * 16 + n * TAU / 3; dot(x + Math.cos(a) * 11, y + Math.sin(a) * 3, 1.8, '#ffe9a8'); }
    };
    const ground = () => line([[8, 46], [50, 46]], '#6d7aa8', 2);
    const flame = () => {
      const flick = on ? Math.sin(p * 30) * 3 : 0;
      shape([[24, 46], [28, 32], [33, 39], [37, 24 + flick], [43, 37], [47, 33], [49, 46]], '#ff7a30');
      shape([[31, 46], [37, 34 - flick], [43, 46]], '#ffd060');
    };
    const ice = () => { for (const [x, h] of [[31, 20], [40, 30], [48, 15]]) shape([[x - 6, 46], [x, 46 - h], [x + 6, 46]], '#9fdcff'); };
    const beast = (dx = 0) => { // a horned, shelled thing
      shape([[24 + dx, 46], [27 + dx, 33], [37 + dx, 27], [47 + dx, 33], [50 + dx, 46]], '#8c7456');
      shape([[29 + dx, 32], [22 + dx, 20], [34 + dx, 29]], '#e8dcc0');
      line([[37 + dx, 29], [37 + dx, 46]], '#5e4c38', 1.5);
      dot(30 + dx, 38, 1.8, '#1a1420');
    };
    const soft = (flat, shut) => {
      const top = mix(31, 41, flat);
      shape([[30 - flat * 5, 46], [31 - flat * 5, mix(36, 43, flat)], [38, top], [46 + flat * 5, mix(35, 43, flat)], [48 + flat * 5, 46]], '#8a6fb8');
      const y = mix(39, 43.5, flat);
      if (shut) { line([[34, y - 1], [36, y + 1]], '#fff', 1.5); line([[42, y + 1], [44, y - 1]], '#fff', 1.5); }
      else { dot(35, y, 1.8, '#fff'); dot(43, y, 1.8, '#fff'); }
    };
    const shade = (x, y, s, alpha = 1) => {
      c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha *= alpha;
      shape([[-9, 10], [-9, -3], [-4, -10], [4, -10], [9, -3], [9, 10], [4, 6], [0, 11], [-4, 6]], '#4a3f78');
      dot(-3.5, -2, 1.8, '#e7d8ff'); dot(3.5, -2, 1.8, '#e7d8ff');
      c.restore();
    };
    const blade = (swing, steel) => {
      const x = 34 + Math.sin(swing) * 28, y = 2 + Math.cos(swing) * 28;
      line([[34, 2], [x, y]], '#8b95c0', 2);
      shape([[x - 11, y - 2], [x + 11, y - 2], [x + 6, y + 8], [x, y + 11], [x - 6, y + 8]], steel);
    };

    c.lineCap = c.lineJoin = 'round';
    c.save();
    dot(29, 29, 28, '#121830');
    c.beginPath(); c.arc(29, 29, 27, 0, TAU); c.clip();

    const hit = p > 0.45, k = clamp(p / 0.45); // most moments turn at the blow
    const gone = hit ? (p - 0.85) * 7 : 1; // a broken orb, gathering again
    if (pic === 'stand') {
      ground(); orbAt(35, 35);
      const j = ease(p / 0.55);
      hero(mix(16, 35, j), mix(46, 30, j) - Math.sin(j * Math.PI) * 12);
    } else if (pic === 'plate') {
      const fall = ease(p / 0.35), down = ease((p - 0.35) / 0.2);
      ground(); c.fillStyle = '#c8a860'; c.fillRect(12, 42 + down * 3, 18, 3);
      c.fillStyle = '#8b95c0'; c.fillRect(40, 14, 7, 32 - ease((p - 0.5) / 0.35) * 28);
      orbAt(21, mix(12, 36, fall) + down * 3);
    } else if (pic === 'reveal') {
      const j = ease((p - 0.15) / 0.6);
      orbAt(18, 20);
      dot(18, 20, 6 + j * 34, orbColour('halo', 0.12 * j));
      c.setLineDash([3, 4]); line([[24, 40], [50, 40]], 'rgba(150, 170, 220, 0.45)', 2); c.setLineDash([]);
      c.globalAlpha = j; c.fillStyle = '#d9e2ff'; c.fillRect(24, 38, 26, 5); c.globalAlpha = 1;
    } else if (pic === 'daze') {
      const away = ease((p - 0.4) / 0.4), dazed = p > 0.4;
      ground(); soft(0, dazed);
      orbAt(dazed ? mix(30, 13, away) : mix(9, 30, p / 0.4), dazed ? mix(34, 40, away) : mix(16, 34, p / 0.4));
      if (dazed) stars(39, 25);
    } else if (pic === 'trap' || pic === 'banish') {
      const j = ease(p / 0.55), burst = p > 0.68;
      if (!burst) {
        shade(mix(45, pic === 'trap' ? 24 : 36, j), 29, pic === 'trap' ? 1 - j * 0.6 : 1);
        if (pic === 'banish') dot(20, 29, 8 + j * 15, orbColour('halo', 0.2));
        orbAt(20, 29);
      } else {
        shards(pic === 'trap' ? 20 : 36, 29, (p - 0.68) / 0.3, '#d9c4ff');
        orbAt(20, 29, 6, pic === 'trap' ? (p - 0.9) * 10 : 1);
      }
    } else if (pic === 'fire' || pic === 'fireSafe') {
      ground();
      const x = mix(10, 33, k), y = mix(14, 34, k);
      flame();
      if (pic === 'fireSafe') orbAt(x, y);
      else {
        orbAt(x, y, 6 * (hit ? clamp(1 - (p - 0.45) * 3) : 1), gone);
        if (hit && p < 0.85) for (let n = 0; n < 4; n++) {
          const up = (p - 0.45) * 2.5 + n * 0.15;
          dot(26 + n * 5, 30 - up * 20, 2.5 + up * 3, `rgba(220, 230, 255, ${clamp(0.6 - up * 0.6)})`);
        }
      }
    } else if (pic === 'ice') {
      ground(); ice();
      orbAt(mix(9, 32, k), mix(12, 27, k), 6, gone);
      if (hit) shards(32, 27, (p - 0.45) / 0.35, '#dff4ff');
    } else if (pic === 'horns') {
      ground(); beast();
      orbAt(mix(8, 27, k), mix(10, 27, k), 6, gone);
      if (hit) shards(27, 27, (p - 0.45) / 0.35, '#ffe9a8');
    } else if (pic === 'block') {
      const back = hit ? Math.sin(clamp((p - 0.45) / 0.4) * Math.PI / 2) * 6 : 0;
      ground(); beast(hit ? back : mix(14, 0, k));
      orbAt(18, 34);
      if (hit) shards(24, 34, (p - 0.45) / 0.3, '#ffffff');
    } else if (pic === 'blade' || pic === 'iron') {
      blade(Math.sin((on ? p : 0.45) * 7 - 3.15) * 0.75, pic === 'iron' ? '#565d78' : '#d5dcf0');
      orbAt(mix(8, 30, k), 36, 6, gone);
      if (hit) shards(30, 36, (p - 0.45) / 0.35, '#ffe9a8');
    } else if (pic === 'still') {
      const swing = hit ? -0.55 : mix(0.75, -0.55, k);
      blade(swing, '#d5dcf0');
      orbAt(14, 30);
      if (hit) { dot(14, 30, 6 + (p - 0.45) * 30, orbColour('halo', 0.2)); shards(21, 28, (p - 0.45) / 0.3, '#ffffff'); }
    } else if (pic === 'stone') {
      ground();
      const part = hit ? ease((p - 0.45) / 0.3) : 0;
      c.fillStyle = '#6d7aa8';
      c.fillRect(14 - part * 9, 34 + part * 12, 15, 8); c.fillRect(29 + part * 9, 34 + part * 12, 15, 8);
      line([[29, 34], [27, 38], [30, 42]], '#121830', 1.5);
      if (!hit) ember(29, mix(8, 27, k * k));
      else { ember(29, mix(27, 39, part)); shards(29, 37, (p - 0.45) / 0.35, '#ffb070'); }
    } else if (pic === 'book') {
      ground();
      const fall = ease((p - 0.5) / 0.35);
      c.save(); c.translate(47, 46); c.rotate(fall * 1.35);
      c.fillStyle = '#7b5a3c'; c.fillRect(-14, -32, 14, 32);
      for (let n = 0; n < 3; n++) for (let b = 0; b < 3; b++) {
        c.fillStyle = ['#c9686a', '#6fae8a', '#d3b05e'][(n + b) % 3];
        c.fillRect(-12 + b * 4, -29 + n * 10, 3, 7);
      }
      c.restore();
      ember(mix(10, 26, k), mix(16, 30, k));
      if (hit) shards(33, 30, (p - 0.45) / 0.3, '#ffb070');
    } else if (pic === 'crush') {
      const j = ease((p - 0.45) / 0.15);
      ground(); soft(j, j > 0.5);
      ember(39, hit ? mix(24, 34, j) : mix(2, 24, k * k));
      if (hit) shards(39, 42, (p - 0.45) / 0.35, '#ffb070');
    } else if (pic === 'pass') {
      ground(); ember(29, 35, 8);
      shade(mix(52, 6, ease(p)), 30, 1, 0.85);
    } else if (pic === 'both') {
      ground();
      const bob = on ? Math.sin(p * TAU * 2) * 3 : 0;
      orbAt(19, 28 + bob, 7); ember(40, 30 - bob, 8);
    }
    c.restore();
  }
  return { draw };
})();
