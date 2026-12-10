import assert from 'node:assert/strict';
import test from 'node:test';
import {segments,createWalk,pointAt} from '../src/game/fox/layout.mjs';
import {FIELD_PLACE_ROUTES} from '../src/field/landmarks.mjs';
import {routeForSavedGame} from '../src/game/save/save-game.mjs';
test('Nine-Tail Shrine comes from the main field and saves in the main shell',()=>{
 assert.equal(FIELD_PLACE_ROUTES.fox,'../game/fox/');
 assert.equal(routeForSavedGame({location:{scene:'fox',position:{x:72,y:13,face:3}}},new URL('https://rpg.test/')).pathname,'/src/game/fox/');
});
test('The three grilles stay off the route, which ends in front of the altar without looping',()=>{
 assert.deepEqual(segments.filter(x=>x.gate).map(x=>x.gate),[1,2,3]);
 const w=createWalk();w.restore({x:84,y:13,face:3});
 w.advance(1,10000);
 assert.deepEqual(pointAt(w.state),{x:852,y:374});assert.equal(w.state.i,13);
 assert.equal(w.advance(1,5).moved,0);
 assert.ok(w.advance(-1,12).moved>0);
});
test('The corner changes scenes without skipping distance; reverse retraces the bend',()=>{
 const w=createWalk();w.restore({x:segments[12].len-3,y:12,face:2});
 assert.equal(w.advance(1,9).moved,9);assert.equal(w.state.i,13);assert.equal(w.state.x,6);
 w.advance(-1,9);assert.equal(w.state.i,12);assert.equal(w.state.x,segments[12].len-3);
});
