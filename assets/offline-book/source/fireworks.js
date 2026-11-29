import * as THREE from './assets/three.module.js';
// Book-local, bounded particle pool. All particles retain ordinary depth testing.
export function makeFireworks(parent,{random=Math.random,capacity=5200}={}){
 const group=new THREE.Group();group.name='BookSpaceFireworks';parent.add(group);
 const positions=new Float32Array(capacity*3),colors=new Float32Array(capacity*3),sizes=new Float32Array(capacity),particles=[];
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));geometry.setAttribute('sparkColor',new THREE.BufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage));geometry.setAttribute('sparkSize',new THREE.BufferAttribute(sizes,1).setUsage(THREE.DynamicDrawUsage));geometry.setDrawRange(0,0);
 const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,uniforms:{pixelScale:{value:315}},vertexShader:`attribute vec3 sparkColor;attribute float sparkSize;uniform float pixelScale;varying vec3 tint;void main(){tint=sparkColor;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(sparkSize*pixelScale/max(1.,-p.z),1.8,19.);gl_Position=projectionMatrix*p;}`,fragmentShader:`varying vec3 tint;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float core=1.-smoothstep(.02,.45,r);float halo=pow(1.-r,2.8);gl_FragColor=vec4(mix(tint,tint*1.22,core),core*.63+halo*.37);}`});
 const tails=new THREE.BufferGeometry(),tailPos=new Float32Array(capacity*6),tailColor=new Float32Array(capacity*6);tails.setAttribute('position',new THREE.BufferAttribute(tailPos,3));tails.setAttribute('color',new THREE.BufferAttribute(tailColor,3));tails.setDrawRange(0,0);const tailMaterial=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.70,depthWrite:false,blending:THREE.AdditiveBlending});const lines=new THREE.LineSegments(tails,tailMaterial);lines.frustumCulled=false;group.add(lines);
 const points=new THREE.Points(geometry,material);points.frustumCulled=false;group.add(points);
 const lights=Array.from({length:3},()=>{const l=new THREE.PointLight(0xffd399,0,9,2);group.add(l);return l;});
 const uniforms={positions:{value:lights.map(()=>new THREE.Vector3())},energies:{value:new Float32Array(3)},colors:{value:lights.map(()=>new THREE.Color())}};
 let rockets=[],flashes=[],clock=0,next=0,running=false,burstCount=0,volley=0,firstBurstAt=null;
 const palette={chrysanthemum:new THREE.Color('#ffe1a0'),willow:new THREE.Color('#ffc471'),peony:new THREE.Color('#fda8b7'),crackle:new THREE.Color('#ffe9c4')};
 const profiles={
  chrysanthemum:{count:360,speed:2.14,life:2.35,drag:.54,trail:.15,size:.30},
  willow:{count:330,speed:1.73,life:3.5,drag:.26,trail:.42,size:.26},
  peony:{count:270,speed:1.59,life:2.25,drag:.56,trail:.11,size:.33},
  crackle:{count:255,speed:1.33,life:1.7,drag:.48,trail:.055,size:.32}
 };
 const opening=[
  ['chrysanthemum',-.77,5.07,-3.9,.68],['willow',1.72,4.35,-4.35,.69],
  ['peony',-2.45,4.01,-4.63,.69],['crackle',2.70,3.94,-5.0,.83]
 ];
 const follow=[
  [['willow',-1.82,4.76,-4.12,.68],['peony',.58,4.93,-4.47,.80],['crackle',2.60,4.38,-4.94,1.02]],
  [['chrysanthemum',1.52,5.05,-4.1,.68],['crackle',-2.4,4.03,-4.72,.76],['peony',-.48,4.08,-5.0,.96]],
  [['chrysanthemum',-.97,5.02,-4.4,.68],['willow',1.84,4.62,-4.68,.72],['peony',-2.6,4.07,-5.0,.96]]
 ];
 function particle(p,v,life,color,size,drag=.4,trail=0,gravity=.48,twinkle=false){if(particles.length<capacity)particles.push({p:p.clone(),v,life,max:life,color,size,drag,trail,gravity,twinkle,phase:random()*18});}
 function launch([kind,x,y,z,duration]){const target=new THREE.Vector3(x,y-(kind==='chrysanthemum'?1.23:.96),z),p=new THREE.Vector3(x*.83,.3,z+.33);rockets.push({p,v:target.clone().sub(p).divideScalar(duration),age:0,duration,target,color:palette[kind],kind});}
 function burst(r){
  burstCount++;if(firstBurstAt===null)firstBurstAt=clock;
  flashes.push({p:r.target.clone(),color:r.color,age:0});
  particle(r.target,new THREE.Vector3(),.21,r.color,1.28,0,0,0);
  const p=profiles[r.kind];
  for(let i=0;i<p.count;i++){
   const y=1-2*(i+.5)/p.count,a=i*2.39996323+random()*.14,s=Math.sqrt(1-y*y);
   const speed=p.speed*(r.kind==='chrysanthemum'?.79+random()*.33:.55+random()*.61);
   const tint=i%9===0?palette.crackle:r.color;
   particle(r.target,new THREE.Vector3(Math.cos(a)*s,y,Math.sin(a)*s).multiplyScalar(speed),p.life*(.73+random()*.32),tint,p.size*(.76+random()*.63),p.drag,p.trail*(.63+random()*.59),r.kind==='willow'?.47:.58,r.kind==='crackle'||i%11===0);
  }
 }
 function wishLight(){
  if(firstBurstAt===null)return {paper:0,focus:0};
  const t=clock-firstBurstAt,pulse=(age,hold,end)=>Math.max(0,Math.min(1,age/.12,(end-age)/(end-hold)));
  return {paper:pulse(t,.49,1.62)*.87,focus:pulse(t-.06,1.04,2.62)*.96};
 }
 function reset(){particles.length=0;rockets=[];flashes=[];clock=0;next=0;running=false;burstCount=0;volley=0;firstBurstAt=null;geometry.setDrawRange(0,0);tails.setDrawRange(0,0);for(let i=0;i<3;i++){lights[i].intensity=0;uniforms.energies.value[i]=0;}group.visible=false;}
 function update(dt,enabled,{full=false}={}){
  if(!enabled){if(running)reset();return;}group.visible=true;if(!running){running=true;opening.forEach(launch);next=1.62;}
  clock+=dt;if(clock>=next&&volley<(full?8:6)){follow[volley%follow.length].forEach(launch);volley++;next=clock+(full?1.08:1.39)+random()*.21;}
  for(const r of rockets){r.age+=dt;r.p.addScaledVector(r.v,dt);for(let j=0;j<3;j++)particle(r.p,new THREE.Vector3((random()-.5)*.08,-.25,0),.3+random()*.15,r.color,.17,.4,.11);if(r.age>=r.duration)burst(r);}
  rockets=rockets.filter(r=>r.age<r.duration);
  for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=dt;if(p.life<=0){particles.splice(i,1);continue;}p.v.multiplyScalar(Math.exp(-p.drag*dt));p.v.y-=p.gravity*dt;p.p.addScaledVector(p.v,dt);}
  flashes.forEach(f=>f.age+=dt);flashes=flashes.filter(f=>f.age<.8);
  for(let i=0;i<3;i++){const f=flashes[i],power=f?86*Math.exp(-f.age*6)*Math.min(1,f.age/.025):0,l=lights[i];l.intensity=power;if(f){l.position.copy(f.p);l.color.copy(f.color);uniforms.positions.value[i].copy(f.p);uniforms.colors.value[i].copy(f.color);}uniforms.energies.value[i]=power;}
  particles.forEach((p,i)=>{p.p.toArray(positions,i*3);const a=Math.min(1,p.life/.68)*Math.min(1,(p.max-p.life)/.045)*(p.twinkle?.38+.62*Math.pow(.5+.5*Math.sin(22*clock+p.phase),2):1);colors[i*3]=p.color.r*a;colors[i*3+1]=p.color.g*a;colors[i*3+2]=p.color.b*a;sizes[i]=p.size;for(let j=0;j<2;j++){const q=i*6+j*3,back=j?p.trail:0;tailPos[q]=p.p.x-p.v.x*back;tailPos[q+1]=p.p.y-p.v.y*back;tailPos[q+2]=p.p.z-p.v.z*back;tailColor[q]=p.color.r*a*(j?.12:1);tailColor[q+1]=p.color.g*a*(j?.12:1);tailColor[q+2]=p.color.b*a*(j?.12:1);}});
  tails.setDrawRange(0,particles.length*2);Object.values(tails.attributes).forEach(a=>a.needsUpdate=true);geometry.setDrawRange(0,particles.length);Object.values(geometry.attributes).forEach(a=>a.needsUpdate=true);
 }
 // The CSS 3D fallback cannot draw Points. Project the same particles onto
 // a background canvas, so the book and its paper objects still cover them.
 const screenMatrix=new THREE.Matrix4(),head=new THREE.Vector3(),tail=new THREE.Vector3();
 const cssColors=new Map(Object.values(palette).map(c=>[c,'#'+c.getHexString()]));
 function paintFallback(ctx,w,h,camera){
  ctx.clearRect(0,0,w,h);
  if(!particles.length)return;
  camera.updateMatrixWorld();group.updateWorldMatrix(true,false);
  screenMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(group.matrixWorld);
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let i=0;i<particles.length;i++){
   const p=particles[i];head.copy(p.p).applyMatrix4(screenMatrix);if(head.z< -1||head.z>1)continue;
   const x=(head.x*.5+.5)*w,y=(.5-head.y*.5)*h;
   if(x< -12||x>w+12||y< -12||y>h+12)continue;
   const color=cssColors.get(p.color),power=Math.min(1,p.life/.65)*Math.min(1,(p.max-p.life)/.05)*(p.twinkle?.46+.54*Math.pow(.5+.5*Math.sin(22*clock+p.phase),2):1);
   const r=Math.max(.75,p.size*h*.005);
   if(p.trail){tail.copy(p.p).addScaledVector(p.v,-p.trail).applyMatrix4(screenMatrix);ctx.globalAlpha=power*.41;ctx.strokeStyle=color;ctx.lineWidth=Math.min(2,r*.9);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo((tail.x*.5+.5)*w,(.5-tail.y*.5)*h);ctx.stroke();}
   ctx.globalAlpha=power*.75;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
 }
 reset();return {group,lights,uniforms,update,reset,wishLight,paintFallback,snapshot:()=>({running,clock,burstCount,particles:particles.length,rockets:rockets.length,flashes:flashes.length}),dispose(){reset();geometry.dispose();material.dispose();tails.dispose();tailMaterial.dispose();parent.remove(group);}};
}
// Add spatial flash response AFTER colour-preserving print shading. No exposure changes.
// Coordinates are book-local; normals/distance remain correct under camera orbit.
export function receiveFirelight(material,book,fireworks){
 const previous=material.onBeforeCompile;material.onBeforeCompile=shader=>{
  previous?.(shader);shader.uniforms.firePositions=fireworks.uniforms.positions;shader.uniforms.fireEnergy=fireworks.uniforms.energies;shader.uniforms.fireColors=fireworks.uniforms.colors;shader.uniforms.bookInverse={value:new THREE.Matrix4()};
  material.userData.flashShader=shader;
  shader.vertexShader='varying vec3 fireWorld;varying vec3 fireNormal;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n fireWorld=(modelMatrix*vec4(transformed,1.)).xyz;fireNormal=normalize(mat3(modelMatrix)*objectNormal);');
  shader.fragmentShader='varying vec3 fireWorld;varying vec3 fireNormal;uniform mat4 bookInverse;uniform vec3 firePositions[3];uniform float fireEnergy[3];uniform vec3 fireColors[3];\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight *= .70;vec3 fp=(bookInverse*vec4(fireWorld,1.)).xyz;vec3 fn=normalize(mat3(bookInverse)*fireNormal);float edge=0.;
#ifdef USE_MAP
edge=clamp(1.-min(min(texture2D(map,vMapUv+vec2(.002,0.)).a,texture2D(map,vMapUv-vec2(.002,0.)).a),min(texture2D(map,vMapUv+vec2(0.,.002)).a,texture2D(map,vMapUv-vec2(0.,.002)).a)),0.,1.);
#endif
vec3 flash=vec3(0.);for(int i=0;i<3;i++){vec3 delta=firePositions[i]-fp;float d2=dot(delta,delta);vec3 ld=normalize(delta);float facing=abs(dot(fn,ld));float rim=pow(1.-abs(dot(normalize(cameraPosition-fireWorld),normalize(fireNormal))),2.);float local=fireEnergy[i]/(1.+d2);flash+=fireColors[i]*local*(.12+.30*facing+.20*rim+.55*edge);}outgoingLight+=diffuseColor.rgb*min(flash,vec3(1.40));\n#include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=> 'memory-print-firelight-v3';
 material.userData.updateFirelight=()=>material.userData.flashShader?.uniforms.bookInverse.value.copy(book.matrixWorld).invert();
 material.needsUpdate=true;
}
