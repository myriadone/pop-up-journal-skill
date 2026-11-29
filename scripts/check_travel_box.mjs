import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../assets/closed-box-kinematics.js',import.meta.url),'utf8');
const {stackedBoxPose}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const C=JSON.parse(await readFile(new URL('../references/travel-box-config.json',import.meta.url),'utf8'));
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
let poses=0;
for(let i=0;i<=720;i++)for(const gamma of [-Math.PI/2,0,Math.PI/2]){
 const opening=Math.PI*i/720,L=Math.PI/2+opening/2+gamma,R=Math.PI/2-opening/2+gamma;
 for(const [level,b] of stackedBoxPose(L,R,C.base,C.upper).entries()){
  for(const [x,y,z] of b.coords){assert(Math.abs(z+C.base.rootZ)<=2.85);assert(Math.abs(x)+y+(level?C.base.height:0)<=4.2+1e-9);}
  for(const f of b.faces){const q=f.ids.map(i=>b.points[i]),u=sub(q[1],q[0]),v=sub(q[3],q[0]);
   assert(Math.abs(Math.hypot(...u)-f.size[0])<1e-9);assert(Math.abs(Math.hypot(...v)-f.size[1])<1e-9);assert(Math.abs(dot(u,v))<1e-9);
  }poses++;
 }
}
assert(C.carrierFaces.left.backside);assert(!C.carrierFaces.right.backside);assert.equal(C.spread,1);
console.log(JSON.stringify({passed:true,poses,scope:'configured spread-2 ideal geometry; runtime leaf, photo and view checks still required'}));
