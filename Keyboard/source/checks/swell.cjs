// Run from the source folder with node checks/swell.cjs.
const assert = require("node:assert/strict");
const source = require("node:fs").readFileSync(require("node:path").join(__dirname,"../ui/hull.js"),"utf8");
const Swell = require("node:vm").runInNewContext(source + "\nSwell");
assert(Swell.waves.reduce((q,w)=>q+w.k*w.radius,0)<1);
let maxError=0, maxSlope=0, maxHorizontal=0;
for(let i=0;i<9000;i++){
  const u=Math.sin(i*1.18)*11, v=i/9, t=i*.07, e=1e-4;
  const a=Swell.displace(u,v,t), b=Swell.sample(a.x,a.z,t);
  maxError=Math.max(maxError, Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z));
  maxHorizontal=Math.max(maxHorizontal,Math.hypot(a.x-u,a.z-v));
  const c=Swell.displace(u,v,t+e), d=Swell.displace(u,v,t-e);
  for (const axis of ['x','y','z'])assert(Math.abs((c[axis]-d[axis])/(2*e)-a['v'+axis])<1e-6);
  const dx=(Swell.sample(a.x+e,a.z,t).y-Swell.sample(a.x-e,a.z,t).y)/(2*e);
  const dz=(Swell.sample(a.x,a.z+e,t).y-Swell.sample(a.x,a.z-e,t).y)/(2*e);
  maxSlope=Math.max(maxSlope,Math.hypot(dx-a.sx,dz-a.sz));
}
assert(maxHorizontal>.2 && maxError<1.1e-5 && maxSlope<.025);
console.log("9,000 samples", {maxError,maxSlope,maxHorizontal});
