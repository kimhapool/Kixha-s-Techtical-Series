const $ = (q) => document.querySelector(q),
  $$ = (q) => [...document.querySelectorAll(q)];
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const read = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
};
function write(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    toast("저장 공간을 확인하세요.");
    return false;
  }
}
const pref = {
  theme: "light",
  productLookup: true,

  hangul: true,
  motion: true,
  history: true,
  ...read("prefs", {}),
};
let pc = null,
  cfg = {},
  draft = {},
  locks = [false, false, false],
  profiles = read("profiles", []),
  records = read("history", []),
  page = "home",
  version = "",
  status = "확인 중",
  current = null,
  returnPage = "manage",
  lastTab = "manage",
  previous = null,
  modalAction,
  toastTime;
const native = window.chrome?.webview,
  post = (op, extra = {}) => native?.postMessage({ op, ...extra });
const svg = (name, n = 20) =>
  '<svg width="' +
  n +
  '" height="' +
  n +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" aria-hidden="true">' +
  (icons[name] || icons.Info) +
  "</svg>";
const btn = (act, text, icon = "", cls = "") =>
  '<button class="' +
  cls +
  '" data-a="' +
  act +
  '">' +
  (icon ? svg(icon, 18) : "") +
  text +
  "</button>";
const ib = (act, name, icon) =>
  '<button class="circle" aria-label="' +
  name +
  '" title="' +
  name +
  '" data-a="' +
  act +
  '">' +
  svg(icon) +
  "</button>";
const tag = (icon, color = "blue") =>
  '<i class="badge ' + color + '">' + svg(icon, 18) + "</i>";
const field = (label, control) =>
  '<label class="row"><span>' + esc(label) + "</span>" + control + "</label>";
const group = (title, icon, contents, color = "blue") =>
  '<section class="glass"><h3>' +
  tag(icon, color) +
  title +
  "</h3>" +
  contents +
  "</section>";
const select = (id, opts, value) =>
  '<select aria-label="' +
  id +
  '" id="' +
  id +
  '">' +
  Object.entries(opts)
    .map(
      ([k, v]) =>
        '<option value="' +
        k +
        '" ' +
        (value === k ? "selected" : "") +
        ">" +
        v +
        "</option>",
    )
    .join("") +
  "</select>";
const sw = (id, on) =>
  '<input type="checkbox" role="switch" id="' +
  id +
  '" ' +
  (on ? "checked" : "") +
  ">";
