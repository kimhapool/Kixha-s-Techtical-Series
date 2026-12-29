const Orbit = (() => {
  const limit = 36,
    pi = Math.PI;
  let cv,
    g,
    w,
    h,
    m,
    mode,
    t,
    last,
    frame,
    observer,
    events,
    aim,
    ship,
    rocks,
    shots,
    bits,
    health,
    score,
    combo,
    peak,
    hits,
    fired,
    next,
    cd,
    pulse,
    shake,
    phase,
    quality,
    fps,
    frames,
    since,
    recovered,
    world,
    art,
    quiet,
    volume,
    ac,
    master,
    low;
  const hud = () => $("#orbitHUD");
  function view() {
    volume = Math.max(0, Math.min(100, Number(read("orbitVolume", 50))));
    return (
      '<div class="orbit"><canvas aria-label="오비탈 브레이크 조준 영역"></canvas><div id="orbitHUD" hidden><div><small>점수</small><b id="oScore"></b></div><div><small id="oWave"></small><b id="oTime"></b></div><div><small>연속 격파</small><b id="oCombo"></b></div></div><div id="oBottom" hidden><div>방어막 <span id="oLife"></span></div><div>충격파 <span id="oCD"></span></div></div><div id="oMenu"></div><label class="oSound">' +
      svg("Volume2", 17) +
      '<input id="oVolume" aria-label="게임 음량" type="range" min="0" max="100" value="' +
      volume +
      '"></label></div>'
    );
  }
  function show(state) {
    mode = state;
    if (state === "play") {
      frames = 0;
      since = performance.now();
    }
    const live = mode === "play",
      ready = state === "ready",
      paused = state === "pause";
    hud().hidden = $("#oBottom").hidden = live === false;
    $(".orbit").dataset.mode = mode;
    const menu = $("#oMenu");
    menu.hidden = live;
    if (live) {
      menu.replaceChildren();
      return;
    }
    const best = pref.history ? Number(read("orbitBest", 0)) || 0 : 0;
    let head = ready
      ? "오비탈<br>브레이크"
      : paused
        ? "일시 정지"
        : health
          ? "방어 성공"
          : "방어막 파괴";
    menu.innerHTML =
      "<h1>" +
      head +
      "</h1>" +
      (ready || paused
        ? '<div class="oKeys"><span>왼쪽  <b>사격</b></span><span>오른쪽  <b>충격파</b></span><span>Esc  <b>일시 정지</b></span></div>'
        : '<div class="oResult"><b>' +
          score.toLocaleString() +
          "점</b><span>격파 " +
          hits +
          " · 최대 " +
          peak +
          "연속 · 명중률 " +
          Math.round(fired ? (100 * shotsHit) / fired : 0) +
          "%</span></div>") +
      btn(
        paused ? "m-resume" : "m-start",
        ready ? "방어 시작" : paused ? "계속" : "다시 시작",
        paused ? "Play" : ready ? "Crosshair" : "RotateCcw",
        "primary",
      ) +
      (best && !paused
        ? "<strong>최고 기록 " + best.toLocaleString() + "</strong>"
        : "");
  }
  let shotsHit;
  function sound(freq, end, duration, amount, shape = "sine", pan = 0) {
    if (!ac || !volume) return;
    const start = ac.currentTime,
      osc = ac.createOscillator(),
      gain = ac.createGain(),
      stereo = ac.createStereoPanner();
    osc.type = shape;
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(end, start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(amount, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    stereo.pan.value = pan;
    osc.connect(gain).connect(stereo).connect(master);
    osc.start();
    osc.stop(start + duration + 0.01);
  }
  function initAudio() {
    if (!window.AudioContext) return;
    ac ??= new AudioContext();
    ac.resume().catch(() => {});
    if (!master) {
      master = ac.createGain();
      master.gain.value = volume / 100;
      master.connect(ac.destination);
      const hum = ac.createOscillator();
      hum.frequency.value = 58;
      low = ac.createGain();
      low.gain.value = 0.026;
      hum.connect(low).connect(master);
      hum.start();
    }
  }
  function audio() {
    try {
      initAudio();
    } catch {
      ac?.close();
      low = master = ac = null;
    }
  }
  function reset() {
    aim = { x: w * 0.5, y: h * 0.5 };
    ship = { x: 0.5, v: 0, heat: 0 };
    rocks = [];
    shots = [];
    bits = [];
    t = cd = shake = combo = score = hits = fired = shotsHit = peak = phase = 0;
    next = 0.35;
    health = 5;
    pulse = null;
    last = performance.now();
  }
  function enter() {
    cv = $(".orbit canvas");
    cv.classList.add("orbitLens");
    g = cv.getContext("2d");
    const panel = cv.parentElement;
    function fallback() {
      world?.dispose();
      world = null;
      panel.dataset.renderer = "canvas";
      art = OrbitArt.make(w, h, Math.min(quality, 2400 / w, 1800 / h));
    }
    world = OrbitWorld.create(cv, fallback);
    panel.dataset.renderer = world ? "webgl2" : "canvas";
    quiet = !motionOK();
    quality = 1.5;
    frames = 0;
    fps = 60;
    since = performance.now();
    recovered = false;
    events = new AbortController();
    const on = (el, k, fn) =>
      el.addEventListener(k, fn, { signal: events.signal });
    function resize() {
      const rect = cv.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      m = Math.min(w, h);
      if (!w || !h) return;
      const scale = Math.min(quality, 2400 / w, 1800 / h);
      cv.width = Math.round(w * scale);
      cv.height = Math.round(h * scale);
      g.setTransform(scale, 0, 0, scale, 0, 0);
      if (world) world.resize(w, h, scale);
      else art = OrbitArt.make(w, h, scale);
    }
    resize();
    reset();
    show("ready");
    observer = new ResizeObserver(() => {
      if (w !== cv.clientWidth || h !== cv.clientHeight) resize();
    });
    observer.observe(cv);
    on(cv, "contextmenu", (e) => e.preventDefault());
    function locate(e) {
      const r = cv.getBoundingClientRect();
      aim = { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    on(cv, "mousemove", locate);
    on(cv, "mousedown", (e) => {
      e.preventDefault();
      locate(e);
      if (mode === "play" && (e.button === 0 || e.button === 2))
        fire(e.button === 2);
    });
    on(window, "keydown", (e) => {
      if (e.code === "Escape" && !e.repeat) {
        if (mode === "play") pause();
        else if (mode === "pause") action("resume");
      }
    });
    on(window, "blur", pause);
    on(document, "visibilitychange", () => {
      if (document.hidden) pause();
    });
    on($("#oVolume"), "input", (e) => {
      volume = +e.target.value;
      write("orbitVolume", volume);
      if (master)
        master.gain.setTargetAtTime(volume / 100, ac.currentTime, 0.02);
    });
    function loop(time) {
      if (mode !== "play" && time - last < 31) {
        frame = requestAnimationFrame(loop);
        return;
      }
      const dt = Math.max(0, Math.min(0.065, (time - last) / 1000));
      last = time;
      if (mode === "play" && ++frames === 90) {
        fps = 90000 / Math.max(1, time - since);
        frames = 0;
        since = time;
        if (fps < 45 && quality > 1) {
          quality -= 0.25;
          resize();
        } else if (fps > 56 && quality < 1.5 && !recovered) {
          quality += 0.25;
          recovered = true;
          resize();
        }
      }
      if (mode === "play") step(dt);
      if (mode === "ready" && !quiet) phase += dt;
      paint();
      frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
  }
  function pause() {
    if (mode !== "play") return;
    show("pause");
    ac?.suspend().catch(() => {});
  }
  function action(a) {
    if (a === "start") {
      reset();
      show("play");
      audio();
      sound(192, 480, 0.36, 0.12);
    }
    if (a === "resume") {
      show("play");
      last = performance.now();
      audio();
    }
  }
  function leave() {
    events?.abort();
    observer?.disconnect();
    cancelAnimationFrame(frame);
    ac?.close().catch(() => {});
    world?.dispose();
    world = null;
    ac = master = low = art = cv = g = null;
    rocks = shots = bits = [];
    mode = "left";
  }
  function point(r) {
    const u = Math.min(1, (t - r.start) / r.span),
      z = 1 / (1 - 0.68 * u);
    if (world) return world.project(r, u);
    const scale = m / 710;
    return {
      x: w * (r.x + 0.045 * Math.sin(2 * u + r.seed)),
      y: h * (0.16 + 0.65 * u ** 1.45),
      r: Math.max(14, scale * (20 + r.seed * 1.2)) * z,
      u,
    };
  }
  function spawn() {
    let x = 0.12 + Math.random() * 0.76;
    if (rocks.some((r) => Math.abs(r.x - x) < 0.13 && t - r.start < 1.25))
      x = x > 0.5 ? x - 0.36 : x + 0.36;
    rocks.push({
      x,
      seed: Math.random() * 6,
      start: t,
      span: 4.7 - (1.5 * t) / limit + Math.random() * 0.65,
    });
    next = t + 1.18 - (0.68 * t) / limit + Math.random() * 0.22;
  }
  function blast(x, y, r, damage, depth) {
    const total = quiet ? 5 : quality === 1 ? 20 : 45;
    for (let i = 0; i < total; i++) {
      const a = Math.random() * pi * 2,
        v = (1 + Math.random() * 4) * r;
      bits.push({
        x,
        y,
        depth,
        vx: v * Math.cos(a),
        vy: v * Math.sin(a),
        life: 0.16 + Math.random() * 0.37,
        age: 0,
      });
    }
    shake = quiet ? 0 : damage ? 7 : 2.8;
    sound(
      damage ? 92 : 135,
      damage ? 32 : 45,
      damage ? 0.7 : 0.24,
      damage ? 0.38 : 0.19,
      "triangle",
      (x / w) * 1.6 - 0.8,
    );
  }
  function fire(alt) {
    if (alt && cd > 0) return;
    const { x, y } = aim;
    if (alt) {
      pulse = { x, y, start: t };
      cd = 6;
      sound(252, 38, 0.58, 0.2);
    } else {
      fired++;
      shots.push({ x, y, s: ship.x, start: t });
      ship.heat = 1;
      sound(248, 86, 0.13, 0.1, "triangle", (x / w) * 1.6 - 0.8);
    }
    let found = false;
    for (let i = 0; i < rocks.length; i++) {
      const r = rocks[i],
        p = point(r);
      if (Math.hypot(p.x - x, p.y - y) > p.r + (alt ? m * 0.255 : 4)) continue;
      rocks.splice(i--, 1);
      hits++;
      found = true;
      peak = Math.max(peak, ++combo);
      score += 100 + Math.min(20, combo - 1) * 10 + Math.round(50 * (1 - p.u));
      blast(p.x, p.y, p.r, false, -p.wz);
      if (!alt) {
        shotsHit++;
        break;
      }
    }
    if (!found && !alt) combo = 0;
  }
  function step(dt) {
    t += dt;
    phase += dt;
    const goal = 0.22 + (0.56 * aim.x) / w;
    ship.v += ((goal - ship.x) * 95 - ship.v * 13) * dt;
    ship.x += ship.v * dt;
    ship.heat *= Math.exp(-dt * 16);
    cd = Math.max(0, cd - dt);
    shake *= Math.exp(-dt * 12);
    if (t >= next && t < limit - 3.7) spawn();
    for (let i = rocks.length - 1; i >= 0; i--) {
      const p = point(rocks[i]);
      if (p.u >= 1) {
        health = Math.max(0, health - 1);
        combo = 0;
        rocks.splice(i, 1);
        blast(p.x, p.y, p.r, true, -p.wz);
      }
    }
    for (const p of bits) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    bits = bits.filter((p) => p.age < p.life);
    shots = shots.filter((p) => t - p.start < 0.14);
    if (low) {
      let warning = [10.5, 22.5].some((a) => t > a && t < a + 1.5);
      low.gain.setTargetAtTime(warning ? 0.002 : 0.026, ac.currentTime, 0.06);
      if (warning && !low.warned) sound(45, 45, 1.5, 0.13);
      low.warned = warning;
    }
    if (!health || t >= limit) {
      if (health) score += health * 200;
      if (pref.history && score > read("orbitBest", 0))
        write("orbitBest", score);
      PointerUI.record(
        "오비탈 브레이크",
        score +
          "점 · 격파 " +
          hits +
          " · " +
          (health ? "방어 성공" : "방어막 파괴"),
      );
      if (low) low.gain.setTargetAtTime(0, ac.currentTime, 0.08);
      sound(health ? 192 : 123, health ? 512 : 36, 0.8, 0.21);
      show("end");
    }
  }
  function paint() {
    g.save();
    const live = mode === "play";
    if (live && shake > 0.1)
      g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    if (world) {
      g.clearRect(-12, -12, w + 24, h + 24);
      world.render(
        {
          mode,
          phase,
          ship,
          aim,
          rocks,
          point,
          quiet,
          quality,
          dt: last,
          t,
          shots,
          pulse,
          bits,
        },
        g,
      );
    } else {
      art.sky(g, quiet ? 0 : phase, quiet, quality);
      for (const r of rocks.slice().reverse()) {
        const p = point(r);
        art.rock(g, p.x, p.y, p.r, r.seed, quiet ? 0 : phase, p.u, true);
      }
      if (!live && mode === "ready") {
        art.rock(g, w * 0.84, h * 0.28, m * 0.105, 4.2, phase, 0, false);
        art.rock(g, w * 0.56, h * 0.62, m * 0.042, 2.1, phase, 0, false);
      }
    }
    for (const b of bits) {
      g.globalAlpha = 1 - b.age / b.life;
      g.strokeStyle = b.age < 0.12 ? "#fff6cb" : "#ff9e49";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(b.x, b.y);
      g.lineTo(b.x - b.vx * 0.05, b.y - b.vy * 0.05);
      g.stroke();
    }
    g.globalAlpha = 1;
    if (!world && pulse && t - pulse.start < 0.46) {
      const u = (t - pulse.start) / 0.46;
      g.strokeStyle = "rgba(139,236,255," + (1 - u) + ")";
      g.lineWidth = 7 * (1 - u);
      g.beginPath();
      g.arc(pulse.x, pulse.y, m * 0.255 * Math.sqrt(u), 0, pi * 2);
      g.stroke();
    }
    if (!world)
      for (const b of shots) {
        const f = 1 - (t - b.start) / 0.14;
        g.strokeStyle = "rgba(145,243,255," + f + ")";
        g.lineWidth = 3.5 * f;
        for (const k of [-1, 1]) {
          g.beginPath();
          g.moveTo(w * b.s + k * m * 0.051, h * 0.88);
          g.lineTo(b.x, b.y);
          g.stroke();
        }
      }
    if (live && t > 10) {
      const warning = rocks.some((r) => point(r).u > 0.82);
      if (warning) {
        const edge = g.createLinearGradient(0, h * 0.76, 0, h);
        edge.addColorStop(0, "#db350000");
        edge.addColorStop(1, "#ff571e45");
        g.fillStyle = edge;
        g.fillRect(0, h * 0.76, w, h * 0.24);
      }
    }
    const intro = mode === "ready";
    if (!world)
      art.craft(
        g,
        intro ? w * (w < h ? 0.56 : 0.72) : w * ship.x,
        intro ? h * (w < h ? 0.45 : 0.72) : h * 0.897 + ship.heat * 4,
        intro ? m * 0.36 : m * 0.18,
        intro ? -0.38 : quiet ? 0 : ship.v * 0.24,
        quiet ? 0 : phase,
        quiet ? 0 : ship.heat,
      );
    if (live) {
      const { x, y } = aim;
      g.strokeStyle = "#b1eeff";
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(x, y, 10, 0, pi * 2);
      g.stroke();
      for (let i = 0; i < 4; i++) {
        const a = (pi * i) / 2;
        g.beginPath();
        g.moveTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6);
        g.lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16);
        g.stroke();
      }
      const put = (q, v) => {
        const el = $(q);
        if (el.textContent !== v) el.textContent = v;
      };
      put("#oScore", String(score).padStart(6, "0"));
      put("#oTime", (limit - t).toFixed(1) + " s");
      put("#oWave", "구역 0" + Math.min(3, 1 + Math.floor(t / 12)));
      put("#oCombo", "× " + combo);
      put("#oCD", cd > 0 ? cd.toFixed(1) + " s" : "준비");
      put("#oLife", "▰".repeat(health) + "▱".repeat(5 - health));
    }
    g.restore();
  }
  return { view, enter, action, leave };
})();
