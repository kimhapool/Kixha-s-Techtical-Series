const rows = [
  "Esc:1 . F1 F2 F3 F4 .:0.5 F5 F6 F7 F8 .:0.5 F9 F10 F11 F12 | PrtSc ScrLk Pause",
  "~ 1 2 3 4 5 6 7 8 9 0 - = Back:2 | Ins Home PgUp | Num N/ N* N-",
  "Tab:1.5 Q W E R T Y U I O P [ ] \\:1.5 | Del End PgDn | N7 N8 N9 N+:1:2",
  "Caps:1.75 A S D F G H J K L ; ' Enter:2.25 | .:3 | N4 N5 N6",
  "Shift:2.25 Z X C V B N M , .dot / ShiftR:2.75 | . ↑ . | N1 N2 N3 NEnter:1:2",
  "Ctrl:1.25 Win:1.25 Alt:1.25 Space:6.25 AltR:1.25 WinR:1.25 Menu:1.25 CtrlR:1.25 | ← ↓ → | N0:2 N.",
];
const alias = {
  "~": "Backquote",
  "-": "Minus",
  "=": "Equal",
  "[": "BracketLeft",
  "]": "BracketRight",
  "\\": "Backslash",
  ";": "Semicolon",
  "'": "Quote",
  ",": "Comma",
  ".dot": "Period",
  "/": "Slash",
  Esc: "Escape",
  PrtSc: "PrintScreen",
  ScrLk: "ScrollLock",
  Back: "Backspace",
  Ins: "Insert",
  PgUp: "PageUp",
  PgDn: "PageDown",
  Del: "Delete",
  Caps: "CapsLock",
  Shift: "ShiftLeft",
  ShiftR: "ShiftRight",
  Alt: "AltLeft",
  AltR: "AltRight",
  Ctrl: "ControlLeft",
  CtrlR: "ControlRight",
  Win: "MetaLeft",
  WinR: "MetaRight",
  Menu: "ContextMenu",
  Num: "NumLock",
  "N/": "NumpadDivide",
  "N*": "NumpadMultiply",
  "N-": "NumpadSubtract",
  "N+": "NumpadAdd",
  "N.": "NumpadDecimal",
  "↑": "ArrowUp",
  "↓": "ArrowDown",
  "←": "ArrowLeft",
  "→": "ArrowRight",
};
const hangul = Object.fromEntries(
  [..."QWERTYUIOPASDFGHJKLZXCVBNM"].map((x, i) => [
    x,
    "ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔㅁㄴㅇㄹㅎㅗㅓㅏㅣㅋㅌㅊㅍㅠㅜㅡ"[i],
  ]),
);
const keyName = (k) =>
  alias[k] ||
  (/^[A-Z]$/.test(k)
    ? "Key" + k
    : /^\d$/.test(k)
      ? "Digit" + k
      : /^N(\d|Enter)$/.test(k)
        ? "Numpad" + k.slice(1)
        : k);
