import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../assets/spread-visibility.js',import.meta.url),'utf8');
const {activeSpreadIds,faceContentVisible}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
let checks=0;
for(let index=0;index<3;index++){
 assert.deepEqual(activeSpreadIds(index,null),[index]);
 for(const direction of [-1,1]){
  assert.deepEqual(activeSpreadIds(index,{direction,waiting:true}),[index]);
  const adjacent=index+direction;
  const expected=adjacent>=0&&adjacent<3?[index,adjacent]:[index];
  assert.deepEqual(activeSpreadIds(index,{direction,waiting:false}),expected);
 }
 for(const turn of [null,{direction:1,waiting:true},{direction:-1,waiting:true},{direction:1,waiting:false},{direction:-1,waiting:false}])for(let spread=0;spread<3;spread++){
  const expected=spread===index||!!(turn&&!turn.waiting&&spread===index+turn.direction);
  assert.equal(faceContentVisible(spread,index,turn,1),expected);
  assert.equal(faceContentVisible(spread,index,turn,-1),false);
  assert.equal(faceContentVisible(spread,index,turn,0),false);checks+=3;
 }
}
console.log(`PASS: ${checks} content membership and face visibility checks. Scene integration must also verify photos, backings, tape, captions and tickets use these groups.`);
