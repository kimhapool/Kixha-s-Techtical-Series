const MouseTests = (() => {
  const items = [
    ["buttons", "전체 버튼", "MousePointer2", "버튼을 누르거나 휠을 굴리세요"],
    ["cps", "클릭 속도", "Zap", "5초 동안 기본 버튼 연타"],
    ["aim", "정밀 조준", "Crosshair", "표적 10개 맞히기"],
    ["right", "보조 버튼 속도", "Timer", "5초 동안 보조 버튼 연타"],
    ["double", "더블 클릭", "Repeat", "연속 클릭 간격 측정"],
    ["bounce", "채터링 의심 입력", "Activity", "50 ms 미만의 연속 입력 감지"],
    ["hold", "누름 유지", "Hand", "기본 버튼을 길게 누르세요"],
    ["chord", "동시 누름", "Layers", "여러 버튼을 동시에 누르세요"],
    [
      "alternate",
      "교차 클릭",
      "ArrowLeftRight",
      "기본·보조 버튼을 번갈아 20회",
    ],
    ["wheel", "세로 휠", "ArrowDownUp", "위·아래로 스크롤"],
    ["horizontal", "가로 휠", "MoveHorizontal", "가로 휠 또는 Shift + 세로 휠"],
    ["scroll", "스크롤 속도", "Gauge", "5초 동안 스크롤"],
    ["path", "이동 궤적", "Route", "마우스를 움직이세요"],
    ["speed", "포인터 속도", "Gauge", "마우스를 빠르게 움직이세요"],
    ["distance", "이동 거리", "Ruler", "측정 영역에서 마우스 이동"],
    ["hz", "입력 보고 빈도 (Hz)", "Radio", "영역 안에서 원을 크게 그리세요"],
    ["dpi", "DPI 추정", "Focus", "클릭으로 측정 시작 · 수평 이동 후 다시 클릭"],
    ["line", "직선 정밀도", "ArrowRight", "왼쪽 점에서 오른쪽 점까지 드래그"],
    ["circle", "원 그리기", "CircleCheck", "원을 따라 한 바퀴 드래그"],
    [
      "drag",
      "드래그 앤 드롭",
      "SquareDashedMousePointer",
      "파란 점을 빈 원으로 옮기세요",
    ],
    ["reaction", "반응 시간", "Clock3", "클릭 후 초록색으로 바뀌면 다시 클릭"],
    ["flick", "플릭 속도", "Waypoints", "좌우 표적을 번갈아 10회 클릭"],
    ["track", "이동 표적 추적", "Target", "클릭 후 10초간 표적 따라가기"],
    ["grid", "순서 클릭", "Grid3x3", "숫자 1부터 9까지 순서대로"],
    ["memory", "위치 기억", "Brain", "표시된 표적 3개의 위치 기억하기"],
    ["shrink", "미세 조정", "ScanLine", "점점 작아지는 표적 8개 맞히기"],
    ["burst", "순간 클릭", "Zap", "1초 동안 기본 버튼 연타"],
  ];
  let s,
    frame,
    handles,
    observer,
    sequence = 0;
  const item = (id) => items.find((x) => x[0] === id);
  function library() {
    const rows = items.map(
      ([id, t, i], n) =>
        '<button data-a="m-open-' +
        id +
        '" class="' +
        (n < 3 ? "feature mFeature" : "testrow") +
        '">' +
        svg(i, n < 3 ? 30 : 19) +
        "<span>" +
        t +
        "</span>" +
        svg("ChevronRight", 17) +
        "</button>",
    );
    return (
      '<div class="wrap library"><div class="between title"><h1>마우스 테스트</h1><input type="search" aria-label="테스트 검색" placeholder="검색" id="msFind"></div><div class="features">' +
      rows.slice(0, 3).join("") +
      '</div><div class="columns">' +
      ["버튼과 휠", "센서와 궤적", "조준과 반응"]
        .map(
          (t, i) =>
            "<section><h3>" +
            t +
            "</h3>" +
            rows.slice(3 + i * 8, 11 + i * 8).join("") +
            "</section>",
        )
        .join("") +
      '</div><div id="mEmpty" hidden>검색 결과 없음</div></div>'
    );
  }
  function view(id) {
    const [_, name, icon, hint] = item(id);
    return (
      '<div class="wrap mLab"><div class="between title"><div class="bar">' +
      ib("mTests", "테스트 목록", "ChevronLeft") +
      "<h1>" +
      name +
      '</h1></div><div class="bar">' +
      (id === "dpi"
        ? select(
            "mpLength",
            { 1: "1 cm", 2: "2 cm", 5: "5 cm", 10: "10 cm" },
            "2",
          )
        : "") +
      ib("m-again", "초기화", "RotateCcw") +
      btn("m-record", "기록 저장", "Save") +
      '</div></div><div class="mStats"></div><div id="mPad" class="glass"><canvas aria-label="' +
      hint +
      '"></canvas>' +
      (id === "buttons"
        ? '<div id="mKeys">' + PointerUI.illustration() + "</div>"
        : "") +
      '</div><div class="mHint">' +
      svg(icon, 17) +
      "<span>" +
      hint +
      "</span></div></div>"
    );
  }
  function leave() {
    cancelAnimationFrame(frame);
    observer?.disconnect();
    handles?.abort();
    if (s?.meter) post("meter", { active: false });
    s = null;
  }
  const now = () => performance.now();
  function meter(active) {
    if (s.meter === active) return;
    s.meter = active;
    if (active) s.sequence = ++sequence;
    post("meter", { active, sequence: s.sequence });
  }
  function enter(id) {
    if (!id) {
      $("#msFind").oninput = (e) => {
        const q = e.target.value.toLowerCase().replaceAll(" ", "");
        $$(".library button").forEach(
          (b) =>
            (b.hidden = !b.textContent
              .toLowerCase()
              .replaceAll(" ", "")
              .includes(q)),
        );
        $$(".library section,.library .features").forEach(
          (el) => (el.hidden = !el.querySelector("button:not([hidden])")),
        );
        $("#mEmpty").hidden = !!$(".library button:not([hidden])");
      };
      return;
    }
    const pad = $("#mPad"),
      cv = pad.querySelector("canvas");
    handles = new AbortController();
    const on = (el, k, fn) =>
      el.addEventListener(k, fn, { signal: handles.signal, passive: false });
    s = {
      id,
      pad,
      cv,
      g: cv.getContext("2d"),
      buttons: [0, 0, 0, 0, 0],
      held: new Set(),
      meter: false,
      x: 0,
      y: 0,
      path: [],
      distance: 0,
      speed: 0,
      peak: 0,
      t0: 0,
      at: 0,
      start: 0,
      elapsed: 0,
      n: 0,
      miss: 0,
      best: 0,
      sum: 0,
      count: 0,
      hz: 0,
      rawX: 0,
      rawY: 0,
      up: 0,
      down: 0,
      value: 0,
      turns: 0,
      done: false,
      slots: Array.from({ length: 9 }, (_, i) => i + 1),
      target: [0.5, 0.5],
    };
    for (let i = 8; i > 0; i--) {
      let j = Math.floor(Math.random() * (i + 1));
      [s.slots[i], s.slots[j]] = [s.slots[j], s.slots[i]];
    }
    if (id === "flick" || id === "drag") s.target = [0.78, 0.5];
    if (id === "memory") s.reveal = now() + 2200;
    const resize = () => {
      s.w = pad.clientWidth;
      s.h = pad.clientHeight;
      let d = Math.min(devicePixelRatio, 2);
      cv.width = s.w * d;
      cv.height = s.h * d;
      s.g.setTransform(d, 0, 0, d, 0, 0);
    };
    observer = new ResizeObserver(resize);
    observer.observe(pad);
    resize();
    on(pad, "contextmenu", (e) => e.preventDefault());
    on(pad, "auxclick", (e) => e.preventDefault());
    on(pad, "dblclick", () => {
      s.doubles = (s.doubles || 0) + 1;
    });
    on(pad, "mousedown", press);
    on(window, "mouseup", release);
    on(pad, "mousemove", move);
    on(pad, "wheel", wheel);
    on(pad, "mouseenter", () => {
      if (id === "hz") meter(true);
    });
    on(pad, "mouseleave", () => {
      s.last = null;
      if (id === "hz") meter(false);
      s.inside = false;
    });
    on(window, "blur", () => {
      s.held.clear();
      s.grab = false;
      s.at = 0;
      s.last = null;
      if (s.meter) {
        meter(false);
        if (id === "dpi") {
          s.start = 0;
          hint("측정 중단 · 클릭으로 다시 시작");
        }
      }
    });
    if (id === "dpi")
      on($("#mpLength"), "change", () => {
        meter(false);
        s.rawX = s.rawY = s.start = 0;
        s.done = false;
        hint(item(id)[3]);
      });
    if (id === "buttons") $("#mKeys svg").removeAttribute("role");
    if (!pref.history) $('[data-a="m-record"]').hidden = true;
    draw();
  }
  const hint = (t) => ($(".mHint span").textContent = t);
  const xy = (e) => {
    const b = s.cv.getBoundingClientRect();
    s.x = e.clientX - b.left;
    s.y = e.clientY - b.top;
    s.inside = s.x >= 0 && s.y >= 0 && s.x < s.w && s.y < s.h;
  };
  const dist = (x, y) => Math.hypot(s.x - x * s.w, s.y - y * s.h);
  const radius = () => Math.min(s.h * 0.32, s.w * 0.22);
  const size = () =>
    s.id === "shrink" ? 30 - 3 * Math.min(7, s.n) : s.id === "aim" ? 17 : 25;
  const slot = (i) => [
    0.5 + (((i % 3) - 1) * Math.min(110, s.h * 0.29)) / s.w,
    0.5 + (Math.floor(i / 3) - 1) * 0.29,
  ];
  function finish() {
    s.done = true;
    s.elapsed = s.start ? (now() - s.start) / 1000 : 0;
    hint("완료 · 초기화로 다시 측정");
  }
  function press(e) {
    e.preventDefault();
    xy(e);
    if (s.done || e.button > 4 || s.held.has(e.button)) return;
    const t = now(),
      b = e.button,
      id = s.id;
    if (s.start && s.limit && t - s.start >= s.limit * 1000) return;
    s.held.add(b);
    s.buttons[b]++;
    s.best = Math.max(s.held.size, s.best);
    s.pulse = [s.x, s.y, t];
    s.lastButton = b;
    if (id === "chord" || id === "buttons") return;
    if (id === "alternate") {
      if (s.prev === b || b === 1 || b > 2) {
        s.miss++;
        return;
      }
      s.start ||= t;
      s.prev = b;
      if (++s.n === 20) finish();
      return;
    }
    if (b !== (id === "right" ? 2 : 0)) return;
    if (["cps", "right", "burst"].includes(id)) {
      s.start ||= t;
      s.n++;
      return;
    }
    if (id === "double" || id === "bounce") {
      if (s.at) {
        s.value = t - s.at;
        s.sum += s.value;
        s.n++;
        if (s.value < 50) s.miss++;
      }
      s.at = t;
      return;
    }
    if (id === "hold") {
      s.at = t;
      return;
    }
    if (id === "reaction") {
      if (!s.go) {
        s.go = t + 1300 + Math.random() * 2200;
        hint("대기");
        return;
      }
      if (!s.signal) {
        s.go = 0;
        s.miss++;
        hint("너무 빨랐어요 · 클릭으로 다시 시작");
        return;
      }
      s.value = t - s.signal;
      s.peak = s.peak ? Math.min(s.value, s.peak) : s.value;
      s.n++;
      s.signal = s.go = 0;
      hint("클릭으로 다음 시도");
      return;
    }
    if (id === "dpi") {
      if (!s.start) {
        s.rawX = s.rawY = 0;
        s.start = t;
        meter(true);
        hint($("#mpLength").value + " cm 이동 후 클릭 · 창 안에서 측정 종료");
      } else {
        meter(false);
        finish();
        hint("측정 종료 · 상대 이동 입력 기준");
      }
      return;
    }
    if (id === "track") {
      s.start ||= t;
      return;
    }
    if (["drag", "line", "circle"].includes(id)) {
      if (
        (id === "circle"
          ? Math.abs(dist(0.5, 0.5) - radius())
          : dist(0.22, 0.5)) > 27
      ) {
        s.miss++;
        return;
      }
      s.grab = true;
      s.path = [];
      s.start = t;
      if (id !== "drag") s.sum = s.n = s.turns = s.error = 0;
      s.angle = Math.atan2(s.y - s.h / 2, s.x - s.w / 2);
      return;
    }
    if (["aim", "flick", "shrink"].includes(id)) {
      s.start ||= t;
      if (dist(...s.target) > size()) {
        s.miss++;
        return;
      }
      if (++s.n === (id === "shrink" ? 8 : 10)) return finish();
      s.target =
        id === "flick"
          ? [s.n % 2 ? 0.22 : 0.78, 0.5]
          : [0.11 + Math.random() * 0.78, 0.15 + Math.random() * 0.7];
      return;
    }
    if (id === "grid" || id === "memory") {
      if (s.reveal > t) return;
      s.start ||= t;
      const i = s.slots.findIndex(
        (_, i) => dist(...slot(i)) <= Math.min(32, s.h * 0.118),
      );
      if (i < 0 || s.slots[i] === 0) return;
      if (id === "grid" ? s.slots[i] === s.n + 1 : s.slots[i] <= 3) {
        s.slots[i] = 0;
        s.n++;
        if (s.n === (id === "grid" ? 9 : 3)) finish();
      } else {
        s.miss++;
        s.bad = i;
        s.until = t + 260;
      }
    }
  }
  function release(e) {
    if (!s.held.delete(e.button) || e.button !== 0 || s.done) return;
    if (s.id === "hold" && s.at) {
      s.value = now() - s.at;
      s.peak = Math.max(s.peak, s.value);
      s.at = 0;
      s.n++;
    }
    if (!s.grab) return;
    xy(e);
    s.grab = false;
    if (s.id === "drag") {
      if (dist(...s.target) < 30) {
        s.n++;
        s.sum += now() - s.start;
        s.target = [0.55 + Math.random() * 0.36, 0.16 + Math.random() * 0.68];
        if (s.n === 5) finish();
      } else s.miss++;
    } else if (
      s.n > 3 &&
      (s.id === "line" ? dist(0.78, 0.5) < 30 : Math.abs(s.turns) > 5.9)
    ) {
      finish();
    } else {
      hint("끝까지 드래그해서 다시 시도하세요");
      s.sum = s.n = s.turns = 0;
    }
  }
  function move(e) {
    xy(e);
    if (s.done) return;
    const t = now(),
      id = s.id;
    if (id === "hz" && !s.meter) meter(true);
    if (s.last) {
      const dx = s.x - s.last[0],
        dy = s.y - s.last[1],
        dt = Math.max(1, t - s.last[2]);
      const d = Math.hypot(dx, dy);
      s.distance += d;
      s.speed = 0.65 * s.speed + (0.35 * d * 1000) / dt;
      s.peakSpeed = Math.max(s.peakSpeed || 0, s.speed);
    }
    s.last = [s.x, s.y, t];
    if (s.grab && (id === "line" || id === "circle")) {
      let err = Math.abs(s.y - s.h / 2);
      if (id === "circle") {
        err = Math.abs(dist(0.5, 0.5) - radius());
        let a = Math.atan2(s.y - s.h / 2, s.x - s.w / 2);
        s.turns += Math.atan2(Math.sin(a - s.angle), Math.cos(a - s.angle));
        s.angle = a;
      }
      s.n++;
      s.sum += err;
      s.error = Math.max(s.error, err);
    }
    if (["path", "distance", "speed"].includes(id) || s.grab) {
      s.path.push([s.x, s.y]);
      if (s.path.length > 1400) s.path.shift();
    }
  }
  function wheel(e) {
    e.preventDefault();
    if (s.done) return;
    let d =
      s.id === "horizontal"
        ? e.deltaX || (e.shiftKey && e.deltaY) || 0
        : e.deltaY;
    if (s.id === "scroll") {
      if (!d || (s.start && now() - s.start >= 5000)) return;
      s.start ||= now();
      s.n++;
    }
    if (d > 0) s.down++;
    if (d < 0) s.up++;
    s.value = d;
    s.spin = now();
  }
  function raw({ samples, ms, dx, dy, sequence }) {
    if (!s || sequence !== s.sequence) return;
    if (s.id === "hz" && samples > 1 && ms > 0) {
      s.hz = ((samples - 1) * 1000) / ms;
      s.count += samples - 1;
      s.sum += ms;
      s.peak = Math.max(s.hz, s.peak);
      s.lastHz = now();
      s.path.push(s.hz);
      if (s.path.length > 70) s.path.shift();
    }
    if (s.id === "dpi" && s.start) {
      s.rawX += dx;
      s.rawY += dy;
      s.frozen = false;
    }
  }
  function stats(t) {
    const { id, n, miss, buttons, held, value, best, sum, peak, elapsed } = s;
    const ratio = (a, b) => (b ? (a / b).toFixed(2) : "–"),
      pct = (a, b) => (b ? Math.round((100 * a) / b) + "%" : "–");
    const sec = elapsed.toFixed(2) + " s";
    const button = ["왼쪽", "휠", "오른쪽", "뒤로", "앞으로"];
    switch (id) {
      case "buttons":
        return button
          .map((b, i) => [b, buttons[i]])
          .concat([["휠 ↑ / ↓", s.up + " / " + s.down]]);
      case "chord":
        return [
          ["동시 입력", held.size],
          ["최대", best],
          ["누른 버튼", [...held].map((i) => button[i]).join(" + ") || "–"],
        ];
      case "hold":
        return [
          ["유지 시간", ((s.at ? t - s.at : value) / 1000).toFixed(3) + " s"],
          ["최장", (peak / 1000).toFixed(3) + " s"],
          ["해제", n],
        ];
      case "double":
        return [
          ["최근 간격", Math.round(value) + " ms"],
          ["평균", ratio(sum, n) + " ms"],
          ["더블 클릭", s.doubles || 0],
        ];
      case "bounce":
        return [
          ["의심 입력", miss],
          ["최근 간격", Math.round(value) + " ms"],
          ["측정 간격", n],
        ];
      case "cps":
      case "right":
      case "scroll":
      case "burst":
        return [
          [
            id === "scroll" ? "휠 이벤트/s" : "CPS",
            ratio(n, s.done ? s.limit : Math.max(0.1, elapsed)),
          ],
          ["횟수", n],
          ["남은 시간", Math.max(0, s.limit - elapsed).toFixed(2) + " s"],
        ];
      case "wheel":
      case "horizontal":
        return [
          [id === "wheel" ? "위" : "왼쪽", s.up],
          [id === "wheel" ? "아래" : "오른쪽", s.down],
          ["최근 델타", Math.round(value)],
        ];
      case "hz":
        return !s.count
          ? [
              ["현재", "–"],
              ["평균", "–"],
              ["최대", "–"],
            ]
          : [
              ["현재", Math.round(t - s.lastHz < 450 ? s.hz : 0) + " Hz"],
              ["평균", Math.round((s.count * 1000) / (sum || 1)) + " Hz"],
              ["최대", Math.round(peak) + " Hz"],
            ];
      case "dpi":
        return [
          [
            "추정 DPI",
            !s.rawX
              ? "–"
              : Math.round((Math.abs(s.rawX) * 2.54) / +$("#mpLength").value),
          ],
          ["X 카운트", s.rawX],
          ["Y 카운트", s.rawY],
        ];
      case "path":
      case "distance":
      case "speed":
        return id === "path"
          ? [
              ["X", Math.round(s.x)],
              ["Y", Math.round(s.y)],
              ["누적 거리", Math.round(s.distance) + " px"],
            ]
          : [
              [
                id === "distance" ? "누적 거리" : "최고 속도",
                id === "distance"
                  ? Math.round(s.distance) + " px"
                  : Math.round(s.peakSpeed || 0) + " px/s",
              ],
              [
                "현재 속도",
                Math.round(t - s.last?.[2] < 140 ? s.speed : 0) + " px/s",
              ],
              ["기록 점", s.path.length],
            ];
      case "reaction":
        return [
          ["반응 시간", Math.round(value) + " ms"],
          ["최단", Math.round(peak) + " ms"],
          ["성공 / 조기 입력", n + " / " + miss],
        ];
      case "line":
      case "circle":
        return [
          ["평균 오차", ratio(sum, n) + " px"],
          ["최대 오차", Math.round(s.error || 0) + " px"],
          ["측정 점", n],
        ];
      case "track":
        return [
          ["추적률", pct(sum, elapsed)],
          ["추적 시간", sum.toFixed(2) + " s"],
          ["남은 시간", Math.max(0, 10 - elapsed).toFixed(2) + " s"],
        ];
      case "drag":
        return [
          ["이동", n + " / 5"],
          ["평균", ratio(sum, n) + " ms"],
          ["실패", miss],
        ];
      default:
        return [
          ["성공", n],
          ["정확도", pct(n, n + miss)],
          ["시간", sec],
        ];
    }
  }
  function draw() {
    let t = now();
    if (
      s.lastPaint &&
      t - s.lastPaint < 14 &&
      s.id !== "reaction" &&
      s.id !== "track"
    ) {
      frame = requestAnimationFrame(draw);
      return;
    }
    s.lastPaint = t;
    const { g, id, w, h, x, y } = s;
    const cx = w / 2,
      cy = h / 2;
    if (!s.done) {
      s.elapsed = s.start ? (t - s.start) / 1000 : 0;
      s.limit =
        id === "burst"
          ? 1
          : id === "track"
            ? 10
            : ["cps", "scroll", "right"].includes(id)
              ? 5
              : Infinity;
      if (s.elapsed >= s.limit) {
        finish();
        s.elapsed = s.limit;
      }
    }
    const blue = document.body.dataset.theme === "dark" ? "#71c2ff" : "#1478ec",
      ink = getComputedStyle(document.body).getPropertyValue("--ink");
    const disc = (x, y, r, c, line = 0) => {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      if (line) {
        g.lineWidth = line;
        g.strokeStyle = c;
        g.stroke();
      } else {
        g.fillStyle = c;
        g.fill();
      }
    };
    const text = (v, a = cx, b = cy, col = ink, sz = 24) => {
      g.textBaseline = "middle";
      g.textAlign = "center";
      g.fillStyle = col;
      g.font = "650 " + sz + "px P";
      g.fillText(v, a, b);
    };
    const target = (a, b, r) => {
      disc(a, b, r, blue);
      disc(a, b, r * 0.6, "#fff", 1.5);
      disc(a, b, 2, "#fff");
    };
    const path = (arr) => {
      g.lineWidth = 2;
      g.strokeStyle = blue;
      g.lineJoin = "round";
      g.beginPath();
      for (const [a, b] of arr) g.lineTo(a, b);
      g.stroke();
    };
    g.clearRect(0, 0, w, h);
    if (id === "buttons") {
      $$("#mKeys [data-key]").forEach((k) => {
        const b = +k.dataset.key;
        k.classList.toggle(
          "down",
          s.held.has(b) || (b === 1 && t - s.spin < 160),
        );
        k.classList.toggle("seen", s.buttons[b] > 0);
      });
    } else if (
      [
        "cps",
        "right",
        "burst",
        "double",
        "chord",
        "hold",
        "alternate",
        "bounce",
        "wheel",
        "horizontal",
        "scroll",
      ].includes(id)
    ) {
      const r = Math.min(98, h * 0.31);
      disc(cx, cy, r, blue + "12");
      disc(cx, cy, r, blue + "44", 2);
      let msg =
        id === "chord"
          ? s.held.size
          : id === "alternate"
            ? s.prev === 0
              ? "보조"
              : s.prev === 2
                ? "기본"
                : "교차"
            : id === "hold"
              ? ((s.at ? t - s.at : s.value) / 1000).toFixed(2) + " s"
              : ["double", "bounce"].includes(id)
                ? Math.round(s.value) + " ms"
                : id === "wheel"
                  ? s.value > 0
                    ? "↓"
                    : s.value < 0
                      ? "↑"
                      : "↕"
                  : id === "horizontal"
                    ? s.value > 0
                      ? "→"
                      : s.value < 0
                        ? "←"
                        : "↔"
                    : s.n;
      text(msg, cx, cy, blue, Math.min(r * 0.38, 38));
      g.beginPath();
      g.arc(
        cx,
        cy,
        r,
        -Math.PI / 2,
        Math.PI *
          (2 *
            (s.elapsed / s.limit ||
              Math.min(
                1,
                s.held.size ||
                  Math.max(0, 1 - (t - (s.spin || s.at || 0)) / 240),
              )) -
            0.5),
      );
      g.lineWidth = 5;
      g.strokeStyle = blue;
      g.stroke();
    } else if (id === "reaction") {
      if (s.go && t >= s.go && !s.signal) {
        s.signal = t;
        hint("지금 클릭");
      }
      g.fillStyle = s.signal ? "#06885b" : s.go ? "#c44a3e" : "#0b66db";
      g.fillRect(0, 0, w, h);
      text(
        s.signal
          ? "클릭"
          : s.go
            ? "대기"
            : s.value
              ? Math.round(s.value) + " ms"
              : "시작",
        cx,
        cy,
        "#fff",
        36,
      );
    } else if (id === "hz") {
      if (!s.path.length) text("입력 대기", cx, cy, blue, 26);
      else
        path(
          s.path.map((v, i) => [
            24 + ((w - 48) * i) / 69,
            h - 30 - ((h - 60) * v) / Math.max(125, s.peak),
          ]),
        );
    } else if (id === "dpi") {
      text(
        s.start && !s.done
          ? "⟶   " + $("#mpLength").value + " cm"
          : s.done && !s.rawX
            ? "상대 이동 입력 없음"
            : s.done
              ? Math.round((Math.abs(s.rawX) * 2.54) / +$("#mpLength").value) +
                " DPI"
              : "측정 시작",
        cx,
        cy,
        blue,
        34,
      );
    } else if (id === "memory" || id === "grid") {
      s.slots.forEach((num, i) => {
        let [a, b] = slot(i);
        a *= w;
        b *= h;
        const active = id === "memory" && s.reveal > t && num <= 3;
        disc(
          a,
          b,
          Math.min(32, h * 0.118),
          i === s.bad && s.until > t
            ? "#ff6644"
            : !num
              ? "#13bb8977"
              : active
                ? blue
                : blue + "23",
        );
        if (id === "grid" && num) text(num, a, b);
      });
    } else if (id === "track") {
      const u = s.elapsed;
      let a = cx + w * 0.34 * Math.sin(u * 1.8),
        b = cy + h * 0.32 * Math.sin(u * 2.7);
      if (!s.done && s.start && s.inside && Math.hypot(x - a, y - b) < 34)
        s.sum += Math.max(0, u - (s.u || 0));
      s.u = u;
      target(a, b, 34);
    } else if (["aim", "flick", "shrink", "drag"].includes(id)) {
      if (!s.done) {
        let [a, b] = s.target;
        if (id === "drag") {
          disc(a * w, b * h, 30, blue, 2);
          target(s.grab ? x : 0.22 * w, s.grab ? y : cy, 20);
        } else target(a * w, b * h, size());
      } else text("완료");
    } else {
      if (id === "line") {
        g.setLineDash([6, 5]);
        path([
          [0.22 * w, cy],
          [0.78 * w, cy],
        ]);
        g.setLineDash([]);
        disc(0.22 * w, cy, 16, blue);
        disc(0.78 * w, cy, 20, blue, 2);
      }
      if (id === "circle") disc(cx, cy, radius(), blue + "66", 3);
      path(s.path);
      if (s.inside) disc(x, y, 5, blue);
    }
    if (s.pulse && motionOK() && t - s.pulse[2] < 240) {
      let f = (t - s.pulse[2]) / 240;
      g.globalAlpha = 1 - f;
      disc(s.pulse[0], s.pulse[1], 6 + 32 * f, blue, 2);
      g.globalAlpha = 1;
    }
    if (!s.lastRender || t - s.lastRender > 40 || (s.done && !s.frozen)) {
      const values = stats(t);
      s.lastRender = t;
      s.frozen = s.done;
      if (!$(".mStats b"))
        $(".mStats").innerHTML = values
          .map(([k, v]) => "<div><span>" + k + "</span><b></b></div>")
          .join("");
      $$(".mStats b").forEach((b, i) => {
        if (b.textContent !== String(values[i][1]))
          b.textContent = values[i][1];
      });
    }
    frame = requestAnimationFrame(draw);
  }
  function action(a) {
    if (a === "again") return nav("mTest", s.id);
    if (a === "record") {
      if (
        (s.id === "hz" && !s.count) ||
        (s.id === "dpi" && (!s.rawX || !s.done)) ||
        (!s.buttons.some(Boolean) &&
          !s.distance &&
          !s.down &&
          !s.up &&
          !s.count)
      )
        return toast("측정값이 없습니다.");
      const score = stats(now())
        .map(([k, v]) => k + " " + v)
        .join(" · ");
      PointerUI.record(item(s.id)[1], score);
      toast("테스트 기록에 저장했습니다.");
    }
  }
  return { library, view, enter, leave, action, raw };
})();
