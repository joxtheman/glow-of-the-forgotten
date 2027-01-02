// All levels. Rectangles are [x, y, width, height] in pixels, rooms run left to right.

// Level 1: the orb. Move, throw, press plates, reveal paths.
const LEVEL_1 = {
  name: 'The Waking Road',
  deadlyFalls: true, // a long enough fall breaks the hero
  width: 5640,
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],     // left wall
    [0, 440, 480, 100],    // start floor
    [300, 400, 80, 40],    // small step
    [600, 440, 360, 100],  // floor after the first gap (120 px)
    [760, 360, 200, 80],   // ledge
    [880, 280, 80, 80],    // high ledge
    [1110, 440, 330, 100], // floor after the wide gap (150 px)
    [1300, 300, 140, 140], // tall ledge (140 px): needs the orb as a step
    // Room 2
    [1440, 440, 960, 100], // floor
    [1920, -600, 60, 940], // wall above the door, too tall to climb
    // Room 3: two pits, each too wide to cross without the hidden platforms
    [2400, 440, 200, 100], // entry floor
    [3080, 440, 160, 100], // safe island
    [3720, 440, 240, 100], // far side
    // Room 4: everything together
    [3960, 440, 200, 100], // entry floor
    [4410, 440, 100, 100], // pedestal in the middle of the pit
    [4720, 440, 920, 100], // far floor
    [4885, -600, 60, 940], // wall above the second door
    [5420, 300, 220, 140], // last ledge: needs the orb as a step
    [5640, 0, 40, 540],    // right wall
    // The tower: an optional climb between the first door and the pits. Its two
    // walls and roof keep it from being a way past anything.
    [2390, -600, 40, 840], // right wall; the floor passes under it
    [1980, -380, 410, 60], // roof
    [2270, 280, 120, 30],  // too high without the orb as a step
    [1980, 130, 130, 30],  // needs the orb as a step in mid-air
    [1980, -140, 240, 30], // the top
  ],
  // Inside these sides the view follows the hero upwards, this far at most.
  climb: { left: 1980, right: 2390, height: 320 },
  // Pressure plates, and the doors they open (switchIndex points into this list).
  switches: [[1620, 432, 60, 8], [4435, 432, 50, 8]],
  doors: [
    { rect: [1935, 340, 30, 100], switchIndex: 0 },
    { rect: [4900, 340, 30, 100], switchIndex: 1 },
  ],
  // Spikes. The first stand well past the gap before them, clear of where a
  // jump from it comes down.
  hazards: [[5070, 428, 50, 12], [5250, 428, 60, 12]],
  memory: {
    rect: [5550, 268, 20, 24],
    text: 'Someone kept this light burning so you could find your way home.',
  },
  // Platforms that only exist inside the light of a resting orb.
  hidden: [
    [2720, 440, 80, 16],
    [2890, 440, 80, 16],
    [3350, 390, 80, 16],
    [3530, 360, 80, 16],
    [4264, 440, 90, 16], // both are lit by an orb resting on the pedestal
    [4566, 440, 90, 16],
    [3870, 340, 80, 16], // a secret way up to the third memory fragment
    [3765, 240, 80, 16],
    [2180, 40, 80, 16],   // up the tower: lit by an orb hung between them
    [2300, -50, 80, 16],
  ],
  // Optional finds, off the main path: the centre of each, and what all of them
  // together bring back.
  fragments: {
    spots: [[920, 80], [2030, -172], [3800, 130]], // early, up the tower, past the pits
    text: 'Every dusk you walked this road with a long taper, waking the lamps one by one.',
  },
  signs: [
    { x: 40, y: 300, text: 'Move and jump' },
    { x: 40, y: 330, text: 'Click to throw, E to call it back', touch: 'Drag to throw, tap to call it back' },
    { x: 470, y: 240, text: 'Walk off the edge, then jump' },
    { x: 1130, y: 240, text: 'Too high? Stand on your resting orb' },
    { x: 1500, y: 260, text: 'The plate opens the door' },
    { x: 1500, y: 290, text: 'Who else can stand on it?' },
    { x: 2020, y: 300, text: 'Press E to call your orb back', touch: 'Tap the screen to call your orb back' },
    { x: 2440, y: 230, text: 'Too far to jump.' },
    { x: 2440, y: 260, text: 'What can your light show you?' },
    { x: 3090, y: 230, text: 'The light moves with the orb' },
    { x: 3970, y: 230, text: 'One orb. Can it do two jobs at once?' },
    { x: 4700, y: 230, text: 'Careful now.' },
    { x: 4700, y: 255, text: 'One touch breaks you.' },
    { x: 5220, y: 220, text: 'One last climb' },
  ],
};

// Level 2: creatures. Daze mites, borrow their weight, hold shades back with light.
const LEVEL_2 = {
  name: 'The Sunken Archive',
  theme: {
    sky: ['#1c1430', '#4a3a63', '#241b38'],
    far: '#564a78', window: '#453b62',
    stone: '#3c3260', line: '#2a2244', mark: '#b39ad0',
    ground: ['#6a5a8a', '#3b3058'],
    moss: '#4f8f96', mossTop: '#b8f4ee',
  },
  width: 5600,
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],
    // Room 1: meet the mite
    [0, 440, 1150, 100],
    [480, 400, 40, 40], [940, 400, 40, 40], // its pen
    // Room 2: the still seal
    [1290, 440, 1510, 100],
    [1640, 400, 40, 40], [2080, 400, 40, 40],
    [2355, -600, 60, 940],
    // Room 3: the shade over two pits
    [3060, 440, 130, 100], // island
    // Room 4: everything together
    [3450, 440, 2150, 100],
    [4030, 400, 40, 40], [4500, 400, 40, 40],
    [4725, -600, 60, 940],
    [5200, 300, 400, 140], // last ledge: needs the orb as a step
    [5600, 0, 40, 540],
  ],
  switches: [[1840, 432, 80, 8], [4240, 432, 80, 8]],
  stillSeals: [0, 1], // these open only for a dazed mite
  doors: [
    { rect: [2370, 340, 30, 100], switchIndex: 0 },
    { rect: [4740, 340, 30, 100], switchIndex: 1 },
  ],
  hazards: [[1470, 428, 60, 12], [3800, 428, 60, 12]], // spikes
  hidden: [[2890, 440, 90, 16], [3280, 440, 90, 16]],
  mites: [
    { x: 760, floor: 440, range: [530, 930] },
    { x: 1980, floor: 440, range: [1690, 2070] },
    { x: 4400, floor: 440, range: [4080, 4490] },
    { x: 5080, floor: 440, range: [4870, 5200] }, // out to the lantern
  ],
  shades: [
    { x: 3300, y: 300, range: [2640, 3640] },
    { x: 4420, y: 240, range: [3940, 4700] },
  ],
  memory: {
    rect: [5500, 268, 20, 24],
    text: 'You once taught this whole city to read by the light you carry.',
  },
  signs: [
    { x: 40, y: 345, text: 'Something else is awake down here.' },
    { x: 500, y: 250, text: 'Throw your orb at it to daze it.' },
    { x: 1360, y: 230, text: 'This seal opens only for' },
    { x: 1360, y: 255, text: 'something heavy that stays still.' },
    { x: 2480, y: 230, text: 'A shade. A resting light holds it,' },
    { x: 2480, y: 255, text: 'but it drinks that light.' },
    { x: 3660, y: 230, text: 'A dazed mite stays dazed' },
    { x: 3660, y: 255, text: 'after you call your orb back.' },
    { x: 4830, y: 200, text: 'A mite that walks into your orb reels.' },
  ],
};

// Level 3: strike chimes to raise bridges, and use your light to lure moths.
const LEVEL_3 = {
  name: 'The Chime Gardens',
  theme: {
    sky: ['#0f2430', '#2f6163', '#173038'],
    far: '#3f7a72', window: '#32645f',
    stone: '#2b4a4c', line: '#1c3335', mark: '#d9c48a',
    ground: ['#587a68', '#2d463e'],
    moss: '#a8893f', mossTop: '#f3dc92',
  },
  width: 5500,
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],
    // Room 1: meet the chime
    [0, 440, 600, 100],
    // Room 2: meet the moth, in a passage too low to jump it
    [1040, 440, 1180, 100],
    [1500, -600, 200, 940],
    // Rooms 3 and 4
    [2660, 440, 1840, 100],
    [3860, 300, 80, 14],     // perch, high above the floor
    [4245, -600, 60, 940],   // wall above the door
    // Last crossing
    [4940, 440, 560, 100],
    [5100, 300, 400, 140],
    [5500, 0, 40, 540],
  ],
  switches: [[3875, 292, 50, 8]],
  doors: [{ rect: [4260, 340, 30, 100], switchIndex: 0 }],
  hazards: [[3000, 428, 60, 12]], // spikes
  // Two light steps up to the fragment that hangs past the first swarm. Lit from
  // the right, the orb is out of the moths' sight.
  hidden: [[1975, 345, 80, 14], [1865, 260, 80, 14]],
  // A struck chime holds its bridge up for `time` seconds.
  chimes: [
    { x: 820, y: 290, time: 4, bridge: [600, 440, 440, 14] },
    { x: 2440, y: 250, time: 4, bridge: [2220, 440, 440, 14] },
    { x: 4720, y: 260, time: 2.7, bridge: [4500, 440, 440, 14] },
  ],
  moths: [
    // `top` makes a swarm: a cloud from that height down to the floor.
    { x: 1600, top: 340, floor: 440, range: [1520, 1680] },
    { x: 2440, top: 250, floor: 440, range: [2320, 2560] },
    { x: 4120, top: 250, floor: 440, range: [4040, 4228] }, // right up to the door
  ],
  memory: {
    rect: [5400, 268, 20, 24],
    text: 'Your sister hung these chimes so you would always know the way back.',
  },
  signs: [
    { x: 40, y: 300, text: 'These gardens still ring.' },
    { x: 360, y: 210, text: 'Strike the chime with your orb.' },
    { x: 360, y: 235, text: 'Cross while it sings.' },
    { x: 1100, y: 230, text: 'Moths. They love light' },
    { x: 1100, y: 255, text: 'more than they love you.' },
    { x: 1100, y: 290, text: 'Hang your orb high.' },
    { x: 1950, y: 210, text: 'Ring first. Then lure.' },
    { x: 3560, y: 230, text: 'One throw. Two gifts.' },
    { x: 4330, y: 200, text: 'This chime is short. Run.' },
  ],
};

// Level 4: ride the wind, and don't leave your orb where the magpie can see it.
const LEVEL_4 = {
  name: 'The Wind Stair',
  theme: {
    sky: ['#2a1a2e', '#a35d6a', '#3a2438'],
    far: '#7d5570', window: '#66445d',
    stone: '#4c3a52', line: '#33263a', mark: '#f0c2b0',
    ground: ['#8a6a78', '#4a3648'],
    moss: '#b9776a', mossTop: '#ffd2bd',
  },
  width: 5400,
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],
    // Room 1: meet the wind
    [0, 440, 700, 100],
    [700, 240, 320, 300],    // too high to jump
    // Room 2: wind that needs a plate
    [1020, 440, 1100, 100],
    // Room 3: meet the magpie
    [2560, 440, 940, 100],
    [3245, -600, 60, 940],   // wall above the door
    // Rooms 4 and 5
    [3960, 440, 940, 100],
    [4900, 200, 500, 340],   // the top of the stair
    [5400, 0, 40, 540],
    [4020, 270, 100, 16],     // holds the plate for the way back: a throw reaches it
  ],
  // The last two are for the way back: one beside each pit wind, on its far side.
  switches: [[1850, 432, 60, 8], [3075, 432, 60, 8], [3360, 432, 60, 8],
             [2810, 432, 60, 8], [4040, 262, 60, 8]],
  doors: [{ rect: [3260, 340, 30, 100], switchIndex: 1 }],
  hazards: [[1450, 428, 60, 12]], // spikes, jumpable both ways
  hidden: [],
  // Shafts of rising air. One with `plates` or a `chime` only blows while
  // one of them is held down, or it is ringing.
  vents: [
    { rect: [610, 180, 90, 260] },
    { rect: [2230, 190, 220, 350], plates: [0, 3] },
    { rect: [3610, 180, 240, 360], plates: [2, 4] }, // the same gap to both ledges
    { rect: [4780, 140, 120, 300], chime: 0 },
  ],
  chimes: [{ x: 4600, y: 270, time: 8 }],
  magpies: [
    { x: 2945, y: 220, sight: 320 },
    { x: 3690, y: 170, sight: 480 }, // in reach of a throw from either ledge
  ],
  moths: [{ x: 4830, y: 300, range: [4800, 4870] }],
  memory: {
    rect: [5300, 168, 20, 24],
    text: 'From the top of this stair you watched every window light up, one by one.',
  },
  signs: [
    { x: 40, y: 300, text: 'The stair breathes here.' },
    { x: 380, y: 160, text: 'Step into the wind.' },
    { x: 1600, y: 230, text: 'This wind sleeps' },
    { x: 1600, y: 255, text: 'until something holds the plate.' },
    { x: 2640, y: 180, text: 'A magpie. It takes a light' },
    { x: 2640, y: 205, text: 'left lying too long. Be quick.' },
    { x: 3330, y: 230, text: 'Shoo it with a throw first.' },
    { x: 4120, y: 230, text: 'Wake the wind. Move the moth.' },
  ],
};

