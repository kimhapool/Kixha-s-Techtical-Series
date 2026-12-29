const Products = (() => {
  const cache = new Map(),
    requests = new Map(),
    pending = new Map(),
    symbols = {
      laptop: "Laptop",
      screen: "Monitor",
      keyboard: "Keyboard",
      audio: "Volume2",
      mic: "AudioLines",
      mouse: "MousePointer2",
      gpu: "Layers",
      cpu: "Cpu",
    };
  let serial = 0,
    opened;
  const corrected = (key, name) => read("model:" + key, "") || name;
  function localKey(kind, name = kind === "laptop" ? pc?.model : pc?.[kind]) {
    const key =
      kind +
      ":" +
      (name || "") +
      (kind === "laptop" && pc?.sku ? ":" + pc.sku : "");
    if (
      ["cpu", "gpu", "laptop"].includes(kind) &&
      name &&
      read("photo" + kind, "") &&
      !read("photo" + key, "") &&
      !read("legacy:" + kind, "")
    )
      write("legacy:" + kind, key);
    return key;
  }
  function local(key) {
    const k = key.split(":")[0];
    return (
      read("photo" + key, "") ||
      (read("legacy:" + k, "") === key ? read("photo" + k, "") : "")
    );
  }
  function clear() {
    requests.clear();
    pending.clear();
    cache.clear();
  }
  function reset(key) {
    localStorage.removeItem("model:" + key);
    localStorage.removeItem("photo" + key);
    const k = key.split(":")[0];
    if (read("legacy:" + k, "") === key) localStorage.removeItem("photo" + k);
  }
  function request(kind, model, done) {
    if (!pref.productLookup || !model) return;
    const id = kind + "|" + model;
    const old = cache.get(id);
    if (old && old.time > Date.now() - (old.asset ? 1800000 : 120000))
      return done(old.asset);
    if (pending.has(id)) {
      pending.get(id).push(done);
      return;
    }
    pending.set(id, [done]);
    requests.set(++serial, id);
    post("product", { kind, model, tag: serial });
  }
  function receive(data) {
    const id = requests.get(data.tag);
    if (!id) return;
    requests.delete(data.tag);
    const batch = pending.get(id);
    pending.delete(id);
    if (!pref.productLookup) return;
    if (cache.size >= 18) cache.delete(cache.keys().next().value);
    cache.set(id, { asset: data.asset, time: Date.now() });
    for (const cb of batch) cb(data.asset);
  }
  function slot(kind, name, internal = false) {
    if (!name) return "";
    return (
      '<button class="artSlot" aria-label="' +
      esc(name) +
      ' 제품 사진" data-a="art-view" data-kind="' +
      kind +
      '" data-model="' +
      esc(name) +
      '" data-internal="' +
      Number(internal) +
      '" data-hint="제품 사진을 확대하거나 검색할 모델을 지정합니다.">' +
      svg(symbols[kind], 36) +
      "</button>"
    );
  }
  function audio(name, input) {
    return slot(
      input ? "mic" : "audio",
      name,
      /Realtek.*Audio|AMD Audio Device|마이크 배열|Microphone Array/i.test(
        name,
      ) &&
        !/(USB|HDMI|Bluetooth|Display Audio)/i.test(name) &&
        !!pc?.mobile,
    );
  }
  function render(el) {
    const { kind, model, internal } = el.dataset,
      parent = internal === "1" && pc?.mobile;
    const key = localKey(kind, model),
      custom = local(key),
      manual = read("model:" + key, "");
    let name = manual || model,
      type = kind === "mic" ? "audio" : kind;
    const token = (el.token = Symbol());
    function paint(asset, note = "") {
      if (el.token !== token || !el.isConnected) return;
      el.asset = asset;
      el.note = note;
      if (
        el.matches("[data-current-art]") &&
        $("dialog").open &&
        $("#modelEdit") &&
        opened?.key === key &&
        asset?.picture &&
        $("#modelEdit").value === corrected(key, model)
      ) {
        show(kind, model, parent, asset, note);
      }
      el.replaceChildren();
      if (
        asset?.picture &&
        /^(data:image\/(webp|jpeg|png);base64,|omen\.webp$)/.test(asset.picture)
      ) {
        const im = new Image();
        im.draggable = false;
        im.alt = asset.model || name;
        im.onerror = () => paint(null, "사진 없음");
        im.src = asset.picture;
        el.append(im);
      } else el.innerHTML = svg(symbols[kind], 44);
      const sub = document.createElement("small");
      sub.textContent = note;
      if (note) el.append(sub);
      el.title = [asset?.model || name, note].filter(Boolean).join(" · ");
    }
    if (custom) return paint({ picture: custom, model, artist: "직접 선택" });
    if (parent && !manual) {
      const file = local(localKey("laptop"));
      name = corrected(localKey("laptop"), pc.model);
      type = "laptop";
      if (file)
        return paint(
          { picture: file, model: name, artist: "직접 선택" },
          "내장 · 본체",
        );
    }
    if (
      type === "laptop" &&
      /omen.*16[- ]ap1/i.test(name) &&
      name === pc?.model
    ) {
      return paint(
        {
          picture: "omen.webp",
          model: "OMEN 16-ap1",
          artist: "HP",
          license: "제품군 대표 이미지",
        },
        parent ? "내장 · 제품군" : "제품군",
      );
    }
    if (!pref.productLookup) return paint(null, "사진 선택");
    if (kind === "mouse") return;
    if (
      type === "laptop" &&
      /xxx|to be filled|system product name/i.test(name) &&
      pc?.sku
    )
      name = pc.maker + " " + pc.sku;
    paint(null, "조회 중");
    request(type, name, (asset) =>
      paint(
        asset,
        asset
          ? parent && !manual
            ? "내장 · 본체"
            : type === "gpu"
              ? "GPU 모델"
              : ""
          : "사진 선택",
      ),
    );
  }
  function keyboard() {
    const box = $("#keyArt");
    if (!box) return;
    const d = activeDevice();
    box.innerHTML = d ? slot("keyboard", d.name, !d.external) : "";
    if (box.firstChild) render(box.firstChild);
  }
  function attach() {
    keyboard();
    for (const el of $$(".artSlot"))
      if (!el.closest("#keyArt") && !el.token) render(el);
  }
  function refresh(key) {
    for (const el of $$(".artSlot"))
      if (
        localKey(el.dataset.kind, el.dataset.model) === key ||
        el.dataset.internal === "1"
      )
        render(el);
    if (page === "mManage" && key.startsWith("mouse:"))
      PointerUI.action("refreshPicture");
  }
  function show(kind, name, internal, asset, note = "") {
    const key = localKey(kind, name);
    opened = { key, name, kind };
    if (local(key)) {
      asset = { picture: local(key), model: name, artist: "직접 선택" };
      note = "";
    }
    const pic = asset?.picture;
    const info = [asset?.artist, asset?.license, asset?.source]
      .filter(Boolean)
      .join(" · ");
    modal(
      esc(name),
      '<div class="photoPreview"><div class="pictureStage">' +
        (pic
          ? '<img src="' +
            esc(pic) +
            '" alt="' +
            esc(asset.model || name) +
            '">'
          : svg(symbols[kind], 80)) +
        "</div><b>" +
        esc(
          [asset?.model || corrected(key, name), note]
            .filter(Boolean)
            .join(" · "),
        ) +
        "</b><small>" +
        esc(info) +
        '</small><div class="bar"><input type="text" id="modelEdit" maxlength="90" aria-label="검색할 모델명" value="' +
        esc(corrected(key, name)) +
        '">' +
        btn("art-match", "모델 적용", "Search", "primary") +
        btn("art-upload", "사진 선택", "Upload") +
        ib("art-reset", "기본값 복원", "RotateCcw") +
        "</div></div>",
    );
    $("#modelEdit").oninput = (e) => e.target.setCustomValidity("");
    $("#modelEdit").onkeydown = (e) => {
      if (e.key === "Enter" && !e.isComposing) action("match");
    };
  }
  function action(a, el) {
    if (a === "view") {
      $$("[data-current-art]").forEach((e) => delete e.dataset.currentArt);
      el.dataset.currentArt = "1";
      return show(
        el.dataset.kind,
        el.dataset.model,
        el.dataset.internal === "1",
        el.asset,
        el.note,
      );
    }
    if (!opened) return;
    const { key, kind } = opened;
    if (a === "match") {
      const name = $("#modelEdit").value.trim();
      if (
        !pref.productLookup ||
        (kind === "mouse" && !read("autoMousePhoto", true))
      ) {
        $("#modelEdit").setCustomValidity("제품 사진 자동 조회를 먼저 켜세요.");
        $("#modelEdit").reportValidity();
        return;
      }
      if (!/^[\p{L}\d ()._+\-]{3,90}$/u.test(name)) {
        $("#modelEdit").setCustomValidity("제조사와 모델명을 확인하세요.");
        $("#modelEdit").reportValidity();
        return;
      }
      if (!write("model:" + key, name)) return;
      localStorage.removeItem("photo" + key);
      if (read("legacy:" + kind, "") === key)
        localStorage.removeItem("photo" + kind);
      cache.delete((kind === "mic" ? "audio" : kind) + "|" + name);
    }
    $("dialog").close();
    if (a === "upload") return photo(key);
    if (a === "reset") reset(key);
    refresh(key);
  }
  return {
    slot,
    audio,
    action,
    attach,
    keyboard,
    show,
    localKey,
    refresh,
    receive,
    clear,
    corrected,
    reset,
    mouse: (model, key, cb) => request("mouse", model, cb),
  };
})();
