import test from 'node:test';
import assert from 'node:assert/strict';
import {groundColor} from '../src/game/waterfall/landscape-paint.mjs';
test('waterfall paths use the same natural ground palette as meadow',()=>{
 for(let y=480;y<1536;y+=37)for(let x=16;x<1920;x+=43){
  assert.deepEqual(groundColor(x,y,'path'),groundColor(x,y,'grass'),`at ${x},${y}`);
 }
});