// Fragments are never left near a level's door. `memory.rect` marks the ledge
// the door stands on; its text is read once the door has opened.
// The optional climbs in Levels 2 to 4: the same walled shaft as Level 1's,
// 410 px wide from x, each with its own twist. `mirror` swaps left and right.
function towerAt(x, mirror = false) {
  const at = (dx, y, w, h) => [x + (mirror ? 410 - dx - w : dx), y, w, h];
  return {
    at,
    walls: [[x - 40, -600, 40, 840], [x + 410, -600, 40, 840], [x, -380, 410, 60]],
    first: at(290, 280, 120, 30), // needs the orb as a step
    second: at(0, 130, 130, 30),
    top: at(0, -140, 240, 30),
    steps: [at(200, 40, 80, 16), at(320, -50, 80, 16)],
    climb: { left: x, right: x + 410, height: 320 },
    spot: [at(30, -172, 40, 0)[0] + 20, -172],
  };
}

// Level 2: mirrored, right at the start.
const tower2 = towerAt(50, true);
LEVEL_2.solids.push(...tower2.walls, tower2.first, tower2.second, tower2.top);
LEVEL_2.hidden.push(...tower2.steps);
LEVEL_2.climb = tower2.climb;
// Fragments: up the tower, low over spikes, high over the island the shade patrols.
LEVEL_2.fragments = {
  spots: [tower2.spot, [1500, 345], [3125, 190]],
  text: 'Children sat on these steps, and you held the light while they read.',
};

// Level 3: the first hidden step is a chime's bridge, so the climb is timed.
const tower3 = towerAt(3090);
LEVEL_3.solids.push(...tower3.walls, tower3.first, tower3.second, tower3.top);
LEVEL_3.hidden.push(tower3.steps[1]);
LEVEL_3.chimes.push({ x: 3450, y: 60, time: 4, bridge: tower3.steps[0], step: true });
LEVEL_3.climb = tower3.climb;
LEVEL_3.fragments = {
  spots: [[3900, 60], tower3.spot, [1900, 190]], // high above the perch, up the tower, by the first swarm
  text: 'She tied the last chime too high on purpose, and laughed while you jumped.',
};

// Level 4: a plate wakes a wind that carries you to the second ledge.
const tower4 = towerAt(1130);
LEVEL_4.solids.push(...tower4.walls, tower4.second, tower4.top);
LEVEL_4.hidden.push(...tower4.steps);
LEVEL_4.vents.push({ rect: tower4.at(140, 120, 90, 320), plates: [LEVEL_4.switches.length] });
LEVEL_4.switches.push([1170, 432, 60, 8]);
LEVEL_4.climb = tower4.climb;
LEVEL_4.fragments = {
  spots: [tower4.spot, [4000, 190], [2945, 220]], // the last is in the first magpie's beak
  held: { spot: 2, magpie: 0 }, // daze that bird to make it drop it
  text: 'The wind on this stair once carried your laughter down to the whole street.',
};

// Level 5: fire that comes and goes, stone that gives way, and things that leap.
// A resting orb on a nozzle smothers its fire. The high road over the middle
// needs the golden orb's afterglow: a shortcut, never the only way.
const LEVEL_5 = {
  name: 'The Old Foundry',
  theme: {
    sky: ['#1a1016', '#6b2f24', '#24141a'],
    far: '#4e2c30', window: '#6e3a2e',
    stone: '#3a2a30', line: '#241a1f', mark: '#ffb27a',
    ground: ['#6b5258', '#332428'],
    moss: '#a8502c', mossTop: '#ffb27a',
  },
  width: 7040,
  // Under the fallen wall, a cellar: the only way on, and out again only by
  // stairs that stay lit after the orb has left them. The view follows down.
  cellar: { left: 3900, right: 5040, floor: 760, bottom: 860 },
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],
    // Room 1: the fire, and how to put it out
    [0, 440, 1150, 100],
    // Room 2: the breaking bridge, the leaper, the door
    [1790, 440, 950, 100],
    [2420, -600, 60, 940],   // wall above the door
    // Room 3: the shade over two pits
    [3190, 440, 130, 100],   // island
    // The fallen wall, and the cellar that leads round it
    [3600, 440, 300, 100],   // the road, up to the drop
    [4060, -600, 80, 1220],  // the fallen wall
    [4140, 440, 340, 100],   // the cellar's roof
    [3860, 540, 40, 220],
    [3860, 760, 1220, 100],  // its floor
    [5040, 540, 40, 220],
    // Room 4: the furnace floor, and the high road over it
    [5040, 440, 1180, 100],
    [5140, 340, 60, 14],     // step up to the high road
    [5250, 250, 60, 14],     // its start
    // Room 5: the last crossing
    [6520, 440, 520, 100],
    [6740, 300, 300, 140],   // last ledge: needs the orb as a step
    [7040, 0, 40, 540],
  ],
  switches: [[2300, 432, 60, 8]],
  doors: [{ rect: [2435, 340, 30, 100], switchIndex: 0 }],
  hazards: [[2020, 428, 48, 12]], // spikes
  hidden: [
    [2840, 440, 80, 16], [3010, 440, 80, 16], // one light reaches both
    // The high road: too long for one light, even a golden one.
    [5440, 250, 80, 14], [5650, 250, 80, 14], [5860, 250, 80, 14],
    // The way out of the cellar: too far apart for one light, so each step must
    // stay while the orb is thrown on to the next.
    [4610, 680, 70, 14], [4760, 600, 70, 14], [4910, 520, 70, 14],
  ],
  // Fire from the floor: `on` seconds of every `period`, starting `offset` in.
  flames: [
    { x: 330, y: 440, h: 150, period: 2.6, on: 1.1 },
    { x: 560, y: 440, h: 150, period: 2.6, on: 1.1, offset: 1.3 },
    { x: 880, y: 440, h: 190, period: 1, on: 1 },  // never rests: smother it
    { x: 2302, y: 440, h: 150, period: 3, on: 1.6 }, // over the plate
    { x: 4090, y: 760, h: 130, period: 2.6, on: 1.1 }, // the cellar
    { x: 4180, y: 760, h: 130, period: 2.6, on: 1.1, offset: 1.3 },
    { x: 5280, y: 440, h: 140, period: 2.4, on: 1.3 },
    { x: 5430, y: 440, h: 140, period: 2.4, on: 1.3, offset: 1.6 },
    { x: 5580, y: 440, h: 140, period: 2.4, on: 1.3, offset: 0.8 },
    { x: 6350, y: 440, h: 130, period: 2, on: 0.7 }, // across the last bridge
  ],
  // Ledges that give way under the hero, and grow back.
  crumbles: [
    [1250, 440, 90, 16], [1430, 420, 90, 16], [1610, 400, 90, 16],
    [3420, 440, 80, 16],
  ],
  // Leapers: sit, then spring along their patch. They can be run under.
  hoppers: [
    { x: 2130, floor: 440, range: [1900, 2230], hunt: [1900, 2430], through: { door: 0, max: 2740 } },
    { x: 5740, floor: 440, range: [5690, 6080], hunt: [5160, 6220], over: { chime: 0, max: 6740 } }, // never back as far as the lamp
  ],
  shades: [{ x: 3050, y: 300, range: [2630, 3670] }], // lamp to lamp, in reach of a throw from the near side
  chimes: [{ x: 6380, y: 260, time: 2.6, bridge: [6220, 440, 300, 14] }],
  memory: {
    rect: [6940, 268, 20, 24],
    text: 'You kept the great furnace here, and every lamp in the city was lit from its fire.',
  },
  // Three finds: over the smothered fire, over the breaking bridge, over the shade.
  fragments: {
    spots: [[1050, 185], [1475, 278], [3255, 232]],
    text: 'Your sister burned her finger on the first ember, and you sang until she laughed.',
  },
  signs: [
    { x: 40, y: 300, text: 'The old fires still breathe.' },
    { x: 40, y: 325, text: 'Wait, then run.' },
    { x: 690, y: 190, text: 'This one never sleeps.' },
    { x: 690, y: 215, text: 'A light on its mouth smothers it.' },
    { x: 1150, y: 300, text: 'Do not linger.' },
    { x: 2180, y: 230, text: 'The plate burns. Let your light stand there.' },
    { x: 5150, y: 200, text: 'A high road, for a light that lingers.' },
    { x: 6230, y: 200, text: 'Ring, watch the fire, run.' },
    { x: 3670, y: 330, text: 'The road has fallen. The only way is down.' },
    { x: 4470, y: 560, text: 'Only a light that lingers will hold these stairs.' },
  ],
};

// Level 6: the harbor. The tide rises and falls, a float rides it, and pike
// leap from below. Sharper than the foundry, but it gives time to look.
const LEVEL_6 = {
  name: 'The Old Harbor',
  theme: {
    sky: ['#0c1a26', '#2c5a68', '#10222e'],
    far: '#1f404c', window: '#356372',
    stone: '#22363f', line: '#152228', mark: '#9fe0d0',
    ground: ['#54686c', '#27383e'],
    moss: '#3f7a68', mossTop: '#9fe0d0',
  },
  width: 6400,
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],
    [0, 440, 700, 100],
    // Room 1: stones the tide covers
    [800, 440, 70, 100], [990, 440, 70, 100], [1180, 440, 70, 100],
    [1350, 440, 750, 100],
    // Room 3: the quay above the float
    [2460, 300, 640, 240],
    [2845, -600, 60, 800],     // wall above the door
    // Room 4: the leaping water
    [3100, 440, 500, 100],
    [4030, 440, 70, 100],
    [4200, 440, 1100, 100],    // Room 5: the long dock
    [4380, 340, 60, 14],       // step up to the high road
    [4490, 250, 60, 14],       // its start
    // Room 6: the last crossing
    [5390, 440, 70, 100], [5580, 440, 70, 100], [5770, 440, 70, 100],
    [5940, 440, 460, 100],
    [6150, 300, 250, 140],     // last ledge: needs the orb as a step
    [6400, 0, 40, 540],
  ],
  switches: [[2620, 292, 60, 8]],
  doors: [{ rect: [2860, 200, 30, 100], switchIndex: 0 }],
  hazards: [[4570, 428, 48, 12], [4980, 428, 48, 12]], // spikes
  hidden: [
    [3690, 440, 80, 16], [3860, 440, 80, 16], // one light reaches both
    [4690, 250, 80, 14], [4900, 250, 80, 14], [5110, 250, 80, 14], // the high road
  ],
  // Water from x, w wide: its surface rests at `low`, climbs to `high` and
  // sinks again. Where the two are the same it lies still.
  tides: [
    { x: 700, w: 650, low: 522, high: 424, rest: 2.4, move: 1.2 },
    { x: 2100, w: 360, low: 520, high: 330, rest: 1.4, move: 1.8 },
    { x: 3600, w: 600, low: 505, high: 505, rest: 1, move: 1 },
    { x: 5300, w: 640, low: 522, high: 424, rest: 2.4, move: 1.2, offset: 1.5 },
  ],
  floats: [{ x: 2225, w: 110, tide: 1 }], // rides its tide, and the hero with it
  // Pike: they leap straight up out of the water, `top` high at their highest.
  fish: [
    { x: 3815, top: 330, period: 2.8 },
    { x: 4145, top: 340, period: 2.8, offset: 1.4 },
    { x: 5520, top: 350, period: 3.2, offset: 0.8 },
  ],
  mites: [
    { x: 1700, floor: 440, range: [1560, 1900], hunt: [1350, 2100] },
    { x: 4750, floor: 440, range: [4670, 4900], hunt: [4618, 4980] },
  ],
  hoppers: [{ x: 3380, floor: 440, range: [3220, 3560], hunt: [3100, 3600] }],
  flames: [{ x: 5130, y: 440, h: 130, period: 3, on: 1.1 }],
  memory: {
    rect: [6300, 268, 20, 24],
    text: 'You lit the harbor lamps here, so every boat could find its way back.',
  },
  // Three finds: over a tide stone, over the pike, over the last crossing.
  fragments: {
    spots: [[1025, 300], [3815, 296], [5615, 300]],
    text: 'Your sister folded paper boats, and you set a spark of light in each one.',
  },
  signs: [
    { x: 40, y: 300, text: 'The sea still comes and goes.' },
    { x: 40, y: 325, text: 'Cross while the water is low.' },
    { x: 1800, y: 220, text: 'Let the tide carry you.' },
    { x: 3290, y: 220, text: 'Something hungry lives below.' },
    { x: 4300, y: 200, text: 'A high road, for a light that lingers.' },
  ],
};