function toast(s) {
  clearTimeout(toastTime);
  $("#toast").textContent = s;
  $("#toast").classList.add("show");
  toastTime = setTimeout(() => $("#toast").classList.remove("show"), 3100);
}
function modal(title, body, ok = "", action = null) {
  const d = $("dialog");
  modalAction = action;
  d.innerHTML =
    '<div class="between"><h2>' +
    title +
    "</h2>" +
    ib("dismiss", "닫기", "X") +
    "</div>" +
    body +
    (ok
      ? "<footer>" +
        btn("dismiss", "취소") +
        btn("accept", ok, "", "primary") +
        "</footer>"
      : "");
  if (!d.open) d.showModal();
  modalMotion(d);
}
function style() {
  document.body.dataset.theme =
    pref.theme === "auto"
      ? matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : pref.theme;
  document.body.classList.toggle("still", !pref.motion);
  stopMotion();
}
function nav(dest, tx = null) {
  const from = page;
  if (Graphics.tab(page)) Graphics.leave();
  const graph = Graphics.tab(dest);
  if (PointerUI.tab(page)) PointerUI.leave();
  if (Sound.tab(page)) Sound.leave();
  const audio = Sound.tab(dest);
  const mouse = PointerUI.tab(dest);
  if (current) stopTest();
  if (from === "game") HanRiver.leave();
  current = null;
  page = dest;
  if (dest === "manage" || dest === "tests") lastTab = dest;
  document.body.classList.toggle("home", page === "home");
  document.body.dataset.page = page;
  let tab = graph || audio || mouse || (page === "test" ? "tests" : page);
  const k = ["manage", "tests", "game"].includes(tab);
  $("header").innerHTML =
    '<div class="bar"><div class="lights">' +
    ["close", "min", "max"]
      .map(
        (a, i) =>
          '<button aria-label="' +
          ["종료", "최소화", "최대화"][i] +
          '" data-a="' +
          a +
          '"><b>' +
          ["×", "−", "+"][i] +
          "</b></button>",
      )
      .join("") +
    "</div>" +
    (DesktopPanel.onDesktop(page)
      ? '<img class="logo" src="logo.svg"><b>Kixha’s Techtical Series</b>'
      : ib("home", "데스크탑", "Grid3x3") +
        (graph
          ? "<b>Graphics</b>"
          : audio
            ? "<b>Audio</b>"
            : mouse
              ? "<b>Mouse</b>"
              : k
                ? "<b>Keyboard</b>"
                : "")) +
    "</div>" +
    (DesktopPanel.onDesktop(page)
      ? DesktopPanel.tabs(page)
      : k
        ? '<div class="tabs"><i class="tabFill"></i>' +
          btn(
            graph
              ? "gManage"
              : audio
                ? "aManage"
                : mouse
                  ? "mManage"
                  : "manage",
            "관리",
            "SlidersHorizontal",
            tab === "manage" ? "selected" : "",
          ) +
          btn(
            graph ? "gTests" : audio ? "aTests" : mouse ? "mTests" : "tests",
            "테스트",
            "Activity",
            tab === "tests" ? "selected" : "",
          ) +
          btn(
            graph ? "gGame" : audio ? "aGame" : mouse ? "mGame" : "game",
            "미니게임",
            "Gamepad2",
            tab === "game" ? "selected" : "",
          ) +
          "</div>"
        : "<span></span>") +
    '<div class="bar end">' +
    (DesktopPanel.onDesktop(page) ? "<time></time>" : "") +
    ib("history", "테스트 기록", "History") +
    ib("settings", "설정", "Settings") +
    "</div>";
  $("main").innerHTML =
    page === "inventory"
      ? DesktopPanel.inventoryView()
      : graph
        ? Graphics.view(dest, tx)
        : audio
          ? Sound.view(dest, tx)
          : mouse
            ? PointerUI.view(dest, tx)
            : page === "home"
              ? home()
              : page === "game"
                ? HanRiver.view()
                : page === "manage"
                  ? manage()
                  : page === "tests"
                    ? library()
                    : page === "test"
                      ? testView(tx)
                      : page === "settings"
                        ? settings()
                        : historyView();
  $("main").scrollTop = 0;
  DesktopPanel.navigate(from, dest);
  if (graph) Graphics.enter(dest, tx);
  Products.attach();
  if (audio) Sound.enter(dest, tx);
  if (mouse) PointerUI.enter(dest, tx);
  clock();
  if (page === "test") initTest(tx);
  if (page === "game") HanRiver.enter();
  if (page === "manage") dirty();
  revealPage(from);
}
function clock() {
  if ($("time"))
    $("time").textContent = new Date().toLocaleTimeString("ko-KR", {
      hour: "numeric",
      minute: "2-digit",
    });
}
setInterval(clock, 15000);
function brand(maker) {
  let m = maker
    .toLowerCase()
    .replace("hewlett-packard", "hp")
    .replace("micro-star", "msi")
    .replace("asustek", "asus");
  let id = Object.keys(brands).find((n) => m.startsWith(n));
  return id
    ? '<svg class="brand" viewBox="0 0 24 24" fill="currentColor" aria-label="' +
        esc(maker) +
        '"><path d="' +
        brands[id] +
        '"/></svg>'
    : '<b class="maker">' + esc(maker || "PC") + "</b>";
}
function home() {
  let intro = '<span class="load">기기 확인 중…</span>';
  if (pc) {
    const gpu = pc.gpu;
    intro =
      '<div class="info">' +
      brand(pc.maker) +
      '<h1 title="' +
      esc(pc.model) +
      '">' +
      esc(pc.model).replace(/ (16-ap1xxx)$/, " <span>$1</span>") +
      (pc.sku && pc.mobile
        ? '<small class="pcSKU">' + esc(pc.sku) + "</small>"
        : "") +
      '</h1><div class="parts"><div class="spec">' +
      svg("Cpu") +
      esc(pc.cpu || "CPU") +
      "</div>" +
      (gpu ? '<div class="spec">' + svg("Monitor") + esc(gpu) + "</div>" : "") +
      '</div></div><div class="machineShowcase">' +
      DesktopPanel.meters() +
      '<div class="product ' +
      (pc.mobile ? "mobile" : "desktop") +
      '">' +
      (pc.mobile
        ? Products.slot("laptop", pc.model)
        : Products.slot("cpu", pc.cpu) +
          (gpu ? Products.slot("gpu", gpu) : "")) +
      "</div></div>";
  }
  return (
    '<div class="landing"><div class="hero">' +
    intro +
    '</div><div class="dock glass">' +
    ["Graphics", "Mouse", "Keyboard", "Audio"]
      .map(
        (name, i) =>
          '<button class="launch ' +
          ["green", "violet", "blue", "coral"][i] +
          '" ' +
          (i === 3
            ? 'data-a="aManage"'
            : i === 1
              ? 'data-a="mManage"'
              : i === 2
                ? 'data-a="manage"'
                : 'data-a="gManage"') +
          "><i>" +
          '<img alt="" src="' +
          ["monitor", "mouse", "keyboard", "audio"][i] +
          '.svg">' +
          "</i><span>" +
          name +
          "</span></button>",
      )
      .join("") +
    "</div></div>"
  );
}
const groups = [
  [
    "고정 키",
    "Pin",
    "violet",
    "sticky",
    [
      "고정 키 사용",
      "Shift 5회로 전환",
      "바로 가기 확인",
      "바로 가기 소리",
      "알림 영역 아이콘",
      "보조 키 소리",
      "두 번 눌러 잠금",
      "두 키로 해제",
    ],
  ],
  [
    "필터 키",
    "ShieldCheck",
    "green",
    "filter",
    [
      "필터 키 사용",
      "오른쪽 Shift 8초로 전환",
      "바로 가기 확인",
      "바로 가기 소리",
      "알림 영역 아이콘",
      "입력 확인 소리",
    ],
  ],
  [
    "토글 키",
    "Volume2",
    "orange",
    "toggle",
    [
      "잠금 키 알림음",
      "Num Lock 5초로 전환",
      "바로 가기 확인",
      "바로 가기 소리",
      "알림 영역 아이콘",
    ],
  ],
  [
    "마우스 키",
    "MousePointer2",
    "pink",
    "mouse",
    [
      "숫자 패드로 포인터 이동",
      "Alt + Shift + Num Lock 전환",
      "바로 가기 확인",
      "바로 가기 소리",
      "알림 영역 아이콘",
      "Ctrl 가속 · Shift 감속",
      "Num Lock 켠 상태에서 사용",
    ],
  ],
];
const fields = [
  "On",
  "Hot",
  "Ask",
  "Sound",
  "Icon",
  "Feedback",
  "Lock",
  "Pair",
];
const names = { speed: "반복 속도", delay: "반복 대기", width: "커서 두께" };
for (let [, , , id, items] of groups)
  items.forEach((label, i) => (names[id + fields[i]] = label));

