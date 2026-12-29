// Periodic, seeded value noise. The green and red channels store the slopes of
// a tileable tangent-space normal map. The other channels carry fBm and ridges.
function riverTexture() {
  const n = 256,
    h = new Float32Array(n * n),
    data = new Uint8Array(n * n * 4);
  function hash(x, y, mask) {
    let v = Math.imul(x & mask, 1597334677) ^ Math.imul(y & mask, 3812015801);
    v = Math.imul(v ^ (v >>> 15), 2246822519);
    return ((v ^ (v >>> 13)) >>> 0) / 4294967296;
  }
  function noise(x, y, period) {
    const i = Math.floor(x),
      j = Math.floor(y),
      m = period - 1;
    x -= i;
    y -= j;
    x *= x * (3 - 2 * x);
    y *= y * (3 - 2 * y);
    return (
      (hash(i, j, m) * (1 - x) + hash(i + 1, j, m) * x) * (1 - y) +
      (hash(i, j + 1, m) * (1 - x) + hash(i + 1, j + 1, m) * x) * y
    );
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let f = 0,
        amp = 0.52;
      for (let p = 4; p <= 128; p *= 2) {
        f += amp * noise((x * p) / n + 17.3, (y * p) / n + 14.1, p);
        amp *= 0.52;
      }
      h[y * n + x] = f;
    }
  const at = (x, y) => h[(x & 255) + n * (y & 255)];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      const dx = 14 * (at(x - 1, y) - at(x + 1, y)),
        dy = 14 * (at(x, y - 1) - at(x, y + 1));
      const l = 127 / Math.hypot(dx, dy, 1);
      data[i] = 128 + l * dx;
      data[i + 1] = 128 + l * dy;
      data[i + 2] = 255 * Math.min(1, at(x, y));
      data[i + 3] = 255 * Math.abs(Math.sin(at(x, y) * 16));
    }
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipMapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

