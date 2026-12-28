const catalog = [
  ["all", "전체 키 입력", "Keyboard"],
  ["kps", "KPS 테스트", "Zap"],
  ["typing", "타자 연습", "Type"],
  ["roll", "동시 입력", "Layers"],
  ["chatter", "채터링", "Waves"],
  ["repeat", "자동 반복", "Repeat"],
  ["hold", "누름 시간", "Timer"],
  ["gap", "입력 간격", "ArrowLeftRight"],
  ["release", "키 전환 공백", "ArrowDownUp"],
  ["heat", "입력 히트맵", "Grid3x3"],
  ["balance", "좌우 사용 비율", "Hand"],
  ["code", "키 코드 분석", "ScanLine"],
  ["reaction", "반응 속도", "Gauge"],
  ["aim", "무작위 키 찾기", "Crosshair"],
  ["alternate", "두 키 교대", "Replace"],
  ["rhythm", "리듬 정확도", "AudioLines"],
  ["pair", "동시 타격 편차", "ChevronsLeftRight"],
  ["double", "더블 탭", "Fingerprint"],
  ["sustain", "지구력", "Activity"],
  ["target", "누름 시간 맞추기", "Target"],
  ["memory", "순서 기억", "Brain"],
  ["chord", "조합 키", "Command"],
  ["arrows", "방향키 패턴", "Route"],
  ["num", "숫자 입력", "Hash"],
  ["special", "특수문자 입력", "TextCursorInput"],
  ["words", "단어 스프린트", "BookOpen"],
  ["proof", "오타 교정", "Pencil"],
  ["copy", "코드 따라 쓰기", "FileText"],
];
const textModes = ["typing", "num", "special", "words", "proof", "copy"];
const diagnosis = catalog
  .slice(0, 12)
  .map((t) => t[0])
  .filter((x) => !["kps", "typing"].includes(x));
