import test from 'node:test';
import assert from 'node:assert/strict';
import {CAVE_FLOORS,CAVE_TILE,CAVE_BOSS_ID,MOUNTAIN_TUNNEL_FLOOR,TUNNEL_LAYOUT_VERSION,pressTunnelRune,caveExitPlace,caveCellOpen,caveCellCenter,caveFeatureBlocks,caveStairAt,caveStairDestination,caveEncounterTerrain,caveLayout} from '../data/maps/cave/floors.mjs';
import {DEFAULT_PLAYER,createBattle,collectFind,chooseCaveEncounter,normalizePlayer,readPlayer,savePlayer} from '../src/game/battle/rules.mjs';
import {TUNNEL_GATE_FIND} from '../data/maps/cave/finds.mjs';
import {makeWalk} from '../src/game/village/movement.mjs';
import {saveManualGame,restoreSavedGame,manualSaveLabel} from '../src/game/save/save-game.mjs';

test('all cave floors have walkable routes between their portals',()=>{
 for(const [floor,layout] of CAVE_FLOORS.entries()){
   assert.ok(layout.grid.every(row=>row.length===layout.grid[0].length));
   const cells=[layout.entry],visited=new Set(cells.map(cell=>cell.join(',')));
   for(const [x,y] of cells)for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){
     const cell=[x+dx,y+dy],key=cell.join(',');
     if(caveCellOpen(floor,...cell)&&!visited.has(key)){visited.add(key);cells.push(cell);}
   }
   for(const feature of [layout.up,layout.down,...(layout.stairs??[])].filter(Boolean)){
     const position=caveCellCenter(feature.approach);
     const [x,y]=position;
     for(const offset of [-14,0,14])
      assert.equal(caveStairAt(floor,x+offset,y),feature);
     assert.ok(layout.features.every(part=>!caveFeatureBlocks(part,...position)));
     const solid=caveCellCenter(feature.origin);
     assert.equal(caveFeatureBlocks(feature,...solid),true);
     assert.equal(caveStairAt(floor,...solid),undefined);
   }
   for(const {place,entry,exit} of layout.portals??[]){
    assert.ok(caveCellOpen(floor,...entry));
    assert.ok(caveCellOpen(floor,...exit));
    assert.equal(caveExitPlace(layout,...caveCellCenter(exit)),place);
    assert.equal(caveExitPlace(layout,...caveCellCenter(entry)),undefined);
    assert.equal(caveEncounterTerrain(floor,...caveCellCenter(exit)),false);
   }
   for(const key of ['exit','up','down','boss']){
     const cell=layout[key]?.approach??layout[key];
     if(cell)assert.ok(visited.has(cell.join(',')),key+' on B'+(floor+1));
   }
 }
});

test('off-center walking from each stair landing reaches the opening',()=>{
 for(const [index,floor] of CAVE_FLOORS.entries()){
  const width=floor.grid[0].length*CAVE_TILE,height=floor.grid.length*CAVE_TILE;
  const blocked=Uint8Array.from({length:width*height},(_,pixel)=>
   floor.grid[Math.floor(pixel/width/CAVE_TILE)][Math.floor(pixel%width/CAVE_TILE)]==='#');
  const walk=makeWalk(width,height,blocked,8);
  for(const stair of [floor.up,floor.down].filter(Boolean)){
   for(const offset of [-14,0,14]){
    const [cx,cy]=caveCellCenter(stair.approach);
    const ascent=stair.kind==='up';
    let x=cx,y=cy+offset,touched=false;
    const dx=ascent?-5:5;
    for(let step=0;step<20&&!touched;step++){
     const active=caveStairAt(index,x,y);
     [x,y]=walk.move(x,y,dx,0,(px,py)=>{
      if(active===stair&&caveFeatureBlocks(stair,px,py))touched=true;
      return floor.features.some(part=>caveFeatureBlocks(part,px,py));
     });
    }
    assert.ok(touched,'stair approach '+[index,stair.kind,offset].join('/'));
   }
  }
 }
});

