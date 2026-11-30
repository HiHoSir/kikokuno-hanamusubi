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

import {forestCache,forestGaiters,whisperTree} from '../data/maps/forest/finds.mjs';
import {collectFind,changeEquipment,normalizePlayer,savePlayer,readPlayer,createBattle} from '../src/game/battle/rules.mjs';
import {saveAutoGame,restoreSavedGame} from '../src/game/save/save-game.mjs';

test('forest side trails lead to a clue and a unique equippable reward at level 13',()=>{
 const {blocked,trails}=createForest(WIDTH,HEIGHT);
 const walk=makeWalk(WIDTH,HEIGHT,blocked,8);
 for(const [trail,site] of [[trails[3],whisperTree],[trails[4],forestCache]]){
  assert.ok(trail.some(([x,y])=>walk.canStand(x,y)&&Math.hypot(x-site.x,y-site.y)<=64));
 }
 const hero=normalizePlayer({lv:13,equipment:{feet:'shiomachi-reef-gaiters'},
  equipmentInventory:{'shiomachi-reef-gaiters':1}});
 const found=collectFind(hero,forestCache.id);
 assert.ok(found.accepted);
 assert.equal(found.player.equipment.feet,'shiomachi-reef-gaiters');
 const equipped=changeEquipment(found.player,'feet',forestGaiters.id).player;
 assert.equal(equipped.defense,hero.defense+4);
 const storage=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};};
 const local=storage(),session=storage();
 savePlayer(equipped,local);
 assert.ok(saveAutoGame({scene:'forest',position:{x:forestCache.x,y:forestCache.y}},local).accepted);
 savePlayer(hero,local);
 assert.ok(restoreSavedGame('auto',local,session).accepted);
 const restored=readPlayer(local);
 assert.equal(restored.equipment.feet,forestGaiters.id);
 assert.equal(createBattle('forest-leaf',restored).state.hero.defense,equipped.defense);
 assert.equal(collectFind(restored,forestCache.id).accepted,false);
});