function library() {
  const tiles = catalog
    .slice(0, 3)
    .map(
      ([id, name], i) =>
        '<button data-a="test-' +
        id +
        '" class="feature ' +
        id +
        '"><span>' +
        name +
        svg("ArrowRight", 19) +
        "</span>" +
        (i === 0
          ? '<div class="instrument" aria-hidden="true">' + board() + "</div>"
          : i === 1
            ? '<div class="meterArt" aria-hidden="true">' +
              [
                3, 6, 4, 11, 9, 6, 5, 11, 16, 12, 8, 10, 17, 20, 12, 9, 19, 23,
                16, 10, 5, 7, 3,
              ]
                .map(
                  (v, i) =>
                    '<i style="--level:' + v + ";--index:" + i + '"></i>',
                )
                .join("") +
              "</div>"
            : '<div class="typeArt" aria-hidden="true">Aa<span>가</span><i></i></div>') +
        "</button>",
    )
    .join("");
  const list = (from, to) =>
    catalog
      .slice(from, to)
      .map(
        ([id, name, ic]) =>
          '<button class="testrow" data-a="test-' +
          id +
          '">' +
          svg(ic, 18) +
          name +
          svg("ChevronRight", 15) +
          "</button>",
      )
      .join("");
  return (
    '<div class="wrap library"><div class="between title"><h1>키보드 테스트</h1><label class="search"><svg width="16" height="16" viewBox="0 0 20 20" stroke="currentColor" stroke-width="2" fill="none"><circle cx="8" cy="8" r="6"/><path d="M12 12l6 6"/></svg><input type="search" id="findTest" placeholder="테스트 검색" aria-label="테스트 검색" maxlength="64"></label></div><div class="features">' +
    tiles +
    '</div><div class="columns">' +
    [
      ["입력 진단", 3, 12],
      ["속도와 정밀도", 12, 20],
      ["패턴과 타이핑", 20, 28],
    ]
      .map(
        ([title, start, end]) =>
          "<section><h3>" + title + "</h3>" + list(start, end) + "</section>",
      )
      .join("") +
    '</div><div class="noMatch" role="status" hidden>일치하는 테스트가 없습니다.</div></div>'
  );
}
function filterLibrary(value) {
  const normalized = (v) => v.toLowerCase().replace(/\s/g, "");
  const query = normalized(value);
  let total = 0;
  for (const [id, name] of catalog) {
    const hit = normalized(name + " " + id).includes(query);
    $('[data-a="test-' + id + '"]').hidden = !hit;
    if (hit) total++;
  }
  for (const group of $$(".features,.columns section")) {
    group.hidden = !group.querySelector("button:not([hidden])");
  }
  $(".noMatch").hidden = total > 0;
}
const samples = {
  typing: [
    "아침 햇살이 창문을 지나 책상 위에 내려앉았다.",
    "조용한 골목 끝에서 자전거 종소리가 들렸다.",
    "가까이에서 보면 저마다 다른 색을 가진 나뭇잎이다.",
    "오늘은 조금 일찍 일어나 강을 따라 걸었다.",
    "흰 구름 사이로 비행기가 천천히 지나간다.",
    "The quiet street fills with morning light.",
    "A small change can make a big difference.",
    "Pack my box with five dozen liquor jugs.",
    "Every key has a different sound.",
    "Bright stars shimmer above the lake.",
  ],
  special: [
    "#@! $%& *() [] {}",
    "+ - = / ? : ; _ ~",
    '<div id="main">',
    "user.name+1@example.org",
  ],
  words: [
    "기차 소리 바람 가방 구름 소금 여름 자전거",
    "keyboard river window blue apple sunset",
    "단풍 계절 지구 바늘 거울 창문 모래 신발",
    "apple runner finger music time water",
  ],
  proof: [
    "키보드 입력을 확인합니다.",
    "Practice makes perfect.",
    "바람이 시원하게 불었다.",
    "A little bit of sunshine.",
  ],
  copy: [
    "const sum = (a, b) => a + b;",
    "for (let i = 0; i < 10; i++) {}",
    'print("Hello, world!")',
    "if (count >= 3) return true;",
  ],
};
let testTimer,
  trigger,
  round = 0,
  lang = "ko",
  seconds = 10,
  threshold = 30,
  bpm = 120;
const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
const ms = (n) => Math.round(n) + " ms",
  percent = (n) => Math.round(n * 100) + "%",
  pick = (a) => a[Math.floor(Math.random() * a.length)];
