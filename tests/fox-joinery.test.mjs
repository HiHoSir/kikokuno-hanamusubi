import test from 'node:test';
import assert from 'node:assert/strict';
import {joineryFrame,sideGateProjection,JOINERY_ATLAS} from '../src/game/fox/joinery.mjs';
import {AXIS_JUNCTIONS} from '../src/game/fox/central-axis.mjs';
test('interior frames follow the canonical junctions and leave an unobstructed walk opening',()=>{
 assert.equal(joineryFrame(1),'roofed');
 assert.equal(joineryFrame(2),'integrated');
 assert.equal(joineryFrame(3),'integrated');
 assert.ok(JOINERY_ATLAS.frame.width>JOINERY_ATLAS.frame.opening);
 assert.ok(JOINERY_ATLAS.frame.opening>40);
 assert.deepEqual(AXIS_JUNCTIONS.slice(1).map(j=>j.segment),[5,9]);
});
test('side gate center hits the actual route branch without distorting the door itself',()=>{
 for(const x of [450,510,565]){
  const project=sideGateProjection(990,x);
  assert.equal(project(360),x);
  assert.equal(project(458)-project(262),196);
  assert.equal(project(0),0);
  assert.equal(project(720),990);
 }
});
