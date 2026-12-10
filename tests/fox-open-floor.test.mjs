import assert from 'node:assert/strict';
import test from 'node:test';
import * as layout from '../src/game/fox/layout.mjs';

test('a legacy save at the closed-grille bend can go directly down and return to the field',()=>{
 const w=layout.createWalk();
 assert.ok(w.restore({x:0,y:1,face:3}));
 assert.equal(w.steer('down',40).changed,true);
 assert.equal(w.position().y,0);
 assert.ok(w.position().x<layout.segments[0].len);
 assert.equal(w.steer('down',10000).exit,true);
});

test('the entrance and lower hallway floor permit transverse movement without entering rocks or the closed grille',()=>{
 const w=layout.createWalk();
 w.restore({x:100,y:0,face:1});
 const before=layout.pixelStageAt(w.state);
 assert.ok(w.steer('left',1000).moved>0);
 const edge=layout.pixelStageAt(w.state);
 assert.ok(edge.x<before.x && edge.y===before.y && edge.x>=396);
 assert.equal(w.steer('left',90).moved,0);
 w.restore({x:0,y:1,face:1});
 w.steer('up',1000);
 const gate=layout.pixelStageAt(w.state);
 assert.ok(gate.y<203&&gate.y>=181);
 assert.equal(w.steer('up',90).moved,0);
});

test('old altar saves can walk along and across the floor, retreat up the actual corridor, then return to the mural',()=>{
 const w=layout.createWalk();
 w.restore({x:layout.segments[13].len,y:13,face:1});
 const before=layout.altarStageAt(w.state);
 assert.ok(w.steer('down',10).moved>0);
 assert.ok(layout.altarStageAt(w.state).y>before.y);
 w.steer('down',1000);
 assert.equal(layout.altarStageAt(w.state).y,369);
 assert.equal(w.steer('down',30).moved,0);
 w.steer('right',10000);
 assert.ok(w.steer('up',30).moved>0);
 assert.equal(w.position().y,12);
 assert.equal(w.steer('up',10000).changed,true);
 assert.equal(w.position().y,11);
 assert.ok(w.steer('right',100).moved>0);
});

test('new saves preserve transverse floor position, but the old format still resumes on the centre line',async()=>{
 const {saveManualGame,readManualGame}=await import('../src/game/save/save-game.mjs');
 const data=new Map(),s={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
 const w=layout.createWalk();w.restore({x:72,y:0,face:1});w.steer('right',10);
 const p=w.position();
 assert.ok(p.foxLateral>0);
 assert.ok(saveManualGame({scene:'fox',position:p},s).accepted);
 const loaded=readManualGame(s);assert.deepEqual(loaded.location.position,p);
 const resumed=layout.createWalk();assert.ok(resumed.restore(loaded.location.position));
 assert.deepEqual(layout.pixelStageAt(resumed.state),layout.pixelStageAt(w.state));
 assert.ok(resumed.restore({x:72,y:0,face:1}));assert.equal(layout.pixelStageAt(resumed.state).x,438);
});
