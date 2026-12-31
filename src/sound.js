// Sound effects, synthesised in code. sound.update() watches the game and plays
// a sound when something changes, so the game code never has to ask.
// Cave ambience plays underneath. M mutes everything.
const sound = (() => {
  const VOLUME = 1.2;
  let audio = null, out = null, muted = false;

  // What Settings chose, kept between visits: two loudnesses from 0 to 100, one
  // for the air of a place and one for everything that happens in it.
  const KEY = 'orbbound-sound';
  const volume = { air: 100, effects: 100 };
  const bus = {};
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    for (const kind in volume) {
      if (saved?.[kind] >= 0 && saved[kind] <= 100) volume[kind] = saved[kind];
    }
    muted = saved?.muted === true;
  } catch {}
  const loudness = (kind) => (volume[kind] / 100) ** 1.7; // even steps to the ear
  function keep() {
    try { localStorage.setItem(KEY, JSON.stringify({ ...volume, muted })); } catch {}
  }

  // Everything passes through this on its way out. It lets the game play loud,
  // for small phone speakers, while holding the big hits short of distorting.
  function limiter(ctx) {
    const node = ctx.createDynamicsCompressor();
    node.threshold.value = -10;
    node.knee.value = 6;
    node.ratio.value = 12;
    node.attack.value = 0.003;
    node.release.value = 0.2;
    node.connect(ctx.destination);
    return node;
  }

  // Browsers only allow audio after a key press or click.
  function unlock() {
    if (!audio) {
      audio = new AudioContext();
      out = audio.createGain();
      out.gain.value = muted ? 0 : VOLUME;
      out.connect(limiter(audio));
      for (const kind in volume) {
        bus[kind] = audio.createGain();
        bus[kind].gain.value = loudness(kind);
        bus[kind].connect(out);
      }
      startAmbience(audio, bus.air);
    }
    if (audio.state === 'suspended') audio.resume();
  }
  window.addEventListener('mousedown', unlock);
  window.addEventListener('touchend', unlock); // phones allow audio after a tap
  window.addEventListener('click', unlock);

  function toggleMute() {
    muted = !muted;
    if (out) out.gain.value = muted ? 0 : VOLUME;
    keep();
    label();
  }
  function setVolume(kind, value) {
    volume[kind] = value;
    if (bus[kind]) bus[kind].gain.value = loudness(kind);
    keep();
    if (muted) toggleMute(); // moving a slider asks to hear it
    else label();
  }
  function label() {
    for (const kind in volume) {
      const slider = document.getElementById('volume-' + kind);
      slider.value = volume[kind];
      slider.nextElementSibling.textContent = volume[kind] + '%';
    }
    document.getElementById('sound-on').setAttribute('aria-pressed', String(!muted));
    document.getElementById('sound-off').setAttribute('aria-pressed', String(muted));
    const button = document.getElementById('mute'), name = t(muted ? 'Sound: off' : 'Sound: on');
    button.classList.toggle('off', muted); // the icon shows which it is
    button.setAttribute('aria-label', name);
    button.title = name + ' (M)';
  }
  window.addEventListener('keydown', (e) => {
    unlock();
    if (e.code === 'KeyM' && !e.repeat) toggleMute();
  });

  // Fade a node in quickly and out again, then connect it to the output.
  function envelope(ctx, dest, source, start, length, level) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(gain).connect(dest);
    source.start(start);
    source.stop(start + length);
  }

  // A tone that can slide from one pitch to another.
  function tone(ctx, dest, type, from, to, delay, length, level) {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + length);
    envelope(ctx, dest, osc, start, length, level);
  }

  // Filtered noise, for whooshes and crunches.
  function hiss(ctx, dest, from, to, delay, length, level) {
    const start = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + length);
    filter.connect(dest);
    envelope(ctx, filter, source, start, length, level);
  }

  // Stone taking something made for it: a knock, a clunk home, then its note.
  function fit(c, d, note) {
    hiss(c, d, 1400, 300, 0, 0.09, 0.9);
    tone(c, d, 'square', 190, 90, 0, 0.08, 0.3);
    hiss(c, d, 700, 120, 0.11, 0.22, 1);
    tone(c, d, 'sine', 110, 48, 0.11, 0.4, 0.9);
    tone(c, d, 'sine', note, note, 0.16, 1.1, 0.34);
    tone(c, d, 'triangle', note * 2, note * 2, 0.16, 0.6, 0.08);
  }

  // A held voice that swells slowly and dies away, for the ceremony room.
  function swell(ctx, dest, type, pitch, delay, length, level) {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = pitch;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(level, start + length * 0.4);
    gain.gain.linearRampToValueAtTime(0.0001, start + length);
    osc.connect(gain).connect(dest);
    osc.start(start);
    osc.stop(start + length);
  }

  const effects = {
    hall(c, d) { // deep voices under a high vault, and two drips
      for (const [pitch, level] of [[98, 0.2], [146.8, 0.13], [147.6, 0.13], [196, 0.08], [293.7, 0.04]]) swell(c, d, 'sine', pitch, 0, 11, level);
      swell(c, d, 'triangle', 392, 2, 8, 0.025);
      tone(c, d, 'sine', 1900, 1200, 1.4, 0.3, 0.07);
      tone(c, d, 'sine', 1600, 1000, 3.1, 0.3, 0.05);
    },
    forge(c, d) { // stone grinding, fire climbing
      for (let i = 0; i < 14; i++) hiss(c, d, 120 + i * 22, 60 + i * 14, i * 0.38, 0.7, 0.5 + i * 0.035);
      tone(c, d, 'sawtooth', 40, 120, 0, 5.6, 0.12);
      tone(c, d, 'sine', 55, 220, 0.5, 5, 0.3);
      for (let i = 0; i < 26; i++) tone(c, d, 'square', 300 + Math.random() * 900, 200, 1.5 + Math.random() * 4, 0.04, 0.06);
      tone(c, d, 'sine', 400, 1600, 4.2, 1.5, 0.14);
    },
    birth(c, d) { // a blow like a great anvil, then a warm chord
      tone(c, d, 'sine', 140, 30, 0, 1.6, 1);
      hiss(c, d, 3000, 200, 0, 1, 0.8);
      [196, 294, 392, 494, 587].forEach((note, i) => swell(c, d, 'sine', note, 0.1 + i * 0.12, 6, 0.14));
      [1175, 1568, 2349].forEach((note, i) => tone(c, d, 'sine', note, note, 0.3 + i * 0.2, 2.2, 0.07));
    },
    // The relic circle: the beam sweeps round, then finds what it points at.
    pickOrb(c, d) {
      hiss(c, d, 500, 2400, 0, 0.4, 0.45);
      tone(c, d, 'sine', 330, 660, 0, 0.4, 0.14);
      [880, 1320, 1760].forEach((note, i) => tone(c, d, 'sine', note, note, 0.36 + i * 0.05, 0.8, 0.2 / (i + 1)));
    },
    pickHeavy(c, d) {
      hiss(c, d, 300, 1200, 0, 0.4, 0.5);
      tone(c, d, 'sawtooth', 70, 140, 0, 0.4, 0.09);
      tone(c, d, 'sine', 130, 45, 0.36, 0.5, 0.7);
      [196, 294, 392].forEach((note, i) => tone(c, d, 'sine', note, note, 0.38 + i * 0.04, 1.1, 0.18));
    },
    pickSealed(c, d) {
      hiss(c, d, 400, 1500, 0, 0.4, 0.35);
      tone(c, d, 'sine', 240, 360, 0, 0.4, 0.1);
      hiss(c, d, 900, 200, 0.38, 0.12, 0.6); // a knock on shut stone
      tone(c, d, 'square', 160, 80, 0.38, 0.1, 0.18);
      tone(c, d, 'sine', 95, 60, 0.38, 0.35, 0.4);
    },
    swapHeavy(c, d) { // weight coming to hand
      tone(c, d, 'sine', 320, 110, 0, 0.18, 0.4);
      tone(c, d, 'triangle', 196, 196, 0.06, 0.3, 0.14);
    },
    swapLight(c, d) {
      tone(c, d, 'sine', 520, 1040, 0, 0.16, 0.3);
      tone(c, d, 'triangle', 1568, 1568, 0.07, 0.25, 0.09);
    },
    shimmer(c, d) { // a fragment stirred, not taken
      tone(c, d, 'sine', 1568, 1568, 0, 0.5, 0.07);
      tone(c, d, 'sine', 2093, 2093, 0.08, 0.6, 0.05);
    },
    clonk(c, d) { // horns against the golden light: a dull knock and a short ring
      tone(c, d, 'sine', 190, 90, 0, 0.14, 0.3);
      hiss(c, d, 1800, 500, 0, 0.05, 0.14);
      tone(c, d, 'sine', 1175, 1150, 0.02, 0.35, 0.06);
    },
    carapace(c, d) { // the mine creature's plates: a hard, thin chink
      tone(c, d, 'square', 620, 300, 0, 0.07, 0.14);
      hiss(c, d, 4200, 1800, 0, 0.06, 0.16);
      tone(c, d, 'triangle', 2350, 2250, 0.02, 0.22, 0.07);
    },
    wail(c, d) { // a shade, thrown back by the light
      tone(c, d, 'sawtooth', 640, 170, 0, 0.55, 0.09);
      tone(c, d, 'sine', 920, 300, 0.03, 0.5, 0.16);
      hiss(c, d, 2600, 500, 0, 0.45, 0.3);
    },
    clack(c, d) { // light on a hard shell
      tone(c, d, 'square', 900, 500, 0, 0.06, 0.25);
      hiss(c, d, 3000, 1500, 0, 0.08, 0.35);
    },
    squelch(c, d) { // the shell gives, and the ink with it
      hiss(c, d, 1800, 200, 0, 0.3, 0.9);
      tone(c, d, 'sine', 260, 50, 0, 0.35, 0.6);
      tone(c, d, 'square', 700, 180, 0, 0.1, 0.2);
    },
    thud(c, d) {
      tone(c, d, 'sine', 110, 40, 0, 0.3, 0.9);
      hiss(c, d, 700, 150, 0, 0.15, 0.6);
    },
    seated(c, d) {
      fit(c, d, 392);
      [587, 784, 988].forEach((note, i) => tone(c, d, 'sine', note, note, 0.35 + i * 0.12, 1.8, 0.16));
    },
    jump(c, d) { // soft and short, as it is heard very often
      tone(c, d, 'sine', 240, 430, 0, 0.11, 0.22);
      hiss(c, d, 900, 1800, 0, 0.09, 0.18);
    },
    land(c, d) {
      tone(c, d, 'sine', 130, 55, 0, 0.1, 0.35);
      hiss(c, d, 500, 200, 0, 0.08, 0.35);
    },
    flame(c, d) { // a short roar
      hiss(c, d, 260, 900, 0, 0.35, 0.4);
      tone(c, d, 'sawtooth', 90, 60, 0, 0.25, 0.08);
    },
    crumble(c, d) {
      hiss(c, d, 700, 150, 0, 0.4, 0.7);
      tone(c, d, 'square', 120, 50, 0.02, 0.18, 0.18);
    },
    hold(c, d) { // clockwork catching
      tone(c, d, 'square', 900, 600, 0, 0.05, 0.12);
      tone(c, d, 'square', 500, 300, 0.07, 0.07, 0.1);
      hiss(c, d, 2200, 900, 0, 0.12, 0.2);
    },
    drop(c, d) {
      hiss(c, d, 1600, 500, 0, 0.22, 0.3);
      tone(c, d, 'triangle', 620, 160, 0, 0.2, 0.12);
    },
    splash(c, d) {
      hiss(c, d, 900, 2600, 0, 0.3, 0.35);
      tone(c, d, 'sine', 240, 480, 0, 0.12, 0.1);
    },
    shatter(c, d) {
      hiss(c, d, 3200, 1200, 0, 0.25, 0.4);
      tone(c, d, 'triangle', 1500, 700, 0, 0.12, 0.08);
      tone(c, d, 'triangle', 2100, 900, 0.04, 0.14, 0.06);
    },
    charge(c, d) {
      tone(c, d, 'sawtooth', 110, 70, 0, 0.3, 0.14);
      hiss(c, d, 500, 200, 0, 0.35, 0.3);
    },
    snuff(c, d) { // a hiss, and the light going out
      hiss(c, d, 3200, 400, 0, 0.45, 0.22);
      tone(c, d, 'sine', 420, 60, 0, 0.5, 0.18);
      tone(c, d, 'sawtooth', 90, 50, 0.05, 0.35, 0.08);
    },
    spring(c, d) { // a twang, a boing, and the rush of going up
      tone(c, d, 'square', 180, 720, 0, 0.18, 0.12);
      tone(c, d, 'sine', 120, 480, 0.02, 0.32, 0.3);
      tone(c, d, 'triangle', 640, 300, 0.16, 0.25, 0.08);
      hiss(c, d, 500, 2600, 0.03, 0.4, 0.14);
    },
    crystal(c, d) {
      tone(c, d, 'sine', 880, 1320, 0, 0.3, 0.12);
      tone(c, d, 'sine', 1320, 1760, 0.08, 0.35, 0.08);
    },
    reveal(c, d) { // shimmering notes as platforms appear
      [988, 1319, 1976].forEach((note, i) => tone(c, d, 'sine', note, note * 1.01, i * 0.06, 0.45, 0.16));
    },
    vanish(c, d) {
      tone(c, d, 'sine', 1100, 420, 0, 0.3, 0.14);
      tone(c, d, 'triangle', 740, 300, 0.05, 0.28, 0.08);
    },
    banish(c, d) { // a sigh that thins out into nothing
      hiss(c, d, 2600, 260, 0, 0.6, 0.6);
      tone(c, d, 'sine', 620, 90, 0, 0.55, 0.3);
      tone(c, d, 'triangle', 1240, 310, 0.05, 0.45, 0.12);
    },
    checkpoint(c, d) { // a warm bell as the shrine catches light
      hiss(c, d, 400, 1600, 0, 0.3, 0.25);
      [392, 587, 784].forEach((note, i) => tone(c, d, 'sine', note, note, i * 0.09, 0.9, 0.22));
    },
    daze(c, d) {
      tone(c, d, 'square', 320, 90, 0, 0.14, 0.25);
      tone(c, d, 'sine', 900, 500, 0.08, 0.3, 0.18);
    },
    throw(c, d) {
      hiss(c, d, 500, 2600, 0, 0.22, 0.7);
      tone(c, d, 'sine', 420, 760, 0, 0.18, 0.3);
    },
    catch(c, d) {
      tone(c, d, 'sine', 880, 1320, 0, 0.16, 0.45);
      tone(c, d, 'triangle', 1760, 1760, 0.04, 0.22, 0.2);
    },
    chime(c, d) { // a struck bell with a long tail
      [660, 990, 1320, 1760].forEach((note, i) => tone(c, d, 'sine', note, note * 0.995, i * 0.02, 1.6 - i * 0.25, 0.3 / (i + 1)));
    },
    gust(c, d) { // wind waking in a shaft
      hiss(c, d, 300, 1500, 0, 0.9, 0.5);
    },
    squawk(c, d) {
      tone(c, d, 'sawtooth', 900, 520, 0, 0.12, 0.2);
      tone(c, d, 'sawtooth', 980, 460, 0.14, 0.16, 0.2);
    },
    rust(c, d) { // one heave of an old iron door; repeated while it moves
      hiss(c, d, 190 + Math.random() * 90, 140, 0, 0.3, 0.9);
      tone(c, d, 'sawtooth', 46 + Math.random() * 14, 40, 0, 0.26, 0.16);
      const squeal = 520 + Math.random() * 380;
      if (Math.random() < 0.5) tone(c, d, 'sawtooth', squeal, squeal * 0.82, Math.random() * 0.08, 0.14, 0.035);
    },
    slam(c, d) {
      tone(c, d, 'sine', 120, 32, 0, 0.45, 0.9);
      hiss(c, d, 900, 90, 0, 0.35, 1);
      tone(c, d, 'square', 210, 70, 0, 0.12, 0.18);   // iron clank
      tone(c, d, 'triangle', 630, 590, 0.02, 0.4, 0.08); // ringing on
    },
    plateDown(c, d) {
      tone(c, d, 'square', 180, 90, 0, 0.09, 0.25);
    },
    plateUp(c, d) {
      tone(c, d, 'square', 110, 150, 0, 0.07, 0.18);
    },
    shatter(c, d) {
      hiss(c, d, 2200, 300, 0, 0.25, 0.8);
      tone(c, d, 'sine', 160, 40, 0, 0.25, 0.6);
      for (let i = 0; i < 9; i++) { // cubes clattering
        const pitch = 500 + Math.random() * 900;
        tone(c, d, 'square', pitch, pitch * 0.7, 0.06 + i * 0.05 + Math.random() * 0.03, 0.05, 0.14);
      }
    },
    locked(c, d) { // a dull, heavy refusal
      tone(c, d, 'sine', 90, 45, 0, 0.5, 0.7);
      tone(c, d, 'square', 130, 80, 0.03, 0.2, 0.12);
      hiss(c, d, 400, 120, 0, 0.3, 0.5);
    },
    pressAlarm(c, d) { // a press about to break free: two sharp iron notes
      tone(c, d, 'square', 880, 880, 0, 0.09, 0.16);
      tone(c, d, 'square', 1320, 1300, 0.12, 0.13, 0.16);
      hiss(c, d, 3000, 1400, 0, 0.08, 0.2);
    },
    rattle(c, d) { // a shut padlock shaken: a few small metal knocks, then still
      [0, 0.07, 0.13, 0.22, 0.28].forEach((at, i) => {
        const pitch = 1500 + Math.random() * 700;
        hiss(c, d, pitch * 2, pitch, at, 0.045, 0.3 - i * 0.03);
        tone(c, d, 'square', pitch, pitch * 0.85, at, 0.035, 0.045);
        tone(c, d, 'triangle', pitch * 1.6, pitch * 1.55, at, 0.08, 0.03);
      });
      tone(c, d, 'sine', 150, 90, 0.02, 0.12, 0.2); // the wood behind it
    },
    slot1(c, d) { fit(c, d, 523); }, // each a step higher, the three a chord
    slot2(c, d) { fit(c, d, 659); },
    slot3(c, d) { fit(c, d, 784); },
    lantern(c, d) { // the door's lantern whole: it flares, its light climbs to the
      // rune, rings it, and runs back down
      for (const note of [262, 330, 392]) tone(c, d, 'sine', note, note, 0, 1.1, 0.12);
      hiss(c, d, 900, 2600, 0, 0.45, 0.12);
      tone(c, d, 'sine', 392, 1175, 0.3, 1.1, 0.16);
      tone(c, d, 'triangle', 396, 1180, 0.3, 1.1, 0.05);
      for (const [note, loud] of [[1175, 0.22], [1568, 0.12], [2349, 0.06]]) tone(c, d, 'sine', note, note * 0.998, 1.4, 1.3, loud);
      tone(c, d, 'sine', 880, 196, 1.6, 0.8, 0.14);
      hiss(c, d, 2400, 300, 1.6, 0.8, 0.14);
    },
    gate(c, d) { // three seconds of a very big, very old, rusted door
      for (let i = 0; i < 10; i++) {
        const at = i * 0.29 + Math.random() * 0.06;
        hiss(c, d, 150 + Math.random() * 110, 70, at, 0.55, 1);
        tone(c, d, 'sawtooth', 34 + Math.random() * 14, 30, at, 0.5, 0.28);
        tone(c, d, 'sine', 62, 48, at, 0.55, 0.4);
        const squeal = 330 + Math.random() * 420;
        if (i % 2 === 0) tone(c, d, 'sawtooth', squeal, squeal * 0.7, at + 0.1, 0.45, 0.05);
      }
      tone(c, d, 'sine', 100, 26, GATE_SWING, 1.3, 1); // it comes to rest
      hiss(c, d, 700, 60, GATE_SWING, 0.9, 1);
      tone(c, d, 'triangle', 415, 392, GATE_SWING, 1.6, 0.08);
    },
    reform(c, d) { // the orb whole again: three rising glass notes
      tone(c, d, 'sine', 660, 660, 0, 0.35, 0.16);
      tone(c, d, 'sine', 990, 990, 0.07, 0.35, 0.13);
      tone(c, d, 'sine', 1320, 1320, 0.14, 0.6, 0.12);
    },
    orbBreak(c, d) { // glass and light
      hiss(c, d, 4200, 1200, 0, 0.3, 0.45);
      [1760, 2350, 3100].forEach((note, i) => tone(c, d, 'sine', note, note * 0.55, i * 0.03, 0.5, 0.14));
    },
    // An orb waking: a low swell, a climb of bells, then a bright chord.
    awaken(c, d) {
      tone(c, d, 'sine', 65, 196, 0, 2.3, 0.35);
      tone(c, d, 'triangle', 98, 294, 0, 2.3, 0.12);
      [392, 494, 587, 740, 784, 988, 1175].forEach((note, i) => tone(c, d, 'sine', note, note, 0.3 + i * 0.25, 0.7, 0.16));
      [523, 659, 784, 1047, 1568].forEach((note) => {
        tone(c, d, 'sine', note, note, 2.1, 2.6, 0.2);
        tone(c, d, 'triangle', note * 2, note * 2, 2.1, 1.4, 0.04);
      });
    },
    memory(c, d) {
      [523, 659, 784, 1047].forEach((note, i) => { // a slow rising chord
        tone(c, d, 'sine', note, note, i * 0.18, 1.8, 0.3);
        tone(c, d, 'triangle', note * 2, note * 2, i * 0.18, 0.9, 0.06);
      });
    },
  };

  // ---------- Ambience ----------
  let beds = null, bellAt = 0, bellStep = 0;
  // A slow tune of hollow bells, a few notes at a time, then a long wait.
  const TUNE = [294, 349, 440, 0, 392, 349, 0, 0, 262, 294, 0, 440, 523, 440, 0, 0];
  function libraryAir() {
    if (!beds) return;
    const here = !!level.theme.library;
    if (here !== beds.library) {
      beds.library = here;
      beds.cave.setTargetAtTime(here ? 0 : 1, beds.ctx.currentTime, 1);
      beds.deep.setTargetAtTime(here ? 1 : 0, beds.ctx.currentTime, 1);
      bellAt = clock + 2;
    }
    if (!here || clock < bellAt) return;
    bellAt = clock + 1.5;
    const note = TUNE[bellStep++ % TUNE.length];
    if (note) sound.play('hollow' + note);
  }
  // A low drone and a faint breeze that loop forever, fading in gently.
  function startAmbience(ctx, dest) {
    const bed = ctx.createGain();
    bed.gain.setValueAtTime(0.0001, ctx.currentTime);
    bed.gain.exponentialRampToValueAtTime(3, ctx.currentTime + 3); // overall ambience loudness
    // Two beds, one heard at a time: the cave, and the drowned library.
    const cave = ctx.createGain(), deep = ctx.createGain();
    deep.gain.value = 0;
    cave.connect(dest);
    deep.connect(dest);
    bed.connect(cave);
    beds = { ctx, cave: cave.gain, deep: deep.gain, library: false };
    // Deep water: a low chord that swells and falls away.
    for (const [pitch, loud, rate] of [[73.4, 0.2, 0.05], [73.9, 0.2, 0.08], [110.2, 0.12, 0.11], [174.6, 0.06, 0.07]]) {
      const osc = ctx.createOscillator(), gain = ctx.createGain(), swell = ctx.createOscillator(), depth = ctx.createGain();
      osc.frequency.value = pitch;
      gain.gain.value = loud;
      swell.frequency.value = rate;
      depth.gain.value = loud * 0.6;
      swell.connect(depth).connect(gain.gain);
      osc.connect(gain).connect(deep);
      osc.start();
      swell.start();
    }

    // Slightly detuned pairs beat slowly against each other.
    // The higher ones keep the drone audible on small speakers.
    for (const [pitch, level] of [[55, 0.09], [55.4, 0.09], [110, 0.05], [164.5, 0.028], [165.3, 0.028]]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = pitch;
      gain.gain.value = level;
      osc.connect(gain).connect(bed);
      osc.start();
    }

    // Breeze: looping noise through a filter that drifts up and down.
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const drift = ctx.createOscillator();
    const depth = ctx.createGain();
    drift.frequency.value = 0.07;
    depth.gain.value = 140;
    drift.connect(depth).connect(filter.frequency);
    const breeze = ctx.createGain();
    breeze.gain.value = 0.11;
    noise.connect(filter).connect(breeze).connect(bed);
    noise.start();
    drift.start();
  }

  // What the game looked like last step, to notice changes.
  let was = { orb: 'held', plates: [], dead: false, memory: false, vy: 0, grounded: true, lit: 0, dazed: 0, gone: 0, slams: 0, strikes: 0, ringing: 0, winds: 9, snatches: 0, bursts: 0, breaks: 0, stops: 0, drops: 0, leaps: 0, shatters: 0, charges: 0, bounces: 0, kindled: 0 };
  let grindWait = 0; // steps until the next heave of a moving door

  // Ten bells for the ten runes, climbing.
  [262, 294, 330, 392, 440, 523, 587, 659, 784, 880].forEach((note, i) => {
    effects['rune' + i] = (c, d) => {
      tone(c, d, 'sine', note, note, 0, 1.6, 0.26);
      tone(c, d, 'sine', note * 2.01, note * 2, 0, 0.8, 0.09);
      tone(c, d, 'triangle', note * 3, note * 3, 0, 0.35, 0.04);
    };
  });

  // The song he sang her, one note to each of the foundry's pipes: a breathy
  // copper voice.
  [330, 392, 440, 392, 330, 294, 262, 294, 330, 392, 330, 262].forEach((note, i) => {
    effects['pipe' + i] = (c, d) => {
      tone(c, d, 'sine', note, note, 0, 1.3, 0.2);
      tone(c, d, 'triangle', note * 2, note * 1.996, 0, 0.6, 0.035);
      hiss(c, d, note * 3, note * 3, 0, 0.18, 0.05);
    };
  });
  for (const note of TUNE.filter(Boolean)) {
    effects['hollow' + note] = (c, d) => {
      tone(c, d, 'sine', note, note * 0.997, 0, 3.2, 0.17);
      tone(c, d, 'sine', note * 2.76, note * 2.76, 0, 0.7, 0.035); // the hollow ring of it
      tone(c, d, 'sine', note / 2, note / 2, 0, 2.4, 0.07);
    };
  }
  Object.assign(effects, {
    topple(c, d) { // old wood giving way
      tone(c, d, 'sawtooth', 130, 55, 0, 0.6, 0.18);
      hiss(c, d, 900, 250, 0, 0.6, 0.5);
    },
    page(c, d) {
      hiss(c, d, 4200, 1400, 0, 0.16, 0.3);
    },
    // A page turning, for the reading lamps. Paper is not a hiss: it is many
    // small uneven crackles as the leaf bends, then a soft flap as it lands.
    leaf(c, d) {
      const rate = c.sampleRate, length = 0.62;
      const buffer = c.createBuffer(1, Math.ceil(rate * length), rate);
      const data = buffer.getChannelData(0);
      const bump = (t, from, to) => (t < from || t > to ? 0 : Math.sin(Math.PI * (t - from) / (to - from)) ** 2);
      let grain = 0, left = 0, soft = 0;
      for (let k = 0; k < data.length; k++) {
        const t = k / rate, white = Math.random() * 2 - 1;
        if (--left <= 0) { // a new crinkle every few thousandths of a second
          left = Math.floor(rate * (0.0015 + Math.random() * 0.007));
          grain = Math.random() ** 3;
        }
        soft += (white - soft) * 0.09; // the low body of the flap
        const lift = bump(t, 0, 0.17) * 0.55, over = bump(t, 0.13, 0.45), flap = bump(t, 0.43, 0.5);
        data[k] = white * grain * (lift + over) + soft * flap * 2.6 + white * flap * 0.18;
      }
      const source = c.createBufferSource();
      source.buffer = buffer;
      const thin = c.createBiquadFilter(), dull = c.createBiquadFilter(), gain = c.createGain();
      thin.type = 'highpass';
      thin.frequency.value = 450;
      dull.type = 'lowpass';
      dull.frequency.value = 6500;
      gain.gain.value = 0.55;
      source.connect(thin).connect(dull).connect(gain).connect(d);
      source.start();
    },
    kindle(c, d) {
      tone(c, d, 'sine', 392, 784, 0, 0.5, 0.25);
      tone(c, d, 'triangle', 1175, 1175, 0.15, 0.8, 0.1);
    },
  });

  return {
    effects,
    startAmbience, limiter, VOLUME,
    label, toggleMute, setVolume,
    get muted() { return muted; },

    play(name) {
      if (audio && !muted) effects[name]?.(audio, bus.effects);
    },

    // For a scene told outside the game: 'cave', 'library', 'hush', or null to
    // give the ambience back to the level.
    mood(name) {
      if (!beds) return;
      beds.library = null; // so the level sets it again
      const [cave, deep] = name === 'cave' ? [1, 0] : name === 'library' ? [0, 1] : name === 'hush' ? [0, 0]
        : level.theme.library ? [0, 1] : [1, 0];
      beds.cave.setTargetAtTime(cave, beds.ctx.currentTime, 0.6);
      beds.deep.setTargetAtTime(deep, beds.ctx.currentTime, 0.6);
    },

    bell(n) {
      // Her song without its rests: a bell that is asked for always sounds.
      const notes = TUNE.filter(Boolean);
      this.play('hollow' + notes[n % notes.length]);
    },

    update() {
      libraryAir();
      const now = {
        orb: orb.state,
        plates: objects.switches.map((s) => s.pressed),
        dead: player.dead > 0,
        memory: objects.memoryFound,
        vy: player.vy,
        grounded: player.grounded,
        lit: objects.hidden.filter((p) => p.lit).length,
        dazed: enemies.mites.concat(enemies.hoppers, enemies.spiders, enemies.fish, enemies.rams).filter((m) => m.dazed > 0).length,
        bursts: objects.bursts,
        stops: objects.stops,
        drops: enemies.drops,
        leaps: enemies.leaps,
        shatters: objects.shatters,
        charges: enemies.charges,
        bounces: objects.bounces,
        kindled: objects.kindled,
        breaks: objects.breaks,
        gone: enemies.shades.filter((s) => s.gone).length,
        slams: objects.doors.reduce((sum, d) => sum + d.slams, 0),
        strikes: objects.chimes.reduce((sum, c) => sum + c.strikes, 0),
        ringing: objects.chimes.filter((c) => c.left > 0).length,
        winds: level.vents.filter((v) => objects.windOn(v)).length,
        snatches: enemies.snatches,
      };
      // A jump is a sudden upward speed.
      if (now.vy < -300 && was.vy > -100) this.play('jump');
      // Only real drops make a thud, not every small step.
      if (now.grounded && !was.grounded && was.vy > 250) this.play('land');
      if (now.dazed > was.dazed) this.play('daze');
      if (now.bursts > was.bursts) this.play('flame');
      if (now.stops > was.stops) this.play('hold');
      if (now.drops > was.drops) this.play('drop');
      if (now.leaps > was.leaps) this.play('splash');
      if (now.shatters > was.shatters) this.play('shatter');
      if (now.charges > was.charges) this.play('charge');
      if (now.bounces > was.bounces) this.play('spring');
      if (now.kindled > was.kindled) this.play('crystal');
      if (now.breaks > was.breaks) this.play('crumble');
      if (now.slams > was.slams) this.play('slam');
      if (now.strikes > was.strikes) this.play('chime');
      if (now.winds > was.winds) this.play('gust');
      if (now.snatches > was.snatches) this.play('squawk');
      if (now.ringing < was.ringing && !now.dead) this.play('vanish');
      if (!objects.doors.some((d) => d.rising)) grindWait = 0;
      else if (grindWait-- <= 0) {
        this.play('rust');
        grindWait = 16;
      }
      if (now.gone > was.gone) this.play('banish');
      if (now.lit > was.lit) this.play('reveal');
      if (now.lit < was.lit) this.play('vanish');
      if (was.orb === 'held' && now.orb === 'flying') this.play('throw');
      if (was.orb === 'returning' && now.orb === 'held') this.play('catch');
      if (was.orb === 'broken' && now.orb === 'held' && !was.dead && !now.dead) this.play('reform');
      now.plates.forEach((pressed, i) => {
        if (pressed !== !!was.plates[i]) this.play(pressed ? 'plateDown' : 'plateUp');
      });
      if (now.dead && !was.dead) this.play('shatter');
      if (now.memory && !was.memory && !objects.revisit) this.play('memory');
      was = now;
    },
  };
})();