function testView(id) {
  const title = catalog.find((t) => t[0] === id)[1],
    text = textModes.includes(id),
    diag = diagnosis.includes(id);
  let controls = diag
    ? layout()
    : id === "kps"
      ? select(
          "seconds",
          { 5: "5초", 10: "10초", 30: "30초", 60: "60초" },
          "" + seconds,
        )
      : id === "typing"
        ? select("lang", { ko: "한국어", en: "English" }, lang)
        : id === "rhythm"
          ? select(
              "bpm",
              { 60: "60 BPM", 90: "90 BPM", 120: "120 BPM", 150: "150 BPM" },
              "" + bpm,
            )
          : "";
  if (id === "chatter")
    controls += select(
      "threshold",
      { 15: "15 ms", 30: "30 ms", 50: "50 ms", 80: "80 ms" },
      "" + threshold,
    );
  return (
    '<div class="wrap test"><div class="between"><div>' +
    heading(title) +
    '</div><div class="bar">' +
    controls +
    ib("reset", "처음부터", "RotateCcw") +
    btn("pause", "일시정지", "Pause") +
    btn("finish", pref.history ? "결과 저장" : "결과 보기", "Save", "primary") +
    '</div></div><section class="metrics glass"></section>' +
    (diag
      ? board() +
        '<section class="glass events"><h3 id="active"></h3><div id="log"></div></section>'
      : text
        ? '<section class="glass editor"><div id="sample"></div><textarea id="entry" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="입력 시작" aria-label="입력 시작"></textarea><footer>' +
          btn("next", "다음 문제", "ArrowRight") +
          "</footer></section>"
        : '<section class="glass stage"><div id="task"></div><div id="hint"></div><div id="plot"></div></section>') +
    "</div>"
  );
}
function initTest(id) {
  const s = (current = {
    id,
    name: catalog.find((t) => t[0] === id)[1],
    held: new Map(),
    seen: new Map(),
    up: new Map(),
    downs: [],
    gaps: [],
    times: [],
    events: [],
    peak: 0,
    left: 0,
    right: 0,
    count: 0,
    mistakes: 0,
    hits: 0,
    score: "",
    started: null,
    paused: false,
    ended: false,
    step: 0,
    repeats: 0,
    focus: 0,
    rolling: [],
    peakRate: 0,
  });
  s.text = textModes.includes(id);
  s.diag = diagnosis.includes(id);
  if (s.text) {
    let arr =
      id === "typing"
        ? samples.typing.slice(lang === "ko" ? 0 : 5, lang === "ko" ? 5 : 10)
        : samples[id];
    s.sample =
      id === "num"
        ? Array.from({ length: 5 }, () =>
            String(Math.floor(Math.random() * 9000 + 1000)),
          ).join(" ")
        : arr[round % arr.length];
    let input = $("#entry");
    if (id === "proof")
      input.value = s.sample.replace(
        /입력|makes|시원|little/,
        (x) =>
          ({ 입력: "입녁", makes: "maeks", 시원: "시언", little: "littel" })[x],
      );
    input.onpaste = input.ondrop = (e) => e.preventDefault();
    input.onbeforeinput = () => (s.started ??= performance.now());
    input.oninput = (e) => {
      s.composing = e.isComposing;
      typing(s, s.composing);
    };
    input.oncompositionend = () => {
      s.composing = false;
      typing(s, false);
    };
    input.focus();
    typing(s, true);
  } else if (s.diag) diagnose(s);
  else startRound(s);
  testTimer = setInterval(() => tick(s), 60);
  $$(".test select").forEach((el) => {
    if (el.id !== "layout")
      el.onchange = () => {
        if (el.id === "lang") lang = el.value;
        else if (el.id === "seconds") seconds = +el.value;
        else if (el.id === "threshold") threshold = +el.value;
        else bpm = +el.value;
        nav("test", id);
      };
  });
}
function stopTest() {
  clearInterval(testTimer);
  clearTimeout(trigger);
}
function stats(s, ...items) {
  if (current !== s) return;
  s.score = items[0][0] + " " + items[0][1];
  const html = items
    .map(
      ([name, value]) =>
        "<div><span>" +
        esc(name) +
        "</span><strong>" +
        esc(value) +
        "</strong></div>",
    )
    .join("");
  if (s.html !== html) {
    const prev = $$(".metrics strong").map((n) => n.textContent);
    $(".metrics").innerHTML = html;
    if (
      s.diag &&
      !s.held.size &&
      prev[0] &&
      prev[0] !== $(".metrics strong").textContent
    )
      $(".metrics strong").classList.add("pulseStat");
    s.html = html;
  }
}
function typing(s, composing) {
  if (s.ended) return;
  let value = $("#entry").value,
    correct = 0;
  $("#sample").innerHTML = Array.from(s.sample)
    .map((letter, i) => {
      let ok = value[i] === letter;
      if (ok) correct++;
      return (
        '<span class="' +
        (i === value.length
          ? "caret"
          : i < value.length
            ? ok
              ? "good"
              : "bad"
            : "") +
        '">' +
        esc(letter) +
        "</span>"
      );
    })
    .join("");
  let elapsed = s.started ? (performance.now() - s.started) / 1000 : 0;
  s.count = s.started ? value.length : 0;
  s.best = Math.max(s.best || 0, value.length - correct);
  const strokes = Array.from(value).reduce((sum, c) => {
    let n = c.charCodeAt(0) - 44032;
    return sum + (n >= 0 && n < 11172 ? 2 + (n % 28 !== 0) : 1);
  }, 0);
  let accuracy = percent(correct / Math.max(1, value.length));
  stats(
    s,
    ["분당 타수", Math.round((strokes * 60) / Math.max(1, elapsed))],
    ["정확도", accuracy],
    ["일치", correct + " / " + s.sample.length],
    ["시간", elapsed.toFixed(1) + "초"],
  );
  s.score += " · " + accuracy + " · " + elapsed.toFixed(1) + "초";
  if (!composing && !s.composing && value === s.sample) complete(s);
}
function diagnose(s) {
  let id = s.id,
    last = s.events[0],
    avg = mean(s.times),
    n = s.downs.length,
    all = $$(".key:not(.system-key)");
  let hit = all.filter((k) => s.seen.has(k.dataset.code)).length;
  const measured = {
    all: [
      ["확인한 키", hit + " / " + all.length],
      ["미입력", all.length - hit],
      ["동시 입력", s.held.size],
    ],
    roll: [
      ["최대 동시 입력", s.peak],
      ["현재", s.held.size],
      ["최대 조합", s.combo || "—"],
    ],
    chatter: [
      ["의심 입력", s.mistakes],
      ["기준", ms(threshold)],
      ["최근 재입력", s.lastGap == null ? "—" : ms(s.lastGap)],
    ],
    repeat: [
      ["반복 횟수", s.repeats],
      ["최초 지연", s.delay ? ms(s.delay) : "—"],
      ["반복 속도", avg ? (1000 / avg).toFixed(1) + "/초" : "—"],
    ],
    hold: [
      ["평균 누름", ms(avg)],
      ["최장", ms(s.max || 0)],
      ["최근", s.times.length ? ms(s.times.at(-1)) : "—"],
    ],
    gap: [
      ["평균 간격", ms(mean(s.gaps))],
      ["최단", s.gaps.length ? ms(s.min) : "—"],
      ["최근", s.gaps.length ? ms(s.gaps.at(-1)) : "—"],
    ],
    release: [
      ["평균 전환", ms(avg)],
      ["겹친 횟수", s.hits],
      ["최근 공백", s.times.length ? ms(s.times.at(-1)) : "—"],
    ],
    heat: [
      ["최다 입력", s.top || "—"],
      ["최다 횟수", s.freq || 0],
      ["사용 키", s.seen.size],
    ],
    balance: [
      ["왼손", percent(s.left / Math.max(1, s.left + s.right))],
      ["왼쪽 키", s.left],
      ["오른쪽 키", s.right],
    ],
    code: [
      ["물리 코드", last?.code || "—"],
      ["키 위치", ["일반", "왼쪽", "오른쪽", "숫자 패드"][last?.loc ?? 0]],
      ["키 값", last?.key || "—"],
    ],
  };
  stats(s, ...measured[id], ["누름", n]);
  for (let el of all) {
    let code = el.dataset.code,
      v = s.seen.get(code) || 0;
    if (el.classList.contains("down") && !s.held.has(code)) releaseKey(el);
    if (s.held.has(code)) for (const a of el.getAnimations()) a.cancel();
    el.classList.toggle("down", s.held.has(code));
    el.classList.toggle("seen", v > 0);
    if (id === "heat" && v) {
      el.style.setProperty(
        "--fill",
        "hsl(215 92% " + (84 - (42 * v) / s.freq) + "%)",
      );
      el.title = code + " · " + v;
    }
  }
  $("#active").textContent =
    "누르는 중   " + ([...s.held.keys()].map(keyLabel).join("  +  ") || "—");
  $("#log").innerHTML = s.events
    .slice(0, 9)
    .map(
      (t) =>
        '<span class="' +
        (t.warn ? "warn" : "") +
        '">' +
        (t.up ? "↑ " : t.repeat ? "↻ " : "↓ ") +
        esc(t.code) +
        " " +
        (t.time == null ? "" : ms(t.time)) +
        "</span>",
    )
    .join("");
}
function task(text, hint = "") {
  $("#task").textContent = text;
  $("#hint").textContent = hint;
}
function chart(a, max) {
  const plot = $("#plot"),
    values = a.slice(-45);
  while (plot.childElementCount > values.length) plot.lastElementChild.remove();
  values.forEach((n, i) => {
    const bar =
      plot.children[i] || plot.appendChild(document.createElement("i"));
    bar.style.height = "100%";
    bar.style.transform =
      "scaleY(" + Math.min(1, Math.max(0.04, n / max)) + ")";
  });
}
function startRound(s) {
  const id = s.id;
  s.goal = id === "alternate" ? 30 : 10;
  if (["kps", "sustain"].includes(id)) {
    s.limit = id === "kps" ? seconds : 30;
    task("0.0", "아무 키나 눌러 시작");
    rate(s, 0);
    return;
  }
  stats(s, ["정답", 0], ["오류", 0], ["목표", s.goal]);
  if (id === "reaction") {
    s.goal = 5;
    reaction(s);
    return;
  }
  if (id === "memory") {
    s.pattern = [];
    memory(s);
    return;
  }
  if (id === "rhythm") {
    task("Space", bpm + " BPM · 일정한 간격으로 입력");
    return;
  }
  if (id === "pair") {
    task("F + J", "동시에 누른 뒤 두 키 모두 놓기");
    return;
  }
  if (id === "target") {
    task("500 ms", "Space를 누른 뒤 목표 시간에 놓기");
    return;
  }
  if (id === "double") {
    task("Space × 2", "두 번씩 빠르게 입력");
    return;
  }
  nextTarget(s);
}
function reaction(s) {
  s.ready = 0;
  task("대기", "파란색으로 바뀌면 Space");
  $(".stage").classList.remove("signal");
  stats(
    s,
    ["평균 반응", ms(mean(s.times))],
    ["성공", s.hits + " / 5"],
    ["부정 출발", s.mistakes],
  );
  trigger = setTimeout(
    () => {
      s.ready = performance.now();
      $(".stage").classList.add("signal");
      task("Space", "지금 누르세요");
    },
    1200 + Math.random() * 2400,
  );
}
function memory(s, replay = false) {
  if (!replay) s.pattern.push(pick(["A", "S", "D", "F"]));
  s.step = 0;
  s.wait = true;
  task(s.pattern.join("  "), "순서 기억 · " + s.pattern.length + "단계");
  trigger = setTimeout(
    () => {
      s.wait = false;
      task("· ".repeat(s.pattern.length), "같은 순서로 입력");
    },
    900 + 260 * s.pattern.length,
  );
}
function nextTarget(s) {
  let id = s.id;
  if (id === "aim") {
    let old = s.next;
    do {
      s.next = pick("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
    } while (s.next === old);
    task(s.next, "표시된 키 입력");
  }
  if (id === "alternate") {
    s.next = s.hits % 2 ? "J" : "F";
    s.goal = 30;
    task(s.next, "F와 J 번갈아 입력");
  }
  if (id === "arrows") {
    s.pattern = Array.from({ length: 5 }, () => pick(["↑", "↓", "←", "→"]));
    s.step = 0;
    task(s.pattern.join(" "), "왼쪽부터 입력");
  }
  if (id === "chord") {
    s.pattern = pick([
      ["A", "S", "D"],
      ["F", "J"],
      ["W", "D", "Space"],
      ["S", "K", "L"],
      ["Q", "E"],
      ["Z", "X", "C"],
    ]);
    task(s.pattern.join(" + "), "동시에 누르기");
  }
  s.ready = performance.now();
}
function rate(s, elapsed) {
  let n = s.downs.length;
  let r = n / Math.max(0.2, elapsed);
  stats(
    s,
    [s.id === "sustain" ? "평균 KPS" : "KPS", r.toFixed(2)],
    ["최고 1초", s.peakRate],
    ["입력", n],
    ["남은 시간", Math.max(0, s.limit - elapsed).toFixed(1) + "초"],
  );
  if (n) {
    let bins = Array(Math.min(s.limit, 1 + Math.floor(elapsed))).fill(0);
    for (let t of s.downs) {
      let i = Math.floor((t - s.started) / 1000);
      if (i < bins.length) bins[i]++;
    }
    task(
      r.toFixed(2),
      s.id === "sustain"
        ? "전반 " +
            bins.slice(0, 15).reduce((a, b) => a + b, 0) +
            "회 · 후반 " +
            bins.slice(15).reduce((a, b) => a + b, 0) +
            "회"
        : "KPS",
    );
    chart(bins, Math.max(5, ...bins));
    if (s.id === "sustain") s.score += " · " + $("#hint").textContent;
  }
}
function tick(s) {
  if (!s || s.ended || s.paused || s.started === null || current !== s) return;
  let t = (performance.now() - s.started) / 1000;
  if (s.limit) {
    rate(s, Math.min(t, s.limit));
    if (t >= s.limit) complete(s);
  } else if (s.text) typing(s, true);
}

function train(s, code, t, up, duration) {
  let id = s.id,
    name = keyLabel(code);
  if (s.limit || s.wait) return;
  if (up && id !== "target") return;
  if (id === "target" && (!up || code !== "Space")) return;
  let ok = true,
    measure = null,
    unit = "평균 시간";
  switch (id) {
    case "reaction":
      if (code !== "Space") return;
      clearTimeout(trigger);
      ok = !!s.ready;
      if (ok) measure = t - s.ready;
      unit = "평균 반응";
      break;
    case "aim":
      ok = name === s.next;
      if (ok) measure = t - s.ready;
      unit = "평균 탐색";
      break;
    case "alternate":
      ok = name === s.next;
      if (ok && s.alt) measure = t - s.alt;
      if (ok) s.alt = t;
      unit = "교대 간격";
      break;
    case "rhythm":
      if (code !== "Space") return;
      if (!s.beat) {
        s.beat = t;
        task("●", "Space · " + bpm + " BPM");
        return;
      }
      measure = Math.abs(t - s.beat - 60000 / bpm);
      unit = "평균 오차";
      s.beat = t;
      task(ms(measure), "간격 오차 · " + bpm + " BPM");
      break;
    case "pair":
      if (!["KeyF", "KeyJ"].includes(code) || s.pairDone) return;
      if (!s.held.has("KeyF") || !s.held.has("KeyJ")) return;
      s.pairDone = true;
      measure = Math.abs(s.held.get("KeyF") - s.held.get("KeyJ"));
      unit = "평균 편차";
      break;
    case "double":
      if (code !== "Space") return;
      if (!s.first) {
        s.first = t;
        task("Space", "한 번 더");
        return;
      }
      measure = t - s.first;
      s.first = 0;
      unit = "평균 두 타 간격";
      task(ms(measure), "Space × 2");
      break;
    case "target":
      measure = Math.abs(duration - 500);
      unit = "평균 오차";
      task(ms(duration), "목표 500 ms · Space");
      break;
    case "memory":
    case "arrows":
      ok = s.pattern[s.step] === name;
      if (ok) {
        s.step++;
        task(
          s.pattern
            .map((n, i) => (i < s.step ? "✓" : id === "memory" ? "·" : n))
            .join(" "),
          "순서대로 입력",
        );
        if (s.step < s.pattern.length) return;
      } else s.step = 0;
      if (!ok && id === "memory") {
        memory(s, true);
      }
      if (!ok && id === "arrows") task(s.pattern.join(" "), "다시 입력");
      break;
    case "chord":
      if (s.block) return;
      ok = s.pattern.includes(name);
      if (
        ok &&
        !s.pattern.every((n) =>
          [...s.held.keys()].some((k) => keyLabel(k) === n),
        )
      )
        return;
      s.block = true;
      break;
  }
  if (ok) s.hits++;
  else s.mistakes++;
  if (measure !== null) s.times.push(measure);
  if (s.times.length) chart(s.times, Math.max(1, ...s.times));
  stats(
    s,
    ...(s.times.length
      ? [[unit, ms(mean(s.times))]]
      : [["정확도", percent(s.hits / (s.hits + s.mistakes))]]),
    ["성공", s.hits + " / " + s.goal],
    ["오류", s.mistakes],
  );
  if (s.hits >= s.goal) return complete(s);
  if (id === "reaction") reaction(s);
  else if (ok && id === "memory") memory(s);
  else if (ok) nextTarget(s);
}
function inputKey(e) {
  let s = current;
  if (
    !s ||
    s.text ||
    s.ended ||
    s.paused ||
    $("dialog").open ||
    e.target.tagName === "SELECT" ||
    e.target.tagName === "BUTTON"
  )
    return;
  if (e.ctrlKey && e.shiftKey && e.code === "KeyP") {
    e.preventDefault();
    testAction("pause");
    return;
  }
  e.preventDefault();
  let t = performance.now(),
    code = e.code || e.key,
    up = e.type === "keyup",
    held = s.held.get(code),
    repeat = !up && (held !== undefined || e.repeat);
  if (e.key === "HangulMode" || e.key === "HanjaMode")
    code = e.key === "HangulMode" ? "Lang1" : "Lang2";
  if (layoutId() !== "kr") {
    if (code === "Lang1") code = "AltRight";
    if (code === "Lang2") code = "ControlRight";
  }
  repeat = !up && (s.held.has(code) || e.repeat);
  if (s.limit && s.started && t - s.started >= s.limit * 1000) {
    tick(s);
    return;
  }
  held = s.held.get(code);
  if (up && held === undefined && code !== "PrintScreen") return;
  let event = { code, key: e.key, loc: e.location, up, repeat };
  if (repeat) {
    if (s.id !== "repeat") return;
    s.repeats++;
    if (s.repeatKey === code) s.times.push(t - s.lastRepeat);
    else s.delay = t - (held ?? t);
    s.lastRepeat = t;
    s.repeatKey = code;
  } else if (up) {
    event.time = t - (held ?? t);
    s.held.delete(code);
    s.up.set(code, t);
    s.release = t;
    if (s.repeatKey === code) s.repeatKey = null;
    if (code === "PrintScreen" && held === undefined) s.seen.set(code, 1);
    if (!s.held.size) {
      s.pairDone = false;
      s.block = false;
    }
    if (s.id === "hold") {
      s.times.push(event.time);
      s.max = Math.max(s.max || 0, event.time);
    }
  } else {
    s.started ??= t;
    if (s.downs.length) {
      let gap = t - s.downs.at(-1);
      s.gaps.push(gap);
      s.min = Math.min(s.min ?? Infinity, gap);
    }
    if (s.id === "release") {
      if (s.held.size) s.hits++;
      else if (s.release) s.times.push(t - s.release);
    }
    if (s.up.has(code)) {
      s.lastGap = t - s.up.get(code);
      if (s.lastGap < threshold) {
        s.mistakes += s.id === "chatter" ? 1 : 0;
        event.warn = s.id === "chatter";
      }
    }
    s.held.set(code, t);
    s.seen.set(code, (s.seen.get(code) || 0) + 1);
    s.downs.push(t);
    s.count++;
    if (s.seen.get(code) > (s.freq || 0)) {
      s.freq = s.seen.get(code);
      s.top = keyLabel(code);
    }
    if (s.held.size > s.peak) {
      s.peak = s.held.size;
      s.combo = [...s.held.keys()].map(keyLabel).join(" + ");
    }
    if (/^(Key[QWERTASDFGZXCVB]|Digit[1-5])$/.test(code)) s.left++;
    if (
      /^(Key[YUIOPHJKLNM]|Digit[67890]|Semicolon|Comma|Period|Slash)$/.test(
        code,
      )
    )
      s.right++;
    s.rolling = s.rolling.filter((v) => t - v < 1000);
    s.rolling.push(t);
    s.peakRate = Math.max(s.peakRate, s.rolling.length);
  }
  if (s.diag) {
    s.events.unshift(event);
    s.events.length = Math.min(9, s.events.length);
    diagnose(s);
  } else train(s, code, t, up, event.time);
}
function complete(s) {
  if (s.ended) return;
  s.ended = true;
  stopTest();
  if (s.limit)
    rate(
      s,
      Math.min(s.limit, ((s.paused || performance.now()) - s.started) / 1000),
    );
  if (s.id === "code") s.score = "입력 " + s.count + "회";
  if (s.id === "heat")
    s.score = "사용 키 " + s.seen.size + "개 · 최다 " + s.freq + "회";
  if (pref.history) {
    records.unshift({
      name: s.name,
      score: s.score,
      date: new Date().toLocaleString("ko-KR"),
    });
    records = records.slice(0, 250);
    write("history", records);
  }
  let more = s.text
    ? btn("next", "다음 문제", "ArrowRight", "primary")
    : btn("reset", "다시 시작", "RotateCcw", "primary");
  modal(
    s.name,
    '<div class="result">' +
      tag("CircleCheck", "green") +
      "<h2>" +
      esc(s.score) +
      "</h2></div><footer>" +
      btn("library", "목록") +
      more +
      "</footer>",
  );
  $("dialog").onclose = () => {
    if (s === current && s.ended) {
      if ($("#entry")) $("#entry").disabled = true;
      $$("[data-a=pause],[data-a=finish]").forEach((b) => (b.disabled = true));
    }
    $("dialog").onclose = null;
  };
}
function testAction(a) {
  let s = current;
  if (["next", "reset", "library"].includes(a)) {
    $("dialog").close();
    if (a === "next") round++;
    return a === "library" ? nav("tests") : nav("test", s.id);
  }
  if (a === "finish") {
    if (!s.count) return toast("먼저 키를 입력하세요.");
    return complete(s);
  }
  if (a === "pause" && !s.ended) {
    const t = performance.now();
    if (s.paused) {
      const delta = t - s.paused;
      if (s.started) s.started += delta;
      s.downs = s.downs.map((v) => v + delta);
      s.rolling = s.rolling.map((v) => v + delta);
      s.paused = false;
      s.ready = t;
      s.first = s.beat = s.alt = 0;
      if (s.id === "reaction") reaction(s);
      if (s.id === "memory") {
        memory(s, true);
      }
    } else {
      s.paused = t;
      clearTimeout(trigger);
      s.held.clear();
      s.block = s.pairDone = false;
      s.up.clear();
      s.repeatKey = null;
      s.release = null;
      if (s.diag) diagnose(s);
    }
    if ($("#entry")) {
      $("#entry").disabled = !!s.paused;
      if (!s.paused) $("#entry").focus();
    }
    const b = $("[data-a=pause]");
    b.innerHTML =
      svg(s.paused ? "Play" : "Pause", 18) + (s.paused ? "계속" : "일시정지");
    b.blur();
    $(".test").classList.toggle("paused", !!s.paused);
  }
}
window.addEventListener("keydown", inputKey);
window.addEventListener("keyup", inputKey);
window.addEventListener("blur", () => {
  if (current && !current.paused && !current.ended && !$("dialog").open)
    testAction("pause");
});
