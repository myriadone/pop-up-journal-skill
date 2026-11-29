import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const source=await readFile(new URL('../assets/closed-box-kinematics.js',import.meta.url),'utf8');
const {closedBoxPose,stackedBoxPose}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=a=>Math.hypot(...a),near=(a,b)=>assert(Math.abs(a-b)<1e-9);
const single={halfWidth:.5,height:1.35,depth:1,rootZ:0};
const base={halfWidth:.65,height:.6,depth:1.8,rootZ:0};
const upper={halfWidth:.3,height:1.2,depth:.5,rootZ:0};
const samples=[];let poses=0;
for(let i=0;i<=720;i++)for(const gamma of [0,-.6,.6]){
 const opening=Math.PI*i/720,left=Math.PI/2+opening/2+gamma,right=Math.PI/2-opening/2+gamma;
 const boxes=[closedBoxPose(left,right,single),...stackedBoxPose(left,right,base,upper)];
 for(const [j,p] of boxes.entries()){
  const config=[single,base,{...upper,rootHeight:base.height}][j];
  for(const f of p.faces){const q=f.ids.map(i=>p.points[i]),u=sub(q[1],q[0]),v=sub(q[3],q[0]);
   near(len(u),f.size[0]);near(len(v),f.size[1]);near(dot(u,v),0);
   near(len(sub(q[2],q[1])),f.size[1]);near(len(sub(q[2],q[3])),f.size[0]);
   near(len(sub(q[2],q[0])),Math.hypot(...f.size));
  }
  // Check local wedge/closed storage; symmetric coordinate frame rotates with page bisector.
  for(const [x,y,z] of p.coords){const actualY=y+(config.rootHeight??0);
   assert(actualY*Math.cos(p.theta)-Math.abs(x)*Math.sin(p.theta)>=-1e-9);
   assert(Math.abs(z+(config.rootZ??0))<=2.85);
   assert(Math.abs(x*Math.cos(p.theta))+Math.abs(actualY*Math.sin(p.theta))<=4.2);
   if(i===0)near(x,0);
  }
  // Direct page/roof anchor membership.
  for(const [corner,angle] of [[0,left],[2,left],[1,right],[3,right]]){
   const root=[-Math.sin(gamma)*(config.rootHeight??0),Math.cos(gamma)*(config.rootHeight??0),0];
   near(dot(sub(p.points[corner],root),[-Math.sin(angle),Math.cos(angle),0]),0);
  }
  // No self crossing at positive opening: side planes bound X;
  // end bellows occupy exterior Z slabs; roof halves occupy interior Z, above backbone.
  if(i>0){const a=config.halfWidth,s=Math.sin(p.theta);
   for(const id of [12,13])assert(p.coords[id][2]<=-config.depth/2+1e-9);
   for(const id of [14,15])assert(p.coords[id][2]>=config.depth/2-1e-9);
   near(p.coords[13][2],-config.depth/2-a*s);
  }
  poses++;
 }
 // Nested geometry: all upper vertices inside lower side planes and end bellows envelope.
 const lower=boxes[1],top=boxes[2],ct=Math.cos(lower.theta),st=Math.sin(lower.theta);
 for(const [x,y,z] of top.coords){assert(Math.abs(x)<base.halfWidth*ct+1e-9);
  assert(Math.abs(z)<base.depth/2);
  // Above the V-shaped lower roof (upper origin is at its center crease).
  assert(y*ct-Math.abs(x)*st>=-1e-9);
 }
 if(gamma===0&&i%12===0)samples.push({opening:opening*180/Math.PI,single:boxes[0],stack:boxes.slice(1)});
}
// Mesh topology: every moving panel edge remains a complete shared hinge or explicit free edge.
const ref=closedBoxPose(Math.PI,0,single),edges=new Map();
for(const f of ref.faces)for(let i=0;i<4;i++){const ids=[f.ids[i],f.ids[(i+1)%4]].sort((a,b)=>a-b).join('-');edges.set(ids,(edges.get(ids)??0)+1);}
assert.equal(edges.get('10-11'),3); // two roof halves and central backbone.
for(const e of ['0-4','1-5','2-6','3-7','12-13','14-15'])assert.equal(edges.get(e),2);
console.log(JSON.stringify({passed:true,poses,facesPerBox:9,scope:'ideal rigid closed boxes, symmetric/asymmetric poses, constrained two-level stack; finite thickness and physical stability not verified'}));
if(process.argv[2])await writeFile(process.argv[2],JSON.stringify(samples));