// Level 7: a gallery of ice. Feet slide, icicles fall and rams charge. The
// golden orb's light is warm: where it shines, the ice melts and gives grip.
const LEVEL_7 = {
  name: 'The Frozen Gallery',
  theme: {
    sky: ['#101a30', '#5b7fa8', '#1a2740'],
    far: '#31476b', window: '#5b7aa5',
    stone: '#2c3d5c', line: '#1a2338', mark: '#cfefff',
    ground: ['#5a6a8a', '#2c3752'],
    moss: '#5d6c8c', mossTop: '#8d9cbc',
  },
  width: 7300,
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],
    [0, 440, 1700, 100],       // Room 1: first ice, and the icicle hall
    [900, 200, 420, 40],       // its roof
    [1820, 440, 160, 100],     // two ice floes
    [2090, 440, 160, 100],
    [2350, 440, 1250, 100],    // Room 3: the ram, and the door
    [3185, -600, 60, 940],     // wall above the door
    [3780, 220, 420, 40],      // Room 4: the high walk
    [3900, 20, 260, 40],       // its roof
    [4600, 440, 300, 100],     // Room 5: two needs of one light
    [5330, 440, 1170, 100],    // Room 6: the long hall
    [5520, 340, 60, 14],       // step up to the high road
    [5630, 250, 60, 14],       // its start
    [6930, 440, 370, 100],     // Room 7: the last crossing
    [6640, 200, 160, 40],       // a roof over the last crossing
    [7050, 300, 250, 140],     // last ledge: needs the orb as a step
    [7300, 0, 40, 540],
  ],
  // Strips of ice on top of the stone: [left, surface, width].
  ice: [
    [300, 440, 320], [900, 440, 420], [1820, 440, 160], [2090, 440, 160],
    [2600, 440, 420], [3780, 220, 420], [5700, 440, 520],
  ],
  switches: [[3070, 432, 60, 8]],
  doors: [{ rect: [3200, 340, 30, 100], switchIndex: 0 }],
  hazards: [[6300, 428, 48, 12]], // spikes
  hidden: [
    [4990, 440, 80, 16], [5160, 440, 80, 16], // one light reaches both
    [5830, 250, 80, 14], [6040, 250, 80, 14], [6250, 250, 80, 14], // the high road
  ],
  crumbles: [[4270, 230, 90, 16], [4440, 260, 90, 16], [6580, 440, 90, 16], [6760, 440, 90, 16]],
  // Icicles: `y` is the roof they hang from, `floor` where they shatter.
  icicles: [
    { x: 990, y: 240, floor: 440 },
    { x: 1110, y: 240, floor: 440 },
    { x: 1230, y: 240, floor: 440 },
    { x: 3960, y: 60, floor: 220 },
    { x: 4080, y: 60, floor: 220 },
    { x: 6720, y: 240, floor: 540 },
  ],
  // Rams: they amble until they see the hero on their floor, then charge.
  rams: [
    { x: 2860, floor: 440, range: [2350, 3160], through: { door: 0, max: 3600 } },
    { x: 5800, floor: 440, range: [5340, 6260] }, // two in the long hall
    { x: 6200, floor: 440, range: [5340, 6260] },
  ],
  shades: [{ x: 5110, y: 300, range: [4640, 5390] }],
  chimes: [{ x: 3690, y: 150, time: 4 }],
  vents: [{ rect: [3625, 150, 90, 400], chime: 0 }], // the bell wakes the wind
  memory: {
    rect: [7200, 268, 20, 24],
    text: 'You carved this gallery from ice, so that summer could visit it.',
  },
  // Three finds: between the floes, past the high walk, over the hidden stones.
  fragments: {
    spots: [[2035, 292], [4230, 140], [5115, 300]],
    text: 'Your sister pressed her hand to the ice and waited until it kept the shape.',
  },
  signs: [
    { x: 40, y: 300, text: 'Ice. Your feet do not stop at once.' },
    { x: 40, y: 325, text: 'Only a warm light can melt it.' },
    { x: 700, y: 170, text: 'Listen for the crack above.' },
    { x: 2430, y: 250, text: 'It charges at what it sees.' },
    { x: 2430, y: 275, text: 'Its horns break your light. Keep it away.' },
    { x: 3300, y: 180, text: 'Ring the bell, and rise on the wind.' },
    { x: 5370, y: 190, text: 'A high road, for a light that lingers.' },
  ],
};

// Level 8: the city is coming down. A wall of falling stone follows the hero
// and never stops; springs throw them higher than any jump.
const LEVEL_8 = {
  name: 'The Collapse',
  theme: {
    sky: ['#1c0f12', '#8a4a34', '#2a1618'],
    far: '#5a302a', window: '#82463a',
    stone: '#43302f', line: '#291c1c', mark: '#ffc28a',
    ground: ['#7c625a', '#3c2c2a'],
    moss: '#9a6a44', mossTop: '#ffd2a0',
  },
  width: 7600,
  height: 540,
  spawn: { x: 80, y: 400 },
  // It starts `behind` the hero's checkpoint, waits, then comes on until `stop`.
  chase: { speed: 140, delay: 1.6, behind: 420, stop: 7240 },
  solids: [
    [-40, 0, 40, 540],
    [0, 440, 1000, 100],
    [1130, 440, 600, 100],
    [1880, 440, 800, 100],
    [2430, -600, 60, 940],     // wall above the first door
    [3160, 440, 500, 100],
    [3600, 300, 360, 240],     // too high to jump: take the spring
    [3960, 440, 700, 100],
    [5060, 440, 700, 100],
    [5300, 200, 260, 40],      // roof with icicles
    [5900, 440, 900, 100],
    [6405, -600, 60, 940],     // wall above the second door
    [7280, 440, 320, 100],
    [7380, 300, 220, 140],     // last ledge
    [7600, 0, 40, 540],
  ],
  switches: [[2290, 432, 60, 8], [6260, 432, 60, 8]],
  doors: [{ rect: [2445, 340, 30, 100], switchIndex: 0 }, { rect: [6420, 340, 30, 100], switchIndex: 1 }],
  hazards: [[1420, 428, 48, 12], [6620, 428, 48, 12]],
  springs: [[1665, 432, 56], [3500, 432, 56], [5690, 432, 56], [7310, 432, 56]],
  crumbles: [[2780, 440, 90, 16], [2970, 440, 90, 16], [6900, 440, 90, 16], [7090, 440, 90, 16]],
  chimes: [{ x: 4860, y: 270, time: 3, bridge: [4660, 440, 400, 14] }],
  rams: [{ x: 4400, floor: 440, range: [3965, 4640], over: { chime: 0, max: 5760 } }],
  icicles: [{ x: 5370, y: 240, floor: 440 }, { x: 5500, y: 240, floor: 440 }],
  memory: {
    rect: [7500, 268, 20, 24],
    text: 'When the city fell, you ran these streets with your light held high.',
  },
  fragments: {
    spots: [[1790, 236], [3780, 210], [4860, 392]],
    text: 'Your sister held your hand so tightly that you remember it still.',
  },
  signs: [
    { x: 40, y: 300, text: 'The city is coming down. Do not stop.' },
    { x: 1500, y: 220, text: 'Springs throw you higher than you can jump.' },
    { x: 2120, y: 220, text: 'Throw ahead, and keep moving.' },
  ],
};

// Level 9: a clocktower. Lifts that travel, blades that swing, and something
// that drops from the dark. A resting orb holds any clockwork it touches still.
const LEVEL_9 = {
  name: 'The Clocktower',
  theme: {
    sky: ['#12121e', '#4b3f58', '#1a1826'],
    far: '#342f48', window: '#54486a',
    stone: '#2f2b40', line: '#1c1a2a', mark: '#e8c170',
    ground: ['#5f5668', '#2b2736'],
    moss: '#8a6d3b', mossTop: '#e8c170',
  },
  width: 8340,
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],
    [0, 440, 680, 100],        // Room 1: the first lift
    [1180, 440, 1360, 100],    // Room 2: the blades, then the things above
    [2660, 240, 230, 18],      // Room 3: the high walk
    [3340, 240, 130, 18],
    [3480, 440, 620, 100],     // Room 4: the door
    [3885, -600, 60, 940],     // wall above the door
    [4890, 440, 360, 100],     // Room 6: one light, two needs
    [5700, 440, 940, 100],     // Room 7: the great hall
    [5810, 340, 60, 14],       // step up to the high road
    [5920, 250, 60, 14],       // its start
    // The long road under the high one: three pits, blades, spikes and a mite.
    [6740, 440, 280, 100],
    [7120, 440, 280, 100],
    [7500, 440, 340, 100],
    [8040, 300, 300, 240],     // last ledge
    [8340, 0, 40, 540],
  ],
  switches: [[3640, 432, 60, 8]],
  doors: [{ rect: [3900, 340, 30, 100], switchIndex: 0 }],
  hazards: [[2130, 428, 48, 12], [6850, 428, 48, 12], [7230, 428, 48, 12]], // spikes
  hidden: [
    [5340, 440, 80, 16], [5510, 440, 80, 16], // one light reaches both
    [6120, 250, 80, 14], [6330, 250, 80, 14], [6540, 250, 80, 14], // the high road
    [6750, 250, 80, 14], [6960, 250, 80, 14], [7170, 250, 80, 14],
    [7380, 250, 80, 14], [7590, 250, 80, 14], [7800, 250, 80, 14],
  ],
  // Lifts: from `from` to `to` in `time` seconds, resting `pause` at each end.
  movers: [
    { w: 110, from: [680, 440], to: [1070, 440], time: 2.2, pause: 0.8 },
    { w: 110, from: [2540, 440], to: [2540, 240], time: 1.8, pause: 1 },
    { w: 100, from: [4100, 440], to: [4340, 440], time: 1.8, pause: 0.5 },
    { w: 100, from: [4790, 440], to: [4500, 440], time: 1.8, pause: 0.5 },
    { w: 100, from: [7840, 440], to: [7930, 300], time: 1.6, pause: 0.9 },
  ],
  // Blades on chains from a pivot at x, y.
  blades: [
    { x: 1400, y: 140, length: 262, swing: 0.8, period: 2.8 },
    { x: 1720, y: 140, length: 262, swing: 0.8, period: 2.8, offset: 0.9 },
    { x: 3130, y: -40, length: 242, swing: 0.75, period: 2.8 },
    { x: 5465, y: 140, length: 262, swing: 0.8, period: 2.9, iron: true },
    { x: 6090, y: 140, length: 262, swing: 0.8, period: 2.8 },
    { x: 6420, y: 140, length: 262, swing: 0.8, period: 2.8, offset: 1.6 },
    { x: 6980, y: 140, length: 262, swing: 0.8, period: 2.6 },
    { x: 7310, y: 140, length: 262, swing: 0.8, period: 2.6, offset: 1.1 },
    { x: 7660, y: 140, length: 262, swing: 0.8, period: 2.7, iron: true },
  ],
  crumbles: [[3000, 240, 90, 16], [3170, 240, 90, 16]],
  // Spiders: they drop when the hero passes beneath, then haul themselves up.
  spiders: [
    { x: 1990, top: 210, bottom: 424 },
    { x: 2330, top: 210, bottom: 424 },
    { x: 3780, top: 230, bottom: 424 },
    { x: 5890, top: 210, bottom: 424 },
  ],
  mites: [{ x: 5180, floor: 440, range: [4980, 5200], hunt: [4790, 5250] },
    { x: 7700, floor: 440, range: [7540, 7820], hunt: [7500, 7840] }],
  shades: [{ x: 4420, y: 290, range: [4060, 4950] }],
  memory: {
    rect: [8240, 268, 20, 24],
    text: 'You wound this clock each dawn, and the whole city woke to your hands.',
  },
  // Three finds: between the blades, over the breaking walk, under the last pit blade.
  fragments: {
    spots: [[1560, 196], [3130, 140], [5465, 300]],
    text: 'Your sister counted the bells with you, and always lost count at seven.',
  },
  signs: [
    { x: 40, y: 300, text: 'The old clockwork still turns.' },
    { x: 40, y: 325, text: 'Step on, and ride.' },
    { x: 1190, y: 250, text: 'A blade breaks your orb. One day your light will hold it. Until then, throw between swings.' },
    { x: 1860, y: 150, text: 'Something waits above.' },
    { x: 3540, y: 200, text: 'The light holds the door. The rest is up to you.' },
    { x: 3960, y: 220, text: 'The lift waits for no one.' },
    { x: 5060, y: 220, text: 'One light, two needs.' },
    { x: 5060, y: 245, text: 'Red iron breaks your orb. No light will ever stop it.' },
    { x: 5770, y: 190, text: 'A high road, for a light that lingers.' },
  ],
};

