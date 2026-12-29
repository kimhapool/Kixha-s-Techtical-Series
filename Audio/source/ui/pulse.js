const Pulse = (() => {
  const songs = [
    {
      name: "Afterglow",
      bpm: 96,
      root: 48,
      chords: [0, -5, -3, -7],
      steps: [0, 1, 2, 3, 2, 1, 3, 0, 1, 3, 0, 1, 2, 3, 1, 2],
    },
    {
      name: "Night Drive",
      bpm: 120,
      root: 50,
      chords: [-3, -5, 0, -7],
      steps: [1, 2, 0, 2, 3, 1, 3, 0, 2, 1, 3, 2, 0, 1, 0, 3],
    },
    {
      name: "Supernova",
      bpm: 144,
      root: 52,
      chords: [0, -7, -3, -5],
      steps: [2, 0, 3, 1, 2, 1, 0, 3, 1, 3, 2, 0, 2, 3, 1, 0],
    },
  ];
  const letters = "DFJK",
    colors = ["#68f3ff", "#ae9eff", "#ff99d8", "#68f3ff"];
  let g;
  function view() {
    return (
      '<section id="pulse"><canvas aria-label="리듬 라인 · D F J K"></canvas><div id="plTop"><label>' +
      svg("Volume2", 16) +
      '<input type="range" min="0" max="100" value="' +
      read("rhythmVol", 50) +
      '" aria-label="음악 음량"><output></output></label><button data-a="a-pause" aria-label="일시 정지" hidden>' +
      svg("Pause", 18) +
      '</button></div><div id="plMenu"></div></section>'
    );
  }
  function menu(mode) {
    const s = g.song;
    g.mode = mode;
    g.last = -Infinity;
    if (mode !== "run") g.sky = null;
    const next = (a, name) =>
      '<button data-a="a-' + a + '">' + name + "</button>";
    $("#plMenu").hidden = mode === "run";
    $("#plTop button").hidden = mode !== "run";
    $("#plMenu").innerHTML =
      mode === "run"
        ? ""
        : "<h1>" +
          {
            start: "리듬 라인",
            paused: "일시 정지",
            result: g.score.toLocaleString("ko-KR") + " 점",
          }[mode] +
          "</h1>" +
          (mode === "start"
            ? '<div class="plTune">' +
              next("prev", svg("ChevronLeft", 18)) +
              "<b>" +
              s.name +
              "<small>" +
              s.bpm +
              " BPM</small></b>" +
              next("next", svg("ChevronRight", 18)) +
              "</div>"
            : mode === "result"
              ? "<p>" +
                s.name +
                " · 정확도 " +
                (g.score / g.notes.length / 10).toFixed(1) +
                "% · " +
                g.max +
                " 콤보</p>"
              : "<p>" +
                s.name +
                " · " +
                g.score.toLocaleString("ko-KR") +
                " 점</p>") +
          '<div class="plRow">' +
          (mode === "start" ? "" : next("select", "곡 선택")) +
          next(
            mode === "paused" ? "resume" : "start",
            mode === "paused"
              ? "계속"
              : mode === "start"
                ? "시작"
                : "다시 하기",
          ) +
          "</div>";
    ["prev", "next"].forEach((a, i) =>
      $("#plMenu [data-a=a-" + a + "]")?.setAttribute(
        "aria-label",
        i ? "다음 곡" : "이전 곡",
      ),
    );
  }
  function chart() {
    const out = [],
      s = g.song;
    for (let b = 0; b < 48; b++) {
      const lane = s.steps[(b + Math.floor(b / 16) * 3) % 16];
      out.push({ b, lane });
      if (
        (g.track > 0 && b % 4 === 1) ||
        (g.track === 2 && b % 4 === 3 && b < 47)
      )
        out.push({ b: b + 0.5, lane: (lane + 2) % 4 });
    }
    return out;
  }
  function songEngine() {
    const { ctx: c, gain, song: s, notes, beat, zero } = g;
    const noise = c.createBuffer(
      1,
      Math.ceil(c.sampleRate * 0.16),
      c.sampleRate,
    );
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const freq = (m) => 440 * 2 ** ((m - 69) / 12);
    function voice(t, type, hz, v, len, end, pan = 0) {
      const n = type ? c.createOscillator() : c.createBufferSource(),
        a = c.createGain(),
        p = c.createStereoPanner();
      if (type) {
        n.type = type;
        n.frequency.value = hz;
        if (end) {
          n.frequency.setValueAtTime(hz, t);
          n.frequency.exponentialRampToValueAtTime(end, t + len * 0.76);
        }
      } else n.buffer = noise;
      a.gain.setValueAtTime(0, t);
      a.gain.linearRampToValueAtTime(v, t + 0.006);
      a.gain.exponentialRampToValueAtTime(0.00001, t + len);
      p.pan.value = pan;
      n.connect(a).connect(p).connect(gain);
      n.start(t);
      n.stop(t + len + 0.01);
    }
    let i = 0,
      j = 0;
    function schedule() {
      const until = c.currentTime + 1.1;
      while (i < 96 && zero + (i * beat) / 2 < until) {
        const b = i / 2,
          t = zero + b * beat,
          root = s.root + s.chords[Math.floor(b / 4) % 4];
        if (i % 2 === 0) {
          voice(t, "sine", 152, 0.73, 0.27, 45);
          voice(t + 0.006, "triangle", freq(root - 12), 0.36, beat * 1.55);
          if (b % 2) voice(t, null, 0, 0.23, 0.135);
          if (b % 4 === 0)
            for (const m of [0, 7, 15])
              voice(t, "triangle", freq(root + m), 0.14, beat * 5);
        } else voice(t, null, 0, 0.105, 0.065, 0, i % 4 === 1 ? 0.25 : -0.25);
        i++;
      }
      while (j < notes.length && zero + notes[j].b * beat < until) {
        const { b, lane } = notes[j++],
          t = zero + b * beat,
          root = s.root + s.chords[Math.floor(b / 4) % 4],
          f = freq(root + 12 + [0, 3, 7, 12][lane]);
        voice(t, "triangle", f, 0.38, beat * 1.25, 0, (lane - 1.5) * 0.22);
        voice(t, "sine", f * 2, 0.085, 0.22);
        voice(
          t + 0.75 * beat,
          "sine",
          f,
          0.09,
          beat * 0.7,
          0,
          (1.5 - lane) * 0.28,
        );
      }
    }
    schedule();
    g.timer = setInterval(schedule, 125);
  }
  function mute() {
    clearInterval(g.timer);
    g.ctx?.close().catch(() => {});
    g.ctx = null;
  }
  async function start() {
    mute();
    const state = g;
    try {
      const c = (g.ctx = new AudioContext({ latencyHint: "interactive" }));
      g.gain = c.createGain();
      g.gain.connect(c.destination);
      g.gain.gain.value = +$("#plTop input").value * 0.0018;
      await c.resume();
      if (state !== g || c !== g.ctx) return;
      Object.assign(g, {
        beat: 60 / g.song.bpm,
        notes: chart(),
        zero: c.currentTime + 1.9,
        score: 0,
        combo: 0,
        max: 0,
        bursts: [],
        stamp: -1,
        flash: [-1, -1, -1, -1],
      });
      songEngine();
      menu("run");
      if (document.hidden) pause();
    } catch {
      if (g === state) {
        mute();
        menu("start");
        toast("기본 출력 장치를 확인하세요.");
      }
    }
  }
  function pause() {
    if (g.mode === "run") {
      menu("paused");
      g.ctx.suspend().catch(() => {});
    }
  }
  function action(a) {
    if (a === "pause") pause();
    if (a === "resume" && g.mode === "paused") {
      g.ctx.resume().catch(() => {});
      menu("run");
    }
    if (a === "start") start();
    if (a === "select") {
      mute();
      menu("start");
    }
    if (a === "next" || a === "prev") {
      g.track = (g.track + (a === "next" ? 1 : 2)) % 3;
      g.song = songs[g.track];
      menu("start");
    }
  }
  function now() {
    return (
      g.ctx.currentTime - g.zero - Math.min(0.18, g.ctx.outputLatency || 0)
    );
  }
  function judge(n, points) {
    n.done = true;
    g.combo = points ? g.combo + 1 : 0;
    g.score += points;
    g.max = Math.max(g.max, g.combo);
    g.word = points === 1000 ? "Perfect" : points ? "Good" : "Miss";
    g.stamp = performance.now();
    if (points) {
      const c = g.ctx,
        n = c.createOscillator(),
        a = c.createGain(),
        t = c.currentTime;
      n.frequency.value = points === 1000 ? 1318.5 : 880;
      a.gain.setValueAtTime(0, t);
      a.gain.linearRampToValueAtTime(0.075, t + 0.004);
      a.gain.exponentialRampToValueAtTime(0.00001, t + 0.096);
      n.connect(a).connect(g.gain);
      n.start(t);
      n.stop(t + 0.1);
    }
    if (points && g.motion)
      for (let i = 0; i < 17; i++)
        g.bursts.push({
          lane: n.lane,
          start: g.stamp,
          x: Math.random() - 0.5,
          y: Math.random() * 0.25 + 0.06,
        });
  }
  function hit(lane) {
    if (g.mode !== "run") return;
    const t = now();
    g.flash[lane] = performance.now();
    const n = g.notes.find(
      (n) => !n.done && n.lane === lane && Math.abs(n.b * g.beat - t) <= 0.153,
    );
    if (n) judge(n, Math.abs(n.b * g.beat - t) <= 0.071 ? 1000 : 600);
    else if (t > -0.153) {
      g.combo = 0;
      g.stamp = performance.now();
      g.word = "Miss";
      g.score = Math.max(0, g.score - 150);
    }
  }
  function enter() {
    const cv = $("#pulse canvas"),
      events = new AbortController();
    g = {
      score: 0,
      cv,
      events,
      pen: cv.getContext("2d", { alpha: false }),
      motion: motionOK(),
      track: 0,
      song: songs[0],
    };
    const on = (el, k, f) =>
      el.addEventListener(k, f, { signal: events.signal });
    on(window, "keydown", (e) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      const lane = ["KeyD", "KeyF", "KeyJ", "KeyK"].indexOf(e.code);
      if (lane >= 0) hit(lane);
      if (e.code === "Escape") action(g.mode === "run" ? "pause" : "resume");
    });
    on(window, "blur", pause);
    on(document, "visibilitychange", () => {
      if (document.hidden) pause();
    });
    on(cv, "pointerdown", (e) => {
      const r = cv.getBoundingClientRect(),
        i = Math.floor((e.clientX - r.left - r.width / 2) / g.pad + 2);
      if (i >= 0 && i < 4 && e.clientY - r.top > r.height * 0.6) hit(i);
    });
    const slider = $("#plTop input");
    const level = () => {
      const v = +slider.value;
      $("#plTop output").textContent = v + "%";
      write("rhythmVol", v);
      if (g.ctx)
        g.gain.gain.setTargetAtTime(v * 0.0018, g.ctx.currentTime, 0.015);
    };
    on(slider, "input", level);
    level();
    menu("start");
    frame(performance.now());
  }
  function leave() {
    g.events.abort();
    cancelAnimationFrame(g.frame);
    mute();
    g = null;
  }
  function gradient(p, y1, y2, stops) {
    const f = p.createLinearGradient(0, y1, 0, y2);
    stops.forEach((color, i) => f.addColorStop(i / (stops.length - 1), color));
    return f;
  }
  function halo(p, x, y, r, color) {
    const f = p.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, color);
    f.addColorStop(1, color.slice(0, 7) + "00");
    p.fillStyle = f;
    p.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function landscape(w, h, d) {
    const cv = document.createElement("canvas");
    cv.width = w * d;
    cv.height = h * d;
    const p = cv.getContext("2d"),
      cx = w / 2,
      sea = h * 0.363,
      rad = Math.min(h * 0.134, w * 0.177);
    p.scale(d, d);
    let seed = 129;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    p.fillStyle = gradient(p, 0, sea, [
      "#090a28",
      "#2f2064",
      "#98428c",
      "#ff816d",
      "#ffe297",
    ]);
    p.fillRect(0, 0, w, h);
    halo(p, cx, sea, rad * 2.55, "#ff9342db");
    for (let i = 0; i < 640; i++) {
      const x = rand() * w,
        y = rand() * sea,
        r = rand() ** 4 * 0.95 + 0.22;
      p.fillStyle = "#ffffff99";
      p.fillRect(x, y, r, r);
      if (i % 32 === 0) halo(p, x, y, 5, "#a9eeff72");
    }
    p.save();
    p.translate(cx, sea - rad * 0.93);
    p.beginPath();
    p.arc(0, 0, rad, 0, 7);
    p.clip();
    p.fillStyle = gradient(p, -rad, rad, ["#fffddd", "#ffe88e", "#ff8063"]);
    p.fillRect(-rad, -rad, rad * 2, rad * 1.1);
    for (let i = 1; i <= 9; i++)
      p.fillRect(-rad, rad * i * 0.1, rad * 2, rad * (0.098 - i * 0.008));
    p.restore();
    for (let k = 0; k < 4; k++) {
      p.fillStyle = ["#a44278a0", "#642c70c0", "#321d58", "#110f32"][k];
      p.beginPath();
      p.moveTo(0, sea);
      let y = 0;
      for (let x = 0; x < w + 6; x += 4) {
        const t = Math.abs(x - cx) / w;
        y = 0.85 * y + 0.15 * rand();
        p.lineTo(
          x,
          sea -
            h *
              (0.01 +
                t ** 0.73 *
                  (0.42 - k * 0.064) *
                  (0.88 + 0.16 * Math.sin(x * 0.032 + k) + y * 0.51) +
                rand() * 0.008),
        );
      }
      p.lineTo(w, sea);
      p.fill();
    }
    for (let i = 0; i < 235; i++) {
      const x = w * rand(),
        t = Math.abs(x - cx) / w;
      if (t < 0.054) continue;
      const bw = 3 + rand() * h * 0.029,
        bh = h * (0.016 + Math.pow(rand(), 3) * t * 0.55);
      p.fillStyle = "#100e2c";
      p.fillRect(x, sea - bh, bw, bh + 0.4);
      if (i % 4 === 1) {
        p.fillRect(x + bw * 0.5, sea - bh - h * 0.019, 1, h * 0.02);
        halo(p, x + bw * 0.5, sea - bh - h * 0.019, 3, "#ff6199");
      }
      p.fillStyle = ["#9292fe", "#fc79b1", "#ffcfac", "#9f65da"][i % 4];
      for (let j = 2; j < bh - 2; j += 4)
        if (rand() > 0.48)
          p.fillRect(x + 1, sea - bh + j, 1 + rand() * (bw - 2), 1);
    }
    p.fillStyle = gradient(p, sea, h, ["#341855", "#140f32", "#070d23"]);
    p.fillRect(0, sea, w, h);
    p.save();
    p.translate(0, sea * 2);
    p.scale(1, -1);
    p.globalAlpha = 0.42;
    p.drawImage(cv, 0, 0, w * d, sea * d, 0, 0, w, sea);
    p.restore();
    for (let i = 0; i < 1750; i++) {
      p.fillStyle = i % 5 ? "#070a247d" : "#d89ade55";
      p.fillRect(
        w * rand(),
        sea + h * 0.57 * rand() ** 2,
        rand() * 24,
        rand() * 1.65,
      );
    }
    const vignette = p.createRadialGradient(
      cx,
      h * 0.41,
      h * 0.15,
      cx,
      h * 0.4,
      Math.hypot(cx, h * 0.6),
    );
    vignette.addColorStop(0, "#03041a00");
    vignette.addColorStop(1, "#020316eb");
    p.fillStyle = vignette;
    p.fillRect(0, 0, w, h);
    return cv;
  }
  function frame(ms) {
    g.frame = requestAnimationFrame(frame);
    const run = g.mode === "run",
      { cv, pen: p, motion } = g;
    const w = cv.clientWidth,
      h = cv.clientHeight,
      cx = w / 2,
      d = Math.min(1.5, devicePixelRatio);
    if (!w || !h) return;
    if (
      cv.width !== Math.floor(w * d) ||
      cv.height !== Math.floor(h * d) ||
      !g.sky
    ) {
      cv.width = w * d;
      cv.height = h * d;
      p.scale(d, d);
      g.sky = landscape(w, h, d);
    } else if (!run && (!motion || g.mode === "paused")) return;
    else if (ms - g.last < (run ? 7.7 : 33)) return;
    g.last = ms;
    const sea = h * 0.36,
      pad = (g.pad = Math.min(w * 0.207, h * 0.269)),
      track = h * 0.43,
      t = run ? now() : 0;
    const phase = motion ? (run ? t / g.beat : ms * 0.00052) : 0;
    const dx = cx + (motion ? Math.sin(phase * 0.23) * pad * 0.114 : 0);
    function xy(x, z, y = 0) {
      const k = 1 / (1 + z);
      return [dx + (cx - dx + pad * x) * k, sea + (track - pad * y) * k];
    }
    function line(a, b, color, weight = 1) {
      p.beginPath();
      p.moveTo(...a);
      p.lineTo(...b);
      p.strokeStyle = color;
      p.lineWidth = weight;
      p.stroke();
    }
    function face(color, ...points) {
      p.beginPath();
      for (const v of points) p.lineTo(...v);
      p.closePath();
      p.fillStyle = color;
      p.fill();
    }
    function text(label, x, y, size, color = "#fff", weight = 700) {
      p.fillStyle = color;
      p.font = weight + " " + size + "px 'Segoe UI',sans-serif";
      p.textAlign = "center";
      p.textBaseline = "middle";
      p.shadowColor = "#07091e";
      p.shadowBlur = 7;
      p.shadowOffsetY = 1;
      p.fillText(label, x, y);
      p.shadowBlur = 0;
      p.shadowOffsetY = 0;
    }
    p.drawImage(g.sky, 0, 0, w, h);
    if (motion) {
      for (let i = 0; i < 47; i++) {
        const f = (i * 0.731 + phase * 0.018 + 1) % 1,
          x = w * ((i * 0.383) % 1);
        p.fillStyle = "rgba(188,229,255," + 0.58 * Math.sin(f * Math.PI) + ")";
        p.fillRect(x, h * (0.48 - 0.45 * f), 1.55, 1.55);
      }
    }
    const near = -0.38,
      far = 24;
    function plane(a, b, z, z2, c) {
      face(c, xy(a, z), xy(b, z), xy(b, z2), xy(a, z2));
    }
    plane(
      -2.1,
      2.1,
      near,
      far,
      gradient(p, sea, h, ["#733069a8", "#211638ed", "#140f32", "#080b20"]),
    );
    for (let i = 0; i < 4; i++)
      plane(i - 2, i - 1, near, far, i % 3 ? "#d262fa12" : "#399ffe18");
    for (let i = 0; i <= 4; i++)
      line(xy(i - 2, near), xy(i - 2, far), "#c7d9ff5e", 1.25);
    const pulse = run && motion ? Math.pow(1 - (((phase % 1) + 1) % 1), 4) : 0;
    for (const sign of [-1, 1]) {
      for (const x of [2.07, 2.16, 2.6, 3, 3.65, 4.6, 6, 8])
        line(
          xy(sign * x, near),
          xy(sign * x, far),
          x === 2.07 ? "#cefaff" : "#829aff55",
          x === 2.07 ? 2.7 : 1,
        );
      plane(sign * 2.085, sign * 2.14, near, far, "#30adff");
      for (let i = 55; i >= 0; i--) {
        const z = (i + 1 - (((phase % 6) + 6) % 6)) * 0.39 - 0.32,
          l = 1 / (1 + z);
        if (z < -0.38) continue;
        line(xy(sign * 2.16, z), xy(sign * 16, z), "#68beff52", l);
        if (sign === 1) line(xy(-2, z), xy(2, z), "#b58aff40", l);
        const x = sign * 2.72,
          top =
            0.09 +
            (0.51 + 0.2 * pulse) *
              (0.55 + 0.45 * Math.sin((i % 6) * 0.46 + phase * 0.18)) ** 2;
        const a = xy(x, z, top),
          b = xy(x, z);
        line(b, a, "#26193b", pad * l * 0.136);
        line(b, a, "#3be9ff", pad * l * 0.046);
        line(a, xy(x + 0.07 * sign, z, top), "#ffcdff", pad * l * 0.04);
        line(b, xy(x, z, -top * 0.66), "#329dfa6b", pad * l * 0.052);
        if (i % 6 === 1) {
          const tip = xy(sign * 4.1, z, 3.1);
          line(xy(sign * 3.08, z), tip, "#171238", pad * 0.19 * l);
          line(xy(sign * 3, z), tip, "#f67edf", pad * 0.035 * l);
          line(xy(sign * 3, z), tip, "#ffdcfc", pad * 0.011 * l);
        }
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = i - 1.5,
        c = colors[i],
        age = run ? ms - g.flash[i] : 1000;
      const a = xy(x, 0),
        size = Math.min(h * 0.117, pad * 0.61);
      if (age < 220) {
        plane(x - 0.49, x + 0.49, 0, 6, c + "52");
        halo(p, ...a, pad * 1.3, c + "90");
      }
      line(xy(x - 0.486, 0), xy(x + 0.486, 0), c, h * 0.013);
      line(xy(x - 0.462, 0), xy(x + 0.462, 0), "#ffffff", h * 0.005);
      p.beginPath();
      p.roundRect(
        a[0] - size * 0.52,
        a[1] + h * 0.032,
        size * 1.04,
        size * 0.95,
        size * 0.2,
      );
      p.fillStyle = age < 145 ? c : "#1a1a38";
      p.fill();
      p.lineWidth = 1.5;
      p.strokeStyle = c;
      p.stroke();
      text(
        letters[i],
        a[0],
        a[1] + h * 0.032 + size * 0.47,
        size * 0.46,
        age < 145 ? "#091335" : "#fff",
      );
    }
    if (!run) return;
    for (let i = g.notes.length - 1; i >= 0; i--) {
      const n = g.notes[i],
        dt = n.b * g.beat - t;
      if (n.done || dt > 1.65) continue;
      if (dt < -0.153) {
        judge(n, 0);
        continue;
      }
      const x = n.lane - 1.5,
        c = colors[n.lane],
        z = dt * 1.16 + Math.max(0, dt) ** 3 * 0.85;
      const a = x - 0.426,
        b = x + 0.426;
      halo(p, ...xy(x, z, 0.05), (pad * 0.67) / (1 + z), c + "70");
      face(
        c,
        xy(a, z, 0.025),
        xy(b, z, 0.025),
        xy(b, z + 0.095, 0.025),
        xy(a, z + 0.095, 0.025),
      );
      face("#2e356e", xy(a, z), xy(b, z), xy(b, z, 0.032), xy(a, z, 0.032));
      line(xy(a, z, 0.032), xy(b, z, 0.032), "#ffffff", (h * 0.009) / (1 + z));
      line(xy(a, z), xy(b, z), c, (h * 0.004) / (1 + z));
    }
    g.bursts = g.bursts.filter((b) => ms - b.start < 480);
    for (const b of g.bursts) {
      const f = (ms - b.start) / 480;
      p.fillStyle = colors[b.lane];
      p.fillRect(
        cx + (b.lane - 1.5 + b.x * f * 2) * pad,
        h * (0.79 - b.y * f + 0.14 * f * f),
        3 * (1 - f),
        6 * (1 - f),
      );
    }
    const fs = Math.max(15, Math.min(h * 0.045, w * 0.043));
    text(String(g.score).padStart(6, "0"), fs * 3, fs * 1.23, fs);
    text(g.song.name, fs * 3, fs * 2.24, fs * 0.57, "#d7ddff", 500);
    if (g.combo >= 2)
      text(g.combo + " COMBO", cx, h * (w < 620 ? 0.136 : 0.103), fs * 0.82);
    if (t < -0.3) text(Math.ceil(-t / 0.64), cx, h * 0.3, fs * 1.84);
    else if (ms - g.stamp < 430)
      text(
        g.word,
        cx,
        h * (w < 620 ? 0.201 : 0.184),
        fs * (motion ? 1.13 - (ms - g.stamp) * 0.00065 : 1),
        g.word === "Miss" ? "#ff9dae" : "#fdfbff",
      );
    line([0, h - 3], [w * Math.max(0, t / (48 * g.beat)), h - 3], "#84efff", 5);
    if (t > 48 * g.beat + 0.58) {
      mute();
      menu("result");
      Sound.record(
        "리듬 라인 · " + g.song.name,
        g.score + "점 · " + g.max + " 콤보",
      );
    }
  }
  return { view, enter, leave, action };
})();
