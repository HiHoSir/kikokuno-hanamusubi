import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {ENCOUNTER_POOLS,encounterFormations} from '../data/maps/field/encounter-pools.mjs';
import {FIELD_ENCOUNTER_BALANCE_DRAFT} from '../data/maps/field/encounter-balance-draft.mjs';
import {SHIOMACHI_ARMORY_STOCK} from '../data/maps/shiomachi-village/armory.mjs';
import {execFileSync} from 'node:child_process';
import {BATTLE_REQUEST_KEY,FIELD_RETURN_KEY,PLAYER_KEY,ENEMIES,createBattle,
  chooseEnemy,readPlayer,savePlayer,normalizePlayer,DEFAULT_PLAYER,FOOD_ITEMS,ARMORY_STOCK,purchaseFood,purchaseArmory,
  STATUS_V2,levelStats,nextLevelXp,physicalDamage,fieldEncounterZone,chooseFieldEncounter} from '../src/game/battle/rules.mjs';

test('every regional field pool uses only local normal enemies and covers its formations',()=>{
  const world={tileSize:32};
  const zones=[
    ['coast',48,52],['north-bank',48,42],['forest-edge',56,34],['forest-depths',58,30],
    ['waterfall',67,21],['waterfall',57,22],['ridge',37,15],['ridge',42,18],['fox-approach',40,8]
  ];
  const forbidden=new Set(['field-oni','tanuki','onibi','cave-guardian','shrine-shadow-fox']);
  for(const [zone,x,y] of zones){
    const point={x:x*32+16,y:y*32+16};
    assert.equal(fieldEncounterZone(point,world),zone);
    const expected=new Set(encounterFormations(zone,ENEMIES).map(([id,count])=>id+':'+count));
    const seen=new Set();
    for(let i=0;i<100;i++){
      const encounter=chooseFieldEncounter(point,world,()=>(i+.5)/100);
      assert.equal(encounter.zone,zone);
      assert.ok(!forbidden.has(encounter.enemyId));
      seen.add(encounter.enemyId+':'+encounter.count);
    }
    assert.deepEqual(seen,expected);
  }
  const plannedIds=new Set(Object.values(ENCOUNTER_POOLS).flat().map(([id])=>id));
  for(const id of Object.keys(FIELD_ENCOUNTER_BALANCE_DRAFT)){
    if(id==='cave-guardian'||id==='shrine-shadow-fox')assert.ok(!plannedIds.has(id));
    else assert.ok(plannedIds.has(id.replace(/^early-oni$/,'field-oni').replace(/^early-/,'')),id);
  }
});

test('regional enemy balance is playable with equipment sold in the first two villages',()=>{
  const cases=[
    ['cove-crab',2,[],7,26],
    ['bridge-lantern',4,ARMORY_STOCK,6,35],
    ['forest-leaf',6,SHIOMACHI_ARMORY_STOCK,5,28],
    ['falls-bird',8,SHIOMACHI_ARMORY_STOCK,5,40],
    ['pass-deer',10,SHIOMACHI_ARMORY_STOCK,6,60]
  ];
  for(const [id,lv,stock,turns,damage] of cases){
    const equipment=Object.fromEntries(stock.map(item=>[item.slot,item.id]));
    const equipmentInventory=Object.fromEntries(stock.map(item=>[item.id,1]));
    const battle=createBattle(id,{lv,equipment,equipmentInventory},()=>.5);
    const startHp=battle.state.hero.hp;
    for(let turn=0;turn<turns&&!battle.state.outcome;turn++)battle.act('attack');
    assert.equal(battle.state.outcome,'victory',id);
    assert.ok(startHp-battle.state.hero.hp<=damage,id);
  }
});

