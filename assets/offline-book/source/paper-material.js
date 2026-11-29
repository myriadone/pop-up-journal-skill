import * as THREE from './assets/three.module.js';
import {paperFiberData} from './paper-fibers.js';
const size=512;
function textureCanvas(transform){const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(size,size),raw=paperFiberData(size);for(let i=0;i<raw.length;i+=4){const v=transform(raw[i]);pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;pixels.data[i+3]=255;}ctx.putImageData(pixels,0,0);return canvas;}
const height=textureCanvas(v=>v),albedo=textureCanvas(v=>Math.min(255,228+(v-128)*.65));
function tiled(canvas,colorSpace=THREE.NoColorSpace){const t=new THREE.CanvasTexture(canvas);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1.5,2);t.colorSpace=colorSpace;return t;}
const tooth=tiled(height),paperBase=tiled(albedo,THREE.SRGBColorSpace),rough=tiled(textureCanvas(v=>228+(v-128)*.13));
export function paperMaterial(options={}){const mat=new THREE.MeshStandardMaterial({map:paperBase,metalness:0,roughness:.98,roughnessMap:rough,bumpMap:tooth,bumpScale:.022,...options});mat.userData.paper=true;mat.userData.materialKind='cardstock';return mat;}
// Printed cutouts already contain photographic light and handmade texture.
// Keep their face colour legible independently of the stage exposure, while
// retaining a restrained amount of real directional shading and occlusion.
// Edges, paper backs and shadows cast onto the page keep ordinary PBR lighting.
export function memoryPrintMaterial(options={}){
 const mat=paperMaterial({color:0xffffff,bumpScale:.004,roughness:1,toneMapped:false,...options});
 mat.userData.materialKind='memory-print';
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight = mix(diffuseColor.rgb,
     clamp(outgoingLight, diffuseColor.rgb * 0.55, diffuseColor.rgb * 1.18), 0.24);
   #include <opaque_fragment>`);
 };
 mat.customProgramCacheKey=()=> 'memory-print-colour-v1';
 return mat;
}
// Coated photo stock and translucent washi share lighting, not paper relief.
export function photoMaterial(options={}){const mat=new THREE.MeshStandardMaterial({color:0xffffff,metalness:0,roughness:.62,bumpMap:tooth,bumpScale:.002,side:THREE.FrontSide,...options});mat.userData.paper=true;mat.userData.materialKind='photo';return mat;}
export function washiMaterial(options={}){const mat=paperMaterial({color:0xcbb78c,transparent:true,opacity:.54,depthWrite:false,bumpScale:.008,side:THREE.FrontSide,...options});mat.userData.materialKind='washi';return mat;}
const weave=tiled(textureCanvas(v=>v));
{const c=weave.image.getContext('2d');c.strokeStyle='rgba(250,250,250,.3)';c.lineWidth=1;for(let i=0;i<size;i+=5){c.beginPath();c.moveTo(i,0);c.lineTo(i,size);c.moveTo(0,i);c.lineTo(size,i);c.stroke();}weave.needsUpdate=true;}
export function clothMaterial(options={}){const mat=paperMaterial({roughness:1,bumpMap:weave,bumpScale:.017,...options});mat.userData.materialKind='cloth';return mat;}
export function paperGrain(ctx,w,h,color){ctx.fillStyle=color;ctx.fillRect(0,0,w,h);ctx.save();ctx.globalCompositeOperation='multiply';ctx.globalAlpha=.65;ctx.fillStyle=ctx.createPattern(albedo,'repeat');ctx.fillRect(0,0,w,h);ctx.restore();}
export function inkTooth(ctx,w,h){ctx.save();ctx.globalCompositeOperation='source-atop';ctx.globalAlpha=.075;ctx.fillStyle=ctx.createPattern(albedo,'repeat');ctx.fillRect(0,0,w,h);ctx.restore();}
export function spineScore(ctx,w,h,side){const x=side==='left'?w:0,dx=side==='left'?-1:1;ctx.save();const g=ctx.createLinearGradient(x,0,x+dx*38,0);g.addColorStop(0,'rgba(79,72,58,.19)');g.addColorStop(.2,'rgba(79,72,58,.06)');g.addColorStop(1,'rgba(79,72,58,0)');ctx.fillStyle=g;ctx.fillRect(side==='left'?w-38:0,0,38,h);ctx.fillStyle='rgba(255,255,255,.32)';ctx.fillRect(x+dx*10,0,1.3,h);ctx.strokeStyle='rgba(116,98,73,.20)';ctx.lineWidth=1;for(let y=100;y<h-60;y+=60){ctx.beginPath();ctx.moveTo(x+dx*5,y);ctx.lineTo(x+dx*14,y+5);ctx.stroke();}ctx.restore();}
