import test from 'node:test';
import assert from 'node:assert/strict';
import * as gallery from '../src/game/fox/mural.mjs';
import {saveManualGame,readManualGame,restoreSavedGame,startNewGame,MANUAL_SAVE_KEY} from '../src/game/save/save-game.mjs';

test('four separate murals appear on the existing route, and parents stay aligned with the hatch',()=>{
 const {muralPlacements}=gallery;
 assert.deepEqual([3,7,11].flatMap(i=>muralPlacements(i).map(p=>p.id)),['conflict','friendship','bond','forgotten']);
 const [bond]=muralPlacements(11);
 assert.equal(bond.center,.5);
 assert.equal(muralPlacements(8).length,0);
});

test('the shadow appears, vanishes, then tears only the friendship scroll before the player gets close',()=>{
 const fx=gallery.createMuralEffect(false);
 assert.equal(fx.tick(3,180,1.6).torn,false);
 assert.equal(fx.tick(7,80,1.6).torn,false);
 assert.ok(fx.tick(7,145,.45).shadow>.5);
 assert.deepEqual(fx.tick(7,310,.75),{shadow:0,torn:false,age:0,changed:false});
 const cut=fx.tick(7,360,.38);
 assert.equal(cut.shadow,0);
 assert.equal(cut.torn,true);
 assert.equal(cut.changed,true);
 assert.equal(fx.tick(8,0,0).changed,false);
 assert.equal(fx.tick(7,145,0).torn,true);
});

test('return from battle before the tear can resume; reduced motion has no flash or falling particles',()=>{
 const fx=gallery.createMuralEffect(false);
 fx.tick(7,150,.5);
 fx.tick(8,0,0);
 assert.equal(fx.tick(7,240,.1).torn,false);
 const cut=fx.tick(7,240,0,true);
 assert.deepEqual(cut,{shadow:0,torn:true,age:1,changed:true});
});

test('the torn scroll is scoped to the save slot and new game clears it',()=>{
 function storage(){const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};}
 const local=storage(),session=storage(),location={scene:'fox',position:{x:414,y:7,face:3}};
 local.setItem(gallery.FOX_MURAL_KEY,'1');
 assert.ok(saveManualGame(location,local).accepted);
 assert.ok(readManualGame(local).foxMuralTorn);
 const save=JSON.parse(local.getItem(MANUAL_SAVE_KEY));
 startNewGame(local,session);
 assert.equal(local.getItem(gallery.FOX_MURAL_KEY),null);
 assert.ok(restoreSavedGame('manual',local,session).accepted);
 assert.equal(local.getItem(gallery.FOX_MURAL_KEY),'1');
 delete save.foxMuralTorn;
 local.setItem(MANUAL_SAVE_KEY,JSON.stringify(save));
 assert.ok(restoreSavedGame('manual',local,session).accepted);
 assert.equal(local.getItem(gallery.FOX_MURAL_KEY),null);
});

test('a late return from battle cannot cut while its shadow is visible',()=>{
 const fx=gallery.createMuralEffect(false);
 const before=fx.tick(7,380,0);
 assert.equal(before.shadow,0);
 assert.equal(before.torn,false);
 assert.deepEqual(fx.tick(7,389,.08),{shadow:0,torn:true,age:0,changed:true});
});
