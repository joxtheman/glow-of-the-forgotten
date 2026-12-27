// Trying things out: ?orbs opens a bare room for the two orbs, ?l11 goes
// straight to Level 11, ?scene to the opening before it. While one is open nothing is saved, so the real
// game is left just as it was.
(() => {
  const asked = new URLSearchParams(location.search);
  if (!asked.has('orbs') && !asked.has('l11') && !asked.has('scene')) return;
  Storage.prototype.setItem = () => {};
  Storage.prototype.removeItem = () => {};
  const open = (index) => window.addEventListener('load', () => {
    startLevel(index);
    document.getElementById('play').click();
  });
  if (asked.has('l11') || asked.has('scene')) return open(10);

  const lid = [1000, 440, 100, 14]; // the weak floor over the pit
  LEVELS[0] = {
    name: 'Orb Test Room',
    heavy: true,
    testRoom: true,
    width: 3000,
    height: 540,
    spawn: { x: 80, y: 400 },
    solids: [
      [-40, 0, 40, 540],
      [0, 440, 560, 100],
      [560, 300, 140, 240], // too high to jump to without a step
      [700, 440, 300, 100],
      lid, [1000, 500, 100, 40],
      [1100, 440, 800, 100],
      [2200, 440, 800, 100],
      [1165, -600, 60, 940], [1685, -600, 60, 940], // the walls over the doors
      [3000, 0, 40, 540],
    ],
    weak: [lid],
    ink: [[1900, 462, 300]],
    hidden: [[2010, 440, 80, 16]], // a plank over the water, for the light to find
    inklings: [{ x: 2620, floor: 440, range: [2330, 2800] }],
    switches: [[1020, 492, 60, 8], [1440, 432, 90, 8], [1560, 296, 60, 8]],
    heavyPlates: [1],
    doors: [{ rect: [1180, 340, 30, 100], switchIndex: 0 }, { rect: [1700, 340, 30, 100], switchIndex: 1, also: 2 }],
    memory: { rect: [2940, 408, 20, 24], text: '' },
    checkpoints: [{ x: 760, y: 440 }, { x: 1260, y: 440 }, { x: 1790, y: 440 }, { x: 2240, y: 440 }],
    signs: [
      { x: 40, y: 300, text: 'Q or the mouse wheel changes orbs.', touch: 'The round button changes orbs.' },
      { x: 330, y: 260, text: 'Stand on a fallen orb.' },
      { x: 860, y: 270, text: 'Cracked stone cannot bear it.' },
      { x: 1290, y: 190, text: 'Two seals, two orbs.' },
      { x: 1290, y: 215, text: 'The broad one needs weight.' },
      { x: 1760, y: 250, text: 'Do not touch the ink.' },
      { x: 1760, y: 275, text: 'What can your light show you?' },
      { x: 2320, y: 260, text: 'Light breaks against its shell.' },
      { x: 2320, y: 285, text: 'Drop something heavy on it.' },
      { x: 2860, y: 300, text: 'Done.' },
    ],
  };

  open(0);
})();
