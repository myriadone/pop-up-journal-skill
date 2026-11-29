import {vFoldPose} from './v-fold-kinematics.js';
// Four-wall, open-top rhombic prism. Square footprint only when anchor=diagonal.
// Roof and unequal rectangular footprint are NOT solved by this mechanism.
export function boxFoldPose(leftAngle,rightAngle,config){
 const v=vFoldPose(leftAngle,rightAngle,config),z=config.rootZ??0;
 const add=(a,b)=>a.map((x,i)=>x+b[i]);
 const base=[[0,0,0],v.left,add(v.left,v.right),v.right];
 const points=base.concat(base.map(x=>add(x,v.ridge))).map(x=>add(x,[0,0,z]));
 const faces=base.map((_,i)=>[i,(i+1)%4,(i+1)%4+4,i+4]);
 return {...v,points,faces};
}