test('wild battle enemies use approved sprites with verified individual provenance',()=>{
  const manifest=JSON.parse(readFileSync('assets/manifest.json','utf8'));
  for(const [key,enemy] of Object.entries(ENEMIES)){
    assert.equal(key,enemy.id);
    const entry=manifest.assets.find(asset=>asset.path===enemy.asset);
    assert.equal(entry?.status,'approved',enemy.asset);
    assert.equal(entry?.usage,'battle-enemy',enemy.asset);
    if(['tanuki','field-oni','onibi'].includes(key)){
      assert.equal(entry?.origin?.kind,'generated-single-enemy-sprite');
      assert.deepEqual(entry?.dimensions,{width:128,height:128});
    }
    assert.ok(existsSync(enemy.asset),'missing approved sprite: '+key);
    assert.ok(enemy.hp>0&&enemy.attack>0);
  }
  for(const pose of ['idle','attack','skill','hit','guard','victory']){
    const p='assets/characters/hizuki/battle/'+pose+'.png';
    assert.ok(existsSync(p));
    assert.equal(manifest.assets.find(x=>x.path===p)?.status,'approved');
  }
  for(const path of ['assets/audio/bgm/battle.ogg','assets/audio/se/battle-encounter.ogg'])
    assert.ok(existsSync(path),path);
  assert.equal(chooseEnemy(0),'field-oni');
  assert.equal(chooseEnemy(8),'tanuki');
  assert.equal(chooseEnemy(16),'onibi');
});


test('approved v2 core values match the restored status JSON and battle formula',()=>{
  const canonical=JSON.parse(readFileSync('data/characters/hizuki-status.json','utf8'));
  assert.equal(canonical.status,'approved-v2-core');
  assert.deepEqual(STATUS_V2.base,canonical.level.base);
  assert.deepEqual(STATUS_V2.growth,canonical.level.perLevel);
  for(const item of STATUS_V2.equipment){
    const tier=canonical.tiers.find(t=>t.id===item.id);
    assert.equal(item.attack,tier.weaponAttack);
    assert.equal(item.defense,tier.armorDefense);
  }
  assert.equal(DEFAULT_PLAYER.maxhp,26);
  assert.equal(DEFAULT_PLAYER.attack,9);
  assert.equal(DEFAULT_PLAYER.defense,6);
  assert.equal(levelStats(18,'T4',0).attack,141);
  assert.equal(levelStats(18,'T4',1).attack,149);
  assert.equal(levelStats(18,'T4',1).maxhp,182);
  assert.equal(levelStats(30,'T6',0).attack,224);
  assert.equal(levelStats(30,'T6',2).attack,232);
  assert.equal(physicalDamage(141,30,()=>.5),63);
  assert.equal(physicalDamage(149,30,()=>.5),67);
  const thresholds=Array.from({length:40},(_,i)=>nextLevelXp(i+1));
  assert.ok(thresholds.slice(1).every((value,i)=>value>thresholds[i]));
  assert.equal(thresholds.slice(0,39).reduce((sum,value)=>sum+value,0),176570);
  assert.equal(nextLevelXp(30),7350);
  assert.equal(nextLevelXp(40),11638);
});

test('battle wins follow B-formula, persist resources and level, and handle a two-foe victory',()=>{
  const combat=createBattle('onibi',DEFAULT_PLAYER,()=>.5);
  const {state}=combat;
  let result;
  for(let i=0;i<12&&!state.outcome;i++){
    result=combat.act('attack');
    assert.equal(result.accepted,true);
  }
  assert.equal(result.outcome,'victory');
  assert.equal(state.enemy.hp,0);
  assert.equal(state.hero.wins,1);
  assert.equal(state.hero.gold,ENEMIES.onibi.gold);
  assert.equal(state.hero.xp,ENEMIES.onibi.xp);
  assert.equal(combat.act('attack').accepted,false);
  const store=new Map();
  const storage={getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,value)};
  savePlayer(state.hero,storage);
  assert.deepEqual(readPlayer(storage),state.hero);
  assert.ok(store.has(PLAYER_KEY));

  const leveling=createBattle('field-oni',{...DEFAULT_PLAYER,xp:nextLevelXp(1)-ENEMIES['field-oni'].xp},()=>.5);
  for(let i=0;i<12&&!leveling.state.outcome;i++)leveling.act('attack');
  assert.equal(leveling.state.outcome,'victory');
  assert.equal(leveling.state.hero.lv,2);
  assert.equal(leveling.state.hero.maxhp,34);
  assert.equal(leveling.state.hero.hp,34);
  assert.equal(leveling.state.hero.mp,leveling.state.hero.maxmp);

  const pair=createBattle('tanuki',DEFAULT_PLAYER,()=>.5,2);
  assert.equal(pair.state.enemies.length,2);
  assert.equal(pair.state.enemies[0].hp,6);
  pair.act('attack:1');
  assert.equal(pair.state.enemies[0].hp,6,'first target is untouched');
  assert.equal(pair.state.enemies[1].hp,2,'selected second target takes damage');
  assert.equal(pair.act('attack:8').accepted,false,'invalid targets cannot use a turn');
  for(let i=0;i<10&&!pair.state.outcome;i++)pair.act('attack');
  assert.equal(pair.state.outcome,'victory');
  assert.equal(pair.state.hero.gold,8);
  assert.equal(pair.state.hero.xp,24);
});

