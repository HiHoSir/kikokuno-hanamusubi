import assert from 'node:assert/strict';
import test from 'node:test';
import * as layout from '../src/game/fox/layout.mjs';

test('left advances and right retreats across every horizontal scene boundary',()=>{
 const {segments,createWalk,sideScreenX}=layout;
 for(let i=1;i<segments.length-1;i++){
  const w=createWalk(),end=segments[i].len;
  assert.ok(w.restore({x:end-2,y:i,face:1}));
  assert.equal(segments[i].forward,'left');
  assert.equal(segments[i+1].forward,'left');
  const prev=w.position();
  assert.ok(sideScreenX(segments[i],end)<sideScreenX(segments[i],end-2));
  assert.equal(w.steer('left',4).changed,true);
  assert.deepEqual(w.position(),{x:2,y:i+1,face:3});
  assert.equal(w.steer('right',4).changed,true);
  assert.deepEqual(w.position(),{...prev,face:2});
 }
});
test('up and down change facing without movement or accumulated footsteps on every horizontal leg',()=>{
 for(let i=1;i<layout.segments.length;i++){
  const w=layout.createWalk();
  assert.ok(w.restore({x:23,y:i,face:3}));
  for(const [input,face] of [['up',1],['down',0]]){
   assert.equal(w.steer(input,30).moved,0);
   assert.deepEqual(w.position(),{x:23,y:i,face});
   assert.equal(w.state.stride,0);
  }
 }
});
test('the entrance retains north/south movement and the altar remains a dead end',()=>{
 const w=layout.createWalk();
 assert.equal(w.steer('right',20).moved,0);
 assert.equal(w.steer('up',20).moved,20);
 assert.equal(w.steer('down',10).moved,10);
 const last=layout.segments.length-1;
 w.restore({x:layout.segments[last].len,y:last,face:3});
 assert.equal(w.steer('left',30).moved,0);
 assert.equal(w.steer('down',30).moved,0);
 assert.equal(w.position().face,0);
 assert.equal(w.steer('right',30).moved,30);
});
