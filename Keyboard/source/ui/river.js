// Art-directed perspective renderer. World units are metres, +Z points downriver.
// Distant layers are cached at display resolution. The wake, gates, bridge and hulls
// are projected each frame from the same camera as the course simulation.
class RiverScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.c = canvas.getContext("2d", { alpha: false });
    this.sky = document.createElement("canvas");
    this.horizon = 288;
    this.f = 660;
    this.eye = 3.05;
    this.back = 8.7;
    this.clock = 0;
    this.reset();
  }
  reset() {
    this.trails = [[], [], []];
    this.drops = [];
    this.lastTrail = -1;
    this.lastSplash = 0;
  }
  rand() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  rect(color, x, y, w, h) {
    const c = this.c;
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  oval(color, x, y, rx, ry, angle = 0) {
    let c = this.c;
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    c.fill();
  }
  poly(color, ...p) {
    const c = this.c;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(p[0], p[1]);
    for (let j = 2; j < p.length; j += 2) c.lineTo(p[j], p[j + 1]);
    c.closePath();
    c.fill();
  }
  line(color, w, ...p) {
    const c = this.c;
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(p[0], p[1]);
    for (let j = 2; j < p.length; j += 2) c.lineTo(p[j], p[j + 1]);
    c.stroke();
  }
  gradient(y, h, ...colors) {
    const g = this.c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((color, i) =>
      g.addColorStop(i / (colors.length - 1), color),
    );
    return g;
  }
  haze(x, y, r, a, b) {
    const g = this.c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    this.rect(g, x - r, y - r, 2 * r, 2 * r);
  }
  size(course) {
    const box = this.canvas.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) return false;
    const w = (720 * box.width) / box.height,
      k = Math.min(
        2.35,
        Math.max(1, (box.height * devicePixelRatio) / 720),
        Math.sqrt(3200000 / (w * 720)),
      );
    if (this.w === w && this.k === k && course === this.course) return true;
    this.course = course;
    this.night = course === 1000;
    this.day = course === 600;
    this.canvas.parentElement.dataset.course = course;
    this.w = w;
    this.k = k;
    this.mid = w / 2;
    this.sunX = w * 0.635;
    this.canvas.width = Math.round(w * k);
    this.canvas.height = Math.round(720 * k);
    this.c.setTransform(k, 0, 0, k, 0, 0);
    this.sky.width = Math.ceil((w + 160) * k);
    this.sky.height = Math.ceil((this.horizon + 1) * k);
    const visible = this.c;
    this.c = this.sky.getContext("2d");
    this.c.setTransform(k, 0, 0, k, 80 * k, 0);
    this.skyline();
    this.c = visible;
    this.water = this.gradient(
      288,
      432,
      ...(this.night
        ? ["#7a68a6", "#323767", "#17294e", "#13203b", "#0d172e"]
        : this.day
          ? ["#8cddf6", "#4ca9d2", "#217fae", "#13588e", "#0a3866"]
          : ["#ffc4a4", "#8094b4", "#397ba4", "#1c6698", "#134574"]),
    );
    return true;
  }
  skyline() {
    const w = this.w,
      c = this.c,
      h = this.horizon,
      sx = this.sunX;
    this.seed = 374;
    this.rect(
      this.gradient(
        0,
        h,
        ...(this.night
          ? ["#061630", "#162751", "#3c4181", "#9a629d", "#ec948f"]
          : this.day
            ? ["#3196d5", "#66bdeb", "#99dafa", "#cdf1ff", "#edfaf8"]
            : ["#789eda", "#b8b5dc", "#ffb4a3", "#ffd597", "#ffddb2"]),
      ),
      -81,
      0,
      w + 162,
      h + 2,
    );
    if (this.night) {
      for (let i = 0; i < 155; i++) {
        const x = this.rand() * w,
          y = this.rand() * 177;
        this.oval(
          "#f1f6ffbb",
          x,
          y,
          0.32 + this.rand() * 0.75,
          0.34 + this.rand() * 0.68,
        );
      }
      this.haze(sx, 101, 103, "#aabeff70", "#aabeff00");
      this.oval("#fffae3", sx, 101, 24, 24);
      this.line("#ffffffa1", 1, w * 0.764, 31, w * 0.728, 44);
    } else if (this.day) {
      this.haze(sx, 62, 170, "#fffedbd2", "#effaff00");
      this.oval("#ffffed", sx, 62, 24, 24);
      for (let j = 0; j < 7; j++) {
        let x = this.rand() * w,
          y = 94 + this.rand() * 96;
        for (let i = -3; i < 4; i++) {
          const r = 13 + (4 - Math.abs(i)) * this.rand() * 7;
          this.oval("#ffffffa8", x + i * 20, y - r * 0.38, r * 1.65, r);
        }
        this.oval("#eefbffdf", x, y + 4, 111, 11);
      }
    } else {
      this.haze(sx, 181, 260, "#ffe58fd9", "#ffbb7200");
      this.haze(sx, 181, 102, "#fffbd4dc", "#ffe58c00");
    }

    // Sunlit cloud banks.
    for (let i = 0; i < (this.night ? 0 : 26); i++) {
      const x = this.rand() * (w + 170) - 85,
        y = 20 + this.rand() * 172,
        v = 28 + this.rand() * 155;
      if (Math.abs(x - sx) < 105) continue;
      this.poly(
        "#ffe0cb65",
        x - v,
        y + 3,
        x - v * 0.2,
        y - 2,
        x + v * 0.4,
        y - 4,
        x + v,
        y + 1,
        x + v * 0.55,
        y + 4,
      );
      this.line("#ffefcd90", 1, x - v * 0.85, y + 5, x + v * 0.67, y + 4);
      for (let j = 0; j < 6; j++)
        this.oval(
          "#ffe4ce45",
          x + this.rand() * v - v / 2,
          y - 3,
          this.rand() * v * 0.36 + 1,
          1 + this.rand() * 6,
        );
    }
    for (let i = 0; i < (this.night ? 0 : 16); i++) {
      let x = sx + this.rand() * 270 - 135,
        y = 144 + this.rand() * 68;
      this.rect("#fff8c477", x, y, this.rand() * 74, 1.2);
    }
    // Distant ridges, Namsan and the transmission tower.
    const nx = w * 0.342;
    for (let j = 0; j < 3; j++) {
      c.beginPath();
      c.moveTo(-90, h);
      for (let x = -90; x < w + 96; x += 6) {
        let y =
          227 +
          17 * j +
          Math.sin(x * 0.018 + j * 4) * 11 +
          Math.sin(0.046 * x - j) * 4 +
          this.rand() * 3;
        if (j === 1) y -= 66 * Math.exp(-(((x - nx) / 112) ** 2));
        c.lineTo(x, y);
      }
      c.lineTo(w + 96, h);
      c.fillStyle = (
        this.night
          ? ["#574973", "#363963", "#253056"]
          : this.day
            ? ["#88b9c8", "#477d8c", "#548991"]
            : ["#ce91a6", "#986f96", "#6b668e"]
      )[j];
      c.fill();
    }
    const top = 97;
    this.poly(
      "#565279",
      nx - 5,
      212,
      nx - 2,
      top + 13,
      nx + 2,
      top + 13,
      nx + 5,
      212,
    );
    this.rect("#ffd3af", nx + 1, top + 12, 1.25, 85);
    this.rect("#5f536f", nx - 1, top - 41, 2, 43);
    for (let i = 0; i < 5; i++)
      this.rect("#ffb596", nx - 1, top - 40 + 6 * i, 2, 3);
    this.rect("#645779", nx - 4, top - 10, 8, 9);
    this.poly(
      "#58496a",
      nx - 10,
      top,
      nx + 10,
      top,
      nx + 8,
      top + 13,
      nx + 3,
      top + 17,
      nx - 4,
      top + 17,
      nx - 8,
      top + 12,
    );
    this.rect("#ffdfad", nx - 9, top + 3, 18, 2);
    this.rect("#f89875", nx - 8, top + 10, 16, 1.5);
    this.oval("#fff5cf", nx, top - 41, 1.6, 1.6);
    for (let j = 0; j < 2; j++) {
      const x = nx - 33 - j * 13;
      this.line("#6d5674", 1, x - 3, 202, x, 147 + j * 16, x + 3, 202);
    }
    // Backlit apartment blocks, office towers, lit and unlit window bands.
    const tower = (x, y, a, b, col, side, detail) => {
      this.rect(col, x, y, a, b);
      this.rect(side, x + a * 0.76, y, a * 0.24, b);
      this.rect("#ffd1a49c", x, y, a, 1);
      if (this.rand() > 0.4) this.rect(col, x + a * 0.24, y - 3, a * 0.48, 3);
      if (detail) {
        for (let yy = y + 4; yy < y + b - 2; yy += 4.6) {
          this.rect("#182a551f", x + 1, yy, a * 0.72, 1.7);
          for (let xx = x + 2; xx < x + a * 0.8 - 2; xx += 4)
            if (this.rand() < (this.night ? 0.57 : 0.21))
              this.rect(
                this.night
                  ? this.rand() > 0.4
                    ? "#ffde8c"
                    : "#8cdcff"
                  : this.day
                    ? "#eafaff"
                    : "#ffe4a5ca",
                xx,
                yy,
                2,
                1.5,
              );
        }
      }
    };
    for (let j = 0; j < 3; j++) {
      for (let x = -90; x < w + 92;) {
        const a = 7 + this.rand() * (j ? 23 : 14),
          b =
            (17 + this.rand() * 61) *
            (1 - 0.24 * j) *
            (0.31 + Math.abs(x / w - 0.58) * 1.7);
        tower(
          x,
          h - b,
          a,
          b,
          (this.night
            ? ["#41416d", "#262b53", "#151d3f"]
            : this.day
              ? ["#abc8d6", "#92afc8", "#5c7998"]
              : ["#bf8795", "#876786", "#51577c"])[j],
          this.night
            ? "#191f41"
            : this.day
              ? "#d2e2e9"
              : x > sx
                ? "#47466b"
                : "#e09992",
          j > 0,
        );
        x += a + this.rand() * 6;
      }
    }
    const lx = w * 0.843;
    this.poly(
      "#626188",
      lx - 17,
      269,
      lx - 10,
      161,
      lx - 6,
      124,
      lx + 1,
      104,
      lx + 6,
      115,
      lx + 14,
      222,
      lx + 16,
      269,
    );
    this.poly("#ffc299", lx - 15, 265, lx - 6, 126, lx + 1, 104, lx - 2, 252);
    this.line("#efc3b4", 1.2, lx + 1, 104, lx + 6, 240);
    for (let y = 147; y < 241; y += 5)
      this.rect("#fbb9926b", lx - 6, y, 13, 1.3);
    for (let j = 0; j < 16; j++) {
      const x = (j < 8 ? -25 : w - 170) + (j % 8) * 25;
      tower(
        x,
        218 + (j % 4) * 6,
        22,
        74,
        this.night ? "#101c3c" : this.day ? "#6e879e" : "#405072",
        this.night ? "#372a50" : this.day ? "#e4eced" : "#c68285",
        true,
      );
    }
    if (this.night) {
      this.haze(nx, top + 8, 33, "#ff417893", "#ff417800");
      this.haze(lx, 120, 55, "#55ceff77", "#55ceff00");
      this.line("#d6fcff", 1.35, lx - 6, 131, lx + 1, 104, lx + 6, 116);
      this.rect("#f5ffff", nx - 9, top + 3, 18, 2);
      this.rect("#ffbb83", nx - 7, top + 10, 14, 2);
    } else if (!this.day) {
      this.haze(sx, 257, 165, "#ffdf9cab", "#ffb67200");
      this.oval("#fffbdb", sx, 181, 32, 32);
    }
    for (let x = -100; x < w + 90; x += 4) {
      this.oval("#374662", x, 285, 6, 2 + this.rand() * 7);
      if (this.rand() < 0.29) this.rect("#fee9a5", x, 283, 2.3, 1.8);
    }
    this.rect("#303e63", -90, h - 2, w + 180, 3);
    this.rect("#ffe2b9", -90, h, w + 180, 1);
    this.waves = Array.from({ length: 1050 }, () => [
      this.rand(),
      this.rand(),
      this.rand(),
      this.rand() * 6.283,
    ]);
  }
  river(s) {
    const c = this.c,
      w = this.w,
      h = this.horizon,
      t = this.clock,
      shift = -s.camera * 2.4;
    c.drawImage(
      this.sky,
      shift - 80,
      0,
      this.sky.width / this.k,
      this.sky.height / this.k,
    );
    this.rect(this.water, 0, h, w, 434);
    // Invert the actual far bank in narrow moving strips.
    for (let y = 0; y < 155;) {
      const band = 1.2 + y * 0.041;
      c.globalAlpha = 0.87 * (1 - y / 160);
      const offset =
        shift +
        (Math.sin(y * 12.4 + t) + Math.sin(y * 3.3 + t * 1.77)) *
          (2 + y * 0.14);
      c.drawImage(
        this.sky,
        0,
        (h - y * 0.93 - band) * this.k,
        this.sky.width,
        band * this.k,
        offset - 80,
        h + y,
        this.sky.width / this.k,
        band + 0.45,
      );
      y += band;
    }
    c.globalAlpha = 1;
    const sx = this.sunX + shift;
    this.haze(
      sx,
      h + 22,
      181,
      this.night ? "#baadf933" : this.day ? "#b1eaff8c" : "#ffcb78b8",
      "#ff967700",
    );
    c.save();
    c.translate(sx, h);
    c.scale(1, 3.7);
    this.haze(
      0,
      30,
      92,
      this.night ? "#80bef842" : this.day ? "#a6eeff5a" : "#ffb4767a",
      "#ffb86800",
    );
    c.restore();
    for (const [u, v, j, a] of this.waves) {
      const z = (v + s.z * 0.004 + t * 0.008) % 1,
        f = z * z;
      const y = h + f * 439,
        wide = (4 + 37 * j) * (0.49 + 1.55 * f);
      const x =
        ((u * (w + 190) - s.camera * 34 * f + 190) % (w + 190)) -
        95 +
        Math.sin(t + a) * 6;
      const lit = Math.abs(x - sx) < (23 + f * 172) * (j + 0.2);
      const color = lit
        ? "#ffd6a18c"
        : j > 0.72
          ? "#b5ebff48"
          : j > 0.37
            ? "#0c3a682e"
            : "#ffcdca44";
      this.poly(
        color,
        x - wide / 2,
        y,
        x + wide * 0.22,
        y - 1.2 * f - 0.27,
        x + wide / 2,
        y,
        x - wide * 0.12,
        y + 0.4 + 2.3 * f,
      );
    }
    for (let i = 0; i < 162; i++) {
      const q = i / 162,
        phase = 2.15 * i + t * 1.5;
      const x =
        sx +
        Math.sin(i * 17) * (0.45 + Math.cos(i * 3.4) * 0.41) * (58 + 190 * q) +
        Math.sin(phase) * 8;
      const y = h + 3 + q * q * 386 + Math.sin(t * 2 + i) * 2;
      const size = (2 + Math.sin(phase)) * (1 + 4 * q);
      this.oval(
        this.night
          ? "#bfe4ff96"
          : this.day
            ? "#d9ffffd9"
            : i % 3
              ? "#ffe59dc7"
              : "#fffadffe",
        x,
        y,
        size * (1.4 + Math.cos(i * 3)),
        0.38 + size * 0.095,
      );
    }
    if (this.night) {
      for (let i = 0; i < 49; i++) {
        const a = ((i + 0.2) * w) / 49,
          col = ["#ffa3796e", "#40dfff73", "#f068ac6b", "#ffeaa79e"][i % 4];
        for (let j = 0; j < 19; j++) {
          let y = h + 18 + j * (3.5 + 2.5 * Math.cos(i * 88));
          this.rect(
            col,
            a + Math.sin(t * 2 + 4.17 * j + i) * 6,
            y,
            3 + j * 0.5,
            1.45,
          );
        }
      }
      return;
    }
    // Gulls drift independently of the course.
    for (let i = 0; i < 7; i++) {
      let x = w * 0.47 + i * 23 + Math.sin(t * 0.18 + i) * 18,
        y = 94 + Math.sin(i * 2) * 16 + Math.sin(t * 0.54 + i) * 4;
      let a = 2 + Math.sin(i * 3 + t * 3) * 3;
      this.line(
        "#514664",
        1.5,
        x - 6,
        y - a,
        x - 2.7,
        y - a * 0.8,
        x,
        y,
        x + 3,
        y - a * 0.9,
        x + 6,
        y - a,
      );
    }
  }
  project(x, z, y = 0) {
    const m = this.f / Math.max(0.01, z + this.back);
    return [
      this.mid + (x - this.camera) * m,
      this.horizon + (this.eye - y) * m,
      m,
    ];
  }
  bridge(d, index) {
    if (d + this.back < 2 || d > 390) return;
    const [x, y, m] = this.project(0, d),
      c = this.c;
    const beam = y - 11 * m,
      step = 42 * m,
      red = this.night ? "#553464" : index % 2 ? "#337e91" : "#b44b43",
      lit = this.night
        ? index % 2
          ? "#49dbfb"
          : "#ff8688"
        : index % 2
          ? "#8dcdd0"
          : "#ff865c";
    c.save();
    c.globalAlpha = Math.min(1, 1.53 - d * 0.0038);
    // Open channel in the centre. All supports are beyond the racing lanes.
    for (let p = -Math.ceil(this.w / step) - 1; p <= this.w / step + 1; p++) {
      const a = x + (p - 0.5) * step;
      if (a > this.w || a + step < 0) continue;
      if (beam > 0) {
        this.rect("#1f416047", a, y, 2.6 * m, 12 * m);
        this.rect("#77576d", a - 1.6 * m, beam, 3.2 * m, y - beam);
        this.rect("#ecac87", a + 1.1 * m, beam, 0.6 * m, y - beam);
        this.rect("#493c58", a - 2.35 * m, y - 1.6 * m, 4.7 * m, 1.7 * m);
        this.poly(
          "#423951",
          a - 4 * m,
          beam,
          a + 4 * m,
          beam,
          a + 1.5 * m,
          beam + 3 * m,
          a - 1.5 * m,
          beam + 3 * m,
        );
      }
      let prev = beam;
      for (let i = 1; i <= 12; i++) {
        const next = beam - (1.3 + 7.2 * Math.sin((Math.PI * i) / 12)) * m,
          b = a + (step * i) / 12;
        this.line(
          "#69364f",
          0.55 * m,
          b - step / 12,
          prev + 0.28 * m,
          b,
          next + 0.28 * m,
        );
        this.line(red, 0.58 * m, b - step / 12, prev, b, next);
        this.line(
          lit,
          0.15 * m,
          b - step / 12,
          prev - 0.22 * m,
          b,
          next - 0.22 * m,
        );
        this.line(red, 0.18 * m, b, next, b, beam);
        this.line(
          red,
          0.18 * m,
          b - step / 12,
          i % 2 ? prev : beam,
          b,
          i % 2 ? beam : next,
        );
        if (i % 3 === 1) {
          this.line(
            "#423856",
            0.12 * m,
            b,
            beam,
            b,
            beam - 3.3 * m,
            b - 0.8 * m,
            beam - 3.6 * m,
          );
          this.oval("#ffe2a4", b - 0.8 * m, beam - 3.6 * m, 0.24 * m, 0.15 * m);
        }
        if (this.night && next > 0) {
          this.line(lit, 0.26 * m, b - step / 12, prev, b, next);
          this.oval("#fff3bd", b, next, 0.19 * m, 0.19 * m);
          this.oval("#f9feff", b, beam - 0.2 * m, 0.14 * m, 0.14 * m);
          this.haze(b, beam, 0.94 * m, "#ffbe6499", "#ffc47000");
        }
        prev = next;
      }
    }
    if (this.night && beam > 0) {
      for (let j = 0; j < 50; j++) {
        const px = ((j + 0.5) * this.w) / 50;
        for (let k = 0; k < 12; k++) {
          c.globalAlpha = (1 - k / 14) * 0.34;
          this.rect(
            j % 3 ? lit : "#ffaa5c",
            px + Math.sin(64 * k + this.clock * 2.5 + j) * 3,
            y + k * m * 0.53,
            4 + 0.6 * k,
            0.22 * m,
          );
        }
      }
      c.globalAlpha = 1;
    }
    this.rect("#392e4b", 0, beam, this.w, 1.4 * m);
    this.rect(red, 0, beam - 0.18 * m, this.w, 0.84 * m);
    this.rect(lit, 0, beam - 0.3 * m, this.w, 0.18 * m);
    for (let i = 0; i < 5; i++) {
      let car = (((i * 79 + this.clock * 9) % 305) - 152) * m + x;
      this.rect(
        i % 2 ? "#eee5de" : "#595876",
        car,
        beam - 1.12 * m,
        3 * m,
        0.75 * m,
      );
    }
    c.restore();
  }
  buoy(x, z, side, gate = false) {
    if (z < -7 || z > 145) return;
    const [a, b, m] = this.project(x, z, this.level(x, z)),
      c = this.c;
    if (a < -m || a > this.w + m || b > 720 + 2 * m) return;
    c.save();
    c.translate(a, b);
    c.scale(m, m);
    const color = gate ? "#ffab0c" : side < 0 ? "#ee5342" : "#4de4d4";
    this.oval("#072e5380", 0, 0.05, 0.48, 0.13);
    this.oval("#f2f8fbb8", 0, 0.01, 0.39, 0.085);
    this.oval("#0b395f", 0, -0.09, 0.31, 0.14);
    this.poly(
      color,
      -0.3,
      -0.13,
      -0.17,
      -0.59,
      0.17,
      -0.59,
      0.3,
      -0.13,
      0.15,
      -0.08,
      -0.2,
      -0.08,
    );
    this.rect("#ffffdf", -0.227, -0.39, 0.45, 0.104);
    this.oval(color, 0, -0.58, 0.175, 0.06);
    this.line("#fff9bd", 0.03, -0.135, -0.54, -0.2, -0.18);
    if (gate) {
      this.rect("#523944", -0.027, -2.1, 0.054, 1.63);
      this.poly(
        "#ff9415",
        0,
        -2.1,
        side * 0.92,
        -1.92,
        side * 0.8,
        -1.38,
        0,
        -1.52,
      );
      this.line(
        "#fff6d1",
        0.08,
        side * 0.25,
        -1.89,
        side * 0.47,
        -1.75,
        side * 0.25,
        -1.67,
      );
      this.oval("#fff3ac", 0, -2.11, 0.065, 0.065);
    }
    c.restore();
  }
  gate(g, z) {
    if (z < -5 || z > 120) return;
    const [a, b, m] = this.project(g.x, z, this.level(g.x, z));
    let c = this.c;
    c.save();
    c.globalAlpha = Math.max(0.1, Math.min(1, (z + 5) / 5));
    this.buoy(g.x - 1.92, z, -1, true);
    this.buoy(g.x + 1.92, z, 1, true);
    this.line(
      "#ffcc36",
      Math.max(1, m * 0.034),
      a - 1.78 * m,
      b,
      a + 1.78 * m,
      b,
    );
    for (let i = 0; i < 3; i++) {
      let p = this.project(g.x, z - 1.7 + i * 0.54);
      this.line(
        i === 1 ? "#fffadd" : "#ffcd35",
        Math.max(2, p[2] * 0.075),
        p[0] - 0.66 * p[2],
        p[1],
        p[0],
        p[1] - 0.142 * p[2],
        p[0] + 0.66 * p[2],
        p[1],
      );
    }
    if (z > 5) {
      const y = b - 2.3 * m + Math.sin(this.clock * 3) * 2;
      c.save();
      c.translate(a, y);
      c.scale(1, 1);
      this.poly("#ffb000", 0, -10, 9, 0, 0, 10, -9, 0);
      this.line("#fff8cb", 1.5, 0, -10, 9, 0, 0, 10, -9, 0, 0, -10);
      this.poly("#fff", -1, -6, 4, -6, 0.8, -1, 4, -1, -3, 6, -1, 1, -4, 1);
      c.restore();
    }
    c.restore();
  }
  finish(d) {
    if (d > 125 || d < -7) return;
    const [x, y, m] = this.project(0, d),
      c = this.c;
    for (let i = -16; i < 16; i++)
      for (let j = 0; j < 2; j++) {
        const [a, b, u] = this.project(i * 0.55, d + j * 0.55),
          [a2, b2, u2] = this.project(i * 0.55, d + (j + 1) * 0.55);
        this.poly(
          (i + j) % 2 ? "#f2faf7c9" : "#0a1b46ba",
          a,
          b,
          a + 0.56 * u,
          b,
          a2 + 0.56 * u2,
          b2,
          a2,
          b2,
        );
      }
    for (const dir of [-1, 1]) {
      this.rect("#f7faff", x + dir * 8.8 * m, y - 6.3 * m, 0.12 * m, 6.3 * m);
      this.buoy(dir * 8.8, d, dir);
    }
    const h = y - 6.3 * m;
    this.rect("#183063", x - 8.8 * m, h, m * 17.71, m * 1.58);
    c.save();
    c.font = "800 " + 1.24 * m + "px P";
    c.textAlign = "center";
    c.fillStyle = "#fffcf2";
    c.fillText("FINISH", x, h + 1.22 * m);
    c.restore();
    for (let j = 0; j < 3; j++)
      for (let i = -16; i < 16; i++)
        if (Math.abs(i) > 5 && (j + i) % 2 === 0)
          this.rect(
            "#fcf3d6",
            x + i * 0.53 * m,
            h + j * 0.53 * m,
            0.54 * m,
            0.54 * m,
          );
  }
  stroke(s, o) {
    if (this.clock - this.lastSplash < 0.043) return;
    this.lastSplash = this.clock;
    const dir = o.side;
    for (let j = 0; j < 12; j++)
      this.drops.push({
        x: o.x,
        z: o.z,
        y: o.water + 0.04,
        v: 1 + Math.random() * 2.3,
        dx: dir * (0.3 + Math.random() * 1.9),
        dz: -0.55 - Math.random() * 2,
        size: 0.009 + Math.random() * 0.024,
      });
  }
  wake(i, s, b, depth) {
    let trail = this.trails[i];
    if (!trail.length || b.z - trail[0].z > 0.115)
      trail.unshift({ z: b.z, x: b.x });
    if (trail.length > 105) trail.length = 105;
    if (trail.length < 2 || depth < -5) return;
    const c = this.c;
    for (let side of [-1, 1]) {
      let prev = null;
      for (let j = 1; j < trail.length; j++) {
        const p = trail[j],
          dz = b.z - p.z;
        if (p.z - s.z < -7) break;
        const u =
          p.x +
          side * (1.06 + dz * 0.21 + Math.sin(j * 0.33 + b.phase) * 0.045);
        const [x, y, m] = this.project(u, p.z - s.z, this.level(u, p.z - s.z));
        if (x < -50 || x > this.w + 50) continue;
        c.globalAlpha =
          Math.max(0, (1 - j / 100) * 0.78) *
          Math.min(1, i === 0 ? s.velocity / 4 : 1);
        if (prev) {
          this.poly(
            "#94daebc2",
            x,
            y,
            prev[0],
            prev[1],
            prev[0] - side * prev[2],
            prev[1],
            x - side * m * (0.18 + dz * 0.07),
            y,
          );
          this.line(
            "#e5ffffda",
            m * (0.021 + 0.02 * Math.sin(4 * j)),
            prev[0],
            prev[1],
            x,
            y,
          );
        }
        prev = [x, y, m * (0.18 + dz * 0.07)];
        this.oval(
          "#8bdfed",
          x,
          y,
          (0.04 + dz * 0.021) * m,
          0.028 * m,
          side * 0.12,
        );
        if (j % 2)
          this.oval(
            "#f0fff9",
            x + side * 0.098 * Math.cos(7 * j) * m,
            y,
            (0.025 + dz * 0.011) * m,
            0.025 * m,
            side * 0.13,
          );
        if (j % 3 === 1)
          this.oval("#b6f2fe", x - side * 0.22 * m, y, 0.056 * m, 0.025 * m);
      }
      c.globalAlpha = 1;
    }
  }
  boat(i, b, s) {
    const d = b.z - s.z;
    if (d < -4.7 || d > 165) return;
    this.wake(i, s, b, d);
    const [x, y, m] = this.project(b.x, d);
    if (x < -m * 3 || x > this.w + 3 * m) return;
    const c = this.c,
      paint = ["#f44026", "#7054e7", "#04a796"][i],
      shade = ["#95192a", "#382b7a", "#02646e"][i];
    const glint = ["#ffac65", "#c7baff", "#8aeedd"][i],
      ink = "#11243b",
      white = "#fff3d7";
    const sin = Math.sin,
      cos = Math.cos,
      sy = sin(b.yaw),
      cy = cos(b.yaw),
      sr = sin(b.roll),
      cr = cos(b.roll),
      sp = sin(b.pitch),
      cp = cos(b.pitch);
    // Rotate local hull coordinates around all three axes before projection.
    const P = (u, v, h) => {
      let xx = u * cr - h * sr,
        yy = h * cr + u * sr;
      const zz = v * cp - yy * sp;
      yy = v * sp + yy * cp;
      return this.project(
        b.x + cy * xx + sy * zz,
        d + cy * zz - sy * xx,
        b.heave + yy,
      ).slice(0, 2);
    };
    const points = (vs) => vs.flatMap((p) => P(...p));
    const face = (color, ...vs) => this.poly(color, ...points(vs));
    const edge = (color, width, ...vs) =>
      this.line(color, m * width, ...points(vs));
    const rim = (color, width, z0, z1, h, start, end) => {
      face(color, [-start, z0, h], [start, z0, h], [end, z1, h], [-end, z1, h]);
      if (width) edge(ink, width, [-start, z0, h], [start, z0, h]);
    };
    c.save();
    c.lineCap = "round";
    c.lineJoin = "round";
    this.oval("#062a4b75", x, y + 0.22 * m, 1.12 * m, 0.63 * m);
    for (let j = 0; j < 12; j++) {
      const p = P(0, -1.83, -0.03 - j * 0.041),
        f = 1 - j / 12;
      c.globalAlpha = 0.18 * f;
      this.oval(
        paint,
        p[0] + Math.sin(j * 7 + this.clock) * 5,
        p[1],
        m * (0.71 + 0.2 * Math.sin(j)),
        0.021 * m,
      );
    }
    c.globalAlpha = 1;
    // A hollow, flared hull. The floor sits below both gunwales.
    const outline = [
      [-0.74, -1.94],
      [-1.04, -1.52],
      [-1.13, 0.76],
      [-0.82, 1.68],
      [0, 2.38],
      [0.82, 1.68],
      [1.13, 0.76],
      [1.04, -1.52],
      [0.74, -1.94],
    ];
    const ring = (q, h) =>
      outline.map(([u, v]) => [u * q, v * q, h + Math.max(0, v - 1) * 0.16]);
    const skin = ring(1, 0.49),
      inside = ring(0.84, 0.45),
      base = ring(0.72, 0.12),
      bottom = ring(0.91, -0.035);
    face(ink, ...bottom);
    face(shade, ...skin);
    face(ink, ...inside);
    for (let k = 1; k < inside.length; k++)
      face(
        k === 4 || k === 5 ? white : "#324054",
        inside[k - 1],
        inside[k],
        base[k],
        base[k - 1],
      );
    face("#614132", ...base);
    for (let k = 0; k < 11; k++) {
      const z = -1.52 + k * 0.207;
      rim(k % 2 ? "#c78a56" : "#d99a5f", 0, z, z + 0.178, 0.135, 0.75, 0.75);
      edge("#efbf86", 0.012, [-0.73, z + 0.16, 0.14], [0.73, z + 0.16, 0.14]);
    }
    // Raised inboard wall. The keyboard feet rest on the deck at z=-.25;
    // the rear top edge meets the wall at z=.31, at a 29-degree recline.
    const wall = [
      [-0.944, 0.31, 0.14],
      [0.944, 0.31, 0.14],
      [0.944, 0.31, 1.19],
      [-0.944, 0.31, 1.19],
    ];
    face("#142239", ...wall);
    face(
      shade,
      [-0.94, 0.31, 1.19],
      [0.94, 0.31, 1.19],
      [0.91, 0.51, 1.18],
      [-0.91, 0.51, 1.18],
    );
    edge(paint, 0.089, wall[3], wall[2]);
    edge(glint, 0.019, [-0.94, 0.32, 1.23], [0.94, 0.32, 1.23]);
    for (let side of [-1, 1]) {
      edge(
        "#b7c6cb",
        0.072,
        [side * 0.887, 0.3, 1.15],
        [side * 0.887, 0.3, 0.44],
        [side * 0.808, -0.65, 0.14],
      );
      edge(
        "#091a2d",
        0.042,
        [side * 0.84, 0.29, 0.88],
        [side * 0.84, 0.29, 0.18],
      );
    }
    rim("#361d29ac", 0, -0.24, -0.67, 0.146, 0.81, 0.69);
    const K = (u, v, t = 0) => [
      u,
      -0.25 + v * 0.56 - t * 0.87,
      0.15 + v + 0.49 * t,
    ];
    const slab = (col, x0, x1, y0, y1, h) =>
      face(col, K(x0, y0, h), K(x1, y0, h), K(x1, y1, h), K(x0, y1, h));
    // Thick bezel in the same plane as the backrest contact points.
    slab(ink, -0.843, 0.843, 0, 1, 0);
    face(
      "#5c6778",
      K(-0.843, 0),
      K(0.843, 0),
      K(0.843, 0, 0.096),
      K(-0.843, 0, 0.096),
    );
    for (const dir of [-1, 1])
      face(
        "#65758b",
        K(dir * 0.843, 0),
        K(dir * 0.843, 1),
        K(dir * 0.843, 1, 0.096),
        K(dir * 0.843, 0, 0.096),
      );
    slab(white, -0.841, 0.841, 0, 1, 0.096);
    slab("#142741", -0.793, 0.793, 0.055, 0.941, 0.099);
    const rows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM", ""];
    for (let j = 0; j < 4; j++) {
      let xx = [-0.768, -0.694, -0.538, -0.755][j];
      const v = 0.739 - 0.217 * j;
      for (let k = 0; k < [10, 9, 7, 5][j]; k++) {
        const ch = rows[j][k] || "",
          key = ch ? "Key" + ch : j === 3 && k === 2 ? "Space" : "";
        const down = i
          ? (ch === "F" && b.oars[0].wet) || (ch === "J" && b.oars[1].wet)
          : key &&
            (s.pressed.has(key) ||
              (s.lastKey === key && s.time - s.lastTap < 0.1));
        const mark = ch === "F" || ch === "J",
          w = j === 3 ? (k === 2 ? 0.786 : 0.16) : 0.139,
          xx1 = xx + w,
          cap = down ? 0.115 : 0.162;
        slab(mark ? shade : "#a0aec1", xx, xx1, v - 0.024, v + 0.18, 0.111);
        slab(
          down ? "#ffcb35" : mark ? paint : j === 3 ? "#c1d4de" : "#fffcf1",
          xx,
          xx1,
          v,
          v + 0.172,
          cap,
        );
        if (m > 46 && ch) {
          const a = P(...K(xx + 0.5 * w, v + 0.087, cap)),
            t = P(...K(xx1, v + 0.087, cap));
          c.save();
          c.translate(...a);
          c.rotate(Math.atan2(t[1] - a[1], t[0] - a[0]));
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillStyle = mark && !down ? white : ink;
          c.font = "790 " + 0.099 * m + "px P";
          c.fillText(ch, 0, 0);
          c.restore();
        }
        xx += w + 0.015;
      }
    }
    for (const dir of [-1, 1]) {
      slab(
        !i &&
          (s.pressed.has(dir < 0 ? "ArrowLeft" : "ArrowRight") ||
            s.pressed.has(dir < 0 ? "KeyA" : "KeyD"))
          ? "#ffde5c"
          : "#627990",
        dir * 0.59,
        dir * 0.77,
        0.312,
        0.484,
        0.148,
      );
      edge(
        ink,
        0.055,
        [dir * 0.64, -0.35, 0.24],
        [dir * 0.64, -0.49, 0.146],
        [dir * 0.64, -0.58, 0.146],
      );
    }
    // Hull shell and lip are painted in front of the inset deck.
    for (let k = 1; k < skin.length; k++) {
      const near = k < 3 || k > 6;
      if (near) face(shade, skin[k - 1], skin[k], bottom[k], bottom[k - 1]);
      if (near) {
        face(paint, skin[k - 1], skin[k], inside[k], inside[k - 1]);
        edge(glint, 0.023, skin[k - 1], skin[k]);
        edge(white, 0.028, inside[k - 1], inside[k]);
      }
    }
    for (const side of [-1, 1]) {
      for (let q = 0; q < 3; q++) {
        let v = -1.2 + 0.21 * q;
        edge(
          white,
          0.063,
          [side * 0.89, v, 0.47],
          [side * 1.06, v + 0.084, 0.51],
        );
      }
    }
    const t = skin[0],
      r = skin.at(-1),
      l = bottom[0],
      a = bottom.at(-1);
    face(shade, t, r, a, l);
    face(paint, t, r, [0.7, -1.85, 0.16], [-0.7, -1.85, 0.16]);
    face(paint, t, r, inside.at(-1), inside[0]);
    edge(glint, 0.04, t, r);
    edge(white, 0.04, inside[0], inside.at(-1));
    edge("#143348", 0.045, l, a);
    for (const side of [-1, 1]) {
      edge(
        white,
        0.044,
        [side * 0.56, -1.935, 0.43],
        [side * 0.44, -1.854, 0.18],
      );
      edge(
        white,
        0.044,
        [side * 0.44, -1.935, 0.43],
        [side * 0.32, -1.854, 0.18],
      );
    }
    let badge = P(0, -1.911, 0.33);
    c.fillStyle = white;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "900 " + 0.23 * m + "px P";
    c.fillText(["07", "12", "03"][i], ...badge);
    // Drive shafts start on the keyboard and articulate around paired oarlocks.
    for (const o of b.oars) {
      const side = o.side,
        lock = [side * 1.045, -0.48, 0.545],
        tip = [side * 2.205, o.sweep - 0.48, 0.055 + o.lift];
      const shaft = (n) => lock.map((p, k) => p + n * (tip[k] - p));
      const joint = shaft(-0.29);
      edge(ink, 0.076, K(side * 0.67, 0.25, 0.17), joint, shaft(1.03));
      edge("#d6dfde", 0.032, joint, shaft(0.69));
      const handle = P(...joint),
        pivot = P(...lock);
      this.oval(ink, ...handle, 0.078 * m, 0.078 * m);
      this.oval(glint, ...handle, 0.049 * m, 0.049 * m);
      this.oval(ink, ...pivot, 0.103 * m, 0.081 * m);
      this.oval(white, ...pivot, 0.068 * m, 0.05 * m);
      const blade = (n, h) => {
        let q = shaft(n);
        q[2] += h;
        return q;
      };
      face(
        "#12203b",
        blade(0.6, 0),
        blade(0.74, 0.116),
        blade(1.09, 0.137),
        blade(1.13, -0.075),
        blade(0.8, -0.11),
      );
      face(
        paint,
        blade(0.82, 0.12),
        blade(0.9, 0.13),
        blade(0.96, -0.086),
        blade(0.88, -0.102),
      );
      edge("#8abfd6", 0.018, blade(0.77, 0.11), blade(1.07, 0.13));
      if (o.wet) {
        const end = P(...shaft(0.99));
        this.oval("#e2f9ffce", end[0], end[1] - 0.09 * m, 0.22 * m, 0.037 * m);
      }
    }
    c.restore();
  }
  draw(s, dt, motion) {
    if (!this.size(s.length)) return;
    const c = this.c;
    if (motion || s.mode === "racing") this.clock += dt;
    const racing = motion ? Math.min(1, s.time / 1.35) : 1;
    this.back = 9.5 - 0.8 * racing;
    this.eye = 3.61 - 0.56 * racing;
    this.f = 610 + 50 * racing;
    this.camera = s.camera;
    this.level = (x, z) => (motion ? Hull.water(x, z + s.z, s.waterTime) : 0);
    this.river(s);
    for (let [i, bridge] of [145, 393, 735, 944].entries())
      if (bridge < s.length) this.bridge(bridge - s.z, i);
    for (let d = Math.ceil((s.z + 130) / 9) * 9; d > s.z - 8; d -= 9) {
      for (let dir of [-1, 1]) this.buoy(dir * 9.4, d - s.z, dir);
    }
    this.finish(s.length - s.z);
    for (let j = s.gates.length - 1; j >= 0; j--)
      this.gate(s.gates[j], s.gates[j].d - s.z);
    for (let i = 0; i < 2; i++) this.boat(i + 1, s.rivals[i], s);
    this.boat(0, s, s);
    if (motion) {
      for (let p of this.drops) {
        p.x += p.dx * dt;
        p.z += p.dz * dt;
        p.v -= 9.81 * dt;
        p.y += p.v * dt;
        if (p.y < this.level(p.x, p.z - s.z) || p.z - s.z < -6) continue;
        const [x, y, m] = this.project(p.x, p.z - s.z, p.y);
        this.oval("#effcffe6", x, y, p.size * m, p.size * m * 0.66);
      }
      if (s.boost > 0 && s.mode === "racing") {
        for (let i = 0; i < 20; i++) {
          const side = i % 2 ? 1 : -1,
            q = (i * 0.471 + this.clock * 1.45) % 1,
            x = this.mid + side * this.w * (0.26 + q * 0.26),
            y = 355 + ((i * 27) % 260) * q;
          this.line("#d3fbff68", 1 + q, x, y, x + side * q * 64, y + q * 21);
        }
      }
    }
    this.drops = motion
      ? this.drops.filter(
          (p) => p.y >= this.level(p.x, p.z - s.z) && p.z - s.z >= -6,
        )
      : [];
  }
}
