import {vFoldPose} from './v-fold-kinematics.js';
// One intact photo card on the right wing. A small left gusset drives the
// shared bottom ridge; only the gusset folds across the spine, never the person.
export function singleCardPose(leftAngle,rightAngle,{width,rise,diagonal,supportSpan,supportHeight}){
 if(!(width>diagonal&&diagonal>0&&rise>0&&supportSpan>0&&supportHeight>0&&supportHeight<rise))throw new RangeError('Invalid intact card dimensions');
 const anchor=Math.sqrt(width*width-diagonal*diagonal);
 const fold=vFoldPose(leftAngle,rightAngle,{anchor,diagonal,rise});
 const scaled=(v,k)=>v.map(n=>n*k),add=(a,b)=>a.map((n,i)=>n+b[i]);
 const left=scaled(fold.left,supportSpan/anchor),gussetRidge=scaled(fold.ridge,supportHeight/rise);
 return {...fold,anchor,card:[[0,0,0],fold.right,add(fold.right,fold.ridge),fold.ridge],gusset:[[0,0,0],left,gussetRidge],left,gussetRidge};
}
