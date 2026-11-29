import {performanceFor} from './interactions.js';
import * as T from './assets/three.module.js';
import {PaperCSSRenderer} from './compat-renderer.js';
import {paperMaterial,paperGrain,memoryPrintMaterial} from './paper-material.js';
import {singleCardPose} from './single-card-kinematics.js';

const $=id=>document.getElementById(id), data=JSON.parse($('book-data').textContent), spreads=data.spreads;
const host=$('scene'), W=3.9,D=5.25, PI=Math.PI, TAU=2*PI, ease=v=>v*v*(3-2*v), clamp=v=>Math.max(0,Math.min(1,v));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene=new T.Scene(), book=new T.Group(), cam=new T.PerspectiveCamera(38,1,.1,80);
scene.add(book);
let renderer;
try{renderer=new T.WebGLRenderer({alpha:true,antialias:true});}catch{renderer=new PaperCSSRenderer();}
host.dataset.renderer=renderer instanceof PaperCSSRenderer?'css':'webgl';host.append(renderer.domElement);
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
scene.add(new T.HemisphereLight(0xfffaf0,0xa49f9a,1.4));
const sun=new T.DirectionalLight(0xffeee1,2);sun.position.set(-5,9,7);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:1,far:24});sun.shadow.normalBias=.012;scene.add(sun);
const shadow=new T.Mesh(new T.PlaneGeometry(75,75),new T.ShadowMaterial({color:0x293e56,opacity:.22}));shadow.rotation.x=-PI/2;shadow.position.y=-.24;shadow.receiveShadow=true;scene.add(shadow);
function canvas(w,h){const el=document.createElement('canvas');el.width=w;el.height=h;return el}
function tex(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function texture(w,h,draw){const el=canvas(w,h);draw(el.getContext('2d'),w,h);return tex(el)}
function prepareImage(src){if(!src)return Promise.resolve(null);return new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(Error('有一张图片打不开'));im.src=src})}
function line(c,s,x,y,max){c.fillText(s,x,y,max)}
function paperMap(spread,side,image){return texture(720,970,(c,w,h)=>{
 const left=side==='left';paperGrain(c,w,h,left?'#f2ece0':'#faf4e8');
 const grad=c.createLinearGradient(left?w:0,0,left?w-125:125,0);grad.addColorStop(0,'#7e654137');grad.addColorStop(1,'#7e654100');c.fillStyle=grad;c.fillRect(0,0,w,h);
 if(!spread)return;
 c.fillStyle='#877557';c.font='17px Georgia';line(c,spread.kicker||'',72,81,576);
 c.strokeStyle='#baa387';c.beginPath();c.moveTo(72,106);c.lineTo(648,106);c.stroke();
 if(left){c.fillStyle='#333a48';c.font='41px "Songti SC",serif';line(c,spread.title,72,205,576);}
 if(image){
  const scale=Math.min(530/image.width,344/image.height),iw=image.width*scale,ih=image.height*scale;
  const [dx,dy]=spread[side+'ImageOffset']||[0,0];
  const x=(w-iw)/2+dx,y=(left?428:383)-ih/2+dy;
  c.fillStyle='#fff9ec';c.fillRect(x-12,y-12,iw+24,ih+31);
  c.drawImage(image,x,y,iw,ih);
 }
 const items=spread[side]||[];
 if(items.length){
  c.save();c.translate(left?80:65,left?617:744);c.rotate(left?-.025:.012);c.fillStyle=left?'#ede3d0':'#dfe8e4';c.fillRect(-12,-12,586,Math.max(80,items.length*35+24));c.fillStyle='#514739';c.font='25px "Songti SC",serif';items.forEach((s,i)=>line(c,s,11,23+i*35,547));c.restore();
 }
 c.fillStyle='#806c53';c.font='16px Georgia';line(c,left?'LEFT / PAPER JOURNAL':'RIGHT / PAPER JOURNAL',72,927,576);
 });}
