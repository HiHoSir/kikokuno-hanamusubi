import test from 'node:test';
import assert from 'node:assert/strict';
import {collectFind,normalizePlayer,changeEquipment,EQUIPMENT_ITEMS} from '../src/game/battle/rules.mjs';
import * as map from '../data/maps/fox-shrine/secret.mjs';
const ids=['fox-charm-sword','fox-charm-armor','fox-charm-helm','fox-charm-gaiters'];
test('the overlook chest awards one equippable piece in every slot and never duplicates them',()=>{
 assert.equal(map.FOX_SET_CACHE?.id,'fox-overlook-set');
 const found=collectFind({},map.FOX_SET_CACHE.id);
 assert.ok(found.accepted);
 let hero=normalizePlayer(found.player);
 for(const [index,slot] of ['weapon','body','head','feet'].entries()){
  const id=ids[index];
  assert.equal(hero.equipmentInventory[id],1);
  const equip=changeEquipment(hero,slot,id);
  assert.ok(equip.accepted);
  hero=equip.player;
 }
 assert.deepEqual(Object.values(hero.equipment),ids);
 assert.equal(collectFind(hero,map.FOX_SET_CACHE.id).accepted,false);
});
test('players with a published armor-only chest keep the armor and get the three missing items',()=>{
 const previous=collectFind({lv:28},'fox-overlook-cache').player;
 const equipped=changeEquipment(previous,'body',ids[1]).player;
 const fresh=collectFind(equipped,map.FOX_SET_CACHE?.id);
 assert.ok(fresh.accepted);
 assert.match(fresh.message,/残りの武具3点/);
 const saved=normalizePlayer(JSON.parse(JSON.stringify(fresh.player)));
 assert.equal(saved.equipment.body,ids[1]);
 assert.ok(saved.foundItems.includes('fox-overlook-cache'));
 assert.ok(saved.foundItems.includes('fox-overlook-set'));
 for(const id of ids)assert.equal(saved.equipmentInventory[id],1);
});
test('the set uses existing per-slot benchmarks without changing tiers or granting discounts',()=>{
 const peers=['shiomachi-tide-blade','kozuene-bark-armor','shiomachi-wave-helm','forest-gaiters'];
 ids.forEach((id,i)=>{
  const gear=EQUIPMENT_ITEMS[id],peer=EQUIPMENT_ITEMS[peers[i]];
  assert.ok(gear);
  assert.deepEqual([gear.slot,gear.attack,gear.defense,gear.price],[peer.slot,peer.attack,peer.defense,null]);
 });
});
