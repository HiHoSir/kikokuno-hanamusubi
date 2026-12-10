import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {foxEncounter} from '../data/maps/fox-shrine/encounters.mjs';
import {chooseEncounter,createBattle,ENEMIES,encounterAnnouncement} from '../src/game/battle/rules.mjs';
import {segments} from '../src/game/fox/layout.mjs';

test('shrine roster changes by corridor but the outdoors and encounter-free areas stay unchanged',()=>{
 const expected=[
  [2,[['ridge-fox'],['pass-deer']]],
  [6,[['tunnel-hermit'],['ridge-fox'],['ridge-fox','tunnel-hermit']]],
  [10,[['ridge-fox'],['ridge-fox','ridge-fox'],['ridge-fox','tunnel-hermit']]]
 ];
 const manifest=JSON.parse(readFileSync(new URL('../assets/manifest.json',import.meta.url),'utf8')).assets;
 for(const [segment,lineups] of expected){
  const actual=new Set();
  for(let p=0;p<100;p++){
   const result=foxEncounter(segment,()=>p/100);
   assert.equal(result.enemyId,result.enemyIds[0]);
   assert.equal(result.count,result.enemyIds.length);
   for(const id of result.enemyIds)assert.ok(manifest.some(a=>a.path===ENEMIES[id]?.asset&&a.status==='approved'),id);
   actual.add(result.enemyIds.join(','));
  }
  assert.deepEqual([...actual],lineups.map(x=>x.join(',')));
 }
 for(const i of [-1,0,13,14,99,.5])assert.equal(foxEncounter(i,()=>.5),null);
 for(const [i,s] of segments.entries())assert.equal(Boolean(foxEncounter(i,()=>.5)),s.encounters);
 assert.deepEqual(chooseEncounter('fox-approach',()=>.99),{enemyId:'ridge-fox',count:1,zone:'fox-approach'});
});

test('a mixed lineup has two independent target slots, names, and the sum of existing rewards',()=>{
 const ids=['ridge-fox','tunnel-hermit'];
 const battle=createBattle(ids,{lv:99},()=>.5);
 assert.deepEqual(battle.state.enemies.map(e=>[e.id,e.instance]),ids.map((id,i)=>[id,i]));
 assert.equal(encounterAnnouncement(battle.state.enemies),'妖狐と晶殻ヤドカリが現れた！');
 const [a,b]=battle.state.enemies;
 battle.act('attack:1');
 assert.equal(b.hp,0);assert.equal(a.hp,ENEMIES[a.id].hp);
 const done=battle.act('attack:0');
 assert.equal(done.outcome,'victory');
 assert.match(done.events[0].text,/妖狐/);
 assert.ok(done.events.some(e=>e.kind==='victory'&&e.text.includes('魔物たち')));
 assert.equal(battle.state.hero.xp,a.xp+b.xp);
 assert.equal(battle.state.hero.gold,a.gold+b.gold);
 assert.equal(battle.state.hero.completedBattles,1);
 const legacy=createBattle('ridge-fox',{lv:30},()=>.5,2);
 assert.equal(encounterAnnouncement(legacy.state.enemies),'妖狐が2体現れた！');
 assert.throws(()=>createBattle(['ridge-fox','bad-id']),/Unknown encounter/);
});
