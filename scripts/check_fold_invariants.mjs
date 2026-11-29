// Run after changing the ideal V-fold solver or its representative parameters.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../assets/v-fold-kinematics.js',import.meta.url),'utf8');
const {vFoldPose,curledMargin}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const patterns=[
 {anchor:1.55,diagonal:.55,rise:2.10,rootZ:-.45},
 {anchor:1.72,diagonal:.44,rise:1.74,rootZ:-.72},
 {anchor:.48,diagonal:.18,rise:1.06,rootZ:1.15}
];
const norm=v=>Math.hypot(...v),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} differs from ${b}`);
let poses=0;
function check(left,right,p){
 const f=vFoldPose(left,right,p);near(norm(f.ridge),p.rise);
 for(const [u,angle,side] of [[f.left,left,-1],[f.right,right,1]]){
  near(norm(u),Math.hypot(p.anchor,p.diagonal));near(dot(u,f.ridge),0);
  near(u[0],p.anchor*Math.cos(angle));near(u[1],p.anchor*Math.sin(angle));near(u[2],p.diagonal);
  // The ridge must remain on the inward side of both supporting page planes.
  assert.ok(dot(f.ridge,[-side*Math.sin(angle),side*Math.cos(angle),0])>=-1e-8);
  for(const v of [[0,0,0],u,f.ridge,u.map((x,i)=>x+f.ridge[i])])assert.ok(Math.abs(v[2]+p.rootZ)<=2.85+1e-8);
 }
 if(f.opening<1e-8){const outward=[Math.cos(right),Math.sin(right),0];for(const u of [f.left,f.right])assert.ok(dot(u,outward)+dot(f.ridge,outward)<=4.2+1e-8);}
 poses++;
}
for(let i=0;i<=100;i++)for(const p of patterns){
 const theta=(1-i/100)*Math.PI/2,angle=i/100*Math.PI;
 check(Math.PI-theta,theta,p); // Whole-book opening and closure.
 check(Math.PI,angle,p);check(angle,0,p); // Outgoing and incoming spreads.
}
for(let i=0;i<=100;i++){
 const k=.28*Math.sin(i/100*Math.PI);assert.deepEqual(curledMargin(1.72,0,k),[1.72,0]);
 for(let x=2.05;x<4.2;x+=.02){const a=curledMargin(x,0,k),b=curledMargin(x+.001,0,k);assert.ok(Math.abs(Math.hypot(b[0]-a[0],b[1]-a[1])-.001)<1e-8);}
}
console.log(`PASS: ${poses} ideal rigid-fold poses; page crease attachment, lengths, page-side containment, closed footprint and outer-margin arc length. Browser visibility and finite-thickness paper collisions require separate checks.`);
