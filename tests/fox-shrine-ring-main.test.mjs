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

test('九尾 reveals the loss before battle, and the family visit drives the ending',async()=>{
 const {foxPreludeLines,foxEndingLines,applyFoxBattleOutcome,finishFoxReconciliation}=await import('../src/game/story/fox-finale.mjs');
 assert.ok(foxPreludeLines.some(([speaker,text])=>speaker==='九尾'&&text.includes('忘れ')));
 const visit=foxEndingLines.findIndex(([who,text,beat])=>who==='おばあさん'&&text.includes('怪我')&&beat==='visit');
 const grandchild=foxEndingLines.findIndex(([who,,beat])=>who==='孫'&&beat==='visit');
 const family=foxEndingLines.findIndex(([who,,beat])=>who==='家族'&&beat==='visit');
 const admission=foxEndingLines.findIndex(([who,text])=>who==='九尾'&&text.includes('忘れていなかった'));
 const rite=foxEndingLines.findIndex(([,,beat])=>beat==='rite');
 assert.ok(visit>=0&&grandchild>=0&&family>=0&&admission>visit&&rite>admission);
 const l=storage();l.setItem('kikokuno-hanamusubi-chapter-one','fox');
 assert.equal(finishFoxReconciliation(l),false);
 assert.equal(applyFoxBattleOutcome(foxBossRequest({id:7,x:384,y:365}),'defeat',l),false);
 assert.equal(applyFoxBattleOutcome(foxBossRequest({id:7,x:384,y:365}),'victory',l),true);
 assert.equal(finishFoxReconciliation(l),true);
 const {readFileSync}=await import('node:fs');
 const view=readFileSync('src/game/fox/ring/index.html','utf8');
 assert.match(view,/id="finale"/);
 assert.match(view,/id="finale-speaker"/);
 assert.match(view,/id="finale-line"/);
});
