const Sound = (() => {
  let devices = null,
    active = ["", ""],
    poll,
    stamp = "",
    touch = false;
  const tab = (p) =>
    ({ aManage: "manage", aTests: "tests", aTest: "test", aGame: "game" })[p];
  const list = (i) => (devices || []).filter((d) => +d.input === i);
  const get = (i) => list(i).find((d) => d.id === active[i]) || list(i)[0];
  const slider = (id, v, title, max = 100) =>
    '<input type="range" min="0" max="' +
    max +
    '" value="' +
    v +
    '" aria-label="' +
    esc(title) +
    '" data-fader="' +
    id +
    '" style="--filled:' +
    (100 * v) / max +
    '%"><output>' +
    v +
    "%</output>";
  function deviceCard(i) {
    const d = get(i),
      title = i ? "입력" : "출력",
      icon = i ? "AudioLines" : "Volume2";
    if (!d)
      return group(
        title,
        icon,
        '<div class="row">' + title + " 장치 없음</div>",
      );
    const selectDevice =
      '<select aria-label="' +
      title +
      ' 장치" id="snd' +
      i +
      '">' +
      list(i)
        .map(
          (x) =>
            '<option value="' +
            x.id +
            '" ' +
            (x === d ? "selected" : "") +
            ">" +
            esc(x.name) +
            "</option>",
        )
        .join("") +
      "</select>";
    const format = [
      d.primary ? "기본 " + title : "",
      d.calls ? "기본 통신" : "",
      d.rate ? d.rate / 1000 + " kHz" : "",
      d.count ? d.count + "채널" : "",
    ]
      .filter(Boolean)
      .join(" · ");
    return (
      '<section class="glass soundCard"><div class="between"><h3>' +
      (i ? Products.audio(d.name, i) : svg(icon, 19)) +
      title +
      "</h3>" +
      ib("a-detail" + i, title + " 정보", "Info") +
      "</div>" +
      selectDevice +
      '<div class="sndFormat">' +
      format +
      '</div><div class="bar sndFader">' +
      ib(
        "a-toggle" + i,
        d.muted ? "음소거 해제" : "음소거",
        d.muted ? "VolumeX" : "Volume2",
      ) +
      slider("d" + i, d.level, title + " 음량") +
      "</div>" +
      (!i && d.levels.length > 1
        ? '<div class="sndChannels">' +
          d.levels
            .map((v, j) =>
              field(
                [
                  "왼쪽",
                  "오른쪽",
                  "채널 3",
                  "채널 4",
                  "채널 5",
                  "채널 6",
                  "채널 7",
                  "채널 8",
                ][j],
                slider("c" + j, v, "채널 " + (j + 1)),
              ),
            )
            .join("") +
          "</div>"
        : "") +
      '<div class="sndActions">' +
      btn(
        "a-win-" + (i ? "privacy" : "devices"),
        i ? "마이크 권한" : "기본 장치 설정",
        "Settings2",
      ) +
      (d.primary
        ? btn(
            "a-open-" + (i ? "meter" : "stereo"),
            i ? "마이크 테스트" : "스테레오 테스트",
            "Activity",
          )
        : "") +
      "</div></section>"
    );
  }
  function mixer() {
    const apps = get(0)?.apps || [];
    return (
      '<section class="glass soundMix"><div class="between"><h3>' +
      svg("SlidersHorizontal", 18) +
      "앱별 음량</h3>" +
      btn("a-win-mixer", "Windows 믹서", "Settings2") +
      "</div>" +
      (apps
        .map(
          (a, i) =>
            '<div class="mixerRow"><i class="mixDot ' +
            (a.active ? "on" : "") +
            '"></i><b>' +
            esc(a.name) +
            "</b>" +
            ib(
              "a-app" + i,
              a.name + (a.muted ? " 음소거 해제" : " 음소거"),
              a.muted ? "VolumeX" : "Volume2",
            ) +
            slider("s" + i, a.level, a.name + " 음량") +
            "</div>",
        )
        .join("") || '<div class="row">실행 중인 오디오 앱 없음</div>') +
      "</section>"
    );
  }
  function studio() {
    return (
      '<button data-a="a-open-stereo" aria-label="스테레오 테스트 열기" class="studioArt">' +
      [0, 1]
        .map(
          (i) =>
            '<div class="cabinet"><div class="tweeter"></div><div class="woofer"><i></i></div><em class="' +
            (get(0)?.muted ? "off" : "") +
            '"></em></div>',
        )
        .join("") +
      "</button>"
    );
  }
  function body() {
    return devices
      ? '<div class="soundDeck"><aside>' +
          (get(0) ? Products.audio(get(0).name, 0) : studio()) +
          "<b>" +
          esc(get(0)?.name || "출력 장치 없음") +
          "</b><span>" +
          esc(
            get(0)?.rate
              ? get(0).rate / 1000 + " kHz · " + get(0).count + "채널"
              : "",
          ) +
          '</span><div class="bar">' +
          btn("a-win-bluetooth", "Bluetooth", "Radio") +
          btn("a-win-mono", "접근성", "Accessibility") +
          '</div></aside><div class="soundStack">' +
          deviceCard(0) +
          deviceCard(1) +
          mixer() +
          "</div></div>"
      : '<div class="empty">장치 확인 중</div>';
  }
  function manage() {
    return (
      '<div class="wrap soundHome"><div class="between title"><h1>오디오</h1><div class="bar">' +
      ib("a-rescan", "장치 새로 고침", "RefreshCw") +
      btn("a-presets", "프로필", "Layers") +
      '</div></div><div id="soundBody">' +
      body() +
      "</div></div>"
    );
  }
  function render() {
    if (page !== "aManage") return;
    const scroll = $("main").scrollTop,
      focus = document.activeElement?.dataset.fader;
    $("#soundBody").innerHTML = body();
    Products.attach();
    if (focus)
      $('[data-fader="' + focus + '"]')?.focus({ preventScroll: true });
    $("main").scrollTop = scroll;
  }
  function receive(d) {
    if (!Array.isArray(d.audio) || page !== "aManage") return;
    if (
      !d.audioOk &&
      (touch ||
        document.activeElement?.matches(".soundCard select") ||
        $("dialog").open)
    )
      return;
    const sig = JSON.stringify(d.audio);
    if (!d.audioOk && sig === stamp) return;
    stamp = sig;
    devices = d.audio;
    render();
  }
  function change(i, field, value, extra = {}) {
    const d = get(i);
    if (d) post("audioSet", { device: d.id, field, value, ...extra });
  }
  document.addEventListener("pointerdown", (e) => {
    if (e.target.dataset.fader) touch = true;
  });
  for (const kind of ["pointerup", "pointercancel", "blur"])
    window.addEventListener(kind, () => {
      touch = false;
    });
  document.addEventListener("input", (e) => {
    const v = e.target;
    if (!v.dataset.fader) return;
    v.style.setProperty("--filled", (v.value * 100) / v.max + "%");
    v.nextElementSibling.textContent = v.value + "%";
  });
  document.addEventListener("change", (e) => {
    const v = e.target;
    if (v.id === "snd0" || v.id === "snd1") {
      active[+v.id.at(-1)] = v.value;
      return render();
    }
    const id = v.dataset.fader;
    if (!id || page !== "aManage") return;
    const i = +id.slice(1);
    if (id[0] === "d") change(i, "volume", +v.value);
    if (id[0] === "s")
      change(0, "volume", +v.value, { session: get(0).apps[i].id });
    if (id[0] === "c") change(0, "channel", +v.value, { channel: i });
  });
  function presets() {
    const all = read("soundProfiles", []);
    modal(
      "오디오 프로필",
      '<div class="stack">' +
        all
          .map(
            (p, i) =>
              '<div class="row"><b>' +
              esc(p.name) +
              "</b>" +
              btn("a-load" + i, "적용") +
              ib("a-drop" + i, "삭제", "Trash2") +
              "</div>",
          )
          .join("") +
        '<div class="bar"><input type="text" maxlength="32" placeholder="새 프로필 이름" aria-label="새 프로필 이름" id="sndName">' +
        btn("a-save", "저장", "Plus", "primary") +
        '</div><div class="error"></div></div>',
    );
  }
  function action(a) {
    if (a.startsWith("open-")) return nav("aTest", a.slice(5));
    if (page === "aGame") return Pulse.action(a);
    if (page === "aTest") return AudioTests.action(a);
    if (a.startsWith("win-")) return post("audioPanel", { panel: a.slice(4) });
    if (a === "rescan") {
      stamp = "";
      post("audio");
      return;
    }
    if (a.startsWith("app")) {
      const x = get(0).apps[+a.slice(3)];
      return change(0, "mute", +!x.muted, { session: x.id });
    }
    if (a.startsWith("toggle")) {
      let i = +a.at(-1);
      return change(i, "mute", +!get(i).muted);
    }
    if (a.startsWith("detail")) {
      const d = get(+a.at(-1));
      return modal(
        "장치 정보",
        '<div class="stack"><h3>' +
          esc(d.name) +
          "</h3>" +
          [
            ["방향", d.input ? "입력" : "출력"],
            ["기본 장치", d.primary ? "예" : "아니요"],
            ["통신 장치", d.calls ? "예" : "아니요"],
            ["공유 모드 샘플레이트", d.rate ? d.rate + " Hz" : "–"],
            ["믹스 형식", d.bits ? d.bits + " bit" : "–"],
            ["채널", d.count || "–"],
          ]
            .map(([k, v]) => field(k, "<b>" + v + "</b>"))
            .join("") +
          "</div>",
      );
    }
    if (a === "presets") return presets();
    const all = read("soundProfiles", []);
    if (a === "save") {
      const name = $("#sndName").value.trim();
      if (
        !name ||
        all.some((p) => p.name === name) ||
        all.length >= 32 ||
        !get(0)
      )
        return ($(".error").textContent = !name
          ? "이름을 입력하세요."
          : all.length >= 32
            ? "프로필은 32개까지 저장됩니다."
            : !get(0)
              ? "출력 장치를 연결하세요."
              : "이미 있는 이름입니다.");
      const { level, muted, id } = get(0);
      if (write("soundProfiles", [...all, { name, id, level, muted }]))
        presets();
      return;
    }
    const i = +a.slice(4),
      p = all[i];
    if (a.startsWith("drop"))
      return modal("프로필 삭제", "<p>" + esc(p.name) + "</p>", "삭제", () => {
        all.splice(i, 1);
        write("soundProfiles", all);
        presets();
      });
    if (a.startsWith("load")) {
      if (!get(0) || get(0).id !== p.id)
        return ($(".error").textContent = "저장한 출력 장치를 선택하세요.");
      return modal(
        "출력 프로필 적용",
        "<p>" +
          esc(get(0).name) +
          " · " +
          esc(p.level) +
          "% · " +
          (p.muted ? "음소거" : "소리 켬") +
          "</p>",
        "적용",
        () => {
          const send = (field, value) =>
            post("audioSet", { device: p.id, field, value });
          if (p.muted) send("mute", 1);
          send("volume", p.level);
          if (!p.muted) send("mute", 0);
        },
      );
    }
  }
  function record(name, score) {
    if (!pref.history) return;
    records = [
      {
        name: "Audio · " + name,
        score,
        date: new Date().toLocaleString("ko-KR"),
      },
      ...records,
    ].slice(0, 250);
    write("history", records);
  }
  return {
    tab,
    action,
    receive,
    record,
    view: (p, id) =>
      p === "aManage"
        ? manage()
        : p === "aTests"
          ? AudioTests.library()
          : p === "aTest"
            ? AudioTests.view(id)
            : Pulse.view(),
    enter(p, id) {
      if (p === "aManage") {
        post("audio");
        poll = setInterval(() => {
          if (!document.hidden && !touch) post("audio");
        }, 2800);
      } else if (p === "aGame") Pulse.enter();
      else AudioTests.enter(p === "aTest" ? id : null);
    },
    leave() {
      clearInterval(poll);
      touch = false;
      if (page === "aGame") Pulse.leave();
      else AudioTests.leave();
    },
  };
})();
