import {test} from 'node:test';
import assert from 'node:assert/strict';
import {routeForSavedGame,saveManualGame,readSavedGame,restoreSavedGame,consumeRestorePosition} from '../src/game/save/save-game.mjs';
import {writeShrineProgress,readShrineProgress} from '../src/game/fox/ring/progress.mjs';
import {foxBossRequest,isFoxBossRequest} from '../src/game/story/fox-finale.mjs';
const storage=()=>{const m=new Map;return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
const root='https://example.com/game/';
test('ring and new staircase save and restore without changing the legacy fox scene',()=>{
 for(const [scene,pos,path] of [['foxRing',{id:5,x:384,y:455,face:3},'fox/ring/'],['foxAscent',{x:0,y:99,face:1,encounterLeft:19},'fox/ascent/'],['fox',{x:42,y:14,face:1,foxRing:true},'fox/']]){
  const l=storage(),s=storage();writeShrineProgress({coin:1,torn:true},l);
  assert.equal(saveManualGame({scene,position:pos},l).accepted,true);
  const save=readSavedGame('manual',l);
  assert.ok(routeForSavedGame(save,root).pathname.endsWith(path));
  assert.deepEqual(save.location.position,pos);
  writeShrineProgress({coin:0,torn:false},l);
  assert.equal(restoreSavedGame('manual',l,s).accepted,true);
  assert.deepEqual(readShrineProgress(l),{coin:1,torn:true});
  assert.deepEqual(consumeRestorePosition(scene,s),pos);
 }
});
test('battle request keeps the new altar position and rejects positions outside it',()=>{
 assert.equal(isFoxBossRequest(foxBossRequest({id:7,x:384,y:365})),true);
 assert.equal(foxBossRequest({id:5,x:384,y:455}),null);
});
