import * as THREE from './assets/three.module.js';
const gate=(a,b,x)=>THREE.MathUtils.smoothstep(x,a,b);
const fliesAt=2.7;
export function reedSeaTwilight(t){
 return {dusk:gate(0,.9,t)*(1-gate(.95,3.8,t)),night:gate(0,3.8,t),moonRise:gate(.55,4.4,t),moonGlow:gate(.75,3.9,t),fireflies:gate(fliesAt,5.6,t)};
}
// Both the flight envelope and the sloped water surface come from the scene that owns the particles.
export class FirefliesSystem {
 constructor(parent,{bank,surface,count=44,css=false,canvasTexture,companion=null,paperHint=null,forestPath=null}){
  this.root=new THREE.Group();this.root.name='ReedSeaFireflies';parent.add(this.root);
  const riverCount=count;count+=forestPath?.count??0;
  this.bank=bank;this.surface=surface;this.companion=companion;
  let seed=4913;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  this.agents=Array.from({length:count},(_,i)=>({x:-3.05+6.10*(i+random())/riverCount,side:i%2,river:i<riverCount&&i%3===0,forest:i>=riverCount,
   wake:random()*5.6,phase:random()*6.28,speed:.27+random()*.52,height:.20+random()*.48,
   size:.025+random()*.023,light:0,position:new THREE.Vector3()}));
  if(forestPath){
   this.agents.slice(riverCount).forEach((a,i)=>{a.x=-3.11+6.22*(i+.5)/forestPath.count;a.path=forestPath;});
  }
  if(companion){
   // Reassign three nearby non-reflecting flies; the overall population stays fixed.
   const routes=[{x:-.25,y:.30,z:.10},{x:.27,y:.42,z:.10},{x:-.38,y:.15,z:.26}];
   this.agents.filter(a=>a.side&&!a.river&&!a.forest)
    .sort((a,b)=>Math.abs(a.x-companion.x)-Math.abs(b.x-companion.x))
    .slice(0,routes.length).forEach((a,i)=>{a.route=routes[i];});
  }
  if(paperHint){
   const hint=this.agents.filter(a=>!a.river&&!a.route&&!a.forest).sort((a,b)=>Math.abs(a.x-paperHint.x)-Math.abs(b.x-paperHint.x))[0];
   if(hint)hint.paperHint=paperHint;
  }
  const g=new THREE.BufferGeometry();
  this.positions=new THREE.BufferAttribute(new Float32Array(count*3),3).setUsage(THREE.DynamicDrawUsage);
  this.levels=new THREE.BufferAttribute(new Float32Array(count),1).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position',this.positions);g.setAttribute('level',this.levels);
  g.setAttribute('diameter',new THREE.Float32BufferAttribute(this.agents.map(a=>a.size),1));
  const mat=new THREE.ShaderMaterial({uniforms:{viewport:{value:900}},transparent:true,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,
   vertexShader:`attribute float level, diameter; uniform float viewport; varying float vLevel;
   void main(){vLevel=level;vec4 p=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*p;
   gl_PointSize=clamp(diameter*viewport*projectionMatrix[1][1]/max(0.1,-p.z),2.0,20.0);}`,
   fragmentShader:`varying float vLevel;void main(){float r=length(gl_PointCoord-0.5)*2.0;
   float core=exp(-r*r*18.0),halo=exp(-r*r*4.5)*(1.0-smoothstep(0.6,1.0,r));
   gl_FragColor=vec4(mix(vec3(.61,.78,.20),vec3(1.,.93,.58),core),vLevel*(core*.83+halo*.16));
   #include <colorspace_fragment>
   }`});
  this.points=new THREE.Points(g,mat);this.points.frustumCulled=false;this.points.visible=!css;this.root.add(this.points);
  this.glow=canvasTexture(64,64,(c)=>{const r=c.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff5af');r.addColorStop(.16,'#e3ed85dd');r.addColorStop(.39,'#c0de5370');r.addColorStop(1,'#b9d75b00');c.fillStyle=r;c.fillRect(0,0,64,64);});
  const patch=(w,h,name)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:this.glow,transparent:true,depthWrite:false,toneMapped:false}));m.name=name;this.root.add(m);return m;};
  this.cards=css?this.agents.map(a=>patch(a.size*2.3,a.size*2.3,'Firefly')):[];
  this.reflections=Array.from({length:8},()=>patch(.094,.035,'FireflyWaterGlint'));
  this.bounces=Array.from({length:4},()=>{const l=new THREE.PointLight(0xdce88d,0,.36,2);this.root.add(l);return l;});
  this.rotation=new THREE.Quaternion();this.reset();
 }
 reset(){this.root.visible=false;this.alive=0;this.levels.array.fill(0);this.levels.needsUpdate=true;for(const l of this.bounces)l.intensity=0;}
 update(t,strength,camera,viewport){
  if(strength<=.001){if(this.root.visible)this.reset();return;}
  this.root.visible=true;this.alive=0;this.points.material.uniforms.viewport.value=viewport;
  if(this.cards.length){this.root.getWorldQuaternion(this.rotation).invert().multiply(camera.quaternion);}
  for(let i=0;i<this.agents.length;i++){
   const a=this.agents[i],age=Math.max(0,t-fliesAt-a.wake),drift=gate(.35,6,age),p=a.phase,s=a.speed;
   let x=a.x+drift*(.20*Math.sin(age*s+p)+.12*Math.sin(age*.41+p*2));
   const {far,near}=this.bank(x);
   // Agents hatch beside a bank, then move inward without crossing any reed facet.
   const reach=a.river?.46:.11;
   const u=.055+drift*reach*(.68+.25*Math.sin(age*s*.81+p));
   let z=THREE.MathUtils.lerp(far,near,a.side?1-u:u);
   const surface=this.surface(x,z);
   let y=surface+.12+a.height*drift+drift*(.075*Math.sin(age*s*1.7+p)+.06*Math.cos(age*.37+p*2));
   if(a.forest){
    z=-1.50+(i%3-1)*.20+.12*Math.sin(age*.58+p);
    y=a.path.baseY(x)+.38+(i%4)*.23+drift*.15*Math.cos(age*.92+p);
   }
   if(a.route){
    const subject=this.companion,route=a.route,approach=gate(.6,5.8,age);
    const startX=subject.x+route.x*1.35;
    x=THREE.MathUtils.lerp(startX,subject.x+route.x,approach)+approach*.054*Math.sin(age*s+p);
    z=THREE.MathUtils.lerp(this.bank(startX).near+.09,subject.z+route.z,approach)+approach*.06*Math.sin(age*s*.83+p);
    y=subject.baseY()+THREE.MathUtils.lerp(.30,route.y,approach)+approach*.058*Math.sin(age*s*1.27+p*2);
   }
   if(a.paperHint){
    const note=a.paperHint,period=19,pass=(age+3)%period,hop=gate(3,8,pass)*(1-gate(9,13,pass));
    x=THREE.MathUtils.lerp(x,note.x+.20*Math.sin(pass),hop);
    z=THREE.MathUtils.lerp(z,note.z-.16+.085*(pass-7),hop);
    y=THREE.MathUtils.lerp(y,note.baseY()+.21+.068*Math.sin(pass*1.1),hop);
   }
   const pulse=Math.pow(.5+.5*Math.sin(age*(1.7+s*2.8)+p),2.3);
   const light=gate(0,1.75,age)*strength*(.14+.86*pulse)*(a.route ? .72 : 1);
   a.position.set(x,y,z);a.light=light;if(light>.015)this.alive++;
   this.positions.setXYZ(i,x,y,z);this.levels.setX(i,light);
   if(this.cards[i]){const m=this.cards[i];m.visible=light>.015;m.position.copy(a.position);m.quaternion.copy(this.rotation);m.material.opacity=light;}
  }
  this.positions.needsUpdate=this.levels.needsUpdate=true;
  for(let i=0;i<this.bounces.length;i++){const a=this.agents[Math.floor((i+.5)*this.agents.length/this.bounces.length)];const l=this.bounces[i];l.position.copy(a.position);l.intensity=a.route?0:a.light*.044;}
  const swimmers=this.agents.filter(a=>a.river);
  for(let i=0;i<this.reflections.length;i++){const m=this.reflections[i],a=swimmers[Math.floor(i*swimmers.length/this.reflections.length)];if(!a){m.visible=false;continue;}
   const {x,y,z}=a.position,water=this.surface(x,z);
   m.position.set(x,water+.005,z);m.rotation.x=-Math.PI/2+Math.atan2(this.surface(x,z-.1)-water,.1);
   m.visible=a.light>.015;m.material.opacity=a.light*.25*Math.exp(-(y-water)*2.8);m.scale.x=.85+.15*Math.sin(t*2+a.phase);
  }
 }
 dispose(){this.reset();this.root.removeFromParent();const textures=new Set([this.glow]);this.root.traverse(m=>{m.geometry?.dispose();m.material?.dispose();});for(const t of textures)t.dispose();}
}
