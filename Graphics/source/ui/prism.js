const Prism = (() => {
  const T = THREE,
    H = 0.43;
  let stage,
    scene,
    renderer,
    camera,
    ro,
    loop,
    world,
    glints,
    field,
    phase,
    blocks,
    falling,
    active,
    score,
    best,
    combo,
    pos,
    axis,
    clock,
    last,
    level,
    sound,
    volume,
    halo,
    paused,
    particles,
    dir,
    endDelay,
    flash,
    portable,
    fail,
    stars;
  function view() {
    return (
      '<div class="prism"><div class="prismSky"></div><canvas tabindex="0" aria-label="프리즘 스택"></canvas><div class="prismTop"><b>프리즘 스택</b><div class="bar">' +
      svg("Volume2", 17) +
      '<input aria-label="게임 소리" type="range" min="0" max="100" id="prismVol" value="' +
      Number(read("prismVolume", 50)) +
      '">' +
      ib("g-hold", "일시 정지", "Pause") +
      '</div></div><div class="prismPoints"><strong>0</strong><span>최고 ' +
      Number(read("prismBest", 0)) +
      '</span><i></i></div><div class="prismIntro"><h1>프리즘 스택</h1><p>블록이 겹칠 때 클릭하거나 스페이스바를 누르세요.</p>' +
      btn("g-start", "시작", "Play", "primary") +
      "</div></div>"
    );
  }
  function tone(won) {
    if (!sound || !volume || sound.state !== "running") return;
    const t = sound.currentTime,
      base = won
        ? 261.63 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][score % 8] / 12)
        : 146.8;
    for (const [i, k] of [1, 1.5, 2.003].entries()) {
      const o = sound.createOscillator(),
        gain = sound.createGain();
      o.frequency.setValueAtTime(base * k, t);
      if (!won)
        o.frequency.exponentialRampToValueAtTime(base * k * 0.48, t + 0.45);
      gain.gain.setValueAtTime(0.00001, t);
      gain.gain.exponentialRampToValueAtTime(
        (volume * 0.13) / (i + 1),
        t + 0.012,
      );
      gain.gain.exponentialRampToValueAtTime(0.00001, t + 0.62 - i * 0.08);
      o.connect(gain).connect(sound.destination);
      o.start(t);
      o.stop(t + 0.7);
    }
  }
  const vertex = `varying vec3 vN;varying vec3 vP;
void main(){vP=position;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const fragment = `varying vec3 vN;varying vec3 vP;
uniform vec3 tint; uniform float t; uniform vec3 dim; uniform float lit;
void main(){
vec3 p=vP/dim;vec3 n=normalize(vN);
vec3 q=abs(p);float fres=pow(1.-abs(n.z),2.);
float side=.6+.32*n.x+.05*sin(t*.4+vP.x*.6);
vec3 c=tint*(side+.4*p.y+.38*dot(p,vec3(.2,1.,-.3)));
float top=step(.48,p.y);
float rim=smoothstep(.46,.495,max(q.x,q.z));
float stripe=pow(max(0.,cos(2.*(vP.x-vP.z)+t*.38)),14.);
vec3 sky=mix(tint*1.25,vec3(.21,.64,.96),clamp(.42+p.z*.8-p.x*.6,0.,1.));
c=mix(c,sky*(1.+.28*stripe)+.13*rim,top);
c+=vec3(.2,.55,1.)*.25*pow(abs(sin(p.y*9.+1.)),9.)*(1.-top);
c+=.32*vec3(.35,.68,1.)*(1.-smoothstep(.0,.09,abs(p.y+.37)));
c+=pow(max(0.,dot(n,normalize(vec3(-.3,.78,.53)))),24.)*vec3(.18,.22,.27);
c+=fres*vec3(.35,.55,.78)+lit*(.23+.42*rim);
c+=.026*stripe;
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`;
  function color(i) {
    return new T.Color().setHSL((0.52 - i * 0.031 + 10000) % 1, 0.9, 0.43);
  }
  function prism(x, z, w, d, height, i, moving = false) {
    const geo = new T.RoundedBoxGeometry(
      w,
      H,
      d,
      2,
      Math.min(0.045, w * 0.15, d * 0.15),
    );
    const uniforms = {
      t: { value: clock },
      dim: { value: new T.Vector3(w, H, d) },
      tint: { value: color(i) },
      lit: { value: moving ? 0.085 : 0 },
    };
    const mesh = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms,
      }),
    );
    mesh.position.set(x, height, z);
    world.add(mesh);
    return { x, z, w, d, height, i, mesh, uniforms };
  }
  function remove(obj) {
    world.remove(obj.mesh);
    obj.mesh.geometry.dispose();
    obj.mesh.material.dispose();
  }
  function begin() {
    blocks?.forEach(remove);
    falling?.forEach(remove);
    if (active) remove(active);
    active = null;
    blocks = [];
    falling = [];
    score = combo = level = flash = 0;
    phase = "play";
    paused = false;
    for (let i = -15; i <= 0; i++) blocks.push(prism(0, 0, 4.4, 4.4, i * H, i));
    spawn();
    update();
  }
  function spawn() {
    const prev = blocks.at(-1);
    axis = score % 2 ? "z" : "x";
    pos = score % 4 < 2 ? -5.3 : 5.3;
    dir = -Math.sign(pos);
    active = prism(
      prev.x,
      prev.z,
      prev.w,
      prev.d,
      prev.height + H,
      score + 1,
      true,
    );
    active.mesh.position[axis] += pos;
    active.mesh.userData.travel = pos;
  }
  function drop(block, s) {
    block.v = 0;
    block.axis = axis;
    block.side = s;
    falling.push(block);
  }
  function place() {
    if (paused || phase !== "play" || !active) return;
    const a = active,
      k = axis === "x" ? "w" : "d",
      s = Math.sign(pos);
    active = null;
    const perfect = Math.abs(pos) < 0.115;
    if (perfect) pos = 0;
    const overlap = a[k] - Math.abs(pos);
    if (overlap <= 0.025) {
      drop(a, s);
      phase = "end";
      endDelay = motionOK() ? 0.5 : 0;
      tone(false);
      return;
    }
    if (pos) {
      const piece = { ...a };
      piece[k] = Math.abs(pos);
      piece[axis] = a[axis] + (s * (a[k] + Math.abs(pos))) / 2;
      drop(prism(piece.x, piece.z, piece.w, piece.d, a.height, a.i), s);
    }
    remove(a);
    a[k] = overlap;
    a[axis] += pos / 2;
    blocks.push(prism(a.x, a.z, a.w, a.d, a.height, a.i));
    if (blocks.length > 29) remove(blocks.shift());
    score++;
    combo = perfect ? combo + 1 : 0;
    if (score > best) {
      best = score;
      write("prismBest", best);
    }
    flash = perfect ? 1 : 0.36;
    const arr = glints.geometry.attributes.position;
    for (let i = 0; i < arr.count; i++) {
      const angle = Math.random() * Math.PI * 2;
      arr.setXYZ(
        i,
        a.x + Math.cos(angle) * a.w * 0.48,
        a.height,
        a.z + Math.sin(angle) * a.d * 0.48,
      );
      particles[i] = [
        Math.cos(angle) * 2,
        1 + Math.random() * 3,
        Math.sin(angle) * 2,
      ];
    }
    arr.needsUpdate = true;
    halo.position.set(a.x, a.height + 0.23, a.z);
    halo.scale.set(a.w * 0.75, a.d * 0.75, 1);
    tone(true);
    spawn();
    update();
  }
  function update() {
    $(".prismPoints strong").textContent = score;
    $(".prismPoints span").textContent = "최고 " + best;
    $(".prismPoints i").textContent = combo ? "정확히! ×" + combo : "";
    const b = $('[data-a="g-hold"]');
    b.hidden = phase !== "play";
    b.innerHTML = svg(paused ? "Play" : "Pause");
    b.title = paused ? "계속" : "일시 정지";
    b.setAttribute("aria-label", b.title);
    const intro = $(".prismIntro");
    intro.hidden = (phase === "play" && !paused) || phase === "end";
    $(".prismPoints").hidden = phase === "intro";
    if (phase === "done" || paused)
      intro.innerHTML =
        "<h1>" +
        (paused ? "일시 정지" : score + "층") +
        "</h1><p>최고 " +
        best +
        "층</p>" +
        btn(
          paused ? "g-hold" : "g-start",
          paused ? "계속" : "다시 시작",
          paused ? "Play" : "RotateCcw",
          "primary",
        );
    stage.dataset.state = phase;
  }
  function resize() {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    portable = w < h;
    renderer.setSize(w, h, false);
    const span = Math.max(10, ((phase === "intro" ? 10.5 : 14.8) * h) / w);
    camera.left = (-span * w) / h / 2;
    camera.right = -camera.left;
    camera.top = span / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
  }
  function animate(now) {
    const dt = Math.min(0.045, (now - last) / 1000) || 0;
    last = now;
    loop = requestAnimationFrame(animate);
    if (paused || document.hidden) return;
    if (!motionOK() && phase === "intro" && clock > 0) return;
    clock += dt;
    if (phase === "end" && (endDelay -= dt) <= 0) {
      phase = "done";
      update();
      if (score > 0) Graphics.record("프리즘 스택", score + "층");
    }
    const top = blocks.at(-1);
    if (phase === "play") {
      pos += dir * dt * (4.1 + Math.sqrt(score) * 0.82);
      if (Math.abs(pos) >= 5.3) {
        dir = -Math.sign(pos);
        pos = -dir * 5.3;
      }
      active.mesh.position[axis] = top[axis] + pos;
      active.mesh.userData.travel = pos;
      active.uniforms.t.value = clock;
    }
    for (const obj of [...falling]) {
      obj.v -= dt * 19;
      obj.mesh.position.y += obj.v * dt;
      obj.mesh.position[obj.axis] += dt * obj.side * 1.4;
      obj.mesh.rotation[obj.axis === "x" ? "z" : "x"] +=
        dt * obj.side * (obj.axis === "x" ? -2.7 : 2.7);
      if (obj.mesh.position.y < level - 11) {
        remove(obj);
        falling.splice(falling.indexOf(obj), 1);
      }
    }
    level += (top.height - level) * (motionOK() ? 1 - Math.exp(-9 * dt) : 1);
    const intro = phase === "intro";
    blocks.forEach((b, i) => {
      b.uniforms.t.value = clock;
      if (intro && i > 8) {
        b.mesh.position.y =
          b.height + 0.18 * (i - 8) + 0.09 * Math.sin(i + clock);
        b.mesh.rotation.y = 0.18 * Math.sin((i - 9) * 0.65 + clock * 0.65);
      }
    });
    const focus = new T.Vector3(top.x, level + (intro ? -0.7 : 1.15), top.z);
    camera.position.copy(focus).add(new T.Vector3(9, 8, 9));
    camera.lookAt(focus);
    if (intro) {
      camera.setViewOffset(
        stage.clientWidth,
        stage.clientHeight,
        portable ? 0 : -stage.clientWidth * 0.205,
        portable ? -stage.clientHeight * 0.18 : 0,
        stage.clientWidth,
        stage.clientHeight,
      );
    } else if (camera.view?.enabled) camera.clearViewOffset();
    if (flash > 0 && motionOK()) {
      flash = Math.max(0, flash - dt * 1.55);
      const a = glints.geometry.attributes.position;
      particles.forEach(([x, y, z], i) => {
        a.setXYZ(i, a.getX(i) + x * dt, a.getY(i) + y * dt, a.getZ(i) + z * dt);
        particles[i][1] -= dt * 7;
      });
      a.needsUpdate = true;
      halo.scale.multiplyScalar(1 + dt * 1.3);
    }
    glints.material.opacity = halo.material.opacity = motionOK() ? flash : 0;
    field.position.copy(focus);
    field.rotation.y = clock * 0.015;
    $(".prismPoints i").style.opacity = Math.min(1, flash * 2);
    renderer.render(scene, camera);
  }
  function key(e) {
    if (e.repeat || $("dialog").open || e.target.matches("input,button"))
      return;
    if (e.code === "Space") {
      e.preventDefault();
      action(phase === "play" ? (paused ? "hold" : "place") : "start");
    }
    if (e.code === "Escape" || e.code === "KeyP") action("hold");
  }
  function hide() {
    if (
      (document.hidden || !document.hasFocus()) &&
      phase === "play" &&
      !paused
    )
      action("hold");
  }
  function enter() {
    stage = $(".prism");
    clock = last = 0;
    fail = false;
    best = Number(read("prismBest", 0));
    const canvas = $(".prism canvas");
    const vol = $("#prismVol");
    volume = vol.value / 100;
    vol.style.setProperty("--filled", vol.value + "%");
    vol.oninput = () => {
      vol.style.setProperty("--filled", vol.value + "%");
      volume = vol.value / 100;
      write("prismVolume", +vol.value);
    };
    try {
      renderer = new T.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      scene = new T.Scene();
      world = new T.Group();
      scene.add(world);
      camera = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 80);
      function points(count, size) {
        const geo = new T.BufferGeometry(),
          arr = new Float32Array(count * 3);
        for (let j = 0; j < arr.length; j++)
          arr[j] = (Math.random() - 0.5) * 35;
        geo.setAttribute("position", new T.BufferAttribute(arr, 3));
        const pts = new T.Points(
          geo,
          new T.PointsMaterial({
            color: 0xd4efff,
            transparent: true,
            size,
            opacity: 0.47,
            depthWrite: false,
            blending: T.AdditiveBlending,
          }),
        );
        pts.frustumCulled = false;
        scene.add(pts);
        return pts;
      }
      field = points(1400, 0.039);
      glints = points(62, 0.08);
      particles = [];
      halo = new T.Mesh(
        new T.RingGeometry(0.97, 1, 64),
        new T.MeshBasicMaterial({
          color: 0xacfaff,
          side: T.DoubleSide,
          transparent: true,
          depthWrite: false,
        }),
      );
      halo.rotation.x = -Math.PI / 2;
      scene.add(halo);
      begin();
      phase = "intro";
      remove(active);
      active = null;
      update();
      resize();
      ro = new ResizeObserver(() => {
        resize();
        if (!motionOK() && phase === "intro") clock = 0;
      });
      ro.observe(stage);
      canvas.onpointerdown = (e) => {
        if (e.button === 0 && phase === "play") place();
      };
      document.addEventListener("keydown", key);
      document.addEventListener("visibilitychange", hide);
      window.addEventListener("blur", hide);
      loop = requestAnimationFrame(animate);
    } catch (err) {
      console.error(err);
      fail = true;
      $(".prismIntro").innerHTML =
        "<h1>WebGL 2 사용 불가</h1><p>그래픽 드라이버와 하드웨어 가속을 확인하세요.</p>";
      $('[data-a="g-hold"]').hidden = true;
    }
  }
  function action(a) {
    if (fail) return;
    if (a === "start" && ["intro", "done"].includes(phase)) {
      try {
        sound ??= new AudioContext();
        sound.resume().catch(() => {});
      } catch {}
      begin();
      resize();
      $(".prism canvas").focus();
      return;
    }
    if (a === "place") place();
    if (a === "hold" && phase === "play") {
      paused = !paused;
      update();
      if (!paused) $(".prism canvas").focus();
    }
  }
  function leave() {
    cancelAnimationFrame(loop);
    ro?.disconnect();
    document.removeEventListener("keydown", key);
    window.removeEventListener("blur", hide);
    document.removeEventListener("visibilitychange", hide);
    scene?.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    renderer?.dispose();
    renderer?.forceContextLoss();
    sound?.close().catch(() => {});
    renderer =
      scene =
      blocks =
      falling =
      active =
      stage =
      world =
      field =
      glints =
      halo =
      sound =
      ro =
        null;
  }
  return { view, enter, action, leave };
})();
