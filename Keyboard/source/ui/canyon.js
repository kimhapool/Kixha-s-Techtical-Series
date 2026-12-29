// Deterministic rock shelves, vegetated limestone stacks and sea arches.
// Segments are recycled beyond the fog, so a kilometre needn't stay resident.
function riverBanks(scene, detail) {
  const T = THREE;
  const rock = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.94,
  });
  const [faceMap, ridgeMap] = cliffMaps.map((src) => {
    const t = new T.TextureLoader().load(src);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  });
  rock.addEventListener("dispose", () => {
    faceMap.dispose();
    ridgeMap.dispose();
  });
  rock.onBeforeCompile = (shader) => {
    shader.uniforms.faceMap = { value: faceMap };
    shader.uniforms.ridgeMap = { value: ridgeMap };
    shader.uniforms.stone = { value: detail };
    shader.vertexShader =
      "varying vec3 stonePos;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nstonePos=position;",
      );
    shader.fragmentShader =
      "varying vec3 stonePos; uniform sampler2D stone,faceMap,ridgeMap;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
      vec2 cliffUV=vec2(stonePos.x*.79+stonePos.z*.61,stonePos.y);
      vec4 rock=texture2D(stone,cliffUV*vec2(.035,.009));
      vec4 grit=texture2D(stone,cliffUV*.134+rock.rb*.06);
      float seams=texture2D(stone,cliffUV*vec2(.024,.10)+grit.gb*.045).a;
      vec3 slope=abs(normalize(cross(dFdx(stonePos),dFdy(stonePos))));
      float blend=smoothstep(.15,.78,slope.x);
      vec2 cu=stonePos.xy*vec2(.086,.056)+stonePos.z*vec2(.009,.006);
      vec2 cv=stonePos.zy*vec2(.082,.054)+stonePos.x*vec2(.008,.007);
      vec3 cliff=mix(texture2D(faceMap,cu).rgb,texture2D(faceMap,cv).rgb,blend);
      vec3 ridges=mix(texture2D(ridgeMap,cu).xyz,texture2D(ridgeMap,cv).xyz,blend)*2.-1.;
      float grain=dot(cliff,vec3(.25,.67,.08));
      diffuseColor.rgb*=.26+.63*rock.b+.48*grit.b-.20*seams+.23*grit.r;
      diffuseColor.rgb*=clamp(grain*grain*4.+ridges.y*.31,.18,1.62);
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.28,.40,.48),diffuseColor.rgb,smoothstep(0.,1.48,stonePos.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.115,.048),smoothstep(.52,.76,rock.b)*smoothstep(1.,7.,stonePos.y)*.9);`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
      normal=normalize(normal+mat3(viewMatrix)*vec3(ridges.x*(1.-blend),ridges.y,ridges.x*blend)*.78);`,
        );
  };
  const leaves = new T.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 1,
  });
  leaves.side = T.DoubleSide;
  leaves.onBeforeCompile = (shader) => {
    shader.uniforms.foliage = { value: detail };
    shader.vertexShader =
      "varying vec3 shrub;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nshrub=position;",
      );
    shader.fragmentShader =
      "varying vec3 shrub;uniform sampler2D foliage;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      vec2 coord=vec2(shrub.x*.81+shrub.z,shrub.y+shrub.x*.17);
      vec4 leaves=texture2D(foliage,coord*.27);
      float shade=texture2D(foliage,coord*.082).b;
      if(leaves.b<.24)discard;
      diffuseColor.rgb*=.21+pow(shade,2.)*1.46+.88*leaves.r+.72*leaves.a;`,
      );
  };
  const leaf = new T.IcosahedronGeometry(1, 0).attributes.position;
  // Rasterise where the actual rock triangles cut the river plane into a
  // repeating quarter-metre shoreline mask shared with the foam shader.
  const shore = new Uint8Array(384 * 1184);
  function shoreline(vertices, faces, part) {
    for (let i = 0; i < faces.length; i += 3) {
      const line = [];
      for (let j = 0; j < 3; j++) {
        const a = faces[i + j] * 3,
          b = faces[i + ((j + 1) % 3)] * 3;
        const h = vertices[a + 1],
          k = vertices[b + 1];
        if (h > 0 === k > 0) continue;
        const t = h / (h - k);
        line.push([
          (48 + vertices[a] + (vertices[b] - vertices[a]) * t) * 4,
          (part * 37 -
            vertices[a + 2] -
            (vertices[b + 2] - vertices[a + 2]) * t) *
            4,
        ]);
      }
      if (line.length !== 2) continue;
      const [[x, z], [u, v]] = line,
        n = Math.max(1, Math.ceil(Math.hypot(u - x, v - z)));
      for (let k = 0; k <= n; k++) {
        const xx = Math.floor(x + ((u - x) * k) / n),
          zz = Math.floor(z + ((v - z) * k) / n);
        for (let a = -5; a <= 5; a++)
          for (let b = -5; b <= 5; b++) {
            if (xx + a < 0 || xx + a >= 384) continue;
            const pos = ((zz + b + 1184) % 1184) * 384 + xx + a;
            shore[pos] = Math.max(shore[pos], 255 - 45 * Math.hypot(a, b));
          }
      }
    }
  }
  const sections = [];
  for (let part = 0; part < 8; part++) {
    let seed = 49013 + part * 1537;
    const rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const xyz = [],
      colors = [],
      idx = [],
      canopy = [],
      green = [];
    const group = new T.Group();
    function tree(x, y, z, size) {
      const light = 0.63 + rand() * 0.84,
        tint = rand();
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4,
          r = size * (i < 5 ? 0.35 + rand() * 0.26 : 0.18 + rand() * 0.17);
        const px = x + Math.sin(a) * size * 0.56,
          pz = z + Math.cos(a) * size * 0.56,
          py = y + size * (0.09 + rand() * 0.53);
        for (let j = 0; j < leaf.count; j++) {
          const h = leaf.getY(j),
            lum = light * (0.77 + h * 0.36);
          canopy.push(
            px + r * leaf.getX(j),
            py + h * r * 0.89,
            pz + r * leaf.getZ(j),
          );
          green.push(
            lum * (0.027 + 0.044 * tint),
            lum * (0.094 + 0.069 * tint),
            lum * (0.062 + 0.012 * tint),
          );
        }
      }
    }
    function patch(nx, ny, point) {
      const start = xyz.length / 3;
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= nx; i++) {
          const [x, y, z, grass] = point(i / nx, j / ny);
          const tone =
            (0.62 + rand() * 0.37) *
            (0.88 + 0.11 * Math.sin(x * 1.82 + z * 2.19 + y * 0.21));
          const id = xyz.length / 3;
          xyz.push(x, y, z);
          if (grass) colors.push(0.053 * tone, 0.116 * tone, 0.072 * tone);
          else colors.push(0.34 * tone, 0.353 * tone, 0.345 * tone);
          if (i && j && id > start)
            idx.push(id - nx - 2, id - nx - 1, id, id - nx - 2, id, id - 1);
        }
    }
    function stack(x, z, r, h, wide) {
      const lean = (rand() - 0.5) * r * 0.25,
        ph = rand() * 6.28;
      patch(33, 17, (u, v) => {
        const a = 2 * Math.PI * u;
        const ribs =
          0.09 * Math.sin(6 * a + ph + v * 1.6) +
          0.045 * Math.sin(13 * a - v * 2.3) +
          0.03 * Math.sin(28 * a + v);
        const k =
          r *
          (0.94 +
            0.08 * Math.cos(v * 7 + ph) +
            ribs +
            0.028 * Math.sin(v * 32 + a * 3)) *
          (1 - 0.96 * Math.pow(v, 6)) *
          (0.88 + 0.12 * Math.min(1, v * 6));
        const y = -3 + v * (h + 3) + Math.sin(a * 3 + ph) * v * (1 - v) * 3.2;
        const xx = x + Math.cos(a) * k + lean * v,
          zz = z + Math.sin(a) * k * wide;
        const grass = v > 0.82 + 0.052 * Math.sin(a * 4);
        if ((grass || (v > 0.24 && rand() < 0.034)) && rand() < 0.28)
          tree(xx, y, zz, 0.6 + rand() * 1.8);
        return [xx, y, zz, grass];
      });
    }
    for (const sign of [-1, 1]) {
      const near = part === 0 ? sign === -1 : rand() > 0.38;
      stack(
        sign * (near ? 26 : 38),
        -5 - rand() * 16,
        9 + rand() * 2,
        near ? 13 + rand() * 14 : 7 + rand() * 9,
        1.48,
      );
      stack(
        sign * (46 + rand() * 6),
        -24,
        15 + rand() * 6,
        19 + rand() * 24,
        1.45,
      );
      if (part % 2 === 0) stack(sign * 17, -26, 4, 5 + rand() * 5, 1.45);
    }
    if (part === 2 || part === 6) {
      const rx = part === 2 ? 25 : 26,
        rz = -6,
        height = part === 2 ? 26 : 30;
      // Sweep a rough tube over the channel. The inner span clears every lane.
      patch(78, 36, (u, v) => {
        const a = (u * 1.08 - 0.04) * Math.PI,
          b = v * Math.PI * 2,
          top = Math.sin(a);
        const r =
          6.6 +
          1.06 * Math.sin(a * 9 + b) +
          0.56 * Math.sin(a * 23 + b * 4) +
          0.32 * Math.sin(a * 57 - b * 6) +
          0.45 * Math.cos(a * 17 + b * 11);
        const x = Math.cos(a) * (rx + Math.cos(b) * r) + Math.sin(a * 3) * 1.7;
        const y =
          -2 +
          top * (height + Math.cos(b) * r) +
          Math.sin(b * 4 + u * 20) * 0.42;
        const z = rz + Math.sin(b) * r * 1.14 + Math.cos(u * 10) * 2;
        const grass = Math.cos(b) > 0.55 + 0.2 * Math.sin(19 * a);
        if (((grass && rand() < 0.25) || rand() < 0.028) && y > 1)
          tree(x, y, z, grass ? 1.1 + rand() * 2.3 : 0.5 + rand() * 0.93);
        return [x, y, z, grass];
      });
    }
    function add(points, paint, material, faces) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(paint, 3));
      if (faces) g.setIndex(faces);
      g.computeVertexNormals();
      const m = new T.Mesh(g, material);
      m.castShadow = m.receiveShadow = true;
      group.add(m);
    }
    shoreline(xyz, idx, part);
    add(xyz, colors, rock, idx);
    add(canopy, green, leaves);
    scene.add(group);
    sections.push(group);
  }
  const shoreTex = new T.DataTexture(shore, 384, 1184, T.RedFormat);
  shoreTex.magFilter = shoreTex.minFilter = T.LinearFilter;
  shoreTex.wrapT = T.RepeatWrapping;
  shoreTex.needsUpdate = true;
  const position = (z) =>
    sections.forEach((g, i) => {
      g.position.z = -(i + 8 * Math.ceil((z - 60 - i * 37) / 296)) * 37;
      const d = -g.position.z - z;
      g.visible = d < 191 && d > -59;
    });
  return { position, shoreTex };
}
