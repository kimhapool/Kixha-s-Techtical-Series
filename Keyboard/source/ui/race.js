// Han River sprint. Simulation time is independent of the display refresh rate.
const HanRiver = (() => {
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  let state = null,
    scene,
    frame,
    panel,
    audio = null,
    length = 300,
    sound = true;
  const stamp = (t) =>
    Math.floor(t / 60) +
    ":" +
    String(Math.floor(t % 60)).padStart(2, "0") +
    "." +
    String(Math.floor(t * 100) % 100).padStart(2, "0");
  const title = () => "한강 스프린트 · " + length + " m";
  function best() {
    return records.reduce(
      (v, r) =>
        r.name === title() && Number.isFinite(r.riverTime) && r.riverTime > 0
          ? Math.min(v, r.riverTime)
          : v,
      Infinity,
    );
  }
  const view =
    () => `<div class="riverScene" role="region" aria-label="한강 스프린트">
  <canvas id="river" aria-label="키보드가 직접 노를 젓는 한강 보트 경주"></canvas>
  <div id="raceSurface"></div>
  <div class="raceTools">${ib("race-sound", "소리", "Volume2")}${ib("race-reset", "처음부터", "RotateCcw")}</div>
  </div>`;
  function audioStart() {
    if (!sound) return;
    try {
      if (!audio) {
        const ac = new AudioContext(),
          gain = ac.createGain(),
          buffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const source = ac.createBufferSource(),
          low = ac.createBiquadFilter();
        source.buffer = buffer;
        source.loop = true;
        low.frequency.value = 870;
        gain.gain.value = 0;
        source.connect(low).connect(gain).connect(ac.destination);
        source.start();
        audio = { ac, gain, buffer, low };
      }
      if (audio.ac.state === "suspended") audio.ac.resume().catch(() => {});
    } catch {
      audio = null;
    }
  }
  function cue(freq, duration = 0.14, delay = 0) {
    if (!sound || !audio) return;
    const { ac, buffer } = audio,
      t = ac.currentTime + delay,
      g = ac.createGain();
    const src = freq ? ac.createOscillator() : ac.createBufferSource();
    if (freq) {
      src.frequency.value = freq;
      src.type = "sine";
      src.connect(g);
    } else {
      src.buffer = buffer;
      src.playbackRate.value = 0.7 + Math.random() * 0.3;
      const f = ac.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.setValueAtTime(1180, t);
      f.frequency.exponentialRampToValueAtTime(360, t + duration);
      src.connect(f).connect(g);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(freq ? 0.048 : 0.14, t + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    g.connect(ac.destination);
    src.start(t);
    src.stop(t + duration + 0.01);
  }
  function quiet() {
    if (audio) audio.gain.gain.setTargetAtTime(0, audio.ac.currentTime, 0.04);
  }
  function soundIcon() {
    const b = $('[data-a="race-sound"]');
    b.innerHTML = svg(sound ? "Volume2" : "VolumeX");
    b.title = sound ? "소리 끄기" : "소리 켜기";
    b.setAttribute("aria-label", b.title);
    b.setAttribute("aria-pressed", String(sound));
  }
  function reset() {
    quiet();
    const gates = [];
    for (let d = 35; d < length - 17; d += 45)
      gates.push({
        d,
        x: [0, -3.5, 3.5, 0, 3.5, -3.5, -2, 2][gates.length % 8],
      });
    state = {
      mode: "ready",
      waterTime: 0,
      length,
      gates,
      x: 0,
      dx: 0,
      z: 0,
      velocity: 0,
      peak: 0,
      hits: 0,
      total: 0,
      time: 0,
      boost: 0,
      flash: 0,
      camera: 0,
      roll: 0,
      paddle: 0,
      phase: 0.28,
      strokes: 0,
      lastTap: -10,
      kps: [],
      lastKey: "",
      pressed: new Set(),
      rank: 1,
      rivals: [
        { x: -5.72, z: 0, v: 7.35, phase: 2 },
        { x: 5.72, z: 0, v: 8.75, phase: 4 },
      ],
    };
    for (const b of [state, ...state.rivals]) {
      b.center = b.x;
      b.range = b === state ? 4.26 : 0.21;
      Hull.init(b);
      b.taps = 0;
    }
    state.accum = 0;
    const pb = best();
    panel.parentElement.dataset.course = String(length);
    panel.dataset.mode = "ready";
    panel.innerHTML = `<div class="raceHead"><h1>한강 스프린트</h1><div class="course" role="group" aria-label="경주 거리">
      ${[300, 600, 1000].map((m) => '<button data-a="race-' + m + '" aria-pressed="' + (length === m) + '">' + (m === 1000 ? "1 km" : m + " m") + "</button>").join("")}
    </div>${Number.isFinite(pb) ? '<div class="personal">최고 기록　' + stamp(pb) + "</div>" : ""}</div>
    <div class="raceStart"><div><kbd>F</kbd> <kbd>J</kbd> 번갈아 가속</div><div><kbd>A</kbd><kbd>D</kbd> / <kbd>←</kbd><kbd>→</kbd> 방향</div><div><b class="goldGate">»</b> 게이트 부스트</div><button data-a="race-start">출발 ${svg("Play", 15)}</button></div>`;
    soundIcon();
    scene?.reset();
  }
  function start() {
    if (state.mode !== "ready") return;
    audioStart();
    cue(523, 0.15);
    cue(784, 0.28, 0.11);
    state.mode = "racing";
    panel.dataset.mode = "racing";
    panel.innerHTML = `<div class="raceTop"><div id="raceRank"></div><div class="raceProgress"><div><strong id="raceDistance"></strong><span id="raceTime"></span></div><div class="track"><i></i>${state.gates.map((g) => '<b style="left:' + (100 * g.d) / length + '%"></b>').join("")}</div></div></div>
    <div id="raceFlash"></div>
    <div class="raceSpeed"><strong id="velocity"></strong> km/h <span id="rate"></span></div>
    <div class="raceControls"><div><kbd data-key="KeyF">F</kbd><kbd data-key="KeyJ">J</kbd> 가속</div><div><kbd data-key="KeyA">A</kbd><kbd data-key="KeyD">D</kbd> / <kbd data-key="ArrowLeft">←</kbd><kbd data-key="ArrowRight">→</kbd> 방향</div></div>`;
    $(".raceTools button:last-child").blur();
    hud();
  }
  function hud() {
    const s = state;
    function value(q, v) {
      const el = $(q);
      if (el.textContent !== v) el.textContent = v;
    }
    value("#raceRank", s.rank + "위");
    value("#raceDistance", Math.floor(s.z) + " / " + length + " m");
    value("#raceTime", stamp(s.time));
    value("#velocity", String(Math.round(s.velocity * 3.6)));
    value("#rate", s.kps.length + " KPS");
    $(".track i").style.transform = "scaleX(" + s.z / length + ")";
    const next = s.gates[s.total],
      offset = next ? next.x - s.x : 0;
    const msg =
      s.flash > 0
        ? s.message
        : next && next.d - s.z < 32
          ? (Math.abs(offset) < 1.92
              ? "◆  "
              : "" + (offset > 0 ? "→  " : "←  ")) +
            Math.ceil(next.d - s.z) +
            " m"
          : "";
    value("#raceFlash", msg);
    $("#raceFlash").classList.toggle(
      "bonus",
      s.flash > 0 && s.message === "부스트!",
    );
    panel.classList.toggle("boosting", s.boost > 0);
  }
  function finish(s) {
    s.mode = "done";
    quiet();
    const old = best(),
      newBest = pref.history && s.time < old;
    const score =
      stamp(s.time) +
      " · " +
      s.rank +
      "위 · 게이트 " +
      s.hits +
      "/" +
      s.gates.length;
    if (pref.history) {
      records.unshift({
        name: title(),
        score,
        riverTime: s.time,
        date: new Date().toLocaleString("ko-KR"),
      });
      records = records.slice(0, 250);
      write("history", records);
    }
    [523, 659, 784, 1047].forEach((freq, i) => cue(freq, 0.42, i * 0.105));
    panel.dataset.mode = "done";
    panel.innerHTML = `<section class="podium" aria-live="polite"><div>한강 스프린트　${length} m</div>
    <h1>${s.rank}위 <span>${stamp(s.time)}</span></h1>
    ${newBest ? "<b>개인 최고 기록</b>" : Number.isFinite(old) ? "<b>최고 기록　" + stamp(old) + "</b>" : ""}
    <dl><div><dt>게이트</dt><dd>${s.hits} / ${s.gates.length}</dd></div><div><dt>최고 속도</dt><dd>${(s.peak * 3.6).toFixed(1)} km/h</dd></div><div><dt>평균 KPS</dt><dd>${(s.strokes / s.time).toFixed(2)}</dd></div></dl>
    <footer>${btn("race-reset", "거리 선택")}${btn("race-again", "다시 경주", "RotateCcw", "primary")}</footer></section>`;
    if (motionOK()) pop($(".podium"));
  }
  function action(a) {
    if (!state) return;
    if (a === "sound") {
      sound = !sound;
      write("riverSound", sound);
      soundIcon();
      if (sound) {
        audioStart();
        cue(660);
      } else quiet();
    } else if (a === "start") start();
    else if (a === "again") {
      reset();
      start();
    } else if (a === "reset") reset();
    else if ([300, 600, 1000].includes(+a)) {
      length = +a;
      reset();
    }
  }
  function handle(e) {
    const s = state,
      k = e.code;
    if (!s) return;
    if (e.type === "keyup") {
      s.pressed.delete(k);
      panel
        .querySelector('[data-key="' + CSS.escape(k) + '"]')
        ?.classList.remove("lit");
      return;
    }
    if (
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      s.mode === "done" ||
      $("dialog").open
    )
      return;
    if (k === "Space" && e.target.tagName === "BUTTON") return;
    const steer = ["ArrowLeft", "ArrowRight", "KeyA", "KeyD"].includes(k);
    if (!steer && !/^(Key[A-Z]|Digit[0-9]|Space)$/.test(k)) return;
    e.preventDefault();
    if (e.repeat || s.pressed.has(k)) return;
    if (s.mode === "ready") {
      if (steer) return;
      start();
    }
    s.pressed.add(k);
    panel.querySelector('[data-key="' + k + '"]')?.classList.add("lit");
    if (steer) return;
    const alternating = k !== s.lastKey;
    const side = k === "KeyF" ? -1 : k === "KeyJ" ? 1 : s.strokes % 2 ? 1 : -1;
    Hull.tap(s, side, alternating ? 1 : 0.76);
    s.strokes++;
    s.kps.push(s.time);
    s.lastKey = k;
    s.lastTap = s.time;
    if (s.strokes % 2 === 1) cue(0, 0.19);
  }
  function release() {
    if (!state) return;
    state.pressed.clear();
    panel.querySelectorAll(".lit").forEach((k) => k.classList.remove("lit"));
    quiet();
  }
  function step(s, dt) {
    const direction =
      Number(s.pressed.has("ArrowRight") || s.pressed.has("KeyD")) -
      Number(s.pressed.has("ArrowLeft") || s.pressed.has("KeyA"));
    const prev = s.z;
    s.waterTime += dt;
    Hull.advance(s, dt, s.waterTime, direction, motionOK() ? 1 : 0);
    s.camera += (s.x * 0.71 - s.camera) * (1 - Math.exp(-dt * 5));
    s.flash = Math.max(0, s.flash - dt);
    s.peak = Math.max(s.peak, s.velocity);
    s.phase += dt * s.velocity;
    for (const o of s.oars) {
      if (o.wet && !o.entered) scene.stroke(s, o);
      o.entered = o.wet;
    }
    if (s.z > length) {
      dt *= (length - prev) / (s.z - prev);
      s.z = length;
    }
    s.time += dt;
    while (s.kps.length && s.kps[0] <= s.time - 1) s.kps.shift();
    for (const [i, r] of s.rivals.entries()) {
      if (s.time >= r.taps / (i ? 6.6 : 4.85)) {
        Hull.tap(
          r,
          r.taps % 2 ? 1 : -1,
          0.93 + 0.11 * Math.sin(s.time * 2 + i),
        );
        r.taps++;
      }
      Hull.advance(r, dt, s.waterTime, 0, motionOK() ? 1 : 0);
      r.phase += dt * r.velocity;
      Hull.bump(s, r);
    }
    s.rank = 1 + s.rivals.filter((r) => r.z > s.z).length;
    let gate = s.gates[s.total];
    if (gate && s.z >= gate.d) {
      const hit = Math.abs(s.x - gate.x) <= 1.92;
      $(".track").children[s.total + 1].className = hit ? "hit" : "miss";
      s.total++;
      s.flash = 0.82;
      s.message = hit ? "부스트!" : "게이트 놓침";
      if (hit) {
        s.hits++;
        s.boost = 1.26;

        cue(880);
        cue(1319, 0.32, 0.08);
      }
    }
    if (s.z >= length) finish(s);
  }
  function enter() {
    sound = read("riverSound", true);
    panel = $("#raceSurface");
    scene = createRaceScene($("#river"));
    reset();
    if (motionOK()) cascade([$(".raceHead"), $(".raceStart")], 0, 72);
    window.addEventListener("keydown", handle);
    window.addEventListener("keyup", handle);
    window.addEventListener("blur", release);
    let last = performance.now(),
      nextHud = 0;
    function loop(now) {
      if (!state) return;
      frame = requestAnimationFrame(loop);
      const s = state;
      if (document.hidden) {
        last = now;
        quiet();
        return;
      }
      if (
        now - last <
        1000 / (s.mode === "racing" ? 120 : motionOK() ? 30 : 10) - 0.6
      )
        return;
      let dt = Math.min(0.15, (now - last) / 1000);
      last = now;
      if (s.mode === "racing") {
        s.accum += dt;
        while (s.accum >= 1 / 120 && s.mode === "racing") {
          step(s, 1 / 120);
          s.accum -= 1 / 120;
        }
        if (now > nextHud && s.mode === "racing") {
          nextHud = now + 32;
          hud();
          if (audio && sound) {
            audio.gain.gain.setTargetAtTime(
              Math.min(0.12, 0.004 + s.velocity * 0.0026),
              audio.ac.currentTime,
              0.1,
            );
            audio.low.frequency.setTargetAtTime(
              480 + s.velocity * 96,
              audio.ac.currentTime,
              0.09,
            );
          }
        }
      }
      if (s.mode === "ready" && motionOK()) {
        s.accum += dt;
        while (s.accum >= 1 / 120) {
          s.waterTime += 1 / 120;
          for (const b of [s, ...s.rivals])
            Hull.advance(b, 1 / 120, s.waterTime, 0);
          s.accum -= 1 / 120;
        }
      }
      scene.draw(s, dt, motionOK());
    }
    scene.draw(state, 0, motionOK());
    frame = requestAnimationFrame(loop);
  }
  function leave() {
    cancelAnimationFrame(frame);
    window.removeEventListener("keydown", handle);
    window.removeEventListener("keyup", handle);
    window.removeEventListener("blur", release);
    if (audio) audio.ac.close().catch(() => {});
    scene?.dispose?.();
    scene = panel = state = audio = null;
  }
  return { view, enter, leave, action };
})();
