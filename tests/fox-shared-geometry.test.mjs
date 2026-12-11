import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../src/game/fox/geometry.mjs';
import {AXIS_JUNCTIONS,AXIS_LENGTH} from '../src/game/fox/central-axis.mjs';
import {segments,createWalk} from '../src/game/fox/layout.mjs';

test('all 1168 cells form one slab; neighbors share one structural edge',()=>{
 for(let z=1;z<33;z++)for(let x=1;x<45;x++){
  const included=z<25||z<29&&x<25||z>=29&&x>=21&&x<25;
  assert.equal(m.foxFloorAt(x,z),included,`floor ${x},${z}`);
 }
 assert.equal(m.foxCells.length,1168);
 assert.equal(m.foxEdges.length,new Set(m.foxEdges.map(e=>e.key)).size);
 assert.equal(m.foxWallAt('h',9,23).kind,'shared');
 assert.equal(m.foxWallAt('h',1,23).kind,'rock');
 assert.equal(m.foxWallAt('v',45,10).kind,'rock');
 assert.equal(m.foxWallAt('v',1,10).kind,'outside');
 assert.equal(m.foxWallAt('h',33,23).kind,'entry');
});

test('the three lattice lines are the only short route through the shared walls',()=>{
 assert.equal(m.foxPathLength(false),248);
 assert.equal(m.foxPathLength(true),18);
 assert.deepEqual(m.foxGates.map(g=>[g.id,g.segment,g.z,g.crossing]),[[1,1,25,27],[2,5,21,23],[3,9,17,19]]);
 assert.deepEqual(AXIS_JUNCTIONS.map(g=>g.distance),[0,148,296]);
 assert.deepEqual(AXIS_JUNCTIONS.map(g=>g.sill),[74,222,370]);
 assert.equal(AXIS_LENGTH,444);
 assert.deepEqual(m.foxSideBoundaries(11,20).map(e=>e.kind),['shared','shared']);
});

test('every corner meets the next at the identical world point and wall length uses one scale',()=>{
 for(let i=0;i<13;i++)assert.deepEqual(m.foxPoint(i,1),m.foxPoint(i+1,0));
 assert.deepEqual([3,7,11].map(i=>m.foxRunLength(i)),[40,32,24]);
 assert.deepEqual([3,7,11].map(i=>m.foxSideX(i,0)-m.foxSideX(i,1)),[40,32,24].map(n=>n*m.FOX_CELL_WIDTH));
 assert.equal(m.foxSideX(11,.5),m.foxSideWidth(11)/2);
 const w=createWalk();
 const original={x:segments[11].len*.68,y:11,face:3};
 assert.ok(w.restore(original));
 assert.deepEqual(w.position(),original);
});
