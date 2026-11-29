import assert from 'node:assert/strict';
import {singleCardPose} from '../assets/single-card-kinematics.js';
const config={width:3.4,rise:3.4*866/1115,diagonal:1.08,supportSpan:.8,supportHeight:.30};
const length=v=>Math.hypot(...v),sub=(a,b)=>a.map((n,i)=>n-b[i]),dot=(a,b)=>a.reduce((v,n,i)=>v+n*b[i],0);
let poses=0,previous=null;
for(let i=0;i<=1440;i++){
 const opening=i/1440*Math.PI,fold=singleCardPose(Math.PI/2+opening/2,Math.PI/2-opening/2,config);
 assert(Math.abs(length(fold.right)-config.width)<1e-9);assert(Math.abs(length(fold.ridge)-config.rise)<1e-9);
 assert(Math.abs(dot(fold.right,fold.ridge))<1e-9);
 assert(Math.abs(length(sub(fold.card[2],fold.card[1]))-config.rise)<1e-9);
 assert(Math.abs(length(fold.left)-Math.hypot(config.supportSpan,config.supportSpan*config.diagonal/fold.anchor))<1e-9);
 assert(Math.abs(dot(fold.left,fold.gussetRidge))<1e-9);
 if(previous)for(let j=0;j<4;j++)assert(length(sub(fold.card[j],previous[j]))<.016,'Discontinuous intact card pose');
 previous=fold.card;poses++;
 if(i===0){const theta=Math.PI/2;for(const [x,y,z] of fold.card){const px=x*Math.cos(theta)+y*Math.sin(theta);assert(px>=-1e-9&&px<4.2);assert(Math.abs(z+.25)<2.85);}}
}
for(let i=0;i<=720;i++){const a=i/720*Math.PI;singleCardPose(Math.PI-a,0,config);singleCardPose(Math.PI,a,config);poses+=2;}
console.log(JSON.stringify({passed:true,poses,scope:'Intact card rigid dimensions, shared gusset fold, continuous opening and close footprint; finite paper thickness not verified'}));
