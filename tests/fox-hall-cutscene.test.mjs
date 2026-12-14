import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hallActors,FAMILY_WALK_MS} from '../src/game/fox/ring/hall-cutscene.mjs';
import {foxEndingLines} from '../src/game/story/fox-finale.mjs';
test('hall returns the human before battle and a crouched fox after battle at the same spot',()=>{
 const [human]=hallActors('before',0,384), [fox]=hallActors('after',0,384);
 assert.equal(human.frame,0); assert.equal(fox.frame,1);
 assert.equal(human.x,fox.x); assert.equal(human.y,fox.y);
 assert.ok(Math.abs(human.x-384)>60);
 assert.equal(hallActors(undefined,0,384).length,0);
});
test('family walks in and stays in place after the small fox raises its head',()=>{
 const early=hallActors('arrival',0,384), late=hallActors('visit',FAMILY_WALK_MS,384);
 assert.equal(early.length,4);assert.equal(late.length,4);
 for(let i=1;i<4;i++){assert.ok(early[i].y>512);assert.ok(late[i].y<505);}
 const recog=hallActors('recognize',FAMILY_WALK_MS+20,384);
 assert.equal(recog[0].frame,2);
 for(const stage of ['rite','remember','hizuki','farewell'])
  assert.deepEqual(hallActors(stage,FAMILY_WALK_MS+20,384),recog);
 assert.ok(foxEndingLines.some(([,line,beat])=>beat==='arrival'&&line.includes('本殿')));
 assert.ok(foxEndingLines.some(([speaker,,beat])=>speaker==='九尾'&&beat==='recognize'));
});
test('the cutscene never substitutes a different map and uses the map atlas',()=>{
 const walker=readFileSync('src/game/fox/ring/game.mjs','utf8');
 assert.doesNotMatch(walker,/outside\?|id:6,x:302|boss-small\.webp/);
 assert.match(walker,/art=maps\[id\]/);
 assert.match(walker,/hall-portrait-3poses-80x112\.png/);
});
