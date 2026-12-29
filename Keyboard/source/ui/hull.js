// Gerstner waves shared by rigid bodies and the vertex shader.
// Wavelength, vertical amplitude, horizontal radius, heading and phase.
const Swell = (() => {
  const waves = [
    [8.6, 0.096, 0.145, -1.27, 0.4],
    [4.7, 0.06, 0.074, -2.14, 2.6],
    [2.65, 0.031, 0.036, 0.63, -0.7],
    [1.38, 0.016, 0.018, -1.81, 1.4],
  ].map(([length, a, radius, heading, phase]) => {
    const k = (2 * Math.PI) / length;
    return {
      a,
      radius,
      phase,
      k,
      omega: Math.sqrt(9.81 * k),
      dx: Math.cos(heading),
      dz: Math.sin(heading),
    };
  });

  // Parametric position, horizontal Jacobian, gradient and orbital velocity.
  function displace(u, v, time, out = {}) {
    let x = u,
      z = v,
      y = 0,
      xx = 1,
      zz = 1,
      xz = 0;
    let yu = 0,
      yv = 0,
      vx = 0,
      vy = 0,
      vz = 0;
    for (let i = 0; i < waves.length; i++) {
      const { dx, dz, k, phase, a, radius, omega } = waves[i];
      const angle = k * (dx * u + dz * v) + phase - omega * time;
      const c = Math.cos(angle),
        s = Math.sin(angle);
      x += radius * dx * c;
      z += radius * dz * c;
      y += a * s;
      xx -= radius * dx * dx * k * s;
      zz -= radius * dz * dz * k * s;
      xz -= radius * dx * dz * k * s;
      yu += a * k * dx * c;
      yv += a * k * dz * c;
      vx += radius * omega * s * dx;
      vz += radius * omega * s * dz;
      vy -= a * omega * c;
    }
    const inv = 1 / (xx * zz - xz * xz);
    out.x = x;
    out.z = z;
    out.y = y;
    out.ix = zz * inv;
    out.iz = xx * inv;
    out.cross = -xz * inv;
    out.sx = yu * out.ix + yv * out.cross;
    out.sz = yv * out.iz + yu * out.cross;
    out.vx = vx;
    out.vy = vy;
    out.vz = vz;
    return out;
  }
  // Invert the horizontal orbit to query a fixed point on the river.
  // Sum(k * radius) < 1 keeps the surface single-valued.
  function sample(x, z, time, out = {}) {
    let u = x,
      v = z;
    for (let i = 0; i < 3; i++) {
      displace(u, v, time, out);
      const du = x - out.x,
        dv = z - out.z;
      if (Math.abs(du) + Math.abs(dv) < 0.00001) return out;
      u += du * out.ix + dv * out.cross;
      v += dv * out.iz + du * out.cross;
    }
    return displace(u, v, time, out);
  }
  return { waves, sample, displace };
})();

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
  const point = {};
  function water(x, z, t) {
    return Swell.sample(x, z, t, point).y;
  }
  function advance(b, dt, time, steer, waveStrength = 1) {
    b.cadence *= Math.exp(-2 * dt);
    const cy = Math.cos(b.yaw),
      sy = Math.sin(b.yaw);
    const u = b.vz * cy + b.dx * sy,
      v = b.dx * cy - b.vz * sy;
    // As the hull planes, the skeg resists yaw and the centre of pressure
    // shifts toward the keel. This stabilises attitude without braking surge.
    const trim = 1 / (1 + (u * u) / 196);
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
        const rising = waveStrength * point.vy;
        const wet = clamp(
          draft + surface - b.heave - b.roll * x - b.pitch * z,
          0,
          0.47,
        );
        const force =
          wet > 0
            ? Math.max(
                0,
                rho * g * area * wet -
                  157 * (b.rise + b.bank * x + b.nod * z - rising),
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
      const bx = o.side * 2.205,
        bz = o.sweep - 0.48;
      const bladeY = b.heave + bx * b.roll + bz * b.pitch + 0.055 + o.lift;
      o.x = b.x + cy * bx + sy * bz;
      o.z = b.z + cy * bz - sy * bx;
      o.water = waveStrength * water(o.x, o.z, time);
      const immersed = clamp((o.water - bladeY + 0.025) / 0.18, 0, 1);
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
      surge = (thrust - forwardDrag * u) / (1 + (dt * forwardDrag) / mass),
      sway = (-v * lateralDrag) / (1 + (dt * lateralDrag) / mass);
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