test('the entrance maze has independent west and east routes and a one-way return ledge',()=>{
 const floor=CAVE_FLOORS[0];
 const portal=floor.down.approach.join(',');
 function traverse(blocked, features=floor.features){
  const reachable=new Set([floor.entry.join(',')]);
  const queue=[floor.entry];
  for(const [x,y] of queue){
   for(const [col,row] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
    const key=[col,row].join(',');
    if(blocked.has(key)||reachable.has(key)||!caveCellOpen(0,col,row))continue;
    if(features.some(part=>caveFeatureBlocks(part,...caveCellCenter([col,row]))))continue;
    queue.push([col,row]);
    reachable.add(key);
   }
  }
  return reachable;
 }
 const west=traverse(new Set(['12,17','14,17']));
 assert.ok(west.has(portal));
 assert.ok(west.has('6,3'),'the store alcove is accessible');
 const east=traverse(new Set(['8,17']));
 assert.ok(east.has(portal));
 const ledge=floor.features.find(part=>part.kind==='drop');
 assert.ok(east.has(ledge.origin.join(','))&&east.has(ledge.landing.join(',')));
 assert.equal(caveCellOpen(0,ledge.origin[0],ledge.origin[1]+1),false);
 assert.equal(caveCellOpen(0,ledge.landing[0],ledge.landing[1]-1),false);
});

test('the lower passage has encounters, and caches use the saved one-time pickup system',()=>{
 assert.equal(caveEncounterTerrain(1,...caveCellCenter([15,14])),true);
 assert.equal(caveEncounterTerrain(1,...caveCellCenter([15,3])),false);
 assert.equal(caveEncounterTerrain(1,...caveCellCenter([6,14])),false);
 for(const floor of CAVE_FLOORS.slice(0,MOUNTAIN_TUNNEL_FLOOR)){
  const cache=floor.features.find(feature=>feature.kind==='cache');
  const find=collectFind(DEFAULT_PLAYER,cache.id);
  assert.equal(find.accepted,true);
  const restored=normalizePlayer(find.player);
  assert.equal(collectFind(restored,cache.id).accepted,false);
 }
});

test('the cave shortcut opens only after the second seal has been recorded',()=>{
 assert.equal(caveLayout(1,[]).grid[7][14],'#');
 assert.equal(caveLayout(1,['cave-white-seal']).grid[7][14],'#');
 const opened=caveLayout(1,['cave-white-seal','cave-black-seal']);
 assert.equal(opened.grid[7].slice(8,21),'.............');
 assert.equal(opened.features.at(-1).id,'cave-sealed-passage');
});

test('the guardian telegraphs the heavy strike and guarding reduces it',()=>{
 const hero={...DEFAULT_PLAYER,lv:3,hp:42};
 const attack=createBattle(CAVE_BOSS_ID,hero,()=>0.5);
 const guard=createBattle(CAVE_BOSS_ID,hero,()=>0.5);
 const opening=attack.act('attack');
 guard.act('attack');
 assert.match(opening.events.at(-1).text,/大槌を高く掲げた/);
 assert.equal(attack.state.hero.hp,42);
 const result=attack.act('attack');
 guard.act('guard');
 assert.match(result.events.at(-1).text,/岩砕き/);
 assert.ok(guard.state.hero.hp>attack.state.hero.hp);
});

test('the guardian grants the tool only on victory; both gate flags survive a cave save',()=>{
 const escaped=createBattle(CAVE_BOSS_ID,DEFAULT_PLAYER,()=>0);
 assert.equal(escaped.act('flee').outcome,'escape');
 assert.equal(escaped.state.hero.caveQuest.rockBreaker,false);
 const lost=createBattle(CAVE_BOSS_ID,{...DEFAULT_PLAYER,hp:1},()=>0.5);
 lost.act('guard');
 assert.equal(lost.act('guard').outcome,'defeat');
 assert.equal(lost.state.hero.caveQuest.rockBreaker,false);
 const fight=createBattle(CAVE_BOSS_ID,{...DEFAULT_PLAYER,lv:5,hp:58},()=>0.5);
 for(const command of ['bloom','guard','bloom','bloom'])fight.act(command);
 assert.equal(fight.state.outcome,'victory');
 const hero=fight.state.hero;
 assert.deepEqual(hero.caveQuest,{rockBreaker:true,bridgeCleared:false});
 assert.equal(normalizePlayer({caveQuest:{bridgeCleared:true}}).caveQuest.bridgeCleared,false);

 const makeStorage=()=>{
   const memory=new Map();
   return {getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,value),
     removeItem:key=>memory.delete(key)};
 };
 const storage=makeStorage(),session=makeStorage();
 const [x,y]=CAVE_FLOORS[2].entry.map(cell=>(cell+.5)*CAVE_TILE);
 const location={scene:'cave',position:{x,y,floor:2,face:1}};
 savePlayer({...hero,caveQuest:{rockBreaker:true,bridgeCleared:true}},storage);
 assert.equal(saveManualGame(location,storage).accepted,true);
 savePlayer(DEFAULT_PLAYER,storage);
 assert.deepEqual(restoreSavedGame('manual',storage,session).save.location,location);
 assert.deepEqual(readPlayer(storage).caveQuest,{rockBreaker:true,bridgeCleared:true});
});

