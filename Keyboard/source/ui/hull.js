// Reduced rigid body model. Metres, kilograms, seconds, radians, newtons.
// Four floating patches approximate a tapered waterplane. Local x points to
// starboard, z to the bow. The race assist behaves like a spring-loaded rudder.
const Hull = (() => {
  const mass = 86,
    rho = 1000,
    g = 9.81,
    area = 0.105,
    draft = mass / (4 * rho * area);
  const clamp = (n, a, b) => Math.max(a, Math.min(n, b));
  function init(b) {
    Object.assign(b, {
      yaw: 0,
      turn: 0,
      roll: 0,
      bank: 0,
      pitch: 0,
      nod: 0,
      heave: 0,
      rise: 0,
      velocity: 0,
      cadence: 0,
      dx: 0,
      vz: 0,
      oars: [-1, 1].map((side) => ({
        side,
        t: 1,
        queued: 0,
        effort: 0,
        sweep: 0,
        lift: 0,
        wet: false,
      })),
      boost: 0,
    });
  }
  function tap(b, side, energy) {
    const o = b.oars[side === -1 ? 0 : 1];
    // Exponentially weighted strokes per second. Every discrete tap contributes,
    // even when several arrive during the same animation or simulation tick.
    b.cadence += 2;
    const drive = energy * (420 + 78 * b.cadence);
    if (o.t >= 1) {
      o.t = 0;
      o.effort = drive;
    } else o.queued += drive;
  }
  function water(x, z, t) {
    return (
      0.036 * Math.sin(z * 1.25 + x * 0.43 - t * 3.46) +
      0.047 * Math.sin(0.64 * z - 1.25 * x + 3.7 * t) +
      0.022 * Math.sin(0.72 * x + 1.88 * z - 4.4 * t)
    );
  }
  function advance(b, dt, time, steer, waveStrength = 1) {
    b.cadence *= Math.exp(-2 * dt);
    const cy = Math.cos(b.yaw),
      sy = Math.sin(b.yaw);
    const u = b.vz * cy + b.dx * sy,
      v = b.dx * cy - b.vz * sy;
    // As the hull planes, the skeg resists yaw and the centre of pressure
    // shifts toward the keel. This stabilises attitude without braking surge.
    const trim = 1 / (1 + u * u / 196);
    let fy = -mass * g,
      rollM = 0,
      pitchM = 0,
      thrust = 0,
      torque = 0;
    for (const x of [-0.69, 0.69])
      for (const z of [-1.14, 1.14]) {
        const surface =
          waveStrength *
          water(b.x + cy * x + sy * z, b.z + cy * z - sy * x, time);
        const wet = clamp(
          draft + surface - b.heave - b.roll * x - b.pitch * z,
          0,
          0.47,
        );
        const force =
          wet > 0
            ? Math.max(
                0,
                rho * g * area * wet - 157 * (b.rise + b.bank * x + b.nod * z),
              )
            : 0;
        fy += force;
        rollM += x * force;
        pitchM += z * force;
      }
    // Each pulse drives an immersed blade through a finite arc, followed by an
    // unloaded recovery above water. Key repeat never injects a velocity change.
    for (const o of b.oars) {
      const p = o.t;
      if (p >= 1) {
        o.sweep *= Math.exp(-dt * 11);
        o.lift *= Math.exp(-dt * 13);
        o.wet = false;
        continue;
      }
      const pull = p < 0.65,
        phase = pull ? p / 0.65 : (p - 0.65) / 0.35;
      const arc = phase * Math.PI;
      o.sweep = (pull ? 1 : -1) * 0.8 * Math.cos(arc);
      o.lift = (pull ? -0.27 : 0.25) * Math.sin(arc);
      const bladeY =
        b.heave + o.side * 1.88 * b.roll + o.sweep * b.pitch + 0.055 + o.lift;
      const immersed = clamp(
        (water(b.x + o.side * 1.88, b.z + o.sweep, time) * waveStrength -
          bladeY +
          0.025) /
          0.18,
        0,
        1,
      );
      o.wet = pull && immersed > 0;
      if (o.wet) {
        // The motor supplies a cadence-dependent load relative to the water.
        // Blade pressure follows the squared sweep profile. Only hull drag
        // balances sustained paddle thrust, with no limiter on speed or load.
        const push = o.effort * Math.sin(arc) ** 2 * immersed;
        thrust += push;
        torque -= o.side * push * 0.22 * trim;
        rollM -= o.side * push * 0.1 * trim;
      }
      o.t = Math.min(1, p + dt / 0.194);
      if (o.t >= 1 && o.queued) {
        o.t = 0;
        o.effort = o.queued;
        o.queued = 0;
      }
    }
    if (b.boost > 0) {
      thrust += 1190 * Math.min(1, b.boost * 3);
      b.boost = Math.max(0, b.boost - dt);
    }
    // Implicit resistance keeps drag dissipative even at a very high cadence.
    const forwardDrag = 9 + 4.15 * Math.abs(u),
      lateralDrag = 235 + 45 * Math.abs(u) + 38 * Math.abs(v),
      surge = (thrust - forwardDrag * u) / (1 + dt * forwardDrag / mass),
      sway = -v * lateralDrag / (1 + dt * lateralDrag / mass);
    const rudder = steer * clamp(u / 4, 0, 1) * 0.48;
    torque += (rudder - b.yaw) * 3130 - 1030 * b.turn;
    b.turn += (torque / 119) * dt;
    b.yaw += b.turn * dt;
    rollM += sway * 0.19 * trim;
    pitchM += (thrust * 0.063 - 1.3 * u * u) * trim;
    b.bank += ((rollM - 120 * b.bank) / 49) * dt;
    b.roll += b.bank * dt;
    b.nod += ((pitchM - 163 * b.nod) / 114) * dt;
    b.pitch += b.nod * dt;
    b.rise += (fy / mass) * dt;
    b.heave += b.rise * dt;
    b.dx += ((sy * surge + cy * sway) / mass) * dt;
    b.vz = Math.max(0, b.vz + ((cy * surge - sy * sway) / mass) * dt);
    b.x += dt * b.dx;
    if (b.x < b.center - b.range || b.x > b.center + b.range) {
      b.x = clamp(b.x, b.center - b.range, b.center + b.range);
      b.bank += 0.1 * b.dx * trim;
      b.dx *= -0.16;
      b.turn *= -0.32;
    }
    b.velocity = Math.hypot(b.vz, b.dx);
    b.z += b.vz * dt;
  }
  // Soft contact on the side tubes. Apply opposite impulses and split penetration.
  function bump(a, b) {
    const x = b.x - a.x,
      z = b.z - a.z;
    if (Math.abs(z) >= 3.84 || Math.abs(x) >= 2.16) return;
    const reach = 2.16 * Math.sqrt(1 - (z / 3.84) ** 2),
      overlap = reach - Math.abs(x);
    if (overlap <= 0) return;
    const dir = x < 0 ? -1 : 1,
      impulse = Math.max(0, (a.dx - b.dx) * dir) * 0.62 * dir;
    a.x -= dir * overlap * 0.84;
    b.x += dir * overlap * 0.16;
    a.dx -= impulse;
    b.dx += impulse;
    a.bank -= impulse * 0.16;
    b.bank += impulse * 0.16;
    a.turn -= impulse * 0.11;
    b.turn += impulse * 0.11;
  }
  return { init, tap, advance, water, bump };
})();