// Level 10, the end of chapter 1 (the ceremony room is to follow it): a mine
// without lamps. Only the orb, and what it wakes, gives light.
// Lurkers creep up in the dark and turn to stone in any light.
const LEVEL_10 = {
  name: 'The Black Mine',
  hiddenLamps: true, // unlit checkpoints show only when a light falls on them
  theme: {
    sky: ['#0b0a10', '#2a2230', '#100d14'],
    far: '#221c28', window: '#342a3a',
    stone: '#2a2430', line: '#171319', mark: '#c9a6ff',
    ground: ['#564a5c', '#26202c'],
    moss: '#6a5478', mossTop: '#c9a6ff',
  },
  dark: true,
  width: 7400,
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],
    [0, 440, 900, 100],
    [1020, 440, 200, 100], [1340, 440, 120, 100],
    [1580, 440, 1520, 100],    // the first lurker, and its door
    [2685, -600, 60, 940],
    [3530, 440, 700, 100],
    [4340, 440, 70, 100], [4520, 400, 70, 140], [4700, 360, 70, 180], [4880, 400, 70, 140],
    [5060, 440, 800, 100],
    [6340, 440, 1060, 100],    // the last door
    [6835, -600, 60, 940],
    [7100, 300, 300, 140],     // last ledge: needs the orb as a step
    [7400, 0, 40, 540],
  ],
  switches: [[2420, 432, 60, 8], [6600, 432, 60, 8]],
  doors: [{ rect: [2700, 340, 30, 100], switchIndex: 0 }, { rect: [6850, 340, 30, 100], switchIndex: 1 }],
  hazards: [[3850, 428, 48, 12]],
  hidden: [[3190, 440, 80, 16], [3360, 440, 80, 16]],
  crumbles: [[5960, 440, 90, 16], [6150, 440, 90, 16]],
  // Crystals: the orb's light stays in them for a while.
  crystals: [
    { x: 520, y: 330 }, { x: 1280, y: 250 }, { x: 2150, y: 330 }, { x: 3800, y: 320 },
    { x: 4615, y: 220 }, { x: 5400, y: 320 }, { x: 6105, y: 290 }, { x: 6500, y: 330 }, { x: 6975, y: 290 },
  ],
  lurkers: [
    { x: 2280, floor: 440, range: [1590, 2700], through: { door: 0, max: 3100 } },
    { x: 4050, floor: 440, range: [3540, 4200] },
    { x: 5560, floor: 440, range: [5070, 5800] },
    { x: 6760, floor: 440, range: [6345, 6850], through: { door: 1, max: 7100 } },
    { x: 7040, floor: 440, range: [6890, 7100], through: { door: 1, min: 6345 } }, // guards the last ledge, and comes through the door
  ],
  memory: {
    rect: [7300, 268, 20, 24],
    text: 'At the bottom of the mine, something was waiting for your light. It still is.',
  },
  fragments: {
    spots: [[1280, 318], [4735, 250], [6105, 345]],
    text: 'Your sister was afraid of the dark, and you told her it was only waiting for a lamp.',
  },
  signs: [
    { x: 40, y: 300, text: 'No lamps burn down here. Your light is all you have.' },
    { x: 40, y: 325, text: 'Crystals drink your light, and keep it a while.' },
    { x: 1700, y: 220, text: 'It puts out any light. Only a crystal\'s light stops it.' },
    { x: 2200, y: 200, text: 'Leave it a light before you give yours away.' },
  ],
};

// Level 11: the first of chapter II. It starts with the Ember Orb alone, gives
// the light back, and then asks for both.
// The cracked floors, listed once so solids and `weak` name the same ones.
const CRACKED_11 = [[1300, 440, 100, 14], [5350, 440, 100, 14], [5350, 478, 100, 10]];
const LEVEL_11 = {
  name: 'The Sunken Stacks',
  theme: {
    library: true,
    sky: ['#04141a', '#10454a', '#082529'], far: '#174a4e', window: '#0f3438',
    stone: '#12383c', line: '#071f23', mark: '#c9a25c',
    ground: ['#3c5a58', '#142a2e'], moss: '#2f6a66', mossTop: '#e0bd74',
  },
  heavy: true,
  width: 8220,
  height: 540,
  spawn: { x: 80, y: 400 },
  lostLight: { x: 2170, y: 196 }, // where the light orb drifted to
  solids: [
    [-40, 0, 40, 540],
    [0, 440, 520, 100],
    [520, 300, 220, 240],     // 1: too high without the orb as a step
    [740, 440, 560, 100],
    [1300, 500, 100, 40],     // 2: the pit under the cracked floor
    CRACKED_11[0],
    [1400, 440, 2000, 100],
    [1545, -600, 60, 940],
    [1900, 300, 140, 16],     // 3: up to the lost light
    [2120, 230, 110, 16],
    [2985, -600, 60, 940],    // 4: two seals
    [3700, 440, 1650, 100],   // 5 and 6: past the water, and the first Inkling
    [3850, 300, 140, 240],
    [5150, 300, 130, 240],    // 7: the tall stacks
    CRACKED_11[1], CRACKED_11[2], [5350, 510, 100, 30],
    [5450, 440, 550, 100],
    [5735, -600, 60, 940],
    [6200, 440, 170, 100],    // 8: ledges over the ink
    [6470, 440, 220, 100],
    [6800, 440, 1000, 100],   // 9: the reading hall
    [7385, -600, 60, 940],
    [7800, 440, 120, 100],
    // The way up to the door: a stair of fallen books.
    [7800, 395, 40, 145],
    [7840, 350, 80, 190],
    [7920, 300, 300, 240],     // the door's ledge
    [8220, 0, 40, 540],
  ],
  weak: CRACKED_11,
  ink: [[3400, 462, 300], [6000, 462, 200], [6370, 462, 100], [6690, 462, 110]],
  pages: [[3490, 440, 56], [3598, 440, 56]],
  shelves: [{ x: 5964, floor: 440, height: 236 }],
  lampSeals: [2, 5],
  books: [
    { x: 6960, top: 130, floor: 440, every: 2.4, phase: 0 },
    { x: 7270, top: 130, floor: 440, every: 2.4, phase: 1.2 },
    { x: 7480, top: 130, floor: 440, every: 2.4, phase: 0.6 },
  ],
  switches: [[1320, 492, 60, 8], [2700, 432, 90, 8], [2850, 296, 60, 8], [5370, 502, 60, 8], [7150, 432, 90, 8], [7090, 280, 60, 8]],
  heavyPlates: [1, 4],
  doors: [
    { rect: [1560, 340, 30, 100], switchIndex: 0 },
    { rect: [3000, 340, 30, 100], switchIndex: 1, also: 2 },
    { rect: [5750, 340, 30, 100], switchIndex: 3 },
    { rect: [7400, 340, 30, 100], switchIndex: 4, also: 5 },
  ],
  inklings: [
    { x: 4600, floor: 440, range: [4240, 4880], hunt: [3990, 5150] }, // from stack to stack
    { x: 6300, floor: 440, range: [6200, 6370], across: { shelf: 0, min: 5450 } }, // over the fallen case
    { x: 6610, floor: 440, range: [6470, 6690] },
    { x: 7620, floor: 440, range: [7460, 7700], hunt: [7430, 7800], through: { door: 3, min: 6940 } },
  ],
  memory: {
    rect: [8120, 268, 20, 24],
    text: 'The first word the city learned from you was the word for home.',
  },
  fragments: {
    spots: [[3550, 330], [5435, 486], [6580, 262]],
    text: 'Your sister drew her letters backwards, and you told her they were only looking behind them.',
  },
  signs: [
    { x: 60, y: 300, text: 'Heavy things fall.' },
    { x: 900, y: 270, text: 'Cracked stone cannot bear it.' },
    { x: 1800, y: 180, text: 'Something bright drifted up here.' },
    { x: 2450, y: 180, text: 'Q or the mouse wheel changes orbs.', touch: 'The round button changes orbs.' },
    { x: 3230, y: 260, text: 'Do not touch the ink.' },
    { x: 2780, y: 200, text: 'A reading lamp. It remembers your light.' },
    { x: 3230, y: 285, text: 'Wet pages sink. Your light dries them.' },
    { x: 5790, y: 180, text: 'That bookcase is taller than you. Is it steady?' },
    { x: 4180, y: 260, text: 'Light cannot get through its shell.' },
    { x: 4180, y: 285, text: 'Drop something heavy on it.' },
    { x: 5000, y: 200, text: 'Two floors, one beneath the other.' },
    { x: 6880, y: 230, text: 'Books fall in turn. Wait for yours.' },
  ],
};

// Level 12: the room where books were made, its machines still running. Book
// presses on a beat, the iron-bound Clasp, and a mite that is not one.
// Two planks over a little hollow: two throws of the plain Ember Orb, one of
// the upgraded.
const CRACKED_12 = [[3270, 440, 100, 14], [3270, 478, 100, 10]];
const LEVEL_12 = {
  name: 'The Binding Room',
  theme: {
    library: true,
    sky: ['#120f0c', '#4a3522', '#1f1710'], far: '#4a3826', window: '#33261a',
    stone: '#382a1e', line: '#1f170f', mark: '#d9a95a',
    ground: ['#5e4a36', '#2a1f16'], moss: '#6a5230', mossTop: '#f0c884',
  },
  heavy: true,
  width: 8790,
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],
    [0, 440, 1000, 100],
    [1000, 300, 220, 240],     // 1: the stack of books throws you up here
    [1220, 440, 2050, 100],    // 2-4: the presses, the iron mite, the Clasp
    CRACKED_12[0], CRACKED_12[1], [3270, 510, 100, 30], // 3: the hollow under the planks
    [3370, 440, 1430, 100],
    [4890, 440, 1910, 100],    // 5 and 6: candles, then the Inkling
    [6960, 440, 1380, 100],    // 8: past the pit, the long run
    [8185, -600, 60, 940],     // wall above the door
    [8340, 440, 150, 100],
    // The way up to the door: a stack of new books to hop from.
    [8360, 370, 60, 170],
    [8490, 300, 300, 240],     // the door's ledge
    [8790, 0, 40, 540],
  ],
  weak: CRACKED_12,
  // The second stands at the very lip of the pit: walking onto it clears it.
  springs: [[920, 432, 56], [6744, 432, 56]],
  // Each keeps its beat, and springs on whoever steps under it; the one over
  // the pit only keeps time.
  presses: [
    { x: 1750, w: 80, floor: 440, wait: 2.6 },
    { x: 2620, w: 80, floor: 440 },
    { x: 2860, w: 80, floor: 440, offset: 1.7 },
    { x: 5120, w: 80, floor: 440 },
    { x: 5440, w: 80, floor: 440, offset: 1.2 },
    { x: 6120, w: 90, floor: 440, wait: 2.2 },
    { x: 6845, w: 80, floor: 440, up: 300, wait: 1.5, beat: true }, // 7: over the pit, high enough to fly under
    { x: 7080, w: 80, floor: 440, wait: 1.3 },
    { x: 7260, w: 80, floor: 440, wait: 1.3, offset: 1.1 },
    { x: 7440, w: 80, floor: 440, wait: 1.3, offset: 2.2 },
  ],
  flames: [{ x: 5290, y: 440, h: 130, period: 2.6, on: 1.2 }],
  switches: [[8080, 432, 60, 8]],
  doors: [{ rect: [8200, 340, 30, 100], switchIndex: 0 }],
  hoppers: [
    { x: 4500, floor: 440, range: [4380, 4640], hunt: [4200, 4780], clasp: true },
    { x: 7300, floor: 440, range: [7180, 7460], hunt: [7100, 7540] },
  ],
  mites: [
    { x: 3750, floor: 440, range: [3600, 3900], hunt: [3420, 3960], iron: true },
    { x: 7850, floor: 440, range: [7790, 7930], hunt: [7700, 8060], iron: true },
    { x: 7950, floor: 440, range: [7890, 8040], hunt: [7700, 8060] },
    { x: 8020, floor: 440, range: [7960, 8070], hunt: [7700, 8070] },
  ],
  inklings: [{ x: 6300, floor: 440, range: [6250, 6440], hunt: [6000, 6520] }],
  memory: {
    rect: [8710, 268, 20, 24],
    text: 'You bound the first book in this room, and gave it to a child who could not yet read.',
  },
  fragments: {
    spots: [[3320, 494], [5640, 330], [6885, 250]],
    text: 'Your sister stitched her own little book, and every page of it was about you.',
  },
  signs: [
    { x: 60, y: 300, text: 'The presses never stopped.' },
    { x: 1500, y: 180, text: 'Heavy things can jam it.' },
    { x: 2380, y: 180, text: 'One orb. One press at a time.' },
    { x: 3240, y: 260, text: 'An old friend. Look again.' },
    { x: 4100, y: 260, text: 'Its iron clasp breaks your light.' },
    { x: 4940, y: 200, text: 'Candles by the glue pots.' },
    { x: 5850, y: 200, text: 'What would a press do to a shell?' },
    { x: 6360, y: 130, text: 'Fly between the beats.' },
    { x: 7640, y: 260, text: 'Look before you throw.' },
  ],
};

