// Frontal V-fold: two rigid picture halves, each hinged to a diagonal on its page.
export const parameters={pageWidth:4.2,pageDepth:5.7,anchor:1.45,diagonal:.45,panelLength:2.6,panelWidth:Math.hypot(1.45,.45),gap:.018,surface:.018,baseZ:-.15};
export function solveFold(opening,p=parameters){
 const t=Math.min(1,Math.max(0,opening)),theta=(1-t)*Math.PI/2;
 const x=p.anchor*Math.cos(theta),y=p.anchor*Math.sin(theta);
 // v is perpendicular to BOTH page hinge directions (±x,y,diagonal).
 const ratio=y/p.diagonal,vy=1/Math.sqrt(1+ratio*ratio),vz=-ratio*vy;
 return {theta,x,y,vy,vz,rootX:.001,pageGap:p.surface*Math.sin(theta)+.001,rootY:p.surface*Math.cos(theta),opening:t};
}
