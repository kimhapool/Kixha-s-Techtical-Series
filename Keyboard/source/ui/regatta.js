// The three Radiance panoramas are local, losslessly wrapped as scripts to
// keep the WebView's connect-src 'none' policy and offline file previews.
const RiverSky = (() => {
  const skies = new Map();
  const palettes = {
    300: {
      file: 300,
      az: 0.61,
      exposure: 0.48,
      tint: 0xffab80,
      sun: 0xffc687,
      glint: 1.2,
      haze: 0x998593,
      water: 0x135d79,
      shafts: 0.88,
      direction: [0.14, 0.15, -1],
      intensity: 3.25,
      ambient: 1.85,
    },
    600: {
      file: 600,
      az: 0.5,
      exposure: 1.42,
      tint: 0xb6e1ff,
      sun: 0xfff9df,
      glint: 1.15,
      haze: 0x8bbcd7,
      water: 0x077ea8,
      shafts: 1.0,
      direction: [-0.54, 0.73, -1],
      intensity: 3.6,
      ambient: 2.14,
    },
    1000: {
      file: 1000,
      az: 0.6,
      exposure: 0.081,
      tint: 0x7fb0fc,
      sun: 0x9fc7ff,
      glint: 0.58,
      haze: 0x304d7c,
      water: 0x082f56,
      shafts: 1.45,
      direction: [0.27, 0.31, -1],
      intensity: 1.36,
      ambient: 1.02,
    },
  };
  function add(id, encoded) {
    const raw = atob(encoded),
      bytes = new Uint8Array(raw.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = raw.charCodeAt(i);
    const image = new THREE.HDRLoader().parse(bytes.buffer);
    const texture = new THREE.DataTexture(
      image.data,
      image.width,
      image.height,
      THREE.RGBAFormat,
      image.type,
    );
    texture.flipY = true;
    texture.colorSpace = THREE.LinearSRGBColorSpace;
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.wrapS = THREE.RepeatWrapping;
    texture.needsUpdate = true;
    skies.get(id).texture = texture;
  }
  function get(id) {
    if (!skies.has(id)) {
      skies.set(id, {});
      const script = document.createElement("script");
      script.src = "sky" + id + ".js";
      script.onload = () => script.remove();
      script.onerror = () => {
        skies.delete(id);
        script.remove();
      };
      document.head.append(script);
    }
    return skies.get(id).texture;
  }
  return { get, add, palettes };
})();

class CanyonScene {
  constructor(canvas, gl) {
    const T = THREE;
    this.canvas = canvas;
    this.renderer = new T.WebGLRenderer({
      canvas,
      context: gl,
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(55, 1, 0.15, 370);
    this.scene.fog = new T.FogExp2(0x9cc6da, 0.0088);
    this.light = new T.DirectionalLight();
    this.light.castShadow = true;
    Object.assign(this.light.shadow.camera, {
      near: 1,
      far: 214,
      left: -57,
      right: 57,
      bottom: -49,
      top: 49,
    });
    this.light.shadow.camera.updateProjectionMatrix();
    this.light.shadow.mapSize.set(1536, 1536);
    this.light.shadow.bias = -0.00042;
    this.light.shadow.normalBias = 0.075;
    this.hemi = new T.HemisphereLight(0xf7faff, 0xa1c7df, 1.7);
    this.scene.add(this.light, this.hemi, this.light.target);
    const fill = new T.DirectionalLight(0xffeedb, 0.83);
    fill.position.set(14, 23, 11);
    this.scene.add(fill);
    const skyMat = new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        hdr: { value: null },
        ready: { value: 0 },
        sun: { value: new T.Vector3() },
        az: { value: 0 },
        tint: { value: new T.Color() },
        exposure: { value: 1 },
        haze: { value: new T.Color() },
      },
      vertexShader: `varying vec3 ray;
        void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
      fragmentShader: `uniform sampler2D hdr;
        uniform float az,exposure,ready;uniform vec3 sun,tint,haze;
        varying vec3 ray;
        void main(){
          vec3 r=normalize(ray);
          float angle=atan(r.x,-r.z)-atan(sun.x,-sun.z);
          vec2 uv=vec2(az+angle*.15915494,.5+asin(r.y)*.31830989);
          vec3 panorama=min(texture2D(hdr,uv).rgb*exposure,vec3(8.));
          vec3 sky=mix(tint,panorama*tint,ready);
          gl_FragColor=vec4(mix(haze,sky,smoothstep(.0,.17,r.y)),1.);
        }`,
    });
    this.sky = new T.Mesh(new T.BoxGeometry(2, 2, 2), skyMat);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -100;
    this.scene.add(this.sky);
    this.detail = riverTexture();
    this.water = new RiverWater(this.detail);
    const type = gl.getExtension("EXT_color_buffer_float")
      ? T.HalfFloatType
      : T.UnsignedByteType;
    this.water.target.texture.type = type;
    this.scene.add(this.water.mesh);
    this.banks = riverBanks(this.scene, this.detail);
    this.water.u.shoreline.value = this.banks.shoreTex;
    this.fleet = buildFleet(this.scene);
    this.spray = new Spray(this.scene);
    this.post = new RacePost(type);
    this.post.target.samples = Math.min(
      this.renderer.capabilities.maxSamples,
      4,
    );
    this.scale = 1;
    this.reset();
    this.canvas.dataset.renderer = "webgl2";
  }
  reset() {
    this.post.first = true;
    this.water.history = [[], [], []];
    for (const p of this.spray.drops) p.life = 0;
    this.cameraOffset = 0;
  }
  stroke(s, o) {
    this.spray.stroke(s, o);
  }
  draw(s, dt, motion) {
    const { renderer, camera, scene, light, canvas } = this;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const scale =
      Math.min(devicePixelRatio, 1.65, Math.sqrt(1900000 / (w * h))) *
      this.scale;
    const width = Math.round(w * scale),
      height = Math.round(h * scale);
    if (width !== canvas.width || height !== canvas.height) {
      renderer.setSize(width, height, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const pal = RiverSky.palettes[s.length],
      u = this.sky.material.uniforms;
    const env = RiverSky.get(s.length);
    u.hdr.value = env || null;
    u.ready.value = env ? 1 : 0;
    canvas.dataset.hdr = env ? String(s.length) : "loading";
    u.az.value = pal.az;
    u.exposure.value = pal.exposure;
    u.tint.value.setHex(pal.tint);
    u.haze.value.setHex(pal.haze);
    scene.fog.color.copy(u.haze.value);
    u.sun.value.set(...pal.direction).normalize();
    this.hemi.color.setHex(s.length === 1000 ? 0x9cbfff : 0xe3f2ff);
    this.hemi.intensity = pal.ambient;
    light.color.setHex(pal.sun);
    light.intensity = pal.intensity;
    light.target.position.set(0, 1, -s.z - 24);
    light.position
      .copy(light.target.position)
      .addScaledVector(u.sun.value, 105);
    const run = motion ? Math.min(1, s.time / 1.6) : 1;
    const smooth = run * run * (3 - 2 * run);
    this.cameraOffset +=
      (s.heave - this.cameraOffset) * (1 - Math.exp(-dt * 3.4));
    camera.position.set(
      s.camera,
      3.28 - 0.97 * smooth + this.cameraOffset * 0.35,
      -s.z + 11.0 - 4.05 * smooth + Math.max(0, 1.56 - w / h) * 5,
    );
    camera.rotation.x = -0.097;
    camera.updateMatrixWorld();
    this.banks.position(s.z);
    this.fleet(s, motion);
    this.spray.update(s, dt, motion, height);
    this.water.update(s, motion, pal, light, scene.fog.color);
    renderer.shadowMap.needsUpdate = true;
    this.water.reflect(renderer, scene, camera);
    this.post.render(renderer, camera, light, scene, s, dt, motion, pal);
  }
  dispose() {
    const materials = new Set();
    for (const root of [this.scene, this.post.scene])
      root.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) materials.add(o.material);
      });
    for (const mat of materials) {
      mat.map?.dispose();
      mat.dispose();
    }
    this.banks.shoreTex.dispose();
    this.light.shadow.dispose();
    this.detail.dispose();
    this.post.target.dispose();
    this.water.target.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
function createRaceScene(canvas) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    powerPreference: "high-performance",
  });
  if (gl) {
    try {
      return new CanyonScene(canvas, gl);
    } catch (error) {
      console.error(error);
      const fresh = canvas.cloneNode(false);
      canvas.replaceWith(fresh);
      canvas = fresh;
    }
  }
  canvas.dataset.renderer = "canvas2d";
  return new RiverScene(canvas);
}