function lockHTML() {
  return ["Caps Lock", "Num Lock", "Scroll Lock"]
    .map(
      (s, i) =>
        '<button aria-pressed="' +
        locks[i] +
        '" data-a="lock' +
        i +
        '"><i></i>' +
        s +
        "</button>",
    )
    .join("");
}
function manage() {
  const range = (id, min, max, unit) =>
    field(
      names[id],
      '<input id="' +
        id +
        '" data-setting type="range" min="' +
        min +
        '" max="' +
        max +
        '" value="' +
        draft[id] +
        '" style="--filled:' +
        ((draft[id] - min) / (max - min)) * 100 +
        '%"><output>' +
        unit(draft[id]) +
        "</output>",
    );
  return (
    '<div class="wrap"><div class="between title"><div class="bar keyName"><span id="keyArt"></span><h1 id="boardTitle" title="' +
    esc(activeDevice()?.name || "키보드") +
    '">' +
    esc(activeDevice()?.name || "내 키보드") +
    '</h1></div><div class="bar">' +
    (previous ? ib("undo", "직전 설정 복원", "RotateCcw") : "") +
    btn("devices", deviceLabel(), "Cable") +
    btn("profiles", "프로필", "Layers") +
    layout() +
    "</div></div>" +
    board() +
    '<div class="locks">' +
    lockHTML() +
    "</div>" +
    (cfg.speed === undefined
      ? '<div class="empty">Windows 설정을 읽는 중…</div>'
      : '<div class="grid">' +
        group(
          "입력 설정",
          "SlidersHorizontal",
          range("speed", 0, 31, (v) => v) +
            range("delay", 0, 3, (v) => (+v + 1) * 250 + " ms") +
            range("width", 1, Math.max(20, draft.width), (v) => v + " px") +
            '<input class="trial" placeholder="반복 입력 확인" maxlength="200" aria-label="반복 입력 확인">',
        ) +
        group(
          "빠른 설정",
          "Zap",
          groups
            .map(([label, , , id]) =>
              field(
                label,
                sw(id + "On", draft[id + "On"]).replace(
                  "<input",
                  "<input data-setting",
                ),
              ),
            )
            .join(""),
          "orange",
        ) +
        groups
          .map(([name, icon, color, id, items]) =>
            group(
              name,
              icon,
              items
                .slice(1)
                .map((s, i) =>
                  field(
                    s,
                    sw(id + fields[i + 1], draft[id + fields[i + 1]]).replace(
                      "<input",
                      "<input data-setting",
                    ),
                  ),
                )
                .join(""),
              color,
            ),
          )
          .join("") +
        "</div>") +
    '<div class="savebar glass"></div></div>'
  );
}
const changes = () =>
  Object.fromEntries(Object.entries(draft).filter(([k, v]) => cfg[k] !== v));
