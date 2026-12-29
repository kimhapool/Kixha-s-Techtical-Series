// All geometry is in metres. The camera looks down -Z, the ship banks about local Z.
const OrbitWorld = (() => {
  function create(lens, onLost) {
    const canvas = document.createElement("canvas");
    canvas.className = "orbitWorld";
    canvas.setAttribute("aria-hidden", "true");
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: true,
      powerPreference: "high-performance",
    });
    if (!gl) return null;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        context: gl,
        antialias: true,
        alpha: false,
      });
      const world = build(THREE, renderer);
      lens.before(canvas);
      canvas.addEventListener("webglcontextlost", onLost);
      return {
        ...world,
        dispose() {
          canvas.removeEventListener("webglcontextlost", onLost);
          world.release();
          renderer.dispose();
          if (!gl.isContextLost()) renderer.forceContextLoss();
          canvas.remove();
        },
      };
    } catch (error) {
      console.warn("Orbital renderer unavailable", error);
      renderer?.dispose();
      canvas.remove();
      return null;
    }
  }
  function build(T, renderer) {
    const { fbm, noise, random, stars } = OrbitArt,
      rand = random(910);
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(46, 1, 0.35, 3200);
    const vec = (x, y, z) => new T.Vector3(x, y, z),
      tau = Math.PI * 2;
    const assets = new Set(),
      keep = (o) => {
        assets.add(o);
        return o;
      };
    function group(parent = scene, x = 0, y = 0, z = 0) {
      const v = new T.Group();
      parent.add(v);
      v.position.set(x, y, z);
      return v;
    }
    function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
      const v = new T.Mesh(keep(geo), keep(mat));
      parent.add(v);
      v.position.set(x, y, z);
      return v;
    }
    const boxGeo = keep(new T.BoxGeometry(1, 1, 1));
    function box(p, mat, x, y, z, a, b, c) {
      const v = mesh(p, boxGeo, mat, x, y, z);
      v.scale.set(a, b, c);
      return v;
    }
    function tube(p, mat, x, y, z, a, b, l, n = 24) {
      const v = mesh(p, new T.CylinderGeometry(a, b, l, n), mat, x, y, z);
      v.rotation.x = Math.PI / 2;
      return v;
    }
    function ring(p, mat, x, y, z, r, b) {
      return mesh(p, new T.TorusGeometry(r, b, 8, 52), mat, x, y, z);
    }
    function ball(p, mat, x, y, z, a, b, c) {
      const v = mesh(p, new T.SphereGeometry(1, 32, 22), mat, x, y, z);
      v.scale.set(a, b, c);
      return v;
    }
    const alloy = (color, metalness = 0.48, roughness = 0.42) =>
      keep(
        new T.MeshStandardMaterial({
          color,
          roughness,
          metalness,
          side: T.DoubleSide,
        }),
      );
    const light = (color) =>
      keep(new T.MeshBasicMaterial({ color, toneMapped: false }));
    const silver = alloy(0xd4dbe3, 0.35),
      steel = alloy(0x747e8e, 0.64),
      titanium = alloy(0x48515e),
      graphite = alloy(0x151b27),
      charcoal = alloy(0x282f3c),
      orange = alloy(0xf05614, 0.26),
      glass = alloy(0x214e6a, 0.51, 0.16);
    // Worn paint and brushed alloy use the local surface UVs.
    const patina = new Uint8Array(256 * 256 * 4),
      brush = random(312);
    for (let i = 0; i < 65536; i++) {
      const x = (i % 256) / 256,
        y = (i >> 8) / 256;
      const v =
        178 +
        49 * fbm(9 * x, 7 * y) +
        18 * noise(x * 3, y * 250) +
        brush() * 25;
      patina.set([v, v, v, 255], i * 4);
    }
    const wear = keep(new T.DataTexture(patina, 256, 256));
    wear.wrapS = wear.wrapT = T.RepeatWrapping;
    wear.generateMipmaps = true;
    wear.minFilter = T.LinearMipmapLinearFilter;
    wear.magFilter = T.LinearFilter;
    wear.needsUpdate = true;
    for (const material of [orange, silver, titanium, steel]) {
      material.map = wear;
      material.roughnessMap = wear;
    }
    const ice = light(0xa4eeff),
      core = light(0xf0ffff),
      red = light(0xff5d30),
      amber = light(0xffbc62);
    const sun = new T.DirectionalLight(0xfff1df, 3.7);
    sun.position.set(24, 25, 11);
    scene.add(sun);
    const bounce = new T.DirectionalLight(0x9ac8ff, 2.05);
    bounce.position.set(-6, -1, -5);
    scene.add(bounce);
    scene.add(new T.HemisphereLight(0xcbdeff, 0x514964, 0.84));
    const starMap = document.createElement("canvas");
    starMap.width = 2400;
    starMap.height = 1400;
    stars(starMap.getContext("2d"), 2400, 1400);
    const starTex = keep(new T.CanvasTexture(starMap));
    starTex.colorSpace = T.SRGBColorSpace;
    scene.background = starTex;
    const reflection = keep(starTex.clone());
    reflection.mapping = T.EquirectangularReflectionMapping;
    reflection.needsUpdate = true;
    glass.envMap = reflection;
    glass.envMapIntensity = 3.4;
    glass.roughness = 0.09;
    const exhaustTex = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const g = c.getContext("2d"),
        grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.17, "#bcf6ffbf");
      grad.addColorStop(0.38, "#4784f975");
      grad.addColorStop(1, "#175af000");
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
      return keep(new T.CanvasTexture(c));
    })();
    function glow(p, x, y, z, size) {
      const v = new T.Sprite(
        keep(
          new T.SpriteMaterial({
            map: exhaustTex,
            blending: T.AdditiveBlending,
            transparent: true,
            depthWrite: false,
            toneMapped: false,
          }),
        ),
      );
      p.add(v);
      v.position.set(x, y, z);
      v.scale.setScalar(size);
      return v;
    }
    function panel(p, mat, points, thickness, y, bevel = 0.04) {
      let shape = new T.Shape();
      points.forEach(([x, z], i) =>
        i ? shape.lineTo(x, -z) : shape.moveTo(x, -z),
      );
      shape.closePath();
      const geo = new T.ExtrudeGeometry(shape, {
        depth: thickness,
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelSegments: 2,
      });
      geo.rotateX(-Math.PI / 2);
      return mesh(p, geo, mat, 0, y, 0);
    }
    function fuselage(p, mat, sections) {
      const vertices = [],
        indices = [],
        n = 12;
      for (let j = 0; j < sections.length; j++) {
        const [z, w, h, y] = sections[j];
        for (let i = 0; i < n; i++) {
          const angle = ((i + 0.5) * tau) / n;
          vertices.push(Math.cos(angle) * w, y + Math.sin(angle) * h, z);
          if (j) {
            let a = (j - 1) * n + i,
              b = (j - 1) * n + ((i + 1) % n);
            indices.push(a, b, a + n, b, b + n, a + n);
          }
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return mesh(p, geo, mat);
    }
    const fighter = group(),
      jets = [],
      muzzles = [];
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, {
      left: -9,
      right: 9,
      top: 9,
      bottom: -9,
      near: 3,
      far: 75,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.00035;
    sun.shadow.normalBias = 0.018;
    sun.shadow.radius = 2;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    sun.target = fighter;
    fuselage(fighter, silver, [
      [-5.6, 0.04, 0.035, 0.01],
      [-4.4, 0.31, 0.22, 0],
      [-2, 0.67, 0.48, 0.07],
      [0.5, 1, 0.69, 0.08],
      [2.1, 0.84, 0.6, 0.06],
      [3.22, 0.52, 0.34, 0],
    ]);
    tube(fighter, graphite, 0, 0, 3.19, 0.36, 0.38, 0.15, 10);
    ring(fighter, steel, 0, 0, 3.28, 0.285, 0.055);
    fuselage(fighter, graphite, [
      [-3.62, 0.065, 0.055, 0.32],
      [-2.26, 0.47, 0.43, 0.48],
      [-0.8, 0.61, 0.65, 0.55],
      [0.61, 0.55, 0.46, 0.49],
      [1, 0.02, 0.02, 0.4],
    ]);
    ball(fighter, glass, 0, 0.69, -1.38, 0.48, 0.54, 1.73);
    for (const z of [-2.07, -0.52]) {
      let frame = ring(fighter, steel, 0, 0.66, z, 0.51, 0.032);
      frame.scale.x = 0.9;
      frame.rotation.x = -0.2;
    }
    box(fighter, steel, 0, 0.84, 0.91, 0.78, 0.12, 1.12);
    for (let k = 0; k < 7; k++)
      box(
        fighter,
        graphite,
        0,
        0.932 - k * 0.015,
        0.5 + 0.153 * k,
        0.68,
        0.055,
        0.078,
      );
    const engineGlow = new T.PointLight(0x229eff, 11, 5);
    fighter.add(engineGlow);
    engineGlow.position.set(0, 0.7, 4);
    for (const sign of [-1, 1]) {
      const wing = group(fighter);
      wing.scale.x = sign;
      panel(
        wing,
        titanium,
        [
          [0.62, -2.48],
          [1.4, -1.5],
          [5.72, 2.45],
          [5.69, 3.18],
          [2.2, 2.31],
          [0.5, 2.52],
        ],
        0.23,
        -0.18,
      );
      panel(
        wing,
        silver,
        [
          [1, -1.78],
          [1.6, -1.19],
          [5.55, 2.43],
          [5.54, 2.67],
          [3.3, 1.99],
          [1.1, 1.23],
        ],
        0.1,
        0.075,
      );
      panel(
        wing,
        orange,
        [
          [2.38, -0.43],
          [3.19, 0.29],
          [3.78, 2.09],
          [2.98, 1.83],
        ],
        0.035,
        0.203,
        0.012,
      );
      panel(
        wing,
        graphite,
        [
          [2.28, 1.85],
          [5.55, 2.83],
          [5.51, 3.1],
          [2.15, 2.32],
        ],
        0.025,
        0.102,
        0.012,
      );
      panel(
        wing,
        steel,
        [
          [2.32, 1.99],
          [4.32, 2.6],
          [4.31, 2.68],
          [2.26, 2.18],
        ],
        0.028,
        0.15,
        0.009,
      );
      for (let k = 0; k < 9; k++) {
        box(
          wing,
          titanium,
          2.2 + 0.305 * k,
          0.22,
          1.72 + 0.09 * k,
          0.041,
          0.026,
          0.04,
        );
      }
      box(wing, steel, 5.46, 0.15, 2.26, 0.18, 0.27, 1.84);
      tube(wing, titanium, 5.46, 0.18, 0.87, 0.068, 0.069, 1.2);
      box(wing, sign === 1 ? ice : red, 5.59, 0.14, 2.95, 0.08, 0.1, 0.2);
      const blade = group(wing, 2.05, 0.31, 1.37);
      blade.rotation.z = -0.34;
      const fin = panel(
        blade,
        silver,
        [
          [0, -1.17],
          [1.62, 0.75],
          [1.59, 1.42],
          [0, 1.25],
        ],
        0.11,
        0,
      );
      fin.rotation.z = Math.PI / 2;
      const stripe = panel(
        blade,
        orange,
        [
          [1.12, 0.2],
          [1.5, 0.66],
          [1.49, 1.41],
          [1.1, 1.36],
        ],
        0.152,
        -0.02,
        0.015,
      );
      stripe.rotation.z = Math.PI / 2;
      const pod = group(wing, 1.44, 0.19, 0.72);
      tube(pod, graphite, 0, 0, 0.4, 0.59, 0.53, 4.36, 12);
      tube(pod, silver, 0, 0, -0.85, 0.62, 0.44, 2.21, 12);
      tube(pod, titanium, 0, 0, -2, 0.42, 0.36, 0.27, 12);
      tube(pod, orange, 0, 0, -1.47, 0.54, 0.485, 0.32, 12);
      box(pod, charcoal, 0, 0.53, 0.79, 0.83, 0.18, 1.28);
      for (let k = 0; k < 6; k++)
        box(pod, steel, 0, 0.64, 0.31 + k * 0.17, 0.71, 0.065, 0.08);
      for (let k = 0; k < 4; k++)
        tube(
          pod,
          k % 2 ? steel : graphite,
          0,
          0,
          1.54 + 0.23 * k,
          0.62 - k * 0.015,
          0.6,
          0.18,
          24,
        );
      tube(pod, titanium, 0, 0, 2.51, 0.58, 0.52, 0.57);
      for (let k = 0; k < 15; k++) {
        let a = (k * tau) / 15;
        box(
          pod,
          graphite,
          0.567 * Math.cos(a),
          0.567 * Math.sin(a),
          2.53,
          0.07,
          0.13,
          0.47,
        ).rotation.z = a;
      }
      ring(pod, steel, 0, 0, 2.81, 0.53, 0.063);
      tube(pod, ice, 0, 0, 2.82, 0.463, 0.48, 0.052);
      tube(pod, core, 0, 0, 2.86, 0.336, 0.35, 0.055);
      const jet = group(pod, 0, 0, 2.91);
      glow(jet, 0, 0, 0.18, 2.35);
      const plasma = keep(
        new T.ShaderMaterial({
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false,
          vertexShader:
            "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader:
            "varying vec2 v;void main(){float heat=1.-v.y;gl_FragColor=vec4(mix(vec3(.05,.23,.96),vec3(.8,1.,1.),pow(heat,4.)),heat*heat*(.48+.15*sin(v.y*36.)));}",
        }),
      );
      tube(jet, plasma, 0, 0, 1.15, 0.055, 0.47, 2.3);
      jets.push(jet);
      const tip = group(wing, 3.65, 0.31, 0.95);
      tube(tip, steel, 0, 0, 0, 0.19, 0.12, 2.1, 10);
      tube(tip, graphite, 0, 0, -1.55, 0.085, 0.065, 1.28);
      tube(tip, ice, 0, 0, -2.22, 0.065, 0.064, 0.1);
      muzzles.push(group(tip, 0, 0, -2.28));
    }

    fighter.traverse((node) => {
      if (node.isMesh && node.material.isMeshStandardMaterial)
        node.castShadow = node.receiveShadow = true;
    });

    const system = group();
    const planetMat = new T.ShaderMaterial({
      vertexShader: `varying vec3 v;
 varying vec3 worldN;
 varying vec3 viewDir;
 void main(){v=position;worldN=mat3(modelMatrix)*normal;vec4 p=modelMatrix*vec4(position,1.);viewDir=cameraPosition-p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec3 v; varying vec3 worldN;varying vec3 viewDir;
 float hash(float x){return fract(sin(x*23.32)*2457.31);}
 float n(float x){return mix(hash(floor(x)),hash(floor(x)+1.),smoothstep(0.,1.,fract(x)));}
 void main(){
 vec3 norm=normalize(worldN);
 float l=dot(norm,normalize(vec3(.93,.7,.21)));
 float rim=pow(1.-max(0.,dot(norm,normalize(viewDir))),3.);
 float latitude=normalize(v).y;
 float u=latitude*108.+.13*sin(v.x*15.+latitude*19.)+.12*sin(v.z*28.+latitude*27.);
 float clouds=n(u*.065)*.6+n(u*.45)*.21+n(2.*u)*.135+n(u*9.)*.055;
 vec3 base=mix(vec3(.10,.25,.44),vec3(.62,.8,.92),clouds);
 float shadow=latitude+.19*v.z;
 if(shadow<-.16&&shadow>-.32&&abs(shadow+.265)>.008)base*=.36;
 vec3 col=base*pow(max(0.,l),.61)+vec3(.009,.023,.06);
 col+=vec3(.26,.46,.69)*rim*(.23+.95*max(0.,l));
 gl_FragColor=vec4(col,1.);
 }`,
    });
    const planet = mesh(system, new T.SphereGeometry(1, 112, 72), planetMat);
    const bands = mesh(
      system,
      new T.RingGeometry(1.24, 2.35, 200),
      new T.ShaderMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        vertexShader:
          "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec3 v;
 void main(){float r=length(v.xy);float k=(r-1.24)/1.11;
 float sharp=1.-smoothstep(.002,.015,fwidth(r));float a=(.44+sharp*(.15*sin(267.*r)+.09*sin(193.*r))+.09*sin(57.*r));
 if(k<.18||k>.77)a*=.32;
 if(k>.47&&k<.526||k>.68&&k<.70)a*=.04;
 float sun=smoothstep(-1.,.04,v.x+v.y*v.y);
 gl_FragColor=vec4(mix(vec3(.26,.26,.32),vec3(.81,.70,.56),sun),a);
 }`,
      }),
    );
    bands.rotation.x = Math.PI / 2;
    system.rotation.order = "ZXY";
    system.rotation.z = 0.37;
    system.rotation.x = 0.111;
    const baseRock = alloy(0x958e87, 0.05, 0.87);
    baseRock.vertexColors = true;
    const image = new Uint8Array(512 * 512 * 4);
    for (let i = 0; i < 512 * 512; i++) {
      const x = (i % 512) / 512,
        y = i / 262144;
      const intensity = 100 + 112 * fbm(x * 32, y * 32) + rand() * 42;
      image.set([intensity, intensity, intensity, 255], i * 4);
    }
    const grit = keep(new T.DataTexture(image, 512, 512));
    grit.wrapS = grit.wrapT = T.RepeatWrapping;
    grit.repeat.set(2, 1);
    grit.generateMipmaps = true;
    grit.magFilter = T.LinearFilter;
    grit.minFilter = T.LinearMipmapLinearFilter;
    grit.needsUpdate = true;
    baseRock.bumpMap = grit;
    baseRock.bumpScale = 0.33;
    baseRock.map = grit;
    function stone(seed, detail) {
      const geo = keep(new T.IcosahedronGeometry(1, detail));
      const pp = geo.getAttribute("position"),
        rgb = [];
      const r = random(seed + 99);
      const pits = Array.from({ length: 12 }, () => [
        vec(r() - 0.5, r() - 0.5, r() - 0.5).normalize(),
        0.08 + r() * 0.21,
      ]);
      const p = vec();
      for (let i = 0; i < pp.count; i++) {
        p.fromBufferAttribute(pp, i);
        const { x, y, z } = p;
        const s =
          fbm(x * 2.6 + z * 1.7 + seed, y * 2.6 - z * 1.9) +
          fbm(z * 4 + x + seed, y * 4) * 0.41;
        let height =
          0.81 + 0.46 * (s - 0.55) + 0.065 * noise(25 * x + 12 * z, 26 * y);
        let tint = 0.41 + 0.43 * s;
        for (const [q, d] of pits) {
          const k = q.distanceTo(p) / d;
          if (k < 1.18) {
            height -= d * (0.53 - Math.min(0.64, k * k * 0.62));
            tint *= 0.57 + 0.42 * k;
          }
        }
        pp.setXYZ(i, x * height, y * height * 0.87, z * height * 0.93);
        rgb.push(tint, tint * 0.96, tint * 0.93);
      }
      geo.computeVertexNormals();
      // Share the area around a vertex for shading, retaining a small sharp component.
      const ns = geo.getAttribute("normal"),
        bucket = new Map(),
        keys = [];
      for (let i = 0; i < pp.count; i++) {
        const key =
          Math.round(pp.getX(i) * 2048) +
          ":" +
          Math.round(pp.getY(i) * 2048) +
          ":" +
          Math.round(pp.getZ(i) * 2048);
        if (!bucket.has(key)) bucket.set(key, vec());
        bucket.get(key).add(p.fromBufferAttribute(ns, i));
        keys.push(key);
      }
      for (let i = 0; i < pp.count; i++) {
        p.fromBufferAttribute(ns, i)
          .lerp(bucket.get(keys[i]).normalize(), 0.66)
          .normalize();
        ns.setXYZ(i, p.x, p.y, p.z);
      }
      geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
      return geo;
    }
    const stones = Array.from({ length: 5 }, (_, i) => stone(i * 18, 24)),
      targets = [];
    const belt = group();
    const chipGeo = stone(66, 2),
      chips = new T.InstancedMesh(chipGeo, baseRock, 100);
    keep(chips);
    belt.add(chips);
    let chipData = Array.from({ length: 100 }, (_, i) => ({
      x: (rand() - 0.5) * 260,
      y: (rand() - 0.5) * 102,
      z: rand() * 260,
      s: 0.25 + rand() ** 4 * 2.5,
      rot: rand() * tau,
    }));
    const platform = group(),
      hub = group(platform);
    tube(hub, steel, 0, 0, 0, 1.55, 1.62, 24);
    for (let i = -2; i <= 2; i++) {
      tube(
        hub,
        i === 0 ? silver : titanium,
        0,
        0,
        i * 4.4,
        2.32,
        2.31,
        2.2,
        12,
      );
      ring(hub, amber, 0, 0, i * 4.4 + 0.6, 2.3, 0.08);
    }
    for (const sign of [-1, 1]) {
      ring(hub, steel, 0, 0, sign * 5, 8, 0.58);
      ring(hub, ice, 0, 0, sign * 5, 8.57, 0.06);
      for (let j = 0; j < 6; j++) {
        const spoke = group(hub, 0, 0, sign * 5);
        spoke.rotation.z = (j * tau) / 6;
        box(spoke, steel, 0, 4.7, 0, 0.29, 6.2, 0.45);
        box(spoke, silver, 0, 8.05, 0, 2.69, 1, 1.56);
      }
      box(hub, steel, 0, 0, sign * 10, 29, 0.49, 0.45);
      for (let i = -3; i < 4; i++)
        if (Math.abs(i) > 1) {
          box(hub, graphite, i * 4.15, 0, sign * 10, 3.91, 18, 0.29);
          for (let j = -4; j <= 4; j++)
            box(hub, steel, i * 4.15, j * 2, sign * 10 + 0.18, 3.9, 0.09, 0.12);
        }
    }
    platform.rotation.set(0.21, -0.98, 0.15);
    const beamMat = keep(
      new T.MeshBasicMaterial({
        color: 0x76eaff,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const debris = new T.InstancedMesh(chipGeo, titanium, 256);
    scene.add(keep(debris));
    debris.frustumCulled = false;
    const flash = new T.PointLight(0xff992c, 0, 26);
    scene.add(flash);
    const burst = glow(scene, 0, 0, 0, 8);
    const wake = keep(
      new T.ShaderMaterial({
        side: T.DoubleSide,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        uniforms: { opacity: { value: 1 } },
        vertexShader: `varying vec3 v;void main(){v=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec3 v; uniform float opacity;void main(){float a=pow(1.-abs(v.z),4.);gl_FragColor=vec4(.21,.68,1.,opacity*(a+.075));}`,
      }),
    );
    const shell = mesh(scene, new T.SphereGeometry(1, 66, 32), wake);
    const beams = muzzles.map(() =>
      mesh(scene, new T.CylinderGeometry(0.055, 0.08, 1, 8), beamMat),
    );
    const up = vec(0, 1, 0),
      temp = new T.Object3D(),
      scratch = vec(),
      projected = vec();
    let w,
      h,
      m,
      focal,
      bank = 0,
      look = 0,
      slide = 0,
      prevTime = 0;
    function resize(width, height, q) {
      w = width;
      h = height;
      m = Math.min(w, h);
      renderer.setPixelRatio(q);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      focal = h / (2 * Math.tan((camera.fov * Math.PI) / 360));
      starTex.repeat.set(w < h ? 0.42 : 0.96, 0.96);
      starTex.offset.set(w < h ? 0.29 : 0.02, 0.02);
      const d = 890;
      system.position.set((0.155 * w * d) / focal, (0.075 * h * d) / focal, -d);
      system.scale.setScalar((d * 0.309 * m) / focal);
      platform.scale.setScalar(w < h ? 0.59 : 0.92);
      platform.position.set(
        (-(w < h ? 0.32 : 0.162) * w * 183) / focal,
        (-(w < h ? 0.057 : 0.293) * h * 183) / focal,
        -183,
      );
    }
    function project(r, u) {
      const d = 145 - 107 * u,
        s = Math.max(14, (m / 710) * (20 + r.seed * 1.2));
      const px =
        w *
        (0.5 +
          (r.x - 0.5) * (0.57 + (0.43 * 145 * u) / d / 3.816) +
          0.065 * Math.sin(3 * u + r.seed));
      const py = h * (0.194 + 0.525 * Math.pow(u, 1.62));
      const x = ((px - w / 2) * d) / focal,
        y = ((h / 2 - py) * d) / focal;
      projected.set(x, y, -d).project(camera);
      return {
        x: (0.5 + projected.x * 0.5) * w,
        y: (0.5 - projected.y * 0.5) * h,
        r: (s * 145) / d,
        u,
        wx: x,
        wy: y,
        wz: -d,
        size: (s * 145) / focal,
      };
    }

    let orbitPhase = 0,
      entry = false;
    function render(
      {
        mode,
        phase,
        ship,
        aim,
        rocks,
        point,
        quiet,
        quality,
        dt: time,
        t,
        shots,
        pulse,
        bits,
      },
      hud,
    ) {
      const dt = Math.min(0.05, Math.max(0, (time - prevTime) * 0.001));
      prevTime = time;
      const intro = mode === "ready",
        live = mode === "play",
        now = quiet ? 0 : phase;
      const follow =
        mode === "pause" || mode === "end" ? 0 : 1 - Math.exp(-dt * 7);
      slide += ((quiet ? 0 : aim.x / w - 0.5) * 2 - slide) * follow;
      look += ((quiet ? 0 : aim.y / h - 0.5) * 2 - look) * follow;
      bank +=
        ((quiet
          ? 0
          : Math.max(-0.61, Math.min(0.61, ship.v * 1.18 + slide * 0.21))) -
          bank) *
        follow;
      camera.position.set(
        slide * 1.42,
        0.33 * look + 0.1 * Math.sin(now * 0.83),
        0,
      );
      camera.rotation.set(-0.009 * look, -0.032 * slide, -0.052 * bank);
      camera.updateMatrixWorld();
      starTex.offset.x = (w < h ? 0.29 : 0.02) + slide * 0.013;
      platform.rotation.z = 0.23 + 0.14 * Math.sin(0.13 * now);
      hub.rotation.z = now * 0.076;
      planet.rotation.y = now * 0.019;
      const portrait = w < h;
      if (intro) {
        orbitPhase = now;
        entry = true;
      }
      const u = intro ? 1 : quiet || !entry ? 0 : Math.max(0, 1 - t / 0.95);
      const mix = u * u * (3 - 2 * u);
      if (!intro && !mix) entry = false;
      const transition = (fly, display) => fly + mix * (display - fly);
      const z = (focal * 10.9) / (m * transition(0.35, 0.552));
      const shipX = w * transition(ship.x, portrait ? 0.56 : 0.704);
      const shipY = h * transition(0.808, portrait ? 0.42 : 0.6);
      fighter.position.set(
        ((shipX - w * 0.5) * z) / focal,
        ((h * 0.5 - shipY) * z) / focal,
        -z,
      );
      fighter.rotation.order = "YXZ";
      fighter.rotation.set(
        transition(
          0.3 - 0.17 * look,
          0.76 + Math.sin(orbitPhase * 0.54) * 0.093,
        ),
        transition(-0.31 * slide, 0.81 + 0.27 * Math.sin(orbitPhase * 0.41)),
        transition(-bank, 0.19 - 0.18 * Math.sin(orbitPhase * 0.49)),
      );
      fighter.updateMatrixWorld();
      sun.position.copy(fighter.position).add(scratch.set(24, 25, 11));
      jets.forEach(
        (v, i) =>
          (v.scale.z =
            1 + Math.sin(now * 32 + i) * 0.09 + (quiet ? 0 : ship.heat * 0.51)),
      );
      engineGlow.intensity = 11 + ship.heat * 8;
      let n = 0;
      function asteroid(i, x, y, z, size, speed) {
        const id = Math.floor(i * 10) % stones.length;
        if (!targets[n]) targets[n] = mesh(scene, stones[id], baseRock);
        const node = targets[n++];
        node.geometry = stones[id];
        node.visible = true;
        node.position.set(x, y, z);
        node.scale.setScalar(size);
        node.rotation.set(
          i + now * speed,
          i * 0.51 + now * 0.35,
          now * 0.18 + i * 0.42,
        );
      }
      if (intro) {
        asteroid(
          3.4,
          ((portrait ? 0.32 : 0.34) * w * 53) / focal,
          (0.25 * h * 53) / focal,
          -53,
          portrait ? 2.75 : 5.05,
          0.31,
        );
        asteroid(
          2.1,
          (0.036 * w * 78) / focal,
          (-0.18 * h * 78) / focal,
          -78,
          portrait ? 1.7 : 3,
          0.2,
        );
      }
      for (const rock of rocks) {
        const p = point(rock);
        asteroid(rock.seed, p.wx, p.wy, p.wz, p.size, 0.48 + rock.seed * 0.09);
        hud.save();
        hud.translate(p.x, p.y);
        hud.strokeStyle = p.u > 0.69 ? "#ff6635" : "#ffc273";
        hud.lineWidth = 2;
        hud.shadowBlur = 4;
        hud.shadowColor = "#10070b";
        for (let j = 0; j < 4; j++) {
          hud.beginPath();
          hud.arc(0, 0, p.r + 3, (j * tau) / 4 + 0.48, (j * tau) / 4 + 1.08);
          hud.stroke();
        }
        hud.fillStyle = "#ffc878";
        hud.beginPath();
        hud.arc(p.x, p.y, 2, 0, tau);
        hud.fill();
        hud.restore();
      }
      for (let i = n; i < targets.length; i++) targets[i].visible = false;
      chips.count = quality === 1 ? 48 : 100;
      for (let i = 0; i < chips.count; i++) {
        const v = chipData[i],
          depth = 260 - ((v.z + now * 6.8) % 260);
        temp.position.set(v.x, v.y, -depth);
        temp.rotation.set(v.rot + now * 0.16, v.rot + now * 0.29, v.rot);
        temp.scale.setScalar(
          v.s * 0.6 * Math.min(1, Math.max(0, (depth - 16) / 42)),
        );
        temp.updateMatrix();
        chips.setMatrixAt(i, temp.matrix);
      }
      chips.instanceMatrix.needsUpdate = true;
      chips.frustumCulled = false;
      let count = 0;
      for (const b of bits) {
        if (count >= 256) break;
        const u = b.age / b.life;
        const z = b.depth * (1 - 0.32 * u * Math.sin(b.vy));
        temp.position.set(
          ((b.x - 0.5 * w) * z) / focal,
          ((0.5 * h - b.y) * z) / focal,
          -z,
        );
        temp.rotation.set(b.vy + u * 4, b.vx + u * 5, u * 4);
        temp.scale.setScalar(
          (z / focal) * (2 + 4 * Math.abs(Math.sin(b.vx))) * (1 - u),
        );
        temp.updateMatrix();
        debris.setMatrixAt(count++, temp.matrix);
      }
      debris.count = count;
      debris.instanceMatrix.needsUpdate = true;
      const f = bits.at(-1);
      burst.visible = flash.visible = !!f && f.age < 0.26;
      if (burst.visible) {
        const d = f.depth,
          k = 1 - f.age / 0.26;
        burst.position.set(
          ((f.x - f.vx * f.age - w * 0.5) * d) / focal,
          ((h * 0.5 - f.y + f.vy * f.age) * d) / focal,
          -d,
        );
        flash.position.copy(burst.position);
        flash.intensity = 480 * k * k;
        burst.scale.setScalar((d / focal) * (200 - 105 * k));
        burst.material.color.setRGB(1, 0.36, 0.07);
        burst.material.opacity = k * k;
      }
      shell.visible = !!pulse && t - pulse.start < 0.46;
      if (shell.visible) {
        const u = (t - pulse.start) / 0.46;
        const d = 55;
        projected
          .set((2 * pulse.x) / w - 1, 1 - (2 * pulse.y) / h, 0.5)
          .unproject(camera)
          .sub(camera.position)
          .normalize();
        shell.position.copy(camera.position).addScaledVector(projected, d);
        shell.scale.setScalar((0.25 * m * Math.sqrt(u) * d) / focal);
        shell.quaternion.copy(camera.quaternion);
        wake.uniforms.opacity.value = 1 - u;
      }
      const shot = shots.at(-1);
      beams.forEach((b, i) => {
        b.visible = !!shot;
        if (!shot) return;
        const from = muzzles[i].getWorldPosition(scratch),
          dir = projected
            .set((2 * shot.x) / w - 1, 1 - (2 * shot.y) / h, 0.5)
            .unproject(camera)
            .sub(camera.position)
            .normalize();
        dir.multiplyScalar(80).add(camera.position).sub(from);
        b.scale.y = dir.length();
        b.position.copy(from).addScaledVector(dir, 0.5);
        b.quaternion.setFromUnitVectors(up, dir.normalize());
        beamMat.opacity = 1 - (t - shot.start) / 0.14;
      });
      renderer.render(scene, camera);
    }
    return {
      resize,
      project,
      render,
      release() {
        sun.shadow.dispose();
        scene.clear();
        for (const resource of assets) resource.dispose();
        assets.clear();
      },
    };
  }
  return { create };
})();