// Level 13: the wall of drawers. Weigh a plate and its drawer slides out.
const LEVEL_13 = {
  name: 'The Card Catalogue',
  theme: {
    library: true,
    sky: ['#14101c', '#3d3350', '#1a1524'], far: '#3b3350', window: '#2a2438',
    stone: '#2c2438', line: '#181320', mark: '#d9b46a',
    ground: ['#4d4260', '#221c2e'], moss: '#55497a', mossTop: '#d8c4f0',
  },
  heavy: true,
  width: 9040,
  height: 540,
  spawn: { x: 80, y: 400 },
  climb: { left: 5700, right: 6240, height: 240 },
  // The blocks drawn as cabinets; its presence also hangs the hall behind.
  catalogue: [[900, 240, 200, 200], [1900, 140, 200, 300], [4500, 300, 400, 140], [6000, 60, 240, 380], [8740, 300, 300, 240]],
  solids: [
    [-40, 0, 40, 540],
    [0, 440, 3300, 100],
    [3740, 440, 160, 100],     // 4: past the hidden stairs
    [900, 240, 200, 200],      // 1: one drawer
    [1900, 140, 200, 300],     // 2: two drawers
    [3900, 440, 2800, 100],    // 4 to 6
    [4500, 300, 400, 140],     // 5: the Clasp's ledge
    [5780, 250, 90, 16],       // 6: the tall wall
    [6000, 60, 240, 380],
    [7080, 440, 520, 100],     // 7: past the rotten boards
    [7900, 440, 700, 100],     // past the scroll bridge
    [8405, -600, 60, 940],
    [8600, 440, 140, 100],
    // The way up to the door: two drawers left standing open.
    [8600, 390, 70, 16],
    [8660, 340, 70, 16],
    [8740, 300, 300, 240],     // the door's ledge
    [9040, 0, 40, 540],
  ],
  drawers: [
    { x: 780, y: 340, w: 120, plate: 0, note: 'frog' },
    { x: 1720, y: 340, w: 90, plate: 1 }, { x: 1810, y: 240, w: 90, plate: 2 },
    { x: 4380, y: 370, w: 120, plate: 3, note: 'monster' },
    { x: 5900, y: 340, w: 100, plate: 4 }, { x: 5900, y: 150, w: 100, plate: 5, note: 'surprised' },
  ],
  switches: [[620, 432, 60, 8], [1480, 432, 60, 8], [1600, 432, 60, 8], [4220, 432, 60, 8], [5480, 432, 60, 8], [5620, 432, 60, 8], [8300, 432, 60, 8]],
  doors: [{ rect: [8420, 340, 30, 100], switchIndex: 6 }],
  blanks: [{ x: 2760, y: 280, range: [2300, 3050] }, { x: 3880, y: 220, range: [3240, 4000] }],
  hidden: [[3350, 400, 90, 14], [3480, 380, 90, 14], [3610, 400, 90, 14]], // one light shows all three
  hoppers: [{ x: 4760, floor: 300, range: [4650, 4890], hunt: [4540, 4890], clasp: true }],
  crumbles: [[6760, 440, 90, 16], [6920, 440, 90, 16]],
  chimes: [{ x: 7480, y: 270, time: 3, bridge: [7600, 440, 300, 14] }],
  rams: [{ x: 7420, floor: 440, range: [7150, 7590], over: { chime: 0, max: 8200 } }],
  memory: {
    rect: [8920, 268, 20, 24],
    text: 'You wrote a card for every book in the city, and one, in secret, for every child.',
  },
  fragments: {
    spots: [[3525, 260], [4850, 250], [5825, 215]],
    text: 'Your sister hid notes in the drawers for you to find, and you always pretended to be surprised.',
  },
  signs: [
    { x: 60, y: 300, text: 'Every drawer has its weight.' },
    { x: 1300, y: 190, text: 'Two drawers. Two orbs.' },
    { x: 2260, y: 200, text: 'A blank page. Light keeps it away.' },
    { x: 3120, y: 260, text: 'The stair shows itself to light.' },
    { x: 5200, y: 200, text: 'The tall wall.' },
    { x: 7140, y: 200, text: 'Ring, cross, and let it roll back.' },
  ],
};

// Level 14: a reading dome filling with ink. The key hangs at the very top.
const LEVEL_14 = {
  name: 'The Flooded Dome',
  dome: true,
  theme: {
    library: true,
    sky: ['#070b1c', '#223a5e', '#0d1530'], far: '#1f3355', window: '#16243c',
    stone: '#16243a', line: '#0a1220', mark: '#c9a25c',
    ground: ['#33486a', '#141e30'], moss: '#2f5a7a', mossTop: '#bcd8f0',
  },
  heavy: true,
  width: 8850,
  height: 540,
  spawn: { x: 80, y: 400 },
  climb: { left: 3540, right: 4860, height: 840 },
  flood: { x0: 3540, x1: 4800, start: 3660, from: 560, to: -440, speed: 34, sluice: 0 },
  solids: [
    [-40, 0, 40, 540],
    [0, 440, 4860, 100],
    [3540, -900, 60, 1200],    // the dome's wall, with a way in beneath
    [3680, 340, 160, 16],
    [3940, 240, 160, 16],
    [4200, 140, 160, 16],
    [4460, 40, 200, 16],
    [3960, -160, 160, 16],
    [3700, -360, 160, 16],     // only the spring reaches this
    [4200, -500, 160, 16],
    [4480, -540, 200, 16],     // the key's perch
    [4800, -460, 60, 900],     // and over this wall, the way on
    [4860, 440, 940, 100],
    [6100, 440, 2300, 100],
    [8205, -600, 60, 940],
    [8400, 440, 150, 100],
    // The way up to the door: gallery steps up out of the water.
    [8400, 370, 50, 16],
    [8480, 335, 50, 16],
    [8550, 300, 300, 240],     // the door's ledge
    [8850, 0, 40, 540],
  ],
  crumbles: [[4220, -60, 140, 16], [6400, 340, 90, 16]],
  drawers: [{ x: 3940, y: -460, w: 150, plate: 1, side: 'left' }],
  springs: [[3964, -168, 56]],
  switches: [[3360, 432, 90, 8], [3730, -368, 60, 8], [8100, 432, 60, 8]],
  heavyPlates: [0],
  doors: [{ rect: [8220, 340, 30, 100], switchIndex: 2 }],
  silverfish: [
    { x: 1000, floor: 440, range: [860, 1200] }, { x: 1080, floor: 440, range: [900, 1260] }, { x: 1180, floor: 440, range: [940, 1320] },
    { x: 2500, floor: 440, range: [2340, 2740] }, { x: 2600, floor: 440, range: [2380, 2780] }, { x: 2700, floor: 440, range: [2420, 2820] },
    { x: 7500, floor: 440, range: [7380, 7720] }, { x: 7600, floor: 440, range: [7420, 7760] },
  ],
  chimes: [{ x: 5740, y: 270, time: 3, bridge: [5800, 440, 300, 14] }],
  hidden: [[7200, 340, 90, 14]],
  presses: [{ x: 1900, w: 80, floor: 440 }, { x: 5300, w: 80, floor: 440 }, { x: 7060, w: 80, floor: 440 }],
  flames: [{ x: 6700, y: 440, h: 130, period: 2.6, on: 1.2 }],
  hoppers: [{ x: 6320, floor: 440, range: [6180, 6560], hunt: [6100, 6640] }],
  memory: {
    rect: [8730, 268, 20, 24],
    text: 'When the water came, you read aloud from the highest gallery so no one would be afraid.',
  },
  fragments: {
    spots: [[2200, 330], [4560, 0], [7245, 245]],
    text: 'Your sister asked what a dome was for, and you said: so the stories have room to rise.',
  },
  signs: [
    { x: 60, y: 300, text: 'The dome is filling.' },
    { x: 760, y: 260, text: 'Many small ones. One throw stops one.' },
    { x: 3240, y: 220, text: 'A sluice. Something heavy holds it open.' },
    { x: 3660, y: 190, text: 'Climb.' },
  ],
};

// Level 15: what the upgrade is for. Stacks, scales, shells and an old friend.
const CRACKED_15 = [[1020, 440, 100, 14], [1020, 468, 100, 10], [1020, 494, 100, 10]];
const LEVEL_15 = {
  name: 'The Sealed Archive',
  archive: true, // chained cabinets, and what comes for her book (see archive.js)
  theme: {
    library: true,
    sky: ['#160a0c', '#57222a', '#220f14'], far: '#4e222a', window: '#38181e',
    stone: '#3a1c22', line: '#200e12', mark: '#e0b060',
    ground: ['#5e343a', '#2a1418'], moss: '#70323e', mossTop: '#f0b8a0',
  },
  heavy: true,
  width: 9300,
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],
    [0, 440, 1020, 100],
    CRACKED_15[0], CRACKED_15[1], CRACKED_15[2], [1020, 526, 100, 30], // three planks deep
    [1120, 440, 4480, 100],
    [2030, 150, 120, 290],     // 1: the first scales
    [6040, 240, 200, 300],     // 4: the second, over the drop
    [6240, 440, 560, 100],     // 5: then the ink and its bookcase
    [7000, 440, 1800, 100],
    [8605, -600, 60, 940],
    [8800, 440, 200, 100],
    // The way up to the door: the grand stair.
    [8800, 405, 50, 135],
    [8850, 370, 50, 170],
    [8900, 335, 100, 205],
    [9000, 300, 300, 240],     // the door's ledge
    [9300, 0, 40, 540],
  ],
  weak: CRACKED_15,
  scales: [
    { a: [1720, 340, 110], b: [1900, 340, 110], travel: 100 },
    { a: [5700, 420, 110], b: [5870, 420, 110], travel: 100 },
  ],
  presses: [{ x: 2600, w: 80, floor: 440 }, { x: 2840, w: 80, floor: 440, offset: 1.1 }, { x: 3080, w: 80, floor: 440, offset: 2.2 }, { x: 7900, w: 90, floor: 440 }],
  inklings: [
    { x: 3560, floor: 440, range: [3420, 3720], hunt: [3300, 3820] },
    { x: 7420, floor: 440, range: [7300, 7600], hunt: [7080, 7780] },
    { x: 7640, floor: 440, range: [7520, 7760], hunt: [7080, 7780] },
  ],
  dread: [{ x: 4900, y: 320, range: [4300, 5400] }],
  ink: [[6800, 462, 200]],
  shelves: [{ x: 6764, floor: 440, height: 236 }],
  flames: [{ x: 4050, y: 440, h: 130, period: 2.6, on: 1.2 }],
  mites: [{ x: 8300, floor: 440, range: [8220, 8390], hunt: [8160, 8440], iron: true }],
  switches: [[8500, 432, 60, 8]],
  doors: [{ rect: [8620, 340, 30, 100], switchIndex: 0 }],
  memory: {
    rect: [9180, 268, 20, 24],
    text: 'The last book you sealed away was the one you were afraid to finish.',
  },
  fragments: {
    spots: [[1070, 508], [5805, 250], [7910, 330]],
    text: 'Your sister made you promise that no story of yours would end with someone alone in the dark.',
  },
  signs: [
    { x: 60, y: 300, text: 'What was sealed here is awake.' },
    { x: 860, y: 260, text: 'Three floors, one below another.' },
    { x: 1360, y: 130, text: 'Weigh one side. Ride the other.' },
    { x: 4230, y: 190, text: 'Something here will not be held for long.' },
  ],
};

// A longer road where the golden orb has a high one of its own: everything from
// `at` onward moves `by` to the right, and `add` fills the room that leaves. The
// road below is much the more dangerous; the one above runs just as far.
function lengthen(data, at, by, add) {
  const x = (v) => (v >= at ? v + by : v);
  const rect = ([a, ...rest]) => [x(a), ...rest];
  const span = (r) => r && (r[0] >= at ? r.map((v) => v + by) : r); // a creature's ground
  const thing = (o) => ({ ...o, ...('x' in o && { x: x(o.x) }), ...(o.range && { range: span(o.range) }),
    ...(o.hunt && { hunt: span(o.hunt) }), ...(o.rect && { rect: rect(o.rect) }), ...(o.bridge && { bridge: rect(o.bridge) }) });
  for (const key of ['solids', 'switches', 'hazards', 'hidden', 'crumbles', 'ice']) {
    if (data[key]) data[key] = data[key].map(rect);
  }
  for (const key of ['doors', 'flames', 'hoppers', 'mites', 'rams', 'shades', 'chimes', 'vents', 'tides', 'floats', 'fish', 'icicles', 'signs']) {
    if (data[key]) data[key] = data[key].map(thing);
  }
  data.memory = thing(data.memory);
  data.fragments = { ...data.fragments, spots: data.fragments.spots.map(rect) };
  data.width += by;
  for (const [key, list] of Object.entries(add)) data[key] = [...(data[key] || []), ...list];
}