function dirty() {
  const el = $(".savebar");
  if (!el) return;
  let n = Object.keys(changes()).length;
  el.hidden = !n;
  el.innerHTML = n
    ? "<b>변경 " +
      n +
      "개</b>" +
      btn("cancel", "취소") +
      btn("apply", "Windows에 적용", "Check", "primary")
    : "";
}
function profilePanel() {
  modal(
    "프로필",
    '<div class="stack">' +
      profiles
        .map(
          (p, i) =>
            '<div class="row"><b>' +
            esc(p.name) +
            "</b>" +
            btn("load" + i, "불러오기") +
            ib("drop" + i, "삭제", "Trash2") +
            "</div>",
        )
        .join("") +
      '<div class="bar"><input type="text" id="profileName" maxlength="32" placeholder="새 프로필 이름" aria-label="새 프로필 이름">' +
      btn("saveProfile", "저장", "Plus", "primary") +
      '</div><div class="error"></div></div>',
  );
}
function settings() {
  return (
    '<div class="wrap narrow">' +
    heading("설정") +
    group(
      "화면",
      "Palette",
      field(
        "테마",
        select(
          "theme",
          { light: "라이트", dark: "다크", auto: "Windows 설정" },
          pref.theme,
        ),
      ) +
        field("키보드 배열", layout()) +
        field("한글 각인", sw("hangul", pref.hangul)) +
        field("동작 효과", sw("motion", pref.motion)) +
        field("시작 애니메이션", btn("replay", "다시 보기", "Play")),
    ) +
    group(
      "내 PC",
      "Monitor",
      field("제품 사진 자동 조회", sw("productLookup", pref.productLookup)) +
        (pc?.mobile ? ["laptop"] : pc?.gpu ? ["cpu", "gpu"] : ["cpu"])
          .map((k) =>
            field(
              { laptop: "노트북", cpu: "CPU", gpu: "GPU" }[k] + " 사진",
              '<span class="bar">' +
                btn("photo-" + k, "사진 선택", "Upload") +
                ib("clear-" + k, "기본 사진 복원", "RotateCcw") +
                "</span>",
            ),
          )
          .join(""),
      "green",
    ) +
    group(
      "데이터",
      "History",
      field("테스트 결과 저장", sw("history", pref.history)) +
        field("테스트 기록", btn("wipe", "전체 삭제", "Trash2")),
      "violet",
    ) +
    group(
      "Kixha’s Techtical Series",
      "Info",
      field(
        "자동 업데이트 · " + esc(version),
        '<span id="version">' +
          esc(status) +
          "</span>" +
          ib("update", "업데이트 확인", "RefreshCw"),
      ) + btn("credits", "크레딧", "ChevronRight", "wide"),
      "orange",
    ) +
    "</div>"
  );
}
function heading(s) {
  return (
    '<div class="bar title">' +
    ib("back", "뒤로", "ChevronLeft") +
    "<h1>" +
    s +
    "</h1></div>"
  );
}
function historyView() {
  return (
    '<div class="wrap narrow">' +
    heading("테스트 기록") +
    (records.length
      ? '<section class="glass">' +
        records
          .map(
            (r) =>
              '<div class="row"><b>' +
              esc(r.name) +
              "</b><span>" +
              esc(r.score) +
              "</span><small>" +
              esc(r.date) +
              "</small></div>",
          )
          .join("") +
        "<footer>" +
        btn("csv", "CSV 저장", "Download") +
        btn("wipe", "전체 삭제", "Trash2") +
        "</footer></section>"
      : '<div class="empty">' +
        svg("History", 42) +
        "저장된 기록이 없습니다." +
        btn(
          Graphics.tab(returnPage)
            ? "gTests"
            : Sound.tab(returnPage)
              ? "aTests"
              : PointerUI.tab(returnPage)
                ? "mTests"
                : "tests",
          "테스트 열기",
          "Activity",
          "primary",
        ) +
        "</div>") +
    "</div>"
  );
}
function photo(k) {
  let input = document.createElement("input");
  input.type = "file";
  input.accept = "image/png,image/jpeg,image/webp";
  input.onchange = async () => {
    const f = input.files[0];
    if (!f) return;
    if (f.size > 16000000 || !input.accept.split(",").includes(f.type))
      return toast("16MB 이하의 PNG, JPG, WebP 사진을 선택하세요.");
    try {
      let img = await createImageBitmap(f),
        scale = Math.min(1, 1800 / Math.max(img.width, img.height)),
        canvas = document.createElement("canvas");
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      img.close();
      if (write("photo" + k, canvas.toDataURL("image/webp", 0.93))) {
        Products.refresh(k);
        toast("사진을 저장했습니다.");
        if (page === "home") nav("home");
      }
    } catch {
      toast("사진 파일을 열 수 없습니다.");
    }
  };
  input.click();
}

