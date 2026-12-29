const DisplayTests = (() => {
  const tests = [
    [
      "불량 픽셀",
      "ScanLine",
      "화면을 눌러 색을 바꾸면서 켜지지 않거나 색이 남는 픽셀을 확인하세요.",
    ],
    [
      "프레임 간격",
      "Activity",
      "이 앱의 화면 갱신 간격입니다. 높은 막대는 오래 걸린 프레임입니다.",
    ],
    [
      "WebGL 렌더링",
      "Layers",
      "같은 해상도에서 셰이더가 그리는 초당 프레임 수를 비교하세요.",
    ],
    ["검은색 균일도", "Moon", "어두운 곳에서 모서리의 빛샘을 살펴보세요."],
    ["흰색 균일도", "Sun", "화면 일부가 누렇거나 어두워 보이는지 확인하세요."],
    ["회색 균일도", "Square", "부분 얼룩과 줄무늬를 확인하세요."],
    [
      "암부 구분",
      "Eye",
      "검정 배경에서 밝기가 다른 1~24단계 사각형을 구분해 보세요.",
    ],
    ["명부 구분", "Lightbulb", "흰 배경에서 254~231단계 사각형을 확인하세요."],
    [
      "명암 계단",
      "Layers",
      "검정부터 흰색까지 인접한 두 단계가 구별되는지 확인하세요.",
    ],
    [
      "감마 비교",
      "Gauge",
      "거리를 두고 위쪽 줄무늬와 밝기가 가장 비슷한 아래 영역을 찾으세요.",
    ],
    [
      "로컬 디밍",
      "Focus",
      "움직이는 흰 사각형 주변으로 번지는 빛을 살펴보세요.",
    ],
    [
      "회색 그라데이션",
      "ArrowLeftRight",
      "검정과 흰색 사이에 띠가 보이는지 확인하세요.",
    ],
    [
      "RGB 그라데이션",
      "Palette",
      "빨강, 초록, 파랑의 밝기 변화가 부드러운지 확인하세요.",
    ],
    [
      "색상환",
      "Palette",
      "같은 반지름에서 색이 연속적으로 달라지는지 확인하세요.",
    ],
    ["색 포화도", "Sun", "같은 색상 안에서 채도의 차이를 비교하세요."],
    [
      "컬러 바",
      "ChartNoAxesColumn",
      "기본색과 보색, 경계의 번짐을 확인하세요.",
    ],
    [
      "색차 서브샘플링",
      "Type",
      "빨강과 파랑의 작은 글자 및 가는 선이 번지는지 보세요.",
    ],
    ["색상 패치", "Grid3x3", "sRGB 기준색을 다른 화면과 나란히 비교하세요."],
    ["색 농도", "Eye", "채널별 상위 16단계에서 색이 뭉치는지 살펴보세요."],
    [
      "1픽셀 격자",
      "Grid3x3",
      "교차하는 물리 픽셀이 고르게 보이는지 확인하세요.",
    ],
    ["세로선 선명도", "AlignLeft", "1~4픽셀 너비 줄무늬의 경계를 확인하세요."],
    [
      "화면 비율",
      "Target",
      "원이 타원으로 보이거나 격자가 찌그러지는지 확인하세요.",
    ],
    [
      "가장자리 잘림",
      "Maximize2",
      "전체 화면에서 네 변의 색 테두리를 확인하세요.",
    ],
    [
      "문자 가독성",
      "Type",
      "크기별로 한글, 영문과 숫자가 구별되는지 확인하세요.",
    ],
    [
      "잔상 추적",
      "MoveHorizontal",
      "이동하는 원을 눈으로 따라가며 배경별 잔상을 비교하세요.",
    ],
    [
      "스크롤 선명도",
      "ArrowDownUp",
      "움직이는 글자를 따라가며 가독성을 확인하세요.",
    ],
    [
      "프레임 건너뜀",
      "Clock3",
      "긴 노출로 촬영해 연속된 칸 사이에 빈칸이 있는지 확인하세요.",
    ],
  ];
  let n,
    canvas,
    ctx,
    gl,
    frame,
    index,
    then,
    history,
    seconds,
    speed,
    paused,
    result,
    ro,
    drawGL,
    fail;
  function library() {
    const cards = tests.map(
      ([name, icon], i) =>
        '<button data-a="g-open-' +
        i +
        '" class="' +
        (i < 3 ? "feature mFeature" : "testrow") +
        '">' +
        svg(icon, i < 3 ? 28 : 18) +
        "<span>" +
        name +
        "</span>" +
        svg("ChevronRight", 17) +
        "</button>",
    );
    return (
      '<div class="wrap library audioLibrary gxLib"><div class="between title"><h1>그래픽 테스트</h1><input type="search" id="gxFind" aria-label="테스트 검색" placeholder="검색"></div><div class="features">' +
      cards.slice(0, 3).join("") +
      '</div><div class="columns">' +
      ["밝기와 균일도", "색상", "선명도와 움직임"]
        .map(
          (s, i) =>
            "<section><h3>" +
            s +
            "</h3>" +
            cards.slice(3 + i * 8, 11 + i * 8).join("") +
            "</section>",
        )
        .join("") +
      '</div><div class="empty" hidden id="gxEmpty">검색 결과 없음</div></div>'
    );
  }
  const measured = (i) => i === 1 || i === 2,
    moving = (i) => measured(i) || i === 10 || i >= 24;
  function view(i) {
    return (
      '<div class="wrap gxTest"><div class="between title"><div class="bar">' +
      ib("gTests", "테스트 목록", "ChevronLeft") +
      "<h1>" +
      tests[i][0] +
      '</h1></div><div class="bar">' +
      ib("g-reset", "처음부터", "RotateCcw") +
      (pref.history ? btn("g-log", "기록 저장", "Save") : "") +
      btn("g-full", "전체 화면", "Maximize2") +
      '</div></div><div class="gxSurface"><canvas aria-label="' +
      tests[i][0] +
      '" tabindex="0"></canvas></div><div class="between gxFoot"><div class="bar">' +
      ib("g-prev", "이전 테스트", "ChevronLeft") +
      ib("g-next", "다음 테스트", "ChevronRight") +
      '<b id="gxStatus"></b></div><div class="bar">' +
      (i === 0
        ? btn("g-cycle", "다음 색", "Palette")
        : i === 2
          ? select("gxLoad", { 1: "표준", 3: "정밀", 6: "최고" }, "1")
          : [10, 24, 25].includes(i)
            ? select(
                "gxSpeed",
                { 480: "480 px/s", 960: "960 px/s", 1440: "1440 px/s" },
                "960",
              )
            : "") +
      (moving(i) ? ib("g-pause", "일시 정지", "Pause") : "") +
      "</div></div><p>" +
      tests[i][2] +
      "</p></div>"
    );
  }
  function setupGL() {
    gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
    if (!gl) throw Error();
    const program = gl.createProgram();
    function shader(type, source) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, "#version 300 es\n" + source);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error();
      gl.attachShader(program, sh);
      gl.deleteShader(sh);
    }
    shader(
      gl.VERTEX_SHADER,
      "void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}",
    );
    shader(
      gl.FRAGMENT_SHADER,
      `precision highp float;
 uniform vec2 size; uniform float t; uniform int depth;out vec4 outColor;
 void main(){
 vec2 q=(2.*gl_FragCoord.xy-size)/size.y;
 vec3 sum=vec3(.012,.017,.055);
 float v=t*.22;
 for(int i=0;i<6;i++){
 if(i>=depth)break;
 vec2 p=q;float f=float(i);
 for(int j=0;j<10;j++){
 float a=.6+v+float(j)*.34+f*.08;
 p=mat2(cos(a),-sin(a),sin(a),cos(a))*abs(p)-vec2(.42,.16);
 float d=abs(length(p)-(.21+.06*cos(v+float(j))));
 sum+=(.5+.5*cos(vec3(4.,2.,1.)+float(j)*.64+length(q)+f))*.009/(d+.002);
 }}
 outColor=vec4(1.-exp(-sum),1.);}`,
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error();
    gl.useProgram(program);
    const loc = (k) => gl.getUniformLocation(program, k),
      u = loc("size"),
      t = loc("t"),
      d = loc("depth");
    drawGL = (w, h) => {
      gl.viewport(0, 0, w, h);
      gl.uniform2f(u, w, h);
      gl.uniform1f(t, seconds);
      gl.uniform1i(d, +$("#gxLoad").value);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }
  const labels = ["빨강", "초록", "파랑", "흰색", "검정", "회색"],
    colors = ["#f00", "#0f0", "#00f", "#fff", "#000", "#808080"];
  function draw() {
    if (fail || !canvas) return;
    const w = canvas.width,
      h = canvas.height,
      c = ctx;
    if (n === 2) return drawGL(w, h);
    const box = (color, x = 0, y = 0, a = w, b = h) => {
      c.fillStyle = color;
      c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(a), Math.ceil(b));
    };
    const print = (str, x, y, color = "#fff", size = 24) => {
      c.fillStyle = color;
      c.font = size + "px P, sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(str, x, y);
    };
    const circle = (x, y, r, color) => {
      c.beginPath();
      c.arc(x, y, r, 0, 2 * Math.PI);
      c.fillStyle = color;
      c.fill();
    };
    const gray = (v) => "rgb(" + [v, v, v] + ")";
    const cells = (a, b, fn) => {
      for (let j = 0; j < a * b; j++)
        fn(j, ((j % a) * w) / a, (Math.floor(j / a) * h) / b, w / a, h / b);
    };
    const shift = seconds * speed;
    box("#000");
    switch (n) {
      case 0:
        box(colors[index]);
        break;
      case 1:
        box("#0b1425");
        for (let j = 1; j <= 5; j++) {
          box("#263247", 0, h - (h * j) / 6, w, 1);
          print(j * 5 + " ms", 60, h - (h * j) / 6 - 19, "#92b6eb", 19);
        }
        history.forEach((v, i) =>
          box(
            v > 17 ? "#ff9872" : "#6fd9ff",
            w - ((history.length - i) * (w - 120)) / 240,
            h - (v * h) / 30,
            Math.max(1, (w - 120) / 240 - 1),
            h,
          ),
        );
        break;
      case 3:
        break;
      case 4:
        box("white");
        break;
      case 5:
        box(gray(128));
        break;
      case 6:
      case 7:
        box(n === 6 ? "black" : "white");
        cells(6, 4, (j, x, y, a, b) =>
          box(
            gray(n === 6 ? j + 1 : 254 - j),
            x + a * 0.09,
            y + b * 0.09,
            a * 0.82,
            b * 0.82,
          ),
        );
        break;
      case 8:
        cells(32, 1, (j, x, y, a, b) =>
          box(gray(Math.round((j * 255) / 31)), x, y, a, b),
        );
        break;
      case 9:
        for (let y = 0; y < h / 2; y += 2) box("#fff", 0, y, w, 1);
        cells(7, 1, (j, x, y, a, b) => {
          const g = 1.6 + j * 0.2;
          box(gray(Math.round(255 * 0.5 ** (1 / g))), x, b / 2, a, b / 2);
          print(g.toFixed(1), x + a / 2, 0.85 * b, "black");
        });
        break;
      case 10:
        box(
          "white",
          (shift % (w + h * 0.1)) - h * 0.1,
          h * 0.45,
          h * 0.1,
          h * 0.1,
        );
        break;
      case 11:
      case 12:
        cells(1, n === 11 ? 1 : 3, (j, x, y, a, b) => {
          const gradient = c.createLinearGradient(0, 0, w, 0);
          gradient.addColorStop(0, "#000");
          gradient.addColorStop(1, n === 11 ? "#fff" : colors[j]);
          box(gradient, x, y, a, b);
        });
        break;
      case 13: {
        const r = Math.min(w, h) * 0.46;
        const wheel = c.createConicGradient(0, w / 2, h / 2);
        for (let j = 0; j <= 12; j++)
          wheel.addColorStop(j / 12, "hsl(" + j * 30 + " 100% 50%)");
        circle(w / 2, h / 2, r, wheel);
        const white = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, r);
        white.addColorStop(0, "#fff");
        white.addColorStop(1, "#fff0");
        circle(w / 2, h / 2, r, white);
        break;
      }
      case 14:
        cells(11, 6, (j, x, y, a, b) =>
          box(
            "hsl(" + Math.floor(j / 11) * 60 + " " + (j % 11) * 10 + "% 50%)",
            x,
            y,
            a,
            b,
          ),
        );
        break;
      case 15:
        cells(8, 1, (j, x, y, a, b) =>
          box(
            ["#fff", "#ff0", "#0ff", "#0f0", "#f0f", "#f00", "#00f", "#000"][j],
            x,
            y,
            a,
            b,
          ),
        );
        break;
      case 16:
        box("#808080");
        for (let y = 16; y < h * 0.75; y += 22)
          print(
            "RGB 4:4:4   가독성 테스트   Quick brown fox   ABCDEFG 1234567890",
            w / 2,
            y,
            y % 44 === 16 ? "#f00" : "#00f",
            16,
          );
        for (let x = 0; x < w; x++)
          box(x % 2 ? "#f00" : "#00f", x, h * 0.78, 1, h);
        break;
      case 17:
        cells(6, 4, (j, x, y, a, b) =>
          box(
            "#" +
              [
                "735244",
                "c29682",
                "627a9d",
                "576c43",
                "8580b1",
                "67bdaa",
                "d67e2c",
                "505ba6",
                "c15a63",
                "5e3c6c",
                "9dbc40",
                "e0a32e",
                "383d96",
                "469449",
                "af363c",
                "e7c71f",
                "bb5695",
                "0885a1",
                "f3f3f2",
                "c8c8c8",
                "a0a0a0",
                "7a7a79",
                "555555",
                "343434",
              ][j],
            x,
            y,
            a,
            b,
          ),
        );
        break;
      case 18:
        cells(16, 3, (j, x, y, a, b) => {
          let rgb = [0, 0, 0];
          rgb[Math.floor(j / 16)] = 240 + (j % 16);
          box("rgb(" + rgb + ")", x, y, a, b);
        });
        break;
      case 19: {
        const tile = document.createElement("canvas");
        tile.width = tile.height = 2;
        const t = tile.getContext("2d");
        t.fillStyle = "white";
        t.fillRect(0, 0, 1, 1);
        t.fillRect(1, 1, 1, 1);
        box(c.createPattern(tile, "repeat"));
        break;
      }
      case 20:
        for (let j = 1; j <= 4; j++)
          for (let x = 0; x < w; x += j * 2)
            box("white", x, ((j - 1) * h) / 4, j, h / 4);
        break;
      case 21:
        for (let j = -20; j <= 20; j++) {
          box("#777", w / 2 + (j * h) / 8, 0, 1, h);
          box("#777", 0, h / 2 + (j * h) / 8, w, 1);
        }
        c.lineWidth = 3;
        c.strokeStyle = "white";
        c.beginPath();
        c.arc(w / 2, h / 2, h * 0.45, 0, Math.PI * 2);
        c.stroke();
        break;
      case 22:
        for (let j = 0; j < 7; j++) {
          let m = j * 6;
          box(
            ["#fff", "#f00", "#0f0", "#00f", "#ff0", "#fff", "#111"][j],
            m,
            m,
            w - m * 2,
            h - m * 2,
          );
        }
        break;
      case 23:
      case 25:
        box("#fff");
        for (let j = 0; j < 10; j++)
          print(
            "한글의 형태  그래픽  0OIl1  Fg08  123456789",
            w / 2,
            (((j + 0.5) * h) / 10 + (n === 25 ? shift : 0)) % h,
            "#000",
            n === 25 ? 26 : 10 + j * 3,
          );
        break;
      case 24:
        cells(1, 3, (j, x, y, a, b) => {
          box(gray(j * 125), x, y, a, b);
          const px = (shift % (w + 100)) - 50;
          circle(px, y + b / 2, b * 0.28, "#3380ff");
          circle(px, y + b / 2, b * 0.15, "#fff");
          box("#000", px - 2, y + b * 0.26, 4, b * 0.48);
        });
        break;
      case 26:
        cells(16, 6, (j, x, y, a, b) =>
          box(
            j === index % 96 ? "white" : "#141414",
            x + 2,
            y + 2,
            a - 4,
            b - 4,
          ),
        );
        break;
    }
  }
  function status() {
    $("#gxStatus").textContent = fail
      ? "WebGL 2 사용 불가"
      : n === 0
        ? labels[index]
        : measured(n)
          ? result || "측정 중…"
          : canvas.width + " × " + canvas.height;
  }
  function loop(now) {
    if (!canvas) return;
    if (!paused) {
      const elapsed = now - then;
      then = now;
      if (elapsed > 0 && elapsed < 1000 && !document.hidden) {
        history.push(elapsed);
        if (history.length > 240) history.shift();
        seconds += elapsed / 1000;
        if (n === 26) index++;
        if (
          measured(n) &&
          history.length >= 12 &&
          Math.floor(seconds * 4) !== Math.floor((seconds - elapsed / 1000) * 4)
        ) {
          const mean = history.reduce((a, b) => a + b, 0) / history.length;
          result =
            (1000 / mean).toFixed(1) + " FPS · " + mean.toFixed(2) + " ms";
          status();
        }
      }
      draw();
    }
    frame = requestAnimationFrame(loop);
  }
  function reset() {
    index = seconds = 0;
    history = [];
    then = performance.now();
    result = "";
    status();
    draw();
  }
  function key(e) {
    if ($("dialog").open || e.target.matches("select,input,button")) return;
    if (e.code === "Escape" && document.fullscreenElement)
      document.exitFullscreen().catch(() => {});
    if (
      e.code === "Space" ||
      e.code === "ArrowRight" ||
      e.code === "ArrowLeft"
    ) {
      e.preventDefault();
      if (n === 0) action(e.code === "ArrowLeft" ? "back" : "cycle");
      else if (moving(n)) action("pause");
    }
  }
  function enter(i) {
    if ($("#gxFind")) {
      $("#gxFind").oninput = (e) => {
        const q = e.target.value.replaceAll(" ", "").toLowerCase();
        for (const el of $$(".gxLib button"))
          el.hidden = !el.textContent
            .toLowerCase()
            .replaceAll(" ", "")
            .includes(q);
        for (const el of $$(".gxLib section,.gxLib .features,.gxLib .columns"))
          el.hidden = !el.querySelector("button:not([hidden])");
        $("#gxEmpty").hidden = !!$(".gxLib button:not([hidden])");
      };
      return;
    }
    n = i;
    canvas = $(".gxTest canvas");
    speed = 960;
    paused = fail = false;
    if (i === 2) {
      try {
        setupGL();
      } catch {
        fail = true;
      }
    } else ctx = canvas.getContext("2d", { alpha: false });
    canvas.onclick = () =>
      action(n === 0 ? "cycle" : moving(n) ? "pause" : "full");
    for (const el of $$(".gxFoot select"))
      el.onchange = () => {
        speed = +el.value;
        reset();
      };
    document.addEventListener("keydown", key);
    ro = new ResizeObserver(([entry]) => {
      if (!canvas) return;
      const pixels = entry.devicePixelContentBoxSize?.[0];
      canvas.width =
        pixels?.inlineSize ||
        Math.round(entry.contentRect.width * devicePixelRatio);
      canvas.height =
        pixels?.blockSize ||
        Math.round(entry.contentRect.height * devicePixelRatio);
      reset();
    });
    ro.observe(canvas, { box: "device-pixel-content-box" });
    reset();
    if (moving(n) && !fail) frame = requestAnimationFrame(loop);
  }
  function action(a) {
    if (a === "prev" || a === "next")
      return nav("gTest", (n + (a === "next" ? 1 : 26)) % 27);
    if (a === "reset") return reset();
    if (a === "full")
      return (
        document.fullscreenElement
          ? document.exitFullscreen()
          : canvas.parentElement.requestFullscreen()
      ).catch(() => toast("전체 화면을 열 수 없습니다."));
    if (a === "cycle" || a === "back") {
      index = (index + (a === "cycle" ? 1 : 5)) % 6;
      status();
      draw();
    }
    if (a === "pause") {
      paused = !paused;
      then = performance.now();
      const b = $('[data-a="g-pause"]');
      b.innerHTML = svg(paused ? "Play" : "Pause");
      b.title = paused ? "계속" : "일시 정지";
      b.setAttribute("aria-label", b.title);
    }
    if (a === "log") {
      if (measured(n) && !result) return toast("측정값이 없습니다.");
      const size = canvas.width + " × " + canvas.height;
      if (measured(n))
        return Graphics.record(
          tests[n][0],
          result +
            " · " +
            size +
            (n === 2 ? " · " + $("#gxLoad").selectedOptions[0].text : ""),
        );
      modal(
        "검사 결과",
        field(
          "직접 확인한 결과",
          select(
            "gxVerdict",
            { 0: "이상 없음", 1: "이상 발견", 2: "판단 보류" },
            "2",
          ),
        ),
        "저장",
        () =>
          Graphics.record(
            tests[n][0],
            $("#gxVerdict").selectedOptions[0].text + " · " + size,
          ),
      );
    }
  }
  function surface({ width, height }) {
    if (!canvas) return;
    // At 150% scale Chromium rounds the full-screen viewport to whole CSS pixels.
    // Match the monitor in physical pixels and keep the spare fraction outside the canvas.
    canvas.style.width = width ? width / devicePixelRatio + "px" : "";
    canvas.style.height = height ? height / devicePixelRatio + "px" : "";
    if (width && height) {
      canvas.width = width;
      canvas.height = height;
      reset();
    }
  }
  function leave() {
    cancelAnimationFrame(frame);
    ro?.disconnect();
    document.removeEventListener("keydown", key);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    ctx = canvas = gl = drawGL = null;
  }
  return { view, enter, action, leave, library, surface };
})();
