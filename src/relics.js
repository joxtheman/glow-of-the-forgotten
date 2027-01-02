// The relic circle, opened from the orb above the game's title: three seats
// round the hero. The orb sits in the first; the rest stay sealed until their time.
const relics = (() => {
  const SIZE = 400, MID = SIZE / 2;
  const RING = 148, SEAT = 27; // how far out the seats are, and how big
  const $ = (id) => document.getElementById(id);
  const seatAngle = (i) => -Math.PI / 2 + (i / ORB_SLOTS) * Math.PI * 2; // as on the badge in play
  let chosen = 0, running = false;
  // The beam from the hero points at the chosen seat, and swings to a new one.
  const SWING = 0.45; // seconds
  let turnFrom = seatAngle(0), turnBy = 0, turnedAt = -9;
  const swung = () => Math.min(1, (performance.now() / 1000 - turnedAt) / SWING);
  const beamAngle = () => turnFrom + turnBy * (1 - (1 - swung()) ** 3);

  function choose(i) {
    const from = beamAngle();
    // The short way round.
    turnBy = ((seatAngle(i) - from) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    turnFrom = from;
    turnedAt = performance.now() / 1000;
    sound.play(i === 0 || (i === 2 && ceremony.remembers()) ? 'pickOrb' : i === 1 && ceremony.earned() ? 'pickHeavy' : 'pickSealed');
    chosen = i;
    tell();
  }

  // One invisible button over each seat, to tap.
  const seats = Array.from({ length: ORB_SLOTS }, (_, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.style.left = (MID + Math.cos(seatAngle(i)) * RING - SEAT - 4) / SIZE * 100 + '%';
    button.style.top = (MID + Math.sin(seatAngle(i)) * RING - SEAT - 4) / SIZE * 100 + '%';
    button.addEventListener('click', () => {
      button.blur();
      choose(i);
    });
    $('relic-ring').append(button);
    return button;
  });

  const make = (tag, text, className = '') => {
    const el = document.createElement(tag);
    el.textContent = text;
    el.className = className;
    return el;
  };

  // What each power changes, in a line on the orb's card.
  const EFFECTS = {
    gather: ['It brings memory fragments home to you.'],
    lasting: ['Its light is wider.', 'Lit stairs stay two seconds longer.'],
    warm: ['Fire and ice no longer harm it.'],
    shield: ['Shells, hides and horns walking into it are stopped.', 'Thrown at them, it glances off and hangs there.',
      'It alone stops lifts and swinging blades.'],
    banish: ['Shades that touch its light are named, and go free.'],
    longArm: ['It flies farther.'],
    weight: ['It breaks every cracked floor in its way, not just one.', 'One hit brings down a bookcase, not two.',
      'Armoured creatures no longer survive it.'],
  };

  // The powers an orb holds, one row each. A shrine's memory opens on a tap.
  const powerRows = (whose) => {
    const rows = Object.keys(POWERS).filter((key) => POWERS[key] === whose && vault.has(key)).map((key) => {
      const row = make('button', '', 'power');
      row.type = 'button';
      row.append(make('strong', '◆ ' + t(POWER_INFO[key].name)), make('span', EFFECTS[key].map((line) => t(line)).join(' ')));
      const told = SHRINES.find((s) => s.power === key);
      if (told && vault.hasShrine(key)) {
        const story = make('em', t(told.story));
        row.setAttribute('aria-expanded', 'false');
        // What says that the row opens.
        const cue = make('span', t('Its memory'), 'cue');
        row.prepend(cue);
        row.append(story);
        row.addEventListener('click', () => {
          const open = row.getAttribute('aria-expanded') !== 'true';
          for (const other of rows) if (other.hasAttribute('aria-expanded')) other.setAttribute('aria-expanded', 'false');
          row.setAttribute('aria-expanded', String(open));
        });
      }
      return row;
    });
    return rows;
  };

  // What an orb does and what breaks it, as rows of little living pictures with
  // one sentence under them. They play in turn until one is tapped. It lives
  // here, with the orb itself, so How to play does not fill up.
  const MOMENT = 2.6; // seconds a picture plays
  const shelves = (can, breaks = []) => {
    const show = { tiles: [], at: 0, since: null, touched: false, words: make('p', '', 'saying') };
    const parts = [];
    for (const [title, list, kind] of [['It can', can, 'can'], ['It breaks on', breaks, 'breaks']]) {
      if (!list.length) continue;
      const row = make('div', '', 'shelf ' + kind);
      for (const [pic, sentence] of list) {
        const button = make('button', '', 'pic');
        button.type = 'button';
        button.setAttribute('aria-label', t(sentence));
        const canvas = document.createElement('canvas');
        button.append(canvas);
        const at = show.tiles.length;
        button.addEventListener('click', () => {
          button.blur();
          Object.assign(show, { at, since: null, touched: true });
        });
        show.tiles.push({ pic, sentence, canvas });
        row.append(button);
      }
      parts.push(make('small', t(title), 'shelf-title ' + kind), row);
    }
    return { show, parts: [...parts, show.words] };
  };

  // One step of the pictures on the page being looked at.
  function play(show, time) {
    if (!show) return;
    show.since ??= time;
    let p = (time - show.since) / MOMENT;
    if (p >= 1) {
      if (!show.touched) show.at = (show.at + 1) % show.tiles.length;
      show.since = time;
      p = 0;
    }
    const dpr = window.devicePixelRatio || 1;
    show.tiles.forEach(({ pic, canvas }, i) => {
      const wide = Math.round(canvas.clientWidth * dpr);
      if (!wide) return;
      if (canvas.width !== wide) canvas.width = canvas.height = wide;
      const c = canvas.getContext('2d');
      c.setTransform(wide / 58, 0, 0, wide / 58, 0, 0);
      c.clearRect(0, 0, 58, 58);
      orbPics.draw(c, pic, Math.min(1, p * 1.15), i === show.at, time);
      canvas.parentNode.classList.toggle('on', i === show.at);
    });
    const sentence = t(show.tiles[show.at].sentence);
    if (show.words.textContent !== sentence) show.words.textContent = sentence;
  }
  let showing = null; // the pictures of the page on screen

  // What is said about the chosen seat.
  function tell() {
    const heavyHere = ceremony.earned();
    seats.forEach((button, i) => {
      button.setAttribute('aria-label', i === 0 ? t('The Light Orb') : i === 1 && heavyHere ? t('The Ember Orb')
        : i === 2 && ceremony.remembers() ? t('The Memory Orb') : t('Sealed'));
      button.setAttribute('aria-pressed', i === chosen);
    });
    // The same card for each orb: its name, what it is, and what its shrines
    // have given it.
    const light = make('div', '', 'upgrade' + (vault.opened() ? '' : ' light'));
    light.append(make('strong', t('The Light Orb')), make('p', t('It holds forgotten memories.')), ...powerRows('light'));
    const orb = [light];
    if (!vault.opened()) orb.push(make('small', '◇ ' + t('Upgrade waiting'), 'waiting'));
    // A power moves a danger from what breaks the orb to what it can do.
    const has = (power) => vault.has(power);
    const can = [['stand', 'Stand on it where it rests.'], ['plate', 'Leave it to hold down a plate.'],
      ['reveal', 'Its light reveals hidden platforms.'], ['daze', 'Soft creatures are dazed by it.'],
      has('banish') ? ['banish', 'Shades that touch its light are named, and go free.'] : ['trap', 'Its light traps shades, and bursts with them.']];
    const breaks = [];
    if (has('warm')) can.push(['fireSafe', 'Fire and ice no longer harm it.']);
    else breaks.push(['fire', 'Fire melts it.'], ['ice', 'Ice breaks it.']);
    if (has('shield')) {
      can.push(['block', 'Shells, hides and horns walking into it are stopped.'], ['still', 'It alone stops lifts and swinging blades.']);
      breaks.push(['iron', 'Iron blades and the creature of the dark still break it.']);
    } else breaks.push(['horns', 'Shells, hides and horns break it.'], ['blade', 'Swinging blades break it.']);
    const lightShow = shelves(can, breaks);
    orb.push(...lightShow.parts);
    const shows = [lightShow.show, null];
    const sealed = [make('strong', t('Sealed')), make('p', t('Its time has not come yet.'))];
    // Both lie in the same place, one of them unseen, so the panel keeps the
    // height of the taller and never jumps from seat to seat.
    const pages = [orb, sealed];
    let shown = chosen ? 1 : 0;
    const third = ceremony.remembers(); // forged, and not yet woken
    if (third) {
      const card = make('div', '', 'upgrade');
      card.append(make('strong', t('The Memory Orb')), make('p', t('It brings back what the world forgot. It has not woken yet.')));
      pages.push([card]);
      shows.push(null);
      if (chosen === 2) shown = pages.length - 1;
    }
    if (heavyHere) {
      const card = make('div', '', 'upgrade ember');
      card.append(make('strong', t('The Ember Orb')), make('p', t('It breaks what light cannot.')), ...powerRows('heavy'));
      const weighty = vault.has('weight');
      const emberShow = shelves([
        ['stone', weighty ? 'It breaks every cracked floor in its way, not just one.' : 'It drops fast and breaks cracked stone.'],
        ['book', weighty ? 'One hit brings down a bookcase, not two.' : 'A bookcase takes two hits to fall.'],
        ['crush', weighty ? 'Armoured creatures no longer survive it.' : 'It crushes the soft and dazes the armoured.'],
        ['pass', 'Shades and moths pass through it.'],
        ['both', 'Both orbs can be out at once.'],
      ]);
      pages.push([card, ...(vault.heavyOpened() ? [] : [make('small', '◇ ' + t('Upgrade waiting'), 'waiting')]),
        ...emberShow.parts]);
      shows.push(emberShow.show);
      if (chosen === 1) shown = pages.length - 1;
    }
    showing = shows[shown];
    $('relic-info').replaceChildren(...pages.map((words, i) => {
      const page = make('div', '', 'page' + (i === shown ? '' : ' unseen'));
      page.append(...words);
      return page;
    }));
  }

  function circle(c, x, y, r, fill, stroke, width = 1.5) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }

  function glow(c, x, y, r, colour, clear) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, colour);
    g.addColorStop(1, clear);
    circle(c, x, y, r, g);
  }

  // A carved sign: a few strokes picked by its number, always the same.
  function sign(c, n, size) {
    const at = [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
    c.beginPath();
    c.moveTo(0, -size);
    c.lineTo(0, size);
    for (let k = 0; k < 2; k++) {
      const a = at[(n * 5 + k * 7 + 2) % 9], b = at[(n * 3 + k * 4 + 3) % 9];
      c.moveTo(a[0] * size * 0.65, a[1] * size);
      c.lineTo(b[0] * size * 0.65, b[1] * size * 0.4);
    }
    c.stroke();
  }

  // A tapering ray with motes running out along it and a bright stone at its
  // tip, in the colour of what it points at.
  function beam(c, time) {
    const colour = (alpha) => chosen === 0 ? orbColour('halo', alpha)
      : chosen === 1 && ceremony.earned() ? `rgba(255, 140, 60, ${alpha})`
      : chosen === 2 && ceremony.remembers() ? `rgba(184, 140, 255, ${alpha})`
      : `rgba(160, 195, 255, ${alpha})`;
    const from = 58, to = RING - SEAT - 9;
    const moving = 1 - swung();
    c.save();
    c.translate(MID, MID);
    c.rotate(beamAngle());
    const shade = c.createLinearGradient(from, 0, to, 0);
    shade.addColorStop(0, colour(0));
    shade.addColorStop(1, colour(1));
    for (const [wide, strength] of [[11 + moving * 9, 0.22], [5, 0.5], [1.8, 1]]) { // glow, body, core
      c.globalAlpha = strength;
      c.fillStyle = shade;
      c.beginPath();
      c.moveTo(from, -0.4);
      c.lineTo(to, -wide / 2);
      c.lineTo(to, wide / 2);
      c.lineTo(from, 0.4);
      c.closePath();
      c.fill();
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 4; i++) {
      const p = (time * 0.9 + i / 4) % 1;
      circle(c, from + p * (to - from), Math.sin(i * 2.3 + time * 3) * 2.5 * p, 1 + p * 1.2, colour(p));
    }
    glow(c, to, 0, 17 + Math.sin(time * 4) * 2, colour(0.9), colour(0));
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(to + 8, 0);
    c.lineTo(to, -4.5);
    c.lineTo(to - 6, 0);
    c.lineTo(to, 4.5);
    c.closePath();
    c.fill();
    c.restore();
  }

  // Under every relic the hero owns, a socket for its one upgrade: an empty one
  // blinks until a shrine is used, then a gold stone sits in it.
  function socket(c, x, y, filled, time) {
    const diamond = (size) => {
      c.beginPath();
      c.moveTo(x, y - size);
      c.lineTo(x + size * 0.8, y);
      c.lineTo(x, y + size);
      c.lineTo(x - size * 0.8, y);
      c.closePath();
    };
    const blink = 0.5 + 0.5 * Math.sin(time * 3.2);
    glow(c, x, y, 20, `rgba(255, 214, 130, ${filled ? 0.75 : 0.35 * blink})`, 'rgba(255, 214, 130, 0)');
    diamond(11);
    c.fillStyle = '#0c1022';
    c.fill();
    c.strokeStyle = filled ? '#ffe3a3' : `rgba(255, 224, 160, ${0.45 + 0.55 * blink})`;
    c.lineWidth = 2;
    c.stroke();
    if (filled) {
      diamond(6.5);
      c.fillStyle = '#ffd682';
      c.fill();
      circle(c, x - 1.5, y - 2, 1.5, '#fff');
    }
  }

  function draw(c, time) {
    const blue = (a) => `rgba(110, 200, 255, ${a})`;
    c.clearRect(0, 0, SIZE, SIZE);
    glow(c, MID, MID, 198, 'rgba(50, 130, 230, 0.34)', 'rgba(50, 130, 230, 0)');

    // The carved rings, turning against each other.
    circle(c, MID, MID, 190, null, blue(0.55), 1.5);
    circle(c, MID, MID, 172 + SEAT * 0.3, null, blue(0.25), 1);
    circle(c, MID, MID, 108, null, blue(0.5), 1.5);
    circle(c, MID, MID, 84, null, blue(0.22), 1);
    const signs = (count, radius, size, turn, alpha) => {
      for (let i = 0; i < count; i++) {
        const a = turn + (i / count) * Math.PI * 2;
        c.save();
        c.translate(MID + Math.cos(a) * radius, MID + Math.sin(a) * radius);
        c.rotate(a + Math.PI / 2);
        c.strokeStyle = blue(alpha * (0.65 + 0.35 * Math.sin(time * 1.4 + i * 1.7)));
        c.lineWidth = 1.4;
        sign(c, i, size);
        c.restore();
      }
    };
    signs(44, 185, 3.6, time * 0.05, 0.85);
    signs(26, 96, 6, -time * 0.09, 0.75);

    for (let i = 0; i < ORB_SLOTS; i++) { // faint spokes to every seat
      const a = seatAngle(i);
      c.strokeStyle = blue(0.13);
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(MID + Math.cos(a) * 66, MID + Math.sin(a) * 66);
      c.lineTo(MID + Math.cos(a) * (RING - SEAT), MID + Math.sin(a) * (RING - SEAT));
      c.stroke();
    }

    // The hero, as on the badge.
    glow(c, MID, MID, 74, 'rgba(10, 14, 34, 0.95)', 'rgba(10, 14, 34, 0.2)');
    c.save();
    c.translate(MID + 8, MID + 4);
    c.scale(1.7, 1.7);
    drawBadgeHero(c);
    c.restore();

    beam(c, time);

    for (let i = 0; i < ORB_SLOTS; i++) {
      const a = seatAngle(i);
      const x = MID + Math.cos(a) * RING, y = MID + Math.sin(a) * RING;
      if (i === chosen) {
        circle(c, x, y, SEAT + 7 + Math.sin(time * 3) * 1.5, null, 'rgba(255, 255, 255, 0.85)', 1.5);
      }
      if (i === 0) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
        glow(c, x, y, 58, orbColour('halo', 0.55 + 0.25 * pulse), orbColour('halo', 0));
        circle(c, x, y, SEAT, 'rgba(10, 13, 30, 0.9)', orbColour('body'), 3);
        circle(c, x, y, 15, orbColour('body'));
        circle(c, x - 4, y - 4, 7, orbColour('shine'));
        drawUpgradeLights(c, x, y, 23, 14, 2.3, time);
      } else if (i === 1 && ceremony.earned()) {
        circle(c, x, y, SEAT, 'rgba(10, 13, 30, 0.9)', '#ff9a50', 3);
        drawEmberOrb(c, x, y, 15, time, true);
      } else if (i === 2 && ceremony.remembers()) {
        circle(c, x, y, SEAT, 'rgba(10, 13, 30, 0.9)', '#b88cff', 3);
        drawMemoryOrb(c, x, y, 15, time);
      } else { // sealed: dark stone with a sign barely alight
        circle(c, x, y, SEAT, 'rgba(14, 18, 36, 0.96)', 'rgba(130, 160, 205, 0.6)', 2);
        circle(c, x, y, SEAT - 6, null, 'rgba(130, 160, 205, 0.22)', 1);
      }
    }

    for (let i = 0; i < ORB_SLOTS; i++) {
      if (i === 0 || (i === 1 && ceremony.earned())) {
        const a = seatAngle(i);
        socket(c, MID + Math.cos(a) * RING, MID + Math.sin(a) * RING + SEAT + 3, i === 0 ? vault.opened() : vault.heavyOpened(), time);
      }
    }

    for (let i = 0; i < 26; i++) { // dust of light, rising
      const p = (time * (0.03 + (i % 4) * 0.01) + i * 0.173) % 1;
      const x = MID + Math.sin(i * 2.4) * (40 + (i * 37) % 140) + Math.sin(time + i) * 6;
      circle(c, x, SIZE - 20 - p * (SIZE - 50), 1 + (i % 3) * 0.5, blue(0.7 * Math.sin(p * Math.PI)));
    }
  }

  // It is drawn only while it is on screen.
  function frame(now) {
    const canvas = $('relic-canvas');
    if ($('menu-relics').hidden || $('menu').hidden) {
      running = false;
      return;
    }
    const wide = Math.round(canvas.clientWidth * (window.devicePixelRatio || 1));
    if (wide && canvas.width !== wide) canvas.width = canvas.height = wide;
    const c = canvas.getContext('2d');
    c.setTransform(canvas.width / SIZE, 0, 0, canvas.width / SIZE, 0, 0);
    draw(c, now / 1000);
    play(showing, now / 1000);
    requestAnimationFrame(frame);
  }

  // The button to this screen wears the badge from play, drawn by the same code.
  // The Powers button beside it has the same rim.
  let badge = null;
  function showBadge() {
    if (badge) return;
    badge = $('show-relics').querySelector('canvas');
    const powers = $('show-powers').querySelector('canvas');
    const beat = (now) => {
      for (const [canvas, paint] of [[badge, paintMenuBadge], [powers, paintPowersBadge]]) {
        const wide = Math.round(canvas.clientWidth * (window.devicePixelRatio || 1));
        if (!wide) continue;
        if (canvas.width !== wide) canvas.width = canvas.height = wide;
        paint(canvas, now / 1000);
      }
      requestAnimationFrame(beat);
    };
    requestAnimationFrame(beat);
  }

  return {
    // The ring of dots round the title's orb follows the orb's colour.
    refresh() {
      showBadge();
      tell();
    },
    open() {
      chosen = 0;
      turnFrom = seatAngle(0);
      turnBy = 0;
      tell();
      if (!running) {
        running = true;
        requestAnimationFrame(frame);
      }
    },
  };
})();
