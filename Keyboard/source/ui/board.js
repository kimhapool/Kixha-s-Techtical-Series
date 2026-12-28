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
function board() {
  const compact = pref.layout === "tkl",
    mac = pref.layout === "mac",
    kr = pref.layout === "kr";
  const lines = rows.slice();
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
      const id = keyName(k);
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
        if (id.startsWith("Numpad")) name = k.slice(1);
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
        labels[id] = name;
        const tone = [
          "Escape",
          "Enter",
          "NumpadEnter",
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
        ].includes(id)
          ? "accent"
          : (w > 1 && id !== "Space") ||
              (y === 0 && Math.floor((+k.slice(1) - 1) / 4) % 2 === 1) ||
              zone === 1 ||
              k === "Menu"
            ? "mod"
            : "";
        html +=
          '<span data-code="' +
          id +
          '" title="' +
          id +
          '" class="key ' +
          tone +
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
    '<div class="boardbox"><div class="board ' +
    (compact ? "compact" : "") +
    '">' +
    html +
    "</div></div>"
  );
}
function keyLabel(id) {
  return labels[id] || id.replace(/^(Key|Digit)/, "");
}
