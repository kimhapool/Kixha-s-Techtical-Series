const Graphics = (() => {
  let state,
    display,
    card,
    mode,
    timer,
    preview = false;
  const tab = (p) =>
    ({ gManage: "manage", gTests: "tests", gTest: "tests", gGame: "game" })[p];
  const panels = {
    display: ["디스플레이", "배율, 방향과 여러 화면의 위치를 조정합니다."],
    advanced: [
      "고급 디스플레이",
      "색 깊이와 현재 신호, 동적 주사율을 확인합니다.",
    ],
    graphics: [
      "앱별 GPU",
      "앱별로 절전 또는 고성능 그래픽 프로세서를 지정합니다.",
    ],
    hdr: ["HDR", "지원 화면에서 HDR과 SDR 콘텐츠 밝기를 설정합니다."],
    night: ["야간 모드", "지정한 시간에 화면의 청색광을 줄입니다."],
    color: ["색 관리", "디스플레이별 ICC 색 프로필을 연결합니다."],
    calibrate: [
      "색 보정",
      "Windows 마법사로 감마, 밝기와 색 균형을 조정합니다.",
    ],
    filters: ["색상 필터", "화면 색을 구분하기 쉬운 필터를 고릅니다."],
    contrast: ["대비 테마", "글자와 배경의 대비를 높입니다."],
    text: ["텍스트 크기", "다른 요소와 별도로 글자 크기를 조정합니다."],
    gaming: ["게임 모드", "Windows의 게임 중 리소스 관리를 설정합니다."],
    project: [
      "이 PC에 무선 표시",
      "이 PC를 무선 디스플레이로 쓰도록 설정합니다.",
    ],
    driver: [
      "장치 관리자",
      "디스플레이 어댑터의 드라이버와 장치 상태를 확인합니다.",
    ],
  };
  const res = (m) => m.width + " × " + m.height,
    title = (m) => res(m) + " · " + m.hz + " Hz";
  const hint = (text, markup) =>
    markup.replace(
      /^<(button|select|input)/,
      '<$1 data-hint="' + esc(text) + '"',
    );
  const dropdown = (id, options, index, label, help) =>
    hint(
      help,
      select(
        id,
        Object.fromEntries(options.map((x, i) => [i, esc(x)])),
        String(index),
      ).replace('aria-label="' + id + '"', 'aria-label="' + label + '"'),
    );
  const profiles = () =>
    read("displayProfiles", []).filter(
      (p) => p.id === display.id && p.name === display.name,
    );
  const refresh = () => post("graphics");
  function form() {
    if (!display) return '<div class="empty">활성 화면 없음</div>';
    const { modes, current, brightness } = display;
    const sizes = [...new Set(modes.map(res))],
      rates = modes.filter((m) => res(m) === res(mode));
    const changed = title(mode) !== title(current);
    return group(
      "화면 설정",
      "SlidersHorizontal",
      field(
        "디스플레이",
        dropdown(
          "gxDisplay",
          state.panels.map(
            (d, i) => i + 1 + ". " + d.name + (d.primary ? " · 주 화면" : ""),
          ),
          state.panels.indexOf(display),
          "디스플레이",
          "변경할 화면을 선택합니다. 화면 번호는 이 앱의 목록 순서입니다.",
        ),
      ) +
        field(
          "해상도",
          dropdown(
            "gxSize",
            sizes,
            sizes.indexOf(res(mode)),
            "해상도",
            "화면에 표시할 가로와 세로 픽셀 수입니다. 미리 보기를 누르기 전까지는 바뀌지 않습니다.",
          ),
        ) +
        field(
          "주사율",
          dropdown(
            "gxRate",
            rates.map((m) => m.hz + " Hz"),
            rates.indexOf(mode),
            "주사율",
            "1초에 화면을 새로 그리는 횟수입니다. 선택한 해상도에서 지원하는 값만 표시합니다.",
          ),
        ) +
        (brightness == null
          ? ""
          : field(
              "밝기",
              '<div class="bar">' +
                hint(
                  "화면 밝기를 즉시 변경합니다. 어두워져도 보이도록 최솟값은 5%입니다.",
                  '<input id="gxLight" type="range" min="5" max="100" value="' +
                    brightness +
                    '" style="--filled:' +
                    brightness +
                    '%">',
                ) +
                "<output>" +
                brightness +
                "%</output></div>",
            )) +
        '<div class="between gxApply"><span>' +
        display.scale +
        "% 배율 · " +
        display.bits +
        ' bpp</span><div class="bar">' +
        hint(
          "선택한 해상도와 주사율 조합을 이 화면에 저장합니다.",
          btn("g-profiles", "프로필", "Layers"),
        ) +
        hint(
          "15초 안에 유지하지 않으면 이전 화면 모드로 복원됩니다.",
          btn("g-preview", "미리 보기", "Eye", "primary").replace(
            "<button",
            changed ? "<button" : "<button disabled",
          ),
        ) +
        "</div></div>",
    );
  }
  function dashboard() {
    if (!state) return '<div class="empty">화면 확인 중…</div>';
    const internal =
      (display?.brightness != null || display?.name === "내장 디스플레이") &&
      pc?.mobile;
    return (
      '<div class="gxGrid"><aside><div class="gxHardware">' +
      (display
        ? Products.slot("screen", display.name, internal)
        : svg("Monitor", 80)) +
      "<h2>" +
      esc(display?.name || "화면 없음") +
      "</h2><div>" +
      (display ? title(display.current) : "") +
      "</div></div>" +
      (card
        ? group(
            "그래픽 프로세서",
            "Cpu",
            '<div class="gxGPU">' +
              Products.slot(
                "gpu",
                card.name,
                pc?.mobile &&
                  /Laptop|Mobile|Radeon.*(?:\dM|Graphics)|Iris|UHD Graphics/i.test(
                    card.name,
                  ),
              ) +
              dropdown(
                "gxCard",
                state.cards.map((g) =>
                  g.name
                    .replace(/^NVIDIA GeForce /, "GeForce ")
                    .replace(/ Laptop GPU$/, " Laptop")
                    .replace("(TM)", ""),
                ),
                state.cards.indexOf(card),
                "그래픽 프로세서",
                card.name +
                  "\n상세 정보를 볼 GPU를 고릅니다. 앱별 GPU 할당은 Windows 설정에서 변경합니다.",
              ) +
              "</div>" +
              (card.memory
                ? field("전용 메모리", card.memory.toLocaleString() + " MiB")
                : "") +
              field("드라이버", esc(card.driver || "—")) +
              field("드라이버 날짜", esc(card.date || "—")) +
              hint(
                panels.driver[1],
                btn("g-panel-driver", "장치 관리자", "ChevronRight", "wide"),
              ),
          )
        : "") +
      '</aside><div class="gxControls">' +
      form() +
      group(
        "Windows 설정",
        "Settings2",
        '<div class="gxLinks">' +
          Object.entries(panels)
            .slice(0, -1)
            .map(([id, [name, tip]]) =>
              hint(tip, btn("g-panel-" + id, name, "ChevronRight", "wide")),
            )
            .join("") +
          "</div>",
      ) +
      "</div></div>"
    );
  }
  function paint(focus) {
    const box = $("#gxDashboard");
    if (!box) return;
    box.innerHTML = dashboard();
    Products.attach();
    const size = $("#gxSize"),
      rate = $("#gxRate"),
      light = $("#gxLight");
    if (size) {
      $("#gxDisplay").onchange = (e) => {
        display = state.panels[+e.target.value];
        mode = display.current;
        card = state.cards.find((c) => c.name === display.adapter) || card;
        paint("gxDisplay");
      };
      size.onchange = () => {
        const list = display.modes.filter(
          (m) => res(m) === size.selectedOptions[0].text,
        );
        mode = list.find((m) => m.hz === mode.hz) || list[0];
        paint("gxSize");
      };
      rate.onchange = () => {
        mode = display.modes.filter((m) => res(m) === res(mode))[+rate.value];
        paint("gxRate");
      };
    }
    if ($("#gxCard"))
      $("#gxCard").onchange = (e) => {
        card = state.cards[+e.target.value];
        paint("gxCard");
      };
    if (light) {
      light.oninput = () => {
        light.style.setProperty("--filled", light.value + "%");
        light.nextElementSibling.textContent = light.value + "%";
      };
      light.onchange = () =>
        post("brightness", { id: display.id, value: +light.value });
    }
    if (focus) $("#" + focus)?.focus({ preventScroll: true });
  }
  function showProfiles() {
    modal(
      "화면 프로필",
      '<div class="gxProfiles">' +
        profiles()
          .map(
            (p) =>
              '<div class="row"><span>' +
              title(p.mode) +
              "</span>" +
              btn("g-load-" + p.uid, "불러오기") +
              ib("g-del-" + p.uid, "삭제", "Trash2") +
              "</div>",
          )
          .join("") +
        '<div class="row"><b>' +
        title(mode) +
        "</b>" +
        btn("g-add", "현재 선택 저장", "Plus", "primary") +
        "</div></div>",
    );
  }
  function confirmMode() {
    preview = true;
    const until = Date.now() + 15000;
    modal("이 화면 설정을 유지할까요?", '<p id="gxClock"></p>', "유지", () => {
      if (!preview) return;
      preview = false;
      clearInterval(timer);
      post("retain");
    });
    const update = () => {
      if ($("#gxClock"))
        $("#gxClock").textContent =
          Math.max(0, Math.ceil((until - Date.now()) / 1000)) +
          "초 후 원래 설정으로 돌아갑니다.";
    };
    update();
    timer = setInterval(update, 250);
    $("dialog").addEventListener(
      "close",
      () => {
        clearInterval(timer);
        if (preview) {
          preview = false;
          post("rollback");
        }
      },
      { once: true },
    );
  }
  function receive(d) {
    if (d.surface && page === "gTest") DisplayTests.surface(d.surface);
    if (d.graphics) {
      const keep =
        display &&
        mode !== display.current &&
        title(display.current) ===
          title(
            d.graphics.panels.find((p) => p.id === display.id)?.current || {},
          );
      state = d.graphics;
      display =
        state.panels.find((x) => x.id === display?.id) ||
        state.panels.find((x) => x.primary) ||
        state.panels[0];
      mode =
        (keep && display?.modes.find((m) => title(m) === title(mode))) ||
        display?.current;
      card =
        state.cards.find((x) => x.name === (card?.name || display?.adapter)) ||
        state.cards[0];
      if (page === "gManage") paint();
    }
    if (d.preview) {
      if (page === "gManage") confirmMode();
      else post("rollback");
    }
    if (d.reverted || d.retained) {
      mode = display?.current;
      preview = false;
      clearInterval(timer);
      if ($("#gxClock") && $("dialog").open) $("dialog").close();
      toast(
        d.retained ? "화면 설정을 저장했습니다." : "화면 설정을 복원했습니다.",
      );
      refresh();
    }
    if (d.error && page === "gManage" && state) {
      if (preview) post("rollback");
      paint();
    }
  }
  function record(name, score) {
    if (!pref.history) return;
    records = [
      {
        name: "Graphics · " + name,
        score,
        date: new Date().toLocaleString("ko-KR"),
      },
      ...records,
    ].slice(0, 250);
    if (write("history", records)) toast("기록을 저장했습니다.");
  }
  function action(a) {
    if (a.startsWith("open-")) return nav("gTest", Number(a.slice(5)));
    if (page === "gTest") return DisplayTests.action(a);
    if (page === "gGame") return Prism.action(a);
    if (a === "refresh") {
      mode = display?.current;
      card = null;
      refresh();
      return;
    }
    if (a.startsWith("panel-"))
      return post("graphicsPanel", { panel: a.slice(6) });
    if (!display) return;
    if (a === "preview") return post("preview", { id: display.id, mode });
    if (a === "profiles") return showProfiles();
    const list = read("displayProfiles", []);
    if (a === "add") {
      if (!profiles().some((x) => title(x.mode) === title(mode)))
        write(
          "displayProfiles",
          [
            { id: display.id, name: display.name, mode, uid: Date.now() },
            ...list,
          ].slice(0, 64),
        );
      return showProfiles();
    }
    if (a.startsWith("del-")) {
      write(
        "displayProfiles",
        list.filter((p) => p.uid !== Number(a.slice(4))),
      );
      return showProfiles();
    }
    if (a.startsWith("load-")) {
      const p = profiles().find((x) => x.uid === Number(a.slice(5)));
      const saved = display.modes.find((m) => title(m) === title(p.mode));
      $("dialog").close();
      if (!saved) return toast("현재 화면에서 지원하지 않는 조합입니다.");
      mode = saved;
      paint();
    }
  }
  return {
    tab,
    action,
    record,
    receive,
    focus() {
      if (!preview && (!display || mode === display.current)) refresh();
    },
    view(p, n) {
      if (p === "gTests") return DisplayTests.library();
      if (p === "gTest") return DisplayTests.view(n);
      if (p === "gGame") return Prism.view();
      return (
        '<div class="wrap gx"><div class="between title"><h1>디스플레이</h1><div class="bar">' +
        hint(
          "디스플레이와 GPU 정보를 다시 읽습니다.",
          ib("g-refresh", "다시 검색", "RefreshCw"),
        ) +
        hint(
          "단색 화면을 전환하며 픽셀을 확인합니다.",
          btn("g-open-0", "픽셀 검사", "ScanLine", "primary"),
        ) +
        '</div></div><div id="gxDashboard"></div></div>'
      );
    },
    enter(p, n) {
      if (p === "gManage") {
        paint();
        refresh();
      } else if (p === "gGame") Prism.enter();
      else DisplayTests.enter(n);
    },
    leave() {
      if (page === "gGame") Prism.leave();
      else if (page === "gTest") DisplayTests.leave();
    },
  };
})();
