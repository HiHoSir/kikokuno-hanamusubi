import test from 'node:test';
import assert from 'node:assert/strict';
import * as secret from '../data/maps/fox-shrine/secret.mjs';
import {segments} from '../src/game/fox/layout.mjs';
import {collectFind,normalizePlayer,changeEquipment,EQUIPMENT_ITEMS} from '../src/game/battle/rules.mjs';
import {saveManualGame,readManualGame,restoreSavedGame,pendingRestoreLocation} from '../src/game/save/save-game.mjs';
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
test('the mural hint and stair belong only to the painting, not any point in that corridor',()=>{
 const len=segments[11].len,at=secret.muralHatchPoint(len);
 assert.equal(secret.atMuralHatch({i:11,x:at},len),true);
 assert.equal(secret.atMuralHatch({i:11,x:0},len),false);
 assert.equal(secret.atMuralHatch({i:10,x:at},len),false);
});
test('a saved trip to the overlook is restored to its validated cell; ordinary field saves are unchanged',()=>{
 const local=storage(),session=storage(),[x,y]=secret.OVERLOOK_ENTRY;
 assert.ok(saveManualGame({scene:'field',position:{x,y,row:1,foxCache:true}},local).accepted);
 assert.ok(restoreSavedGame('manual',local,session).accepted);
 assert.deepEqual(pendingRestoreLocation(session).position,{x,y,row:1,foxCache:true});
 assert.equal(saveManualGame({scene:'field',position:{x:16,y:16,foxCache:true}},local).accepted,false);
 assert.ok(saveManualGame({scene:'field',position:{x:123,y:456,row:2}},local).accepted);
 assert.deepEqual(readManualGame(local).location.position,{x:123,y:456,row:2});
});
test('the chest is not walkable and only opens from the adjacent facing cell',()=>{
 const [x,y]=secret.OVERLOOK_CHEST;
 assert.equal(secret.isOverlookPoint(x,y),false);
 assert.equal(secret.overlookAction({x,y:y+32,row:1}),'chest');
 assert.equal(secret.overlookAction({x,y:y+32,row:0}),null);
 assert.equal(secret.overlookAction({x:secret.OVERLOOK_ENTRY[0],y:secret.OVERLOOK_ENTRY[1],row:0}),'hatch');
});
test('the find can be equipped, survives normalization, and is only awarded once',()=>{
 const r=collectFind({},secret.FOX_ARMOR_CACHE.id),id=secret.FOX_ARMOR_CACHE.equipment;
 assert.ok(r.accepted);
 const hero=normalizePlayer(r.player);
 assert.equal(hero.equipmentInventory[id],1);
 const equipped=changeEquipment(hero,'body',id);
 assert.equal(equipped.player.equipment.body,id);
 assert.equal(EQUIPMENT_ITEMS[id].defense,EQUIPMENT_ITEMS['kozuene-bark-armor'].defense);
 assert.equal(collectFind(equipped.player,secret.FOX_ARMOR_CACHE.id).accepted,false);
});
