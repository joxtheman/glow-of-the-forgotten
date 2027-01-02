// The main menu, the toolbar buttons and the screen layout. The game stands
// still while menu.paused is true.
const menu = (() => {
  const $ = (id) => document.getElementById(id);
  const screen = $('menu');
  const portrait = window.matchMedia('(orientation: portrait)');
  // How much smaller the main menu is drawn in a narrow window (see style.css).
  const fitMenu = () => document.documentElement.style.setProperty('--fit', Math.min(1, window.innerWidth / 660));
  window.addEventListener('resize', fitMenu);
  fitMenu();
  let open = true;

  // Touch screens get on-screen buttons and their own instructions.
  const useTouch = () => document.body.classList.add('touch');
  if (window.matchMedia('(pointer: coarse)').matches) useTouch();
  window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') useTouch(); }, true);
  if (new URLSearchParams(location.search).has('phone')) useTouch(); // phone.html
  const isTouch = () => document.body.classList.contains('touch');

  const CARDS = ['menu-home', 'menu-levels', 'menu-lock', 'menu-test', 'menu-tree', 'menu-how', 'menu-memories', 'menu-relics', 'menu-settings', 'menu-erase', 'menu-pause', 'menu-leave', 'menu-go', 'menu-done'];
  let card = 'menu-home';

  let started = false;

  // Levels come in chapters of ten. A chapter keeps its name to itself until
  // the hero has reached it.
  const CHAPTERS = 10, PER_CHAPTER = 10;
  let chapter = 0; // the page of the level map being shown
  let picked = -1; // the lamp whose card is shown

  function drawChapter() {
    const first = chapter * PER_CHAPTER;
    const reached = unlocked >= first;
    $('chapter-number').textContent = t('Chapter {n}', { n: NUMERALS[chapter] });
    $('chapter-name').textContent = t((reached && CHAPTER_NAMES[chapter]) || 'Still forgotten');
    $('chapter-prev').disabled = chapter === 0;
    $('chapter-next').disabled = chapter === CHAPTERS - 1;

    // Ten lamps along the road, each a button over its place in the picture.
    const lamps = [];
    road.state.chapter = chapter;
    road.state.lamps = [];
    road.state.hero = -1;
    const here = level.relic ? level.back : level.index;
    for (let i = first; i < first + PER_CHAPTER; i++) {
      const open = i <= unlocked && i < LEVELS.length;
      const passed = open && objects.doorOpened(i);
      road.state.lamps.push({ open, lit: passed });
      if (open && i === here) road.state.hero = i - first;
      const lamp = document.createElement('button');
      lamp.type = 'button';
      lamp.id = 'level-' + (i + 1);
      lamp.className = 'lamp';
      const [x, y] = road.lamps[i - first];
      lamp.style.left = x - 40 + 'px';
      lamp.style.top = y - 92 + 'px';
      let label = open ? t('Level {n}, {name}', { n: i + 1, name: t(LEVELS[i].name) }) : t('Level {n}, locked', { n: i + 1 });
      const { found, total } = open ? objects.fragmentCount(i) : { total: 0 };
      if (total) label += ', ' + t('{found} of {total} memory fragments', { found, total });
      if (passed) label += ', ' + t('door opened');
      lamp.setAttribute('aria-label', label);
      // A lamp only shows what it holds. Going there takes the button on the card.
      lamp.addEventListener('click', () => {
        picked = i;
        showCard();
      });
      lamps.push(lamp);
    }
    // Gone on to a later chapter: you are seen at this one's open door.
    if (here >= first + PER_CHAPTER && road.state.lamps[PER_CHAPTER - 1].lit) road.state.hero = PER_CHAPTER;
    $('levels').replaceChildren(...lamps);
    if (picked < first || picked >= first + PER_CHAPTER) {
      picked = road.state.hero >= 0 && road.state.hero < PER_CHAPTER ? first + road.state.hero
        : first + Math.max(0, road.state.lamps.map((l) => l.open).lastIndexOf(true));
    }
    showCard();
    // Each once it has been earned in play: the room past chapter one's door,
    // and the story that opens chapter two.
    $('relic-room').hidden = !(chapter === 0 && ceremony.earned());
    $('trailer').hidden = !(chapter === 0 ? intro.watched() : chapter === 1 && opening.watched());
    drawHaul();
    drawTestRow();
  }

  // From the pause menu this drops the level being played, so ask first.
  // The level you are in the middle of: paused, or left with a lamp to go back to.
  const inHand = (i) => !level.relic && i === level.index && (levelsFrom === 'menu-pause' || spot.has(i));
  function go(i) {
    if (inHand(i)) {
      // Paused, it is exactly as you left it; from the main menu, at your lamp.
      if (levelsFrom === 'menu-pause') return play();
      return cross(() => begin(i, true));
    }
    return levelsFrom === 'menu-home' ? cross(() => begin(i), intro.due(i)) : askToGo(i);
  }

  function showCard() {
    const i = picked, open = i <= unlocked && i < LEVELS.length;
    const { found, total } = open ? objects.fragmentCount(i) : { found: 0, total: 0 };
    Object.assign(road.state, { picked: i - first(), found, total });
    $('road-level').textContent = t('Level {n}', { n: i + 1 });
    $('road-name').textContent = open ? t(LEVELS[i].name) : t('Still forgotten');
    $('road-play').hidden = !open;
    $('road-play').textContent = t(open && inHand(i) ? 'Continue' : 'Play');
    $('road-again').hidden = !(open && inHand(i));
    $('road-drops').hidden = !open;
    $('road-rune').hidden = !open;
    // All found, yet the lamp is dark: say what is left to do.
    const waits = open && total > 0 && found === total && !objects.doorOpened(i);
    $('road-door').hidden = !waits;
    $('road-door').textContent = t('All found. Open the door to light this lamp.');
    $('road-again').classList.toggle('low', waits);
    // Said only where opening a door is what stands in the way.
    $('road-locked').hidden = open || i >= LEVELS.length;
  }

  // What the chapter on this page has to collect, and how much of it is had.
  function drawHaul() {
    const counts = haul.count(chapter);
    const names = { rune: 'Runes' };
    const built = first() < LEVELS.length;
    const items = Object.keys(names).filter((kind) => built && counts[kind][1]).map((kind) => {
      const [had, total] = counts[kind];
      const item = document.createElement('span');
      item.title = t(names[kind]);
      item.setAttribute('aria-label', t(names[kind]) + ' ' + had + ' / ' + total);
      if (had === total) item.className = 'whole';
      const icon = document.createElement('canvas');
      icon.width = icon.height = 56;
      const pen = icon.getContext('2d');
      pen.scale(2, 2);
      haul.icon(pen, kind, 14, 14, 11, first(), { lit: had ? 1 : 0.55 });
      const number = document.createElement('b');
      number.textContent = had + ' / ' + total;
      item.append(icon, number);
      return item;
    });
    $('haul').replaceChildren(...items);
  }

  const first = () => chapter * PER_CHAPTER;

  // For testing while the game is being built: shown to everyone, on any device.
  function drawTestRow() {
    const row = $('test-reset');
    row.hidden = false;
    const label = document.createElement('span');
    label.textContent = t('Reset fragments');
    const button = (text, index) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.addEventListener('click', () => {
        objects.resetFragments(index);
        lockAfter(index ?? 0);
        refresh();
        $('test-done').textContent = t('Reset.');
      });
      return b;
    };
    // Everything as a finished game has it, to try any level with every power.
    const all = document.createElement('button');
    all.type = 'button';
    all.id = 'test-unlock';
    all.textContent = t('Unlock all');
    all.addEventListener('click', () => {
      objects.unlockAll();
      vault.unlock();
      ceremony.unlock(LEVELS.length >= 20);
      intro.unlock();
      opening.unlock();
      unlocked = objects.furthest();
      startLevel(level.relic ? level.back : level.index); // its door stands open now
      refresh();
      $('test-done').textContent = t('Everything is unlocked.');
    });
    // One level: the hero arrives there with everything before it done, and
    // that level and those after it still to be played.
    const arrive = (index) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.id = 'test-unlock-' + (index + 1);
      b.textContent = t('L{n}', { n: index + 1 });
      b.addEventListener('click', () => {
        objects.resetFragments(index);
        objects.closeDoors(index);
        objects.forgetEndings(index);
        spot.forget();
        objects.unlockAll(index);
        vault.unlock(index);
        if (index >= PER_CHAPTER) ceremony.unlock(); // past the offering
        unlocked = objects.furthest();
        startLevel(index);
        refresh();
        $('test-done').textContent = t('Level {n} is ready.', { n: index + 1 });
      });
      return b;
    };
    const heading = document.createElement('span');
    heading.textContent = t('Unlock a level');
    row.replaceChildren(all, heading, ...LEVELS.map((_, i) => arrive(i)),
      label, ...LEVELS.map((_, i) => button(t('L{n}', { n: i + 1 }), i)),
      button(t('All')), ...powerRows());
  }

  // Each power on its own, on or off for this visit, and the shrines made new.
  function powerRows() {
    const names = { gather: 'Gathering', lasting: 'Lasting', warm: 'Warm', shield: 'Shield', banish: 'Naming', longArm: 'Comet', weight: 'Meteor' };
    const heading = document.createElement('span');
    heading.textContent = t('Powers');
    const toggles = Object.entries(names).map(([power, name]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.id = 'test-power-' + power;
      const show = () => {
        const on = vault.has(power);
        b.textContent = (on ? '◆ ' : '◇ ') + t(name);
        b.setAttribute('aria-pressed', on);
      };
      b.addEventListener('click', () => { vault.togglePower(power); drawTestRow(); });
      show();
      return b;
    });
    const again = document.createElement('button');
    again.type = 'button';
    again.id = 'test-shrines';
    again.textContent = t('Reset shrines (plain orb)');
    again.addEventListener('click', () => {
      vault.forgetShrines();
      refresh();
      $('test-done').textContent = t('Shrines are new again. The light orb is plain.');
    });
    return [heading, ...toggles, again];
  }

  let levelsFrom = 'menu-home'; // where the level map was opened from

  // The journal: what each level had to say, as far as it has been earned, a
  // chapter to a page like the level map.
  let memoriesFrom = 'menu-home';
  let memoryChapter = 0;
  // A colour for each level, so a place is known again at a glance.
  const MEMORY_COLOURS = ['176, 186, 214', '170, 140, 235', '110, 205, 180', '235, 150, 140', '255, 150, 90',
    '110, 180, 235', '170, 225, 255', '205, 165, 135', '222, 192, 110', '150, 150, 178',
    '90, 195, 170', '212, 160, 100', '188, 200, 120', '100, 170, 222', '200, 125, 200', '120, 190, 140'];
  const LIT = '#ffd98a', UNLIT = '#5d6282';
  const doorIcon = (open) => `<svg viewBox="0 0 24 24" fill="none" stroke="${open ? LIT : UNLIT}" stroke-width="1.6" stroke-linejoin="round">
    <path d="M5 22V10a7 7 0 0 1 14 0v12M3 22h18"/><path d="M12 9l2.2 3.2L12 15.4 9.8 12.2z" fill="${open ? LIT : 'none'}"/></svg>`;
  const shardIcon = (found) => `<svg viewBox="0 0 24 24" stroke-width="1.3" stroke-linejoin="round">${[[12, 6], [6, 16], [18, 16]]
    .map(([x, y], i) => `<path d="M${x} ${y - 5}l3.6 5-3.6 5-3.6-5z" fill="${i < found ? LIT : 'none'}" stroke="${i < found ? LIT : UNLIT}"/>`)
    .join('')}</svg>`;
  const orbIcon = (colour) => `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="${colour}" opacity="0.22"/>
    <circle cx="12" cy="12" r="6" fill="${colour}"/><circle cx="10" cy="10" r="2.2" fill="#fff" opacity="0.85"/></svg>`;
  function drawMemories() {
    const make = (tag, text, className = '') => {
      const el = document.createElement(tag);
      el.textContent = text;
      el.className = className;
      return el;
    };
    const start = memoryChapter * PER_CHAPTER;
    $('memory-chapter').textContent = t('Chapter {n}', { n: NUMERALS[memoryChapter] });
    $('memory-chapter-name').textContent = t((unlocked >= start && CHAPTER_NAMES[memoryChapter]) || 'Still forgotten');
    $('memory-prev').disabled = memoryChapter === 0;
    $('memory-next').disabled = memoryChapter === CHAPTERS - 1;
    // Only the places the player has been; the rest is one line at the end.
    const entries = LEVELS.slice(start, start + PER_CHAPTER).flatMap((data, at) => {
      const i = start + at;
      const { found, total } = objects.fragmentCount(i);
      const open = objects.hasEnding(i);
      if (i > unlocked && !found && !open) return [];
      const entry = document.createElement('section');
      entry.style.setProperty('--c', MEMORY_COLOURS[i] || MEMORY_COLOURS[0]);
      const heading = make('h3', '');
      heading.append(make('small', t('Level {n}', { n: i + 1 })), make('b', t(data.name)));
      entry.append(heading);
      // Where each memory comes from: its picture, a name, and the words.
      const row = (icon, label, text, lost) => {
        const line = make('div', '', lost ? 'memory lost' : 'memory');
        const picture = make('span', '', 'memory-icon');
        picture.innerHTML = icon;
        const words = make('div', '');
        words.append(make('small', label), make('p', text));
        line.append(picture, words);
        entry.append(line);
      };
      row(doorIcon(open), t('The door'), open ? t(data.memory.text) : t('Still shut'), !open);
      if (total) {
        const whole = found === total;
        row(shardIcon(found, total), t('Three shards · {found} / {total}', { found, total }),
          whole ? t(data.fragments.text) : t('Not yet whole'), !whole);
      }
      // What a shrine told, once it has been used. The power itself is on the
      // Powers tree; here it is one more memory.
      for (const s of SHRINES) {
        if (i !== s.level || !vault.hasShrine(s.power)) continue;
        row(orbIcon(shrine.ember(s) ? '#f07a30' : '#8fe3e8'), t('The shrine · {power}', { power: t(s.title) }), t(s.story), false);
      }
      return [entry];
    });
    // A chapter not yet reached, or not yet made, has nothing to recall.
    if (entries.length < PER_CHAPTER) {
      entries.push(make('p', t(entries.length ? 'The rest is still forgotten.' : 'Still forgotten'), 'memory-rest'));
    }
    $('memories').replaceChildren(...entries);
  }

  // What the paused level holds: its memory fragments, and the rune of its door.
  const here = { found: 0, total: 0, open: false };
  function drawHere() {
    Object.assign(here, level.relic ? { total: 0 } : { ...objects.fragmentCount(level.index), open: objects.doorOpened(level.index) });
    $('pause-here').hidden = !here.total;
    if (!here.total) return;
    $('pause-count').textContent = t(here.open ? '{found} of {total} memories · the door is open' : '{found} of {total} memories · the door is shut', here);
  }
  function paintHere(now) {
    requestAnimationFrame(paintHere);
    const canvas = $('pause-drops');
    if (!canvas.offsetParent) return;
    const c = canvas.getContext('2d'), time = now / 1000, { found, total, open: passed } = here;
    c.setTransform(3, 0, 0, 3, 0, 0);
    c.clearRect(0, 0, 210, 44);
    for (let n = 0; n < total; n++) {
      if (n < found) drawDrop(c, 40 + n * 34, 24, 10, time, n);
      else {
        c.strokeStyle = 'rgba(150, 170, 220, 0.6)';
        c.setLineDash([3, 3]);
        c.beginPath();
        c.arc(40 + n * 34, 24, 8, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
      }
    }
    c.fillStyle = 'rgba(217, 178, 106, 0.35)';
    c.fillRect(137, 10, 1, 26);
    paintRune(c, 170, 22, level.index, passed, time);
  }
  requestAnimationFrame(paintHere);
  // A won rune glows; one still behind a shut door is dim stone.
  function paintRune(c, x, y, n, won, time) {
    if (won) return drawRuneWon(c, x, y, 12, n, time);
    c.globalAlpha = 0.35;
    drawRune(c, x, y, 12, n, { lit: 0 });
    c.globalAlpha = 1;
  }
  // The same rune on the road's card, for the lamp being looked at.
  function paintRoadRune(now) {
    requestAnimationFrame(paintRoadRune);
    const canvas = $('road-rune');
    if (!canvas.offsetParent) return;
    const c = canvas.getContext('2d');
    c.setTransform(3, 0, 0, 3, 0, 0);
    c.clearRect(0, 0, 44, 44);
    paintRune(c, 24, 22, picked, objects.doorOpened(picked), now / 1000);
  }
  requestAnimationFrame(paintRoadRune);

  // The main button says which level it leads to.
  // Relics and Powers mean nothing before there is an orb, so they are not there.
  // The first time they are, they come up gently.
  let unshelved = false;
  function showShelves() {
    const none = !waking.hasOrb;
    for (const id of ['show-relics', 'show-powers']) {
      $(id).hidden = none;
      if (!none && unshelved) $(id).classList.add('arrive');
    }
    unshelved = none;
  }

  function refresh() {
    const index = level.relic ? level.back : level.index;
    // Once the last level is done there is nothing to continue.
    $('play').textContent = started || index > 0 ? t('Continue · Level {n}', { n: index + 1 }) : t('Play');
    $('pause-level').textContent = level.relic ? t(level.name) : t('Level {n}', { n: level.index + 1 }) + ' · ' + t(level.name);
    drawHere();
    drawChapter();
    drawMemories();
    relics.refresh();
    showShelves();
    if (card === 'menu-tree') powerTree.tell();
  }

  let atHome = true; // the scene stands behind everything reached from the main menu

  // How to play: the same pictures as the counters, and nothing of the second
  // orb until it has been earned.
  function drawHow() {
    for (const el of document.querySelectorAll('#menu-how .heavy-only')) el.hidden = !ceremony.earned();
    for (const icon of document.querySelectorAll('#menu-how canvas')) {
      const pen = icon.getContext('2d'), kind = icon.dataset.icon;
      pen.setTransform(2, 0, 0, 2, 0, 0);
      pen.clearRect(0, 0, 30, 30);
      if (kind === 'fragment') drawDrop(pen, 15, 15, 8, 0, 0, { plain: true });
      else if (kind === 'shrine') drawPowerIcon(pen, 'lasting', 15, 15, 12, '#ffe3a3');
      else haul.icon(pen, kind, 15, 15, 11, 0, { lit: 1 });
    }
  }

  function show(name) {
    if (name === 'menu-home') atHome = true;
    if (name === 'menu-pause') atHome = false;
    screen.classList.toggle('scenic', atHome && name !== 'menu-done');
    screen.classList.toggle('farewell', name === 'menu-done'); // its own picture
    // The two badges go with whichever of these screens is up.
    if (name === 'menu-home') $(name).prepend($('show-relics'), $('show-powers'));
    if (name === 'menu-pause') $(name).append($('show-relics'), $('show-powers'));
    // Whatever opens from the title screen or a pause fades in, its dimming
    // with it, and so does the pause card on the way back.
    const fades = !screen.hidden && name !== card &&
                  (card === 'menu-home' || card === 'menu-pause' || name === 'menu-pause');
    for (const id of CARDS) $(id).classList.toggle('fades', fades && id === name);
    refresh();
    open = true;
    card = name;
    screen.hidden = false;
    $('open-menu').hidden = true;
    for (const id of CARDS) $(id).hidden = id !== name;
    screen.scrollTop = 0; // however far the last one was slid
    input.clear();
  }

  function play() {
    open = false;
    screen.hidden = true;
    $('open-menu').hidden = false;
    started = true;
    input.clear(); // forget keys pressed while the menu was up
    $('game').focus();
    goFull();
  }

  // Phones that allow it go full screen and stay sideways (iPhones don't).
  let fullWanted = true; // until Settings says otherwise
  function goFull() {
    if (fullWanted && isTouch() && !document.fullscreenElement) {
      document.documentElement.requestFullscreen?.()
        .then(() => window.screen.orientation?.lock?.('landscape'))
        .catch(() => {});
    }
  }
  // A page may not do this by itself on arriving or on being turned, only in
  // answer to a touch. So any tap does it, also after Back has left full screen.
  document.addEventListener('pointerup', goFull, true);
  // Not offered where the browser cannot do it, as on iPhones.
  $('full-hint').hidden = !document.documentElement.requestFullscreen;

  // Continue goes back to the last lamp; a level picked from the map starts afresh.
  function begin(index, resume = false) {
    startLevel(index);
    if (resume) spot.restore();
    else spot.forget();
    showTitle();
    play();
  }

  // Between the menu and the game the picture dips to night and back, so that
  // neither snaps into the other. The change happens while it is dark.
  let crossing = false;
  function cross(change, slow = false) {
    if (crossing) return;
    crossing = true;
    $('veil').classList.toggle('slow', slow); // into the film: a longer dark
    $('veil').classList.add('dark');
    setTimeout(() => {
      crossing = false;
      change();
      $('veil').classList.remove('dark', 'slow');
    }, slow ? 950 : 230);
  }

  function onClick(id, action) {
    $(id).addEventListener('click', (e) => {
      e.currentTarget.blur(); // so Space jumps instead of pressing the button again
      action();
    });
  }

  // Entering from the main menu always starts the level over; only Resume, in
  // the pause menu, carries on from where the hero was.
  onClick('play', () => {
    const i = level.relic ? level.back : level.index;
    cross(() => begin(i, true), intro.due(i));
  });
  onClick('show-how', () => {
    show('menu-how');
    drawHow();
  });
  // Relics and Powers open from the main menu and from the pause screen, and
  // Back returns to whichever it was.
  let shelfFrom = 'menu-home';
  onClick('show-relics', () => {
    shelfFrom = card;
    show('menu-relics');
    relics.open();
  });
  onClick('relics-back', () => show(shelfFrom));
  onClick('show-powers', () => {
    shelfFrom = card;
    show('menu-tree');
    powerTree.open();
  });
  onClick('tree-back', () => show(shelfFrom));
  onClick('back', () => show('menu-home'));
  const openLevels = (from) => {
    levelsFrom = from;
    chapter = Math.floor(level.index / PER_CHAPTER);
    picked = -1;
    show('menu-levels');
  };
  onClick('show-levels', () => openLevels('menu-home'));
  onClick('pause-levels', () => openLevels('menu-pause'));
  onClick('levels-back', () => show(levelsFrom));
  onClick('road-play', () => go(picked));
  onClick('road-again', () => askToGo(picked, 'Back to the start of Level {n}?', 'What you have found stays yours.'));
  // Test tools are behind a password, asked once until the page is loaded
  // again. Only its fingerprint is here. This keeps players out, though not
  // anyone who reads and changes the code.
  const WORD = 2780208320;
  const fingerprint = (text) => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  let unbarred = false;
  const openTest = () => {
    $('test-done').textContent = '';
    show('menu-test');
  };
  onClick('show-test', () => {
    if (unbarred) return openTest();
    $('lock-word').value = $('lock-wrong').textContent = '';
    $('lock-word').placeholder = t('Password');
    show('menu-lock');
    $('lock-word').focus();
  });
  onClick('lock-back', () => show('menu-home'));
  $('menu-lock').addEventListener('submit', (e) => {
    e.preventDefault();
    if (fingerprint($('lock-word').value.trim()) === WORD) {
      unbarred = true;
      orbSwitches.allow();
      $('lock-word').blur();
      return openTest();
    }
    $('lock-wrong').textContent = t('Wrong password.');
    $('lock-word').select();
  });
  // What is typed here is only typed: M, Q and H do nothing to the game.
  $('lock-word').addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.code === 'Escape') show('menu-home');
  });
  onClick('test-back', () => show('menu-home'));
  const turnPage = (step) => {
    chapter = Math.max(0, Math.min(CHAPTERS - 1, chapter + step));
    drawChapter();
  };
  onClick('chapter-prev', () => turnPage(-1));
  onClick('chapter-next', () => turnPage(1));
  onClick('open-menu', () => show('menu-pause'));
  const openMemories = (from) => {
    memoriesFrom = from;
    memoryChapter = Math.floor(level.index / PER_CHAPTER);
    show('menu-memories');
    $('memories').scrollTop = 0;
  };
  const turnMemories = (step) => {
    memoryChapter = Math.max(0, Math.min(CHAPTERS - 1, memoryChapter + step));
    drawMemories();
    $('memories').scrollTop = 0;
  };
  onClick('memory-prev', () => turnMemories(-1));
  onClick('memory-next', () => turnMemories(1));
  onClick('show-memories', () => openMemories('menu-home'));
  onClick('pause-memories', () => openMemories('menu-pause'));
  onClick('memories-back', () => show(memoriesFrom));
  onClick('resume', play);
  // Leaving loses the progress through the level, so ask first.
  onClick('quit', () => show('menu-leave'));

  // A tile tapped during play: say where it leads, and wait to be told.
  let goingTo = 0;
  function askToGo(index, question = 'Go to level {n}?', note = '') {
    goingTo = index;
    $('go-title').textContent = t(question, { n: index + 1 });
    $('go-note').textContent = note && t(note);
    $('go-note').hidden = !note;
    show('menu-go');
  }
  // Into the Lamp House, from the level map.
  function enterRoom() {
    play();
    enterRelicRoom('menu');
  }
  onClick('trailer', () => (chapter ? opening : intro).replay()); // the story of the page in view
  onClick('relic-room', () => {
    if (levelsFrom === 'menu-home') return cross(enterRoom);
    goingTo = 'room';
    $('go-title').textContent = t('Go to the Lamp House?');
    $('go-note').hidden = true;
    show('menu-go');
  });
  onClick('go', () => cross(() => (goingTo === 'room' ? enterRoom() : begin(goingTo))));
  onClick('go-back', () => show('menu-levels')); // on the same page of the map
  onClick('stay', () => show('menu-pause'));
  onClick('leave', () => cross(() => {
    show('menu-home');
  }));
  onClick('done-quit', () => cross(() => show('menu-home')));
  onClick('mute', () => sound.toggleMute());

  // Settings opens from the main menu and from a pause, and goes back there.
  let settingsFrom = 'menu-home';
  onClick('open-settings', () => {
    settingsFrom = card;
    sound.label();
    showFull();
    // Only from the main menu: never a slip away in the middle of a level.
    $('erase').hidden = settingsFrom !== 'menu-home';
    show('menu-settings');
  });
  onClick('settings-back', () => show(settingsFrom));

  // Everything that was earned or seen. Language, sound and the hidden-HUD
  // choice are how someone likes to play, and stay.
  const progressKeys = () => [SAVE_KEY, UNLOCK_KEY, FRAGMENT_KEY, ENDING_KEY, DOOR_KEY, SLOT_KEY, VAULT_SAVE,
    'orbbound-spot', 'orbbound-road', 'orbbound-opening', 'orbbound-relics', 'glow-found-orb', 'glow-intro'];
  onClick('erase', () => show('menu-erase'));
  onClick('erase-keep', () => show('menu-settings'));
  // Erasing takes a held press, so that no single slip can do it.
  const ERASE_HOLD = 2000;
  const holder = $('erase-hold');
  let holding = 0;
  const letGo = () => {
    clearTimeout(holding);
    holding = 0;
    holder.classList.remove('holding');
  };
  const hold = () => {
    if (holding) return;
    holder.classList.add('holding');
    holding = setTimeout(() => {
      letGo();
      if ($('menu-erase').hidden || $('menu').hidden) return;
      for (const key of progressKeys()) {
        try { localStorage.removeItem(key); } catch {}
      }
      location.reload(); // nothing remembered in memory outlives it
    }, ERASE_HOLD);
  };
  holder.addEventListener('pointerdown', (e) => { if (!e.button) hold(); });
  for (const type of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) holder.addEventListener(type, letGo);
  holder.addEventListener('keydown', (e) => {
    if (e.code !== 'Enter' && e.code !== 'Space') return;
    e.preventDefault();
    if (!e.repeat) hold();
  });
  holder.addEventListener('keyup', letGo);
  holder.addEventListener('contextmenu', (e) => e.preventDefault()); // a long press on a phone
  onClick('sound-on', () => sound.muted && sound.toggleMute());
  onClick('sound-off', () => sound.muted || sound.toggleMute());
  for (const kind of ['air', 'effects']) {
    const slider = $('volume-' + kind);
    slider.addEventListener('input', () => sound.setVolume(kind, Number(slider.value)));
  }
  // Letting go of the effects slider rings once, to show how loud that is.
  $('volume-effects').addEventListener('change', () => sound.bell(0));

  // Full screen, where a page may ask for it. The Windows app has its own window.
  function showFull() {
    $('full-on').setAttribute('aria-pressed', String(!!document.fullscreenElement));
    $('full-off').setAttribute('aria-pressed', String(!document.fullscreenElement));
  }
  $('full-setting').hidden = !document.documentElement.requestFullscreen || navigator.userAgent.includes('Electron');
  onClick('full-on', () => {
    fullWanted = true;
    document.documentElement.requestFullscreen?.()
      .then(() => window.screen.orientation?.lock?.('landscape'))
      .catch(() => {});
  });
  onClick('full-off', () => {
    fullWanted = false;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  });
  document.addEventListener('fullscreenchange', showFull);
  for (const button of document.querySelectorAll('[data-lang]')) {
    button.addEventListener('click', () => {
      button.blur();
      i18n.set(button.dataset.lang);
      sound.label();
      refresh();
    });
  }
  i18n.apply();
  sound.label();
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' || e.repeat || crossing || ceremony.active || intro.active || opening.active || awakening.active) return;
    if (!open) show('menu-pause');
    else if (card === 'menu-pause') play();
    else if (card === 'menu-leave') show('menu-pause');
    else if (card === 'menu-go') show('menu-levels');
    else if (card === 'menu-memories') show(memoriesFrom);
    else if (card === 'menu-settings') show(settingsFrom);
    else if (card === 'menu-erase') show('menu-settings');
    else if (card === 'menu-relics' || card === 'menu-tree') show(shelfFrom);
    else if (card === 'menu-how') show('menu-home');
    else if (card === 'menu-levels') show(levelsFrom);
    else if (card === 'menu-test' || card === 'menu-lock') show('menu-home');
  });

  // Looking away pauses the game: another window or tab, the phone's home
  // screen, a call. Coming back, it waits on Resume.
  function away() {
    if (!open && !ceremony.active && !intro.active && !opening.active && !awakening.active) show('menu-pause');
  }
  window.addEventListener('blur', away);
  window.addEventListener('pagehide', away);
  document.addEventListener('visibilitychange', () => { if (document.hidden) away(); });

  // The hero walked out of the last level there is, so far.
  function complete() {
    show('menu-done'); // fades in by itself, like every screen
  }

  return {
    complete,
    refresh,
    home: () => show('menu-home'),
    get paused() { return open || ceremony.active || intro.active || opening.active || awakening.active || (isTouch() && portrait.matches); },
    get touch() { return isTouch(); },
  };
})();
