import * as T from './assets/three.module.js';
import {makeFireworks} from './fireworks.js';
import {FirefliesSystem} from './fireflies-system.js';
export function performanceFor({book,cam,texture,host,css},spec,photos){
 const root=new T.Group();book.add(root);root.position.fromArray(spec.anchor||[0,0,-1]);let age=0,run=false,k=-1;
 const type=spec.type, owned=[];
 const fire=type==='fireworks'?makeFireworks(root,{capacity:1800}):null;
 const overlay=fire&&css?document.createElement('canvas'):null;
 if(overlay){overlay.setAttribute('aria-hidden','true');overlay.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';host.append(overlay)}
 const ctx=overlay?.getContext('2d');
 const flies=type==='fireflies'?new FirefliesSystem(root,{bank:()=>({far:-.8,near:.8}),surface:()=>.03,count:28,css,canvasTexture:texture}):null;
 function plane(w,h,mat){const m=new T.Mesh(new T.PlaneGeometry(w,h),mat);root.add(m);owned.push(m);return m}
 const snow=type==='snow'?Array.from({length:32},(_,i)=>{let m=plane(.034,.034,new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}));m.position.x=Math.sin(i*78.31)*2.5;m.position.z=Math.sin(i*45);return m}):[];
 const screen=type==='projection'?plane(3.2,1.8,new T.MeshBasicMaterial({side:T.DoubleSide})):null;
 if(screen)screen.position.y=1.35;
 const maps=(photos||[]).map(im=>{let m=texture(720,405,(c,w,h)=>{c.fillStyle='#171822';c.fillRect(0,0,w,h);let s=Math.min(w/im.width,h/im.height);c.drawImage(im,(w-im.width*s)/2,(h-im.height*s)/2,im.width*s,im.height*s)});return m});
 function stop(){run=false;age=0;k=-1;root.visible=false;fire?.reset();flies?.reset();if(ctx)ctx.clearRect(0,0,overlay.width,overlay.height);delete document.body.dataset.performance}
 stop();
 return {get running(){return run},start(){stop();run=true;root.visible=true;document.body.dataset.performance=type},stop,step(dt){if(!run)return false;age+=dt;fire?.update(dt,true);flies?.update(age,Math.min(1,age/2),cam,host.clientHeight);
 snow.forEach((m,i)=>{m.position.y=2.4-((age*.64+i*.413)%2.4);m.quaternion.copy(cam.quaternion)});
 if(screen){const j=Math.min(maps.length-1,Math.floor(age/(spec.interval||.7)));if(j!==k){screen.material.map=maps[j];screen.material.needsUpdate=true;k=j}}
 if(fire&&age>12)stop();return true},paint(){
  if(!run||!ctx)return;
  const w=host.clientWidth,h=host.clientHeight;
  if(overlay.width!==w||overlay.height!==h){overlay.width=w;overlay.height=h}
  fire.paintFallback(ctx,w,h,cam);
 },dispose(){stop();overlay?.remove();fire?.dispose();flies?.dispose();for(const m of owned){m.geometry.dispose();m.material.dispose()}maps.forEach(m=>m.dispose());root.removeFromParent()}};
}
