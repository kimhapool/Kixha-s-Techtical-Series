// Keep the help keyed by control ID. The same visual label can mean different things
// in two accessibility groups, and device lists can change while this page is open.
(() => {
  const mouse = {
    speed:
      "마우스를 같은 거리만큼 움직여도 값이 높을수록 포인터가 더 멀리 이동합니다. 마우스 자체의 DPI는 그대로입니다.",
    precision:
      "빠르게 움직일수록 포인터가 더 멀리 가도록 Windows가 이동량을 조절합니다. 끄면 이동 속도에 따른 가속이 사라집니다.",
    snap: "대화 상자가 열릴 때 포인터를 확인 등 기본 버튼으로 자동 이동합니다. 이 기능을 지원하는 창에서 작동합니다.",
    vanish:
      "글자를 입력할 때 포인터를 잠시 숨깁니다. 마우스를 움직이면 다시 나타납니다.",
    swap: "선택이나 실행에 쓸 주 버튼을 고릅니다. 오른쪽을 선택하면 왼쪽 버튼으로 바로 가기 메뉴를 엽니다.",
    doubleTime:
      "두 클릭 사이에 허용하는 최대 간격입니다. 낮출수록 더 빨리 눌러야 하며 첫 클릭의 반응 속도는 그대로입니다. 기본값은 500ms(0.5초)입니다.",
    doubleX:
      "첫 클릭을 중심으로 더블 클릭을 인정하는 영역의 가로 폭입니다. 넓히면 두 번째 클릭이 좌우로 조금 어긋나도 됩니다.",
    doubleY:
      "첫 클릭을 중심으로 더블 클릭을 인정하는 영역의 세로 높이입니다. 높이면 두 번째 클릭이 위아래로 조금 어긋나도 됩니다.",
    lines:
      "휠을 한 칸 돌릴 때 세로로 이동하는 줄 수입니다. 0줄이면 스크롤을 끄고, ‘한 화면’이면 페이지 단위로 이동합니다.",
    chars:
      "가로 휠을 한 칸 움직일 때 좌우로 이동하는 글자 수입니다. 값이 클수록 더 멀리 이동합니다.",
    routing:
      "휠을 돌렸을 때 움직일 창을 고릅니다. ‘포인터 아래 창’을 선택하면 다른 창을 먼저 클릭하지 않아도 스크롤할 수 있습니다.",
    dragX:
      "버튼을 누른 채 좌우로 움직일 때 드래그를 시작하는 기준입니다. 높이면 손이 조금 흔들려도 드래그가 덜 발생합니다.",
    dragY:
      "버튼을 누른 채 위아래로 움직일 때 드래그를 시작하는 기준입니다. 낮추면 더 짧게 움직여도 드래그가 시작됩니다.",
    lock: "주 버튼을 길게 누르면 손을 떼도 드래그가 이어집니다. 다시 클릭하면 놓습니다.",
    lockTime:
      "클릭 잠금이 켜져 있을 때 주 버튼을 누르고 있어야 하는 시간입니다. 늘리면 짧은 클릭으로 잠길 가능성이 줄어듭니다.",
    hoverTime:
      "포인터를 올려 둔 뒤 Windows가 ‘가리키기’로 인식하기까지의 시간입니다. 앱마다 별도의 대기 시간을 쓸 수 있습니다.",
    hoverX:
      "가리키기를 기다리는 동안 포인터가 좌우로 움직여도 되는 영역의 폭입니다. 벗어나면 대기 시간이 다시 시작됩니다.",
    hoverY:
      "가리키기를 기다리는 동안 포인터가 위아래로 움직여도 되는 영역의 높이입니다. 벗어나면 대기 시간이 다시 시작됩니다.",
    sonar:
      "Ctrl 키를 눌렀다 떼면 포인터 주변에 원이 나타나 현재 위치를 찾기 쉽습니다.",
    shadow:
      "마우스 포인터 아래에 작은 그림자를 표시해 밝은 배경에서도 윤곽이 잘 보이게 합니다.",
    trails:
      "포인터가 지나간 자리에 잔상을 남깁니다. 숫자가 클수록 자취가 길어집니다.",
  };
  const keyboard = {
    speed:
      "키를 계속 누르고 있을 때 같은 문자가 반복되는 속도입니다. 높일수록 초당 더 많이 입력됩니다.",
    delay:
      "키를 누른 채로 있을 때 첫 입력부터 자동 반복이 시작되기까지의 시간입니다. 줄이면 반복이 더 일찍 시작됩니다. 폴링레이트는 그대로입니다.",
    width:
      "글자를 입력할 위치에 깜빡이는 세로선의 두께입니다. 값이 클수록 굵게 보입니다.",
    layout:
      "현재 키보드의 화면 배열을 고릅니다. 자동은 감지한 장치에 맞춰 표시하며 Windows 입력 언어는 그대로 둡니다.",
    trial:
      "여기서 키를 길게 눌러 현재 Windows 반복 속도를 확인합니다. 변경한 값은 Windows에 적용한 뒤 확인할 수 있습니다.",
    stickyOn:
      "Ctrl, Shift, Alt 같은 키를 한 번씩 따로 눌러도 조합키를 쓸 수 있습니다. 예를 들어 Ctrl을 뗀 뒤 C를 눌러 복사합니다.",
    stickyHot: "Shift를 다섯 번 연속 누르면 고정 키를 켜거나 끌 수 있습니다.",
    stickyFeedback:
      "고정 키를 사용할 때 Ctrl, Shift, Alt 같은 보조 키가 눌리거나 잠기고 풀릴 때 소리로 알려 줍니다.",
    stickyLock:
      "보조 키를 두 번 누르면 계속 누른 상태로 유지합니다. 같은 키를 한 번 더 누르면 잠금이 풀립니다.",
    stickyPair:
      "두 키를 동시에 누르면 고정 키 기능을 끕니다. 평소처럼 조합키를 누를 때 유용합니다.",
    filterOn:
      "Windows 필터 키 설정에 따라 너무 짧거나 빠르게 반복된 입력을 걸러 냅니다. 짧게 누른 키가 무시될 수 있습니다.",
    filterHot: "오른쪽 Shift를 8초간 누르면 필터 키를 켜거나 끌 수 있습니다.",
    filterFeedback:
      "필터 키가 켜져 있을 때 키를 누르거나 입력이 받아들여질 때 소리가 납니다.",
    toggleOn:
      "Caps Lock, Num Lock, Scroll Lock을 켜거나 끌 때 서로 다른 높이의 알림음을 냅니다.",
    toggleHot:
      "Num Lock을 5초간 누르면 잠금 키 알림음을 켜거나 끌 수 있습니다.",
    mouseOn:
      "키보드 오른쪽 숫자 패드로 마우스 포인터를 움직이고 클릭합니다. 숫자 입력은 Num Lock 설정에 따라 달라집니다.",
    mouseHot:
      "왼쪽 Alt와 왼쪽 Shift를 누른 채 Num Lock을 누르면 마우스 키를 켜거나 끌 수 있습니다.",
    mouseFeedback:
      "숫자 패드로 포인터를 움직일 때 Ctrl을 누르면 빠르게, Shift를 누르면 조금씩 움직입니다.",
    mouseLock:
      "켜면 Num Lock이 켜진 동안 숫자 패드로 포인터를 움직입니다. 끄면 Num Lock이 꺼진 동안 작동합니다.",
  };
  for (const [id, name] of Object.entries({
    sticky: "고정 키",
    filter: "필터 키",
    toggle: "토글 키",
    mouse: "마우스 키",
  })) {
    keyboard[id + "Ask"] =
      "바로 가기 키로 " + name + " 기능을 켤 때 먼저 확인 창을 표시합니다.";
    keyboard[id + "Sound"] =
      "바로 가기 키로 " + name + " 기능을 켜거나 끌 때 알림음을 냅니다.";
    keyboard[id + "Icon"] =
      name + " 기능을 켜면 작업 표시줄 알림 영역에 상태 아이콘을 표시합니다.";
  }
  const audio = {
    snd0: "음량을 조절할 스피커나 헤드폰을 고릅니다. 재생에 쓸 기본 장치는 ‘기본 장치 설정’에서 바꿉니다.",
    snd1: "입력 크기를 조절할 마이크를 고릅니다. 마이크 테스트는 Windows 기본 입력 장치를 사용합니다.",
    d0: "선택한 출력 장치로 재생되는 모든 앱의 음량입니다. 슬라이더를 놓으면 Windows에 바로 적용됩니다.",
    d1: "선택한 마이크가 소리를 받아들이는 크기입니다. 너무 높이면 큰 소리가 찌그러질 수 있습니다. 놓으면 바로 적용됩니다.",
    c0: "선택한 출력 장치의 왼쪽 채널 음량입니다. 좌우 소리의 균형을 맞출 때 조절합니다.",
    c1: "선택한 출력 장치의 오른쪽 채널 음량입니다. 좌우 소리의 균형을 맞출 때 조절합니다.",
    session:
      "이 앱의 소리만 조절합니다. 장치 전체 음량과 다른 앱의 설정은 그대로 유지됩니다.",
    format:
      "Windows가 소리를 처리하는 주파수와 채널 수입니다. 48kHz는 초당 48,000번, 2채널은 보통 왼쪽과 오른쪽을 뜻합니다.",
  };
  const actions = {
    "test-all": "화면의 키보드를 누르면 전체 키 입력 테스트가 열립니다.",
    lock0:
      "Caps Lock을 바로 켜거나 끕니다. 켜면 영문자를 기본적으로 대문자로 입력합니다.",
    lock1:
      "Num Lock을 바로 켜거나 끕니다. 일반적으로 켜면 숫자 패드로 숫자를 입력하고 끄면 방향 키 등으로 씁니다.",
    lock2:
      "Scroll Lock을 바로 켜거나 끕니다. Excel 등에서 방향 키로 선택 위치 대신 화면을 움직일 수 있습니다.",
    devices:
      "연결된 키보드와 감지된 배열을 확인하고 화면에 표시할 외장 키보드를 선택합니다.",
    refresh: "키보드 연결 상태를 다시 확인합니다.",
    profiles:
      "현재 키보드 설정을 이름별로 저장하거나 불러옵니다. 불러온 설정은 ‘Windows에 적용’을 눌러야 반영됩니다.",
    "m-profile":
      "마우스 설정을 이름별로 저장하거나 불러옵니다. 불러온 설정은 ‘Windows에 적용’을 눌러야 반영됩니다.",
    "m-devices":
      "연결된 마우스를 확인하고 표시할 제품과 사진을 고릅니다. Windows 마우스 설정은 여러 장치에 공통으로 적용됩니다.",
    "m-autoPic":
      "모델명으로 제품 사진을 찾습니다. 일치하는 사진을 찾지 못하면 기본 그림을 표시합니다.",
    "m-zoom": "제품 사진을 확대하고 모델명이나 사진을 직접 바꿉니다.",
    "art-match": "이 장치의 사진을 찾을 때 사용할 모델명을 저장합니다.",
    "art-upload": "선택한 이미지를 이 기기의 제품 사진으로 사용합니다.",
    "art-reset": "직접 지정한 이름과 사진을 지우고 자동 인식으로 돌아갑니다.",
    "g-add": "선택한 화면의 해상도와 주사율을 다시 쓸 수 있게 저장합니다.",
    "m-localPic":
      "이 제품에 사용할 JPG, PNG 또는 WebP 사진을 PC에서 고릅니다. 선택한 사진은 이 앱에 저장됩니다.",
    "m-originalPic":
      "직접 고른 사진과 색상 선택을 지우고 기본 표시로 되돌립니다.",
    "m-colorPic":
      "검정과 흰색 제품 사진을 전환합니다. 직접 고른 사진은 해제됩니다.",
    "m-scan": "연결된 마우스와 제품 사진을 다시 확인합니다.",
    "m-open-buttons": "버튼과 휠 입력을 확인하는 마우스 테스트를 엽니다.",
    "a-toggle0":
      "이 장치로 나가는 모든 소리를 끄거나 다시 켭니다. Windows에 바로 적용됩니다.",
    "a-toggle1":
      "선택한 마이크의 입력을 끄거나 다시 켭니다. 통화나 녹음 중인 다른 앱에도 바로 적용됩니다.",
    "a-rescan":
      "연결된 출력·입력 장치와 현재 소리를 사용하는 앱을 다시 확인합니다.",
    "a-detail0":
      "출력 장치의 기본 장치 여부, 샘플레이트, 비트 수와 채널 수를 확인합니다.",
    "a-detail1":
      "입력 장치의 기본 장치 여부, 샘플레이트, 비트 수와 채널 수를 확인합니다.",
    "a-presets":
      "선택한 출력 장치의 전체 음량과 음소거 상태를 저장합니다. 같은 장치에서 다시 적용할 수 있습니다.",
    "a-win-devices":
      "Windows 소리 설정에서 기본 스피커, 헤드폰 또는 마이크를 바꿉니다.",
    "a-win-privacy":
      "Windows에서 앱이 마이크를 사용할 수 있는지 확인하고 권한을 변경합니다.",
    "a-win-mixer":
      "Windows 볼륨 믹서를 열어 앱별 음량과 사용할 장치를 관리합니다.",
    "a-win-bluetooth":
      "Windows Bluetooth 설정에서 무선 스피커나 헤드폰을 연결하고 관리합니다.",
    "a-win-mono":
      "Windows 오디오 접근성 설정을 엽니다. 모노 오디오를 켜면 양쪽에서 같은 소리를 들을 수 있습니다.",
    "a-open-stereo":
      "기본 출력 장치의 왼쪽과 오른쪽을 번갈아 확인하는 테스트를 엽니다.",
    "a-open-meter":
      "기본 마이크의 입력 크기를 확인하는 테스트를 엽니다. ‘마이크 시작’을 눌러야 입력을 받습니다.",
    "a-save":
      "선택한 출력 장치의 현재 음량과 음소거 상태를 이 이름으로 저장합니다.",
  };
  for (const id of ["undo", "m-undo"])
    actions[id] =
      "마지막 변경 직전의 값을 불러옵니다. 확인한 뒤 ‘Windows에 적용’을 누르면 복원됩니다.";
  for (const id of ["apply", "m-apply"])
    actions[id] =
      "변경 목록을 확인한 뒤 현재 Windows 사용자 계정에 적용합니다.";
  for (const id of ["cancel", "m-reset"])
    actions[id] =
      "아직 적용하지 않은 변경을 버리고 현재 Windows 설정을 다시 표시합니다.";
  for (const id of ["saveProfile", "m-save"])
    actions[id] =
      "편집 중인 설정을 이 이름으로 저장합니다. Windows에는 바로 적용되지 않습니다.";
  function description(el) {
    const id = el.id,
      fader = el.dataset.fader,
      action = el.dataset.a || "";
    if (action.startsWith("g-load-"))
      return "프로필의 해상도와 주사율을 불러옵니다. 미리 보기를 눌러 적용하세요.";
    if (action.startsWith("g-del-"))
      return "화면 설정을 유지한 채 저장한 프로필만 삭제합니다.";
    if (id === "modelEdit")
      return "사진 검색에 사용할 제조사와 모델명을 입력하세요.";
    if (el.dataset.hint) return el.dataset.hint;
    if (el.dataset.explain)
      return el.dataset.explain.startsWith("mp-")
        ? mouse[el.dataset.explain.slice(3)]
        : keyboard[el.dataset.explain];
    if (el.matches(".trial")) return keyboard.trial;
    if (el.matches(".sndFormat")) return audio.format;
    if (el.dataset.unavailable)
      return (
        mouse[el.dataset.unavailable] + " 현재 장치에서는 조절할 수 없습니다."
      );
    if (id.startsWith("mp-")) return mouse[id.slice(3)];
    if (fader) {
      if (fader.startsWith("s")) return audio.session;
      return (
        audio[fader] ||
        "선택한 장치의 " +
          (Number(fader.slice(1)) + 1) +
          "번 채널 음량만 조절합니다."
      );
    }
    if (["sndName", "mpName", "profileName"].includes(id))
      return "나중에 다시 찾기 쉬운 프로필 이름을 32자 이내로 입력하세요.";
    if (id) return keyboard[id] || audio[id];
    if (action.startsWith("a-app"))
      return "이 앱의 소리만 끄거나 다시 켭니다. 다른 앱의 재생에는 영향을 주지 않습니다.";
    if (action.startsWith("choose-"))
      return "이 키보드에 맞는 배열을 관리와 테스트 화면에 표시합니다.";
    if (action.startsWith("m-pick"))
      return "이 장치의 이름과 사진을 관리 화면에 표시합니다. Windows 마우스 설정은 공통으로 적용됩니다.";
    if (/^(?:m-del|drop|a-drop)\d+$/.test(action))
      return "확인한 뒤 이 프로필을 삭제합니다. 현재 적용된 설정은 유지됩니다.";
    if (/^a-load\d+$/.test(action))
      return "저장한 음량과 음소거 상태를 확인한 뒤 같은 출력 장치에 적용합니다.";
    if (/^(?:m-)?load\d+$/.test(action))
      return "저장한 설정을 편집 화면에 불러옵니다. 적용 전에 변경 사항을 확인할 수 있습니다.";
    return actions[action];
  }

  const pageSelector =
    ":is([data-page=manage],[data-page=mManage],[data-page=aManage],[data-page=gManage])";
  const selector =
    "input,select,button[data-a],.sndFormat,[data-explain],[data-unavailable]";
  const tip = document.createElement("div");
  tip.id = "settingHelp";
  tip.setAttribute("role", "tooltip");
  tip.hidden = true;
  const popovers = typeof tip.showPopover === "function";
  if (popovers) tip.popover = "manual";
  document.body.append(tip);
  // Annotate only new controls, including mixer sessions and device changes.
  function bind(el) {
    const text = description(el);
    if (!text) return;
    el.removeAttribute("title");
    el.setAttribute("aria-description", text);
    const anchor =
      el.closest("label.row") ||
      (el.dataset.fader && el.closest(".sndFader,.mixerRow")) ||
      el;
    anchor.dataset.settingHelp = text;
  }
  let current = null,
    timer,
    byFocus = false,
    lastShown = -Infinity;
  function close() {
    clearTimeout(timer);
    if (!tip.hidden) {
      if (popovers && tip.matches(":popover-open")) tip.hidePopover();
      tip.hidden = true;
      lastShown = performance.now();
    }
    current = null;
  }
  const observe = new MutationObserver((changes) => {
    if (
      current &&
      (!current.isConnected || current.closest("dialog:not([open])"))
    )
      close();
    if (!document.body.matches(pageSelector)) return;
    for (const record of changes) {
      for (const node of record.addedNodes) {
        if (node.nodeType !== 1 || node === tip) continue;
        if (node.matches(selector)) bind(node);
        node.querySelectorAll(selector).forEach(bind);
      }
    }
  });
  for (const root of document.querySelectorAll("main,dialog"))
    observe.observe(root, { subtree: true, childList: true });

  function position() {
    const a = current.getBoundingClientRect();
    const w = tip.offsetWidth,
      h = tip.offsetHeight,
      edge = 10,
      gap = 9;
    const center = a.left + a.width / 2;
    const left = Math.max(
      edge,
      Math.min(innerWidth - w - edge, center - w / 2),
    );
    const above = a.top > h + gap + edge;
    const top = above ? a.top - gap - h : a.bottom + gap;
    tip.dataset.side = above ? "above" : "below";
    tip.style.setProperty(
      "--point",
      Math.max(18, Math.min(w - 18, center - left)) + "px",
    );
    tip.style.left = left + "px";
    tip.style.top =
      Math.max(edge, Math.min(innerHeight - h - edge, top)) + "px";
    tip.style.transformOrigin =
      center - left + "px " + (above ? "bottom" : "top");
    return above;
  }
  function show() {
    if (
      !current?.isConnected ||
      !current.getClientRects().length ||
      (!byFocus && !current.matches(":hover")) ||
      (document.querySelector("dialog[open]") &&
        !current.closest("dialog[open]"))
    )
      return close();
    const root = current.closest("dialog") || document.body;
    if (tip.parentNode !== root) root.append(tip);
    tip.textContent = current.dataset.settingHelp;
    tip.hidden = false;
    if (popovers) tip.showPopover();
    const above = position();
    if (motionOK()) {
      tip.getAnimations().forEach((a) => a.cancel());
      tip.animate(
        [
          {
            opacity: 0,
            transform: "translateY(" + (above ? 3 : -3) + "px) scale(.985)",
          },
          { opacity: 1, transform: "none" },
        ],
        { duration: 145, easing: "cubic-bezier(.2,.8,.25,1)" },
      );
    }
  }
  const target = (el) => el?.closest?.("[data-setting-help]");
  function queue(el, focus) {
    if (!el || !document.body.matches(pageSelector)) return;
    if (current === el && byFocus === focus) return;
    close();
    current = el;
    byFocus = focus;
    timer = setTimeout(
      show,
      focus ? 145 : performance.now() - lastShown < 400 ? 105 : 390,
    );
  }
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType === "touch" || e.buttons) return;
    const next = target(e.target);
    if (next !== target(e.relatedTarget)) queue(next, false);
  });
  document.addEventListener("pointerout", (e) => {
    if (!byFocus && current && current !== target(e.relatedTarget)) close();
  });
  document.addEventListener("focusin", (e) => {
    if (e.target.matches(":focus-visible")) queue(target(e.target), true);
  });
  document.addEventListener("focusout", () => {
    if (byFocus) close();
  });
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && current) {
        if (!tip.hidden) {
          e.preventDefault();
          e.stopPropagation();
        }
        close();
      } else if (e.key === "Tab" || e.key === "Enter" || e.key === " ") close();
    },
    true,
  );
  document.addEventListener(
    "scroll",
    () => {
      // Auto-scroll may arrive after pointerover or Tab. Wait for the row to settle.
      if (current && tip.hidden) {
        if (!byFocus) {
          clearTimeout(timer);
          timer = setTimeout(show, 390);
        }
        return;
      }
      close();
    },
    true,
  );
  for (const type of [
    "pointerdown",
    "pointercancel",
    "click",
    "close",
    "input",
    "change",
    "visibilitychange",
  ])
    document.addEventListener(type, close, true);
  window.addEventListener("blur", close);
  window.addEventListener("resize", close);
})();
