import assert from 'node:assert/strict';
import test from 'node:test';
import {FOX_CELL_WIDTH,foxRunLength} from '../src/game/fox/geometry.mjs';
import {segments} from '../src/game/fox/layout.mjs';
import {AXIS_JUNCTIONS,AXIS_SEGMENT,walkSideDoor} from '../src/game/fox/central-axis.mjs';

test('both side entrances reach the central axis by walking north, without an action key',()=>{
 for(const j of AXIS_JUNCTIONS.slice(1)){
  const p={i:j.segment,x:j.progress+46*segments[j.segment].len/(foxRunLength(j.segment)*FOX_CELL_WIDTH)};
  const first=walkSideDoor(p,'up',12,true);
  assert.deepEqual(first,{depth:12,moved:12,face:1});
  const entered=walkSideDoor(p,'up',80,true,first.depth);
  assert.deepEqual(entered.target,{x:j.sill,y:AXIS_SEGMENT,face:1});
  assert.ok(entered.moved>0 && entered.moved<80);
 }
});
test('a closed grille, stray wall, non-junction or pressing down from the lower corridor cannot enter',()=>{
 const j=AXIS_JUNCTIONS[1],p={i:j.segment,x:j.progress};
 assert.equal(walkSideDoor(p,'up',100,false),null);
 assert.equal(walkSideDoor({...p,x:p.x+71},'up',100,true),null);
 assert.equal(walkSideDoor({...p,i:4},'up',100,true),null);
 assert.equal(walkSideDoor(p,'down',100,true),null);
 assert.equal(walkSideDoor(p,'up',0,true),null);
});
test('a partial approach can back out to the horizontal lane without entering the axis',()=>{
 const j=AXIS_JUNCTIONS[2],p={i:j.segment,x:j.progress};
 assert.deepEqual(walkSideDoor(p,'down',8,true,11),{depth:3,moved:8,face:0});
 assert.deepEqual(walkSideDoor(p,'left',8,true,3),{depth:0,moved:3,face:0});
});
