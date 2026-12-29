// Procedural space scene. All baked surfaces are generated locally.
const OrbitArt = (() => {
  const tau = Math.PI * 2;
  function random(seed) {
    return () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  function canvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c.getContext("2d");
  }
  const rnd = random(710),
    noiseTable = Float32Array.from({ length: 65536 }, rnd);
  function noise(x, y) {
    let a = Math.floor(x),
      b = Math.floor(y);
    x -= a;
    y -= b;
    x *= x * (3 - 2 * x);
    y *= y * (3 - 2 * y);
    const i = (a + b * 256) & 65535;
    return (
      (1 - y) * (noiseTable[i] * (1 - x) + noiseTable[(i + 1) & 65535] * x) +
      y *
        (noiseTable[(i + 256) & 65535] * (1 - x) +
          noiseTable[(i + 257) & 65535] * x)
    );
  }
  function fbm(x, y) {
    return (
      noise(x, y) * 0.48 +
      noise(x * 2.1, y * 2.1) * 0.26 +
      noise(x * 4.1, y * 4.1) * 0.145 +
      noise(x * 8, y * 8) * 0.075 +
      noise(x * 16, y * 16) * 0.04
    );
  }
  function stars(g, w, h) {
    const rand = random(901);
    g.fillStyle = "#02050c";
    g.fillRect(0, 0, w, h);
    const neb = canvas(590, 330),
      field = neb.createImageData(590, 330);
    for (let i = 0; i < 590 * 330; i++) {
      const x = (i % 590) / 590,
        y = ((i / 590) | 0) / 330;
      const v = fbm(x * 6 + 10, y * 6);
      const cloud = fbm(x * 12 + v * 6, y * 12 + v * 6);
      const fog = Math.max(
        0,
        1 - 3.1 * Math.abs(y + 0.58 * x - 0.72 + (v - 0.5) * 0.58),
      );
      const a = (0.16 + fog * fog * 1.65) * Math.max(0, cloud - 0.17) ** 1.7;
      field.data.set([3 + a * 64, 6 + a * 101, 14 + a * 150, 255], 4 * i);
    }
    neb.putImageData(field, 0, 0);
    g.drawImage(neb.canvas, 0, 0, w, h);
    for (let i = 0; i < 6000; i++) {
      const x = rand() * w,
        y =
          i < 4000
            ? rand() * h
            : h * (0.72 - (0.58 * x) / w + (rand() + rand() - 1) * 0.17);
      const r =
        i < 5400 ? 0.26 + rand() * 0.37 : i < 5980 ? 0.36 + rand() * 0.7 : 1.28;
      g.globalAlpha = i < 5400 ? 0.08 + rand() * 0.36 : 0.28 + rand() * 0.66;
      g.fillStyle = ["#bcdcff", "#c6caff", "#ffdab6", "#ffffff"][
        (rand() * 4) | 0
      ];
      g.beginPath();
      g.arc(x, y, r, 0, tau);
      g.fill();
      if (r > 1.12) {
        g.fillRect(x - 3, y - 0.22, 6, 0.44);
        g.fillRect(x - 0.22, y - 3, 0.44, 6);
      }
    }
    g.globalAlpha = 1;
  }
  function planet(g, w, h) {
    const r = Math.min(w * 0.42, h * 0.355),
      cx = w * (w > h ? 0.69 : 0.55),
      cy = h * (w > h ? 0.415 : 0.34);
    const R = Math.round(r * 1.42),
      size = R * 2,
      s = canvas(size, size),
      tex = s.createImageData(size, size);
    const rand = random(991);
    for (let j = 0; j < size; j++) {
      const y = (j - R) / R,
        rr = Math.sqrt(1 - y * y);
      for (let i = Math.ceil(R * (1 - rr)); i < R * (1 + rr); i++) {
        const x = (i - R) / R,
          z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
        const ny = y + 0.155 * z,
          band = ny * 93;
        const k =
          band +
          0.87 * noise(x * 3, band * 0.25) +
          0.38 * noise(x * 11, band) +
          0.22 * noise(x * 32, band * 3);
        const d =
          0.08 +
          0.58 * noise(40, k * 0.08) +
          0.24 * noise(5, k) +
          0.07 * noise(4, k * 3) +
          0.055 * rand();
        const light = Math.max(0, x * 0.78 - y * 0.48 + z * 0.24);
        const shadow = y + 0.113 * z + 0.057 * x;
        const cast =
          (shadow > 0.21 && shadow < 0.32) || (shadow > 0.328 && shadow < 0.41);
        const a =
          (0.56 + d * 0.71) *
          Math.pow(light, 0.67) *
          (cast ? 1 - 0.76 * Math.min(1, Math.max(0, (0.83 - x) * 6)) : 1);
        const rim = Math.pow(1 - z, 3) * (0.14 + light * 0.86),
          edge = Math.pow(1 - z, 10);
        const warm = Math.max(0, noise(k * 0.135, 44) - 0.47);
        const p = (j * size + i) * 4;
        tex.data[p] =
          4 + rim * 112 + edge * 84 + a * (70 + d * 39 + warm * 115);
        tex.data[p + 1] =
          8 + rim * 157 + edge * 102 + a * (122 + d * 44 + warm * 71);
        tex.data[p + 2] = 17 + rim * 195 + edge * 100 + a * (167 + d * 50);
        tex.data[p + 3] = 255;
      }
    }
    s.putImageData(tex, 0, 0);
    g.save();
    g.translate(cx, cy);
    g.rotate(-0.37);
    function rings(front) {
      g.save();
      g.scale(1, 0.16);
      for (let k = 0; k < 825; k++) {
        const f = k / 825,
          R = r * (1.22 + f * 1.26);
        if (
          (f > 0.512 && f < 0.566) ||
          (f > 0.804 && f < 0.817) ||
          (f > 0.93 && rand() < 0.92)
        )
          continue;
        const a = 0.48 + noise(f * 85, 3) * 0.39 + rand() * 0.13;
        g.lineWidth = r * 0.0022;
        const gradient = g.createLinearGradient(-r * 2, 0, r * 2, 0);
        gradient.addColorStop(0, "#766954");
        gradient.addColorStop(0.32, "#d6bd95");
        gradient.addColorStop(1, "#ffebcd");
        g.strokeStyle = gradient;
        g.globalAlpha =
          a * (f < 0.2 ? 0.11 : f < 0.51 ? 0.79 : f < 0.76 ? 0.43 : 0.24);
        g.beginPath();
        g.arc(0, 0, R, front ? 0 : Math.PI, front ? Math.PI : tau);
        g.stroke();
      }
      g.restore();
    }
    rings(false);
    g.drawImage(s.canvas, -r, -r, r * 2, r * 2);
    rings(true);
    g.restore();
  }
  function meteor(seed) {
    const rand = random(seed + 18),
      size = 192,
      c = canvas(size, size),
      field = new Float32Array(size * size),
      d = c.createImageData(size, size);
    const pits = Array.from({ length: 16 }, () => [
      rand() * 1.5 - 0.75,
      rand() * 1.5 - 0.75,
      0.045 + rand() * 0.17,
    ]);
    for (let i = 0; i < field.length; i++) {
      const x = ((i % size) - 96) / 96,
        y = (((i / size) | 0) - 96) / 96;
      let z = 0.72 - x * x - y * y + (fbm(x * 2 + seed, y * 2) - 0.5) * 0.64;
      if (z <= 0) continue;
      let n = fbm(x * 7, y * 7 + seed);
      z =
        Math.sqrt(z) * 0.83 +
        n * 0.15 +
        0.065 * Math.abs(fbm(x * 22, y * 22) - 0.48) +
        rand() * 0.014;
      for (const [px, py, r] of pits) {
        let q = ((x - px) ** 2 + (y - py) ** 2) / (r * r);
        if (q < 1.28) z -= r * (0.75 - Math.min(0.86, q));
      }
      field[i] = z;
    }
    for (let i = size; i < field.length - size; i++) {
      if (!field[i]) continue;
      const x = (field[i - 1] - field[i + 1]) * 44,
        y = (field[i - size] - field[i + size]) * 44;
      const l = Math.max(
          0,
          (x * 0.74 - y * 0.59 + 0.25) / Math.sqrt(1 + x * x + y * y),
        ),
        ao = Math.max(
          0,
          Math.min(1, 0.6 + 7 * (field[i] - field[i - 2 * size + 2])),
        );
      const k = (0.28 + 0.72 * ao) * l * (0.62 + rand() * 0.58);
      const rim =
        (field[i] < 0.36 ? 0.36 : 0) +
        0.6 * Math.max(0, (-x * 0.6 + y * 0.2) / Math.sqrt(1 + x * x + y * y));
      d.data.set(
        [
          10 + k * 208 + rim * 39,
          12 + k * 191 + rim * 60,
          17 + k * 171 + rim * 101,
          255,
        ],
        4 * i,
      );
    }
    c.putImageData(d, 0, 0);
    return c.canvas;
  }
  const atlas = [];
  function rock(g, x, y, r, seed, t, u, target) {
    const i = Math.floor(seed) % 6;
    const pic = (atlas[i] ??= meteor(i * 3 + 7));
    g.save();
    g.translate(x, y);
    g.rotate(0.36 * Math.sin(t * 0.66 + seed));
    g.scale(0.96 + 0.065 * Math.sin(0.83 * t + seed), 1);
    g.drawImage(pic, -r, -r, r * 2, r * 2);
    g.restore();
    if (!target) return;
    g.save();
    g.translate(x, y);
    g.strokeStyle = u > 0.69 ? "#ff6635" : "#ffc273";
    g.lineWidth = 2.4;
    g.shadowColor = "#0c0704";
    g.shadowBlur = 2;
    for (let j = 0; j < 4; j++) {
      g.beginPath();
      g.arc(0, 0, r + 2, (j * tau) / 4 + 0.48, (j * tau) / 4 + 1.08);
      g.stroke();
    }
    g.fillStyle = "#ffb15d";
    g.beginPath();
    g.arc(0, 0, 2.6, 0, tau);
    g.fill();
    g.restore();
  }
  function hull() {
    const g = canvas(800, 800),
      rand = random(8315);
    g.translate(400, 400);
    g.scale(2, 2);
    function path(p, fill, stroke = "#080e1b", width = 1.3) {
      const a = new Path2D(p);
      g.fillStyle = fill;
      g.fill(a);
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.stroke(a);
    }
    function plate(x, x2, ...colors) {
      const p = g.createLinearGradient(x, 0, x2, 4);
      colors.forEach((c, i) => p.addColorStop(i / (colors.length - 1), c));
      return p;
    }
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      const light = side === 1;
      const ceramic = plate(
        20,
        173,
        ...(light
          ? ["#737f89", "#e6e2d5", "#c2c4c4", "#f6efdb"]
          : ["#49556a", "#778ba3", "#414d63", "#8594aa"]),
      );
      const metal = plate(
        44,
        83,
        "#10192c",
        "#717f91",
        "#273346",
        "#989fa1",
        "#1c2839",
      );
      path("M20 -63L49 -7 146 61 178 82 174 106 61 80 24 56Z", "#152330");
      path("M24 -58L42 -44 186 64 185 86 100 66 37 28Z", ceramic);
      path(
        "M93 -6L174 53 173 80 116 69 109 42Z",
        light ? "#d9581a" : "#853416",
      );
      path("M36 -30L88 22 120 56 179 76 179 85 96 67 62 51Z", "#213044");
      path("M94 58L126 61 152 81 108 71Z", metal);
      path("M94 65L159 91 184 95 184 101 95 82Z", ceramic);
      path("M162 -6L170 -24 174 14 178 87 162 84Z", metal);
      path("M166 -21L171 -22 171 -60 168 -60Z", "#536176");
      path("M169 -21L174 14 173 60 167 55Z", ceramic);
      path("M88 -5L132 33 132 39 96 15Z", "#374351");
      path("M86 4L125 37 113 32Z", "#f2ead6");
      for (let i = 0; i < 9; i++) {
        g.fillStyle = "#192430";
        g.fillRect(107 + i * 5, 60 + i * 2, 2, 6);
      }
      path("M34 -53L48 -82 74 -69 85 11 81 92 43 92 35 20Z", "#101827");
      path("M47 -79L67 -74 79 -32 80 43 40 43 39 -31Z", metal);
      for (let j = -24; j < 61; j += 6) {
        g.fillStyle = "#060d19";
        g.fillRect(44, j, 38, 3);
        g.fillStyle = "#95a0a7";
        g.fillRect(44, j, 35, 1);
      }
      path("M54 -84L71 -81 81 -31 80 17 61 10 45 -22Z", ceramic);
      path("M45 -28L79 -16 79 -4 47 -16Z", light ? "#f36921" : "#b64a1a");
      path("M34 -36L58 8 59 62 30 42Z", ceramic);
      path("M40 44L77 50 81 86 34 83Z", metal);
      path("M40 64L77 64 82 79 80 99 34 99 33 76Z", metal);
      for (let x = 37; x <= 78; x += 5) {
        g.fillStyle = "#0a1523";
        g.fillRect(x, 70, 2, 26);
      }
      path("M37 95L78 95 74 102 41 102Z", "#83dcf4", "#adbcc9");
      path("M24 4L34 -7 44 42 31 99 23 88Z", light ? "#d0c7b2" : "#434e60");
      path("M27 18L34 9 31 94Z", "#e36228");
      path("M76 50L88 -1 88 55 76 83Z", ceramic);
      g.fillStyle = light ? "#9effeb" : "#ff603d";
      g.fillRect(174, 70, 5, 7);
      g.restore();
    }
    path(
      "M0 -184L19 -124 28 -68 38 20 25 79 0 102 -25 79 -38 20 -28 -68 -19 -124Z",
      plate(
        -37,
        38,
        "#182230",
        "#627084",
        "#b9c7cd",
        "#f3ede2",
        "#a2a8a9",
        "#414e5e",
      ),
    );
    path("M0 -180L4 -162 11 -110 1 -118 -14 -111Z", "#333e4b");
    path("M0 -152L3 -118 -2 -116Z", "#d66b32");
    path(
      "M0 -96 C22 -80 25 -29 15 -8L0 2 -15 -8 C-25 -29 -22 -80 0 -96Z",
      plate(-21, 20, "#09101a", "#273957", "#101523", "#3b5667", "#eabd85"),
      "#30373d",
      4,
    );
    path("M6 -87Q25 -33 12 -16Q17 -51 6 -87Z", "#b6d8e9", "transparent");
    path("M-20 -31L0 -41 20 -31 20 -27 0 -36 -20 -27Z", "#667480");
    path("M-22 -4L0 10 22 -4 19 50 0 71 -19 49Z", "#101c2a");
    for (let i = 0; i < 7; i++)
      path("M-16 " + (5 + i * 6) + "l16 9 16 -9v3l-16 9 -16 -9Z", "#667585");
    path(
      "M-23 58L0 76 23 58 16 92 0 105 -16 92Z",
      plate(-20, 20, "#455365", "#202b3a", "#939da4"),
    );
    // Scratches, dirt and fasteners stay inside the metal silhouette.
    g.globalCompositeOperation = "source-atop";
    for (let i = 0; i < 3700; i++) {
      const u = rand() * 380 - 190,
        v = rand() * 290 - 185;
      g.fillStyle = i % 3 ? "#080f1e38" : "#fffbe651";
      g.fillRect(u, v, rand() * 1.9, rand() * 4);
    }
    for (let y = -140; y < 100; y++) {
      g.fillStyle = y % 3 ? "#09101f1a" : "#fbfbff12";
      g.fillRect(-180, y, 360, 0.39);
    }
    g.globalCompositeOperation = "source-over";
    return g.canvas;
  }
  let body;
  function craft(g, x, y, r, a, t, heat) {
    body ??= hull();
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.scale(r / 400, r / 400);
    g.drawImage(body, -200, -200, 400, 400);
    for (const sign of [-1, 1]) {
      g.save();
      g.translate(57 * sign, 100);
      g.globalCompositeOperation = "lighter";
      const length = 90 + 10 * Math.sin(47 * t + sign) + heat * 42;
      const jet = g.createLinearGradient(0, 0, 0, length);
      jet.addColorStop(0, "#e4ffff");
      jet.addColorStop(0.18, "#549eff");
      jet.addColorStop(0.58, "#184fcd73");
      jet.addColorStop(1, "#0d3caa00");
      g.fillStyle = jet;
      g.beginPath();
      g.moveTo(-18, 0);
      g.lineTo(18, 0);
      g.lineTo(5, length);
      g.lineTo(-5, length);
      g.fill();
      for (let i = 0; i < 4; i++) {
        g.fillStyle = "rgba(195,246,255," + (0.54 - i * 0.12) + ")";
        g.fillRect(-13 + i * 2, 4 + i * 11, 26 - i * 4, 2);
      }
      const halo = g.createRadialGradient(0, 0, 0, 0, 0, 49);
      halo.addColorStop(0, "#41adffcc");
      halo.addColorStop(1, "#003cff00");
      g.fillStyle = halo;
      g.fillRect(-49, -49, 98, 98);
      g.restore();
    }
    g.restore();
  }
  function station(g, w, h, time, quality) {
    const side = w > h ? 1 : 0.74;
    g.save();
    g.translate(w * 0.21, h * (w < h ? 0.47 : 0.76));
    g.rotate(-0.38);
    g.scale(side * 0.78, side * 0.78);
    g.globalAlpha = 0.59;
    const metal = g.createLinearGradient(0, -6, 0, 8);
    ["#bcbfc0", "#50607a", "#161c29", "#232a38"].forEach((c, i) =>
      metal.addColorStop(i / 3, c),
    );
    g.fillStyle = metal;
    g.fillRect(-81, -4, 166, 8);
    for (let k = -3; k <= 3; k++)
      if (Math.abs(k) >= 2) {
        g.fillStyle = "#253450";
        g.fillRect(k * 21 - 9, -37, 18, 73);
        g.strokeStyle = "#75889c";
        g.lineWidth = 0.5;
        g.strokeRect(k * 21 - 9, -37, 18, 73);
        g.fillStyle = "#546381";
        for (let i = -34; i < 35; i += 5) g.fillRect(k * 21 - 9, i, 18, 0.65);
      }
    for (const sign of [-1, 1]) {
      g.save();
      g.translate(25 * sign, 0);
      g.rotate(0.2);
      g.scale(0.32, 1);
      g.lineWidth = 6;
      g.strokeStyle = metal;
      g.beginPath();
      g.arc(0, 0, 28, 0, tau);
      g.stroke();
      g.rotate(time * 0.15);
      for (let i = 0; i < 6; i++) {
        g.rotate(tau / 6);
        g.fillStyle = "#485266";
        g.fillRect(0, 0, 25, 1.5);
        g.fillStyle = i % 3 ? "#8295a8" : "#ffaa6c";
        g.fillRect(26, -2, 4, 4);
      }
      g.restore();
    }
    g.fillStyle = metal;
    g.fillRect(-19, -8, 38, 16);
    g.fillRect(-6, -12, 12, 22);
    for (let i = -16; i < 18; i += 6) {
      g.fillStyle = "#152032";
      g.fillRect(i, -8, 2, 16);
      g.fillStyle = "#f9bd82";
      g.fillRect(i + 1, -4, 2, 2);
    }
    g.fillStyle = "#acb5be";
    g.fillRect(1, -32, 1, 23);
    g.fillRect(-6, -32, 15, 1);
    g.restore();
    const rand = random(512);
    for (let i = 0; i < (quality < 1.5 ? 9 : 16); i++) {
      const x = ((rand() * w + time * (1.5 + rand() * 2)) % (w + 40)) - 20,
        y = (0.81 + rand() * 0.098) * h - 0.21 * x,
        s = rand() * 7 + 1;
      g.save();
      g.globalAlpha = 0.47;
      g.translate(x, y);
      g.rotate(time * 0.21 + i);
      g.fillStyle = "#bac1cb";
      g.fillRect(0, 0, s, 0.86);
      g.fillStyle = "#404b5a";
      g.fillRect(0, 0.75, s * 0.91, s * 0.63);
      g.restore();
    }
  }
  function make(w, h, scale) {
    const g = canvas(w * scale, h * scale);
    g.scale(scale, scale);
    stars(g, w, h);
    planet(g, w, h);
    const vignette = g.createRadialGradient(
      w * 0.52,
      h * 0.46,
      0,
      w * 0.5,
      h * 0.5,
      Math.hypot(w, h) * 0.54,
    );
    vignette.addColorStop(0, "#00000000");
    vignette.addColorStop(0.68, "#00020a20");
    vignette.addColorStop(1, "#000106c7");
    g.fillStyle = vignette;
    g.fillRect(0, 0, w, h);
    return {
      sky(out, time, quiet, quality) {
        const drift = quiet ? 0 : Math.sin(time * 0.12);
        out.drawImage(
          g.canvas,
          -w * 0.06 + w * 0.05 * drift,
          -h * 0.045 + h * 0.03 * drift,
          w * 1.12,
          h * 1.09,
        );
        station(out, w, h, time, quality);
      },
      rock,
      craft,
    };
  }
  return { make, random, noise, fbm, stars };
})();
