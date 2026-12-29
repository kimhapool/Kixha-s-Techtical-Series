const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const easeOut = "cubic-bezier(.23,1,.32,1)",
  moveEase = "cubic-bezier(.32,.72,0,1)";
const motionOK = () => pref.motion && !reduced.matches;
const motionSet = new Set();
function play(el, frames, duration = 240, delay = 0, easing = easeOut) {
  if (!el || !motionOK()) return;
  const a = el.animate(frames, { duration, delay, easing, fill: "backwards" });
  motionSet.add(a);
  a.onfinish = a.oncancel = () => motionSet.delete(a);
  return a;
}
function cascade(items, delay = 0, gap = 38, y = 14) {
  Array.from(items).forEach((el, i) =>
    play(
      el,
      [
        { transform: "translate3d(0," + y + "px,0) scale(.975)", opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      285,
      delay + gap * i,
    ),
  );
}
function pop(el, delay = 0) {
  return play(
    el,
    [
      { scale: ".78", opacity: 0.3 },
      { scale: "1.055", opacity: 1, offset: 0.65 },
      { scale: "1", opacity: 1 },
    ],
    280,
    delay,
    moveEase,
  );
}
let splashOpen = false,
  bootTimer,
  opening = false,
  exitTimer;
function closeIntro(immediate = false) {
  const panel = $("#intro");
  if (!panel || !splashOpen) return;
  if (opening && !immediate) return;
  const done = () => {
    clearTimeout(bootTimer);
    clearTimeout(exitTimer);
    panel.remove();
    splashOpen = false;
    opening = false;
    document.body.classList.remove("booting");
    if (!immediate && motionOK()) revealPage("launch");
  };
  if (immediate || !motionOK()) return done();
  opening = true;
  const mark = panel.querySelector(".appMark"),
    label = panel.querySelector(".wordmark");
  label.style.opacity = "0";
  play(
    label,
    [
      { opacity: 1, transform: "none" },
      { opacity: 0, transform: "translateY(-22px) scale(.89)" },
    ],
    225,
  );
  const logo = $("header .logo");
  if (logo) {
    const r = mark.getBoundingClientRect(),
      d = logo.getBoundingClientRect();
    const dx = d.x + d.width / 2 - r.x - r.width / 2,
      dy = d.y + d.height / 2 - r.y - r.height / 2;
    mark.style.opacity = "0";
    play(
      mark,
      [
        { opacity: 1, transform: "none" },
        { opacity: 1, transform: "translateY(8px) scale(1.05)", offset: 0.15 },
        {
          opacity: 1,
          transform:
            "translate(" +
            dx +
            "px," +
            dy +
            "px) scale(" +
            d.width / r.width +
            ")",
        },
      ],
      460,
      60,
      moveEase,
    );
  } else {
    mark.style.opacity = "0";
    play(
      mark,
      [
        { scale: 1, opacity: 1 },
        { scale: 0.1, opacity: 0 },
      ],
      250,
    );
  }
  play(
    panel,
    [{ opacity: 1 }, { opacity: 1, offset: 0.46 }, { opacity: 0 }],
    535,
    0,
    "linear",
  );
  exitTimer = setTimeout(done, 520);
}
function intro() {
  if (!motionOK() || splashOpen) return;
  splashOpen = true;
  document.body.classList.add("booting");
  const panel = document.createElement("div");
  panel.id = "intro";
  panel.setAttribute("aria-hidden", "true");
  panel.innerHTML =
    '<div class="aura"></div><div class="rings"><i></i><i></i><i></i></div><div class="appMark"><span></span><span></span><span></span><span></span></div><div class="wordmark"><b>Kixha’s</b> <b>Techtical</b> <b>Series</b></div>';
  document.body.append(panel);
  const mark = panel.querySelector(".appMark");
  play(
    mark,
    [
      { opacity: 0, transform: "translateY(48px) rotate(-13deg) scale(.38)" },
      {
        opacity: 1,
        transform: "translateY(-6px) rotate(2deg) scale(1.06)",
        offset: 0.64,
      },
      { opacity: 1, transform: "none" },
    ],
    580,
    0,
    moveEase,
  );
  [...mark.children].forEach((el, i) => pop(el, 155 + [0, 1, 3, 2][i] * 65));
  [...panel.querySelectorAll(".wordmark b")].forEach((el, i) =>
    play(
      el,
      [
        { opacity: 0, transform: "translateY(110%)" },
        { opacity: 1, transform: "translateY(-3px)", offset: 0.78 },
        { opacity: 1, transform: "none" },
      ],
      440,
      250 + 70 * i,
      moveEase,
    ),
  );
  panel.querySelectorAll(".rings i").forEach((el, i) =>
    play(
      el,
      [
        { scale: ".2", opacity: 0 },
        { opacity: 0.72, offset: 0.28 },
        { scale: "1.6", opacity: 0 },
      ],
      1180,
      100 + i * 155,
      "ease-out",
    ),
  );
  bootTimer = setTimeout(() => closeIntro(), 1210);
}
function stopMotion() {
  if (motionOK()) return;
  for (const a of motionSet) a.cancel();
  motionSet.clear();
  closeIntro(true);
}
reduced.addEventListener("change", stopMotion);
for (const name of ["pointerdown", "keydown", "wheel"])
  document.addEventListener(
    name,
    () => {
      if (splashOpen) closeIntro(true);
    },
    true,
  );
function animateKeys() {
  if (!motionOK()) return;
  const keys = $$(".key");
  keys.forEach((key, i) => {
    const col = parseInt(key.style.gridColumnStart) || 0,
      row = parseInt(key.style.gridRowStart) || 0;
    play(
      key,
      [
        { opacity: 0.1, translate: "0 7px", scale: ".94" },
        { opacity: 1, translate: "0 -1px", scale: "1", offset: 0.74 },
        { opacity: 1, translate: "0 0", scale: "1" },
      ],
      230,
      Math.round(col * 1.9 + row * 14),
      moveEase,
    );
  });
}
function revealPage(from) {
  if (!motionOK() || splashOpen) return;
  const dest = Sound.tab(page) || PointerUI.tab(page) || page;
  from = Sound.tab(from) || PointerUI.tab(from) || from;
  if (from === dest && dest !== "test") return;
  const dir =
    dest === "manage" || (from === "test" && dest === "tests") ? -1 : 1;
  if (DesktopPanel.onDesktop(from) && DesktopPanel.onDesktop(dest)) {
    play(
      $(".tabFill"),
      [
        { translate: dest === "home" ? "100% 0" : "-100% 0" },
        { translate: "0 0" },
      ],
      270,
      0,
      moveEase,
    );
  }
  if (dest === "inventory") {
    cascade($(".appSheet"), 30, 35, 12);
    return;
  }
  if (dest === "home") {
    cascade($(".usageRow"), 80, 40, 10);
    cascade($$(".info>*"), 25, 46, 16);
    play(
      $(".product"),
      [
        { opacity: 0, translate: "4% 16px", scale: ".92" },
        { opacity: 1, translate: "0 0", scale: "1" },
      ],
      450,
      40,
      moveEase,
    );
    play(
      $(".dock"),
      [
        { opacity: 0, transform: "translateY(24px) scale(.93)" },
        { opacity: 1, transform: "none" },
      ],
      350,
      90,
    );
    cascade($$(".launch"), 140, 45, 20);
    return;
  }
  const tabIndex = (p) =>
    ["manage", "tests", "game"].indexOf(p === "test" ? "tests" : p);
  if (tabIndex(dest) >= 0 && tabIndex(from) >= 0) {
    const delta = tabIndex(dest) - tabIndex(from);
    play(
      $(".tabFill"),
      [
        { translate: -delta * 100 + "% 0", scale: "1 1" },
        { translate: -delta * 32 + "% 0", scale: "1.11 .93", offset: 0.4 },
        { translate: "0 0", scale: "1 1" },
      ],
      285,
      0,
      moveEase,
    );
  } else if (dest !== "test") pop($(".tabs"));
  play(
    $(".title"),
    [
      { translate: dir * 20 + "px 0", opacity: 0 },
      { translate: "0 0", opacity: 1 },
    ],
    245,
  );
  if (dest === "game") return;
  if (dest === "manage") {
    if (page === "aManage")
      cascade(document.querySelectorAll(".soundDeck>*,.mixerRow"), 35, 25);
    else if (page === "mManage")
      cascade($$(".mouseLayout>*,.mouseRows section"), 40, 28);
    else animateKeys();
    cascade($$(".locks button"), 150, 40, 8);
    cascade($$(".grid section"), 100, 32);
  } else if (dest === "tests") {
    cascade($$(".feature"), 20, 45, 22);
    cascade($$(".columns section"), 80, 40, 18);
    $$(".columns").forEach((c) =>
      c
        .querySelectorAll("section")
        .forEach((s, i) =>
          cascade(s.querySelectorAll(".testrow"), 110 + i * 25, 30, 8),
        ),
    );
  } else if (dest === "test") {
    if (current?.diag) animateKeys();
    cascade($$(".metrics>div"), 0, 35, 8);
    if (!["reaction", "aim", "arrows", "memory", "chord"].includes(current?.id))
      cascade($$(".editor,.events,.stage"), 15, 40, 9);
  } else {
    cascade($$(".narrow section"), 15, 45);
    if (dest === "history") cascade($$(".narrow .row").slice(0, 10), 40, 30, 8);
    pop($(".empty>svg"));
  }
}
function modalMotion(dialog) {
  if (!motionOK()) return;
  pop(dialog.querySelector(".result .badge,.credits img"), 65);
  cascade(
    Array.from(
      dialog.querySelectorAll("footer button,.unit,.stack .row"),
    ).slice(0, 8),
    45,
    35,
    7,
  );
}
function releaseKey(key) {
  if (!motionOK()) return;
  play(
    key.querySelector("i"),
    [
      { translate: "0 2px" },
      { translate: "0 -1px", offset: 0.65 },
      { translate: "0 0" },
    ],
    145,
    0,
    moveEase,
  );
}
document.addEventListener("pointerdown", (event) => {
  const b = event.target.closest("button:not(:disabled)");
  if (!b || !motionOK()) return;
  const rect = b.getBoundingClientRect(),
    ring = document.createElement("i");
  ring.className = "water";
  ring.style.left = event.clientX - rect.left + "px";
  ring.style.top = event.clientY - rect.top + "px";
  b.append(ring);
  const a = play(
    ring,
    [
      { opacity: 0.38, scale: ".2" },
      { opacity: 0, scale: "2.5" },
    ],
    300,
  );
  if (a)
    a.finished.then(
      () => ring.remove(),
      () => ring.remove(),
    );
  else ring.remove();
});
let pointerFrame;
document.addEventListener(
  "pointermove",
  (event) => {
    if (
      !motionOK() ||
      splashOpen ||
      event.pointerType !== "mouse" ||
      pointerFrame
    )
      return;
    pointerFrame = requestAnimationFrame(() => {
      pointerFrame = 0;
      if (!motionOK()) return;
      const product = $(".product");
      if (product)
        product.style.translate =
          (event.clientX / innerWidth - 0.5) * 12 +
          "px " +
          (event.clientY / innerHeight - 0.5) * 10 +
          "px";
      const card = event.target.closest(".feature,.launch:enabled");
      if (card && card.isConnected) {
        const r = card.getBoundingClientRect();
        card.style.setProperty(
          "--u",
          ((event.clientX - r.left) / r.width) * 100 + "%",
        );
        card.style.setProperty(
          "--v",
          ((event.clientY - r.top) / r.height) * 100 + "%",
        );
      }
    });
  },
  { passive: true },
);
