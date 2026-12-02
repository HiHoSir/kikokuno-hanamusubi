import test from 'node:test';
import assert from 'node:assert/strict';
import {groundColor,dampWeight} from '../src/game/waterfall/landscape-paint.mjs';
const material={meadow:()=>[130,145,80],bank:()=>[73,65,53]};
test('waterfall paths and meadow share one material; shore uses the same distance blend',()=>{
 for(let y=480;y<1536;y+=37)for(let x=16;x<1920;x+=43){
  assert.deepEqual(groundColor(x,y,'path',material),groundColor(x,y,'grass',material),`at ${x},${y}`);
  assert.deepEqual(groundColor(x,y,'shore',material),groundColor(x,y,'grass',material));
 }
});
test('damp texture stays close to basin boundary and never paints a road to the exit',()=>{
 assert.equal(dampWeight(960,1472),0);
 assert.equal(dampWeight(350,700),0);
 assert.equal(dampWeight(960,968),1);
 assert.deepEqual(groundColor(960,968,'shore',material),material.bank());
 assert.deepEqual(groundColor(960,1472,'path',material),material.meadow());
 assert.notDeepEqual(groundColor(960,1472,'wood',material),material.meadow());
});
