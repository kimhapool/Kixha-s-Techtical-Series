const PointerUI = (() => {
  const tab = (p) =>
    ({ mManage: "manage", mTest: "tests", mTests: "tests", mGame: "game" })[p];
  let base = {},
    draft = {},
    old,
    devices = [],
    scanned = false;
  const groups = [
    [
      "포인터",
      "MousePointer2",
      "blue",
      [
        ["speed", "포인터 속도", 1, 20, ""],
        ["precision", "포인터 정확도 향상", ["끔", "켬", "2단계"]],
        ["snap", "기본 버튼으로 자동 이동"],
        ["vanish", "입력 중 포인터 숨기기"],
      ],
    ],
    [
      "버튼",
      "Fingerprint",
      "violet",
      [
        ["swap", "기본 버튼", ["왼쪽", "오른쪽"]],
        ["doubleTime", "더블 클릭 제한 시간", 100, 1000, " ms"],
        ["doubleX", "더블 클릭 너비", 1, 64, " px"],
        ["doubleY", "더블 클릭 높이", 1, 64, " px"],
      ],
    ],
    [
      "스크롤",
      "ArrowDownUp",
      "green",
      [
        ["lines", "세로 스크롤", -1, 100, "줄"],
        ["chars", "가로 스크롤", 0, 100, "자"],
        ["routing", "스크롤 대상", ["활성 창", "기본값", "포인터 아래 창"]],
      ],
    ],
    [
      "드래그",
      "SquareDashedMousePointer",
      "orange",
      [
        ["dragX", "가로 시작 거리", 1, 64, " px"],
        ["dragY", "세로 시작 거리", 1, 64, " px"],
        ["lock", "클릭 잠금"],
        ["lockTime", "잠금 대기", 200, 2200, " ms"],
      ],
    ],
    [
      "가리키기",
      "Timer",
      "blue",
      [
        ["hoverTime", "대기 시간", 1, 3000, " ms"],
        ["hoverX", "허용 너비", 1, 64, " px"],
        ["hoverY", "허용 높이", 1, 64, " px"],
      ],
    ],
    [
      "표시",
      "Eye",
      "violet",
      [
        ["sonar", "Ctrl로 위치 찾기"],
        ["shadow", "포인터 그림자"],
        ["trails", "포인터 자취", ["끔", "", "2", "3", "4", "5", "6", "7"]],
      ],
    ],
  ];
  const defs = Object.fromEntries(
    groups.flatMap((g) => g[3].map((s) => [s[0], s])),
  );
  function label(id, v) {
    const [, , a, , unit] = defs[id];
    return a == null
      ? v
        ? "켬"
        : "끔"
      : Array.isArray(a)
        ? a[v] || String(v)
        : v === -1
          ? "한 화면"
          : v + unit;
  }
  function control([id, title, min, max]) {
    const v = draft[id],
      key = "mp-" + id;
    if (v == null)
      return field(
        title,
        '<span data-unavailable="' + id + '">지원 안 됨</span>',
      );
    if (min == null) return field(title, sw(key, v));
    if (Array.isArray(min))
      return field(
        title,
        select(
          key,
          Object.fromEntries(min.map((n, i) => [i, n]).filter((x) => x[1])),
          String(v),
        ).replace('aria-label="' + key + '"', 'aria-label="' + title + '"'),
      );
    return field(
      title,
      '<input type="range" id="' +
        key +
        '" min="' +
        min +
        '" max="' +
        max +
        '" value="' +
        v +
        '" style="--filled:' +
        ((v - min) / (max - min)) * 100 +
        '%"><output>' +
        label(id, v) +
        "</output>",
    );
  }
  function illustration() {
    return `<svg class="shellArt" viewBox="0 0 240 372" role="img" aria-label="마우스">
<defs>
 <radialGradient id="pearl" cx="39%" cy="30%" r="80%"><stop stop-color="#fff"/><stop offset=".58" stop-color="#f3f6fc"/><stop offset=".83" stop-color="#ccd6e3"/><stop offset=".95" stop-color="#98a7bf"/><stop offset="1" stop-color="#7c8999"/></radialGradient>
 <linearGradient id="gun" x2="1" y2=".1"><stop stop-color="#303845"/><stop offset=".36" stop-color="#728498"/><stop offset=".73" stop-color="#475667"/><stop offset="1" stop-color="#202938"/></linearGradient>
 <linearGradient id="keys" x2=".18" y2="1"><stop stop-color="#fefeff"/><stop offset=".82" stop-color="#e8eef6"/><stop offset="1" stop-color="#cbd8e5"/></linearGradient>
 <pattern id="rubber" width="30" height="4" patternUnits="userSpaceOnUse"><path d="M0 0h30" stroke="#171f31" stroke-width="2"/></pattern>
</defs>
<path fill="url(#gun)" d="M120 6Q21 6 18 91L12 248Q10 361 120 366Q230 361 228 248L222 91Q219 6 120 6"/>
<rect data-key="4" x="8" y="113" width="11" height="42" rx="5" fill="url(#gun)"/>
<rect data-key="3" x="7" y="160" width="11" height="43" rx="5" fill="url(#gun)"/>
<path fill="url(#pearl)" stroke="#f5fbff" stroke-width="2" d="M120 5Q25 5 21 92L15 245Q12 354 120 359Q228 354 225 245L219 92Q215 5 120 5"/>
<path fill="#455368" d="M19 150 Q120 180 221 150 Q120 185 19 150M118 4h4v160h-4z"/>
<path data-key="0" fill="url(#keys)" d="M118 5Q25 5 21 92L19 149Q65 161 118 164Z"/>
<path data-key="2" fill="url(#keys)" d="M122 5Q215 5 219 92L221 149Q175 161 122 164Z"/>
<rect x="101" y="35" width="38" height="89" rx="19" fill="#b9c7d7"/><rect x="103" y="37" width="34" height="84" rx="17" fill="#161f2c"/>
<rect x="106" y="43" width="28" height="72" rx="14" fill="url(#gun)" data-key="1"/><rect x="107" y="44" width="26" height="70" rx="13" fill="url(#rubber)"/>
<rect x="116" y="136" width="8" height="15" rx="4" fill="#2985fa"/>
<path d="M108 251v28m23-28-16 14 16 14" stroke="#a1b0c4" fill="none" stroke-width="6" stroke-linecap="round"/>
</svg>`;
  }
  let scan,
    photoInfo = null,
    shown = "",
    selected = "",
    pending = "";
  const whiteFor = (name) => read("mouseWhite:" + name, false);
  function showPicture(force = false) {
    const el = $(".mProduct"),
      model = devices[0]?.name || "";
    if (!el) return;
    const white = whiteFor(model),
      key = model + ":" + white,
      custom = read("photomouse:" + model, "");
    if (!force && shown === key) return;
    shown = key;
    pending = "";
    el.innerHTML = illustration();
    const image = document.createElement("img");
    image.alt = model;
    image.draggable = false;
    function draw(src) {
      if (!/^data:image\/(jpeg|webp|png);base64,/.test(src)) return;
      image.onload = () => {
        if (shown !== key || !el.isConnected) return;
        if (custom || !photoInfo?.artist?.startsWith("ATK")) {
          el.replaceChildren(image);
          return;
        }
        // Only key out the known white studio backdrop, starting at the edges.
        const c = document.createElement("canvas");
        c.width = c.height = 1200;
        const ctx = c.getContext("2d");
        ctx.drawImage(image, 0, 0, 1200, 1200);
        const img = ctx.getImageData(0, 0, 1200, 1200),
          v = img.data;
        const queue = new Int32Array(1200 * 1200);
        let size = 0;
        function add(i) {
          let p = i * 4;
          if (v[p + 3] === 255 && Math.min(v[p], v[p + 1], v[p + 2]) >= 248) {
            v[p + 3] = 0;
            queue[size++] = i;
          }
        }
        add(0);
        for (let n = 0; n < size; n++) {
          const i = queue[n];
          if (i % 1200) add(i - 1);
          if (i % 1200 < 1199) add(i + 1);
          if (i >= 1200) add(i - 1200);
          if (i < 1200 * 1199) add(i + 1200);
        }
        ctx.putImageData(img, 0, 0);
        el.replaceChildren(c);
      };
      image.src = src;
    }
    if (!model) return;
    if (custom) return draw(custom);
    if (!pref.productLookup) return;
    if (!read("autoMousePhoto", true)) return;
    if (photoInfo?.key === key) return draw(photoInfo.picture);
    pending = key;
    const corrected = Products.corrected("mouse:" + model, model);
    if (corrected !== model) {
      Products.mouse(corrected, key, (asset) => {
        if (shown === key && pending === key && asset) {
          photoInfo = { ...asset, key };
          showPicture(true);
        }
      });
      return;
    }
    post("mousePhoto", { model, white });
  }
  function deviceInfo() {
    const d = devices[0];
    return (
      "<strong>" +
      esc(d?.name || (scanned ? "시스템 마우스" : "장치 확인 중")) +
      "</strong><span>" +
      esc(
        d
          ? [d.transport, d.keys ? d.keys + "버튼" : "", "Windows 공통 설정"]
              .filter(Boolean)
              .join(" · ")
          : "Windows 공통 설정",
      ) +
      "</span>"
    );
  }
  function manage() {
    return (
      '<div class="wrap mouseHome"><div class="between title"><h1>마우스</h1><div class="bar">' +
      (old ? ib("m-undo", "직전 설정 복원", "RotateCcw") : "") +
      btn("m-devices", "연결 장치", "Cable") +
      btn("m-profile", "프로필", "Layers") +
      '</div></div><div class="mouseLayout"><aside><button class="mProduct" data-a="m-open-buttons" aria-label="전체 버튼 테스트">' +
      illustration() +
      '</button><div id="mDevice">' +
      deviceInfo() +
      "</div>" +
      btn("m-open-buttons", "버튼 테스트", "Activity") +
      '</aside><div class="grid mouseRows">' +
      (scanned
        ? groups
            .map(([t, i, c, items]) =>
              group(t, i, items.map(control).join(""), c),
            )
            .join("")
        : "") +
      '</div></div><div class="savebar glass" hidden></div></div>'
    );
  }
  const changes = () =>
    Object.fromEntries(Object.entries(draft).filter(([k, v]) => base[k] !== v));
  function dirty() {
    return !!Object.keys(changes()).length;
  }
  function update() {
    const bar = $(".mouseHome .savebar");
    if (!bar) return;
    bar.hidden = !dirty();
    bar.innerHTML = bar.hidden
      ? ""
      : "<b>변경 " +
        Object.keys(changes()).length +
        "개</b>" +
        btn("m-reset", "취소") +
        btn("m-apply", "Windows에 적용", "Check", "primary");
  }
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (!t.id.startsWith("mp-")) return;
    const id = t.id.slice(3);
    draft[id] = t.type === "checkbox" ? +t.checked : +t.value;
    if (t.type === "range") {
      t.nextElementSibling.textContent = label(id, +t.value);
      t.style.setProperty(
        "--filled",
        (100 * (t.value - t.min)) / (t.max - t.min) + "%",
      );
    }
    update();
  });
  function render() {
    const scroll = $("main").scrollTop;
    $(".mouseRows").innerHTML = groups
      .map(([t, i, c, items]) => group(t, i, items.map(control).join(""), c))
      .join("");
    if (old && !$('[data-a="m-undo"]'))
      $(".mouseHome .bar").insertAdjacentHTML(
        "afterbegin",
        ib("m-undo", "직전 설정 복원", "RotateCcw"),
      );
    update();
    $("main").scrollTop = scroll;
  }
  function receive(d) {
    if (d.mouseRaw)
      MouseTests.raw({ ...d.mouseRaw, sequence: d.meterSequence });
    if (d.mousePhoto) {
      const { model, white, picture } = d.mousePhoto;
      const key = model + ":" + white;
      if (
        key === pending &&
        key === shown &&
        picture &&
        Products.corrected("mouse:" + model, model) === model
      ) {
        photoInfo = { ...picture, key };
        showPicture(true);
        if ($("#mMice")) $("#mMice").innerHTML = list();
      }
    }
    if (d.mice) {
      const prev = JSON.stringify(devices);
      devices = d.mice.sort((a, b) => Number(b.external) - Number(a.external));
      if (selected)
        devices.sort(
          (a, b) => Number(b.name === selected) - Number(a.name === selected),
        );
      if (prev === JSON.stringify(devices) && shown && !d.mouseSettings) return;
      showPicture();
      if ($("#mDevice")) $("#mDevice").innerHTML = deviceInfo();
      if ($("#mMice")) $("#mMice").innerHTML = list();
    }
    if (!d.mouseSettings) return;
    const prior = changes(),
      different = JSON.stringify(base) !== JSON.stringify(d.mouseSettings);
    if (d.mouseOk) old = base;
    base = d.mouseSettings;
    draft = { ...base };
    if (!d.mouseOk) for (const k in prior) if (k in base) draft[k] = prior[k];
    scanned = true;
    if (
      page === "mManage" &&
      (different || d.mouseOk || !$(".mouseRows section"))
    )
      render();
    if (d.mouseOk) toast("Windows 마우스 설정을 적용했습니다.");
  }
  function list() {
    const name = devices[0]?.name || "",
      source =
        pref.productLookup &&
        photoInfo?.key === shown &&
        !read("photomouse:" + name, "")
          ? photoInfo
          : null;
    return (
      (devices
        .map(
          (d, i) =>
            '<div class="row"><span>' +
            esc(d.name) +
            '<small class="mouseSource">' +
            esc(
              [d.transport, d.usb, d.keys ? d.keys + "버튼" : ""]
                .filter(Boolean)
                .join(" · "),
            ) +
            "</small></span>" +
            btn("m-pick" + i, i ? "선택" : "선택됨", i ? "" : "Check") +
            "</div>",
        )
        .join("") || "<p>감지된 장치 없음</p>") +
      field(
        "제품 사진 자동 조회",
        btn(
          "m-autoPic",
          !pref.productLookup
            ? "전체 꺼짐"
            : read("autoMousePhoto", true)
              ? "켬"
              : "끔",
        ),
      ) +
      (name
        ? '<div class="bar mousePhotos">' +
          btn("m-zoom", "제품 사진", "Search") +
          btn("m-originalPic", "초기화", "RotateCcw") +
          (/VXE.*R1/i.test(name)
            ? btn("m-colorPic", whiteFor(name) ? "흰색" : "검정", "Palette")
            : "") +
          "</div>"
        : "") +
      (source
        ? '<small class="mouseSource">' +
          esc(source.artist) +
          " · " +
          esc(source.license) +
          "<br>" +
          esc(source.source) +
          "</small>"
        : "")
    );
  }
  function profile() {
    const profiles = read("mouseProfiles", []);
    modal(
      "마우스 프로필",
      '<div class="stack">' +
        profiles
          .map(
            (p, i) =>
              '<div class="row"><b>' +
              esc(p.name) +
              "</b>" +
              btn("m-load" + i, "불러오기") +
              ib("m-del" + i, "삭제", "Trash2") +
              "</div>",
          )
          .join("") +
        '<div class="bar"><input type="text" id="mpName" maxlength="32" placeholder="새 프로필 이름" aria-label="새 프로필 이름">' +
        btn("m-save", "저장", "Plus", "primary") +
        '</div><div class="error"></div></div>',
    );
    $("#mpName").onkeydown = (e) => {
      if (e.key === "Enter" && !e.isComposing) action("save");
    };
  }
  function action(a) {
    if (a.startsWith("open-")) return nav("mTest", a.slice(5));
    if (page === "mTest") return MouseTests.action(a);
    if (page === "mGame") return Orbit.action(a);
    const name = devices[0]?.name;
    if (a === "zoom")
      return Products.show(
        "mouse",
        name,
        false,
        pref.productLookup &&
          read("autoMousePhoto", true) &&
          photoInfo?.key === shown
          ? photoInfo
          : null,
      );
    if (a === "localPic") return photo("mouse:" + name);
    if (
      a.startsWith("pick") ||
      ["autoPic", "originalPic", "colorPic", "refreshPicture"].includes(a)
    ) {
      if (a.startsWith("pick")) {
        selected = devices[+a.slice(4)].name;
        devices.unshift(...devices.splice(+a.slice(4), 1));
        $("#mDevice").innerHTML = deviceInfo();
      }
      if (a === "autoPic") {
        if (!pref.productLookup)
          return toast("설정에서 제품 사진 자동 조회를 먼저 켜세요.");
        photoInfo = null;
        write("autoMousePhoto", !read("autoMousePhoto", true));
      }
      if (a === "refreshPicture" || a === "originalPic" || a === "colorPic") {
        photoInfo = null;
        pending = "";
      }
      if (a === "originalPic" || a === "colorPic") {
        {
          localStorage.removeItem("photomouse:" + name);
          Products.reset("mouse:" + name);
        }
        write("mouseWhite:" + name, a === "colorPic" && !whiteFor(name));
      }
      showPicture(true);
      if ($("#mMice")) $("#mMice").innerHTML = list();
      return;
    }
    if (a === "devices") {
      modal(
        "연결 장치",
        '<div id="mMice">' +
          list() +
          "</div>" +
          btn("m-scan", "다시 검색", "RefreshCw"),
      );
      return post("pointer");
    }
    if (a === "scan") {
      shown = "";
      photoInfo = null;
      return post("pointer");
    }
    if (a === "profile") return profile();
    const profiles = read("mouseProfiles", []);
    if (a === "save") {
      const name = $("#mpName").value.trim();
      if (
        !name ||
        profiles.some((p) => p.name === name) ||
        profiles.length >= 40 ||
        !scanned
      )
        return ($(".error").textContent = !name
          ? "이름을 입력하세요."
          : profiles.length >= 40
            ? "최대 40개까지 저장할 수 있습니다."
            : !scanned
              ? "설정을 먼저 불러오세요."
              : "이미 있는 이름입니다.");
      if (write("mouseProfiles", [...profiles, { name, values: draft }]))
        profile();
      return;
    }
    if (a.startsWith("del")) {
      const i = +a.slice(3);
      return modal(
        "프로필 삭제",
        "<p>" + esc(profiles[i].name) + "</p>",
        "삭제",
        () => {
          profiles.splice(i, 1);
          write("mouseProfiles", profiles);
          profile();
        },
      );
    }
    if (a.startsWith("load") || a === "undo" || a === "reset") {
      const source =
        a === "reset"
          ? base
          : a === "undo"
            ? old
            : profiles[+a.slice(4)].values;
      $("dialog").close();
      draft = { ...base };
      for (const id of Object.keys(base))
        if (Number.isInteger(source[id])) draft[id] = source[id];
      render();
      return;
    }
    if (a === "apply") {
      const values = changes(),
        expected = { ...base };
      modal(
        "Windows 마우스 설정 적용",
        '<div class="delta">' +
          Object.entries(values)
            .map(([k, v]) =>
              field(
                defs[k][1],
                '<b data-explain="mp-' +
                  esc(k) +
                  '">' +
                  label(k, base[k]) +
                  " → " +
                  label(k, v) +
                  "</b>",
              ),
            )
            .join("") +
          "</div>",
        "적용",
        () => post("mouseApply", { values, expected }),
      );
    }
  }
  function record(name, score) {
    if (!pref.history) return;
    records = [
      {
        name: "Mouse · " + name,
        score,
        date: new Date().toLocaleString("ko-KR"),
      },
      ...records,
    ].slice(0, 250);
    write("history", records);
  }
  return {
    tab,
    dirty,
    action,
    receive,
    record,
    illustration,
    view: (p, id) =>
      p === "mManage"
        ? manage()
        : p === "mTests"
          ? MouseTests.library()
          : p === "mTest"
            ? MouseTests.view(id)
            : Orbit.view(),
    enter(p, id) {
      if (p === "mManage") {
        update();
        showPicture(true);
        scan = setInterval(() => {
          if (!document.hidden) post("mice");
        }, 3500);
        post("pointer");
      } else if (p === "mGame") Orbit.enter();
      else MouseTests.enter(p === "mTest" ? id : null);
    },
    leave() {
      clearInterval(scan);
      if (page === "mGame") Orbit.leave();
      else MouseTests.leave();
    },
  };
})();