const labels = { Lang1: "한/영", Lang2: "한자" };
const extras = {
  Fn: "Fn",
  Copilot: "F23",
  Play: "MediaPlayPause",
  Calc: "LaunchApplication2",
  Power: "Power",
};
Object.assign(alias, extras);
function board() {
  const shortcut = page === "manage";
  const id = layoutId(),
    compact = ["tkl", "tkliso"].includes(id),
    mac = id === "mac",
    kr = id === "kr";
  let lines = rows.slice(),
    cols = compact ? 74 : 92;
  const main = rows.map((r) => r.split(" | ")[0]);
  if (["usiso", "tkliso"].includes(id)) {
    alias["ISO"] = "IntlBackslash";
    lines[2] = lines[2].replace("\\:1.5", "Enter:1.5:2");
    lines[3] = lines[3].replace("Enter:2.25", "\\:0.75 .:1.5");
    lines[4] = lines[4].replace("Shift:2.25", "Shift:1.25 ISO");
  }
  const f = "Esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12";
  const pad = rows.slice(1).map((r) => r.split(" | ")[2]);
  if (id === "omen" || id === "laptopNum") {
    lines = [
      f + " Ins Del PrtSc Play Calc Power",
      main[1] + " " + pad[0],
      main[2] + " " + pad[1],
      main[3] + " " + pad[2],
      main[4].replace("ShiftR:2.75", "ShiftR:1.75 ↑") + " " + pad[3],
      "Ctrl Fn Win Alt Space:5.5 AltR Copilot CtrlR:1.5 ← ↓ → N0 N.",
    ];
    cols = 76;
  }
  if (id === "ninety") {
    lines = [
      f + " .:2 PrtSc Ins Del Home",
      main[1] + " " + pad[0],
      main[2] + " " + pad[1],
      main[3] + " " + pad[2],
      main[4].replace("ShiftR:2.75", "ShiftR:1.75 ↑") + " " + pad[3],
      "Ctrl:1.25 Win:1.25 Alt:1.25 Space:6.25 AltR Fn CtrlR ← ↓ → N0 N.",
    ];
    cols = 76;
  }
  if (["sixty", "sixtyfive", "seventyfive", "laptop"].includes(id)) {
    cols = id === "sixty" ? 60 : 64;
    lines = main.slice(1);
    if (id !== "sixty") {
      lines[0] += " Del";
      lines[1] += " Home";
      lines[2] += " PgUp";
      lines[3] = lines[3].replace("ShiftR:2.75", "ShiftR:1.75 ↑ PgDn");
      lines[4] = "Ctrl:1.25 Win:1.25 Alt:1.25 Space:6.25 AltR Fn CtrlR ← ↓ →";
      if (id === "seventyfive" || id === "laptop")
        lines.unshift(f + " PrtSc Ins End");
    } else lines[0] = lines[0].replace("~", "Esc");
  }
  if (kr)
    lines[5] = lines[5]
      .replace("Space:6.25", "Lang2 Space:5 Lang1")
      .replace("AltR:1.25 WinR:1.25 Menu:1.25", "AltR WinR Menu");
  if (mac)
    lines[0] = lines[0].replace(
      "PrtSc ScrLk Pause",
      "F13 F14 F15 | F16 F17 F18 F19",
    );
  let html = "";
  lines.forEach((row, y) => {
    let x = 1,
      zone = 0;
    for (const unit of row.split(" ")) {
      let [k, w = "1", h = "1"] = unit.split(":");
      if (k === "|") {
        zone++;
        x += 2;
        if (compact && zone === 2) break;
        continue;
      }
      const code = keyName(k);
      if (k !== ".") {
        let name =
          {
            ShiftR: "Shift",
            AltR: "Alt",
            CtrlR: "Ctrl",
            WinR: "Win",
            ".dot": ".",
            Lang1: "한/영",
            Lang2: "한자",
            Back: "⌫",
          }[k] || k;
        if (code.startsWith("Numpad")) name = k.slice(1);
        if (mac)
          name =
            {
              Win: "⌘",
              Alt: "⌥",
              Ctrl: "⌃",
              Enter: "return",
              Caps: "⇪",
              Shift: "⇧",
            }[name] || name;
        if (k === "Power") name = "⏻";
        if (k === "Play") name = "▶Ⅱ";
        if (k === "Copilot") name = "Copilot";
        if (k === "ISO") name = "\\";
        if (["omen", "laptop", "laptopNum"].includes(id) && pref.hangul) {
          if (k === "AltR") name = "한/영";
          if (k === "CtrlR") name = "한자";
        }
        labels[code] = name;
        const tone = [
          "Escape",
          "Enter",
          "NumpadEnter",
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
        ].includes(code)
          ? "accent"
          : (w > 1 && code !== "Space") ||
              (y === 0 && Math.floor((+k.slice(1) - 1) / 4) % 2 === 1) ||
              zone === 1 ||
              k === "Menu"
            ? "mod"
            : "";
        html +=
          '<span data-code="' +
          code +
          (shortcut ? "" : '" title="' + code) +
          '" class="key ' +
          tone +
          (["Power", "Fn"].includes(code) ? " system-key" : "") +
          '" style="grid-area:' +
          (y + 1) +
          " / " +
          x +
          " / span " +
          h +
          " / span " +
          +w * 4 +
          '"><i>' +
          name +
          (pref.hangul && hangul[k] ? "<small>" + hangul[k] + "</small>" : "") +
          "</i></span>";
      }
      x += w * 4;
    }
  });
  return (
    '<div class="boardbox">' +
    (shortcut
      ? '<button type="button" data-a="test-all" aria-label="전체 키 입력 테스트 열기" title="전체 키 입력 테스트 열기" class="board '
      : '<div class="board ') +
    (compact ? "compact" : "") +
    '" data-layout="' +
    id +
    '" style="grid-template-columns:repeat(' +
    cols +
    ",minmax(0,1fr));grid-template-rows:repeat(" +
    lines.length +
    ",minmax(0,1fr));aspect-ratio:" +
    (cols >= 90 ? 3.51 : cols >= 74 ? 3.12 : lines.length === 5 ? 3.02 : 2.8) +
    '">' +
    html +
    (shortcut ? "</button></div>" : "</div></div>")
  );
}
function keyLabel(id) {
  return labels[id] || id.replace(/^(Key|Digit)/, "");
}