test('the mountain tunnel rolls only its adopted enemies',()=>{
 for(const random of [0,.25,.75,.99])
  assert.deepEqual(chooseCaveEncounter(()=>random,'mountain-cave'),
   {zone:'mountain-cave',enemyId:'tunnel-hermit',count:1});
 assert.equal(chooseCaveEncounter(()=>0).zone,'shrine-cave');
});

test('a mountain tunnel checkpoint keeps its location and dungeon name',()=>{
 const data=new Map();
 const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)};
 const floor=MOUNTAIN_TUNNEL_FLOOR;
 const [x,y]=caveCellCenter(CAVE_FLOORS[floor].entry);
 const location={scene:'cave',position:{floor,x,y,face:1,tunnelLayout:TUNNEL_LAYOUT_VERSION}};
 const result=saveManualGame(location,storage);
 assert.ok(result.accepted);
 assert.match(manualSaveLabel(result.save),/^山越えの洞窟/);
 assert.deepEqual(restoreSavedGame('manual',storage,storage).save.location,location);
});


test('each side can solve the stone puzzle and the open gate survives saving player progress',()=>{
 const index=MOUNTAIN_TUNNEL_FLOOR;
 const [west,east]=CAVE_FLOORS[index].portals;
 const explore=(start,foundItems)=>{
  const origin=[index,...start];
  const distances=new Map([[origin.join(','),0]]);
  const queue=[origin];
  const layouts=CAVE_FLOORS.map((_,floor)=>caveLayout(floor,foundItems));
  for(const [floor,x,y] of queue){
   const layout=layouts[floor];
   const moves=[[floor,x+1,y],[floor,x-1,y],[floor,x,y+1],[floor,x,y-1]];
   const stair=layout.stairs?.find(s=>s.approach[0]===x&&s.approach[1]===y);
   if(stair){
    const destination=caveStairDestination(floor,stair);
    assert.ok(layouts[destination.floor].stairs.some(s=>s.to===floor&&s.landing.join()===stair.approach.join()));
    moves.push([destination.floor,...destination.entry]);
   }
   for(const [next,nx,ny] of moves){
    const key=[next,nx,ny].join(',');
    if(layouts[next].grid[ny]?.[nx]!=='.'||distances.has(key)||
       layouts[next].features.some(f=>caveFeatureBlocks(f,...caveCellCenter([nx,ny]))))continue;
    distances.set(key,distances.get([floor,x,y].join(','))+1);
    queue.push([next,nx,ny]);
   }
  }
  return distances;
 };
 assert.equal(explore(west.entry,[]).has([index,...east.entry].join(',')),false);
 for(const [portal,panelX] of [[west,19],[east,25]]){
  const reachable=explore(portal.entry,[]);
  for(const row of [10,12,14])assert.ok(reachable.has([index+2,panelX-1,row].join(',')));
 }
 assert.equal(pressTunnelRune(0,'peak').progress,0);
 assert.equal(pressTunnelRune(1,'peak').progress,0);
 let step={progress:0};
 for(const rune of ['water','root','peak'])step=pressTunnelRune(step.progress,rune);
 assert.equal(step.open,true);
 const opened=collectFind(DEFAULT_PLAYER,TUNNEL_GATE_FIND);
 assert.equal(opened.accepted,true);
 const found=normalizePlayer(opened.player).foundItems;
 for(const [from,to] of [[west,east],[east,west]])
  assert.ok(explore(from.entry,found).get([index,...to.entry].join(','))>=100);
});

test('mountain tunnel provisions can be collected once from either side',()=>{
 let hero=normalizePlayer(DEFAULT_PLAYER);
 for(const [depth,item] of [[1,'onigiri'],[2,'dango']]){
  const floor=MOUNTAIN_TUNNEL_FLOOR+depth;
  const caches=CAVE_FLOORS[floor].features.filter(feature=>feature.kind==='cache');
  assert.equal(caches.length,2);
  for(const cache of caches){
   assert.ok(caveCellOpen(floor,...cache.origin));
   const full=collectFind({...hero,foods:{...hero.foods,[item]:99}},cache.id);
   assert.equal(full.accepted,false);
   assert.ok(!full.player.foundItems.includes(cache.id));
   const pickup=collectFind(hero,cache.id);
   assert.equal(pickup.accepted,true);
   assert.equal(pickup.player.foods[item],hero.foods[item]+1);
   hero=normalizePlayer(JSON.parse(JSON.stringify(pickup.player)));
   assert.equal(collectFind(hero,cache.id).accepted,false);
  }
 }
});
