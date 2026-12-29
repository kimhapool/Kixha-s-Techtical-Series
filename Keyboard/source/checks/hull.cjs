// Run with node checks/hull.cjs. No WebView or third-party dependencies.
const assert = require('node:assert/strict');
const source = require('node:fs').readFileSync(require('node:path').join(__dirname, '../ui/hull.js'), 'utf8');
const Hull = require('node:vm').runInNewContext(source + '\nHull');
function boat() {
  const b = { x: 0, z: 0, center: 0, range: 4.3 };
  Hull.init(b);
  return b;
}
function run(b, ticks, control = () => 0, waves = 0) {
  for (let n = 0; n < ticks; ++n) {
    Hull.advance(b, 1 / 120, n / 120, control(n), waves);
    for (const key of ['x','z','velocity','roll','pitch','heave','yaw']) {
      assert(Number.isFinite(b[key]), key);
    }
  }
  return b;
}
const idle = run(boat(), 1200, undefined, 1);
assert.equal(idle.z, 0);
assert(Math.abs(idle.heave) > 0.001);
const displaced = Object.assign(boat(), { heave: 0.14, pitch: -0.08, roll: 0.11 });
run(displaced, 600);
for (const k of ['roll', 'pitch', 'heave']) assert(Math.abs(displaced[k]) < 1e-5);
const stroke = boat();
Hull.tap(stroke, -1, 1);
run(stroke, 1);
assert.equal(stroke.velocity, 0);
run(stroke, 9);
assert(stroke.oars[0].wet && stroke.vz > 0 && stroke.yaw > 0);
run(stroke, 18);
const { z, vz } = stroke;
run(stroke, 120);
assert(stroke.z > z && stroke.vz > 0 && stroke.vz < vz);
function race(rate, direction = 0) {
  const b = boat();
  let count = 0;
  return run(b, 1440, n => {
    if (rate * n >= count * 120) Hull.tap(b, count++ % 2 ? 1 : -1, 1);
    return n >= 600 && n < 678 ? direction : 0;
  }, 1);
}
const rates = [2, 6, 10, 12, 15, 20, 24, 30, 40, 60, 90, 120];
const speeds = rates.map(rate => race(rate).z / 12);
for (let i = 1; i < rates.length; ++i) assert(speeds[i] > speeds[i-1], rates[i]);
const burst = boat();
Hull.tap(burst, -1, 1);
Hull.tap(burst, -1, 1);
const queued = burst.oars[0].queued;
Hull.tap(burst, -1, 1);
assert(burst.oars[0].queued > queued * 2);
assert(race(10,-1).x < -1 && race(10,1).x > 1);
const a = boat(), b = boat();
a.dx = 2;
b.x = 2;
Hull.bump(a, b);
assert(b.x - a.x >= 2.16 && a.dx < b.dx && Math.abs(a.dx + b.dx - 2) < 1e-6);
console.log('Passed buoyancy, settling, immersion, coast, steering, collision and stroke rates.', speeds);
