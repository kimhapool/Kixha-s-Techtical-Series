const DesktopPanel = (() => {
  const labels = { cpu: "CPU", ram: "RAM", gpu: "GPU" };
  const charts = { cpu: [], ram: [], gpu: [] };
  let latest = null,
    unavailable = false;
  let request = 0,
    snapshot = null,
    ascending = true;
  const onDesktop = (p) => p === "home" || p === "inventory";

  function tabs(active) {
    return (
      '<div class="tabs deskTabs" role="group" aria-label="데스크탑"><i class="tabFill"></i>' +
      btn("home", "홈", "Grid3x3", active === "home" ? "selected" : "") +
      btn(
        "inventory",
        "기록",
        "FileText",
        active === "inventory" ? "selected" : "",
      ) +
      "</div>"
    );
  }
  function meters() {
    return (
      '<aside class="usage glass" aria-label="시스템 사용량">' +
      Object.entries(labels)
        .map(
          ([key, name]) =>
            '<div class="usageRow" data-usage="' +
            key +
            '">' +
            '<div class="between"><span>' +
            name +
            " 사용량</span><b>—</b></div>" +
            '<svg aria-hidden="true" viewBox="0 0 160 32" preserveAspectRatio="none">' +
            '<defs><linearGradient id="fade-' +
            key +
            '" x1="0%" y1="0%" x2="0%" y2="100%">' +
            '<stop stop-color="currentColor" stop-opacity=".4"/><stop offset="100%" stop-color="currentColor" stop-opacity=".03"/></linearGradient></defs>' +
            '<path class="usageAxis" d="M0 30 H160"/><path class="usageArea" fill="url(#fade-' +
            key +
            ')"/><path class="usageLine"/><circle r="2.4" visibility="hidden"/></svg></div>',
        )
        .join("") +
      "</aside>"
    );
  }
  function draw() {
    if (page !== "home") return;
    for (const [key, name] of Object.entries(labels)) {
      const el = document.querySelector('[data-usage="' + key + '"]');
      if (!el) continue;
      const value = latest?.[key];
      const valid = Number.isFinite(value);
      const amount = valid ? Math.round(value) + "%" : "—";
      el.querySelector("b").textContent = amount;
      el.title =
        name +
        " 사용량 · " +
        (!valid
          ? unavailable || charts[key].length > 1
            ? "측정 불가"
            : "측정 중"
          : key === "ram"
            ? latest.used.toFixed(1) + " / " + latest.total.toFixed(1) + " GiB"
            : key === "gpu"
              ? "가장 사용률이 높은 GPU 엔진"
              : "전체 프로세서 사용 시간 기준");
      el.setAttribute("aria-label", el.title + (valid ? " " + amount : ""));
      const values = charts[key];
      const dot = el.querySelector("circle");
      let line = "",
        area = "",
        start = null,
        prev = 0,
        lastY = 0;
      // Leave gaps where Windows did not supply a sample.
      for (let i = 0; i <= values.length; i++) {
        const v = values[i];
        if (!Number.isFinite(v)) {
          if (start !== null) area += " L" + prev + ",32 H" + start + " Z ";
          start = null;
          continue;
        }
        const x =
          157 -
          ((values.length - 1 - i) * 154) / Math.max(1, values.length - 1);
        lastY = (29 - v * 0.26).toFixed(2);
        const segment = (start === null ? "M" : " L") + x + "," + lastY;
        if (start === null) start = x;
        line += segment;
        area += segment;
        prev = x;
      }
      el.querySelector(".usageLine").setAttribute("d", line);
      el.querySelector(".usageArea").setAttribute("d", area);
      dot.setAttribute("visibility", valid ? "visible" : "hidden");
      dot.setAttribute("cx", "157");
      dot.setAttribute("cy", lastY);
    }
  }

  function inventoryView() {
    return (
      '<div class="wrap inventory"><div class="between title"><div class="bar">' +
      '<h1>설치된 앱</h1><span id="appCount" aria-live="polite"></span></div>' +
      '<div class="bar">' +
      ib("list-refresh", "새로고침", "RefreshCw") +
      btn("list-export", "전체 TXT 저장", "Download", "primary") +
      "</div></div>" +
      '<section class="glass appSheet"><div class="listToolbar">' +
      '<label class="listSearch">' +
      svg("Search", 17) +
      '<input type="search" id="filterApps" placeholder="앱 이름 또는 게시자 검색" aria-label="앱 이름 또는 게시자 검색"></label>' +
      '<span id="appTime"></span></div><div id="catalogWarning" hidden></div>' +
      '<div class="listHeader"><button data-a="list-sort">앱 이름' +
      svg("ArrowUp", 14) +
      "</button><span>버전</span><span>게시자</span><span>유형</span></div>" +
      '<div id="installedRows" tabindex="0" role="list" aria-label="설치된 앱 목록"></div></section></div>'
    );
  }
  const control = (a) => document.querySelector('[data-a="list-' + a + '"]');
  function busy(working) {
    control("refresh").disabled = working;
    control("export").disabled = working || !snapshot?.apps.length;
    control("sort").disabled = !snapshot?.apps.length;
    $("#filterApps").disabled = !snapshot?.apps.length;
  }
  function empty(text) {
    $("#installedRows").innerHTML =
      '<div class="listEmpty" role="status">' + text + "</div>";
  }
  function rescan() {
    snapshot = null;
    busy(true);
    $("#appCount").textContent = "";
    $("#appTime").textContent = "";
    $("#catalogWarning").hidden = true;
    empty("설치된 앱을 확인하고 있습니다…");
    post("inventory", { id: ++request });
  }
  function renderList() {
    const input = $("#filterApps");
    const query = input.value.trim().toLocaleLowerCase();
    const all = snapshot.apps;
    const list = all.filter(
      (app) =>
        !query ||
        [app.name, app.publisher].some((x) =>
          x.toLocaleLowerCase().includes(query),
        ),
    );
    if (!ascending) list.reverse();
    control("sort").innerHTML =
      "앱 이름" + svg(ascending ? "ArrowUp" : "ArrowDown", 14);
    control("sort").setAttribute(
      "aria-label",
      ascending ? "앱 이름 내림차순 정렬" : "앱 이름 오름차순 정렬",
    );
    $("#appCount").textContent =
      (query ? list.length + " / " : "") + all.length + "개";
    const rows = $("#installedRows");
    rows.scrollTop = 0;
    if (!list.length)
      return empty(all.length ? "검색 결과 없음" : "표시할 앱 없음");
    const cell = (text) =>
      '<span title="' + esc(text) + '">' + esc(text || "—") + "</span>";
    rows.innerHTML = list
      .map(
        (a) =>
          '<div class="appEntry" role="listitem">' +
          cell(a.name) +
          cell(a.version) +
          cell(a.publisher) +
          cell(a.type) +
          "</div>",
      )
      .join("");
  }
  function navigate(from, dest) {
    if (from === "inventory" && dest !== "inventory") {
      snapshot = null;
      ++request;
      post("forgetInventory");
    }
    if (dest === "home") {
      if (from !== "home") {
        latest = null;
        unavailable = false;
        for (const values of Object.values(charts)) values.length = 0;
      }
      draw();
      post("monitor", { active: !document.hidden });
    } else if (from === "home") post("monitor", { active: false });
    if (dest === "inventory") {
      ascending = true;
      $("#filterApps").oninput = () => {
        if (snapshot) renderList();
      };
      rescan();
    }
  }
  document.addEventListener("visibilitychange", () => {
    if (page === "home") {
      if (document.hidden)
        for (const values of Object.values(charts)) values.length = 0;
      post("monitor", { active: !document.hidden });
    }
  });
  function receive(data) {
    if (page === "home" && (data.usage || data.usageError)) {
      latest = data.usage;
      unavailable = !!data.usageError;
      for (const [key, values] of Object.entries(charts)) {
        values.push(latest?.[key]);
        if (values.length > 32) values.shift();
      }
      draw();
    }
    if (page !== "inventory" || data.catalogId !== request) return;
    if (data.catalog) {
      snapshot = data.catalog;
      $("#appTime").textContent =
        new Date(snapshot.time).toLocaleString("ko-KR") + " 기준";
      if (snapshot.partial) {
        $("#catalogWarning").textContent =
          "일부 항목을 읽지 못했습니다. 확인된 앱만 저장됩니다.";
        $("#catalogWarning").hidden = false;
      }
      busy(false);
      renderList();
    } else if (data.catalogError) {
      busy(false);
      empty("앱 목록을 읽지 못했습니다. 새로고침을 눌러 다시 시도하세요.");
    } else if (data.exportState) {
      busy(false);
      if (data.exportState === "saved")
        toast("설치된 앱 " + snapshot.apps.length + "개를 TXT로 저장했습니다.");
      else if (data.exportState === "failed")
        modal(
          "저장하지 못했습니다",
          "<p>파일 이름과 저장 폴더의 쓰기 권한을 확인하세요.</p>",
        );
      else if (data.exportState === "unavailable")
        toast("목록을 새로고침한 후 다시 시도하세요.");
    }
  }
  function action(a) {
    if (page !== "inventory") return;
    if (a === "list-refresh") return rescan();
    if (!snapshot) return;
    if (a === "list-sort") {
      ascending = !ascending;
      renderList();
    }
    if (a === "list-export") {
      busy(true);
      post("exportInventory", { id: request });
    }
  }
  return { onDesktop, tabs, meters, inventoryView, navigate, receive, action };
})();
