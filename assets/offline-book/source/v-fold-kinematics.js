// Rigid V-fold driven by the actual outward angles of its two carrying pages.
// The two diagonal page creases share O; the ridge is perpendicular to both.
export function vFoldPose(leftAngle,rightAngle,{anchor:a,diagonal:d,rise:h}){
 const opening=Math.max(0,Math.min(Math.PI,leftAngle-rightAngle));
 const theta=(Math.PI-opening)/2,gamma=(leftAngle+rightAngle)/2-Math.PI/2;
 const c=Math.cos(theta),s=Math.sin(theta),cg=Math.cos(gamma),sg=Math.sin(gamma);
 const rotate=([x,y,z])=>[cg*x-sg*y,sg*x+cg*y,z];
 const den=Math.hypot(d,a*s);
 return {opening,theta,gamma,width:Math.hypot(a,d),
  left:rotate([-a*c,a*s,d]),right:rotate([a*c,a*s,d]),
  ridge:rotate([0,h*d/den,-h*a*s/den])};
}
// Bend only the outer margin: the mechanism's diagonal glue creases stay rigid.
export function curledMargin(x,y,curvature,start=2.05){
 if(x<=start||Math.abs(curvature)<1e-8)return [x,y];
 const arc=x-start;return [start+Math.sin(curvature*arc)/curvature,y-(1-Math.cos(curvature*arc))/curvature];
}
