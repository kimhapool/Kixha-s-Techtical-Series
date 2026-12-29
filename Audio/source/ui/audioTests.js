const AudioTests = (() => {
  const tests = [
    [
      "stereo",
      "좌우 채널",
      "ArrowLeftRight",
      "왼쪽과 오른쪽을 번갈아 재생합니다.",
    ],
    ["wave", "주파수 발생기", "Waves", "20 Hz ~ 18 kHz"],
    ["meter", "마이크 레벨", "AudioLines", "마이크 · 입력 크기와 최고점"],
    ["pan", "좌우 이동", "MoveHorizontal", "움직이는 소리를 따라가세요."],
    ["mono", "중앙 정위", "Focus", "양쪽에 같은 신호 재생"],
    ["phase", "극성 비교", "Repeat", "동상과 역상 비교"],
    ["sweep", "주파수 스윕", "Activity", "40 Hz → 12 kHz · 10초"],
    ["bass", "저음 응답", "ArrowDown", "40 · 60 · 80 · 100 · 120 Hz"],
    ["treble", "고음 응답", "ArrowUp", "4 · 6 · 8 · 10 · 12 kHz"],
    ["white", "화이트 노이즈", "Radio", "백색 잡음"],
    ["pink", "핑크 노이즈", "AudioLines", "옥타브당 균일한 에너지"],
    ["brown", "브라운 노이즈", "Waves", "저역 중심 잡음"],
    ["pulse", "펄스 응답", "Zap", "짧은 펄스 · 2 Hz"],
    ["beat", "메트로놈", "Timer", "4분의 4박자 · 첫 박 강조"],
    [
      "direction",
      "방향 구분",
      "ArrowLeftRight",
      "소리가 나는 방향을 선택하세요.",
    ],
    [
      "pitchPair",
      "음높이 비교",
      "ChevronsLeftRight",
      "더 높은 음을 선택하세요.",
    ],
    ["loud", "크기 비교", "Gauge", "더 큰 소리를 선택하세요."],
    ["timbre", "파형 구분", "Waves", "사인파와 사각파 구분"],
    ["interval", "음정 구분", "KeyboardMusic", "두 음의 간격을 선택하세요."],
    ["tap", "박자 맞추기", "Activity", "클릭 소리에 맞춰 스페이스 또는 탭"],
    ["scope", "마이크 파형", "Activity", "마이크 · 시간 영역"],
    ["spectrum", "주파수 분석", "ChartNoAxesColumn", "마이크 · 주파수 영역"],
    ["pitch", "튜너", "KeyboardMusic", "마이크 · 65 ~ 1,050 Hz"],
    ["floor", "배경 소음", "VolumeX", "마이크 · 5초 평균 입력"],
    ["clip", "클리핑 감지", "TriangleAlert", "마이크 · 최대 입력 근접 횟수"],
    ["sample", "녹음과 듣기", "Play", "마이크 · 5초 녹음"],
  ];
  const quiz = ["direction", "pitchPair", "loud", "timbre", "interval"],
    mic = ["scope", "spectrum", "meter", "pitch", "floor", "clip", "sample"];
  let state = null;
  const info = (id) => tests.find((it) => it[0] === id);
  function library() {
    const cards = tests.map(
      ([id, name, i], n) =>
        '<button data-a="a-open-' +
        id +
        '" class="' +
        (n < 3 ? "feature mFeature" : "testrow") +
        '">' +
        svg(i, n < 3 ? 28 : 18) +
        "<span>" +
        name +
        "</span>" +
        svg("ChevronRight", 17) +
        "</button>",
    );
    return (
      '<div class="wrap library audioLibrary"><div class="between title"><h1>오디오 테스트</h1><input type="search" id="asFind" aria-label="테스트 검색" placeholder="검색"></div><div class="features">' +
      cards.slice(0, 3).join("") +
      '</div><div class="columns">' +
      ["스피커와 헤드폰", "소리와 리듬", "마이크와 박자"]
        .map(
          (n, i) =>
            "<section><h3>" +
            n +
            "</h3>" +
            cards.slice(3 + i * 8, 11 + i * 8).join("") +
            "</section>",
        )
        .join("") +
      '</div><div id="asEmpty" hidden>검색 결과 없음</div></div>'
    );
  }
  function view(id) {
    const [, name, icon, hint] = info(id);
    return (
      '<div class="wrap sonic"><div class="between title"><div class="bar">' +
      ib("aTests", "테스트 목록", "ChevronLeft") +
      "<h1>" +
      name +
      '</h1></div><div class="bar">' +
      ib("a-clear", "초기화", "RotateCcw") +
      (pref.history ? btn("a-log", "기록 저장", "Save") : "") +
      '</div></div><section class="glass sonicScope"><div class="sonicRead"><b id="asValue">–</b><span id="asUnit"></span></div><canvas aria-label="신호 그래프"></canvas><div id="asHint">' +
      svg(icon, 18) +
      " " +
      hint +
      '</div></section><div class="asControls">' +
      (id === "wave"
        ? '<label>주파수 <input type="range" min="20" max="18000" value="440" id="hzF"><output>440 Hz</output></label>' +
          select(
            "waveform",
            {
              sine: "사인파",
              triangle: "삼각파",
              square: "사각파",
              sawtooth: "톱니파",
            },
            "sine",
          )
        : "") +
      (id === "beat" || id === "tap"
        ? '<label>템포 <input type="range" min="50" max="200" value="100" id="bpmF"><output>100 BPM</output></label>'
        : "") +
      (!mic.includes(id) || id === "sample"
        ? "<label>" +
          svg("Volume2", 17) +
          '<input id="asVol" aria-label="테스트 음량" type="range" min="0" max="100" value="' +
          read("soundVolume", 15) +
          '"><output>' +
          read("soundVolume", 15) +
          "%</output></label>"
        : "") +
      '<div class="bar" id="asKeys"></div><div class="bar" id="asRun"></div></div></div>'
    );
  }
  function enter(id) {
    if (!id) {
      $("#asFind").oninput = (e) => {
        const q = e.target.value.toLowerCase().replaceAll(" ", "");
        $$(".audioLibrary button").forEach(
          (b) =>
            (b.hidden = !b.textContent
              .toLowerCase()
              .replaceAll(" ", "")
              .includes(q)),
        );
        $$(".audioLibrary section,.audioLibrary .features").forEach(
          (el) => (el.hidden = !el.querySelector("button:not([hidden])")),
        );
        $("#asEmpty").hidden = !!$(".audioLibrary button:not([hidden])");
      };
      return;
    }
    const s = (state = {
      id,
      running: false,
      waiting: false,
      correct: 0,
      n: 0,
      peak: -120,
      clips: 0,
      score: "",
      buffer: null,
      answer: null,
      taps: [],
      nodes: [],
      times: [],
      events: new AbortController(),
    });
    const on = (el, k, f) =>
      el?.addEventListener(k, f, { signal: s.events.signal });
    on($("#asVol"), "input", (e) => {
      const v = +e.target.value;
      e.target.nextSibling.textContent = v + "%";
      write("soundVolume", v);
      if (s.gain)
        s.gain.gain.setTargetAtTime(v * 0.0016, s.ctx.currentTime, 0.02);
    });
    for (const [q, unit] of [
      ["#hzF", " Hz"],
      ["#bpmF", " BPM"],
    ])
      on($(q), "input", (e) => {
        e.target.nextSibling.textContent = e.target.value + unit;
        if (q === "#hzF" && s.voice) {
          s.voice.frequency.setTargetAtTime(
            +e.target.value,
            s.ctx.currentTime,
            0.015,
          );
          value(e.target.value + unit);
        }
        if (q === "#bpmF" && s.running) stop();
      });
    on($("#waveform"), "change", (e) => {
      if (s.voice) s.voice.type = e.target.value;
    });
    on(window, "keydown", (e) => {
      if (id === "tap" && e.code === "Space" && !e.repeat && s.running) {
        e.preventDefault();
        tap();
      }
    });
    on(window, "blur", () => {
      if (s.running || s.waiting) stop();
    });
    on(document, "visibilitychange", () => {
      if (document.hidden && (s.running || s.waiting)) stop();
    });
    const cv = $(".sonic canvas");
    s.observe = new ResizeObserver(() => {
      cv.width = cv.clientWidth * 1.5;
      cv.height = cv.clientHeight * 1.5;
      plot(s);
    });
    s.observe.observe(cv);
    controls();
  }
  function value(x, y = "") {
    if (!state) return;
    $("#asValue").textContent = x;
    $("#asUnit").textContent = y;
    state.score = [x, y].join(" ").trim();
  }
  function controls() {
    const s = state,
      { id } = s;
    $("#asRun").innerHTML =
      btn(
        s.running || s.waiting ? "a-stop" : "a-play",
        s.running || s.waiting
          ? "정지"
          : mic.includes(id)
            ? "마이크 시작"
            : quiz.includes(id)
              ? "문제 재생"
              : "재생",
        s.running || s.waiting ? "Square" : "Play",
        "primary",
      ) +
      (id === "sample" && s.buffer && !s.running
        ? btn("a-listen", "녹음 듣기", "Volume2")
        : "");
    const keys = $("#asKeys");
    keys.innerHTML =
      id === "tap" && s.running
        ? btn("a-tap", "탭 · Space", "Hand")
        : s.answer !== null
          ? s.options.map((x, i) => btn("a-answer" + i, x)).join("")
          : "";
  }
  function stop() {
    const s = state;
    if (!s) return;
    cancelAnimationFrame(s.frame);
    s.running = s.waiting = false;
    s.answer = null;
    s.token = {};
    s.stream?.getTracks().forEach((t) => t.stop());
    s.stream = null;
    if (mic.includes(s.id)) post("mic", { active: false });
    if (s.rec) {
      s.parts = null;
      s.rec.onaudioprocess = null;
      s.rec.disconnect();
      s.rec = null;
    }
    if (s.ctx) {
      s.ctx.close().catch(() => {});
      s.ctx = s.gain = s.an = s.voice = null;
    }
    s.nodes = [];
    s.times = [];
    controls();
  }
  function leave() {
    if (state) {
      stop();
      state.observe.disconnect();
      state.events.abort();
      state.buffer = null;
      state = null;
    }
  }
  function output(s, playMic) {
    const c = (s.ctx = new AudioContext()),
      an = (s.an = c.createAnalyser());
    an.fftSize = 4096;
    an.maxDecibels = 0;
    an.smoothingTimeConstant = 0.7;
    s.data = new Float32Array(an.fftSize);
    s.freq = new Uint8Array(an.frequencyBinCount);
    const gain = (s.gain = c.createGain());
    gain.gain.value = Number($("#asVol")?.value || 0) * 0.0016;
    if (!playMic) an.connect(gain).connect(c.destination);
    return c;
  }
  function tone(
    s,
    hz,
    at,
    len,
    pan = 0,
    vol = 0.62,
    type = "sine",
    phase = false,
  ) {
    const c = s.ctx,
      o = c.createOscillator(),
      env = c.createGain(),
      p = c.createStereoPanner();
    o.type = type;
    o.frequency.value = hz;
    p.pan.value = pan;
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(vol, at + Math.min(0.009, len / 4));
    env.gain.setValueAtTime(vol, at + len - Math.min(0.025, len / 4));
    env.gain.linearRampToValueAtTime(0, at + len);
    o.connect(env);
    if (s.id === "phase") {
      const m = c.createChannelMerger(2),
        neg = c.createGain();
      neg.gain.value = phase ? -1 : 1;
      env.connect(m, 0, 0);
      env.connect(neg).connect(m, 0, 1);
      m.connect(s.an);
    } else env.connect(p).connect(s.an);
    o.start(at);
    o.stop(at + len);
    s.nodes.push(o);
    return { o, p };
  }
  function signal(s) {
    const id = s.id,
      c = s.ctx,
      t = s.start;
    s.length = 10;
    if (quiz.includes(id)) {
      const opt =
        id === "direction"
          ? ["왼쪽", "오른쪽"]
          : id === "timbre"
            ? ["사인파", "사각파"]
            : id === "interval"
              ? ["장3도", "완전5도", "옥타브"]
              : ["첫 번째", "두 번째"];
      const ans = Math.floor(Math.random() * opt.length);
      s.answer = ans;
      s.options = opt;
      if (id === "direction") tone(s, 520, t, 0.8, ans ? 1 : -1);
      else if (id === "timbre")
        tone(s, 330, t, 0.8, 0, 0.35, ans ? "square" : "sine");
      else if (id === "interval") {
        tone(s, 330, t, 0.52);
        tone(s, 330 * 2 ** ([4, 7, 12][ans] / 12), t + 0.63, 0.56);
      } else
        for (let k = 0; k < 2; k++)
          tone(
            s,
            id === "pitchPair" && ans === k ? 494 : 440,
            t + 0.65 * k,
            0.52,
            0,
            id === "loud" && k !== ans ? 0.18 : 0.58,
          );
      s.length = 12;
      value("문제 " + (s.n + 1), s.correct + " / " + s.n + " 정답");
      return;
    }
    if (id === "wave") {
      s.length = 30;
      s.voice = tone(
        s,
        +$("#hzF").value,
        t,
        30,
        0,
        0.46,
        $("#waveform").value,
      ).o;
      value($("#hzF").value + " Hz");
    }
    if (id === "mono") {
      tone(s, 440, t, 6);
      s.length = 6;
      value("중앙", "L + R");
    }
    if (id === "pan") {
      const p = tone(s, 415, t, 10).p;
      for (let i = 0; i <= 100; i++)
        p.pan.linearRampToValueAtTime(
          -Math.cos((i * Math.PI) / 25),
          t + i / 10,
        );
    }
    if (id === "sweep") {
      const o = tone(s, 40, t, 10).o;
      o.frequency.setValueAtTime(40, t);
      o.frequency.exponentialRampToValueAtTime(12000, t + 10);
    }
    if (id === "stereo" || id === "phase") {
      for (let j = 0; j < 8; j++)
        tone(
          s,
          440,
          t + j * 1.1,
          0.87,
          id === "stereo" ? (j % 2 ? 1 : -1) : 0,
          0.55,
          "sine",
          id === "phase" && j % 2 === 1,
        );
      s.length = 8.8;
    }
    if (id === "bass" || id === "treble") {
      s.tones =
        id === "bass"
          ? [40, 60, 80, 100, 120]
          : [4000, 6000, 8000, 10000, 12000];
      s.tones.forEach((f, i) => tone(s, f, t + 2 * i, 1.65, 0, 0.38));
    }
    if (["pink", "white", "brown"].includes(id)) {
      const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate),
        a = b.getChannelData(0);
      let x = 0,
        y = 0,
        z = 0;
      for (let i = 0; i < a.length; i++) {
        const f = Math.random() * 2 - 1;
        if (id === "pink") {
          x = 0.99765 * x + f * 0.099046;
          y = 0.963 * y + f * 0.2965164;
          z = 0.57 * z + f * 1.0526913;
          a[i] = (x + y + z + f * 0.1848) * 0.14;
        } else if (id === "brown") {
          x = (x + 0.02 * f) / 1.02;
          a[i] = x * 3.2;
        } else a[i] = f * 0.37;
      }
      const src = c.createBufferSource();
      src.buffer = b;
      src.loop = true;
      src.connect(s.an);
      src.start(t);
      src.stop(t + 10);
      value(info(id)[1]);
    }
    if (id === "beat" || id === "tap" || id === "pulse") {
      s.period = id === "pulse" ? 0.5 : 60 / +$("#bpmF").value;
      s.length = s.period * (id === "pulse" ? 20 : 24);
      for (let i = 0; i < (id === "pulse" ? 20 : 24); i++) {
        const at = t + i * s.period;
        s.times.push(at);
        tone(
          s,
          id === "pulse" ? 600 : i % 4 ? 700 : 1050,
          at,
          id === "pulse" ? 0.024 : 0.068,
          0,
          0.52,
        );
      }
      s.taps = [];
      s.lastTap = -1;
    }
  }
  function tap() {
    const s = state;
    if (!s?.running || s.id !== "tap") return;
    const i = Math.round((s.ctx.currentTime - s.start) / s.period);
    if (i < 0 || i >= 24 || i <= s.lastTap) return;
    s.lastTap = i;
    s.taps.push(Math.abs(s.ctx.currentTime - s.times[i]) * 1000);
    value(
      Math.round(s.taps.reduce((a, b) => a + b, 0) / s.taps.length) + " ms",
      "평균 오차 · " + s.taps.length + "회",
    );
  }
  function db(v) {
    return 20 * Math.log10(Math.max(v, 0.000001));
  }
  function analyse(s, elapsed) {
    let sum = 0,
      top = 0;
    const data = s.data;
    for (let v of data) {
      sum += v * v;
      top = Math.max(top, Math.abs(v));
    }
    const level = db(Math.sqrt(sum / data.length));
    s.peak = Math.max(s.peak, db(top));
    if (s.id === "clip") {
      if (top > 0.986 && !s.saturated) s.clips++;
      s.saturated = top > 0.986;
      value(s.clips + "회", s.peak.toFixed(1) + " dBFS");
      return;
    }
    if (s.id === "floor") {
      s.energy += sum / data.length;
      s.frames++;
      value(
        db(Math.sqrt(s.energy / s.frames)).toFixed(1) + " dBFS",
        "평균 입력",
      );
      return;
    }
    if (s.id === "sample") {
      value(
        Math.min(5, elapsed).toFixed(1) + " s",
        s.listening ? "재생" : "녹음",
      );
      return;
    }
    if (s.id === "pitch") {
      if (level < -50) {
        value("–", "입력 대기");
        return;
      }
      let best = 0,
        lag = 0;
      for (
        let k = Math.floor(s.ctx.sampleRate / 1050);
        k < Math.min(2000, s.ctx.sampleRate / 65);
        k++
      ) {
        let xy = 0,
          xx = 0;
        for (let j = 0; j < 1600; j += 3) {
          const a = data[j],
            b = data[j + k];
          xy += a * b;
          xx += a * a + b * b;
        }
        const c = (2 * xy) / Math.max(1e-12, xx);
        if (c > best) {
          best = c;
          lag = k;
        }
        if (best > 0.87 && c < best - 0.02) break;
      }
      if (best < 0.6 || !lag) {
        value("–", "음정 대기");
        return;
      }
      function corr(k) {
        let u = 0,
          v = 0;
        for (let j = 0; j < 1600; j += 3) {
          const a = data[j],
            b = data[j + k];
          u += a * b;
          v += a * a + b * b;
        }
        return (2 * u) / Math.max(1e-12, v);
      }
      const l = corr(lag - 1),
        r = corr(lag + 1),
        diff = 2 * best - l - r;
      const f =
          s.ctx.sampleRate /
          (lag +
            (diff > 1e-9
              ? Math.max(-0.5, Math.min(0.5, (r - l) / (2 * diff)))
              : 0)),
        m = 69 + 12 * Math.log2(f / 440),
        note = Math.round(m);
      value(
        ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"][
          note % 12
        ] +
          (Math.floor(note / 12) - 1),
        f.toFixed(1) + " Hz · " + Math.round((m - note) * 100) + " cent",
      );
      return;
    }
    if (s.id === "spectrum") {
      if (level < -72) {
        value("–", "입력 대기");
        return;
      }
      // Interpolate the peak in log magnitude so the result is not quantized to a single FFT bin.
      const bins = (s.dbins ??= new Float32Array(s.freq.length));
      s.an.getFloatFrequencyData(bins);
      let i = bins.indexOf(Math.max(...bins));
      const curvature = 2 * bins[i] - bins[i - 1] - bins[i + 1];
      if (Number.isFinite(curvature) && curvature > 0)
        i += Math.max(
          -0.5,
          Math.min(0.5, (bins[i + 1] - bins[i - 1]) / (2 * curvature)),
        );
      value(
        Math.round((i * s.ctx.sampleRate) / data.length) + " Hz",
        "최대 성분",
      );
      return;
    }
    value(level.toFixed(1) + " dBFS", "최고 " + s.peak.toFixed(1) + " dBFS");
  }
  function plot(s) {
    const cv = $(".sonic canvas");
    if (!cv) return;
    const g = cv.getContext("2d"),
      w = cv.width,
      h = cv.height,
      d = s.data;
    g.clearRect(0, 0, w, h);
    const color = getComputedStyle(document.body).getPropertyValue("--accent");
    g.strokeStyle = color;
    g.lineWidth = 1;
    g.globalAlpha = 0.14;
    for (let i = 0; i < 11; i++) {
      g.beginPath();
      g.moveTo((i * w) / 10, 0);
      g.lineTo((i * w) / 10, h);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(0, h / 2);
    g.lineTo(w, h / 2);
    g.stroke();
    g.globalAlpha = 1;
    if (s.id === "spectrum" || s.id === "meter") {
      const n = 72;
      for (let i = 0; i < n; i++) {
        const v =
          s.id === "meter"
            ? Math.max(0, Math.min(1, 1 + (s.level ?? -80) / 70)) > i / n
              ? 0.8
              : 0.06
            : (s.freq?.[Math.floor(2 ** (i / 7))] || 0) / 270;
        g.fillStyle = s.id === "meter" && i > 64 ? "#e47b31" : color;
        const a = Math.max(6, v * h);
        g.fillRect((i * w) / n, (h - a) / 2, Math.max(1, w / n - 4), a);
      }
      return;
    }
    const peak = d?.reduce((a, b) => Math.max(a, Math.abs(b)), 0.02) || 1;
    g.lineWidth = 3;
    g.beginPath();
    for (let i = 0; i < w; i++) {
      const x = i / w,
        y = d
          ? d[Math.floor(960 * x)] / peak
          : 0.16 * Math.sin(19 * x) * Math.sin(x * Math.PI) ** 3;
      g.lineTo(i, h / 2 - y * h * 0.42);
    }
    g.stroke();
  }
  function tick() {
    const s = state;
    if (!s?.running) return;
    const e = Math.max(0, s.ctx.currentTime - s.start),
      id = s.id;
    if (e >= s.length) {
      if (s.answer !== null) {
        value("시간 종료", s.correct + " / " + ++s.n + " 정답");
      }
      if (id === "sample" && !s.listening) {
        s.buffer = s.parts;
        value("5.0 s", "녹음 완료");
      }
      stop();
      return;
    }
    s.frame = requestAnimationFrame(tick);
    if (performance.now() - s.lastDraw < 30) return;
    s.lastDraw = performance.now();
    s.an.getFloatTimeDomainData(s.data);
    s.an.getByteFrequencyData(s.freq);
    if (mic.includes(id)) {
      if (id === "meter") s.level = db(Math.max(...s.data.map(Math.abs)));
      analyse(s, e);
    }
    if (id === "stereo") {
      const left = Math.floor(e / 1.1) % 2 === 0;
      value(left ? "왼쪽" : "오른쪽", left ? "L" : "R");
    }
    if (id === "pan") {
      const pan = -Math.cos((e * Math.PI) / 2.5);
      value(
        Math.abs(pan) < 0.03
          ? "중앙"
          : (pan < 0 ? "L " : "R ") + Math.round(Math.abs(pan) * 100) + "%",
      );
    }
    if (id === "phase") value(Math.floor(e / 1.1) % 2 === 0 ? "동상" : "역상");
    if (id === "sweep") value(Math.round(40 * 300 ** (e / 10)) + " Hz");
    if (id === "treble" || id === "bass")
      value(s.tones[Math.floor(e / 2)] + " Hz");
    if (id === "beat" || id === "pulse")
      value(
        (Math.floor(e / s.period) % (id === "pulse" ? 20 : 4)) + 1 + "",
        id === "beat" ? $("#bpmF").value + " BPM" : "펄스",
      );
    if (id === "tap" && !s.taps.length) value("탭", $("#bpmF").value + " BPM");
    plot(s);
  }
  async function play(listening = false) {
    const s = state;
    if (!s || s.running || s.waiting) return;
    const token = (s.token = {});
    s.waiting = true;
    controls();
    s.listening = listening;
    s.peak = -120;
    s.saturated = false;
    s.energy = s.frames = s.clips = 0;
    const useMic = mic.includes(s.id) && !listening;
    try {
      const c = output(s, useMic);
      const resume = c.resume();
      if (useMic) {
        post("mic", { active: true });
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
          video: false,
        });
        if (state !== s || s.token !== token) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        s.stream = stream;
        c.createMediaStreamSource(stream).connect(s.an);
        stream.getAudioTracks()[0].onended = () => {
          if (state === s && s.token === token) {
            stop();
            toast("마이크 연결이 끊겼습니다.");
          }
        };
      } else if (listening && !s.buffer) throw Error();
      await resume;
      if (state !== s || s.token !== token) return;
      s.start = c.currentTime + 0.055;
      s.length = Infinity;
      if (useMic) {
        if (s.id === "floor" || s.id === "sample") s.length = 5;
        if (s.id === "sample") {
          s.buffer = null;
          s.parts = c.createBuffer(1, c.sampleRate * 5, c.sampleRate);
          let offset = 0;
          const rec = (s.rec = c.createScriptProcessor(2048, 1, 1));
          s.an.connect(rec);
          rec.connect(c.destination);
          rec.onaudioprocess = (e) => {
            if (!s.parts) return;
            const a = e.inputBuffer.getChannelData(0);
            if (offset < s.parts.length) s.parts.copyToChannel(a, 0, offset);
            offset += a.length;
          };
        }
      } else if (listening) {
        const src = c.createBufferSource();
        src.buffer = s.buffer;
        src.connect(s.an);
        src.start(s.start);
        s.length = src.buffer.duration;
      } else signal(s);
      s.waiting = false;
      s.running = true;
      s.lastDraw = 0;
      controls();
      tick();
    } catch (error) {
      if (state === s && s.token === token) {
        stop();
        modal(
          useMic ? "마이크 연결 오류" : "재생 오류",
          useMic
            ? "<p>마이크 연결과 Windows 마이크 접근 권한을 확인하세요.</p>"
            : "<p>기본 출력 장치를 확인하세요.</p>",
        );
      }
    }
  }
  function action(a) {
    if (!state) return;
    const s = state;
    if (a === "clear") return nav("aTest", s.id);
    if (a === "play") return play();
    if (a === "listen") return play(true);
    if (a === "stop") return stop();
    if (a === "tap") return tap();
    if (a === "log") {
      if (!s.score || s.score === "–") return toast("저장할 결과가 없습니다.");
      Sound.record(info(s.id)[1], s.score);
      return toast("테스트 기록에 저장했습니다.");
    }
    if (a.startsWith("answer") && s.answer !== null) {
      const ok = +a.slice(6) === s.answer,
        word = s.options[s.answer];
      s.n++;
      if (ok) s.correct++;
      stop();
      value(ok ? "정답" : "정답 · " + word, s.correct + " / " + s.n + " 정답");
    }
  }
  return { library, view, enter, leave, action };
})();
