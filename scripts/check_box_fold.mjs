import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
// Import as data URLs so the skill works without package.json type=module.
const asset=new URL('../assets/',import.meta.url);
const v=await readFile(new URL('v-fold-kinematics.js',asset),'utf8');
const src=(await readFile(new URL('box-fold-kinematics.js',asset),'utf8')).replace("'./v-fold-kinematics.js'",JSON.stringify('data:text/javascript;base64,'+Buffer.from(v).toString('base64')));
const {boxFoldPose}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=a=>Math.hypot(...a),near=(a,b)=>assert(Math.abs(a-b)<1e-9);
const configs=[{anchor:.5,diagonal:.5,rise:1.6,rootZ:-.9},{anchor:.32,diagonal:.32,rise:.65,rootZ:.8}];
let checks=0;const samples=[];
for(let i=0;i<=720;i++){
 const opening=Math.PI*i/720,left=Math.PI/2+opening/2,right=Math.PI/2-opening/2;
 const boxes=configs.map(c=>boxFoldPose(left,right,c));
 for(let b=0;b<boxes.length;b++){
  const p=boxes[b],c=configs[b];
  near(dot(p.left,[-Math.sin(left),Math.cos(left),0]),0);
  near(dot(p.right,[-Math.sin(right),Math.cos(right),0]),0);
  for(const f of p.faces){
   const q=f.map(i=>p.points[i]),u=sub(q[1],q[0]),v=sub(q[3],q[0]);
   near(len(u),Math.hypot(c.anchor,c.diagonal));near(len(v),c.rise);near(dot(u,v),0);
   near(len(sub(q[2],q[1])),c.rise);near(len(sub(q[2],q[3])),len(u));
  }
  // All vertices remain in the opening page wedge, above both carrying planes.
  for(const [x,y,z] of p.points){assert(Number.isFinite(x+y+z));assert(z>=-2.85&&z<=2.85);
   assert(y*Math.cos(p.theta)-Math.abs(x)*Math.sin(p.theta)>=-1e-9);
   // Distance along either carrying plane never exceeds half-page width.
   assert(Math.abs(x*Math.cos(p.theta))+Math.abs(y*Math.sin(p.theta))<=4.2+1e-9);
  }
  if(i===0)for(const q of p.points)near(q[0],0);
  if(i===720){near(dot(p.left,p.right),0);near(p.ridge[1],c.rise);}
  checks++;
 }
 // Disjoint Z slabs guarantee no collision between these two independent boxes.
 assert(Math.max(...boxes[0].points.map(p=>p[2]))<Math.min(...boxes[1].points.map(p=>p[2])));
 if(i%12===0)samples.push({opening:opening*180/Math.PI,boxes});
}
console.log(JSON.stringify({poses:checks,passed:true,scope:'ideal zero-thickness open-top square boxes; adjacent independent blocks; no roofs or stacking'}));
if(process.argv[2])await writeFile(process.argv[2],JSON.stringify(samples));