function go(a, element) {
  if (a === "inventory") return page === a ? undefined : nav(a);
  if (a.startsWith("list-")) return DesktopPanel.action(a);
  if (Graphics.tab(a)) return page === a ? undefined : nav(a);
  if (a.startsWith("g-")) return Graphics.action(a.slice(2));
  if (a.startsWith("art-")) return Products.action(a.slice(4), element);
  if (Sound.tab(a)) return page === a ? undefined : nav(a);
  if (a.startsWith("a-")) return Sound.action(a.slice(2));
  if (PointerUI.tab(a)) return page === a ? undefined : nav(a);
  if (a.startsWith("m-")) return PointerUI.action(a.slice(2));
  if (a === "replay") {
    if (!motionOK()) return toast("동작 효과가 꺼져 있습니다.");
    intro();
    return;
  }
  if (a.startsWith("choose-")) {
    chosenId = a.slice(7);
    redrawKeys();
    return;
  }
  if (a === "dismiss") return $("dialog").close();
  if (a === "accept") {
    let action = modalAction;
    $("dialog").close();
    return action?.();
  }
  if (["close", "min", "max", "update", "refresh"].includes(a)) {
    if (a === "close" && (Object.keys(changes()).length || PointerUI.dirty()))
      return modal(
        "저장하지 않은 변경 사항",
        "<p>변경 사항을 버리고 종료할까요?</p>",
        "종료",
        () => post(a),
      );
    return post(a);
  }
  if (a === "game" && page === "game") return;
  if (a.startsWith("race-")) return HanRiver.action(a.slice(5));
  if (["home", "manage", "tests", "game"].includes(a)) return nav(a);
  if (["settings", "history"].includes(a)) {
    if (!["settings", "history"].includes(page))
      returnPage =
        page === "gTest"
          ? "gTests"
          : page === "aTest"
            ? "aTests"
            : page === "mTest"
              ? "mTests"
              : page === "test"
                ? "tests"
                : page;
    return nav(a);
  }
  if (a === "back") return nav(page === "test" ? "tests" : returnPage);
  if (a.startsWith("test-")) return nav("test", a.slice(5));
  if (a.startsWith("photo-")) return photo(Products.localKey(a.slice(6)));
  if (a.startsWith("clear-")) {
    Products.reset(Products.localKey(a.slice(6)));
    return toast("기본 사진으로 복원했습니다.");
  }
  if (a.startsWith("lock")) return post("toggle", { index: +a.slice(4) });
  if (a === "devices") {
    devices();
    post("refresh");
    return;
  }
  if (a === "profiles") return profilePanel();
  if (a === "saveProfile") {
    let name = $("#profileName").value.trim();
    if (
      !name ||
      profiles.some((p) => p.name === name) ||
      profiles.length >= 40 ||
      cfg.speed === undefined
    )
      return ($(".error").textContent = !name
        ? "프로필 이름을 입력하세요."
        : profiles.length >= 40
          ? "최대 40개까지 저장할 수 있습니다."
          : cfg.speed === undefined
            ? "설정을 먼저 불러오세요."
            : "같은 이름이 있습니다.");
    profiles.push({ name, values: { ...draft } });
    write("profiles", profiles);
    return profilePanel();
  }
  if (a.startsWith("load")) {
    draft = { ...cfg, ...profiles[+a.slice(4)].values };
    $("dialog").close();
    nav("manage");
    return toast("프로필을 불러왔습니다.");
  }
  if (a.startsWith("drop"))
    return modal(
      "프로필 삭제",
      "<p>" + esc(profiles[+a.slice(4)].name) + "</p>",
      "삭제",
      () => {
        profiles.splice(+a.slice(4), 1);
        write("profiles", profiles);
        profilePanel();
      },
    );
  if (a === "cancel" || a === "undo") {
    draft = { ...(a === "cancel" ? cfg : previous) };
    return nav("manage");
  }
  if (a === "apply") {
    const values = changes();
    return modal(
      "Windows 설정 적용",
      '<div class="delta">' +
        Object.entries(values)
          .map(([k, v]) =>
            field(
              (groups.find((g) => k.startsWith(g[3]))?.[0] || "") +
                " " +
                names[k],
              '<b data-explain="' +
                esc(k) +
                '">' +
                [cfg[k], v]
                  .map((n) =>
                    k === "delay"
                      ? (+n + 1) * 250 + " ms"
                      : k === "width"
                        ? n + " px"
                        : k === "speed"
                          ? n
                          : n
                            ? "켬"
                            : "끔",
                  )
                  .join(" → ") +
                "</b>",
            ),
          )
          .join("") +
        "</div>",
      "적용",
      () => post("apply", { values }),
    );
  }
  if (a === "credits")
    return modal(
      "크레딧",
      '<div class="credits"><img width="76" src="logo.svg"><h2>Kixha’s Techtical Series</h2><p>Graphics · Keyboard · Mouse · Audio · ' +
        esc(version) +
        "</p><p>Pretendard · Lucide · Simple Icons · NAudio</p><small>Powered By Kixha's R.Q.H</small>" +
        (pc?.source
          ? "<small>" +
            esc(pc.artist) +
            " · " +
            esc(pc.license) +
            "<br>" +
            esc(pc.source) +
            "</small>"
          : "") +
        "</div>",
    );
  if (a === "wipe")
    return modal(
      "테스트 기록 삭제",
      "<p>저장된 결과를 모두 삭제할까요?</p>",
      "삭제",
      () => {
        records = [];
        localStorage.removeItem("orbitBest");
        write("history", records);
        nav(page);
        toast("기록을 삭제했습니다.");
      },
    );
  if (a === "csv") {
    const csv =
      "\ufeff테스트,결과,일시\r\n" +
      records
        .map((r) =>
          [r.name, r.score, r.date]
            .map(
              (s) =>
                '"' +
                String(s)
                  .replace(/^[=+@-]/, "'$&")
                  .replaceAll('"', '""') +
                '"',
            )
            .join(","),
        )
        .join("\r\n");
    const link = document.createElement("a");
    link.download = "Techtical Series.csv";
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 3000);
    return;
  }
  if (current) testAction(a);
}
document.addEventListener("click", (e) => {
  let b = e.target.closest("[data-a]");
  if (b) {
    if (e.detail) b.blur();
    go(b.dataset.a, b);
  }
});
$("#resize").onmousedown = () => post("resize");
document.addEventListener("input", (e) => {
  let t = e.target;
  if (t.id === "findTest") return filterLibrary(t.value);
  if (t.hasAttribute("data-setting")) {
    draft[t.id] = t.type === "range" ? +t.value : +t.checked;
    if (t.type === "range")
      t.style.setProperty(
        "--filled",
        ((t.value - t.min) / (t.max - t.min)) * 100 + "%",
      );
    if (t.type === "range")
      t.nextElementSibling.textContent =
        t.id === "delay"
          ? (+t.value + 1) * 250 + " ms"
          : t.value + (t.id === "width" ? " px" : "");
    dirty();
  }
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.id === "layout") return changeLayout(t.value);
  if (t.id === "productLookup") Products.clear();
  if (!Object.hasOwn(pref, t.id)) return;
  pref[t.id] = t.type === "checkbox" ? t.checked : t.value;
  write("prefs", pref);
  style();
});
function receive(data) {
  DesktopPanel.receive(data);
  Sound.receive(data);
  PointerUI.receive(data);
  if (data.version) version = data.version;
  Products.receive(data);
  Graphics.receive(data);
  if (data.pc) {
    pc = data.pc;
    detectDevices(pc.devices, true);
    if (current?.diag) redrawKeys();

    if (["home", "settings", "manage"].includes(page)) nav(page);
    if (page === "home" && !splashOpen) revealPage("ready");
  }
  if (data.pc && ["gManage", "aManage"].includes(page)) Products.attach();
  if (data.devices && pc) {
    pc.devices = data.devices;
    detectDevices(pc.devices);
  }
  if (data.status) {
    status = data.status;
    if ($("#version")) $("#version").textContent = status;
  }
  if (data.locks) {
    locks = data.locks;
    if ($(".locks")) $(".locks").innerHTML = lockHTML();
  }
  if (data.settings) {
    const pending = changes();
    if (data.ok) previous = { ...cfg };
    cfg = data.settings;
    draft = data.ok ? { ...cfg } : { ...cfg, ...pending };
    if (
      page === "manage" &&
      (!$(".grid") ||
        data.ok ||
        !document.activeElement?.classList.contains("trial"))
    )
      nav(page);
    if (data.ok) toast("Windows에 적용했습니다.");
  }
  if (data.error) modal("설정 오류", "<p>" + esc(data.error) + "</p>");
}
native?.addEventListener("message", (e) => receive(e.data));
matchMedia("(prefers-color-scheme: dark)").onchange = style;
window.addEventListener("focus", () => {
  if (page === "manage") post("sync");
  if (page === "mManage") post("pointer");
  if (page === "gManage" && !$("dialog").open) Graphics.focus();
});
window.addEventListener("keyup", (e) => {
  if (
    page === "manage" &&
    ["CapsLock", "NumLock", "ScrollLock"].includes(e.code)
  )
    post("locks");
});
deviceLayouts = read("deviceLayouts", {});
style();
nav("home");
intro();
post("init");
