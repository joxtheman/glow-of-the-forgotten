// The Drowned Library's own set pieces, and the air of the place.
// level.shelves: tall bookcases that the Heavy Orb knocks over into bridges.
// level.pages: [x, y, width] leaves afloat that sink underfoot, unless the
//   light of a resting orb dries them.
// level.lampSeals: switches that are reading lamps: once lit, lit for good.
// level.books: shelves overhead that drop a book in their turn.
const SHELF_W = 36, SHELF_FALL = 0.7;
const PAGE_HOLDS = 0.2;  // seconds a wet page bears the hero
const PAGE_BACK = 2;     // and how long it stays under
const BOOK_WARN = 0.7, BOOK_W = 34, BOOK_H = 22, BOOK_GRAVITY = 1300;

const library = {
  shelves: [],
  pages: [],
  books: [],
  lit: [], // reading lamps already burning

  load() {
    this.shelves = level.shelves.map((s) => {
      const stands = [s.x, s.floor - s.height, SHELF_W, s.height];
      level.solids.push(stands);
      return { ...s, stands, lies: [s.x, s.floor, s.height, 14], at: null, down: false };
    });
    this.pages = level.pages.map(([x, y, w]) => {
      const rect = [x, y, w, 10];
      level.solids.push(rect);
      return { rect, stood: 0, sunk: 0, dry: false };
    });
    this.books = level.books.map((b) => ({ ...b, y: b.top, shaking: false, falling: false }));
    this.lit = [];
  },

  // After a death: whatever lies beyond the checkpoint is as it was.
  reset() {
    const safe = player.checkpoint?.x ?? 0;
    for (const s of this.shelves) {
      if (s.x < safe) continue;
      s.at = null;
      s.down = false;
      setSolid(s.lies, false);
      setSolid(s.stands, true);
    }
    for (const p of this.pages) {
      p.stood = p.sunk = 0;
      setSolid(p.rect, true);
    }
  },

  update(dt) {
    for (const s of this.shelves) {
      if (s.down) continue;
      if (s.at === null) {
        const [x, y, w, h] = s.stands, r = heavy.r + 3;
        if (heavy.state !== 'flying' || heavy.x + r < x || heavy.x - r > x + w || heavy.y + r < y || heavy.y - r > y + h) continue;
        s.at = clock;
        heavy.vx = -60;
        sound.play('topple');
      } else if (clock - s.at >= SHELF_FALL) {
        s.down = true;
        setSolid(s.stands, false);
        setSolid(s.lies, true);
        debris.burst(s.x + SHELF_W, s.floor - 8, s.height - SHELF_W, 8);
        sound.play('slam');
      }
    }

    for (const p of this.pages) {
      const [x, y, w] = p.rect;
      p.dry = orb.state === 'resting' && lightReaches(p.rect);
      if (p.sunk) {
        if (clock - p.sunk > PAGE_BACK && !playerOverlaps(p.rect)) {
          p.sunk = p.stood = 0;
          setSolid(p.rect, true);
        }
        continue;
      }
      const under = !player.dead && player.grounded && Math.abs(player.y + player.h - y) < 1 && player.x < x + w && player.x + player.w > x;
      p.stood = under && !p.dry ? p.stood + dt : 0;
      if (p.stood > PAGE_HOLDS) {
        p.sunk = clock;
        setSolid(p.rect, false);
        sound.play('page');
      }
    }

    for (const b of this.books) {
      const t = (clock + b.phase) % b.every;
      const fall = t - BOOK_WARN;
      b.shaking = fall < 0;
      const y = fall < 0 ? b.top : b.top + (BOOK_GRAVITY * fall * fall) / 2;
      const was = b.falling;
      b.falling = fall >= 0 && y < b.floor - BOOK_H;
      b.y = Math.min(y, b.floor - BOOK_H);
      if (was && !b.falling && Math.abs(b.x - player.x) < 500) sound.play('page');
      if (b.falling && !player.dead && playerOverlaps([b.x - BOOK_W / 2, b.y, BOOK_W, BOOK_H])) player.hurt();
    }
  },

  lampLit(i, touched) {
    if (touched && !this.lit.includes(i)) {
      this.lit.push(i);
      sound.play('kindle');
    }
    return this.lit.includes(i);
  },

  draw(c, time) {
    for (const s of this.shelves) this.drawShelf(c, s);
    for (const p of this.pages) this.drawPage(c, p, time);
    level.lampSeals.forEach((i) => this.drawLamp(c, objects.switches[i], time));
    for (const b of this.books) this.drawBook(c, b, time);
  },

  drawShelf(c, s) {
    c.save();
    // It turns about its foot on the far side, and lies where it lands.
    if (s.down) {
      c.translate(s.x, s.floor + 14);
      c.rotate(Math.PI / 2);
      c.translate(0, -s.height);
      this.drawCase(c, 0, 0, 14, s.height, false);
    } else {
      const k = s.at === null ? 0 : Math.min(1, (clock - s.at) / SHELF_FALL);
      c.translate(s.x + SHELF_W, s.floor);
      c.rotate((Math.PI / 2) * k * k);
      this.drawCase(c, -SHELF_W, -s.height, SHELF_W, s.height, true);
    }
    c.restore();
  },

  drawCase(c, x, y, w, h, books) {
    c.fillStyle = '#4a3524';
    c.fillRect(x, y, w, h);
    c.strokeStyle = '#1b120c';
    c.lineWidth = 2.5;
    c.strokeRect(x + 1, y + 1, w - 2, h - 2);
    const colours = ['#7a2f3c', '#2f6a66', '#8a6a2e', '#3c4a7a'];
    for (let at = y + 6; at + 24 < y + h; at += 30) {
      if (books) {
        for (let n = 0; n < 4; n++) {
          const tall = 17 + ((n * 7 + at) % 6);
          c.fillStyle = colours[(n + Math.round(at / 30)) % colours.length];
          c.fillRect(x + 4 + n * 7, at + 23 - tall, 6, tall);
        }
      }
      c.fillStyle = '#d9a95a';
      c.fillRect(x + 2, at + 23, w - 4, 3);
    }
  },

  drawPage(c, p, time) {
    const [x, y, w] = p.rect;
    const k = p.sunk ? Math.min(1, (clock - p.sunk) / 0.5) : 0;
    if (k === 1) return;
    const bob = Math.sin(time * 2 + x) * 1.5 + k * 24;
    c.globalAlpha = 1 - k;
    if (p.dry) {
      c.shadowColor = '#ffd97a';
      c.shadowBlur = 16;
    }
    c.fillStyle = p.dry ? '#f4e2b4' : '#8fa6a2';
    c.strokeStyle = '#1b2a2c';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x - 3, y + bob);
    c.lineTo(x + w + 3, y + bob);
    c.quadraticCurveTo(x + w - 4, y + 12 + bob, x + w / 2, y + 9 + bob);
    c.quadraticCurveTo(x + 4, y + 12 + bob, x - 3, y + bob);
    c.fill();
    c.shadowBlur = 0;
    c.stroke();
    c.strokeStyle = 'rgba(40, 50, 60, 0.55)'; // the writing on it
    c.lineWidth = 1;
    c.beginPath();
    for (let row = 3; row <= 6; row += 3) {
      c.moveTo(x + 8, y + row + bob);
      c.lineTo(x + w - 10, y + row + bob);
    }
    c.stroke();
    c.globalAlpha = 1;
  },

  drawLamp(c, s, time) {
    if (!s) return;
    const [x, y, w] = s.rect, mid = x + w / 2;
    const on = s.pressed;
    c.strokeStyle = '#b08a48';
    c.lineWidth = 4;
    c.beginPath(); // a brass arm reaching down from the dark
    c.moveTo(mid, y - 400);
    c.lineTo(mid, y - 34);
    c.stroke();
    if (on) {
      const glow = c.createRadialGradient(mid, y - 12, 4, mid, y - 12, 90 + Math.sin(time * 3) * 4);
      glow.addColorStop(0, 'rgba(255, 214, 130, 0.55)');
      glow.addColorStop(1, 'rgba(255, 214, 130, 0)');
      c.fillStyle = glow;
      c.fillRect(mid - 100, y - 110, 200, 200);
    }
    c.fillStyle = on ? '#3f8a72' : '#24453e'; // the green reading shade
    c.strokeStyle = '#d9a95a';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(mid - 30, y - 16);
    c.quadraticCurveTo(mid, y - 48, mid + 30, y - 16);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = on ? '#fff2c4' : '#141c22';
    c.beginPath();
    c.arc(mid, y - 12, 6, 0, Math.PI * 2);
    c.fill();
  },

  drawBook(c, b, time) {
    c.fillStyle = '#4a3524'; // the shelf it waits on
    c.fillRect(b.x - 30, b.top + BOOK_H, 60, 6);
    const tilt = b.shaking ? Math.sin(time * 45) * 0.12 : b.falling ? (b.y - b.top) / 70 : 0;
    c.save();
    c.translate(b.x, b.y + BOOK_H / 2);
    c.rotate(tilt);
    c.fillStyle = '#8a2f3c';
    c.strokeStyle = '#2a0f18';
    c.lineWidth = 2;
    c.fillRect(-BOOK_W / 2, -BOOK_H / 2, BOOK_W, BOOK_H);
    c.strokeRect(-BOOK_W / 2, -BOOK_H / 2, BOOK_W, BOOK_H);
    c.fillStyle = '#e8dcb8';
    c.fillRect(-BOOK_W / 2 + 4, BOOK_H / 2 - 6, BOOK_W - 6, 4);
    c.fillStyle = '#d9a95a';
    c.fillRect(-BOOK_W / 2 + 6, -BOOK_H / 2 + 3, 4, BOOK_H - 10);
    c.restore();
  },

  // Loose leaves and slow shafts of water light, between scenery and hero.
  air(c, camera, time) {
    if (!level.theme.library) return;
    for (let i = 0; i < 4; i++) {
      const x = ((i * 290 - camera * 0.25 + Math.sin(time * 0.2 + i) * 60) % 1200 + 1200) % 1200 - 120;
      const beam = c.createLinearGradient(0, 0, 0, 480);
      beam.addColorStop(0, `rgba(120, 220, 200, ${0.09 + Math.sin(time * 0.6 + i * 2) * 0.03})`);
      beam.addColorStop(1, 'rgba(120, 220, 200, 0)');
      c.fillStyle = beam;
      c.beginPath();
      c.moveTo(x, view.top);
      c.lineTo(x + 60, view.top);
      c.lineTo(x - 40, 480);
      c.lineTo(x - 150, 480);
      c.fill();
    }
    for (let i = 0; i < 16; i++) {
      const wide = view.width + 100;
      const x = ((i * 173 - camera * 0.6 + time * (6 + (i % 4) * 3)) % wide + wide) % wide - 50;
      const y = 520 - ((time * (9 + (i % 5) * 3) + i * 97) % 560);
      c.save();
      c.translate(x, y);
      c.rotate(Math.sin(time * 0.7 + i) * 0.9);
      c.fillStyle = 'rgba(214, 224, 200, 0.22)';
      c.fillRect(-7, -5, 14 * Math.abs(Math.cos(time * 0.5 + i)) + 2, 10);
      c.restore();
    }
  },
};
