import * as THREE from './assets/three.module.js';
import {PaperCSSRenderer} from './compat-renderer.js';
import {solveFold,parameters as P} from './mechanics.js';
import {bookConfig as C} from './book-config.js';
import {paperMaterial,paperGrain,inkTooth,spineScore} from './paper-material.js';
const host=document.querySelector('#scene'),slider=document.querySelector('#opening'),percent=document.querySelector('#percent');
let renderer;
const probe=document.createElement('canvas');
if(probe.getContext('webgl2')){try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch(e){renderer=new PaperCSSRenderer();}}else renderer=new PaperCSSRenderer();
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;host.appendChild(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.1,100);scene.add(new THREE.HemisphereLight(0xf1f3f5,0x707c82,.95));
const sun=new THREE.DirectionalLight(0xfff5e6,2.65);sun.position.set(-4,9,7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:30});sun.shadow.bias=-.0004;sun.shadow.normalBias=.015;sun.shadow.radius=4;scene.add(sun);
const fill=new THREE.DirectionalLight(0xdce7ef,.65);fill.position.set(7,4,-6);scene.add(fill);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.24}));ground.rotation.x=-Math.PI/2;ground.position.y=-.24;ground.receiveShadow=true;scene.add(ground);
const book=new THREE.Group();scene.add(book);
const paperMat=paperMaterial({color:0xf1ede5,roughness:.94});const edgeMat=paperMaterial({color:0xd8d2c7,roughness:1});const coverMat=paperMaterial({color:0x192e37,roughness:.95});
function canvasTexture(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');draw(ctx,w,h);inkTooth(ctx,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);return t;}
const grain=paperGrain;
function paperTexture(side){return canvasTexture(840,1140,(c,w,h)=>{grain(c,w,h,side==='left'?'#eeeae1':'#f2eee6');spineScore(c,w,h,side);c.fillStyle='#857660';c.font='19px Georgia';c.fillText(side==='left'?'FIELD NOTES / 01':'COLLECTED MOMENTS',65,65);c.fillStyle='#493f32';if(side==='left'){c.font='54px Georgia';c.fillText(C.englishLines[0],80,190);c.fillText(C.englishLines[1],80,253);c.strokeStyle='#9b5140';c.lineWidth=2;c.beginPath();c.moveTo(85,287);c.lineTo(410,287);c.stroke();c.font='28px "Songti SC", serif';c.fillText(C.pageTitle,90,370);c.font='22px "Songti SC", serif';C.pageLines.forEach((s,i)=>c.fillText(s,90,430+i*42));c.save();c.translate(225,830);c.rotate(-.08);c.fillStyle='#dfd1b4';c.fillRect(-125,-65,260,130);c.setLineDash([7,5]);c.strokeStyle='#a38f6e';c.strokeRect(-113,-53,236,106);c.setLineDash([]);c.fillStyle='#74664f';c.font='18px Georgia';c.fillText(C.paperNote,-100,3);c.restore();}else{c.save();c.translate(545,210);c.rotate(.04);c.fillStyle='#855144';c.font='21px Georgia';c.fillText(C.rightHeading,-140,0);c.restore();c.fillStyle='#88745f';c.font='21px "Songti SC", serif';c.fillText(C.rightCaption,385,940);}c.strokeStyle='rgba(66,119,130,.17)';c.lineWidth=5;for(let j=0;j<3;j++){c.beginPath();c.moveTo(50,970+j*28);c.bezierCurveTo(230,935+j*28,490,1005+j*28,790,970+j*28);c.stroke();}c.fillStyle='#978c7a';c.font='17px Georgia';c.fillText(side==='left'?'01':'02',side==='left'?65:740,1080);});}
function box(w,h,d,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.castShadow=true;m.receiveShadow=true;return m;}
function surface(w,d,texture){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),paperMaterial({map:texture,roughness:.92,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.receiveShadow=true;return m;}
const pages=[];
for(const side of [-1,1]){const g=new THREE.Group();g.position.x=side*P.gap;book.add(g);const cover=box(P.pageWidth+.12,.10,P.pageDepth+.15,coverMat);cover.position.set(side*P.pageWidth/2,-.115,0);g.add(cover);const block=box(P.pageWidth,.075,P.pageDepth,edgeMat);block.position.set(side*P.pageWidth/2,-.032,0);g.add(block);const leaf=surface(P.pageWidth,P.pageDepth,paperTexture(side===-1?'left':'right'));leaf.position.set(side*P.pageWidth/2,.01,0);g.add(leaf);for(let i=0;i<5;i++){const stripe=box(P.pageWidth,.004,P.pageDepth+.008,paperMat);stripe.position.set(side*P.pageWidth/2,-.012-i*.011,0);g.add(stripe);}pages.push(g);}
const outerTitle=canvasTexture(700,900,(c,w,h)=>{grain(c,w,h,'#315e66');c.strokeStyle='#b78f63';c.lineWidth=2;c.strokeRect(65,65,w-130,h-130);c.fillStyle='#dcc39d';c.textAlign='center';c.font='28px Georgia';c.fillText('PAPER MEMORIES',w/2,250);c.font='60px "Songti SC",serif';c.fillText('纸 间',w/2,410);c.font='20px Georgia';c.fillText('a collection of little moments',w/2,485);c.fillText('VOL. 01',w/2,710);});
const coverLabel=surface(P.pageWidth,.96*P.pageDepth,outerTitle);coverLabel.rotation.x=Math.PI/2;coverLabel.position.set(P.pageWidth/2,-.169,0);pages[1].add(coverLabel);
// Keep the surfer and board intact. The whole cutout hinges along its foam base
// on the right page; two folded paper links support it from behind.
const standee=new THREE.Group();standee.position.set(2.15,.052,.25);pages[1].add(standee);
const cutout=new THREE.Mesh(new THREE.PlaneGeometry(3.55,3.0),paperMaterial({transparent:true,opacity:0,side:THREE.DoubleSide}));cutout.position.y=1.5;cutout.castShadow=true;cutout.receiveShadow=true;standee.add(cutout);
const photoMeshes=[cutout];
const supports=[1.15,3.15].map(x=>({x,lower:box(.06,.75,.018,edgeMat),upper:box(.06,.75,.018,edgeMat)}));
for(const link of supports){pages[1].add(link.lower,link.upper);}
function placeLink(mesh,a,b){mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());}
function foldSupports(angle){for(const link of supports){const a=new THREE.Vector3(link.x,.052,-.75),b=new THREE.Vector3(link.x,.052+Math.cos(angle),.25+Math.sin(angle));const dy=b.y-a.y,dz=b.z-a.z,d=Math.hypot(dy,dz),h=Math.sqrt(Math.max(0,.75*.75-d*d/4));const elbow=d<.0001?new THREE.Vector3(link.x,.052,0):new THREE.Vector3(link.x,(a.y+b.y)/2-dz/d*h,(a.z+b.z)/2+dy/d*h);placeLink(link.lower,a,elbow);placeLink(link.upper,elbow,b);}}
const imageEl=new Image();imageEl.onload=()=>{
 const photo=canvasTexture(imageEl.width,imageEl.height,(c,w,h)=>c.drawImage(imageEl,0,0,w,h));
 cutout.material=paperMaterial({map:photo,transparent:true,alphaTest:.12,roughness:.97,side:THREE.FrontSide});
 const backTexture=canvasTexture(imageEl.width,imageEl.height,(c,w,h)=>{c.drawImage(photo.image,0,0);c.globalCompositeOperation='source-in';c.fillStyle='#e4d9c4';c.fillRect(0,0,w,h);});
 const back=new THREE.Mesh(cutout.geometry,paperMaterial({map:backTexture,transparent:true,alphaTest:.12,roughness:1,side:THREE.DoubleSide}));back.position.z=-.008;cutout.add(back);
};imageEl.onerror=()=>{document.querySelector('#failure').textContent='主体剪纸未能加载，请检查素材路径。';document.querySelector('#failure').hidden=false;};imageEl.src='assets/subject-cutout.png';
const ticket=surface(1.55,.87,canvasTexture(620,350,(c,w,h)=>{grain(c,w,h,'#e1c5a1');c.strokeStyle='#96734c';c.setLineDash([6,5]);c.strokeRect(15,15,w-30,h-30);c.fillStyle='#794537';c.font='25px Georgia';c.fillText(C.ticketHeading,35,65);c.fillStyle='#5b4a36';c.font='54px Georgia';c.fillText(C.ticketTitle,35,160);c.font='21px sans-serif';c.fillText(C.ticketDetail,35,210);c.fillText(C.ticketNote,35,285);}));ticket.position.set(2.72,.031,1.05);ticket.rotation.z=.11;pages[1].add(ticket);
const tapeMaterial=paperMaterial({color:0xbc8b50,transparent:true,opacity:.55,roughness:1,side:THREE.DoubleSide});for(const z of [.62,1.48]){const tape=new THREE.Mesh(new THREE.PlaneGeometry(.55,.19),tapeMaterial);tape.rotation.x=-Math.PI/2;tape.rotation.z=-.22;tape.position.set(2.6,.046,z);pages[1].add(tape);}
// The whole standee folds onto its carrying page while the page closes.
let current=1,target=1,auto=false,lastTime=0,autoPhase=0;
function pose(value){const f=solveFold(value);pages[0].rotation.z=-f.theta;pages[1].rotation.z=f.theta;pages[0].position.x=-f.pageGap;pages[1].position.x=f.pageGap;
 const standeeAngle=-(1-value)*Math.PI/2;standee.rotation.x=standeeAngle;foldSupports(standeeAngle);
 slider.value=Math.round(value*1000);percent.value=Math.round(value*100)+'%';document.querySelector('#toggle').textContent=value<.5?'打开手帐':'收起手帐';document.body.classList.toggle('folding',value<.78);book.userData.fold=f;
}
let yaw=0,elevation=.48,distance=12.4;const aim=new THREE.Vector3(0,.68,0);let cameraTween=null;
document.querySelector('.wordmark').firstChild.textContent=C.bookTitle;
document.querySelector('.page-index div').firstChild.textContent=C.pageTitle;
document.querySelector('.page-index small').textContent=C.pageSubtitle;
document.querySelector('#photoDialog img').alt=C.imageAlt;
document.querySelector('#photoDialog p').textContent=C.imageCaption;
function updateCamera(){const narrow=host.clientWidth<700;const d=distance*(narrow?1.75:1);camera.position.set(aim.x+d*Math.sin(yaw)*Math.cos(elevation),aim.y+d*Math.sin(elevation),aim.z+d*Math.cos(yaw)*Math.cos(elevation));camera.lookAt(aim);if(!narrow)camera.setViewOffset(host.clientWidth,host.clientHeight,-host.clientWidth*.08,0,host.clientWidth,host.clientHeight);else camera.clearViewOffset();}
function resize(){const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();updateCamera();}new ResizeObserver(resize).observe(host);
function stopAuto(){auto=false;document.querySelector('#play').textContent='自动演示';}
slider.addEventListener('input',()=>{stopAuto();target=current=Number(slider.value)/1000;pose(current);});
document.querySelector('#toggle').onclick=()=>{stopAuto();target=current>=.5?0:1;};
document.querySelector('#play').onclick=()=>{auto=!auto;autoPhase=Math.acos(2*current-1);document.querySelector('#play').textContent=auto?'暂停演示':'自动演示';};
const views={front:[0,.48],side:[1.48,.38],top:[.1,1.38]};function setView(name){cameraTween={from:[yaw,elevation],to:views[name],start:performance.now()};document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('selected',b.dataset.view===name));}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));document.querySelector('#reset').onclick=()=>{distance=12.4;setView('front');};
let drag=null;host.addEventListener('pointerdown',e=>{if(e.target!==host&&!renderer.domElement.contains(e.target))return;drag={x:e.clientX,y:e.clientY,yaw,elevation,moved:false};cameraTween=null;host.setPointerCapture(e.pointerId);});host.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true;yaw=drag.yaw-dx*.006;elevation=Math.max(.2,Math.min(1.48,drag.elevation+dy*.006));updateCamera();});
const ray=new THREE.Raycaster();host.addEventListener('pointerup',e=>{if(!drag)return;if(!drag.moved&&current>.7){const r=host.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);if(ray.intersectObjects(photoMeshes,false).length)document.querySelector('#photoDialog').showModal();}drag=null;});host.addEventListener('pointercancel',()=>drag=null);host.addEventListener('wheel',e=>{e.preventDefault();distance=Math.max(9.6,Math.min(23,distance+e.deltaY*.012));updateCamera();},{passive:false});
document.querySelector('#closePhoto').onclick=()=>document.querySelector('#photoDialog').close();document.querySelector('#photoDialog').addEventListener('click',e=>{if(e.target===e.currentTarget)e.currentTarget.close();});
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function tick(time){const dt=Math.min((time-lastTime)/1000,.05);lastTime=time;if(auto){autoPhase+=dt*.65;current=target=(1+Math.cos(autoPhase))/2;}else if(Math.abs(current-target)>.00005){current=reduce?target:current+(target-current)*(1-Math.exp(-dt*5));}else current=target;pose(current);if(cameraTween){const t=reduce?1:Math.min(1,(time-cameraTween.start)/600);const e=t*t*(3-2*t);yaw=cameraTween.from[0]+(cameraTween.to[0]-cameraTween.from[0])*e;elevation=cameraTween.from[1]+(cameraTween.to[1]-cameraTween.from[1])*e;updateCamera();if(t===1)cameraTween=null;}renderer.render(scene,camera);requestAnimationFrame(tick);}resize();pose(1);requestAnimationFrame(tick);
if(document.modelContext?.registerTool){const lifecycle=new AbortController();try{Promise.resolve(document.modelContext.registerTool({name:'set_book_opening',description:'Set the visible book opening from 0 (closed) to 100 (open), pausing automatic playback.',inputSchema:{type:'object',properties:{percent:{type:'number',minimum:0,maximum:100}},required:['percent'],additionalProperties:false},annotations:{readOnlyHint:false},execute(input){if(typeof input?.percent!=='number'||!Number.isFinite(input.percent)||input.percent<0||input.percent>100)throw new Error('percent must be between 0 and 100');stopAuto();target=current=input.percent/100;pose(current);return {percent:input.percent};}},{signal:lifecycle.signal})).catch(()=>{});}catch{}window.addEventListener('pagehide',()=>lifecycle.abort(),{once:true});}
