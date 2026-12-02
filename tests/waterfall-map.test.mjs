import test from 'node:test';
import assert from 'node:assert/strict';
import {WIDTH,HEIGHT} from '../data/maps/village-previews/scenes.mjs';
import {createWaterfall,waterfallEntry,mirrorPoint,childPoint,canEncounterAt,isMirrorNear,cascades,mirrorWaterPoint,terrainAt,isWater,cliffTop,cliffToe,TERRAIN_STEP,NORTH_CLIFF_Y} from '../data/maps/waterfall/scene.mjs';
import {makeWalk} from '../src/game/village/movement.mjs';
import {FIELD_PLACE_ROUTES} from '../src/field/landmarks.mjs';
import {advanceStoryStage,objectiveForStage,CHAPTER_ONE_KEY} from '../src/game/story/chapter-one.mjs';
import {saveAutoGame,routeForSavedGame} from '../src/game/save/save-game.mjs';
import {chooseEncounter} from '../src/game/battle/rules.mjs';
test('waterfall paths reach both shores, mirror and exit, while lake and cliff are blocked',()=>{
 const map=createWaterfall(),walk=makeWalk(WIDTH,HEIGHT,map.blocked,8);
 for(const p of [waterfallEntry,mirrorPoint,childPoint,[416,688],[1504,688],[960,1520]])assert.ok(walk.canStand(...p),p.join(','));
 assert.equal(walk.canStand(960,650),false);assert.equal(walk.canStand(960,150),false);
 const queue=[waterfallEntry],seen=new Set([waterfallEntry.join(',')]);
 for(let i=0;i<queue.length;i++){
  const [x,y]=queue[i];for(const [dx,dy] of [[16,0],[-16,0],[0,16],[0,-16]]){
   const nx=x+dx,ny=y+dy,k=nx+','+ny;if(seen.has(k)||!walk.canStand(nx,ny))continue;
   const [mx,my]=walk.move(x,y,dx,dy);if(Math.abs(mx-nx)+Math.abs(my-ny)>.001)continue;
   seen.add(k);queue.push([nx,ny]);
  }
 }
 for(const p of [mirrorPoint,[416,688],[1504,688],[960,1520]])assert.ok(seen.has(p.join(',')),p.join(','));
 assert.ok(isMirrorNear(...mirrorPoint));assert.equal(canEncounterAt(...mirrorPoint),false);
 assert.equal(canEncounterAt(...waterfallEntry),false);assert.equal(canEncounterAt(416,688),true);
});
test('waterfall uses existing encounter pool and saves the new story destination',()=>{
 assert.equal(FIELD_PLACE_ROUTES.waterfall,'../game/waterfall/');
 for(const roll of [.1,.5,.9])assert.match(chooseEncounter('waterfall',()=>roll).enemyId,/^falls-/);
 const values=new Map([[CHAPTER_ONE_KEY,'waterfall']]);
 const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
 assert.equal(advanceStoryStage('fox',storage),'fox');
 assert.match(objectiveForStage('fox'),/九尾の祠/);
 const save=saveAutoGame({scene:'waterfall',position:{x:960,y:1008,face:1}},storage);
 assert.equal(save.accepted,true);
 assert.equal(routeForSavedGame(save.save,'https://example.test/').pathname,'/src/game/waterfall/');
});

test('the single wide native waterfall joins its source, cliff and basin, and mirror glow is on water',()=>{
 const map=createWaterfall(),walk=makeWalk(WIDTH,HEIGHT,map.blocked,8);
 assert.equal(cascades.length,1);
 for(const f of cascades){
  const x=f.x+f.width/2;
  assert.equal(f.width,512);
  assert.equal(f.x%64,0);
  assert.equal(f.width%64,0);
  assert.equal(f.x+f.width/2,960);
  assert.equal(f.top,-768);
  assert.equal(f.bottom,520);
  assert.equal(f.bottom-f.top,1288);
  assert.equal(NORTH_CLIFF_Y,f.top);
  for(let px=f.x+4;px<f.x+f.width;px+=8){
   assert.equal(terrainAt(px,f.top-8),'upper-water');
   assert.equal(cliffTop(px),f.top);
   assert.equal(terrainAt(px,f.top+8),'cliff');
   assert.equal(terrainAt(px,4),'cliff');
   assert.equal(walk.canStand(px,16),false);
   assert.ok(isWater(terrainAt(px,f.bottom)),String(px));
   assert.equal(walk.canStand(px,f.bottom),false);
  }
  assert.notEqual(terrainAt(f.x-8,f.top-8),'upper-water');
  assert.notEqual(terrainAt(f.x+f.width+8,f.top-8),'upper-water');
  for(let px=4;px<WIDTH;px+=64){
   assert.ok(cliffTop(px)<-600,'rock crown must not appear in normal camera padding');
   assert.equal(terrainAt(px,4),'cliff');
  }
  assert.equal(terrainAt(x,f.top-8),'upper-water');
  assert.ok(f.top>=cliffTop(x)-40&&f.top<cliffToe(x));
  assert.ok(isWater(terrainAt(x,f.bottom)),x+' '+f.bottom);
  assert.equal(walk.canStand(x,f.bottom),false);
 }
 assert.ok(isWater(terrainAt(...mirrorWaterPoint)));
 assert.equal(walk.canStand(...mirrorWaterPoint),false);
 assert.equal(TERRAIN_STEP,8);
});

test('open natural meadow is walkable away from old paths; water, cliff and forest remain blocked',()=>{
 const map=createWaterfall(),walk=makeWalk(WIDTH,HEIGHT,map.blocked,8);
 for(const p of [[300,800],[1620,800],[650,1190],[1240,1190],[800,1350],[1120,1350]])assert.ok(walk.canStand(...p),p.join(','));
 for(const p of [[64,800],[1856,800],[400,1500],[1520,1500],[960,650],[960,160]])assert.equal(walk.canStand(...p),false,p.join(','));
});
