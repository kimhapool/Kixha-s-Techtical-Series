// Sprays begin at the immersed blade or at the moving hull's waterline.
class Spray {
  constructor(scene) {
    const T = THREE;
    this.next = 0;
    this.drops = Array.from({ length: 960 }, () => ({ life: 0 }));
    this.g = new T.BufferGeometry();
    this.g.setAttribute(
      "position",
      new T.BufferAttribute(new Float32Array(960 * 3), 3).setUsage(
        T.DynamicDrawUsage,
      ),
    );
    this.g.setAttribute(
      "size",
      new T.BufferAttribute(new Float32Array(960), 1).setUsage(
        T.DynamicDrawUsage,
      ),
    );
    this.uniforms = { pixels: { value: 720 }, tint: { value: new T.Color() } };
    const material = new T.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute float size; uniform float pixels;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*p;
          gl_PointSize=clamp(pixels*size/-p.z,1.,36.);
        }`,
      fragmentShader: `uniform vec3 tint;
        void main(){
          vec2 p=gl_PointCoord-.5;
          float r=dot(p,p);
          gl_FragColor=vec4(tint,.83*(1.-smoothstep(.025,.25,r)));
        }`,
    });
    const points = new T.Points(this.g, material);
    points.frustumCulled = false;
    scene.add(points);
  }
  add(x, y, z, dx, dy, dz, scale) {
    const p = this.drops[this.next];
    this.next = (this.next + 1) % this.drops.length;
    p.x = x;
    p.y = y;
    p.z = z;
    p.dx = dx;
    p.dy = dy;
    p.dz = dz;
    p.scale = scale;
    p.life = 0.75;
  }
  stroke(b, o) {
    for (let i = 0; i < 14; i++)
      this.add(
        o.x,
        o.water + 0.03,
        o.z,
        o.side * (0.3 + Math.random() * 1.3),
        0.9 + Math.random() * 2.1,
        b.vz * 0.21 - 1.7 * Math.random(),
        0.014 + Math.random() * 0.056,
      );
  }
  update(s, dt, motion, pixels) {
    const r = Math.random;
    if (motion && s.mode === "racing")
      for (const b of [s, ...s.rivals]) {
        if (Math.abs(b.z - s.z) > 32) continue;
        for (let n = Math.floor(dt * b.velocity * 30 + r()); n > 0; n--) {
          const side = r() > 0.5 ? 1 : -1,
            k = Math.min(b.velocity / 15, 1.4);
          const x = b.x + side * (0.9 + r() * 0.19),
            z = b.z - r() * 2;
          this.add(
            x,
            Hull.water(x, z, s.waterTime) + 0.05,
            z,
            side * (r() + 0.6) * k + b.dx * 0.4,
            (0.52 + 2.45 * r()) * k,
            b.vz * (r() * 0.33 - 0.06),
            0.021 + 0.078 * r(),
          );
        }
      }
    let count = 0;
    for (const p of this.drops) {
      if (!motion || p.life <= 0 || p.z < s.z - 7) {
        p.life = 0;
        continue;
      }
      p.life -= dt;
      p.x += p.dx * dt;
      p.y += p.dy * dt;
      p.z += p.dz * dt;
      p.dy -= dt * 9.81;
      if (
        p.y < -0.24 ||
        (p.dy < 0 && p.y < Hull.water(p.x, p.z, s.waterTime))
      ) {
        p.life = 0;
        continue;
      }
      this.g.attributes.position.setXYZ(count, p.x, p.y, -p.z);
      this.g.attributes.size.setX(count, p.scale * (p.life + 0.31));
      count++;
    }
    this.uniforms.pixels.value = pixels;
    this.uniforms.tint.value.setHex(s.length === 1000 ? 0x9fceff : 0xeaffff);
    this.g.setDrawRange(0, count);
    this.g.attributes.position.needsUpdate =
      this.g.attributes.size.needsUpdate = true;
  }
}

// Depth reconstruction keeps the HUD out of motion blur. The tracking camera
// follows the player's boat, whose screen-space velocity stays close to zero.
class RacePost {
  constructor(type) {
    const T = THREE;
    this.target = new T.WebGLRenderTarget(1, 1, {
      type,
      depthTexture: new T.DepthTexture(1, 1),
    });
    this.target.samples = 4;
    this.u = {
      frame: { value: this.target.texture },
      depthTex: { value: this.target.depthTexture },
      invPV: { value: new T.Matrix4() },
      lastPV: { value: new T.Matrix4() },
      sun: { value: new T.Vector3() },
      blur: { value: 0 },
      weather: { value: 0 },
      rays: { value: 0 },
      player: { value: new T.Vector3() },
      sunLight: { value: new T.Color() },
      cam: { value: new T.Vector3() },
      shadowTex: { value: null },
      lightMatrix: { value: new T.Matrix4() },
    };
    this.scene = new T.Scene();
    this.camera = new T.Camera();
    this.pv = new T.Matrix4();
    this.quad = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        depthWrite: false,
        depthTest: false,
        uniforms: this.u,
        vertexShader: `varying vec2 vUv;
        void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader: `
        #include <packing>
        varying vec2 vUv;
        uniform sampler2D frame,depthTex,shadowTex;
        uniform mat4 invPV,lastPV,lightMatrix;
        uniform vec3 sun,player,cam,sunLight;
        uniform float blur,weather,rays;
        float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
        vec3 film(vec3 x){
          return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),.0,1.);
        }
        void main(){
          float d=texture2D(depthTex,vUv).r;
          vec4 world=invPV*vec4(vUv*2.-1.,d*2.-1.,1.);
          vec3 p=world.xyz/world.w;
          vec3 dir=normalize(p-cam);
          float dist=distance(p,cam);
          vec4 old=lastPV*vec4(p,1.);
          vec2 velocity=(old.xy/old.w*.5+.5-vUv)*blur;
          velocity*=smoothstep(2.1,3.8,distance(player,p));
          velocity*=min(1.,.038/max(.0001,length(velocity)));
          vec3 col=texture2D(frame,vUv).rgb;
          if(length(velocity)>.0006){
            float total=1.;
            for(int i=1;i<=6;i++){
              vec2 tc=vUv+velocity*(float(i)/6.);
              float tap=texture2D(depthTex,tc).r;
              float weight=1.-smoothstep(.001,.006,abs(tap-d));
              col+=texture2D(frame,tc).rgb*weight; total+=weight;
            }
            col/=total;
          }
          float noise=grain(gl_FragCoord.xy);
          // Single scattering. Integrate directional light visibility through
          // a shadowed volume up to the nearest opaque surface, with jitter.
          float reach=min(dist,76.), stepLen=reach/14.;
          float phase=.16+.84*pow(max(0.,dot(dir,sun)),6.);
          float sum=0.;
          for(int i=0;i<14;i++){
            float range=(float(i)+noise)*stepLen;
            vec3 pos=cam+dir*range;
            vec3 uvz=(lightMatrix*vec4(pos,1.)).xyz;
            float lightDepth=unpackRGBAToDepth(texture2D(shadowTex,uvz.xy));
            float inside=step(max(abs(uvz.x-.5),abs(uvz.y-.5)),.499);
            sum+=inside*step(uvz.z-.0009,lightDepth)*exp(-range*.022-abs(pos.y)*.028);
          }
          col+=sunLight*sum*stepLen*phase*rays*.006;
          float disk=max(0.,dot(dir,sun));
          if(d>.99998)col+=sunLight*(pow(disk,240.)*.29+smoothstep(.99988,.99994,disk)*4.);
          // Separate shadow, midtone and highlight response for each course.
          if(weather<.5){
            col*=vec3(1.13,.99,.905);
            col+=vec3(.006,.012,.029)*exp(-3.*col);
            col=mix(col,vec3(dot(col,vec3(.21,.72,.07))),-.075);
          }else if(weather<1.5){
            col*=vec3(.945,1.045,1.09);
            col+=vec3(.003,.011,.015);
          }else{
            col*=vec3(.80,.92,1.20);
            col+=vec3(.008,.010,.03);
          }
          col=film(max(col,vec3(0.)));
          vec2 edge=vUv-.5;
          col*=1.-.35*dot(edge,edge);
          gl_FragColor=vec4(col+vec3((noise-.5)*.003),1.);
          #include <colorspace_fragment>
        }`,
      }),
    );
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    this.first = true;
  }
  render(renderer, camera, light, scene, s, dt, motion, palette) {
    const u = this.u,
      target = this.target;
    target.setSize(renderer.domElement.width, renderer.domElement.height);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    this.pv.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    u.invPV.value.copy(this.pv).invert();
    if (this.first) u.lastPV.value.copy(this.pv);
    u.blur.value =
      motion && !this.first && s.mode === "racing"
        ? Math.min(0.8, 0.012 / Math.max(0.001, dt))
        : 0;
    u.weather.value = s.length === 300 ? 0 : s.length === 600 ? 1 : 2;
    u.sun.value.copy(light.position).sub(light.target.position).normalize();
    u.rays.value = palette.shafts;
    u.cam.value.copy(camera.position);
    u.sunLight.value.setHex(palette.sun).multiplyScalar(palette.glint);
    u.player.value.set(s.x, s.heave, -s.z);
    u.shadowTex.value = light.shadow.map.texture;
    u.lightMatrix.value.copy(light.shadow.matrix);
    renderer.setRenderTarget(null);
    renderer.render(this.scene, this.camera);
    u.lastPV.value.copy(this.pv);
    this.first = false;
  }
}
