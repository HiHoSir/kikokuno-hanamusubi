import test from 'node:test';
import assert from 'node:assert/strict';
import {ARTS,learnedArts} from '../src/game/battle/arts.mjs';
import {createBattle,normalizePlayer,useExplorationResource} from '../src/game/battle/rules.mjs';

test('each art unlocks at its listed rank and is usable by the target boss rank',()=>{
 for(const art of ARTS){
  assert.ok(!learnedArts(art.level-1).includes(art));
  assert.ok(learnedArts(art.level).includes(art));
  assert.ok(learnedArts(30).includes(art));
 }
});
test('風紋 hits both living enemies for one payment and insufficient MP costs no turn',()=>{
 const battle=createBattle('field-oni',{balanceVersion:2,lv:10,mp:14},()=>.5,2);
 for(const enemy of battle.state.enemies)enemy.hp=150;
 battle.act('windRipple');
 assert.deepEqual(battle.state.enemies.map(e=>e.hp),[95,95]);
 assert.equal(battle.state.hero.mp,7);
 battle.state.hero.mp=6;
 assert.equal(battle.act('windRipple').accepted,false);
 assert.equal(battle.state.turn,2);
});
test('花かがり unlocks on old saves by rank and heals 60% during exploration',()=>{
 assert.equal(useExplorationResource({balanceVersion:2,lv:18,hp:1,mp:20},'flowerMend').accepted,false);
 const {player,accepted}=useExplorationResource({balanceVersion:2,lv:19,hp:1,mp:20},'flowerMend');
 assert.ok(accepted);
 assert.equal(player.hp,1+Math.ceil(player.maxhp*.6));
 assert.equal(player.mp,9);
});

test('larger MP pool preserves current MP when loading an existing save',()=>{
 for(const [lv,previousMax,maxmp] of [[1,12,12],[13,28,48],[30,50,99]]){
  const hero=normalizePlayer({balanceVersion:2,lv,maxmp:previousMax,mp:previousMax-3});
  assert.equal(hero.maxmp,maxmp);
  assert.equal(hero.mp,previousMax-3);
  assert.deepEqual(normalizePlayer(hero),hero);
 }
});
