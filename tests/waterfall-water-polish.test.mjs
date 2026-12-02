import test from 'node:test';
import assert from 'node:assert/strict';
import {fallColor,basinColor,landingOffset,impactPixel} from '../src/game/waterfall/landscape-paint.mjs';
import {cascades,terrainAt} from '../data/maps/waterfall/scene.mjs';
test('full height falling water source is periodic and uses a blue-white palette',()=>{
 const f=cascades[0],h=f.bottom-f.top;
 for(let x=1;x<f.width;x+=13)for(let y=1;y<h;y+=39){
  assert.deepEqual(fallColor(x,y,f.width,h),fallColor(x,y+h,f.width,h));
  const [r,g,b]=fallColor(x,y,f.width,h);assert.ok(g>=r&&b>=r);
 }
});
test('basin is lighter near its shallow southern tip than at its deep center',()=>{
 const bright=c=>c.reduce((a,b)=>a+b,0);
 assert.ok(bright(basinColor(960,958,terrainAt(960,958)))>bright(basinColor(960,700,terrainAt(960,700))));
});
test('impact is attached across the entire landing line, fades downstream and loops',()=>{
 const w=cascades[0].width;
 let moving=false;
 for(let k=0;k<16;k++)for(let x=1;x<w;x+=7){
  const t=k/16;
  assert.ok(impactPixel(x,0,w,t)[3]>0,'no disconnected landing foam');
  assert.equal(impactPixel(x,91,w,t)[3],0,'no remote floating blobs');
  assert.equal(impactPixel(-32,-1,w,t)[3],0);
  assert.equal(impactPixel(w+32,-1,w,t)[3],0);
  for(let y=3;y<92;y+=4){
   const p=impactPixel(x,y,w,t);
   assert.deepEqual(p,impactPixel(x,y,w,t+1));
   if(y>49)assert.ok(p[3]<100,'distant foam is thin and translucent');
   if(p.join()!==impactPixel(x,y,w,t+1/16).join())moving=true;
  }
 }
 assert.ok(moving,'the attached foam texture animates');
});

test('contact recedes at both shoulders and foam tapers through the nominal edges',()=>{
 const w=cascades[0].width;
 for(const x of [0,w])assert.ok(landingOffset(w/2,w)-landingOffset(x,w)>25);
 for(const x of [-4,0,w,w+4]){
  const alpha=impactPixel(x,0,w,0)[3];assert.ok(alpha>0&&alpha<255);
 }
});
