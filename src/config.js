// How the hero and the orb move. Units are pixels and seconds.
const config = {
  runSpeed: 260,
  groundAccel: 2400,
  groundDecel: 2800,
  airAccel: 1600,
  jumpHeight: 120,
  timeToApex: 0.36,      // time to the top of a jump
  fallGravity: 1.5,      // gravity multiplier while falling
  releaseGravity: 2.5,   // and after letting go of jump early
  maxFallSpeed: 900,
  coyoteTime: 0.1,
  jumpBuffer: 0.12,
  lightRadius: 115,      // light of a resting orb
  throwRange: 380,
  throwSpeed: 1100,      // strongest possible throw
  orbGravity: 1400,
  orbBounce: 0.2,
  orbRollFriction: 3000,
  recallSpeed: 1100,
};

// `?wake` plays as a new player would, to try the opening, and saves nothing.
if (new URLSearchParams(location.search).has('wake')) {
  const read = Storage.prototype.getItem;
  Storage.prototype.getItem = function (key) { return /lang|sound|mute/i.test(key) ? read.call(this, key) : null; };
  Storage.prototype.setItem = Storage.prototype.removeItem = () => {};
}