function plate(w,h,mat){const m=new T.Mesh(new T.PlaneGeometry(w,h),mat);m.receiveShadow=true;return m}
function box(w,h,d,mat){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.castShadow=m.receiveShadow=true;return m}
function ink(map,opts={}){return memoryPrintMaterial({map,...opts})}
const coverMat=paperMaterial({color:data.coverColor,map:null}),edge=paperMaterial({color:0xcdbaa3});
const lid=new T.Group(), base=new T.Group();book.add(lid,base);
for(const [g,side] of [[lid,-1],[base,1]]){
 const board=box(W+.15,.09,D+.17,coverMat);board.position.set(side*W/2,-.118,0);g.add(board);
 const stack=box(W,.069,D,edge);stack.position.set(side*W/2,-.033,0);g.add(stack);
}
function coverMap(image){return texture(640,860,(c,w,h)=>{
 paperGrain(c,w,h,data.coverColor);c.translate(w,h);c.rotate(PI);if(image){const scale=Math.max(w/image.width,h/image.height);const iw=image.width*scale,ih=image.height*scale;c.drawImage(image,(w-iw)/2,(h-ih)/2,iw,ih);return}c.strokeStyle='#eadcc084';c.strokeRect(37,40,w-74,h-80);c.textAlign='center';c.fillStyle='#fbecd6';c.font='60px "Songti SC",serif';line(c,data.title,w/2,374,w-118);
 c.font='18px Georgia';line(c,data.coverCaption||'',w/2,444,w-118);
});}
const outside=plate(W+.14,D+.16,ink(coverMap(null)));outside.rotation.x=PI/2;outside.position.set(-W/2,-.166,0);lid.add(outside);
function face(carrier,s,back,leftCover=false){
 const m=plate(W,D,ink(paperMap(s,back||leftCover?'left':'right')));
 m.position.set(leftCover?-W/2:W/2,back?-.006:.006,0);
 m.rotation.x=back?PI/2:-PI/2;if(back)m.rotation.z=PI;
 carrier.add(m);return m;
}
const leaves=Array.from({length:spreads.length},()=>new T.Group());
leaves.forEach(leaf=>book.add(leaf));
const faces=spreads.map((s,i)=>[face(i?leaves[i-1]:lid,s,!!i,!i),face(leaves[i],s,false)]);
const Vec=(a)=>new T.Vector3(...a), basis=new T.Matrix4();
function align(mesh,u,v){
 const x=u.clone().normalize(),y=v.clone().normalize(),n=new T.Vector3().crossVectors(x,y).normalize();
 mesh.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,n));mesh.position.copy(u).add(v).multiplyScalar(.5);
}
function buildStandee(image,opts){
 const width=2.65, rise=image?width*Math.max(.48,Math.min(1.06,image.height/image.width)):1.77;
 const p={width,rise,diagonal:.73,supportSpan:.66,supportHeight:.32};
 const group=new T.Group();book.add(group);
 const print=texture(750,Math.round(750*rise/width),(c,w,h)=>{
  c.beginPath();c.moveTo(8,11);for(let x=22;x<=w-12;x+=14)c.lineTo(x,9+((x*13)%11)*.56);
  c.lineTo(w-9,14);c.lineTo(w-8,h-9);for(let x=w-14;x>=8;x-=14)c.lineTo(x,h-8-((x*7)%19)*.32);c.closePath();c.clip();
  paperGrain(c,w,h,'#f4eee0');
  if(image){
   const scale=Math.min((w-36)/image.width,(h-34)/image.height),dw=image.width*scale,dh=image.height*scale;
   c.drawImage(image,(w-dw)/2,(h-dh)/2,dw,dh);
  }else{
   c.setLineDash([11,7]);c.strokeStyle='#a99b83';c.lineWidth=2;c.strokeRect(34,31,w-68,h-62);
   c.fillStyle='#7c705d';c.textAlign='center';c.font='39px "Songti SC",serif';c.fillText('替换为你的照片',w/2,h/2);
  }
 });
 const card=plate(width,rise,ink(print,{side:T.FrontSide,transparent:true,alphaTest:.1}));card.castShadow=true;group.add(card);
 const reverse=plate(width,rise,paperMaterial({color:0xebddc6}));reverse.rotation.y=PI;reverse.position.z=-.008;card.add(reverse);
 const sw=p.supportSpan*width/Math.sqrt(width*width-p.diagonal*p.diagonal);
 const triangle=texture(150,75,(c,w,h)=>{c.fillStyle='#e4d6ba';c.beginPath();c.moveTo(w,0);c.lineTo(w,h);c.lineTo(0,h);c.fill()});
 const wing=plate(sw,p.supportHeight,ink(triangle,{side:T.DoubleSide,transparent:true,alphaTest:.12}));group.add(wing);
 return {pose(l,r,on,height){
  const s=singleCardPose(l,r,p);
  group.visible=on&&s.opening>.003;
  group.position.set(-Math.sin(r)*.025,height+Math.cos(r)*.025,.26);
  align(card,Vec(s.right),Vec(s.ridge));
  const v=Vec(s.gussetRidge),u=Vec(s.left);align(wing,u.clone().negate(),v);wing.position.copy(u).add(v).multiplyScalar(.5);
 }};
}
function flat(w,d,mat,x,y,z,group){
 const m=plate(w,d,mat);m.rotation.x=-PI/2;m.position.set(x,y,z);group.add(m);return m;
}
function buildPull(leaf,opts){
 const group=new T.Group();leaf.add(group);
 const note=flat(1.66,1.11,ink(texture(480,320,(c,w,h)=>{
  paperGrain(c,w,h,'#eecda4');c.fillStyle='#744c37';c.font='27px "Songti SC",serif';
  (opts.message||[]).forEach((s,i)=>line(c,s,113,112+i*33,342));
 })),1.38,.028,-.2,group);
 const sleeve=box(1.76,.024,1.26,paperMaterial({color:0xcb9c7c}));sleeve.position.set(1.28,.045,-.2);group.add(sleeve);
 flat(1.71,1.22,ink(texture(400,285,(c,w,h)=>{
  paperGrain(c,w,h,'#bf866b');c.strokeStyle='#efd7b7';c.setLineDash([5,8]);c.strokeRect(13,13,w-26,h-26);c.fillStyle='#fff0d8';c.textAlign='center';c.font='30px "Songti SC",serif';line(c,opts.label||'拉出留言',w/2,152,350);
 })),1.28,.059,-.2,group);
 const handle=box(.32,.023,.42,paperMaterial({color:0xa66555}));group.add(handle);
 // Pivot at P, with two fixed lengths. The moving slider pin drives the rocker.
 const rocker=box(.98,.018,.064,paperMaterial({color:0xaf7660})),rod=box(1.10,.016,.050,paperMaterial({color:0x7b5244}));
 const pivot=box(.14,.024,.14,paperMaterial({color:0x6d493d}));
 const stem=box(.06,.013,1.11,paperMaterial({color:0xa66555}));group.add(rocker,rod,pivot,stem);
 function bar(mesh,ax,az,bx,bz,y){mesh.position.set((ax+bx)/2,y,(az+bz)/2);mesh.rotation.y=-Math.atan2(bz-az,bx-ax)}
 return {motion:0,goal:0,pose(l,r,on){
  group.visible=on;
  const reach=1.36*this.motion;
  note.position.x=1.30+reach;handle.position.set(2.26+reach,.033,-.2);
  const px=1.69,pz=1.07,sx=2.08+reach,sz=.93;
  stem.position.set(sx,.027,.39);
  const dx=sx-px,dz=sz-pz,d=Math.hypot(dx,dz),a=(.98**2-1.10**2+d*d)/(2*d),b=Math.sqrt(Math.max(0,.98**2-a*a));
  const qx=px+(a*dx-b*dz)/d,qz=pz+(a*dz+b*dx)/d;
  pivot.position.set(px,.025,pz);bar(rocker,px,pz,qx,qz,.022);bar(rod,qx,qz,sx,sz,.025);
 }};
}
const preview=spreads.findIndex(s=>s.id===data.previewSpread);
let index=Math.max(0,preview),amount=preview<0?0:1,target=amount,turn=null,pending=0,auto=false,autoClock=0,last=0;
const views={angle:['斜上方',.12,.62,13.6],front:['正面',0,.31,15.3],side:['侧面',1.19,.48,14.3],top:['俯视',0,1.53,14.0]};
let camera=[...views.angle.slice(1)], cameraGoal=[...camera], view='angle', dirty=true;
let pointer=null;
const controls=['toggle','play','opening','prev','next'];
function setView(v){view=v;cameraGoal=v==='detail'?customView():views[v].slice(1);markViews();dirty=true}
function customView(){const t=spreads[index].mechanism?.detailView;return t?[t.yaw,t.elevation,t.distance]:views.angle.slice(1)}
function markViews(){for(const b of $('views').children)b.setAttribute('aria-pressed',String(b.dataset.view===view))}
function addButton(parent,text,onclick){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=onclick;parent.append(b);return b}
function fillViews(){
 const el=$('views');el.replaceChildren();
 for(const [k,[label]] of Object.entries(views))addButton(el,label,()=>setView(k)).dataset.view=k;
 const detail=spreads[index].mechanism?.detailView;if(detail)addButton(el,detail.label,()=>setView('detail')).dataset.view='detail';
 if(view==='detail')setView('angle');markViews();
}
const effectLabels={snow:'开启雪景',fireflies:'观看萤火虫',fireworks:'放烟花',projection:'打开投影'};
let fx, projectionImages=[],hintTimer,seenHint=false;
function effectLabel(s){return s.effect.buttonLabel||effectLabels[s.effect.type]}
function dismissHint(){clearTimeout(hintTimer);$('read-hint').hidden=true}
function updatePage(){
 dismissHint();fx?.dispose(); fx=null;
 const s=spreads[index];$('chapter').hidden=!(s.showTitle??data.showTitles??true);$('edition').textContent='立体手账 · '+s.title;
 $('kicker').textContent=s.kicker||'';$('kicker').hidden=!s.kicker;
 const title=$('chapter-title');title.textContent=s.title;
 if(s.titleImage){const im=new Image();im.alt=s.title;im.onload=()=>{if(index===spreads.indexOf(s)){const art=document.createElement('span');art.className='title-art';art.setAttribute('role','img');art.setAttribute('aria-label',s.title);art.style.aspectRatio=im.naturalWidth+'/'+im.naturalHeight;art.style.maskImage='url('+s.titleImage+')';title.replaceChildren(art)}};im.src=s.titleImage}
 const actions=$('actions');actions.replaceChildren();const m=s.mechanism;
 if(m?.type==='pull-tab'){const b=addButton(actions,m.label||'拉出留言',()=>{dismissHint();stopAuto();const p=mechanisms[index];p.goal=1-p.goal;refresh()});b.id='pull';}
 if(s.effect){fx=performanceFor({book,cam,texture,host,css:renderer instanceof PaperCSSRenderer},s.effect,projectionImages[index]);
 const b=addButton(actions,effectLabel(s),()=>{dismissHint();stopAuto();if(fx.running)fx.stop();else fx.start();dirty=true;refresh()});b.id='scene-action';}
 fillViews();refresh();
}
function refresh(){
 const active=!turn&&amount>.64;
 const hints=$('actions').childElementCount>0;
 if(!seenHint&&hints&&amount>=.96&&target>=.96&&!turn&&!pending&&!auto&&preview<0){
  seenHint=true;$('read-hint').hidden=false;hintTimer=setTimeout(dismissHint,3500);
 }
 if(!active||pending||target<.96)dismissHint();
 const heading=active&&(spreads[index].showTitle??data.showTitles??true);const eb=$('scene-action');if(eb){eb.disabled=!!pending||!!turn||amount<.96;eb.textContent=fx.running?'结束互动':effectLabel(spreads[index]);eb.setAttribute('aria-pressed',String(fx.running))}
 $('chapter').classList.toggle('show',heading);
 $('chapter').setAttribute('aria-hidden',String(!heading));
 $('actions').hidden=!(active&&$('actions').childElementCount);
 $('prev').disabled=!!turn||!!pending||index===0;$('next').disabled=!!turn||!!pending||index===spreads.length-1;
 $('position').textContent=[index+1,spreads.length].map(x=>String(x).padStart(2,'0')).join(' / ');
 $('opening').disabled=!!turn||!!pending;$('toggle').disabled=!!turn||!!pending;
 const deg=Math.round(amount*180);
 $('opening').value=deg;$('angle').value=deg+'°';$('toggle').textContent=(target>=.5?'收起':'打开')+'手账';$('play').disabled=!!turn||!!pending;$('play').textContent=auto?'暂停演示':'自动演示';
 const p=$('pull'),m=mechanisms[index];if(p){const opts=spreads[index].mechanism;p.textContent=m.goal?(opts.closeLabel||'收回留言'):(opts.label||'拉出留言');p.setAttribute('aria-expanded',String(!!m.goal));p.disabled=amount<.96||target<.96;}
}
function stopAuto(){auto=false;autoClock=0}
function setOpening(v,immediate=false){
 const m=mechanisms[index];if(v<.96&&m?.goal){m.goal=0}
 if(v<.96)fx?.stop();target=v;if(immediate&&!(m?.motion>.005&&v<.96))amount=v;dirty=true;refresh();
}
function requestTurn(delta){
 const to=index+delta;if(turn||pending||to<0||to>=spreads.length)return;
 const m=mechanisms[index];if(m?.motion!==undefined)m.goal=0;
 fx?.stop();target=1;pending=delta;refresh();
}
function geometry(){
 const theta=(1-amount)*PI/2;
 book.rotation.z=-theta;book.position.x=-W/2*(1-amount);
 base.rotation.z=theta;lid.rotation.z=-theta;
 const angles=[],shifts=[];
 leaves.forEach((leaf,i)=>{
  let phi=i<index?1:0;
  if(turn&&i===turn.leaf)phi=turn.delta>0?ease(turn.t):1-ease(turn.t);
  const beta=theta+phi*(PI-2*theta);
  leaf.rotation.z=beta;
  // Thin offsets follow the normals of the physical leaves and never animate independently.
  const shift=-.010*(i<index?index-i-1:i-index);
  leaf.position.set(-Math.sin(beta)*.004,Math.cos(beta)*.004+shift,0);
  angles.push(beta);shifts.push(leaf.position.y);
 });
 const visible=new Set(turn?[index,index+turn.delta]:[index]);
 for(let i=0;i<spreads.length;i++){
  const on=visible.has(i);
  faces[i].forEach(f=>f.visible=on&&amount>.003);
  mechanisms[i]?.pose(i?angles[i-1]:PI-theta,angles[i],on&&amount>.003,shifts[i]);
 }
 // Blank paper stays on the non-participating stack, including under the lid.
}
function updateCamera(){
 const [yaw,el,dist]=camera,fit=Math.max(1,1.38/cam.aspect),r=dist*fit;
 const aim=new T.Vector3(0,.25,0);cam.position.set(r*Math.sin(yaw)*Math.cos(el),.25+r*Math.sin(el),r*Math.cos(yaw)*Math.cos(el));cam.lookAt(aim);
}
let mechanisms=[];
function frame(now){
 const dt=Math.min(.05,(now-last)/1000||0);last=now;
 const m=mechanisms[index];let moving=false;
 if(m?.motion!==undefined&&Math.abs(m.motion-m.goal)>1e-6){m.motion=reduce?m.goal:m.motion+Math.sign(m.goal-m.motion)*Math.min(Math.abs(m.goal-m.motion),dt*2.6);moving=true}
 if(Math.abs(amount-target)>1e-6&&!(m?.motion>.004&&target<.96)){
  amount=reduce?target:amount+Math.sign(target-amount)*Math.min(Math.abs(target-amount),dt*1.5);moving=true;
 }
 if(pending&&amount>=.999&&!(m?.motion>.004)){
  turn={delta:pending,leaf:pending>0?index:index-1,t:0};pending=0;
 }
 if(turn){
  turn.t=reduce?1:Math.min(1,turn.t+dt/1.02);moving=true;
  if(turn.t>=1){index+=turn.delta;turn=null;updatePage();}
 }
 if(auto&&!turn&&!pending&&amount===target){
  autoClock+=dt;
  if(amount<.96){autoClock=0;setOpening(1)}
  else if(autoClock>2.35){autoClock=0;if(index<spreads.length-1)requestTurn(1);else{stopAuto();setOpening(0)}}
 }
 for(let i=0;i<3;i++){const diff=cameraGoal[i]-camera[i];if(Math.abs(diff)>1e-5){camera[i]=reduce?cameraGoal[i]:camera[i]+diff*(1-Math.exp(-dt*9));moving=true}}
 if(fx?.step(dt))moving=true;
 if(dirty||moving){geometry();updateCamera();renderer.render(scene,cam);fx?.paint();refresh();dirty=false}
 requestAnimationFrame(frame);
}
$('name').textContent=data.title;$('subtitle').textContent=data.subtitle||'';document.title=data.title;
$('background').value=data.background||'sky';document.body.dataset.stage=$('background').value;
$('background').onchange=e=>{document.body.dataset.stage=e.target.value;sun.intensity=e.target.value==='dark'?1.45:2;dirty=true;};
$('reset').onclick=()=>setView('angle');
$('toggle').onclick=()=>{stopAuto();setOpening(target>=.5?0:1)};
$('opening').oninput=e=>{stopAuto();setOpening(+e.target.value/180,true)};
$('play').onclick=()=>{if(auto)stopAuto();else{auto=true;autoClock=0;if(target<.96)setOpening(1)}refresh()};
$('prev').onclick=()=>{stopAuto();requestTurn(-1)};
$('next').onclick=()=>{stopAuto();requestTurn(1)};
host.onpointerdown=e=>{pointer=[e.clientX,e.clientY];host.setPointerCapture(e.pointerId)};
host.onpointerup=host.onpointercancel=()=>{pointer=null};
host.onpointermove=e=>{if(!pointer)return;cameraGoal[0]-=(e.clientX-pointer[0])*.008;cameraGoal[1]=Math.max(.16,Math.min(1.55,cameraGoal[1]+(e.clientY-pointer[1])*.008));pointer=[e.clientX,e.clientY];view='';markViews()};
host.addEventListener('wheel',e=>{e.preventDefault();cameraGoal[2]=Math.max(7,Math.min(21,cameraGoal[2]+e.deltaY*.007));view='';markViews()},{passive:false});
function resize(){renderer.setSize(host.clientWidth,host.clientHeight);cam.aspect=host.clientWidth/Math.max(host.clientHeight,1);cam.updateProjectionMatrix();dirty=true}
new ResizeObserver(resize).observe(host);
for(const id of controls)$(id).disabled=true;
Promise.all([prepareImage(data.coverImage),...spreads.map(s=>Promise.all([
 prepareImage(s.mechanism?.type==='standee'?s.mechanism.image:null),prepareImage(s.leftImage),prepareImage(s.rightImage),Promise.all((s.effect?.photos||[]).map(prepareImage))
]))])
 .then(([cover,...images])=>{if(cover){outside.material.map.dispose();outside.material.map=coverMap(cover);outside.material.needsUpdate=true;}spreads.forEach((s,i)=>images[i].slice(1,3).forEach((im,j)=>{
 if(im){const m=faces[i][j].material;m.map.dispose();m.map=paperMap(s,j?'right':'left',im);m.needsUpdate=true;}
 }));projectionImages=images.map(row=>row[3]);mechanisms=spreads.map((s,i)=>s.mechanism?.type==='standee'?buildStandee(images[i][0],s.mechanism):s.mechanism?.type==='pull-tab'?buildPull(leaves[i],s.mechanism):null);resize();updatePage();requestAnimationFrame(frame)})
 .catch(e=>{$('error').hidden=false;$('error').textContent=e.message});