test('invalid magic/herbs cost no turn; provisional 糸遊 and つむぎ follow their candidates',()=>{
  const novice=createBattle('field-oni',{...DEFAULT_PLAYER,mp:0,potions:0},()=>.5);
  assert.equal(novice.act('bloom').accepted,false);
  assert.equal(novice.act('heal').accepted,false);
  assert.equal(novice.act('herb').accepted,false);
  assert.equal(novice.state.turn,1);
  assert.equal(novice.state.hero.hp,DEFAULT_PLAYER.hp);
  const caster=createBattle('field-oni',{...DEFAULT_PLAYER,lv:3,hp:30,mp:12},()=>.5);
  assert.equal(caster.act('bloom').accepted,true);
  assert.equal(caster.state.outcome,'victory');
  assert.equal(caster.state.hero.mp,9);
  assert.equal(caster.state.enemy.hp,0);
  const healer=createBattle('field-oni',{...DEFAULT_PLAYER,hp:10,mp:12},()=>.5);
  assert.equal(healer.act('heal').accepted,true);
  assert.equal(healer.state.hero.mp,7);
  assert.ok(healer.state.hero.hp>10);
  assert.equal(healer.act('herb').accepted,true);
  assert.equal(healer.state.hero.potions,2);
  assert.ok(healer.state.hero.hp>0&&healer.state.hero.hp<=healer.state.hero.maxhp);
});

test('defense reduces incoming damage and escape/defeat stop the fight',()=>{
  const normal=createBattle('onibi',DEFAULT_PLAYER,()=>.5);
  normal.act('attack');
  const normalDamage=DEFAULT_PLAYER.hp-normal.state.hero.hp;
  const defended=createBattle('onibi',DEFAULT_PLAYER,()=>.5);
  defended.act('guard');
  assert.ok(DEFAULT_PLAYER.hp-defended.state.hero.hp<normalDamage);
  const fleeing=createBattle('field-oni',DEFAULT_PLAYER,()=>0);
  assert.equal(fleeing.act('flee').outcome,'escape');
  assert.equal(fleeing.state.enemy.hp,ENEMIES['field-oni'].hp);
  const failed=createBattle('field-oni',DEFAULT_PLAYER,()=>.99);
  assert.equal(failed.act('flee').outcome,null);
  assert.ok(failed.state.hero.hp<DEFAULT_PLAYER.hp);
  const defeated=createBattle('field-oni',{...DEFAULT_PLAYER,hp:1},()=>0);
  assert.equal(defeated.act('guard').outcome,'defeat');
  assert.equal(defeated.act('attack').accepted,false);
  assert.equal(normalizePlayer({...DEFAULT_PLAYER,hp:999}).hp,26);
});

