import test from 'node:test';
import assert from 'node:assert/strict';
import {forestEntry,herbalistPoint,createForest} from '../data/maps/forest/scene.mjs';
import {WIDTH,HEIGHT} from '../data/maps/village-previews/scenes.mjs';
import {makeWalk} from '../src/game/village/movement.mjs';

test('both forest trails connect the entrance and the herbalist with hero-foot clearance',()=>{
 const {blocked,trails}=createForest(WIDTH,HEIGHT);
 const walk=makeWalk(WIDTH,HEIGHT,blocked,8);
 assert.ok(walk.canStand(...forestEntry));
 for(const trail of trails){
  for(let i=1;i<trail.length;i++){
   const [x,y]=trail[i-1],[nx,ny]=trail[i];
   const steps=Math.ceil(Math.hypot(nx-x,ny-y)/8);
   for(let j=0;j<=steps;j++){
    const px=x+(nx-x)*j/steps,py=y+(ny-y)*j/steps;
    if(py>=HEIGHT-14)continue;
    assert.ok(walk.canStand(px,py),'blocked trail at '+[px,py]);
   }
  }
 }
 assert.ok(walk.canStand(herbalistPoint[0],herbalistPoint[1]+40));
});
