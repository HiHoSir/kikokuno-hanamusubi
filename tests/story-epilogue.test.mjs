import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EPILOGUE,manualCue,shrineTableau} from '../src/game/story/epilogue.mjs';
import {act,restore} from '../src/game/fox/ring/route.mjs';

test('the coda opens from the ending and never consumes or overwrites a save',()=>{
 const html=readFileSync('src/game/index.html','utf8');
 const shell=readFileSync('src/game/navigation/game-shell.mjs','utf8');
 assert.match(html,/<section id="ending-finish" hidden>[\s\S]*?id="ending-epilogue"/);
 assert.match(shell,/else\{\s*const restore=pendingRestoreLocation/);
 for(const method of ['autosave','manualSave'])
  assert.match(shell,new RegExp('function '+method+'\\([^)]*\\)\\{\\s*if\\(epilogueMode\\)return \\{accepted:false\\}'));
 assert.deepEqual(EPILOGUE.map(shot=>shot.place),['海の入り江','鬼灯村','九尾の社']);
 for(const shot of EPILOGUE){
  for(const [i,cue] of shot.cues.entries())assert.equal(manualCue(shot,i),cue);
  assert.ok(shot.duration-shot.cues.at(-1).at>=3800);
 }
 assert.equal(shrineTableau(13300).find(actor=>actor.id==='satoko').flower,'offered');
});

test('coin sparkle is rendered, and the only pickup text acknowledges the item',()=>{
 const walk=readFileSync('src/game/fox/ring/game.mjs','utf8');
 assert.match(walk,/id===5&&state\.torn&&fx===0&&state\.coin===0/);
 assert.doesNotMatch(walk,/床が、かすかに光っている/);
 assert.equal(act(restore({id:5,x:384,coin:0,torn:true})).note,'古銭を拾った。');
});