test('the live encounter pool follows the actual Village-to-Tenyo Shrine road',()=>{
  const terrainSource=readFileSync('data/maps/field/terrain.js','utf8')
    .replace(/^window\.YK_FIELD_TERRAIN=/,'').replace(/;\s*$/,'');
  const terrain=JSON.parse(terrainSource);
  const roads=terrain.referenceComposition.roads.map(route=>route.map(([x,y])=>[x*32+16,y*32+16]));
  const world={roads},road=roads[0];
  const point=([x,y])=>({x,y});
  assert.equal(fieldEncounterZone(point(road[0]),world),'village-outskirts');
  assert.equal(fieldEncounterZone(point(road[10]),world),'village-outskirts');
  assert.equal(fieldEncounterZone(point(road[road.length-4]),world),'shrine-approach');
  assert.equal(fieldEncounterZone({x:2560,y:2560},world),'village-outskirts');
  assert.deepEqual(chooseFieldEncounter(point(road[0]),world,()=>.10),
    {enemyId:'field-oni',count:1,zone:'village-outskirts'});
  assert.deepEqual(chooseFieldEncounter(point(road[0]),world,()=>.90),
    {enemyId:'tanuki',count:2,zone:'village-outskirts'});
  assert.deepEqual(chooseFieldEncounter(point(road.at(-1)),world,()=>.45),
    {enemyId:'onibi',count:1,zone:'shrine-approach'});
  assert.deepEqual(chooseFieldEncounter(point(road.at(-1)),world,()=>.85),
    {enemyId:'tanuki',count:2,zone:'shrine-approach'});
  assert.ok(roads[0].length>30);
});

test('T0 early encounters are winnable without an immediate heal every battle',()=>{
  const expected=[['field-oni',1,3,4],['tanuki',2,4,4],['onibi',1,4,6]];
  for(const [id,count,hits,loss] of expected){
    const combat=createBattle(id,DEFAULT_PLAYER,()=>.5,count);
    let rounds=0;
    while(!combat.state.outcome && rounds<10){combat.act('attack');rounds++;}
    assert.equal(combat.state.outcome,'victory',id);
    assert.equal(rounds,hits,id+' attack count');
    assert.equal(DEFAULT_PLAYER.hp-combat.state.hero.hp,loss,id+' HP loss');
  }
  assert.equal(ENEMIES['field-oni'].xp,24);
  assert.equal(ENEMIES.tanuki.xp*2,24);
  assert.equal(ENEMIES.onibi.xp,27);
  assert.equal(nextLevelXp(1),80);
  assert.equal(nextLevelXp(2),180);
  assert.equal(nextLevelXp(3),360);

});

test('first-route encounter weights stay deterministic for every 0.1% percentile',()=>{
  const terrainSource=readFileSync('data/maps/field/terrain.js','utf8')
    .replace(/^window\.YK_FIELD_TERRAIN=/,'').replace(/;\s*$/,'');
  const road=JSON.parse(terrainSource).referenceComposition.roads[0];
  const world={roads:[road.map(([x,y])=>[x*32+16,y*32+16])]};
  const positions=[
    {point:{x:road[0][0]*32+16,y:road[0][1]*32+16},expected:{'field-oni':550,tanuki:450}},
    {point:{x:road.at(-1)[0]*32+16,y:road.at(-1)[1]*32+16},expected:{'field-oni':200,onibi:450,tanuki:350}}
  ];
  for(const {point,expected} of positions){
    const counts={};
    for(let i=0;i<1000;i++){
      const {enemyId,count}=chooseFieldEncounter(point,world,()=>(i+.5)/1000);
      counts[enemyId]=(counts[enemyId]||0)+1;
      assert.equal(count,enemyId==='tanuki'?2:1,'approved enemy formation');
    }
    assert.deepEqual(counts,expected);
  }
});

test('first-route fights reach levels two and three in eleven wins without extra equipment',()=>{
  const plan=[
    ['field-oni',1],['tanuki',2],['field-oni',1],['tanuki',2],['onibi',1],
    ['field-oni',1],['tanuki',2],['onibi',1],['field-oni',1],['tanuki',2],['field-oni',1]
  ];
  let hero={...DEFAULT_PLAYER},herbsUsed=0;
  for(const [id,count] of plan){
    const battle=createBattle(id,hero,()=>.5,count);
    if(battle.state.hero.hp<=11){
      assert.ok(battle.state.hero.potions>0,'must have a limited herb available');
      assert.equal(battle.act('herb').accepted,true);
      herbsUsed++;
    }
    for(let turn=0;!battle.state.outcome&&turn<12;turn++)
      assert.equal(battle.act('attack').accepted,true);
    assert.equal(battle.state.outcome,'victory','first-route playthrough defeated by '+id);
    hero=battle.state.hero;
    assert.equal(hero.lv,hero.wins<4?1:hero.wins<11?2:3);
    if(hero.wins===4||hero.wins===11)assert.equal(hero.hp,hero.maxhp,'level-up restores full HP');
  }
  assert.equal(hero.wins,11);
  assert.ok(herbsUsed<=2);
  assert.equal(hero.potions,DEFAULT_PLAYER.potions-herbsUsed);
  assert.equal(hero.xp,10);
  assert.equal(hero.gold,88);
  assert.equal(hero.equipmentTier,'T0','no unapproved equipment is introduced');
});