// The Old Foundry: three pits, fire, spikes and a leaper under the high road.
// The leaper that crosses the chime's bridge is now the one beside it.
delete LEVEL_5.hoppers[1].over;
lengthen(LEVEL_5, 6220, 1200, {
  solids: [[6320, 440, 280, 100], [6700, 440, 280, 100], [7080, 440, 340, 100]],
  hidden: [6070, 6280, 6490, 6700, 6910, 7120].map((x) => [x, 250, 80, 14]),
  flames: [
    { x: 6460, y: 440, h: 140, period: 2.4, on: 1.4 },
    { x: 6940, y: 440, h: 150, period: 2.2, on: 1.2, offset: 1 },
  ],
  hazards: [[6820, 428, 48, 12]],
  hoppers: [{ x: 7180, floor: 440, range: [7100, 7260], hunt: [7080, 7280], over: { chime: 0, max: 7940 } }],
});

// The cellar under its fallen wall is a long one: a fire that never rests, a
// floor that gives way, a leaper and spikes, and only then the shrine.
lengthen(LEVEL_5, 4140, 1000, {
  solids: [[4140, 440, 1000, 100]], // the roof goes on
  flames: [{ x: 4290, y: 760, h: 190, period: 1, on: 1 }], // smother it
  crumbles: [[4460, 760, 60, 16], [4570, 760, 60, 16]],
  hoppers: [{ x: 4850, floor: 760, range: [4760, 4960], hunt: [4680, 5040] }],
  hazards: [[5060, 748, 48, 12]],
});
// Its floor, broken by the pit.
LEVEL_5.solids = LEVEL_5.solids.filter(([x, y]) => !(x === 3860 && y === 760))
  .concat([[3860, 760, 560, 100], [4660, 760, 1420, 100]]);
LEVEL_5.cellar = { ...LEVEL_5.cellar, right: 6040 };

// The Old Harbor: another tide full of pike, then a dock with spikes, fire and a mite.
lengthen(LEVEL_6, 5300, 1300, {
  solids: [[5390, 440, 70, 100], [5580, 440, 70, 100], [5770, 440, 70, 100], [5940, 440, 660, 100]],
  hidden: [5320, 5530, 5740, 5950, 6160, 6370].map((x) => [x, 250, 80, 14]),
  tides: [{ x: 5300, w: 640, low: 522, high: 424, rest: 2.2, move: 1.1 }],
  fish: [{ x: 5520, top: 350, period: 3, offset: 0.3 }, { x: 5710, top: 340, period: 2.8, offset: 1.7 }],
  hazards: [[6120, 428, 48, 12]],
  flames: [{ x: 6440, y: 440, h: 130, period: 2.6, on: 1.2 }],
  mites: [{ x: 6260, floor: 440, range: [6200, 6340], hunt: [6140, 6380] }],
});

// The Frozen Gallery: pits, spikes and a third ram on the ice.
lengthen(LEVEL_7, 6500, 1300, {
  solids: [[6600, 440, 300, 100], [7000, 440, 400, 100], [7500, 440, 300, 100]],
  ice: [[7000, 440, 400]],
  hidden: [6460, 6670, 6880, 7090, 7300, 7510].map((x) => [x, 250, 80, 14]),
  hazards: [[6730, 428, 48, 12], [7650, 428, 48, 12]],
  rams: [{ x: 7280, floor: 440, range: [7000, 7400] }],
});

// Level 16: the ink wells (see inkwells.js; the door room below moves it all
// out to 10020). Four rooms: the wells, the
// Glutton, two roads under and over, and the stair of wells to the door. Every
// gap lies over ink, so that a floating light is no stepping stone across it.
const LEVEL_16 = {
  name: 'The Ink Wells',
  inkwells: true,
  theme: {
    library: true,
    sky: ['#080d1a', '#22365c', '#0f1830'], far: '#21315a', window: '#16223f',
    stone: '#1d2947', line: '#0b1120', mark: '#d9b46a',
    ground: ['#33436c', '#151d34'], moss: '#47538c', mossTop: '#b9c6ff',
  },
  heavy: true,
  width: 9800,
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],
    [0, 440, 1100, 100],
    [1560, 200, 540, 340],   // 1: the ledge above the first wells
    [1945, -600, 60, 700],   // the wall over its door
    [2100, 440, 460, 100],
    [3400, 300, 400, 240],   // 2: the far bank
    [3665, -600, 60, 800],   // the wall over its door
    [4000, 100, 450, 24],    // the shrine's balcony
    [4000, 440, 580, 100],
    [4860, 200, 240, 24],    // 3: the high road, broken in the middle
    [5900, 200, 600, 24],
    [4840, 440, 2860, 100],  // and the low one beneath it
    [9140, 240, 660, 300],   // 4: the door's ledge
    [9800, 0, 40, 540],
  ],
  ink: [[1100, 515, 460], [2560, 515, 840], [3800, 515, 200], [4580, 515, 260], [7700, 515, 1440]],
  // Joined wells: where their lids rest, how far a weighed one goes down, and
  // each lid's left edge and width.
  wells: [
    { rest: 400, travel: 100, lids: [[1160, 110], [1370, 110]] },
    { rest: 400, travel: 100, lids: [[2700, 110], [2900, 110]] },
    { rest: 260, travel: 100, lids: [[3815, 80], [3910, 80]] },          // up to the shrine
    { rest: 400, travel: 100, lids: [[4600, 70], [4700, 70]] },
    { rest: 400, travel: 100, lids: [[7800, 90], [8000, 90], [8200, 90]] }, // three joined
    { rest: 400, travel: 100, lids: [[8700, 90], [8930, 90]] },
  ],
  gluttons: [
    { from: 2850, to: 3370, carry: 280, bell: 100 },
    { from: 4940, to: 5620, carry: 140, bell: 10 },  // over the broken road; high enough to be ridden
    { from: 8060, to: 8860, carry: 284, bell: 106 },
  ],
  blades: [
    { x: 5010, y: 224, length: 185, swing: 0.8, period: 2.2 },
    // Stop this one and the road closes. It hangs so that a carried light meets
    // it before a rider does, and a head on the road below it passes under.
    { x: 5640, y: -102, length: 250, swing: 0.2, period: 2.4 },
    { x: 6010, y: 224, length: 185, swing: 0.8, period: 2.6, offset: 0.9 },
    { x: 6340, y: 224, length: 185, swing: 0.8, period: 2 },
  ],
  switches: [[1820, 192, 60, 8], [3540, 292, 60, 8], [5640, 145, 1, 1]],
  heavyPlates: [0, 1],
  catches: { 2: 1 }, // the third is pressed only by a light that holds the second blade still
  bridge: { switchIndex: 2, left: 5100, right: 5900, y: 200 }, // it runs out while that one is pressed
  drips: [[5100, -4000, 800, 450]], // ink falling through the broken road, from far above: a light in it bears nothing
  climb: { left: 3800, right: 4460, height: 230 }, // up to the shrine
  lookout: { left: 4640, right: 6000, under: 320, rise: 70 }, // and a little up, on the upper road
  doors: [
    { rect: [1960, 100, 30, 100], switchIndex: 0 },
    { rect: [3680, 200, 30, 100], switchIndex: 1 },
  ],
  hazards: [[2420, 428, 48, 12], [5130, 428, 48, 12], [6170, 428, 48, 12], [7560, 428, 48, 12]],
  flames: [{ x: 5600, y: 440, h: 130, period: 2.6, on: 1.2 }],
  inklings: [
    { x: 700, floor: 440, range: [560, 900] },
    { x: 5330, floor: 440, range: [5250, 5420], hunt: [4900, 5450] },
    { x: 5880, floor: 440, range: [5780, 5990], hunt: [5600, 6000] },
    { x: 7120, floor: 440, range: [7040, 7200], hunt: [7020, 7260] },
  ],
  footprints: [[300, 440], [390, 440], [520, 440], [640, 440], [950, 440], [1040, 440], [1640, 200], [1730, 200],
    [2180, 440], [2270, 440], [3450, 300], [3530, 300], [4090, 440], [4180, 440], [4900, 440], [6600, 440],
    [6690, 440], [7420, 440], [9200, 240], [9290, 240], [9460, 240], [9640, 240]],
  memory: {
    rect: [9680, 208, 20, 24],
    text: 'You kept one ink dry, for the person who liked green.',
  },
  fragments: {
    spots: [[1215, 215], [5920, 415], [8245, 215]],
    text: 'Your sister dipped her finger in the green ink and drew you a crown.',
  },
  signs: [
    { x: 900, y: 300, text: 'Over the ink, a floating light bears no weight.' },
    { x: 2580, y: 220, text: 'It swallows light, and swims off with it.' },
    { x: 4440, y: 300, text: 'Two roads.' },
  ],
};

// Level 17: the map room (see maps.js). Floors of map paper fold over on their
// hinges. The corner, twice as far, the Dividers, the folding stair, and the
// hall where the great map hangs. Three rooms are left by a door in the back
// wall; under falling ink a floating light bears nothing.
const LEVEL_17 = {
  name: 'The Map Room',
  maps: true,
  theme: {
    library: true,
    sky: ['#120f0b', '#47391f', '#1c160d'], far: '#3d3220', window: '#2b2316',
    stone: '#332a1a', line: '#171208', mark: '#e0bd74',
    ground: ['#5c4b2e', '#2a2214'], moss: '#6e5c34', mossTop: '#f0dca8',
  },
  heavy: true,
  width: 9800,
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],
    [0, 440, 1080, 100],
    [1080, 520, 300, 20],      // 1: the hollow under the first floor
    [1380, 440, 20, 100],
    [1660, 440, 1750, 100],
    [3930, 440, 40, 100],      // 2: the post in the ink that the lock stands on
    [4100, -600, 50, 1140],
    [4150, 440, 570, 100],     // 3: his side, and theirs
    [5000, 440, 600, 100],
    [5600, -600, 50, 1140],
    [5650, 440, 1250, 100],
    [6900, 440, 1150, 100],    // 4: the folding stair
    [7448, 220, 54, 10],       // the niche the third floor covers
    [7620, 80, 430, 20],       // and the ledge over it all
    [8010, 80, 40, 360],
    [8850, -600, 50, 1140],
    [8900, 440, 500, 100],     // 5: the hall of the great map
    [9400, 405, 50, 135],
    [9450, 370, 50, 170],
    [9500, 335, 100, 205],
    [9600, 300, 200, 240],     // the door's ledge
    [9800, 0, 40, 540],
  ],
  ink: [[1400, 515, 260], [3410, 515, 690], [4720, 515, 280], [8050, 515, 800]],
  drips: [[1400, -4000, 260, 515], [3410, -4000, 690, 515], [6900, -4000, 1950, 515]],
  // Each floor: its hinge, how high it lies, how long it is, which side of the
  // hinge it rests on, and the seal that folds it over.
  leaves: [
    { hx: 1400, y: 440, len: 280, dir: -1, seal: 0 },
    { hx: 3410, y: 440, len: 560, dir: -1, seal: 1, cut: [3918, 3982] },
    { hx: 5000, y: 440, len: 280, dir: 1, seal: 3, cut: [4978, 5600], stays: 4720 },
    { hx: 7450, y: 350, len: 220, dir: -1, seal: 7 },
    { hx: 7740, y: 260, len: 220, dir: 1, seal: 8 },
    { hx: 7300, y: 170, len: 220, dir: -1, seal: 9 },
  ],
  switches: [
    [1000, 432, 60, 8],   // 0: the first floor's
    [2740, 432, 80, 8],   // 1: the doorstep
    [3920, 432, 60, 8],   // 2: the lock far over the ink
    [4330, 432, 60, 8],   // 3: the floor across the Dividers' way
    [4440, 432, 60, 8],   // 4, 5: the two locks of the third door
    [4590, 432, 60, 8],
    [4668, 432, 44, 8],   // 6: the map chest's
    [7070, 432, 60, 8],   // 7 to 9: the stair's
    [7976, 244, 28, 8],
    [7448, 212, 54, 8],
    [8740, 70, 20, 20],   // 10: the lamp out over the ink
  ],
  heavyPlates: [0, 2, 4, 5, 7, 9],
  weightSeals: [1],
  orbSeals: [8],
  lampSeals: [10],
  doors: [],
  drawer: { seal: 6, fragment: 1, x: 4372, y: 326 },
  passages: [
    { x: 2780, y: 440, seals: [2], to: { x: 4215, y: 440 } },
    { x: 4280, y: 440, seals: [4, 5], to: { x: 5720, y: 440 } },
    { x: 7830, y: 80, seals: [10], to: { x: 8970, y: 440 } },
  ],
  dividers: [{ x: 5380, floor: 440, range: [4380, 5560] }],
  compassPlates: [4, 5, 6], // the seals the Dividers can be led to
  lesson: { x: 5380, from: 5520, floor: 440, drawer: [5288, 356], girl: 5180, room: [4150, 4720], right: 5600 },
  gluttons: [{ from: 8150, to: 8750, carry: 80, bell: 18 }],
  blades: [{ x: 6280, y: 224, length: 185, swing: 0.8, period: 2.2 }],
  hazards: [[2160, 428, 48, 12], [6120, 428, 48, 12]],
  flames: [{ x: 2460, y: 440, h: 130, period: 2.6, on: 1.2 }, { x: 6660, y: 440, h: 130, period: 2.4, on: 1.2 }],
  inklings: [
    { x: 1900, floor: 440, range: [1760, 2080] },
    { x: 2330, floor: 440, range: [2250, 2420], hunt: [2200, 2440] },
    { x: 5990, floor: 440, range: [5900, 6070], hunt: [5840, 6100] },
    { x: 6480, floor: 440, range: [6380, 6600], hunt: [6180, 6630] },
  ],
  climb: { left: 6950, right: 8100, height: 230 }, // up the stair, where a long fall breaks him
  cellar: { left: 1080, right: 1380, floor: 520, bottom: 600 },
  sketches: [[760, 250], [1760, 240], [3050, 300], [4990, 290], [6350, 260], [6800, 300], [9000, 330]],
  memory: {
    rect: [9680, 268, 20, 24],
    text: 'She drew herself on every map, so you would find her.',
  },
  fragments: {
    spots: [[1150, 500], [4372, 346], [7740, 186]],
    text: 'You showed her the way home on a map, and she drew a lamp in its window.',
  },
  signs: [
    { x: 1240, y: 250, text: 'Where ink rains, your light bears no weight.' },
    { x: 2790, y: 260, text: 'This step wants weight, not light.' },
    { x: 4330, y: 190, text: 'Lead it to a marked plate with a light that hangs.' },
  ],
};

