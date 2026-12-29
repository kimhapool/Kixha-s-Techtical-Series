// The layout selection belongs to the keyboard, not the user-wide Windows language.
const layouts = {
  omen: "OMEN 16",
  laptop: "노트북",
  laptopNum: "노트북 · 숫자 패드",
  kr: "한국어 106키",
  us: "US 104키",
  usiso: "ISO 105키",
  ninety: "96% · 98키",
  tkl: "텐키리스",
  tkliso: "ISO 88키",
  seventyfive: "75% · 84키",
  sixtyfive: "65% · 68키",
  sixty: "60% · 61키",
  mac: "Mac",
};
let attached = [],
  chosenId = "",
  deviceLayouts = {};
function infer(d, computer = pc) {
  const n = d?.name || "";
  if (!d?.external && computer?.mobile) {
    if (/OMEN.*16[ -]ap1/i.test(computer.model) || d?.usb === "0C457D1C")
      return "omen";
    if (
      /(?:thinkpad [tx][14]|xps 1[345]|gram 14|surface|swift 14|galaxy book.*14|macbook)/i.test(
        computer.model,
      )
    )
      return "laptop";
    return /\b(?:1[5678]|[a-z]{1,3}1[5678])(?:\b|[-a-z])|numpad/i.test(
      computer.model,
    )
      ? "laptopNum"
      : "laptop";
  }
  if (models[d?.usb]) return models[d.usb];
  if (
    /60%|61[\s-]?key|huntsman mini|wooting 60|apex pro mini|g pro x 60|ducky one \w+ mini|(?:^|\W)(rk61|k12|q4|k617)\b/i.test(
      n,
    )
  )
    return "sixty";
  if (
    /65%|6[5-9][\s-]?key|blackwidow v3 mini|(?:^|\W)(rk68|k6|q2|ak68|fc660\w*)\b/i.test(
      n,
    )
  )
    return "sixtyfive";
  if (/75%|8[0-5][\s-]?key|(?:^|\W)(k2|q1|v1|f75|m75|rk84|gmmk pro)\b/i.test(n))
    return "seventyfive";
  if (
    /tkl|tenkeyless|87[\s-]?key|80%|(?:^|\W)(k8|q3|v3|f87|fc750\w*|g413 se tkl)\b/i.test(
      n,
    )
  )
    return "tkl";
  if (/96%|98[\s-]?key|(?:^|\W)(k4|q5|v5|fc980\w*|f99)\b/i.test(n))
    return "ninety";
  if (/magic keyboard|apple keyboard/i.test(n)) return "mac";
  return (
    {
      61: "sixty",
      68: "sixtyfive",
      84: "seventyfive",
      87: "tkl",
      88: "tkliso",
      98: "ninety",
      104: "us",
      105: "usiso",
      106: "kr",
    }[d?.keys] || "us"
  );
}
function activeDevice() {
  return attached.find((d) => d.id === chosenId) || attached[0];
}
function layoutId() {
  const chosen = deviceLayouts[activeDevice()?.id || "default"];
  return Object.hasOwn(layouts, chosen) ? chosen : infer(activeDevice());
}
function layout() {
  const d = activeDevice(),
    auto = infer(d),
    choice = deviceLayouts[d?.id || "default"] || "auto";
  return select(
    "layout",
    { auto: "자동 · " + layouts[auto], ...layouts },
    choice,
  ).replace(
    'aria-label="layout"',
    'aria-label="키보드 배열" title="' +
      esc((d?.name || "키보드") + " · " + layouts[layoutId()]) +
      '"',
  );
}
function deviceLabel() {
  const d = activeDevice();
  return d
    ? (d.external ? "외장" : "내장") +
        " 키보드" +
        (attached.length > 1 ? " · " + attached.length : "")
    : "장치";
}
function devices() {
  const body = attached
    .map(
      (d) =>
        '<div class="unit"><div class="deviceIcon">' +
        svg(d.external ? "Keyboard" : "Laptop", 24) +
        "</div><div><b>" +
        esc(d.name) +
        "</b><small>" +
        esc(d.external ? d.transport : "내장") +
        " · " +
        esc(layouts[deviceLayouts[d.id]] || layouts[infer(d)]) +
        "</small></div>" +
        (d.id === chosenId
          ? tag("Check", "green")
          : d.external
            ? btn("choose-" + d.id, "선택")
            : "") +
        "</div>",
    )
    .join("");
  modal(
    "키보드 장치",
    '<div id="devices">' +
      (body || "<p>감지된 장치가 없습니다.</p>") +
      "</div><footer>" +
      btn("refresh", "다시 검색", "RefreshCw") +
      "</footer>",
  );
}
function redrawKeys() {
  if (page === "manage") Products.keyboard();
  const title = $("#boardTitle");
  if (title)
    title.title = title.textContent = activeDevice()?.name || "내 키보드";
  const picker = $("#layout");
  if (picker) picker.outerHTML = layout();
  const button = $('[data-a="devices"]');
  if (button) button.innerHTML = svg("Cable", 18) + deviceLabel();
  const visible = $(".boardbox");
  if (visible) {
    visible.outerHTML = board();
    if (current?.diag) {
      current.held.clear();
      current.up.clear();
      diagnose(current);
    }
    animateKeys();
  }
  if ($("dialog").open && $("#devices")) devices();
}
function detectDevices(list, initial = false) {
  const before = chosenId;
  const previous = attached;
  attached = list
    .filter(
      (d) =>
        d &&
        typeof d.id === "string" &&
        (!d.sharedMouse ||
          models[d.usb] ||
          /\d{2}%|keyboard|keychron|\b(k[1-9]|q[1-9]|rk\d+|f75|f87)\b/i.test(
            d.name,
          )),
    )
    .sort((a, b) => Number(b.external) - Number(a.external));
  const plugged = attached.find(
    (d) => d.external && !previous.some((o) => o.id === d.id),
  );
  const retained = attached.find((d) => d.external && d.id === before);
  chosenId = (plugged || retained || attached[0])?.id || "";
  if (initial) return;
  if (
    before !== chosenId ||
    JSON.stringify(previous) !== JSON.stringify(attached)
  ) {
    redrawKeys();
    toast(
      (activeDevice()?.name || "장치 연결 해제") + " · " + layouts[layoutId()],
    );
  } else if ($("dialog").open && $("#devices")) devices();
}
function changeLayout(id) {
  const key = activeDevice()?.id || "default";
  if (id === "auto") delete deviceLayouts[key];
  else if (Object.hasOwn(layouts, id)) deviceLayouts[key] = id;
  write("deviceLayouts", deviceLayouts);
  redrawKeys();
}