test('battle is production scene, field encounter and safe return in persistent game shell',()=>{
  const html=readFileSync('src/game/battle/index.html','utf8');
  const code=readFileSync('src/game/battle/walk.mjs','utf8');
  const css=readFileSync('src/game/battle/battle.css','utf8');
  const field=readFileSync('src/field/walk.mjs','utf8');
  const shell=readFileSync('src/game/navigation/game-shell.mjs','utf8');
  const entry=readFileSync('src/game/navigation/entry.js','utf8');
  assert.match(html,/data-entry="game"/);
  assert.match(html,/data-bgm="battle"/);
  assert.match(html,/controls\.css/);
  assert.match(html,/audio\/boot\.mjs/);
  for(const x of ['action-a','action-b','up','down','left','right','battle-message','command-list','hero-image','enemy-image'])
    assert.ok(html.includes('id="'+x+'"'),x);
  assert.match(css,/\.battle-panels/);
  assert.match(css,/\.encounter-overlay/);
  assert.ok(code.includes('createBattle('));
  assert.ok(code.includes('savePlayer('));
  assert.ok(code.includes('KIKOKU_ROUTE.go('));
  assert.ok(code.includes('assets/audio/se/battle-encounter.ogg'));
  assert.ok(field.includes('startBattle()'));
  assert.ok(field.includes("from==='battle'"));
  assert.ok(field.includes('canResumeFieldAt(point.x,point.y)'));
  assert.match(field,/if\(!world\.walkable\(x,y\)\)return false/);
  assert.ok(field.includes('!destination'));
  assert.ok(field.includes('walkedSteps>=encounterAfter'));
  assert.ok(shell.includes("track:'battle'"));
  assert.ok(entry.includes("'src/game/battle/'"));
  assert.ok(code.includes('BATTLE_REQUEST_KEY'));
  assert.ok(field.includes('FIELD_RETURN_KEY'));
  assert.ok(!/previews\//.test(html));
  for(const p of ['src/game/battle/rules.mjs','src/game/battle/walk.mjs','src/field/walk.mjs','src/game/navigation/game-shell.mjs'])
    execFileSync(process.execPath,['--check',p],{stdio:'pipe'});
});

test('production battle module evaluates, paints enemy/status and accepts an attack without browser-only omissions',()=>{
  const program=`
    const nodes=new Map();
    const makeNode=()=>({
      dataset:{},style:{},children:[],textContent:'',src:'',classList:{add(){},remove(){},toggle(){}},
      addEventListener(type,fn){this.listeners??={};this.listeners[type]=fn;},
      replaceChildren(){this.children=[];},append(child){this.children.push(child);}
    });
    globalThis.document={
      getElementById(id){if(!nodes.has(id))nodes.set(id,makeNode());return nodes.get(id);},
      querySelectorAll(){return [];},
      createElement(){return makeNode();},
      addEventListener(){},
    };
    globalThis.addEventListener=()=>{};
    globalThis.sessionStorage={getItem:()=>null,removeItem(){}};
    const data=new Map();
    globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    globalThis.Audio=class{play(){return Promise.resolve()}pause(){}};
    globalThis.setTimeout=fn=>{fn();return 0};
    await import('./src/game/battle/walk.mjs');
    const node=id=>nodes.get(id);
    if(node('enemy-label').textContent!=='野の小鬼')throw Error('approved enemy did not load');
    if(node('hp-label').textContent!=='26 / 26')throw Error('hero status was not rendered');
    if(node('command-list').children.length!==5)throw Error('battle commands were not created');
    node('command-list').children[0].listeners.click();
    if(!data.has('kikokuno-hanamusubi-battle-player'))throw Error('battle turn was not saved');
    if(!node('battle-message').textContent.includes('攻撃'))throw Error('attack was not performed');
  `;
  execFileSync(process.execPath,['--input-type=module','-e',program],{stdio:'pipe',timeout:8000});
});

test('two approved enemies render and can be targeted independently in the production ESM scene',()=>{
  const program=`
    const nodes=new Map();
    const makeNode=()=>({
      dataset:{},style:{},children:[],textContent:'',src:'',hidden:false,
      classList:{add(){},remove(){},toggle(){}},
      addEventListener(type,fn){this.listeners??={};this.listeners[type]=fn;},
      replaceChildren(){this.children=[];},append(child){this.children.push(child);}
    });
    globalThis.document={
      getElementById(id){if(!nodes.has(id))nodes.set(id,makeNode());return nodes.get(id);},
      querySelectorAll(){return [];},createElement(){return makeNode();},addEventListener(){}
    };
    globalThis.addEventListener=()=>{};
    globalThis.sessionStorage={
      getItem(key){return key==='kikokuno-hanamusubi-battle-request'?JSON.stringify({enemyId:'tanuki',count:2,zone:'shrine-approach',at:Date.now()}):null;},
      removeItem(){}
    };
    const store=new Map();
    globalThis.localStorage={getItem:key=>store.get(key)??null,setItem:(key,v)=>store.set(key,v)};
    globalThis.Audio=class{play(){return Promise.resolve()}pause(){}};
    globalThis.setTimeout=fn=>{fn();return 0;};
    await import('./src/game/battle/walk.mjs');
    const node=id=>nodes.get(id);
    if(node('enemy-figure-2').hidden)throw Error('second enemy hidden');
    if(!node('enemy-label-2').textContent.includes('化け狸'))throw Error('second enemy not drawn');
    node('command-list').children[0].listeners.click();
    const targets=node('command-list').children;
    if(targets.length!==3)throw Error('two-target command menu not shown');
    if(node('enemy-figure-2').tabIndex!==0)throw Error('second enemy not touch-selectable');
    node('enemy-figure-2').listeners.click(); // select the second visible enemy directly
    if(!store.has('kikokuno-hanamusubi-battle-player'))throw Error('tapped target did not resolve combat');
    if(!node('battle-message').textContent.includes('攻撃'))throw Error('targeted battle action not executed');
  `;
  execFileSync(process.execPath,['--input-type=module','-e',program],{stdio:'pipe',timeout:8000});
});


test('landscape A and portrait B layout keep the same battle DOM and leave touch controls unobstructed',()=>{
  const html=readFileSync('src/game/battle/index.html','utf8');
  const css=readFileSync('src/game/battle/battle.css','utf8');
  const js=readFileSync('src/game/battle/walk.mjs','utf8');
  assert.match(css,/grid-template-areas:"stage stage" "command status" "message message" "control control"/);
  assert.match(css,/@media\(orientation:landscape\)/);
  assert.match(css,/grid-template-areas:"stage stage stage stage" "\. command status \." "\. command message \."/);
  assert.match(css,/\.battle-panels\{display:contents\}/);
  assert.match(css,/\.actor\.enemy\.targeted::before/);
  assert.match(css,/\.actor\.enemy\.targeted::after/);
  assert.match(css,/#pad \.(?:dpad|round)|#pad #action-a/);
  assert.match(css,/safe-area-inset-bottom/);
  assert.doesNotMatch(css,/bottom:calc\(318px/);
  assert.match(html,/id="enemy-figure-2"/);
  assert.match(html,/id="battle-message"/);
  assert.match(html,/<span>技<\/span>/);
  assert.match(js,/figure\.addEventListener\('click',target\)/);
  assert.match(js,/figure\.addEventListener\('keydown'/);
  assert.match(js,/choose\('target-'\+index\)/);
  assert.doesNotMatch(js,/orientationchange|location\.assign/);
  assert.ok(html.includes('assets/characters/hizuki/battle/idle.png'));
  assert.match(html,/href="\.\/battle\.css\?v=onibi-float-1(?:-[^"]+)?"/);
});


test('grassland backdrop is registered and uses distinct terrain-specific styling',()=>{
  const html=readFileSync('src/game/battle/index.html','utf8');
  const css=readFileSync('src/game/battle/battle.css','utf8');
  const registry=JSON.parse(readFileSync('assets/manifest.json','utf8'));
  const item=registry.assets.find(a=>a.id==='battle-background-grassland');
  assert.ok(item);
  assert.equal(item.path,'assets/battle/backgrounds/grassland.png');
  assert.equal(item.terrain,'grassland');
  assert.ok(html.includes('data-battle-terrain="grassland"'));
  assert.match(css,/data-battle-terrain="grassland"/);
  assert.match(css,/image-rendering:pixelated/);
});

test('all three approved battle sprites retain original 128px PNGs without runtime resampling',()=>{
  const html=readFileSync('src/game/battle/index.html','utf8');
  const css=readFileSync('src/game/battle/battle.css','utf8');
  const runtime=readFileSync('src/game/battle/walk.mjs','utf8');
  assert.match(css,/\.actor\.enemy img\[data-pixel-art="true"\]\{image-rendering:pixelated\}/);
  assert.match(css,/\.actor\.enemy img\{image-rendering:auto\}/);
  assert.ok(!runtime.includes('coarseEnemyImage'));
  assert.ok(!runtime.includes('ENEMY_PIXEL_MAX_SIDE'));
  assert.ok(!runtime.includes("canvas.toDataURL('image/png')"));
  assert.ok(runtime.includes("image.dataset.pixelArt=String(e.pixelArt||['tanuki','field-oni','onibi',CAVE_BOSS_ID].includes(e.id))"));
  assert.match(runtime,/source\.searchParams\.set\('v','77a93691'\)/);
  assert.match(runtime,/source\.searchParams\.set\('v','651fcddc'\)/);
  assert.match(runtime,/source\.searchParams\.set\('v','4efa9446'\)/);
  const manifest=JSON.parse(readFileSync('assets/manifest.json','utf8'));
  for(const id of ['field-oni','tanuki','onibi']){
    const sprite=readFileSync('assets/enemies/'+id+'.png');
    assert.equal(sprite.subarray(1,4).toString(),'PNG',id);
    assert.equal(sprite.readUInt32BE(16),128,id+' width');
    assert.equal(sprite.readUInt32BE(20),128,id+' height');
    assert.equal(sprite[25],6,id+' RGBA PNG required');
    const asset=manifest.assets.find(item=>item.id==='enemy-'+id);
    assert.equal(asset.status,'approved',id);
    assert.deepEqual(asset.dimensions,{width:128,height:128},id);
  }
  assert.match(html,/<script type="module" src="\.\/walk\.mjs\?v=[^"]+"><\/script>/);
  assert.match(css,/img\[data-enemy-id="onibi"\]\{animation:battle-onibi-float 2\.4s steps\(3,end\) infinite\}/);
  assert.match(css,/@keyframes battle-onibi-float/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css,/\.actor\.enemy:not\(\.hit\) img\[data-enemy-id="onibi"\]\{animation:none\}/);
});

test('battle visuals preserve approved figures and sequence impacts before hiding defeated enemies',()=>{
  const html=readFileSync('src/game/battle/index.html','utf8');
  const css=readFileSync('src/game/battle/battle.css','utf8');
  const runtime=readFileSync('src/game/battle/walk.mjs','utf8');
  assert.equal((html.match(/class="impact-effect"/g)||[]).length,3);
  assert.match(css,/battle-impact-physical/);
  assert.match(css,/clip-path:polygon/);
  assert.match(html,/class="hero-crop"/);
  assert.match(css,/battle-impact-magic/);
  assert.match(css,/battle-impact-hit/);
  assert.match(css,/assets\/field\/objects\/horizon\.png/);
  assert.match(css,/\.actor\.enemy \.impact-effect\{inset:auto 0 0;height:min\(48%,140px\)/);
  assert.match(runtime,/targetCommand=null;mode='main';selected=0;/);
  assert.match(runtime,/},95\);/);
  assert.match(runtime,/},isStrike\?570:225\);/);
  assert.match(runtime,/},receivedHit\?\(isStrike\?1060:680\):\(isStrike\?600:440\)\);/);
  // Enemy hit overlay remains for 410ms after the 95ms impact begins.
  // Hit pose may only be shown after that effect has cleared.
  assert.ok(570>95+410,'hit.png must not overlap the slash');
  assert.ok(1060>570+410,'result must outlive the retaliation flash');
  const final=runtime.indexOf('    updateStatus(); // Enemy defeated: hide only after its impact.');
  assert.ok(final>runtime.indexOf('},95);'));
  assert.equal(runtime.includes('announce(result.events.map(e=>e.text).join('),false);
});


