import * as THREE from './starter/assets/three.module.js';

export const smoothGate=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
// All dimensions are relative to a page, in BookSpace. No screen coordinates.
export function makeMagicLayer(bookSpace,parameters){
 const root=new THREE.Group();root.name='MagicLayer';bookSpace.add(root);
 const width=parameters.pageWidth,depth=parameters.pageDepth;
 const groups=[new THREE.Group(),new THREE.Group(),new THREE.Group()];
 const envelopes=[{x:width*.60,y:[width*.55,width*.76],z:depth*.35},null,{x:width*.37,y:[.35,2.85],z:depth*.30}];
 groups.forEach((g,i)=>{g.name='MagicSpread'+i;g.userData.spread=i;root.add(g);g.visible=false;});
 function wingTexture(){const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;const c=canvas.getContext('2d');
  c.fillStyle='#f7f3e8';c.beginPath();c.moveTo(5,72);c.bezierCurveTo(80,5,190,18,249,57);c.bezierCurveTo(193,44,106,70,5,95);c.closePath();c.fill();
  c.strokeStyle='#c2c3bd';c.lineWidth=2;c.beginPath();c.moveTo(12,79);c.quadraticCurveTo(130,35,240,55);c.stroke();
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;return t;}
 const wingMap=wingTexture(),gulls=[];
 for(let i=0;i<3;i++){
  const bird=new THREE.Group(),materials=[];
  const body=new THREE.Mesh(new THREE.BoxGeometry(.055,.035,.19),new THREE.MeshStandardMaterial({color:0xf9f5e9,roughness:.82,transparent:true,opacity:0,depthWrite:false}));bird.add(body);materials.push(body.material);
  const wings=[];
  for(const side of [-1,1]){const hinge=new THREE.Group();hinge.position.x=side*.025;bird.add(hinge);
   const mat=new THREE.MeshStandardMaterial({map:wingMap,transparent:true,alphaTest:.08,opacity:0,depthWrite:false,roughness:.9,side:THREE.DoubleSide});
   const mesh=new THREE.Mesh(new THREE.PlaneGeometry(.43,.22),mat);mesh.rotation.x=-Math.PI/2;mesh.position.x=side*.20;mesh.rotation.y=side<0?Math.PI:0;hinge.add(mesh);wings.push({hinge,side});materials.push(mat);
  }
  bird.scale.setScalar(i===0?1:i===1?.78:.66);bird.userData.magicActor=true;groups[0].add(bird);gulls.push({bird,wings,materials,phase:i*2.094});
 }
 const confetti=[];
 for(let i=0;i<7;i++){const mat=new THREE.MeshStandardMaterial({color:[0xc6aa77,0xad837b,0x8ba3a0][i%3],roughness:1,side:THREE.DoubleSide,transparent:true,opacity:0,depthWrite:false});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(.055,.10),mat);mesh.userData.magicActor=true;groups[2].add(mesh);confetti.push(mesh);}
 const strengths=[0,0,0],clocks=[0,0,0];
 let mode='light',lastSpread=-1,latestOpening=0;
 return {root,groups,gulls,confetti,envelopes,strengths,clocks,
  setMode(next){if(!['static','light','full'].includes(next))throw new RangeError('Unknown motion mode');mode=next;},
  update(dt,{opening,spread,turning=false}){
   latestOpening=opening;dt=Math.min(.05,Math.max(0,dt));
   for(let i=0;i<3;i++){
    const wanted=mode!=='static'&&!turning&&spread===i?smoothGate(.78,.98,opening):0;
    // Fade old page away; reveal is deliberately slower than the paper motion.
    const tau=wanted>strengths[i]?1.05:.20;
    strengths[i]+=(wanted-strengths[i])*(1-Math.exp(-dt/tau));
    if(strengths[i]<.001&&wanted===0)strengths[i]=0;
    groups[i].visible=strengths[i]>.001&&(i===0||i===2);
    if(groups[i].visible)clocks[i]+=dt*(mode==='full'?1:.55);
   }
   for(let i=0;i<gulls.length;i++){
    const {bird,wings,materials,phase}=gulls[i],t=clocks[0],p=t*.18+phase;
    bird.visible=mode==='full'||i<2;
    bird.position.set(Math.cos(p)*width*.43,width*(.60+i*.035)+Math.sin(p*1.7)*.10,Math.sin(p)*depth*.20);
    bird.rotation.y=Math.atan2(-Math.sin(p)*width*.43,Math.cos(p)*depth*.20);bird.rotation.z=Math.sin(p)*.06;
    for(const {hinge,side} of wings)hinge.rotation.z=side*Math.sin(t*2.7+phase)*.20;
    for(const mat of materials)mat.opacity=strengths[0];
   }
   for(let i=0;i<confetti.length;i++){
    const mesh=confetti[i],t=clocks[2],p=t*.22+i*1.7;
    mesh.position.set(Math.sin(p)*width*.29,1.65+Math.sin(p*.67+i)*.86,Math.cos(p*.83)*depth*.23);
    mesh.rotation.set(p*.7,p*.5,Math.sin(p)*.6);mesh.material.opacity=strengths[2]*.65;mesh.visible=mode==='full'||i<3;
   }
   lastSpread=spread;
  },
  snapshot(){return {mode,opening:latestOpening,spread:lastSpread,strengths:[...strengths],actors:groups.map(g=>g.children.filter(m=>m.visible).map(m=>m.position.toArray()))};}
 };
}