class RiverWater {
  constructor(detail) {
    const T = THREE;
    this.target = new T.WebGLRenderTarget(640, 360, {
      type: T.HalfFloatType,
      depthBuffer: true,
    });
    this.mirror = new T.PerspectiveCamera();
    this.clip = [new T.Plane(new T.Vector3(0, 1, 0), 0.015)];
    const u = (this.u = T.UniformsUtils.clone(T.UniformsLib.lights));
    Object.assign(u, {
      wave: {
        value: Swell.waves.map((w) => new T.Vector4(w.dx, w.dz, w.k, w.a)),
      },
      orbit: {
        value: Swell.waves.map(
          (w) => new T.Vector3(w.radius, w.omega, w.phase),
        ),
      },
      t: { value: 0 },
      strength: { value: 1 },
      detail: { value: detail },
      shoreline: { value: null },
      reflection: { value: this.target.texture },
      reflected: { value: new T.Matrix4() },
      waterTint: { value: new T.Color() },
      skyHaze: { value: new T.Color() },
      lightDir: { value: new T.Vector3() },
      sunColor: { value: new T.Color() },
      boats: { value: Array.from({ length: 3 }, () => new T.Vector4()) },
      trails: { value: Array.from({ length: 15 }, () => new T.Vector2()) },
      paddles: { value: [new T.Vector3(), new T.Vector3()] },
    });
    const mat = new T.ShaderMaterial({
      lights: true,
      uniforms: u,
      side: T.DoubleSide,
      vertexShader: `
        #include <common>
        #include <shadowmap_pars_vertex>
        uniform vec4 wave[4];
        uniform vec3 orbit[4];
        uniform float strength, t;
        uniform mat4 reflected;
        varying vec3 posW, surface;
        varying vec4 mirror;
        varying float compression;
        void main(){
          // Compress vertex spacing near the camera. +Z in the race is -Z here.
          float d=3.0*pow(120.0,uv.y);
          vec2 base=vec2(cameraPosition.x+(uv.x-.5)*(d*2.7+3.),d-cameraPosition.z);
          vec2 xz=base; float height=0.;
          vec2 grad=vec2(0.);vec3 jac=vec3(1.,1.,0.);
          for(int i=0;i<4;i++){
            vec2 dir=wave[i].xy;
            float k=wave[i].z;
            float lod=strength*(1.-smoothstep(28.,94.,d*k));
            float a=wave[i].w*lod, r=orbit[i].x*lod;
            float theta=k*dot(dir,base)+orbit[i].z-orbit[i].y*t;
            float c=cos(theta), s=sin(theta);
            height+=a*s;
            xz+=dir*r*c;
            grad+=dir*(a*k*c);
            jac-=vec3(dir.x*dir.x,dir.y*dir.y,dir.x*dir.y)*r*k*s;
          }
          float det=jac.x*jac.y-jac.z*jac.z;
          compression=1.-det;
          surface=normalize(vec3(-grad.x*jac.y+grad.y*jac.z,det,grad.y*jac.x-grad.x*jac.z));
          posW=vec3(xz.x,height,-xz.y);
          vec4 worldPosition=vec4(posW,1.);
          vec3 transformedNormal=mat3(viewMatrix)*surface;
          #include <shadowmap_vertex>
          mirror=reflected*worldPosition;
          gl_Position=projectionMatrix*viewMatrix*worldPosition;
        }`,
      fragmentShader: `
        #include <common>
        #include <packing>
        #include <lights_pars_begin>
        #include <shadowmap_pars_fragment>
        #include <shadowmask_pars_fragment>
        uniform sampler2D detail,reflection,shoreline;
        uniform vec3 waterTint,skyHaze,lightDir,sunColor;
        uniform vec4 boats[3];
        uniform vec2 trails[15];
        uniform vec3 paddles[2];
        uniform float t,strength;
        varying vec3 posW,surface;
        varying vec4 mirror;
        varying float compression;
        float band(float x,float w){return 1.-smoothstep(0.,w,abs(x));}
        void main(){
          vec2 p=vec2(posW.x,-posW.z);
          vec3 view=normalize(cameraPosition-posW);
          float dist=length(cameraPosition-posW);
          float nearFactor=1.-smoothstep(18.,95.,dist);
          // Domain-warped cross swells and wind ripples, in world metres.
          vec4 flow=texture2D(detail,p*.013+vec2(.004,.002)*t);
          vec2 q=p+flow.rg*.36;
          mat2 rot=mat2(.8,.6,-.6,.8);
          vec4 a=texture2D(detail,q*vec2(.10,.24)+vec2(.029,.072)*t);
          vec4 b=texture2D(detail,(rot*q)*vec2(.17,.34)+vec2(.043,-.048)*t);
          vec2 ripple=(a.rg-.5)+((b.rg-.5)*rot)*.76;
          vec3 N=normalize(surface+vec3(ripple.x,0.,ripple.y)*(.26+flow.b*.26)*strength);
          float shadow=getShadowMask();
          float ndv=max(.0,dot(N,view));
          float fres=.035+.965*pow(1.-ndv,4.5);
          vec2 screen=mirror.xy/mirror.w*.5+.5;
          vec2 bend=vec2(N.x,-N.z)*vec2(.061,.114)*(.55+.45*nearFactor);
          vec3 reflectedLight=texture2D(reflection,clamp(screen+bend,.002,.998)).rgb;
          reflectedLight=min(reflectedLight,vec3(3.));
          vec3 sun=normalize(lightDir);
          float backlit=pow(max(0.,dot(-view,normalize(sun+N*.17))),3.);
          float thin=smoothstep(-.12,.20,posW.y+.46*compression);
          float glow=thin*(.14+1.25*backlit)*(.16+.84*shadow);
          // Shallow forward scattering through a crest, with red absorbed first.
          vec3 scatter=exp(-vec3(3.4,.62,.45)*(.97-.53*thin))*glow*sunColor;
          vec3 deep=waterTint*(.54+.45*shadow+.32*N.z+flow.b*.18);
          vec3 sea=mix(deep+scatter*.62,reflectedLight,.12+.76*fres);
          vec3 halfway=normalize(view+sun);
          float spec=max(0.,dot(N,halfway));
          sea+=shadow*sunColor*(pow(spec,420.)*3.4+pow(spec,32.)*.14);
          float fluff=a.b*.52+b.b*.34+flow.b*.14;
          float foam=smoothstep(.11,.33,compression+fluff*.145);
          float edge=texture2D(shoreline,vec2(.5+p.x/96.,p.y/296.)+.002*ripple).r;
          foam+=edge*(.86+.42*sin(t*2.+p.y+flow.b*9.));
          float wake=0.,wash=0.;
          for(int i=0;i<3;i++){
            vec4 boat=boats[i];
            float dz=boat.y-p.y;
            if(dz< -2.5 || dz>20.) continue;
            float s=clamp(dz*.25,0.,3.999);
            int j=i*5+int(s);
            float center=mix(trails[j].x,trails[j+1].x,fract(s));
            float width=abs(p.x-center)+.35*(fluff-.5);
            float drive=smoothstep(.2,8.,boat.z);
            float tail=smoothstep(-1.6,.8,dz)*(1.-smoothstep(1.,18.,dz));
            wake+=drive*tail*(band(width-1.-dz*.23,.5+.054*dz)+
                  .45*band(width-.94-dz*.16,.31));
            wash+=drive*tail*(1.-smoothstep(.16,1.42+dz*.10,width));
            float hull=length(vec2((p.x-boat.x),dz*.5));
            foam+=band(hull-1.,.23)*(.22+.44*drive);
            sea*=1.-.48*band(hull,1.6);
          }
          for(int i=0;i<2;i++){
            float r=length(p-paddles[i].xy);
            foam+=paddles[i].z*band(r-.23,.21);
          }
          foam+=wake*1.18+wash*.97;
          vec4 mist=texture2D(detail,p*.63+flow.rr*.26+vec2(.04,.56)*t);
          float cells=.55*mist.a+.28*a.a+.17*b.a;
          float bubbles=smoothstep(.42,.80,foam*(.22+cells*.63)+1.34*(fluff-.53)+.51*(mist.b-.5));
          vec3 froth=mix(vec3(.16,.50,.59),vec3(.95,1.,1.),smoothstep(.23,.66,fluff));
          sea=mix(sea,froth*(.52+.48*shadow)*sqrt(sunColor),clamp(bubbles+.08*foam,0.,1.));
          gl_FragColor=vec4(mix(sea,skyHaze,smoothstep(60.,240.,dist)),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new T.Mesh(new T.PlaneGeometry(1, 1, 210, 230), mat);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.history = [[], [], []];
  }
  update(s, motion, sky, light, haze) {
    const u = this.u;
    u.t.value = s.waterTime;
    u.strength.value = motion ? 1 : 0;
    u.skyHaze.value.copy(haze);
    u.waterTint.value.setHex(sky.water);
    u.sunColor.value.setHex(sky.sun).multiplyScalar(sky.glint);
    u.lightDir.value
      .copy(light.position)
      .sub(light.target.position)
      .normalize();
    [s, ...s.rivals].forEach((boat, i) => {
      u.boats.value[i].set(boat.x, boat.z, boat.velocity, boat.yaw);
      const h = this.history[i];
      if (!h.length || boat.z - h[0].z > 0.19)
        h.unshift({ x: boat.x, z: boat.z });
      while (h.length > 2 && boat.z - h[h.length - 2].z > 17) h.pop();
      for (let j = 0; j < 5; j++) {
        const z = boat.z - j * 4;
        const a = h.findIndex((p) => p.z <= z);
        const v = a < 0 ? h[h.length - 1] : h[a];
        u.trails.value[i * 5 + j].set(j === 0 ? boat.x : v.x, z);
      }
    });
    for (let i = 0; i < 2; i++) {
      const o = s.oars[i];
      u.paddles.value[i].set(o.x || 0, o.z || 0, o.wet ? 1 : 0);
    }
  }
  reflect(renderer, scene, camera) {
    const m = this.mirror,
      size = renderer.domElement;
    this.target.setSize(
      Math.ceil(size.width * 0.5),
      Math.ceil(size.height * 0.5),
    );
    m.copy(camera);
    m.position.y *= -1;
    m.rotation.x *= -1;
    m.updateMatrixWorld();
    this.u.reflected.value.multiplyMatrices(
      m.projectionMatrix,
      m.matrixWorldInverse,
    );
    this.mesh.visible = false;
    renderer.clippingPlanes = this.clip;
    renderer.setRenderTarget(this.target);
    renderer.render(scene, m);
    renderer.setRenderTarget(null);
    renderer.clippingPlanes = [];
    this.mesh.visible = true;
  }
}
