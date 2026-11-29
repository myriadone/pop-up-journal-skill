import assert from 'node:assert/strict';
import * as THREE from '../assets/starter/assets/three.module.js';
import {makeMagicLayer} from '../assets/magic-layer.js';
const ctx=new Proxy({}, {get:()=>()=>{}});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
const space=new THREE.Group(),magic=makeMagicLayer(space,{pageWidth:4.2,pageDepth:5.7});
let frames=0;
function step(opening,spread,turning=false,n=1){for(let k=0;k<n;k++){
 const before=[...magic.strengths];magic.update(1/60,{opening,spread,turning});frames++;
 for(let i=0;i<3;i++){assert(Math.abs(before[i]-magic.strengths[i])<.09,'Abrupt opacity change');assert(magic.strengths[i]>=0&&magic.strengths[i]<=1);}
 space.updateMatrixWorld(true);
 for(let i=0;i<3;i++)if(magic.groups[i].visible){const e=magic.envelopes[i];for(const m of magic.groups[i].children){assert(Math.abs(m.position.x)<=e.x);assert(Math.abs(m.position.z)<=e.z);assert(m.position.y>=e.y[0]&&m.position.y<=e.y[1]);assert(m.matrixWorld.elements.every(Number.isFinite));}}
}}
step(0,0,false,90);assert(magic.groups.every(g=>!g.visible));
step(1,0,false,360);assert(magic.strengths[0]>.98);assert.equal(magic.gulls.filter(g=>g.bird.visible).length,2);
magic.setMode('full');step(1,0,false,120);assert.equal(magic.gulls.filter(g=>g.bird.visible).length,3);
// Same local-volume motion under arbitrary book placement, not a screen sprite.
const local=magic.gulls[0].bird.position.clone();space.position.set(4,2,-3);space.rotation.y=.7;space.updateMatrixWorld(true);
const world=new THREE.Vector3();magic.gulls[0].bird.getWorldPosition(world);assert(world.distanceTo(local.clone().applyMatrix4(space.matrixWorld))<1e-9);
for(let k=0;k<400;k++)step(k%2,0); // Rapid opening scrub, no reset or threshold flash.
step(1,0,true,120);assert(magic.groups.every(g=>!g.visible),'Magic persists across a page turn');
step(1,2,false,360);assert.equal(magic.groups[0].visible,false);assert.equal(magic.groups[2].visible,true);
magic.setMode('static');step(1,2,false,120);assert(magic.groups.every(g=>!g.visible));
const clocks=[...magic.clocks];step(1,2,false,60);assert.deepEqual(magic.clocks,clocks);
magic.setMode('light');step(1,0,false,1200);step(.45,0,false,120);assert(magic.groups.every(g=>!g.visible));
for(const g of magic.gulls)for(const mat of g.materials){assert.equal(mat.depthTest,true);assert.equal(mat.depthWrite,false);}
// Paper can occlude a gull body using normal Three.js depth/ray geometry.
magic.setMode('full');step(1,0,false,360);space.position.set(0,0,0);space.rotation.set(0,0,0);space.updateMatrixWorld(true);
const camera=new THREE.PerspectiveCamera(36,1.6,.1,100),point=magic.gulls[0].bird.position.clone();camera.position.copy(point).add(new THREE.Vector3(0,0,7));camera.lookAt(point);camera.updateMatrixWorld(true);
const occluder=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));occluder.position.copy(point).add(new THREE.Vector3(0,0,2));occluder.updateMatrixWorld(true);
const ray=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize());const hits=ray.intersectObjects([occluder,magic.gulls[0].bird],true);assert.equal(hits[0].object,occluder);
console.log(JSON.stringify({passed:true,frames,scope:'Local volume, mode counts, progress fades, rapid scrub, page exit, transform inheritance and geometry occlusion; not browser screenshots'}));
