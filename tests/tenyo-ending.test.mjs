import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as story from '../src/game/story/fox-finale.mjs';
import {readStoryStage,CHAPTER_ONE_KEY,objectiveForStage} from '../src/game/story/chapter-one.mjs';
import {saveManualGame,readSavedGame} from '../src/game/save/save-game.mjs';
import * as movement from '../src/game/tenyo/movement.mjs';

const c=vm.createContext({});
for(const name of ['catalog.js','autotile.js','model.js'])vm.runInContext(fs.readFileSync('src/game/tenyo/rendering/'+name,'utf8'),c);
const map=c.SMModel.parse(fs.readFileSync('data/maps/tenyo-sanctuary/scene.json','utf8'));
const blocked=c.SMModel.collision(map);

test('making peace sends Hizuki to Shirotae without ending the game',()=>{
 const m=new Map([[CHAPTER_ONE_KEY,'foxVictory']]);
 const s={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))};
 assert.equal(story.finishTenyoEnding(s),false);
 assert.equal(story.finishFoxReconciliation(s),true);
 assert.equal(readStoryStage(s),'foxReconciled');
 assert.match(objectiveForStage(readStoryStage(s)),/天妖の社.*白妙/);
 assert.match(story.foxEndingLines.at(-1)[1],/白妙に会いに/);
 assert.ok(story.foxEndingLines.every(([,line])=>!line.includes('鬼哭の花結び　完')));
 assert.equal(story.finishTenyoEnding(s),false);
 assert.equal(story.openTenyoEndingGate(s),true);
 assert.equal(saveManualGame({scene:'tenyo',position:{x:13.5,y:9,face:1}},s).accepted,true);
 assert.equal(readSavedGame('manual',s).story,'tenyoGateReady');
 assert.equal(story.finishTenyoEnding(s),true);
 assert.equal(readStoryStage(s),'complete');
});

test('only the enabled central gate finishes on a south-to-north crossing',()=>{
 const r=map.game.residents;
 const sealed=movement.sanctuaryCollisionGeometry(map,blocked,r);
 const open=movement.sanctuaryCollisionGeometry(map,blocked,r,{endingGateOpen:true});
 assert.equal(movement.shrineCanStand(sealed,448,241),false);
 assert.equal(movement.shrineCanStand(open,448,241),true);
 assert.equal(movement.tenyoEndingGateCrossed(sealed,448,226,448,221),false);
 assert.equal(movement.tenyoEndingGateCrossed(open,448,226,448,221),true);
 assert.equal(movement.tenyoEndingGateCrossed(open,370,226,370,221),false);
 assert.equal(movement.tenyoEndingGateCrossed(open,448,221,448,226),false);
 assert.equal(movement.tenyoEndingGateCrossed(open,448,225,448,224),false);
});