test('teahouse purchases preserve currency and recovery stock without a village item shop',()=>{
  const money={...DEFAULT_PLAYER,gold:25};
  const bought=purchaseFood(money,'onigiri');
  assert.equal(bought.accepted,true);
  assert.equal(bought.player.gold,17);
  assert.equal(bought.player.foods.onigiri,1);
  assert.equal(purchaseFood(money,'dango').accepted,true);
  assert.equal(purchaseFood({...DEFAULT_PLAYER,gold:7},'onigiri').accepted,false);
  assert.equal(purchaseFood({...DEFAULT_PLAYER,gold:9999,foods:{onigiri:99,dango:0}},'onigiri').accepted,false);
  assert.equal(purchaseFood(money,'invalid').accepted,false);
  const hero=readPlayer({getItem:()=>JSON.stringify(bought.player)});
  assert.equal(hero.foods.onigiri,1);
  const battle=createBattle('field-oni',{...bought.player,hp:5},()=>.5);
  assert.equal(battle.act('food:onigiri').accepted,true);
  assert.equal(battle.state.hero.foods.onigiri,0);
  assert.ok(battle.state.hero.hp>5);
  const missing=createBattle('field-oni',{...DEFAULT_PLAYER,hp:5},()=>.5);
  assert.equal(missing.act('food:onigiri').accepted,false);
  assert.equal(missing.state.turn,1);
  const full=createBattle('field-oni',bought.player,()=>.5);
  assert.equal(full.act('food:onigiri').accepted,false);
});

