// Going through a finished door. The hero walks into its light, seen from
// behind, and the level changes; on the way back they step out of it, facing
// us. They can never walk on past a door.
const PASS_SLIDE = 0.2;   // seconds to reach the middle of the doorway
const PASS_DEPTH = 1.1;   // then to walk away into its light
const PASS_WAIT = 0.3;    // coming back, the dark lifts before they step out
const PASS_ASIDE = 0.45;  // and then they step clear of the door

const passage = {
  dir: null,        // 'in', 'out', or null while the hero is the player's
  t: 0,
  from: 0,
  view: 'side',     // or 'back', 'front': which way the hero is seen
  far: 0,           // how deep in the doorway, 0 to 1
  alpha: 1,
  black: 0,

  reset() {
    Object.assign(this, { dir: null, t: 0, view: 'side', far: 0, alpha: 1, black: 0 });
  },

  // Where the hero stands in the middle of the doorway.
  middle() {
    return gate.x + GATE_WIDTH / 2 - player.w / 2;
  },

  // Put the hero in the door, to step out of it.
  arrive() {
    this.reset();
    Object.assign(this, { dir: 'out', view: 'front', far: 1, alpha: 0 });
    this.place(this.middle(), 0);
    player.facing = -1;
  },

  place(x, speed) {
    Object.assign(player, { x, y: gate.floor - player.h, vx: speed, vy: 0, grounded: true });
    player.peak = player.y + player.h;
  },

  // After the hero's own step, which this overrules.
  update(dt) {
    const ease = (v) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };
    if (level.relic || gate.state !== 'open' || player.dead) return this.reset();
    const middle = this.middle();
    if (!this.dir) {
      if (objects.exitOpen && player.grounded && player.vx > 0 && player.x >= middle - 8 && player.y < gate.floor) {
        Object.assign(this, { dir: 'in', t: 0, from: player.x });
        // What was thrown comes back to hand: nothing is left behind.
        orb.reset();
        heavy.reset();
      } else if (player.x > middle && player.y < gate.floor) {
        Object.assign(player, { x: middle, vx: 0 });
      }
      return;
    }
    this.t += dt;
    if (this.dir === 'in') {
      if (this.t < PASS_SLIDE) {
        this.place(this.from + (middle - this.from) * (this.t / PASS_SLIDE), config.runSpeed * 0.7);
        return;
      }
      const p = (this.t - PASS_SLIDE) / PASS_DEPTH;
      this.view = 'back';
      this.far = ease(p);
      this.alpha = 1 - ease((p - 0.55) / 0.45);
      this.black = ease((p - 0.6) / 0.4);
      this.place(middle, p < 1 ? config.runSpeed * 0.7 : 0);
      if (p >= 1) {
        this.reset();
        leaveLevel();
      }
      return;
    }
    const p = (this.t - PASS_WAIT) / PASS_DEPTH;
    if (p < 1) {
      this.far = 1 - ease(p);
      this.alpha = ease(p / 0.4);
      this.place(middle, p > 0 ? config.runSpeed * 0.7 : 0);
      return;
    }
    const k = (this.t - PASS_WAIT - PASS_DEPTH) / PASS_ASIDE;
    this.view = 'side';
    this.far = 0;
    this.alpha = 1;
    this.place(middle - 60 * Math.min(1, k), k < 1 ? -config.runSpeed * 0.7 : 0);
    player.facing = -1;
    if (k >= 1) this.reset();
  },

  // Chevrons of light on the floor, from the hero's feet into the doorway.
  marks(ctx, time) {
    if (this.dir || level.relic || !objects.exitOpen || player.dead) return;
    const from = player.x + player.w + 8, to = gate.x + GATE_WIDTH / 2 + 8;
    if (player.x < gate.x - 260 || to - from < 24 || Math.abs(player.y + player.h - gate.floor) > 60) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 4; i++) {
      const p = (time * 1.1 + i / 4) % 1;
      const x = from + (to - from) * p, y = gate.floor - 6;
      ctx.strokeStyle = `rgba(255, 226, 150, ${Math.sin(p * Math.PI) * 0.95})`;
      ctx.beginPath();
      ctx.moveTo(x - 5, y - 6);
      ctx.lineTo(x + 4, y);
      ctx.lineTo(x - 5, y + 6);
      ctx.stroke();
    }
    ctx.restore();
  },

  // Draws the hero smaller and fainter the deeper they are.
  within(ctx, paint) {
    if (!this.dir) return paint();
    const x = gate.x + GATE_WIDTH / 2, k = 1 - 0.4 * this.far;
    ctx.save();
    ctx.translate(x, gate.floor - 20 * this.far);
    ctx.scale(k, k);
    ctx.translate(-x, -gate.floor);
    ctx.globalAlpha = this.alpha;
    paint();
    ctx.restore();
  },

  // The dark between one level and the next.
  shade(ctx) {
    if (!this.black) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = `rgba(5, 8, 18, ${this.black})`;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
  },
};
