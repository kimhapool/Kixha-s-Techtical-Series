// Boat-local coordinates are right, up, aft. Deck and oar pivots match Hull.
function buildFleet(scene) {
  const T = THREE;
  const V = (...a) => new T.Vector3(...a);
  const bodyMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.38,
    metalness: 0.16,
  });
  const ivory = 0xfbf7e8,
    ink = 0x132130,
    metal = 0x93aec1;
  let parts = [];
  function part(geo, color, x = 0, y = 0, z = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute("uv");
    if (!g.attributes.normal) g.computeVertexNormals();
    g.translate(x, y, z);
    const c = new T.Color(color),
      data = new Float32Array(g.attributes.position.count * 3);
    for (let j = 0; j < data.length; j += 3) c.toArray(data, j);
    g.setAttribute("color", new T.BufferAttribute(data, 3));
    parts.push(g);
  }
  function panel(w, h, d, x, y, z, col, bevel = 0) {
    part(
      bevel
        ? new T.RoundedBoxGeometry(w, h, d, 1, bevel)
        : new T.BoxGeometry(w, h, d),
      col,
      x,
      y,
      z,
    );
  }
  function finish(parent) {
    const obj = new T.Mesh(T.mergeGeometries(parts), bodyMaterial);
    parts = [];
    obj.castShadow = obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  }
  function strip(a, b, c, d, col) {
    const geom = new T.BufferGeometry();
    geom.setAttribute(
      "position",
      new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3),
    );
    part(geom, col);
  }
  function decal(parent, canvas, w, h, x, y, z) {
    const texture = new T.CanvasTexture(canvas);
    texture.anisotropy = 4;
    texture.colorSpace = T.SRGBColorSpace;
    const sign = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
      }),
    );
    sign.position.set(x, y, z);
    parent.add(sign);
    return sign;
  }
  function label(parent, label, w, h, x, y, z, font = 96) {
    const canvas = document.createElement("canvas");
    canvas.height = 128;
    canvas.width = Math.round((w / h) * 128);
    const c = canvas.getContext("2d");
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#fffcef";
    c.font = "italic 900 " + font + "px Arial";
    c.fillText(label, canvas.width / 2, 67);
    return decal(parent, canvas, w, h, x, y, z);
  }
  function make(color, index) {
    const boat = new T.Group();
    scene.add(boat);
    const plan = [
      [-0.77, 1.94],
      [-1.02, 1.58],
      [-1.12, -0.77],
      [-0.83, -1.65],
      [0, -2.37],
      [0.83, -1.65],
      [1.12, -0.77],
      [1.02, 1.58],
      [0.77, 1.94],
    ];
    const pts = (k, h) =>
      plan.map(([x, z]) => [x * k, h + 0.15 * Math.max(0, -z - 1), z * k]);
    const levels = [
      [0.75, -0.27, ink],
      [0.94, 0.075, color],
      [0.962, 0.135, ivory],
      [1, 0.41, color],
      [1.01, 0.472, ink],
      [1, 0.52, ivory],
      [0.86, 0.51, color],
      [0.82, 0.13, ink],
    ];
    let last;
    for (const [k, h, paint] of levels) {
      const now = pts(k, h);
      if (last)
        for (let j = 0; j < now.length; j++) {
          const n = (j + 1) % now.length;
          strip(last[j], last[n], now[n], now[j], paint);
        }
      last = now;
    }
    for (let j = 0; j < 14; j++)
      panel(
        1.53,
        0.087,
        0.209,
        0,
        0.113,
        1.47 - j * 0.216,
        j % 2 ? 0xb9784e : 0xd29961,
      );
    panel(1.87, 1.06, 0.21, 0, 0.67, -0.416, ink, 0.065);
    panel(1.93, 0.13, 0.275, 0, 1.185, -0.405, color, 0.054);
    for (const dir of [-1, 1]) {
      panel(0.116, 0.2, 0.42, dir * 0.65, 0.196, 0.26, ink, 0.03);
      panel(0.12, 0.11, 1.5, dir * 0.94, 0.556, 0.55, metal, 0.04);
      panel(0.2, 0.18, 0.29, dir * 1.038, 0.56, 0.48, ink, 0.035);
      panel(0.085, 0.226, 0.088, dir * 0.64, 0.296, 1.9, ivory);
    }
    panel(1.48, 0.34, 0.079, 0, 0.289, 1.929, color, 0.036);
    label(boat, ["07", "12", "03"][index], 0.6, 0.33, 0, 0.3, 1.978);
    finish(boat);
    const board = new T.Group();
    boat.add(board);
    board.rotation.x = -Math.atan(0.56);
    board.position.set(0, 0.15, 0.25);
    panel(1.72, 1.13, 0.109, 0, 0.566, 0.054, metal, 0.046);
    panel(1.656, 1.041, 0.055, 0, 0.57, 0.119, ink, 0.026);
    const sheet = document.createElement("canvas");
    sheet.width = 1024;
    sheet.height = 600;
    const ctx = sheet.getContext("2d");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 55px Arial";
    const caps = {};
    for (const [j, row] of [
      "QWERTYUIOP",
      "ASDFGHJKL",
      "ZXCVBNM",
      "    ",
    ].entries()) {
      for (let k = 0; k < row.length; k++) {
        const ch = row[k],
          x = (k - (row.length - 1) / 2) * 0.159,
          y = 0.92 - j * 0.232;
        if (j === 3) continue;
        const key = ch === "F" || ch === "J";
        const paint = key ? color : ivory;
        panel(0.151, 0.216, 0.064, x, y, 0.163, paint, 0.014);
        ctx.fillStyle = key ? "white" : "#1b2a3d";
        ctx.fillText(ch, (x / 1.65 + 0.5) * 1024, (1 - (y - 0.07)) * 600);
        if (!index || key) {
          const led = new T.Mesh(
            new T.BoxGeometry(0.137, 0.202, 0.006),
            new T.MeshBasicMaterial({ color: 0xffb42c }),
          );
          led.position.set(x, y, 0.197);
          board.add(led);
          led.visible = false;
          caps["Key" + ch] = led;
        }
      }
    }
    panel(0.83, 0.185, 0.062, 0, 0.21, 0.163, ivory, 0.022);
    for (const dir of [-1, 1])
      panel(0.26, 0.185, 0.062, dir * 0.575, 0.21, 0.163, metal, 0.02);
    finish(board);
    decal(board, sheet, 1.65, 1, 0, 0.57, 0.201);
    const oars = [-1, 1].map((dir) => {
      const group = new T.Group();
      boat.add(group);
      group.position.set(dir * 1.045, 0.545, 0.48);
      panel(0.062, 1.5, 0.062, 0, 0.334, 0, ink, 0.021);
      panel(0.07, 0.656, 0.07, 0, 0.38, 0, metal, 0.024);
      panel(0.096, 0.58, 0.318, 0, 1.13, 0, ink, 0.046);
      panel(0.099, 0.115, 0.32, 0, 1.22, 0, color, 0.013);
      finish(group);
      return group;
    });
    const axis = V(0, 1, 0),
      offset = V();
    return (b, s) => {
      const d = b.z - s.z;
      boat.visible = d > -5 && d < 160;
      if (!boat.visible) return;
      boat.position.set(b.x, b.heave, -b.z);
      boat.rotation.set(b.pitch, -b.yaw, b.roll, "YXZ");
      for (let i = 0; i < 2; i++) {
        const o = b.oars[i];
        offset.set(o.side * 1.16, o.lift - 0.49, -o.sweep);
        oars[i].scale.y = offset.length() / 1.27;
        oars[i].quaternion.setFromUnitVectors(axis, offset.normalize());
      }
      for (const [k, led] of Object.entries(caps))
        led.visible = index
          ? b.oars[k === "KeyF" ? 0 : 1].wet
          : s.pressed.has(k) || (s.lastKey === k && s.time - s.lastTap < 0.1);
    };
  }
  const fleet = [0xf53b19, 0x6739f6, 0x00b897].map(make);
  // Pooled buoys. Their anchors and the boosting gate keep their world X/Z.
  const markers = [];
  const bulbs = [0xff4322, 0x23fff2, 0xffae13].map(
    (color) => new T.MeshBasicMaterial({ color }),
  );
  const lens = new T.SphereGeometry(0.111, 8, 6);
  const halos = [];
  const halo = document.createElement("canvas");
  halo.width = halo.height = 64;
  const fog = halo.getContext("2d"),
    fade = fog.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "white");
  fade.addColorStop(0.22, "#ffffff82");
  fade.addColorStop(1, "#ffffff00");
  fog.fillStyle = fade;
  fog.fillRect(0, 0, 64, 64);
  const tex = new T.CanvasTexture(halo);
  const colors = bulbs.map(
    (m) =>
      new T.SpriteMaterial({
        map: tex,
        color: m.color,
        opacity: 0.55,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
  );
  for (let i = 0; i < 48; i++) {
    const dir = i % 2 ? 1 : -1,
      gate = i >= 38;
    const color = gate ? 0xff9408 : dir < 0 ? 0xf74928 : 0x00e0e1;
    const group = new T.Group();
    scene.add(group);
    part(new T.CylinderGeometry(0.34, 0.39, 0.17, 12), ink, 0, 0.054);
    part(new T.CylinderGeometry(0.161, 0.32, 0.55, 12), color, 0, 0.37);
    part(new T.CylinderGeometry(0.217, 0.258, 0.13, 12), ivory, 0, 0.395);
    if (gate) {
      panel(0.042, 2, 0.042, 0, 1.23, 0, ink);
      panel(1, 0.61, 0.024, dir * 0.5, 1.95, 0, color);
      for (const s of [-1, 1])
        part(
          new T.BoxGeometry(0.32, 0.075, 0.04).rotateZ(dir * s * 0.69),
          ivory,
          dir * 0.5,
          1.95 - s * 0.094,
        );
    }
    finish(group);
    markers.push(group);
    const id = gate ? 2 : dir < 0 ? 0 : 1;
    const lamp = new T.Mesh(lens, bulbs[id]);
    lamp.position.y = gate ? 2.33 : 0.693;
    group.add(lamp);
    const glow = new T.Sprite(colors[id]);
    glow.position.y = lamp.position.y;
    glow.scale.setScalar(gate ? 2.3 : 1.7);
    group.add(glow);
    halos.push(glow);
  }
  const line = new T.Group();
  scene.add(line);
  for (let i = -1; i <= 1; i += 2)
    panel(0.16, 6.8, 0.16, i * 8.5, 3.3, 0, ivory);
  panel(17, 1.48, 0.23, 0, 6, 0, ink);
  for (let i = -16; i < 16; i++)
    for (let j = 0; j < 3; j++)
      if (Math.abs(i) > 6 && (i + j) % 2 === 0)
        panel(0.49, 0.49, 0.25, i * 0.5, 5.51 + j * 0.49, 0, ivory);
  label(line, "FINISH", 5, 1.36, 0, 6, 0.13);
  finish(line);
  const sample = {};
  return (s, motion) => {
    fleet[0](s, s);
    fleet[1](s.rivals[0], s);
    fleet[2](s.rivals[1], s);
    line.position.z = -s.length;
    line.visible = s.length - s.z < 154;
    let n = 0,
      g = 38;
    for (const marker of markers) marker.visible = false;
    function mark(i, x, z) {
      const b = markers[i];
      b.visible = true;
      halos[i].visible = s.length === 1000;
      Swell.sample(x, z, s.waterTime, sample);
      b.position.set(x, motion ? sample.y : 0, -z);
      b.rotation.set(
        motion ? sample.sz * 0.6 : 0,
        0,
        motion ? sample.sx * 0.6 : 0,
      );
    }
    for (let z = Math.ceil((s.z - 5) / 9) * 9; z < s.z + 155; z += 9) {
      mark(n++, -9.4, z);
      mark(n++, 9.4, z);
    }
    for (const gate of s.gates)
      if (gate.d >= s.z - 4 && gate.d < s.z + 170) {
        mark(g++, gate.x - 1.92, gate.d);
        mark(g++, gate.x + 1.92, gate.d);
      }
  };
}