// Level 18: the printing hall (see printing.js). A type bed and a press: the
// Ember Orb lifts the blocks and pulls the press, and the print comes out on
// the paper backwards. A first proof, two pulls, the Corrector, the long road
// with its paper guillotine, the great press, and the lift to the paper loft.
// Ink drips almost everywhere, so that a hung light is no stair.
const LEVEL_18 = {
  name: 'The Printing Hall',
  theme: {
    library: true,
    sky: ['#130f12', '#3f3128', '#181214'], far: '#382c26', window: '#251c18',
    stone: '#2f2420', line: '#140e0c', mark: '#d9b46a',
    ground: ['#5a4536', '#271d17'], moss: '#6a5040', mossTop: '#e8d6ae',
  },
  heavy: true,
  width: 8200,
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],
    [0, 440, 3990, 100],       // 1 to 3: the proof, the two pulls, the Corrector
    [450, 80, 90, 16],         // the drying line
    [990, 80, 174, 16],        // each room's paper loft, and the wall under it
    [1164, 80, 40, 460],
    [2104, 80, 200, 16],
    [2304, 80, 40, 460],
    [3518, 80, 200, 16],
    [3718, 80, 40, 460],
    [3852, 200, 136, 24],      // the long road: the landing before the guillotine,
    [4500, 200, 780, 24],      // the high way beyond the paper bridge,
    [4060, 440, 760, 100],     // and the low one under both
    [4930, 440, 2670, 100],    // 4: the great press, and the hall after it
    [5870, 260, 230, 16],      // its upper floor
    [6528, 80, 130, 16],
    [6658, 80, 40, 460],
    [7600, 200, 600, 340],     // the door's ledge, on the paper loft
    [8200, 0, 40, 540],
  ],
  doors: [],
  ink: [[3990, 515, 70], [4820, 515, 110]],
  drips: [[60, -4000, 1100, 440], [1380, -4000, 920, 440], [2470, -4000, 1244, 440], [4040, -4000, 1410, 450], [5500, -4000, 1154, 440], [6880, -4000, 716, 440]],
  printing: {
    // Each room's type bed: its keys as [x, block], where each block prints,
    // its press seals, and where the Corrector lives and hunts.
    rooms: [
      { keys: [[200, 'c'], [290, 'b'], [380, 'a']], cols: { a: 640, b: 760, c: 880 }, press: [[110, 440]], right: 1204 },
      { keys: [[1500, 'b'], [1600, 'a']], cols: { a: 1890, b: 2020 }, press: [[1690, 440]], right: 2344 },
      { keys: [[2550, 'cap'], [2630, 'c'], [2710, 'b'], [2790, 'a'], [2870, 'box']], cols: { a: 3170, b: 3290, c: 3410 },
        box: 3050, cap: 3480, press: [[2480, 440]], home: 3650, ground: [3500, 3700], right: 3758 },
      { keys: [[4440, 'q'], [4530, 'p']], cols: { p: 4150, q: 4250 }, press: [[4630, 440]], right: 4420 },
      { keys: [[5560, 'c'], [5650, 'b'], [5740, 'a'], [5960, 'cap', 260, true]], cols: { a: 6160, b: 6280, c: 6400 },
        cap: 6470, press: [[5820, 440], [6050, 260]], home: 6600, ground: [6520, 6650], right: 6698 },
    ],
    hidden: { room: 2, fragment: 1 }, // behind the black box
    lesson: { key: 'c', from: 150, to: 700, right: 1204, say: 760 },
    // A paper lift behind each loft, so that no room is ever closed behind him.
    lifts: [
      { x: 1204, w: 80, high: 80 }, { x: 2344, w: 80, high: 80 }, { x: 3758, w: 80, high: 80 },
      { x: 6698, w: 80, high: 80 }, { x: 7500, w: 100, high: 200, pan: true },
    ],
    cutter: { x: 3988, y: 200, to: 4500, top: 60 },
    sheet: 7160, // the great press's last one
    hung: [[420, 130], [800, 60], [1420, 110], [1760, 70], [2260, 150], [2900, 60], [3600, 150], [3930, 60],
      [4700, 260], [5100, 290], [5400, 110], [5830, 60]],
  },
  blades: [{ x: 4740, y: 224, length: 185, swing: 0.8, period: 2.4 }, { x: 5180, y: 224, length: 185, swing: 0.8, period: 2.1, offset: 0.9 }],
  hazards: [[4340, 428, 48, 12], [5020, 428, 48, 12], [4700, 188, 48, 12]],
  flames: [{ x: 5340, y: 440, h: 130, period: 2.5, on: 1.2 }],
  inklings: [
    { x: 5110, floor: 440, range: [5090, 5170], hunt: [5080, 5230] },
    { x: 4960, floor: 200, range: [4900, 5060], hunt: [4840, 5200] },
  ],
  fragments: {
    spots: [[495, 52], [3050, 150], [4250, 130]],
    text: 'Her first letter came out backwards, and you kept it all the same.',
  },
  memory: {
    rect: [8080, 168, 20, 24],
    text: 'You set her name in type and let her ink it.',
  },
  signs: [
    { x: 300, y: 190, text: 'Where ink rains, your light bears no weight.' },
    { x: 1700, y: 200, text: 'The paper changes only when the press falls.' },
    { x: 2640, y: 200, text: 'It strikes out whatever was inked last.' },
    { x: 3830, y: 130, text: 'A light that cannot break could hold the blade.' },
    { x: 5740, y: 190, text: 'No ember reaches this one. A foot can.' },
    { x: 7360, y: 300, text: 'Weigh the pan, and the paper goes up.' },
  ],
};
// Every key and press seal is a seal: an Ember Orb thrown near one goes to it.
LEVEL_18.switches = [];
for (const room of LEVEL_18.printing.rooms) {
  const seal = (x, y, w) => LEVEL_18.switches.push([x - w / 2, y - 8, w, 8]) - 1;
  room.keys = room.keys.map(([x, id, y = 440, tread = false]) => ({ x, y, id, tread, seal: seal(x, y, 44) }));
  room.press = room.press.map(([x, y]) => ({ x, y, seal: seal(x, y, 48) }));
}
LEVEL_18.printing.pan = LEVEL_18.switches.push([7390, 432, 60, 8]) - 1;

// Level 19: the children's wing (see nursery.js). A Shade named here is a child
// again, walks home to its own bench, and leaves floor where it walked.
const LEVEL_19 = {
  name: 'The Children\u2019s Wing',
  theme: {
    library: true,
    sky: ['#14101e', '#3a2c4a', '#1c1424'], far: '#33283e', window: '#241a30',
    stone: '#332a3a', line: '#171020', mark: '#e8c98a',
    ground: ['#55435c', '#221a28'], moss: '#6e5a74', mossTop: '#f0d8b0',
  },
  heavy: true,
  width: 10160,
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],
    [0, 440, 1300, 100],       // 1: Shades as they always were, and the shrine
    [1640, 440, 680, 100],     // where her own walk comes down
    [2900, 300, 300, 240],     // 2: one child, one gap
    [3200, 440, 1160, 100],    // toys, and a Jack on the road
    [4670, 170, 60, 430],      // 3: the post between two ways home
    [5060, 100, 400, 16],
    [5440, 440, 560, 100],     // the nap room
    [6000, 520, 300, 20],      // the hollow under the floor that folds
    [6300, 440, 20, 100],
    [6580, 440, 320, 100],
    [7100, 240, 200, 340],     // up by the wells
    [7300, 440, 1340, 100],    // the high bench, and 4: the last room
    [7640, 200, 80, 16],
    [8560, 220, 80, 320],      // the tower the spring reaches
    [8940, 300, 60, 300],
    [9240, 220, 60, 380],
    [9620, 80, 160, 16],
    [9080, -600, 40, 825],     // stone hanging in the way of any long walk
    [9400, -600, 40, 680],
    [9780, 200, 380, 340],     // the door's ledge
    [10160, 0, 40, 540],
  ],
  ink: [[1300, 515, 340], [2320, 515, 580], [4360, 515, 1080], [6320, 515, 260], [6900, 515, 200], [8640, 515, 1140]],
  // Falling ink: a light hung in it still names, but is no step to climb by.
  drips: [[1180, -4000, 520, 450], [1860, -4000, 1340, 445], [4330, -4000, 1130, 445], [6880, -4000, 230, 440], [7440, -4000, 340, 440], [7960, -4000, 1820, 445]],
  shades: [
    { x: 460, y: 360, range: [150, 900] },
    { x: 760, y: 330, range: [150, 900] },
    { x: 2600, y: 400, range: [1860, 3200] },
    { x: 4520, y: 300, range: [4080, 5460] },
    { x: 5000, y: 300, range: [4300, 5460] },
    { x: 7560, y: 420, range: [7120, 7880] },
    { x: 8668, y: 300, range: [8900, 9780] },
    { x: 9200, y: 430, range: [8840, 9780] },
    { x: 9460, y: 420, range: [9100, 9780] },
  ],
  // Each room: where it is, its lamp, the ledge that is its far side, its bell,
  // and the children with their benches. `say` is where she would name each one.
  nursery: {
    rooms: [
      { from: 1860, to: 3200, start: [1790, 440], goal: [2900, 300, 300], bell: [1830, 330], kids: [
        { shade: 2, bench: [2904, 300], peg: 'star', say: [2443, 423] }] },
      { from: 4240, to: 5460, start: [4250, 440], goal: [5060, 100, 400], bell: [4300, 330], kids: [
        { shade: 3, bench: [4674, 170], peg: 'flower', say: [4192, 440] },
        { shade: 4, bench: [5064, 100], peg: 'horse', say: [4825, 265] }] },
      { from: 7310, to: 7900, start: [7320, 440], goal: [7640, 200, 80], bell: [7460, 330], kids: [
        { shade: 5, bench: [7644, 200], peg: 'moon', say: [7332, 440] }] },
      { from: 7900, to: 9780, start: [7960, 440], goal: [9620, 80, 160], bell: [8040, 330], kids: [
        { shade: 6, bench: [8944, 300], peg: 'leaf', say: [8668, 318] },
        { shade: 7, bench: [9244, 220], peg: 'horse', say: [9040, 345] },
        { shade: 8, bench: [9624, 80], peg: 'star', say: [9320, 277] }] },
    ],
    demo: { x1: 1270, x2: 1670, y: 440, from: 1130 },
    jacks: [{ x: 3520, y: 440 }, { x: 8160, y: 440 }],
    springs: [{ x: 8460, y: 440 }],
    lids: [1, 2], // the seals that are a Jack's lid
    dark: [9940, 200],
    toys: [[240, 440, 'blocks'], [640, 440, 'horse'], [2050, 440, 'cot'], [3760, 440, 'blocks'], [4060, 440, 'horse'],
      [5760, 440, 'cot'], [6080, 520, 'cot'], [6210, 520, 'cot'], [6720, 440, 'blocks'], [7420, 440, 'cot'], [10080, 200, 'cot']],
  },
  switches: [
    [5920, 432, 60, 8],   // 0: the folding floor's
    [3498, 402, 44, 8],   // 1, 2: on the Jacks' lids
    [8138, 402, 44, 8],
  ],
  heavyPlates: [0],
  doors: [],
  leaves: [{ hx: 6320, y: 440, len: 280, dir: -1, seal: 0 }],
  wells: [{ rest: 440, travel: 100, lids: [[6900, 80], [7000, 80]] }],
  cellar: { left: 6000, right: 6300, floor: 520, bottom: 600 },
  inklings: [
    { x: 3900, floor: 440, range: [3820, 4040], hunt: [3760, 4080] },
    { x: 5720, floor: 440, range: [5660, 5860] },
    { x: 6720, floor: 440, range: [6620, 6860] },
  ],
  fragments: {
    spots: [[3640, 420], [7690, 170], [6080, 495]],
    text: 'Their drawings still hang where you pinned them, too high for the water.',
  },
  memory: {
    rect: [10040, 168, 20, 24],
    text: 'You knew every child\u2019s name. One will not come to you.',
  },
  signs: [
    { x: 300, y: 190, text: 'Where ink rains, your light bears no weight.' },
    { x: 2200, y: 180, text: 'Name them where the way home should begin.' },
    { x: 3360, y: 230, text: 'Weight keeps its lid down.' },
    { x: 4460, y: 130, text: 'One way home can start on another.' },
    { x: 8120, y: 150, text: 'No way home goes through stone.' },
  ],
};

