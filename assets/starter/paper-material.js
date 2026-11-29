import * as THREE from './assets/three.module.js';
import {paperFiberData} from './paper-fibers.js';
const size=512;
function textureCanvas(transform){const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(size,size),raw=paperFiberData(size);for(let i=0;i<raw.length;i+=4){const v=transform(raw[i]);pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;pixels.data[i+3]=255;}ctx.putImageData(pixels,0,0);return canvas;}
const height=textureCanvas(v=>v),albedo=textureCanvas(v=>Math.min(255,228+(v-128)*.65));
function tiled(canvas,colorSpace=THREE.NoColorSpace){const t=new THREE.CanvasTexture(canvas);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1.5,2);t.colorSpace=colorSpace;return t;}
const tooth=tiled(height),paperBase=tiled(albedo,THREE.SRGBColorSpace),rough=tiled(textureCanvas(v=>228+(v-128)*.13));
export function paperMaterial(options={}){const mat=new THREE.MeshStandardMaterial({map:paperBase,metalness:0,roughness:.98,roughnessMap:rough,bumpMap:tooth,bumpScale:.016,...options});mat.userData.paper=true;return mat;}
export function paperGrain(ctx,w,h,color){ctx.fillStyle=color;ctx.fillRect(0,0,w,h);ctx.save();ctx.globalCompositeOperation='multiply';ctx.globalAlpha=.65;ctx.fillStyle=ctx.createPattern(albedo,'repeat');ctx.fillRect(0,0,w,h);ctx.restore();}
export function inkTooth(ctx,w,h){ctx.save();ctx.globalCompositeOperation='source-atop';ctx.globalAlpha=.075;ctx.fillStyle=ctx.createPattern(albedo,'repeat');ctx.fillRect(0,0,w,h);ctx.restore();}
export function spineScore(ctx,w,h,side){const x=side==='left'?w:0,dx=side==='left'?-1:1;ctx.save();const g=ctx.createLinearGradient(x,0,x+dx*38,0);g.addColorStop(0,'rgba(79,72,58,.19)');g.addColorStop(.2,'rgba(79,72,58,.06)');g.addColorStop(1,'rgba(79,72,58,0)');ctx.fillStyle=g;ctx.fillRect(side==='left'?w-38:0,0,38,h);ctx.fillStyle='rgba(255,255,255,.32)';ctx.fillRect(x+dx*10,0,1.3,h);ctx.restore();}
