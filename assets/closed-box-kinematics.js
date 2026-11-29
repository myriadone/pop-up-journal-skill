// Parallel box-fold: two side walls, four bellows end panels,
// two roof halves and a central backbone. Ideal zero-thickness model.
export function closedBoxPose(leftAngle,rightAngle,{halfWidth:a,height:h,depth:d,rootZ:z=0,rootHeight:r=0}){
 if(!(a>0&&h>0&&d>0&&r>=0)||![a,h,d,z,r,leftAngle,rightAngle].every(Number.isFinite))throw new RangeError('Invalid box dimensions or page angles');
 const opening=leftAngle-rightAngle;
 if(opening<-1e-10||opening>Math.PI+1e-10)throw new RangeError('Page opening must be 0..PI');
 const theta=(Math.PI-Math.max(0,Math.min(Math.PI,opening)))/2;
 const gamma=(leftAngle+rightAngle)/2-Math.PI/2;
 const c=Math.cos(theta),s=Math.sin(theta),cg=Math.cos(gamma),sg=Math.sin(gamma);
 const world=([x,y,k])=>[cg*x-sg*(y+r),sg*x+cg*(y+r),k+z];
 const coords=[
 [-a*c,a*s,-d/2],[a*c,a*s,-d/2],[-a*c,a*s,d/2],[a*c,a*s,d/2],
 [-a*c,a*s+h,-d/2],[a*c,a*s+h,-d/2],[-a*c,a*s+h,d/2],[a*c,a*s+h,d/2],
 [0,0,-d/2],[0,0,d/2],[0,h,-d/2],[0,h,d/2],
 [0,a*s,-d/2-a*s],[0,a*s+h,-d/2-a*s],
 [0,a*s,d/2+a*s],[0,a*s+h,d/2+a*s]
 ];
 const faces=[
 {name:'left-wall',ids:[0,2,6,4],size:[d,h]},
 {name:'right-wall',ids:[1,3,7,5],size:[d,h]},
 {name:'left-roof',ids:[4,6,11,10],size:[d,a]},
 {name:'right-roof',ids:[5,7,11,10],size:[d,a]},
 {name:'front-left',ids:[0,12,13,4],size:[a,h]},
 {name:'front-right',ids:[1,12,13,5],size:[a,h]},
 {name:'back-left',ids:[2,14,15,6],size:[a,h]},
 {name:'back-right',ids:[3,14,15,7],size:[a,h]},
 {name:'backbone',ids:[8,9,11,10],size:[d,h]}
 ];
 return {opening,theta,gamma,coords,points:coords.map(world),faces};
}
// Upper box is carried by the two real roof halves, sharing their spine.
export function stackedBoxPose(leftAngle,rightAngle,base,upper){
 if(!(upper.halfWidth<base.halfWidth))throw new RangeError('Upper anchors must fit inside lower roof halves');
 if(!(Math.abs(upper.rootZ??0)+upper.depth/2+upper.halfWidth<base.depth/2))throw new RangeError('Upper bellows swept envelope must stay inside lower end walls');
 const bottom=closedBoxPose(leftAngle,rightAngle,base);
 const top=closedBoxPose(leftAngle,rightAngle,{...upper,rootZ:(base.rootZ??0)+(upper.rootZ??0),rootHeight:(base.rootHeight??0)+base.height});
 return [bottom,top];
}
