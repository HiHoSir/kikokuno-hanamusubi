import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {paddedCameraStart} from '../src/game/ui/padded-camera.mjs';
import {CAVE_FLOORS,MOUNTAIN_TUNNEL_FLOOR} from '../data/maps/cave/floors.mjs';
import {DEFAULT_PLAYER,purchaseFood,FOOD_ITEMS} from '../src/game/battle/rules.mjs';
import {stayAtInn,INN_PRICE} from '../src/game/interiors/shop.mjs';

test('camera can expose bounded outer margins without changing world or viewport size',()=>{
 for(const [world,view] of [[1600,960],[1296,544],[2160,1748]]){
  assert.equal(paddedCameraStart(world,view,-view/2),-view/4);
  assert.equal(paddedCameraStart(world,view,world),world-view+view/4);
  assert.equal(paddedCameraStart(world,view,(world-view)/2),(world-view)/2);
 }
 assert.equal(paddedCameraStart(500,900,-1000),-200);
 assert.equal(paddedCameraStart(500,900,1000),-200);
});

test('cave widened passages have adjacent walkable cells while ledge and rune gate remain protected',()=>{
 const open=(floor,x,y)=>CAVE_FLOORS[floor].grid[y][x]==='.';
 for(const [floor,x,y,dx,dy] of [[0,3,12,1,0],[0,7,8,-1,0],[0,11,17,0,1],
  [MOUNTAIN_TUNNEL_FLOOR,6,22,0,-1],[MOUNTAIN_TUNNEL_FLOOR,38,21,0,-1],
  [MOUNTAIN_TUNNEL_FLOOR+1,5,15,1,0],[MOUNTAIN_TUNNEL_FLOOR+1,40,15,-1,0],
  [MOUNTAIN_TUNNEL_FLOOR+2,13,21,1,0],[MOUNTAIN_TUNNEL_FLOOR+2,31,21,-1,0]]){
  assert.ok(open(floor,x,y)&&open(floor,x+dx,y+dy),[floor,x,y].join(','));
 }
 assert.equal(open(0,19,13),false);
 assert.equal(open(0,19,15),false);
 for(let y=0;y<CAVE_FLOORS[MOUNTAIN_TUNNEL_FLOOR+2].grid.length;y++){
  assert.equal(open(MOUNTAIN_TUNNEL_FLOOR+2,22,y),y===12);
 }
});

test('all authored rest stops have a visible contact marker and live services',()=>{
 const sandbox={window:{}};
 vm.runInNewContext(readFileSync('data/maps/field/terrain.js','utf8'),sandbox);
 const {referenceComposition:g}=sandbox.window.YK_FIELD_TERRAIN;
 assert.equal(g.restStops.length,4);
 assert.equal(g.restStops.filter(s=>s.type==='tea').length,2);
 assert.equal(g.restStops.filter(s=>s.type==='inn').length,2);
 for(const s of g.restStops){
  const marker=g.decorations.find(o=>o.restStop===s.id);
  assert.ok(marker?.contactTiles.length);
  assert.equal(marker.kind,'newHouse');
 }
 const source=readFileSync('src/field/walk.mjs','utf8');
 assert.match(source,/createVillageShop\(/);
 assert.match(source,/world\.restStopAt\(/);
 assert.match(source,/shop\.open\(stop\.type==='inn'\?'inn':'teahouse',stop\.name\)/);
 assert.match(source,/!shop\.active/);
 assert.match(source,/allowShellSales:false/);
 const hero={...DEFAULT_PLAYER,gold:100,hp:1,mp:0};
 const bought=purchaseFood(hero,'onigiri');
 assert.equal(bought.accepted,true);
 assert.equal(bought.player.gold,100-FOOD_ITEMS.onigiri.price);
 const stayed=stayAtInn(bought.player);
 assert.equal(stayed.accepted,true);
 assert.equal(stayed.player.gold,bought.player.gold-INN_PRICE);
 assert.equal(stayed.player.hp,stayed.player.maxhp);
 assert.equal(stayed.player.mp,stayed.player.maxmp);
 assert.equal(stayAtInn({...hero,gold:0}).accepted,false);
});