// Level 20: the Great Lamp (see lamp.js), the first level that goes straight up.
// Five floors, 380 apart: the wells and a paper floor; type, press and a
// Glutton; the children and the Jacks; a Divider and a blade; and the lamp.
const TOWER = [440, 60, -320, -700, -1080];
const LEVEL_20 = {
  name: 'The Great Lamp',
  theme: {
    library: true,
    sky: ['#0f1020', '#3a2c3c', '#171022'], far: '#36293a', window: '#221a2c',
    stone: '#3a2c30', line: '#181014', mark: '#f0cf8a',
    ground: ['#63503f', '#2a1e1c'], moss: '#7a6244', mossTop: '#f4dca8',
  },
  heavy: true,
  width: 2100,
  height: 540,
  spawn: { x: 60, y: 400 },
  storeys: TOWER,
  climb: { left: -40, right: 2400, height: 1260 }, // how high its stone is painted
  deadlyFalls: true,
  solids: [
    [-40, -1800, 40, 2340],
    [2100, -1800, 40, 2340],
    [160, -1700, 40, 1030], [160, -620, 40, 960], // the tower's left wall, over the way in, with a window
    // The right wall, with a window out to each fragment. The lowest one is a
    // plain jump from a raised lid.
    [1800, 240, 40, 200], [1800, 60, 40, 110],
    [1800, -310, 40, 370],
    [1800, -1080, 60, 700],
    [1800, 240, 140, 16], [1800, -310, 140, 16], [100, -620, 100, 16], // the three windows' balconies
    // 1: the wells and the paper floor
    [0, 440, 600, 100], [680, 440, 40, 100], [800, 440, 760, 100], [1640, 440, 60, 100], [1780, 440, 320, 100],
    [700, 240, 90, 16],
    // 2: type and press
    [200, 60, 520, 24], [1340, 60, 460, 24],
    // 3: children and Jacks
    [420, -320, 1240, 24],
    [1000, -540, 60, 220], [1300, -460, 60, 140],
    [1640, -680, 160, 16],
    [1500, -676, 40, 14],      // stone hanging under the gallery's end, clear of a good way beneath
    // 4: the Divider and the blade
    [200, -700, 1340, 24],
    [940, -790, 60, 90],
    [200, -970, 200, 16],
    // The lamp's own gallery, and the door's above it
    [470, -1080, 1630, 24],
    [1440, -1260, 660, 16],
  ],
  doors: [],
  ink: [],
  // Ink rains all the way up, so that a hung light is no stair past any room.
  drips: [[200, -1700, 1600, 430]],
  wells: [
    { rest: 440, travel: 100, lids: [[600, 80], [720, 80]] },
    { rest: 440, travel: 100, lids: [[1560, 80], [1700, 80]] },
  ],
  gluttons: [{ from: 400, to: 1560, carry: -90, bell: -280 }],
  // Its fourth block, the diamond, prints far off by the other wall: the step
  // from the Glutton's light up to the next floor.
  printing: {
    rooms: [{ floor: 60, keys: [[1610, 'd', 60], [1660, 'a', 60], [1712, 'b', 60], [1764, 'c', 60]],
      cols: { a: 1480, b: 1590, c: 1740, d: 280 }, sheets: [[1420, 1800], [220, 340]], press: [[1390, 60]], right: 1800 }],
    lifts: [],
    hung: [],
  },
  nursery: {
    rooms: [
      { from: 420, to: 1860, start: [480, -320], goal: [1640, -680, 160], bell: [470, -430], kids: [
        // Up here each child knows its way: light it anywhere and it is laid.
        { shade: 0, bench: [1304, -460], peg: 'star', say: [1128, -442], from: [1128, -442] },
        { shade: 1, bench: [1662, -680], peg: 'moon', say: [1285, -437], from: [1360, -460], to: [1640, -680] },
        { shade: 2, bench: [180, -620], peg: 'leaf', say: [872, -560], left: true, from: [872, -542] }] },
    ],
    jacks: [{ x: 700, y: -320 }],
    springs: [{ x: 900, y: -320 }],
    lids: [3],
  },
  shades: [
    { x: 1128, y: -460, range: [1080, 1860], band: [-700, -300] },
    { x: 1600, y: -340, range: [1160, 1860], band: [-700, -300] },
    // The third never stirs from its high perch, well off the road: its way
    // home leads out through the window in the left wall.
    { x: 872, y: -560, range: [872, 872] },
  ],
  leaves: [
    { hx: 1120, y: 170, len: 208, dir: -1, seal: 0, post: false },
    { hx: 700, y: -880, len: 200, dir: 1, seal: 1, post: false },
  ],
  dividers: [{ x: 1300, floor: -700, range: [260, 1480] }],
  blades: [{ x: 370, y: -1056, length: 120, swing: 0.9, period: 2.6 }],
  switches: [
    [720, 532, 80, 8],     // 0: under the middle well
    [1090, -708, 60, 8],   // 1: the fourth floor's plate
    [800, -1088, 50, 8],   // 2: the shutters of the great lamp
    [678, -358, 44, 8],    // 3: on the Jack's lid
  ],
  heavyPlates: [0, 1, 2],
  // The wick, and the stair of light it lets down to the door.
  lamp: { x: 1100, wick: { x: 1100, y: -1230 }, shutters: 2, stairs: [[1240, -1140, 60, 16], [1340, -1200, 60, 16]],
    sheet: 900, ink: [[1060, -320, 240], [1360, -320, 300]] },
  fragments: {
    // The second hangs in open air above the third printed ledge: the hero jumps
    // to it from there, and Gathering Light fetches it from the second pillar up.
    spots: [[1862, 96], [1730, -380], [118, -724]],
    text: 'She kept the last letter back, so that you would have to ask.',
  },
  memory: {
    rect: [2000, -1292, 20, 24],
    text: 'Iri. You say it, and the whole library hears.',
  },
  signs: [
    { x: 300, y: 190, text: 'Where ink rains, your light bears no weight.' },
    { x: 1620, y: 300, text: 'A lid bears what is set on it.' },
    { x: 640, y: -1200, text: 'His own light for the wick. Weight for the shutters.' },
  ],
};
// Its keys and press are seals, as in the Printing Hall.
for (const room of LEVEL_20.printing.rooms) {
  const seal = (x, y, w) => LEVEL_20.switches.push([x - w / 2, y - 8, w, 8]) - 1;
  room.keys = room.keys.map(([x, id, y = 440, tread = false]) => ({ x, y, id, tread, seal: seal(x, y, 44) }));
  room.press = room.press.map(([x, y]) => ({ x, y, seal: seal(x, y, 48) }));
}

// Where the lamps stand: about two screens apart, so that one is never in sight
// of the next, and none by an exit door, which saves by itself. A plain number
// is a lamp on the road; a pair is one up high.
[
  [LEVEL_1, [2100, 3990]],
  [LEVEL_2, [1600, 3660]],
  [LEVEL_3, [1880, 3680]],
  [LEVEL_4, [1680, 3465]],
  [LEVEL_5, [1830, [3990, 760], 6080]],
  [LEVEL_6, [[2500, 300], 4240, 6540]],
  [LEVEL_7, [2160, 4650, 6660]],
  [LEVEL_8, [2040, 4020, 6030]],
  [LEVEL_9, [1900, 4064, 5720]],
  [LEVEL_10, [2780, 5100]],
  [LEVEL_11, [2100, 4100, 5850]],
  [LEVEL_12, [2400, 4960, 5920]], // the third stands before the Inkling: past it, nothing is saved
  [LEVEL_13, [2200, 3150, 6460]], // the second stands before the hidden stair, not past it
  [LEVEL_14, [1600, 3300, 4960, 6900]],
  [LEVEL_15, [2260, 3920, 6600]], // the second stands before the flame, not past it
  [LEVEL_16, [2300, 4480, 6900]], // none along the two roads
  [LEVEL_17, [2590, 4152, 5660, 6820, 8905]], // one at each room's door
  [LEVEL_18, [1340, 2430, 3860, 5480, 6840]], // each room's door, and none along the road
  [LEVEL_19, [1760, 4240, 5560, 7960]],
  [LEVEL_20, [[1342, 60], [440, -320], [1470, -700], [520, -1080]]], // one where he comes in to each floor
].forEach(([data, lamps]) => {
  data.checkpoints = lamps.map((at) => (Array.isArray(at) ? { x: at[0], y: at[1] } : { x: at, y: 440 }));
});

const LEVELS = [LEVEL_1, LEVEL_2, LEVEL_3, LEVEL_4, LEVEL_5, LEVEL_6, LEVEL_7, LEVEL_8, LEVEL_9, LEVEL_10, LEVEL_11, LEVEL_12, LEVEL_13, LEVEL_14, LEVEL_15, LEVEL_16, LEVEL_17, LEVEL_18, LEVEL_19, LEVEL_20];

// Levels come in chapters of ten, each with a numeral and, once written, a name.
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const CHAPTER_NAMES = ['The Waking Road', 'The Drowned Library'];

// Checkpoints stand well apart, a screen or so at the least, and are kept in the
// order they are met: the last one greets a hero who walks back into a level.
// A tower's are met from the bottom up, and stay as listed.
for (const data of LEVELS) if (!data.storeys) data.checkpoints.sort((a, b) => a.x - b.x);

// Room at every far end for the great door (see gate.js): the last ledge runs
// on and the right wall moves out.
const GATE_ROOM = 220;
for (const data of LEVELS) {
  const end = data.width;
  data.width += GATE_ROOM;
  data.solids = data.solids.map((rect, _, __, [x, y, w, h] = rect) =>
    x === end ? [x + GATE_ROOM, y, w, h] : x + w === end ? [x, y, w + GATE_ROOM, h] : rect); // `weak` names these same ones
}

// The level being played. loadLevel fills it with a fresh copy.
const level = {};
// data is given only for a room that is not one of the numbered levels.
function loadLevel(index, data = LEVELS[index]) {
  // Emptied first, so nothing of the level played before is ever left lying in this one.
  for (const key in level) delete level[key];
  Object.assign(level, { theme: {}, hazards: [], mites: [], shades: [], moths: [], chimes: [], vents: [], magpies: [], flames: [], crumbles: [], hoppers: [], movers: [], blades: [], spiders: [], tides: [], floats: [], fish: [], ice: [], icicles: [], rams: [], crystals: [], lurkers: [], springs: [], presses: [], drawers: [], catalogue: null, dome: null, archive: false, thread: false, inkwells: false, wells: [], gluttons: [], catches: {}, bridge: null, drips: [], footprints: [], maps: false, leaves: [], dividers: [], passages: [], printing: null, nursery: null, weightSeals: [], orbSeals: [], drawer: null, sketches: [], scales: [], flood: null, blanks: [], silverfish: [], dread: [], chase: null, dark: false, hiddenLamps: false, hidden: [], stillSeals: [], heavy: false, heavyPlates: [], weak: [], ink: [], inklings: [], shelves: [], pages: [], lampSeals: [], books: [], lostLight: null, testRoom: false, fragments: null, climb: null, lookout: null, cellar: null, deadlyFalls: false, storeys: null, lamp: null, relic: false }, data,
    { index, solids: [...data.solids] }); // doors add to solids, so copy it
}
loadLevel(0);

// How far down a fall can go here before it is a pit's: a cellar lies deeper.
function pitDepth(x) {
  const c = level.cellar;
  return c && x > c.left && x < c.right ? c.bottom : level.height;
}
