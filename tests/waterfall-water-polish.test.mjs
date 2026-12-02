import test from 'node:test';
import assert from 'node:assert/strict';
import {fallColor,basinColor,impactFoam} from '../src/game/waterfall/landscape-paint.mjs';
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
test('foam positions and opacity are bounded and deterministic',()=>{
 const f=cascades[0];
 for(let t=0;t<3000;t+=37){
  const foam=impactFoam(f,t);assert.equal(foam.length,38);assert.deepEqual(foam,impactFoam(f,t));
  for(const p of foam){assert.ok(p.x>=f.x-34&&p.x<=f.x+f.width+34);assert.ok(p.y>=f.bottom-4&&p.y<=f.bottom+80);assert.ok(p.alpha>=0&&p.alpha<=1);}
 }
 assert.notDeepEqual(impactFoam(f,0),impactFoam(f,230));
});