test('armory sells exactly four approved pieces with individual prices and bonuses',()=>{
  assert.deepEqual(ARMORY_STOCK.map(({name,price,attack,defense})=>[name,price,attack,defense]),[
    ['脇差',40,4,0],['厚布の胴当て',32,0,4],['鉢巻',20,0,2],['足袋',12,0,1]
  ]);
  const hero={...DEFAULT_PLAYER,gold:100};
  const bought=purchaseArmory(hero,'wakizashi');
  assert.equal(bought.accepted,true);
  assert.equal(bought.player.gold,60);
  assert.equal(bought.player.attack,9);
  assert.equal(bought.player.equipmentInventory.wakizashi,1);
  assert.equal(purchaseArmory(bought.player,'wakizashi').accepted,false);
  assert.equal(purchaseArmory(hero,'unknown').accepted,false);
  assert.equal(purchaseArmory({...hero,gold:0},'headband').accepted,false);
  assert.equal(purchaseArmory(hero,'starter-gear').accepted,false);
  assert.equal(normalizePlayer(DEFAULT_PLAYER).equipment.weapon,'starter-weapon');
});

test('落葉隠れ telegraphs its pounce and allows a level 13 hero to guard or interrupt it',()=>{
  function secondTurn(command){
    const battle=createBattle('forest-leaf',{lv:13},()=>.5);
    const hp=battle.state.hero.hp;
    battle.act('attack');
    assert.equal(battle.state.hero.hp,hp);
    assert.equal(battle.state.enemy.hiddenInLeaves,true);
    const result=battle.act(command);
    assert.equal(result.events.find(e=>e.kind==='hit').ambusher,0);
    assert.equal(battle.state.enemy.hiddenInLeaves,false);
    return hp-battle.state.hero.hp;
  }
  const damage=secondTurn('attack');
  assert.ok(damage>1);
  assert.equal(secondTurn('guard'),Math.floor(damage/2));
  const pair=createBattle('forest-leaf',{lv:13},()=>.5,2);
  pair.act('bloom:0');
  const result=pair.act('bloom:0');
  assert.equal(pair.state.enemies[0].hp,0);
  assert.deepEqual(result.events.filter(e=>e.kind==='hit').map(e=>e.ambusher),[1]);
});
