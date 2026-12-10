import assert from 'node:assert/strict';
import test from 'node:test';
import * as axis from '../src/game/fox/central-axis.mjs';
import {createWalk,segments} from '../src/game/fox/layout.mjs';
import {shortcutTarget} from '../src/game/fox/shortcut.mjs';
import {saveManualGame,restoreSavedGame,readManualGame,pendingRestoreLocation} from '../src/game/save/save-game.mjs';
test('the canonical central axis hits the three grilles in order and all walking sections have length',()=>{
 assert.deepEqual(axis.AXIS_JUNCTIONS.map(g=>[g.gate,g.gridX,g.gridY]),[[1,23,30],[2,23,26],[3,23,22]]);
 assert.equal(axis.AXIS_LENGTH,12*axis.AXIS_STEP);
 const opened=shortcutTarget({i:13,x:segments[13].len,foxLateral:5},'down',true);
 assert.deepEqual(opened,{x:axis.AXIS_LENGTH,y:axis.AXIS_SEGMENT,face:0});
 assert.equal(shortcutTarget({i:13,x:segments[13].len,foxLateral:5},'down',false),null);
 const a=axis.restoreAxis(opened);
 const crossed=new Set();
 for(let i=0;i<100;i++){
  const o=axis.walkAxis(a,'down',7);
  if(o.gate)crossed.add(o.gate);
  if(o.target){assert.equal(o.target.y,1);break;}
 }
 assert.deepEqual([...crossed],[3,2,1]);
});
test('the middle and inner axes intersect the correct side corridor progress and are reversible',()=>{
 for(const hole of axis.AXIS_JUNCTIONS.slice(1)){
  const a=axis.restoreAxis({x:hole.distance,y:axis.AXIS_SEGMENT,face:1});
  const side=axis.walkAxis(a,'left',5).target;
  assert.equal(side.y,hole.segment);
  assert.deepEqual(axis.sideAxisTarget({i:side.y,x:side.x},'up',true),{x:hole.distance,y:axis.AXIS_SEGMENT,face:1});
  assert.equal(axis.sideAxisTarget({i:side.y,x:side.x},'up',false),null);
 }
});
test('a position in the center serializes without replacing the hidden passage or the normal shrine indexes',()=>{
 const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
 const local=storage(),session=storage();
 const position={x:axis.AXIS_STEP*5.5,y:axis.AXIS_SEGMENT,face:1};
 assert.ok(saveManualGame({scene:'fox',position},local).accepted);
 assert.deepEqual(readManualGame(local).location.position,position);
 assert.ok(restoreSavedGame('manual',local,session).accepted);
 assert.deepEqual(pendingRestoreLocation(session).position,position);
 assert.equal(axis.restoreAxis({x:axis.AXIS_LENGTH+1,y:axis.AXIS_SEGMENT,face:1}),null);
});
